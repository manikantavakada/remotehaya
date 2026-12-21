import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { CryptoService } from '../crypto/crypto.service';
import { CsrfGuard, MfaRequiredGuard, VerifiedEmployerGuard } from './auth.guards';

function makeContext(req: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
}

describe('CryptoService', () => {
  const crypto = new CryptoService();

  it('hashes and verifies passwords with Argon2id', async () => {
    const hash = await crypto.hashPassword('StrongPass!2026');
    expect(hash.startsWith('$argon2')).toBe(true);
    expect(await crypto.verifyPassword(hash, 'StrongPass!2026')).toBe(true);
    expect(await crypto.verifyPassword(hash, 'WrongPassword')).toBe(false);
  });

  it('round-trips encrypted MFA secrets with AES-256-GCM', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const encrypted = crypto.encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(crypto.decryptSecret(encrypted)).toBe(secret);
  });
});

describe('Security guards', () => {
  it('blocks unverified employers from verified-only routes', () => {
    const guard = new VerifiedEmployerGuard();
    expect(() =>
      guard.canActivate(makeContext({ user: { role: 'EMPLOYER', employerStatus: 'PENDING' } })),
    ).toThrow(ForbiddenException);

    expect(
      guard.canActivate(makeContext({ user: { role: 'EMPLOYER', employerStatus: 'VERIFIED' } })),
    ).toBe(true);
  });

  it('requires MFA for ADMIN and SUPPORT staff accounts', () => {
    const guard = new MfaRequiredGuard();
    expect(() =>
      guard.canActivate(makeContext({ user: { role: 'ADMIN', mfaEnabled: false } })),
    ).toThrow(ForbiddenException);
    expect(
      guard.canActivate(makeContext({ user: { role: 'ADMIN', mfaEnabled: true } })),
    ).toBe(true);
  });

  it('validates CSRF tokens on mutating requests', () => {
    const guard = new CsrfGuard(new CryptoService());
    expect(guard.canActivate(makeContext({ method: 'GET', cookies: {}, headers: {} }))).toBe(true);
    expect(() =>
      guard.canActivate(
        makeContext({ method: 'POST', cookies: { rh_csrf: 'abc' }, headers: { 'x-csrf-token': 'xyz' } }),
      ),
    ).toThrow(ForbiddenException);
    expect(
      guard.canActivate(
        makeContext({ method: 'POST', cookies: { rh_csrf: 'abc' }, headers: { 'x-csrf-token': 'abc' } }),
      ),
    ).toBe(true);
  });
});
