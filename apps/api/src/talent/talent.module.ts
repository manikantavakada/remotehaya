import { BadRequestException, Controller, Get, Module, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { TalentSearchQuerySchema } from '@remotehaya/shared';
import { PrismaService } from '../prisma/prisma.service';

export const PUBLIC_PROFILE_SELECT = {
  id: true,
  slug: true,
  displayName: true,
  headline: true,
  summary: true,
  country: true,
  timezone: true,
  yearsExperience: true,
  updatedAt: true,
  primaryCategory: { select: { slug: true, name: true } },
  roles: {
    select: {
      isPrimary: true,
      backedByAssessment: true,
      role: { select: { slug: true, name: true } },
    },
  },
  skills: {
    select: {
      yearsUsed: true,
      skill: { select: { slug: true, name: true } },
    },
  },
  languages: {
    select: { code: true, name: true, proficiency: true },
  },
  availability: {
    select: { status: true, hoursPerWeek: true, timezone: true, workingHours: true },
  },
} as const satisfies Prisma.ProfessionalProfileSelect;

@ApiTags('talent')
@Controller('talent')
export class TalentController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async search(@Query() rawQuery: Record<string, unknown>) {
    const parsed = TalentSearchQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const q = parsed.data;
    const where: Prisma.ProfessionalProfileWhereInput = {
      status: 'APPROVED',
      isPublic: true,
    };

    if (q.category) where.primaryCategory = { slug: q.category };
    if (q.country) where.country = q.country.toUpperCase();
    if (q.timezone) where.timezone = { contains: q.timezone, mode: 'insensitive' };
    if (q.availability) where.availability = { status: q.availability };
    if (q.experienceMin !== undefined || q.experienceMax !== undefined) {
      where.yearsExperience = {
        gte: q.experienceMin,
        lte: q.experienceMax,
      };
    }
    if (q.skills) {
      const slugs = q.skills.split(',').map((s) => s.trim()).filter(Boolean);
      if (slugs.length > 0) {
        where.skills = { some: { skill: { slug: { in: slugs } } } };
      }
    }
    if (q.q) {
      where.OR = [
        { displayName: { contains: q.q, mode: 'insensitive' } },
        { headline: { contains: q.q, mode: 'insensitive' } },
        { summary: { contains: q.q, mode: 'insensitive' } },
        { skills: { some: { skill: { name: { contains: q.q, mode: 'insensitive' } } } } },
        { roles: { some: { role: { name: { contains: q.q, mode: 'insensitive' } } } } },
      ];
    }
    if (q.compCurrency && q.compPeriod && (q.compMinMinor !== undefined || q.compMaxMinor !== undefined)) {
      where.compPublic = true;
      where.compCurrency = q.compCurrency;
      where.compPeriod = q.compPeriod;
      where.compAmountMinor = {
        gte: q.compMinMinor,
        lte: q.compMaxMinor,
      };
    }

    const skip = (q.page - 1) * q.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.professionalProfile.findMany({
        where,
        select: PUBLIC_PROFILE_SELECT,
        orderBy: q.sort === 'updated' ? { updatedAt: 'desc' } : [{ updatedAt: 'desc' }, { displayName: 'asc' }],
        skip,
        take: q.limit,
      }),
      this.prisma.professionalProfile.count({ where }),
    ]);

    return {
      items,
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    };
  }

  @Get(':slug')
  async getPublicProfile(@Param('slug') slug: string) {
    const profile = await this.prisma.professionalProfile.findFirst({
      where: { slug, status: 'APPROVED', isPublic: true },
      select: {
        ...PUBLIC_PROFILE_SELECT,
        experiences: {
          where: { isPublic: true },
          select: { title: true, company: true, startDate: true, endDate: true, isCurrent: true, description: true },
          orderBy: { startDate: 'desc' },
        },
        portfolioItems: {
          where: { isPublic: true },
          select: { title: true, description: true, url: true },
        },
        credentials: {
          where: { isPublic: true },
          select: { type: true, title: true, issuer: true, issuedYear: true, verificationStatus: true },
        },
      },
    });
    if (!profile) {
      throw new NotFoundException('Profile not found');
    }
    return profile;
  }
}

@Module({ controllers: [TalentController] })
export class TalentModule {}
