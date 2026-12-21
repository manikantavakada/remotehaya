import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  RegisterEmployerSchema,
  RegisterProfessionalSchema,
  SignInSchema,
} from '@remotehaya/shared';
import type { Request, Response } from 'express';
import { CurrentUser, Public, type AuthenticatedUser } from './auth.decorators';
import { CSRF_COOKIE_NAME, CsrfGuard, SESSION_COOKIE_NAME, SessionAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';

function setAuthCookies(res: Response, sessionToken: string, csrfToken: string, expiresAt: Date) {
  const secure = process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAMESITE === 'none' ? 'none' : 'lax';
  res.cookie(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: sameSite === 'none' ? true : secure,
    sameSite,
    expires: expiresAt,
    path: '/',
  });
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: sameSite === 'none' ? true : secure,
    sameSite,
    expires: expiresAt,
    path: '/',
  });
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register/professional')
  async registerProfessional(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = RegisterProfessionalSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const result = await this.auth.registerProfessional(parsed.data, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    setAuthCookies(res, result.rawSessionToken, result.csrfToken, result.expiresAt);
    return { user: result.user, csrfToken: result.csrfToken };
  }

  @Public()
  @Post('register/employer')
  async registerEmployer(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = RegisterEmployerSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const result = await this.auth.registerEmployer(parsed.data, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    setAuthCookies(res, result.rawSessionToken, result.csrfToken, result.expiresAt);
    return { user: result.user, csrfToken: result.csrfToken };
  }

  @Public()
  @HttpCode(200)
  @Post('sign-in')
  async signIn(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = SignInSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const rawPortal = (body as { portal?: unknown } | null)?.portal;
    const portal = rawPortal === 'staff' ? 'staff' : rawPortal === 'public' ? 'public' : undefined;
    const result = await this.auth.signIn(
      { ...parsed.data, portal },
      {
        ip: req.ip,
        ua: req.headers['user-agent'],
      },
    );
    setAuthCookies(res, result.rawSessionToken, result.csrfToken, result.expiresAt);
    return { user: result.user, csrfToken: result.csrfToken };
  }

  @UseGuards(SessionAuthGuard, CsrfGuard)
  @HttpCode(200)
  @Post('sign-out')
  async signOut(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.revokeSession(user.sessionId, user.id);
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
    return { signedOut: true };
  }

  @UseGuards(SessionAuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: Boolean(user.emailVerifiedAt),
      mfaEnabled: user.mfaEnabled,
      employerId: user.employerId ?? null,
      employerStatus: user.employerStatus ?? null,
      profileId: user.profileId ?? null,
    };
  }

  @UseGuards(SessionAuthGuard, CsrfGuard)
  @Post('mfa/setup')
  setupMfa(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.setupStaffMfa(user);
  }

  @UseGuards(SessionAuthGuard, CsrfGuard)
  @HttpCode(200)
  @Post('mfa/confirm')
  confirmMfa(@CurrentUser() user: AuthenticatedUser, @Body() body: { code?: string }) {
    if (!body?.code || body.code.trim().length < 6) {
      throw new BadRequestException('Enter a valid 6-digit verification code');
    }
    return this.auth.confirmStaffMfa(user, body.code);
  }
}
