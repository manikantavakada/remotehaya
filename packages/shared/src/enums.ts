import { z } from 'zod';

// ---- Roles & Access ----
export const UserRoleSchema = z.enum([
  'PROFESSIONAL',
  'EMPLOYER',
  'ADMIN',
  'SUPPORT',
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

// ---- State Machine Enums ----
export const ProfileStatusSchema = z.enum([
  'DRAFT',
  'SUBMITTED',
  'CHANGES_REQUESTED',
  'APPROVED',
  'DECLINED',
  'SUSPENDED',
]);
export type ProfileStatus = z.infer<typeof ProfileStatusSchema>;

export const EmployerStatusSchema = z.enum([
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'RESTRICTED',
]);
export type EmployerStatus = z.infer<typeof EmployerStatusSchema>;

export const AssessmentStatusSchema = z.enum([
  'NOT_STARTED',
  'IN_PROGRESS',
  'SUBMITTED',
  'PASSED',
  'NEEDS_IMPROVEMENT',
]);
export type AssessmentStatus = z.infer<typeof AssessmentStatusSchema>;

export const InterviewStatusSchema = z.enum([
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'RESCHEDULE_REQUESTED',
  'CANCELLED',
  'COMPLETED',
  'NO_SHOW',
]);
export type InterviewStatus = z.infer<typeof InterviewStatusSchema>;

export const PipelineStageSchema = z.enum([
  'DISCOVERED',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'NOT_PROCEEDING',
]);
export type PipelineStage = z.infer<typeof PipelineStageSchema>;

export const PaymentStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'PAID',
  'FAILED',
  'REVERSED',
  'UNDER_REVIEW',
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const AvailabilityStatusSchema = z.enum([
  'AVAILABLE_NOW',
  'AVAILABLE_SOON',
  'OPEN_TO_OFFERS',
  'NOT_AVAILABLE',
]);
export type AvailabilityStatus = z.infer<typeof AvailabilityStatusSchema>;

export const CredentialVerificationSchema = z.enum(['VERIFIED', 'SELF_DECLARED']);
export type CredentialVerification = z.infer<typeof CredentialVerificationSchema>;

export const PayPeriodSchema = z.enum(['HOURLY', 'MONTHLY', 'ANNUAL']);
export type PayPeriod = z.infer<typeof PayPeriodSchema>;

export const InterviewFormatSchema = z.enum(['VIDEO', 'PHONE', 'IN_PERSON', 'OTHER']);
export type InterviewFormat = z.infer<typeof InterviewFormatSchema>;

export const LAUNCH_CATEGORIES = [
  { slug: 'customer-support', name: 'Customer Support', order: 1 },
  { slug: 'virtual-assistance', name: 'Virtual Assistance', order: 2 },
  { slug: 'design', name: 'Design', order: 3 },
  { slug: 'technology', name: 'Technology', order: 4 },
  { slug: 'finance', name: 'Finance', order: 5 },
  { slug: 'marketing', name: 'Marketing', order: 6 },
] as const;

export const CURRENCY_CODE_SCHEMA = z
  .string()
  .trim()
  .length(3)
  .transform((v) => v.toUpperCase());

export const MONEY_SCHEMA = z.object({
  amountMinor: z.number().int().nonnegative(),
  currency: CURRENCY_CODE_SCHEMA,
});
export type Money = z.infer<typeof MONEY_SCHEMA>;
