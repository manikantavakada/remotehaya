import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthenticatedUser } from '../auth/auth.decorators';
import { CsrfGuard, RolesGuard, SessionAuthGuard, VerifiedEmployerGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';

const CreateShortlistSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

const AddShortlistItemSchema = z.object({
  profileId: z.string().uuid(),
  note: z.string().trim().max(500).optional(),
});

@ApiTags('company')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles('EMPLOYER')
@Controller('company')
export class EmployersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  async getOverview(@CurrentUser() user: AuthenticatedUser) {
    const employer = await this.prisma.employerAccount.findUnique({
      where: { userId: user.id },
      select: { id: true, companyName: true, status: true, statusReason: true, verifiedAt: true },
    });
    if (!employer) throw new NotFoundException('Employer account not found');
    return employer;
  }

  @UseGuards(VerifiedEmployerGuard)
  @Get('shortlists')
  async listShortlists(@CurrentUser() user: AuthenticatedUser) {
    if (!user.employerId) throw new NotFoundException('Employer account not found');
    return this.prisma.shortlist.findMany({
      where: { employerId: user.employerId },
      include: { items: { select: { id: true, profileId: true, note: true, createdAt: true } } },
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

    return this.prisma.shortlistItem.upsert({
      where: { shortlistId_profileId: { shortlistId, profileId: profile.id } },
      update: { note: parsed.data.note },
      create: { shortlistId, profileId: profile.id, note: parsed.data.note },
    });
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
}

@Module({ controllers: [EmployersController] })
export class EmployersModule {}
