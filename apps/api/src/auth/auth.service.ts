import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { RegisterEmployerInput, RegisterProfessionalInput, SignInInput } from '@remotehaya/shared';
import { authenticator } from 'otplib';
import { AuditService } from '../audit/audit.service';
import { CryptoService } from '../crypto/crypto.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from './auth.decorators';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getAllowedCountries(): string[] {
  const raw = process.env.ALLOWED_COUNTRIES?.trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter((c) => c.length === 2);
}

function slugifyName(firstName: string, lastName: string, suffix: string): string {
  const base = `${firstName}-${lastName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return `${base || 'member'}-${suffix}`;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  private assertCountryAllowed(countryCode: string) {
    const allowed = getAllowedCountries();
    if (allowed.length > 0 && !allowed.includes(countryCode.toUpperCase())) {
      throw new ForbiddenException(
        `Registration is not yet open for country code ${countryCode.toUpperCase()}`,
      );
    }
  }

  async registerProfessional(input: RegisterProfessionalInput, meta: { ip?: string; ua?: string }) {
    this.assertCountryAllowed(input.country);

    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await this.crypto.hashPassword(input.password);
    const shortSuffix = this.crypto.generateOpaqueToken(4).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: 'PROFESSIONAL',
        professionalProfile: {
          create: {
            slug: slugifyName(input.firstName, input.lastName, shortSuffix),
            displayName: `${input.firstName} ${input.lastName}`,
            firstName: input.firstName,
            lastName: input.lastName,
            country: input.country,
            timezone: input.timezone,
            status: 'DRAFT',
            isPublic: false,
            indexOptIn: false,
            availability: {
              create: {
                status: 'AVAILABLE_NOW',
                timezone: input.timezone,
              },
            },
          },
        },
      },
      include: { professionalProfile: true },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'AUTH_REGISTER_PROFESSIONAL',
      entityType: 'User',
      entityId: user.id,
      ipAddress: meta.ip ?? null,
    });

    const session = await this.issueSession(user.id, meta);
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profileId: user.professionalProfile?.id ?? null,
      },
      ...session,
    };
  }

  async registerEmployer(input: RegisterEmployerInput, meta: { ip?: string; ua?: string }) {
    this.assertCountryAllowed(input.registrationCountry);

    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await this.crypto.hashPassword(input.password);

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: 'EMPLOYER',
        employerAccount: {
          create: {
            companyName: input.companyName,
            website: input.website,
            registrationCountry: input.registrationCountry,
            businessEmail: input.email,
            representativeName: input.representativeName,
            representativeRole: input.representativeRole,
            industry: input.industry,
            description: input.description,
            status: 'PENDING',
          },
        },
      },
      include: { employerAccount: true },
    });

    await this.audit.record({
      actorUserId: user.id,
      action: 'AUTH_REGISTER_EMPLOYER',
      entityType: 'EmployerAccount',
      entityId: user.employerAccount?.id ?? user.id,
      ipAddress: meta.ip ?? null,
    });

    const session = await this.issueSession(user.id, meta);
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employerId: user.employerAccount?.id ?? null,
        employerStatus: user.employerAccount?.status ?? 'PENDING',
      },
      ...session,
    };
  }

  async signIn(
    input: SignInInput & { portal?: 'public' | 'staff' },
    meta: { ip?: string; ua?: string },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        employerAccount: { select: { id: true, status: true } },
        professionalProfile: { select: { id: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await this.crypto.verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Strict portal isolation: return generic "Invalid email or password" so
    // account existence/role is never leaked across public vs staff login URLs.
    const isStaff = user.role === 'ADMIN' || user.role === 'SUPPORT';
    if (input.portal === 'public' && isStaff) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (input.portal === 'staff' && !isStaff) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException('Account is not active');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const session = await this.issueSession(user.id, meta);
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        mfaEnabled: user.mfaEnabled,
        emailVerified: Boolean(user.emailVerifiedAt),
        employerId: user.employerAccount?.id ?? null,
        employerStatus: user.employerAccount?.status ?? null,
        profileId: user.professionalProfile?.id ?? null,
      },
      ...session,
    };
  }

  async issueSession(
    userId: string,
    meta: { ip?: string; ua?: string; rotatedFromId?: string },
  ) {
    const rawSessionToken = this.crypto.generateOpaqueToken(32);
    const csrfToken = this.crypto.generateOpaqueToken(24);
    const tokenHash = this.crypto.sha256(rawSessionToken);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await this.prisma.session.create({
      data: {
        userId,
        tokenHash,
        ipAddress: meta.ip ?? null,
        userAgent: meta.ua ?? null,
        expiresAt,
        rotatedFromId: meta.rotatedFromId ?? null,
      },
    });

    return { rawSessionToken, csrfToken, expiresAt };
  }

  async revokeSession(sessionId: string, actorUserId: string) {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
    await this.audit.record({
      actorUserId,
      action: 'AUTH_SIGN_OUT',
      entityType: 'Session',
      entityId: sessionId,
    });
  }

  async setupStaffMfa(user: AuthenticatedUser) {
    if (user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
      throw new ForbiddenException('MFA setup endpoint is for staff accounts');
    }
    const secret = authenticator.generateSecret();
    const issuer = process.env.MFA_ISSUER ?? 'RemoteHaya Admin';
    const otpauthUrl = authenticator.keyuri(user.email, issuer, secret);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { mfaSecretEncrypted: this.crypto.encryptSecret(secret) },
    });

    return { otpauthUrl, secret };
  }

  async confirmStaffMfa(user: AuthenticatedUser, code: string) {
    const row = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { mfaSecretEncrypted: true },
    });
    if (!row?.mfaSecretEncrypted) {
      throw new BadRequestException('MFA setup has not been started');
    }
    const secret = this.crypto.decryptSecret(row.mfaSecretEncrypted);
    const ok = authenticator.verify({ token: code.trim(), secret });
    if (!ok) {
      throw new UnauthorizedException('Invalid verification code');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { mfaEnabled: true },
    });
    await this.audit.record({
      actorUserId: user.id,
      action: 'AUTH_MFA_ENABLED',
      entityType: 'User',
      entityId: user.id,
    });
    return { mfaEnabled: true };
  }
}
