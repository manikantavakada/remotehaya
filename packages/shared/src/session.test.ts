import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPortalFetch, portalCsrfToken, selectPortalSession } from './session.js';

const cookies = {
  rh_session_professional: 'professional-session',
  rh_csrf_professional: 'professional-csrf',
  rh_session_employer: 'employer-session',
  rh_csrf_employer: 'employer-csrf',
  rh_session_staff: 'staff-session',
  rh_csrf_staff: 'staff-csrf',
  rh_session: 'staff-session',
  rh_csrf: 'staff-csrf',
  rh_active_portal: 'staff',
};

describe('portal sessions', () => {
  it.each([
    ['/api/v1/pro/profile', 'professional'],
    ['/api/v1/company/overview', 'employer'],
    ['/api/v1/admin/overview', 'staff'],
    ['/api/v1/auth/mfa/setup', 'staff'],
  ])('keeps %s signed in after another portal signs in', (pathname, portal) => {
    expect(selectPortalSession(pathname!, 'staff', cookies)).toEqual({
      portal,
      sessionToken: `${portal}-session`,
      csrfToken: `${portal}-csrf`,
    });
  });

  it.each(['professional', 'employer', 'staff'])('restores %s on shared endpoints', (portal) => {
    expect(selectPortalSession('/api/v1/auth/me', portal, cookies).sessionToken).toBe(
      `${portal}-session`,
    );
    expect(selectPortalSession('/api/v1/support/cases', portal, cookies).csrfToken).toBe(
      `${portal}-csrf`,
    );
  });

  it('accepts existing shared-cookie sessions during rollout', () => {
    expect(
      selectPortalSession('/api/v1/auth/me', 'employer', {
        rh_session: 'old-session',
        rh_csrf: 'old-csrf',
      }),
    ).toEqual({ portal: 'employer', sessionToken: 'old-session', csrfToken: 'old-csrf' });
  });

  it('does not borrow another portal csrf token when its own token is missing', () => {
    expect(
      selectPortalSession('/api/v1/company/overview', undefined, {
        rh_session_employer: 'employer-session',
        rh_csrf: 'staff-csrf',
      }).csrfToken,
    ).toBeUndefined();
  });

  it('reads the matching browser csrf cookie after role switching', () => {
    const browserCookies =
      'rh_csrf=staff-csrf; rh_csrf_professional=professional-csrf; rh_csrf_employer=employer-csrf';
    expect(portalCsrfToken(browserCookies, 'employer')).toBe('employer-csrf');
    expect(portalCsrfToken(browserCookies, 'professional')).toBe('professional-csrf');
    expect(portalCsrfToken('rh_csrf=old-csrf', 'staff')).toBe('old-csrf');
  });
});

describe('portal requests', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends portal identity and cookies without losing mutation headers or body', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    await createPortalFetch('professional')('https://example.test/api/v1/support/cases', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'content-type': 'application/json', 'x-csrf-token': 'professional-csrf' },
      body: '{"subject":"Test"}',
    });
    const options = fetch.mock.calls[0]![1]!;
    expect(new Headers(options.headers).get('x-remotehaya-portal')).toBe('professional');
    expect(new Headers(options.headers).get('x-csrf-token')).toBe('professional-csrf');
    expect(options).toMatchObject({
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      body: '{"subject":"Test"}',
    });
  });
});
