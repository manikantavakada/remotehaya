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
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.professionalProfile.count({ where: { status: 'SUBMITTED' } }),
      this.prisma.professionalProfile.count({ where: { status: 'APPROVED' } }),
      this.prisma.employerAccount.count({ where: { status: 'VERIFIED' } }),
      this.prisma.employerAccount.count({ where: { status: 'PENDING' } }),
      this.prisma.interviewRequest.count(),
      this.prisma.employmentRecord.count({ where: { status: 'ACTIVE' } }),
      this.prisma.supportCase.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_USER'] } } }),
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
    };
  }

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
        user: { select: { email: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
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
        industry: true,
        status: true,
        statusReason: true,
        verifiedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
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

  @Roles('ADMIN')
  @Get('staff')
  async listStaff() {
    return this.prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPPORT'] }, status: 'ACTIVE' },
      select: { id: true, email: true, role: true, mfaEnabled: true },
      orderBy: { role: 'asc' },
    });
  }

  @Roles('ADMIN', 'SUPPORT')
  @Get('support-cases')
  async listSupportCases(@CurrentUser() user: AuthenticatedUser) {
    // Support staff can ONLY access assigned cases.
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

  @Roles('ADMIN')
  @Get('audit')
  async listAuditLogs() {
    return this.prisma.auditLog.findMany({
      include: { actor: { select: { email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
