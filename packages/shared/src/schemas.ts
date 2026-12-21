import { z } from 'zod';
import {
  AvailabilityStatusSchema,
  CURRENCY_CODE_SCHEMA,
  PayPeriodSchema,
} from './enums.js';

export const EmailSchema = z
  .string()
  .trim()
  .email('Enter a valid email address')
  .max(254)
  .transform((v) => v.toLowerCase());

export const PasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be 128 characters or fewer');

export const RegisterProfessionalSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  country: z.string().trim().length(2).transform((v) => v.toUpperCase()),
  timezone: z.string().trim().min(1).max(64),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms to continue' }),
  }),
});
export type RegisterProfessionalInput = z.infer<typeof RegisterProfessionalSchema>;

export const RegisterEmployerSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  companyName: z.string().trim().min(2).max(160),
  website: z.string().trim().url('Enter a valid website URL (including https://)').max(300),
  registrationCountry: z.string().trim().length(2).transform((v) => v.toUpperCase()),
  representativeName: z.string().trim().min(2).max(120),
  representativeRole: z.string().trim().min(2).max(120),
  industry: z.string().trim().min(2).max(100),
  description: z.string().trim().min(20).max(2000),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms to continue' }),
  }),
});
export type RegisterEmployerInput = z.infer<typeof RegisterEmployerSchema>;

export const SignInSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Enter your password').max(128),
});
export type SignInInput = z.infer<typeof SignInSchema>;

export const TalentSearchQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    category: z.string().trim().max(80).optional(),
    skills: z.string().trim().max(400).optional(),
    experienceMin: z.coerce.number().int().min(0).max(60).optional(),
    experienceMax: z.coerce.number().int().min(0).max(60).optional(),
    country: z.string().trim().length(2).optional(),
    timezone: z.string().trim().max(64).optional(),
    availability: AvailabilityStatusSchema.optional(),
    compCurrency: CURRENCY_CODE_SCHEMA.optional(),
    compPeriod: PayPeriodSchema.optional(),
    compMinMinor: z.coerce.number().int().nonnegative().optional(),
    compMaxMinor: z.coerce.number().int().nonnegative().optional(),
    sort: z.enum(['relevance', 'updated']).default('relevance'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(12),
  })
  .refine(
    (q) => {
      const hasCompBound = q.compMinMinor !== undefined || q.compMaxMinor !== undefined;
      if (!hasCompBound) return true;
      return Boolean(q.compCurrency && q.compPeriod);
    },
    {
      message: 'Compensation filtering requires both currency and pay period',
      path: ['compCurrency'],
    },
  );
export type TalentSearchQuery = z.infer<typeof TalentSearchQuerySchema>;

export function formatMoney(amountMinor: number, currency: string, locale = 'en-US'): string {
  const zeroDecimal = ['JPY', 'KRW', 'VND'].includes(currency.toUpperCase());
  const value = zeroDecimal ? amountMinor : amountMinor / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.toUpperCase(),
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  }).format(value);
}
