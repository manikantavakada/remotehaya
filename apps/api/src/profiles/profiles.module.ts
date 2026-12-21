import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { assertTransition, AvailabilityStatusSchema, PROFILE_TRANSITIONS } from '@remotehaya/shared';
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

@ApiTags('pro')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles('PROFESSIONAL')
@Controller('pro')
export class ProfilesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get('profile')
  async getOwnProfile(@CurrentUser() user: AuthenticatedUser) {
    const profile = await this.prisma.professionalProfile.findUnique({
      where: { userId: user.id },
      include: {
        availability: true,
        primaryCategory: { select: { slug: true, name: true } },
        roles: { include: { role: { select: { slug: true, name: true } } } },
        skills: { include: { skill: { select: { slug: true, name: true } } } },
        credentials: { orderBy: { createdAt: 'desc' } },
        languages: true,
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
      create: {
        profileId: profile.id,
        timezone: profile.timezone,
        ...parsed.data,
      },
    });
  }
}

@Module({ controllers: [ProfilesController] })
export class ProfilesModule {}
