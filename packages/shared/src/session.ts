import type { UserRole } from './enums.js';

export const SESSION_PORTALS = ['professional', 'employer', 'staff'] as const;
export type SessionPortal = (typeof SESSION_PORTALS)[number];
export const SESSION_PORTAL_HEADER = 'x-remotehaya-portal';
export const ACTIVE_PORTAL_COOKIE = 'rh_active_portal';
export const LEGACY_SESSION_COOKIE = 'rh_session';
export const LEGACY_CSRF_COOKIE = 'rh_csrf';
export const SESSION_COOKIES: Record<SessionPortal, string> = {
  professional: 'rh_session_professional',
  employer: 'rh_session_employer',
  staff: 'rh_session_staff',
};
export const CSRF_COOKIES: Record<SessionPortal, string> = {
  professional: 'rh_csrf_professional',
  employer: 'rh_csrf_employer',
  staff: 'rh_csrf_staff',
};

export function isSessionPortal(value: unknown): value is SessionPortal {
  return SESSION_PORTALS.some((portal) => portal === value);
}

export function sessionPortalForRole(role: UserRole): SessionPortal {
  return role === 'PROFESSIONAL' ? 'professional' : role === 'EMPLOYER' ? 'employer' : 'staff';
}

export function sessionPortalForPath(pathname: string): SessionPortal | undefined {
  const path = pathname.replace(/^\/api\/v1(?=\/|$)/, '');
  if (path === '/pro' || path.startsWith('/pro/')) return 'professional';
  if (path === '/company' || path.startsWith('/company/')) return 'employer';
  if (path === '/admin' || path.startsWith('/admin/') || path.startsWith('/auth/mfa/'))
    return 'staff';
  return undefined;
}

export function selectPortalSession(
  pathname: string,
  header: unknown,
  cookies: Record<string, string | undefined>,
) {
  const active = cookies[ACTIVE_PORTAL_COOKIE];
  const portal =
    sessionPortalForPath(pathname) ??
    (isSessionPortal(header) ? header : undefined) ??
    (isSessionPortal(active) && cookies[SESSION_COOKIES[active]] ? active : undefined) ??
    SESSION_PORTALS.find((candidate) => cookies[SESSION_COOKIES[candidate]]);
  const scoped = portal && cookies[SESSION_COOKIES[portal]];
  return {
    portal,
    sessionToken: scoped || cookies[LEGACY_SESSION_COOKIE],
    csrfToken: scoped ? cookies[CSRF_COOKIES[portal]] : cookies[LEGACY_CSRF_COOKIE],
  };
}

export function portalCsrfToken(cookieString: string, portal: SessionPortal): string {
  const cookies = new Map(
    cookieString.split(';').map((cookie) => {
      const separator = cookie.indexOf('=');
      return [cookie.slice(0, separator).trim(), cookie.slice(separator + 1)];
    }),
  );
  const value = cookies.get(CSRF_COOKIES[portal]) ?? cookies.get(LEGACY_CSRF_COOKIE);
  return value ? decodeURIComponent(value) : '';
}

export function createPortalFetch(portal: SessionPortal): typeof globalThis.fetch {
  return (input, init) => {
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init?.headers).forEach((value, name) => headers.set(name, value));
    headers.set(SESSION_PORTAL_HEADER, portal);
    const options = {
      ...init,
      headers,
      credentials: 'include' as const,
      cache: 'no-store' as const,
    };
    return globalThis.fetch(input, options);
  };
}
