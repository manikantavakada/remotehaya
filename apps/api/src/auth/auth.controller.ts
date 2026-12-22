import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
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
  ACTIVE_PORTAL_COOKIE,
  CSRF_COOKIES,
  SESSION_COOKIES,
  sessionPortalForRole,
  type UserRole,
} from '@remotehaya/shared';
import type { Request, Response } from 'express';
import { CurrentUser, Public, type AuthenticatedUser } from './auth.decorators';
import { CSRF_COOKIE_NAME, CsrfGuard, SESSION_COOKIE_NAME, SessionAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';

function setAuthCookies(
  res: Response,
  sessionToken: string,
  csrfToken: string,
  expiresAt: Date,
  role: UserRole,
) {
  const secure = process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAMESITE === 'none' ? 'none' : 'lax';
  const portal = sessionPortalForRole(role);
  const options = {
    secure: sameSite === 'none' ? true : secure,
    sameSite: sameSite as 'none' | 'lax',
    expires: expiresAt,
    path: '/',
  };
  res.cookie(SESSION_COOKIES[portal], sessionToken, { ...options, httpOnly: true });
  res.cookie(CSRF_COOKIES[portal], csrfToken, { ...options, httpOnly: false });
  res.cookie(ACTIVE_PORTAL_COOKIE, portal, { ...options, httpOnly: true });
  // Keep existing clients working while they refresh onto the scoped-cookie release.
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
    setAuthCookies(
      res,
      result.rawSessionToken,
      result.csrfToken,
      result.expiresAt,
      result.user.role,
    );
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
    setAuthCookies(
      res,
      result.rawSessionToken,
      result.csrfToken,
      result.expiresAt,
      result.user.role,
    );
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
    setAuthCookies(
      res,
      result.rawSessionToken,
      result.csrfToken,
      result.expiresAt,
      result.user.role,
    );
    return { user: result.user, csrfToken: result.csrfToken };
  }

  @UseGuards(SessionAuthGuard, CsrfGuard)
  @HttpCode(200)
  @Post('sign-out')
  async signOut(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.revokeSession(user.sessionId, user.id);
    const portal = sessionPortalForRole(user.role);
    res.clearCookie(SESSION_COOKIES[portal], { path: '/' });
    res.clearCookie(CSRF_COOKIES[portal], { path: '/' });
    if (req.cookies?.[ACTIVE_PORTAL_COOKIE] === portal)
      res.clearCookie(ACTIVE_PORTAL_COOKIE, { path: '/' });
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
    return { signedOut: true };
  }

  @UseGuards(SessionAuthGuard)
  @Get('me')
  @Header('Cache-Control', 'private, no-store')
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
