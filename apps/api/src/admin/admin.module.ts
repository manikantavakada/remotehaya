import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  assertTransition,
  EMPLOYER_REASON_REQUIRED,
  EMPLOYER_TRANSITIONS,
  EmployerStatusSchema,
  PROFILE_REASON_REQUIRED,
  PROFILE_TRANSITIONS,
  ProfileStatusSchema,
} from '@remotehaya/shared';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthenticatedUser } from '../auth/auth.decorators';
import { CsrfGuard, MfaRequiredGuard, RolesGuard, SessionAuthGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';

const ReviewProfileSchema = z.object({
  status: ProfileStatusSchema,
  reason: z.string().trim().max(1000).optional(),
});

const ReviewEmployerSchema = z.object({
  status: EmployerStatusSchema,
  reason: z.string().trim().max(1000).optional(),
});

const UpdateSupportStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_ON_USER', 'RESOLVED', 'CLOSED']),
  note: z.string().trim().max(1000).optional(),
});

const AssignSupportCaseSchema = z.object({
  assignedToId: z.string().uuid().nullable(),
});

const CreateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
});

const UpdateReportStatusSchema = z.object({
  status: z.enum(['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
});

const ReviewSubmissionSchema = z.object({
  status: z.enum(['PASSED', 'NEEDS_IMPROVEMENT']),
  reviewerNotes: z.string().trim().max(1000).optional(),
});

const EndEmploymentSchema = z.object({
  status: z.enum(['ACTIVE', 'ENDED', 'CANCELLED']),
  outcomeSummary: z.string().trim().max(1000).optional(),
});

const UpdateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
  reason: z.string().trim().min(3).max(500),
});

const CreateFeeRuleSchema = z.object({
  version: z.string().trim().min(2).max(40),
  rateBps: z.number().int().min(0).max(5000),
  feeBase: z.string().trim().min(3).max(160),
  triggerEvent: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(500).optional(),
});

export function canApproveFeeAdjustment(requestedById: string, approverId: string): boolean {
  return requestedById !== approverId;
}

@ApiTags('admin')
@UseGuards(SessionAuthGuard, RolesGuard, MfaRequiredGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Roles('ADMIN', 'SUPPORT')
  @Get('overview')
  async getOverview(@CurrentUser() user: AuthenticatedUser) {
    if (user.role === 'SUPPORT') {
      const assignedOpen = await this.prisma.supportCase.count({
        where: { assignedToId: user.id, status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_USER'] } },
      });
      const assignedTotal = await this.prisma.supportCase.count({
        where: { assignedToId: user.id },
      });
      return { role: 'SUPPORT', assignedOpen, assignedTotal };
    }

    const [
      totalUsers,
      pendingReviews,
      approvedProfiles,
      verifiedEmployers,
      pendingEmployers,
      totalInterviews,
      activeHires,
      openSupportCases,
      openReports,
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.professionalProfile.count({ where: { status: 'SUBMITTED' } }),
      this.prisma.professionalProfile.count({ where: { status: 'APPROVED' } }),
      this.prisma.employerAccount.count({ where: { status: 'VERIFIED' } }),
      this.prisma.employerAccount.count({ where: { status: 'PENDING' } }),
      this.prisma.interviewRequest.count(),
      this.prisma.employmentRecord.count({ where: { status: 'ACTIVE' } }),
      this.prisma.supportCase.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_USER'] } } }),
      this.prisma.report.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
    ]);

    return {
      role: 'ADMIN',
      totalUsers,
      pendingReviews,
      approvedProfiles,
      verifiedEmployers,
      pendingEmployers,
      totalInterviews,
      activeHires,
      openSupportCases,
      openReports,
    };
  }

  // ---- Professionals & Reviews ----
  @Roles('ADMIN')
  @Get('profiles')
  async listProfiles() {
    return this.prisma.professionalProfile.findMany({
      select: {
        id: true,
        slug: true,
        displayName: true,
        headline: true,
        country: true,
        timezone: true,
        status: true,
        statusReason: true,
        isPublic: true,
        updatedAt: true,
        primaryCategory: { select: { name: true } },
        user: { select: { id: true, email: true, status: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });
  }

  @Roles('ADMIN')
  @Get('profiles/:id')
  async getProfileDetail(@Param('id') id: string) {
    const profile = await this.prisma.professionalProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, status: true, emailVerifiedAt: true, lastLoginAt: true } },
        primaryCategory: { select: { name: true, slug: true } },
        availability: true,
        roles: { include: { role: { select: { name: true } } } },
        skills: { include: { skill: { select: { name: true } } } },
        languages: true,
        experiences: { orderBy: { startDate: 'desc' } },
        portfolioItems: { orderBy: { createdAt: 'desc' } },
        credentials: { orderBy: { createdAt: 'desc' } },
        employmentRecords: { include: { employer: { select: { companyName: true } } }, orderBy: { startedAt: 'desc' } },
        _count: { select: { interviewRequests: true, shortlistItems: true } },
      },
    });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('credentials/:id/verify')
  async toggleCredentialVerification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { verificationStatus?: 'VERIFIED' | 'SELF_DECLARED' },
  ) {
    const status = body?.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'SELF_DECLARED';
    const updated = await this.prisma.credential.update({
      where: { id },
      data: { verificationStatus: status },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_CREDENTIAL_${status}`,
      entityType: 'Credential',
      entityId: id,
    });
    return updated;
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('profiles/:id/review')
  async reviewProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') profileId: string,
    @Body() body: unknown,
  ) {
    const parsed = ReviewProfileSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const profile = await this.prisma.professionalProfile.findUnique({ where: { id: profileId } });
    if (!profile) throw new NotFoundException('Profile not found');

    assertTransition('Profile', PROFILE_TRANSITIONS, profile.status, parsed.data.status, {
      reason: parsed.data.reason,
      reasonRequiredFor: PROFILE_REASON_REQUIRED,
    });

    const updated = await this.prisma.professionalProfile.update({
      where: { id: profile.id },
      data: {
        status: parsed.data.status,
        statusReason: parsed.data.reason ?? null,
        approvedAt: parsed.data.status === 'APPROVED' ? new Date() : profile.approvedAt,
        isPublic: parsed.data.status === 'SUSPENDED' ? false : profile.isPublic,
      },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_PROFILE_${parsed.data.status}`,
      entityType: 'ProfessionalProfile',
      entityId: profile.id,
      reason: parsed.data.reason ?? null,
    });

    return updated;
  }

  // ---- Employers & Verification ----
  @Roles('ADMIN')
  @Get('employers')
  async listEmployers() {
    return this.prisma.employerAccount.findMany({
      select: {
        id: true,
        companyName: true,
        website: true,
        registrationCountry: true,
        businessEmail: true,
        representativeName: true,
        industry: true,
        status: true,
        statusReason: true,
        verifiedAt: true,
        createdAt: true,
        user: { select: { id: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  @Roles('ADMIN')
  @Get('employers/:id')
  async getEmployerDetail(@Param('id') id: string) {
    const employer = await this.prisma.employerAccount.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, status: true, emailVerifiedAt: true, lastLoginAt: true } },
        verificationDocuments: { orderBy: { uploadedAt: 'desc' } },
        shortlists: { include: { _count: { select: { items: true } } } },
        interviewRequests: {
          include: { profile: { select: { displayName: true } } },
          orderBy: { startsAtUtc: 'desc' },
          take: 20,
        },
        employmentRecords: {
          include: { profile: { select: { displayName: true } } },
          orderBy: { startedAt: 'desc' },
        },
      },
    });
    if (!employer) throw new NotFoundException('Employer not found');
    return employer;
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('employers/:id/verify')
  async verifyEmployer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') employerId: string,
    @Body() body: unknown,
  ) {
    const parsed = ReviewEmployerSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const employer = await this.prisma.employerAccount.findUnique({ where: { id: employerId } });
    if (!employer) throw new NotFoundException('Employer not found');

    assertTransition('Employer', EMPLOYER_TRANSITIONS, employer.status, parsed.data.status, {
      reason: parsed.data.reason,
      reasonRequiredFor: EMPLOYER_REASON_REQUIRED,
    });

    const updated = await this.prisma.employerAccount.update({
      where: { id: employer.id },
      data: {
        status: parsed.data.status,
        statusReason: parsed.data.reason ?? null,
        verifiedAt: parsed.data.status === 'VERIFIED' ? new Date() : employer.verifiedAt,
      },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_EMPLOYER_${parsed.data.status}`,
      entityType: 'EmployerAccount',
      entityId: employer.id,
      reason: parsed.data.reason ?? null,
    });

    return updated;
  }

  // ---- Categories & Taxonomy ----
  @Roles('ADMIN')
  @Get('categories')
  async listCategories() {
    return this.prisma.category.findMany({
      include: { _count: { select: { profiles: true, roles: true } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Post('categories')
  async createCategory(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = CreateCategorySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const slug = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const created = await this.prisma.category.create({
      data: { slug, name: parsed.data.name, description: parsed.data.description, sortOrder: 99, isActive: true },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: 'ADMIN_CATEGORY_CREATED',
      entityType: 'Category',
      entityId: created.id,
    });
    return created;
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('categories/:id/toggle')
  async toggleCategory(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const cat = await this.prisma.category.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    const updated = await this.prisma.category.update({
      where: { id },
      data: { isActive: !cat.isActive },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: updated.isActive ? 'ADMIN_CATEGORY_ENABLED' : 'ADMIN_CATEGORY_DISABLED',
      entityType: 'Category',
      entityId: id,
    });
    return updated;
  }

  // ---- Assessments ----
  @Roles('ADMIN')
  @Get('assessments')
  async listAssessments() {
    return this.prisma.assessmentSubmission.findMany({
      include: {
        assessment: { select: { title: true, version: true } },
        profile: { select: { displayName: true, slug: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('assessments/:id/review')
  async reviewSubmission(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = ReviewSubmissionSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const updated = await this.prisma.assessmentSubmission.update({
      where: { id },
      data: { status: parsed.data.status, reviewerNotes: parsed.data.reviewerNotes, reviewedAt: new Date() },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_ASSESSMENT_${parsed.data.status}`,
      entityType: 'AssessmentSubmission',
      entityId: id,
      reason: parsed.data.reviewerNotes ?? null,
    });
    return updated;
  }

  // ---- Interviews ----
  @Roles('ADMIN')
  @Get('interviews')
  async listInterviews() {
    return this.prisma.interviewRequest.findMany({
      include: {
        employer: { select: { companyName: true } },
        profile: { select: { displayName: true, slug: true } },
      },
      orderBy: { startsAtUtc: 'desc' },
      take: 200,
    });
  }

  // ---- Employment Records ----
  @Roles('ADMIN')
  @Get('employment')
  async listEmployment() {
    return this.prisma.employmentRecord.findMany({
      include: {
        employer: { select: { companyName: true } },
        profile: { select: { displayName: true, slug: true } },
      },
      orderBy: { startedAt: 'desc' },
      take: 200,
    });
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('employment/:id/status')
  async updateEmploymentStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = EndEmploymentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const updated = await this.prisma.employmentRecord.update({
      where: { id },
      data: {
        status: parsed.data.status,
        outcomeSummary: parsed.data.outcomeSummary,
        endedAt: parsed.data.status === 'ENDED' ? new Date() : null,
      },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_EMPLOYMENT_${parsed.data.status}`,
      entityType: 'EmploymentRecord',
      entityId: id,
    });
    return updated;
  }

  // ---- Fee Rules & Ledger ----
  @Roles('ADMIN')
  @Get('fees')
  async listFees() {
    const [rules, ledger] = await this.prisma.$transaction([
      this.prisma.feeRule.findMany({ orderBy: { createdAt: 'desc' } }),
      this.prisma.feeLedgerEntry.findMany({
        include: {
          profile: { select: { displayName: true } },
          requestedBy: { select: { email: true } },
          approvedBy: { select: { email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    return { paymentsEnabled: process.env.PAYMENTS_ENABLED === 'true', rules, ledger };
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Post('fees/rules')
  async createFeeRule(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = CreateFeeRuleSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    // Hard gate: always created inactive until legal & payment-provider sign-off.
    const rule = await this.prisma.feeRule.create({
      data: { ...parsed.data, isActive: false },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: 'ADMIN_FEE_RULE_DRAFT_CREATED',
      entityType: 'FeeRule',
      entityId: rule.id,
      reason: parsed.data.notes ?? null,
    });
    return rule;
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Post('fees/adjustments/:id/approve')
  async approveFeeAdjustment(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const entry = await this.prisma.feeLedgerEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('Fee ledger entry not found');
    if (entry.approvedById) throw new BadRequestException('Entry is already approved');

    if (!canApproveFeeAdjustment(entry.requestedById, user.id)) {
      throw new ForbiddenException('Fee adjustments require a second admin approver');
    }

    const updated = await this.prisma.feeLedgerEntry.update({
      where: { id: entry.id },
      data: { approvedById: user.id },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'ADMIN_FEE_ADJUSTMENT_APPROVED',
      entityType: 'FeeLedgerEntry',
      entityId: entry.id,
      reason: entry.reason,
    });

    return updated;
  }

  // ---- Reports ----
  @Roles('ADMIN')
  @Get('reports')
  async listReports() {
    return this.prisma.report.findMany({
      include: { filer: { select: { email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('reports/:id/status')
  async updateReportStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = UpdateReportStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const updated = await this.prisma.report.update({
      where: { id },
      data: { status: parsed.data.status },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_REPORT_${parsed.data.status}`,
      entityType: 'Report',
      entityId: id,
    });
    return updated;
  }

  // ---- Users & Permissions ----
  @Roles('ADMIN')
  @Get('staff')
  async listStaff() {
    return this.prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPPORT'] }, status: 'ACTIVE' },
      select: { id: true, email: true, role: true, mfaEnabled: true },
      orderBy: { role: 'asc' },
    });
  }

  @Roles('ADMIN')
  @Get('users')
  async listAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        mfaEnabled: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('users/:id/status')
  async updateUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = UpdateUserStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    if (id === user.id && parsed.data.status === 'SUSPENDED') {
      throw new ForbiddenException('You cannot suspend your own account');
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: parsed.data.status },
      select: { id: true, email: true, role: true, status: true },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: `ADMIN_USER_${parsed.data.status}`,
      entityType: 'User',
      entityId: id,
      reason: parsed.data.reason,
    });
    return updated;
  }

  // ---- Support Cases ----
  @Roles('ADMIN', 'SUPPORT')
  @Get('support-cases')
  async listSupportCases(@CurrentUser() user: AuthenticatedUser) {
    const where = user.role === 'SUPPORT' ? { assignedToId: user.id } : {};
    return this.prisma.supportCase.findMany({
      where,
      include: {
        requester: { select: { email: true, role: true } },
        assignedTo: { select: { id: true, email: true, role: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  @Roles('ADMIN', 'SUPPORT')
  @UseGuards(CsrfGuard)
  @Patch('support-cases/:id/status')
  async updateSupportCaseStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = UpdateSupportStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const existing = await this.prisma.supportCase.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Support case not found');

    if (user.role === 'SUPPORT' && existing.assignedToId !== user.id) {
      throw new ForbiddenException('Support staff can only update assigned cases');
    }

    const updated = await this.prisma.supportCase.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: `SUPPORT_CASE_${parsed.data.status}`,
      entityType: 'SupportCase',
      entityId: id,
      reason: parsed.data.note ?? null,
    });

    return updated;
  }

  @Roles('ADMIN')
  @UseGuards(CsrfGuard)
  @Patch('support-cases/:id/assign')
  async assignSupportCase(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = AssignSupportCaseSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const updated = await this.prisma.supportCase.update({
      where: { id },
      data: { assignedToId: parsed.data.assignedToId },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'SUPPORT_CASE_ASSIGNED',
      entityType: 'SupportCase',
      entityId: id,
      metadata: { assignedToId: parsed.data.assignedToId },
    });

    return updated;
  }

  // ---- Audit Log ----
  @Roles('ADMIN')
  @Get('audit')
  async listAuditLogs() {
    return this.prisma.auditLog.findMany({
      include: { actor: { select: { email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 250,
    });
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
