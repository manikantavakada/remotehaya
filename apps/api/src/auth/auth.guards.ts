import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { CryptoService } from '../crypto/crypto.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser, IS_PUBLIC_KEY, ROLES_KEY } from './auth.decorators';

export const SESSION_COOKIE_NAME = 'rh_session';
export const CSRF_COOKIE_NAME = 'rh_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!rawToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const tokenHash = this.crypto.sha256(rawToken);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            employerAccount: { select: { id: true, status: true } },
            professionalProfile: { select: { id: true } },
          },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Session expired or revoked');
    }
    if (session.user.status !== 'ACTIVE') {
      throw new ForbiddenException('Account is not active');
    }

    req.user = {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role,
      emailVerifiedAt: session.user.emailVerifiedAt,
      mfaEnabled: session.user.mfaEnabled,
      sessionId: session.id,
      employerId: session.user.employerAccount?.id ?? null,
      employerStatus: session.user.employerAccount?.status ?? null,
      profileId: session.user.professionalProfile?.id ?? null,
    };

    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const req = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (!req.user) {
      throw new UnauthorizedException('Authentication required');
    }
    if (!requiredRoles.includes(req.user.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}

@Injectable()
export class VerifiedEmployerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (!req.user || req.user.role !== 'EMPLOYER') {
      throw new ForbiddenException('Employer account required');
    }
    if (req.user.employerStatus !== 'VERIFIED') {
      throw new ForbiddenException('Company verification is required before using this feature');
    }
    return true;
  }
}

@Injectable()
export class MfaRequiredGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (!req.user) {
      throw new UnauthorizedException('Authentication required');
    }
    if ((req.user.role === 'ADMIN' || req.user.role === 'SUPPORT') && !req.user.mfaEnabled) {
      throw new ForbiddenException('Multi-factor authentication must be enabled for staff accounts');
    }
    return true;
  }
}

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly crypto: CryptoService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return true;
    }

    const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
    const headerToken = req.headers[CSRF_HEADER_NAME] as string | undefined;
    if (!cookieToken || !headerToken || !this.crypto.safeEqual(cookieToken, headerToken)) {
      throw new ForbiddenException('Invalid CSRF token');
    }
    return true;
  }
}
