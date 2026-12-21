import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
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
  INTERVIEW_TRANSITIONS,
  InterviewFormatSchema,
  InterviewStatusSchema,
} from '@remotehaya/shared';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthenticatedUser } from '../auth/auth.decorators';
import { CsrfGuard, RolesGuard, SessionAuthGuard, VerifiedEmployerGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';

export function buildIcsInvite(input: {
  uid: string;
  summary: string;
  description: string;
  startsAtUtc: Date;
  endsAtUtc: Date;
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RemoteHaya//Interviews//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${input.uid}@remotehaya`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(input.startsAtUtc)}`,
    `DTEND:${fmt(input.endsAtUtc)}`,
    `SUMMARY:${input.summary.replace(/[\r\n]/g, ' ')}`,
    `DESCRIPTION:${input.description.replace(/[\r\n]/g, '\\n')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function hasOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

const CreateInterviewSchema = z.object({
  profileId: z.string().uuid(),
  startsAtUtc: z.string().datetime(),
  durationMinutes: z.number().int().min(15).max(180),
  employerTimezone: z.string().trim().min(1).max(64),
  format: InterviewFormatSchema,
  message: z.string().trim().max(1500).optional(),
});

const RespondInterviewSchema = z.object({
  status: InterviewStatusSchema,
  note: z.string().trim().max(1000).optional(),
});

@ApiTags('interviews')
@UseGuards(SessionAuthGuard, RolesGuard)
@Controller('interviews')
export class InterviewsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @UseGuards(VerifiedEmployerGuard, CsrfGuard)
  @Roles('EMPLOYER')
  @Post()
  async requestInterview(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    if (!user.employerId) throw new ForbiddenException('Employer account required');
    const parsed = CreateInterviewSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const profile = await this.prisma.professionalProfile.findFirst({
      where: { id: parsed.data.profileId, status: 'APPROVED', isPublic: true },
      select: { id: true, timezone: true },
    });
    if (!profile) throw new NotFoundException('Approved public profile not found');

    const startsAtUtc = new Date(parsed.data.startsAtUtc);
    const endsAtUtc = new Date(startsAtUtc.getTime() + parsed.data.durationMinutes * 60_000);

    const created = await this.prisma.$transaction(async (tx) => {
      const req = await tx.interviewRequest.create({
        data: {
          employerId: user.employerId!,
          profileId: profile.id,
          startsAtUtc,
          endsAtUtc,
          durationMinutes: parsed.data.durationMinutes,
          employerTimezone: parsed.data.employerTimezone,
          professionalTimezone: profile.timezone,
          format: parsed.data.format,
          message: parsed.data.message,
          status: 'PENDING',
        },
      });
      await tx.interviewEvent.create({
        data: {
          interviewId: req.id,
          fromStatus: null,
          toStatus: 'PENDING',
          actorUserId: user.id,
          note: parsed.data.message ?? null,
        },
      });
      return req;
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'INTERVIEW_REQUESTED',
      entityType: 'InterviewRequest',
      entityId: created.id,
    });

    return {
      interview: created,
      icsPreview: buildIcsInvite({
        uid: created.id,
        summary: 'RemoteHaya Interview Request',
        description: parsed.data.message ?? 'Interview scheduled via RemoteHaya',
        startsAtUtc,
        endsAtUtc,
      }),
    };
  }

  @UseGuards(CsrfGuard)
  @Roles('PROFESSIONAL', 'EMPLOYER')
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = RespondInterviewSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const interview = await this.prisma.interviewRequest.findUnique({ where: { id } });
    if (!interview) throw new NotFoundException('Interview request not found');

    const isOwnerEmployer = user.role === 'EMPLOYER' && interview.employerId === user.employerId;
    const isOwnerPro = user.role === 'PROFESSIONAL' && interview.profileId === user.profileId;
    if (!isOwnerEmployer && !isOwnerPro) {
      throw new ForbiddenException('Not authorized for this interview');
    }

    assertTransition('Interview', INTERVIEW_TRANSITIONS, interview.status, parsed.data.status);

    if (parsed.data.status === 'ACCEPTED') {
      const conflicts = await this.prisma.interviewRequest.findMany({
        where: {
          id: { not: interview.id },
          profileId: interview.profileId,
          status: 'ACCEPTED',
          startsAtUtc: { lt: interview.endsAtUtc },
          endsAtUtc: { gt: interview.startsAtUtc },
        },
        select: { id: true },
      });
      if (conflicts.length > 0) {
        throw new ConflictException('This time overlaps an already accepted interview');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const req = await tx.interviewRequest.update({
        where: { id: interview.id },
        data: { status: parsed.data.status, outcomeNote: parsed.data.note },
      });
      await tx.interviewEvent.create({
        data: {
          interviewId: interview.id,
          fromStatus: interview.status,
          toStatus: parsed.data.status,
          actorUserId: user.id,
          note: parsed.data.note ?? null,
        },
      });
      return req;
    });

    await this.audit.record({
      actorUserId: user.id,
      action: `INTERVIEW_${parsed.data.status}`,
      entityType: 'InterviewRequest',
      entityId: interview.id,
    });

    return updated;
  }
}

@Module({ controllers: [InterviewsController] })
export class InterviewsModule {}
