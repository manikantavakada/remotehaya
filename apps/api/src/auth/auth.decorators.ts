import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { EmployerStatus, UserRole } from '@prisma/client';

export const ROLES_KEY = 'rh_roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

export const IS_PUBLIC_KEY = 'rh_is_public';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  emailVerifiedAt: Date | null;
  mfaEnabled: boolean;
  sessionId: string;
  employerId?: string | null;
  employerStatus?: EmployerStatus | null;
  profileId?: string | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    return req.user;
  },
);
