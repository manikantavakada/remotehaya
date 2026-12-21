import { BadRequestException, Body, Controller, Get, Module, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, type AuthenticatedUser } from '../auth/auth.decorators';
import { CsrfGuard, SessionAuthGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';

const CreateCaseSchema = z.object({
  subject: z.string().trim().min(4).max(160),
  description: z.string().trim().min(10).max(2500),
});

@ApiTags('support')
@UseGuards(SessionAuthGuard)
@Controller('support')
export class SupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('cases')
  listOwnCases(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.supportCase.findMany({
      where: { requesterId: user.id },
      orderBy: { updatedAt: 'desc' },
    });
  }

  @UseGuards(CsrfGuard)
  @Post('cases')
  createCase(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = CreateCaseSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.prisma.supportCase.create({
      data: {
        requesterId: user.id,
        subject: parsed.data.subject,
        description: parsed.data.description,
        status: 'OPEN',
      },
    });
  }
}

@Module({ controllers: [SupportController] })
export class SupportModule {}
