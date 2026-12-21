import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { assertTransition, PayPeriodSchema, PIPELINE_TRANSITIONS, PipelineStageSchema } from '@remotehaya/shared';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthenticatedUser } from '../auth/auth.decorators';
import { CsrfGuard, RolesGuard, SessionAuthGuard, VerifiedEmployerGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';
import { PUBLIC_PROFILE_SELECT } from '../talent/talent.module';

const CreateShortlistSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

const AddShortlistItemSchema = z.object({
  profileId: z.string().uuid(),
  note: z.string().trim().max(500).optional(),
});

const UpdateCompanyProfileSchema = z.object({
  companyName: z.string().trim().min(2).max(160).optional(),
  website: z.string().trim().url().max(300).optional(),
  industry: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  representativeName: z.string().trim().min(2).max(120).optional(),
  representativeRole: z.string().trim().min(2).max(120).optional(),
});

const UpsertPipelineSchema = z.object({
  profileId: z.string().uuid(),
  stage: PipelineStageSchema,
  note: z.string().trim().max(500).optional(),
});

const RecordHireSchema = z.object({
  profileId: z.string().uuid(),
  roleTitle: z.string().trim().min(2).max(140),
  startedAt: z.string().min(8).max(32),
  compAmountMinor: z.number().int().nonnegative().optional(),
  compCurrency: z.string().trim().length(3).transform((v) => v.toUpperCase()).optional(),
  compPeriod: PayPeriodSchema.optional(),
  outcomeSummary: z.string().trim().max(1000).optional(),
});

@ApiTags('company')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles('EMPLOYER')
@Controller('company')
export class EmployersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get('overview')
  async getOverview(@CurrentUser() user: AuthenticatedUser) {
    const employer = await this.prisma.employerAccount.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        companyName: true,
        website: true,
        registrationCountry: true,
        businessEmail: true,
        representativeName: true,
        representativeRole: true,
        industry: true,
        description: true,
        status: true,
        statusReason: true,
        verifiedAt: true,
      },
    });
    if (!employer) throw new NotFoundException('Employer account not found');

    const [
      savedProfilesCount,
      pendingRequestsCount,
      upcomingInterviewsCount,
      activeHiresCount,
      pipelineCount,
      recentInterviews,
      suggestedProfiles,
    ] = await this.prisma.$transaction([
      this.prisma.shortlistItem.count({ where: { shortlist: { employerId: employer.id } } }),
      this.prisma.interviewRequest.count({ where: { employerId: employer.id, status: 'PENDING' } }),
      this.prisma.interviewRequest.count({
        where: { employerId: employer.id, status: 'ACCEPTED', startsAtUtc: { gte: new Date() } },
      }),
      this.prisma.employmentRecord.count({ where: { employerId: employer.id, status: 'ACTIVE' } }),
      this.prisma.pipelineEntry.count({ where: { employerId: employer.id } }),
      this.prisma.interviewRequest.findMany({
        where: { employerId: employer.id },
        include: {
          profile: { select: { id: true, slug: true, displayName: true, headline: true, country: true, timezone: true } },
        },
        orderBy: { startsAtUtc: 'asc' },
        take: 10,
      }),
      this.prisma.professionalProfile.findMany({
        where: { status: 'APPROVED', isPublic: true },
        select: PUBLIC_PROFILE_SELECT,
        orderBy: { updatedAt: 'desc' },
        take: 6,
      }),
    ]);

    return {
      ...employer,
      stats: {
        savedProfiles: savedProfilesCount,
        pendingRequests: pendingRequestsCount,
        upcomingInterviews: upcomingInterviewsCount,
        activeHires: activeHiresCount,
        pipelineEntries: pipelineCount,
      },
      recentInterviews,
      suggestedProfiles,
    };
  }

  @UseGuards(CsrfGuard)
  @Patch('profile')
  async updateProfile(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = UpdateCompanyProfileSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.prisma.employerAccount.update({
      where: { userId: user.id },
      data: parsed.data,
    });
  }

  @UseGuards(VerifiedEmployerGuard)
  @Get('shortlists')
  async listShortlists(@CurrentUser() user: AuthenticatedUser) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    return this.prisma.shortlist.findMany({
      where: { employerId: user.employerId },
      include: {
        items: {
          include: {
            profile: { select: PUBLIC_PROFILE_SELECT },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @UseGuards(VerifiedEmployerGuard, CsrfGuard)
  @Post('shortlists')
  async createShortlist(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    const parsed = CreateShortlistSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.prisma.shortlist.create({
      data: { employerId: user.employerId, name: parsed.data.name },
    });
  }

  @UseGuards(VerifiedEmployerGuard, CsrfGuard)
  @Post('shortlists/:id/items')
  async addItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') shortlistId: string,
    @Body() body: unknown,
  ) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    const parsed = AddShortlistItemSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const shortlist = await this.prisma.shortlist.findFirst({
      where: { id: shortlistId, employerId: user.employerId },
    });
    if (!shortlist) throw new NotFoundException('Shortlist not found');

    const profile = await this.prisma.professionalProfile.findFirst({
      where: { id: parsed.data.profileId, status: 'APPROVED', isPublic: true },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Approved public profile not found');

    const item = await this.prisma.shortlistItem.upsert({
      where: { shortlistId_profileId: { shortlistId, profileId: profile.id } },
      update: { note: parsed.data.note },
      create: { shortlistId, profileId: profile.id, note: parsed.data.note },
    });

    // Ensure pipeline reflects at least SHORTLISTED
    await this.prisma.pipelineEntry.upsert({
      where: { employerId_profileId: { employerId: user.employerId, profileId: profile.id } },
      update: {},
      create: { employerId: user.employerId, profileId: profile.id, stage: 'SHORTLISTED', note: parsed.data.note },
    });

    return item;
  }

  @UseGuards(VerifiedEmployerGuard, CsrfGuard)
  @Delete('shortlists/:id/items/:profileId')
  async removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') shortlistId: string,
    @Param('profileId') profileId: string,
  ) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    const shortlist = await this.prisma.shortlist.findFirst({
      where: { id: shortlistId, employerId: user.employerId },
    });
    if (!shortlist) throw new NotFoundException('Shortlist not found');

    await this.prisma.shortlistItem.deleteMany({
      where: { shortlistId, profileId },
    });
    return { removed: true };
  }

  @UseGuards(VerifiedEmployerGuard)
  @Get('pipeline')
  async listPipeline(@CurrentUser() user: AuthenticatedUser) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    return this.prisma.pipelineEntry.findMany({
      where: { employerId: user.employerId },
      include: {
        profile: { select: { id: true, slug: true, displayName: true, headline: true, country: true, timezone: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  @UseGuards(VerifiedEmployerGuard, CsrfGuard)
  @Post('pipeline')
  async upsertPipeline(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    const parsed = UpsertPipelineSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const existing = await this.prisma.pipelineEntry.findUnique({
      where: { employerId_profileId: { employerId: user.employerId, profileId: parsed.data.profileId } },
    });

    if (existing && existing.stage !== parsed.data.stage) {
      assertTransition('Pipeline', PIPELINE_TRANSITIONS, existing.stage, parsed.data.stage);
    }

    const entry = await this.prisma.pipelineEntry.upsert({
      where: { employerId_profileId: { employerId: user.employerId, profileId: parsed.data.profileId } },
      update: { stage: parsed.data.stage, note: parsed.data.note },
      create: {
        employerId: user.employerId,
        profileId: parsed.data.profileId,
        stage: parsed.data.stage,
        note: parsed.data.note,
      },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: `PIPELINE_${parsed.data.stage}`,
      entityType: 'PipelineEntry',
      entityId: entry.id,
    });

    return entry;
  }

  @UseGuards(VerifiedEmployerGuard)
  @Get('hires')
  async listHires(@CurrentUser() user: AuthenticatedUser) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    return this.prisma.employmentRecord.findMany({
      where: { employerId: user.employerId },
      include: {
        profile: { select: { id: true, slug: true, displayName: true, headline: true, country: true, timezone: true } },
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  @UseGuards(VerifiedEmployerGuard, CsrfGuard)
  @Post('hires')
  async recordHire(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    const parsed = RecordHireSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const record = await this.prisma.$transaction(async (tx) => {
      const created = await tx.employmentRecord.create({
        data: {
          employerId: user.employerId!,
          profileId: parsed.data.profileId,
          roleTitle: parsed.data.roleTitle,
          status: 'ACTIVE',
          startedAt: new Date(parsed.data.startedAt),
          compAmountMinor: parsed.data.compAmountMinor,
          compCurrency: parsed.data.compCurrency,
          compPeriod: parsed.data.compPeriod,
          outcomeSummary: parsed.data.outcomeSummary,
        },
      });
      await tx.pipelineEntry.upsert({
        where: { employerId_profileId: { employerId: user.employerId!, profileId: parsed.data.profileId } },
        update: { stage: 'HIRED' },
        create: { employerId: user.employerId!, profileId: parsed.data.profileId, stage: 'HIRED' },
      });
      return created;
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'EMPLOYMENT_HIRED',
      entityType: 'EmploymentRecord',
      entityId: record.id,
    });

    return record;
  }

  @UseGuards(VerifiedEmployerGuard)
  @Get('interviews')
  async listCompanyInterviews(@CurrentUser() user: AuthenticatedUser) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    return this.prisma.interviewRequest.findMany({
      where: { employerId: user.employerId },
      include: {
        profile: { select: { id: true, slug: true, displayName: true, headline: true, country: true, timezone: true } },
        events: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
      orderBy: { startsAtUtc: 'desc' },
    });
  }
}

@Module({ controllers: [EmployersController] })
export class EmployersModule {}
