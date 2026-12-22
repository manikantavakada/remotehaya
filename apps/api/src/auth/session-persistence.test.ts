import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { CryptoService } from '../crypto/crypto.service';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import { CsrfGuard, SessionAuthGuard } from './auth.guards';
import type { AuthenticatedUser } from './auth.decorators';

const crypto = new CryptoService();
const allCookies = {
  rh_session_professional: 'professional-token',
  rh_csrf_professional: 'professional-csrf',
  rh_session_employer: 'employer-token',
  rh_csrf_employer: 'employer-csrf',
  rh_session_staff: 'staff-token',
  rh_csrf_staff: 'staff-csrf',
  rh_session: 'staff-token',
  rh_csrf: 'staff-csrf',
  rh_active_portal: 'staff',
};
function context(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}
function guard() {
  const sessions = new Map(
    [
      ['professional-token', 'PROFESSIONAL'],
      ['employer-token', 'EMPLOYER'],
      ['staff-token', 'ADMIN'],
    ].map(([token, role]) => [
      crypto.sha256(token!),
      {
        id: `${role}-session`,
        expiresAt: new Date(Date.now() + 60000),
        revokedAt: null,
        user: {
          id: `${role}-user`,
          role,
          status: 'ACTIVE',
          email: `${role}@example.test`,
          mfaEnabled: true,
          emailVerifiedAt: null,
          professionalProfile: null,
          employerAccount: null,
        },
      },
    ]),
  );
  return new SessionAuthGuard(
    {
      session: { findUnique: vi.fn(({ where }) => sessions.get(where.tokenHash)) },
    } as unknown as PrismaService,
    crypto,
    { getAllAndOverride: () => false } as unknown as Reflector,
  );
}

describe('persisted portal authentication', () => {
  it.each([
    ['professional', 'PROFESSIONAL'],
    ['employer', 'EMPLOYER'],
    ['staff', 'ADMIN'],
  ])('restores %s with every portal logged in', async (portal, role) => {
    const request: Record<string, any> = {
      path: '/api/v1/auth/me',
      headers: { 'x-remotehaya-portal': portal },
      cookies: allCookies,
    };
    expect(await guard().canActivate(context(request))).toBe(true);
    expect(request.user.role).toBe(role);
  });

  it('keeps existing matching legacy sessions valid', async () => {
    const request = {
      path: '/api/v1/auth/me',
      headers: { 'x-remotehaya-portal': 'employer' },
      cookies: { rh_session: 'employer-token' },
    };
    expect(await guard().canActivate(context(request))).toBe(true);
  });

  it('rejects a different-role legacy session instead of switching dashboard identity', async () => {
    const request = {
      path: '/api/v1/auth/me',
      headers: { 'x-remotehaya-portal': 'employer' },
      cookies: { rh_session: 'staff-token' },
    };
    await expect(guard().canActivate(context(request))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects unknown scoped tokens even when a legacy token is present', async () => {
    const request = {
      path: '/api/v1/auth/me',
      headers: { 'x-remotehaya-portal': 'employer' },
      cookies: { ...allCookies, rh_session_employer: 'revoked-token' },
    };
    await expect(guard().canActivate(context(request))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it.each([
    ['PROFESSIONAL', 'professional'],
    ['EMPLOYER', 'employer'],
    ['ADMIN', 'staff'],
  ])(
    'sets persistent cookies scoped to %s without overwriting other portal cookies',
    async (role, portal) => {
      const expiresAt = new Date(Date.now() + 7 * 86400000);
      const auth = {
        signIn: vi
          .fn()
          .mockResolvedValue({
            user: { role },
            rawSessionToken: 'new-session',
            csrfToken: 'new-csrf',
            expiresAt,
          }),
      };
      const controller = new AuthController(auth as unknown as AuthService);
      const response = { cookie: vi.fn() };
      await controller.signIn(
        {
          email: 'test@example.test',
          password: 'ValidPassword!',
          portal: portal === 'staff' ? 'staff' : 'public',
        },
        { headers: {} } as Request,
        response as unknown as Response,
      );
      expect(response.cookie).toHaveBeenCalledWith(
        `rh_session_${portal}`,
        'new-session',
        expect.objectContaining({ httpOnly: true, expires: expiresAt, path: '/' }),
      );
      expect(response.cookie).toHaveBeenCalledWith(
        `rh_csrf_${portal}`,
        'new-csrf',
        expect.objectContaining({ httpOnly: false, expires: expiresAt, path: '/' }),
      );
      for (const other of ['professional', 'employer', 'staff'].filter(
        (candidate) => candidate !== portal,
      )) {
        expect(response.cookie).not.toHaveBeenCalledWith(
          `rh_session_${other}`,
          expect.anything(),
          expect.anything(),
        );
      }
    },
  );

  it('validates csrf against the selected portal', () => {
    const request = {
      path: '/api/v1/support/cases',
      method: 'POST',
      headers: { 'x-remotehaya-portal': 'employer', 'x-csrf-token': 'employer-csrf' },
      cookies: allCookies,
    };
    expect(new CsrfGuard(crypto).canActivate(context(request))).toBe(true);
    request.headers['x-csrf-token'] = 'staff-csrf';
    expect(() => new CsrfGuard(crypto).canActivate(context(request))).toThrow(ForbiddenException);
  });

  it('signs out only the selected portal', async () => {
    const auth = { revokeSession: vi.fn() };
    const controller = new AuthController(auth as unknown as AuthService);
    const response = { clearCookie: vi.fn() };
    await controller.signOut(
      { id: 'employer-user', role: 'EMPLOYER', sessionId: 'employer-session' } as AuthenticatedUser,
      { cookies: allCookies } as unknown as Request,
      response as unknown as Response,
    );
    expect(auth.revokeSession).toHaveBeenCalledWith('employer-session', 'employer-user');
    expect(response.clearCookie).toHaveBeenCalledWith('rh_session_employer', { path: '/' });
    expect(response.clearCookie).not.toHaveBeenCalledWith(
      'rh_session_professional',
      expect.anything(),
    );
    expect(response.clearCookie).not.toHaveBeenCalledWith('rh_session_staff', expect.anything());
  });
});
