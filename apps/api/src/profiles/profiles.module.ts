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
import { Prisma } from '@prisma/client';
import {
  assertTransition,
  AvailabilityStatusSchema,
  CURRENCY_CODE_SCHEMA,
  PayPeriodSchema,
  PROFILE_TRANSITIONS,
} from '@remotehaya/shared';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthenticatedUser } from '../auth/auth.decorators';
import { CsrfGuard, RolesGuard, SessionAuthGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';

const UpdateProfileSchema = z.object({
  headline: z.string().trim().max(160).optional(),
  summary: z.string().trim().max(2500).optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  compAmountMinor: z.number().int().nonnegative().optional(),
  compCurrency: CURRENCY_CODE_SCHEMA.optional(),
  compPeriod: PayPeriodSchema.optional(),
  compPublic: z.boolean().optional(),
});

const UpdateVisibilitySchema = z.object({
  isPublic: z.boolean(),
  indexOptIn: z.boolean(),
});

const UpdateAvailabilitySchema = z.object({
  status: AvailabilityStatusSchema,
  hoursPerWeek: z.number().int().min(1).max(80).optional(),
  workingHours: z.string().trim().max(120).optional(),
  noticePeriod: z.string().trim().max(80).optional(),
});

const AddExperienceSchema = z.object({
  title: z.string().trim().min(2).max(140),
  company: z.string().trim().min(2).max(140),
  startDate: z.string().min(4).max(32),
  endDate: z.string().max(32).optional().nullable(),
  isCurrent: z.boolean().default(false),
  description: z.string().trim().max(2000).optional(),
});

const AddCredentialSchema = z.object({
  type: z.enum(['Education', 'Certification', 'License']),
  title: z.string().trim().min(2).max(160),
  issuer: z.string().trim().min(2).max(160),
  issuedYear: z.number().int().min(1950).max(2035).optional(),
});

const AddPortfolioSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(1000).optional(),
  url: z.string().trim().url('Enter a valid URL starting with https://').max(400),
});

const AddSkillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  yearsUsed: z.number().int().min(0).max(50).optional(),
});

const AddLanguageSchema = z.object({
  code: z.string().trim().min(2).max(10).transform((v) => v.toLowerCase()),
  name: z.string().trim().min(2).max(60),
  proficiency: z.enum(['Native', 'Fluent', 'Conversational', 'Basic']),
});

@ApiTags('pro')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles('PROFESSIONAL')
@Controller('pro')
export class ProfilesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async getProfileIdOrThrow(userId: string): Promise<string> {
    const profile = await this.prisma.professionalProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile.id;
  }

  @Get('profile')
  async getOwnProfile(@CurrentUser() user: AuthenticatedUser) {
    const profile = await this.prisma.professionalProfile.findUnique({
      where: { userId: user.id },
      include: {
        availability: true,
        primaryCategory: { select: { slug: true, name: true } },
        roles: { include: { role: { select: { slug: true, name: true } } } },
        skills: { include: { skill: { select: { id: true, slug: true, name: true } } } },
        experiences: { orderBy: { startDate: 'desc' } },
        portfolioItems: { orderBy: { createdAt: 'desc' } },
        credentials: { orderBy: { createdAt: 'desc' } },
        languages: { orderBy: { name: 'asc' } },
        revisions: { where: { status: 'PENDING_REVIEW' }, orderBy: { createdAt: 'desc' }, take: 5 },
        employmentRecords: {
          include: { employer: { select: { companyName: true } } },
          orderBy: { startedAt: 'desc' },
        },
        interviewRequests: {
          include: { employer: { select: { companyName: true, industry: true } } },
          orderBy: { startsAtUtc: 'desc' },
          take: 20,
        },
      },
    });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  @UseGuards(CsrfGuard)
  @Patch('profile')
  async updateProfile(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const profile = await this.prisma.professionalProfile.findUnique({ where: { userId: user.id } });
    if (!profile) throw new NotFoundException('Profile not found');

    if (profile.status === 'APPROVED') {
      const revision = await this.prisma.profileRevision.create({
        data: {
          profileId: profile.id,
          payload: parsed.data as Prisma.InputJsonValue,
          status: 'PENDING_REVIEW',
        },
      });
      await this.audit.record({
        actorUserId: user.id,
        action: 'PROFILE_REVISION_CREATED',
        entityType: 'ProfileRevision',
        entityId: revision.id,
      });
      return { revisionCreated: true, revision };
    }

    const updated = await this.prisma.professionalProfile.update({
      where: { id: profile.id },
      data: parsed.data,
    });
    return { revisionCreated: false, profile: updated };
  }

  @UseGuards(CsrfGuard)
  @Post('profile/submit')
  async submitProfile(@CurrentUser() user: AuthenticatedUser) {
    const profile = await this.prisma.professionalProfile.findUnique({ where: { userId: user.id } });
    if (!profile) throw new NotFoundException('Profile not found');

    assertTransition('Profile', PROFILE_TRANSITIONS, profile.status, 'SUBMITTED');

    const updated = await this.prisma.professionalProfile.update({
      where: { id: profile.id },
      data: { status: 'SUBMITTED', submittedAt: new Date() },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: 'PROFILE_SUBMITTED',
      entityType: 'ProfessionalProfile',
      entityId: profile.id,
    });
    return updated;
  }

  @UseGuards(CsrfGuard)
  @Patch('visibility')
  async updateVisibility(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = UpdateVisibilitySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.prisma.professionalProfile.update({
      where: { userId: user.id },
      data: parsed.data,
      select: { isPublic: true, indexOptIn: true, status: true },
    });
  }

  @UseGuards(CsrfGuard)
  @Patch('availability')
  async updateAvailability(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = UpdateAvailabilitySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.prisma.professionalProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, timezone: true },
    });
    if (!profile) throw new NotFoundException('Profile not found');
    return this.prisma.availability.upsert({
      where: { profileId: profile.id },
      update: parsed.data,
      create: { profileId: profile.id, timezone: profile.timezone, ...parsed.data },
    });
  }

  // ---- Work Experience ----
  @UseGuards(CsrfGuard)
  @Post('experiences')
  async addExperience(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = AddExperienceSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profileId = await this.getProfileIdOrThrow(user.id);
    return this.prisma.experience.create({
      data: {
        profileId,
        title: parsed.data.title,
        company: parsed.data.company,
        startDate: new Date(parsed.data.startDate),
        endDate: parsed.data.isCurrent || !parsed.data.endDate ? null : new Date(parsed.data.endDate),
        isCurrent: parsed.data.isCurrent,
        description: parsed.data.description,
        isPublic: true,
      },
    });
  }

  @UseGuards(CsrfGuard)
  @Delete('experiences/:id')
  async removeExperience(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const profileId = await this.getProfileIdOrThrow(user.id);
    await this.prisma.experience.deleteMany({ where: { id, profileId } });
    return { deleted: true };
  }

  // ---- Education / Schooling / Certifications ----
  @UseGuards(CsrfGuard)
  @Post('credentials')
  async addCredential(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = AddCredentialSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profileId = await this.getProfileIdOrThrow(user.id);
    return this.prisma.credential.create({
      data: {
        profileId,
        type: parsed.data.type,
        title: parsed.data.title,
        issuer: parsed.data.issuer,
        issuedYear: parsed.data.issuedYear,
        verificationStatus: 'SELF_DECLARED',
        isPublic: true,
      },
    });
  }

  @UseGuards(CsrfGuard)
  @Delete('credentials/:id')
  async removeCredential(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const profileId = await this.getProfileIdOrThrow(user.id);
    await this.prisma.credential.deleteMany({ where: { id, profileId } });
    return { deleted: true };
  }

  // ---- Portfolio & Resume URLs ----
  @UseGuards(CsrfGuard)
  @Post('portfolio')
  async addPortfolio(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = AddPortfolioSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profileId = await this.getProfileIdOrThrow(user.id);
    return this.prisma.portfolioItem.create({
      data: {
        profileId,
        title: parsed.data.title,
        description: parsed.data.description,
        url: parsed.data.url,
        isPublic: true,
      },
    });
  }

  @UseGuards(CsrfGuard)
  @Delete('portfolio/:id')
  async removePortfolio(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const profileId = await this.getProfileIdOrThrow(user.id);
    await this.prisma.portfolioItem.deleteMany({ where: { id, profileId } });
    return { deleted: true };
  }

  // ---- Skills ----
  @UseGuards(CsrfGuard)
  @Post('skills')
  async addSkill(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = AddSkillSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profileId = await this.getProfileIdOrThrow(user.id);
    const slug = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) throw new BadRequestException('Invalid skill name');

    const skill = await this.prisma.skill.upsert({
      where: { slug },
      update: {},
      create: { slug, name: parsed.data.name },
    });

    return this.prisma.profileSkill.upsert({
      where: { profileId_skillId: { profileId, skillId: skill.id } },
      update: { yearsUsed: parsed.data.yearsUsed },
      create: { profileId, skillId: skill.id, yearsUsed: parsed.data.yearsUsed },
      include: { skill: true },
    });
  }

  @UseGuards(CsrfGuard)
  @Delete('skills/:skillId')
  async removeSkill(@CurrentUser() user: AuthenticatedUser, @Param('skillId') skillId: string) {
    const profileId = await this.getProfileIdOrThrow(user.id);
    await this.prisma.profileSkill.deleteMany({ where: { profileId, skillId } });
    return { deleted: true };
  }

  // ---- Languages ----
  @UseGuards(CsrfGuard)
  @Post('languages')
  async addLanguage(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = AddLanguageSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profileId = await this.getProfileIdOrThrow(user.id);
    return this.prisma.language.upsert({
      where: { profileId_code: { profileId, code: parsed.data.code } },
      update: { name: parsed.data.name, proficiency: parsed.data.proficiency },
      create: { profileId, ...parsed.data },
    });
  }

  @UseGuards(CsrfGuard)
  @Delete('languages/:id')
  async removeLanguage(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const profileId = await this.getProfileIdOrThrow(user.id);
    await this.prisma.language.deleteMany({ where: { id, profileId } });
    return { deleted: true };
  }

  // ---- Membership Terms Acceptance & Pilot Fee Tracking (No Online Payments) ----
  @Get('membership')
  async getMembership(@CurrentUser() user: AuthenticatedUser) {
    const profileId = await this.getProfileIdOrThrow(user.id);
    const [latestTerms, acceptances, activeRule, statements] = await this.prisma.$transaction([
      this.prisma.membershipTermsVersion.findFirst({ orderBy: { createdAt: 'desc' } }),
      this.prisma.termsAcceptance.findMany({
        where: { userId: user.id },
        include: { termsVersion: { select: { version: true, title: true, isDraft: true } } },
        orderBy: { acceptedAt: 'desc' },
      }),
      this.prisma.feeRule.findFirst({ where: { isActive: true }, orderBy: { createdAt: 'desc' } }),
      this.prisma.statement.findMany({
        where: { profileId },
        orderBy: { periodStart: 'desc' },
        take: 24,
      }),
    ]);

    return {
      paymentsEnabled: process.env.PAYMENTS_ENABLED === 'true',
      latestTerms,
      acceptances,
      activeFeeRule: activeRule,
      statements,
    };
  }

  @UseGuards(CsrfGuard)
  @Post('membership/accept-terms')
  async acceptTerms(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { termsVersionId?: string },
  ) {
    const termsId = body?.termsVersionId;
    if (!termsId) throw new BadRequestException('termsVersionId is required');
    const version = await this.prisma.membershipTermsVersion.findUnique({ where: { id: termsId } });
    if (!version) throw new NotFoundException('Terms version not found');

    const acceptance = await this.prisma.termsAcceptance.upsert({
      where: { userId_termsVersionId: { userId: user.id, termsVersionId: version.id } },
      update: {},
      create: {
        userId: user.id,
        termsVersionId: version.id,
      },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'MEMBERSHIP_TERMS_ACCEPTED',
      entityType: 'TermsAcceptance',
      entityId: acceptance.id,
      metadata: { version: version.version, isDraft: version.isDraft },
    });

    return acceptance;
  }
}

@Module({ controllers: [ProfilesController] })
export class ProfilesModule {}
