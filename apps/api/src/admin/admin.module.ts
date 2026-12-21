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

  @Roles('ADMIN', 'SUPPORT')
  @Get('support-cases')
  async listSupportCases(@CurrentUser() user: AuthenticatedUser) {
    // Support staff can ONLY access assigned cases.
    const where = user.role === 'SUPPORT' ? { assignedToId: user.id } : {};
    return this.prisma.supportCase.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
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
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
