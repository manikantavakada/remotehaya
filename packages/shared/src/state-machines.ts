import type {
  AssessmentStatus,
  EmployerStatus,
  InterviewStatus,
  PaymentStatus,
  PipelineStage,
  ProfileStatus,
} from './enums.js';

export type TransitionTable<S extends string> = Readonly<Record<S, readonly S[]>>;

export const PROFILE_TRANSITIONS: TransitionTable<ProfileStatus> = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['CHANGES_REQUESTED', 'APPROVED', 'DECLINED'],
  CHANGES_REQUESTED: ['SUBMITTED'],
  APPROVED: ['SUSPENDED', 'CHANGES_REQUESTED'],
  DECLINED: ['DRAFT', 'SUBMITTED'],
  SUSPENDED: ['APPROVED', 'DECLINED'],
};

export const PROFILE_REASON_REQUIRED: readonly ProfileStatus[] = [
  'CHANGES_REQUESTED',
  'DECLINED',
  'SUSPENDED',
];

export const EMPLOYER_TRANSITIONS: TransitionTable<EmployerStatus> = {
  PENDING: ['VERIFIED', 'REJECTED'],
  VERIFIED: ['RESTRICTED'],
  REJECTED: ['PENDING'],
  RESTRICTED: ['VERIFIED', 'REJECTED'],
};

export const EMPLOYER_REASON_REQUIRED: readonly EmployerStatus[] = [
  'REJECTED',
  'RESTRICTED',
];

export const ASSESSMENT_TRANSITIONS: TransitionTable<AssessmentStatus> = {
  NOT_STARTED: ['IN_PROGRESS'],
  IN_PROGRESS: ['SUBMITTED'],
  SUBMITTED: ['PASSED', 'NEEDS_IMPROVEMENT'],
  NEEDS_IMPROVEMENT: ['IN_PROGRESS', 'SUBMITTED'],
  PASSED: [],
};

export const INTERVIEW_TRANSITIONS: TransitionTable<InterviewStatus> = {
  PENDING: ['ACCEPTED', 'DECLINED', 'RESCHEDULE_REQUESTED', 'CANCELLED'],
  RESCHEDULE_REQUESTED: ['ACCEPTED', 'DECLINED', 'RESCHEDULE_REQUESTED', 'CANCELLED'],
  ACCEPTED: ['COMPLETED', 'NO_SHOW', 'CANCELLED', 'RESCHEDULE_REQUESTED'],
  DECLINED: [],
  CANCELLED: [],
  COMPLETED: [],
  NO_SHOW: [],
};

export const PIPELINE_TRANSITIONS: TransitionTable<PipelineStage> = {
  DISCOVERED: ['SHORTLISTED', 'INTERVIEW', 'NOT_PROCEEDING'],
  SHORTLISTED: ['INTERVIEW', 'OFFER', 'NOT_PROCEEDING'],
  INTERVIEW: ['OFFER', 'HIRED', 'NOT_PROCEEDING'],
  OFFER: ['HIRED', 'NOT_PROCEEDING'],
  HIRED: ['NOT_PROCEEDING'],
  NOT_PROCEEDING: ['SHORTLISTED'],
};

export const PAYMENT_TRANSITIONS: TransitionTable<PaymentStatus> = {
  PENDING: ['PROCESSING', 'FAILED', 'UNDER_REVIEW'],
  PROCESSING: ['PAID', 'FAILED', 'UNDER_REVIEW'],
  PAID: ['REVERSED', 'UNDER_REVIEW'],
  FAILED: ['PENDING', 'UNDER_REVIEW'],
  REVERSED: ['UNDER_REVIEW'],
  UNDER_REVIEW: ['PENDING', 'PAID', 'FAILED', 'REVERSED'],
};

export class InvalidTransitionError extends Error {
  constructor(
    public readonly entity: string,
    public readonly from: string,
    public readonly to: string,
    public readonly detail?: string,
  ) {
    super(
      detail ?? `Invalid ${entity} transition from ${from} to ${to}`,
    );
    this.name = 'InvalidTransitionError';
  }
}

export function assertTransition<S extends string>(
  entity: string,
  table: TransitionTable<S>,
  from: S,
  to: S,
  options?: { reason?: string; reasonRequiredFor?: readonly S[] },
): void {
  const allowed = table[from];
  if (!allowed || !allowed.includes(to)) {
    throw new InvalidTransitionError(entity, from, to);
  }
  if (options?.reasonRequiredFor?.includes(to) && !options.reason?.trim()) {
    throw new InvalidTransitionError(
      entity,
      from,
      to,
      `A reason is required to transition ${entity} to ${to}`,
    );
  }
}

export function canTransition<S extends string>(
  table: TransitionTable<S>,
  from: S,
  to: S,
): boolean {
  const allowed = table[from];
  return Array.isArray(allowed) && allowed.includes(to);
}
