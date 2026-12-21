import { describe, expect, it } from 'vitest';
import {
  assertTransition,
  canTransition,
  EMPLOYER_REASON_REQUIRED,
  EMPLOYER_TRANSITIONS,
  INTERVIEW_TRANSITIONS,
  InvalidTransitionError,
  PROFILE_REASON_REQUIRED,
  PROFILE_TRANSITIONS,
} from './state-machines.js';
import { formatMoney, TalentSearchQuerySchema } from './schemas.js';

describe('state machines', () => {
  it('allows valid profile transitions and blocks invalid ones', () => {
    expect(canTransition(PROFILE_TRANSITIONS, 'DRAFT', 'SUBMITTED')).toBe(true);
    expect(canTransition(PROFILE_TRANSITIONS, 'DRAFT', 'APPROVED')).toBe(false);
    expect(() =>
      assertTransition('Profile', PROFILE_TRANSITIONS, 'DRAFT', 'APPROVED'),
    ).toThrow(InvalidTransitionError);
  });

  it('requires a reason for sensitive profile transitions', () => {
    expect(() =>
      assertTransition('Profile', PROFILE_TRANSITIONS, 'SUBMITTED', 'CHANGES_REQUESTED', {
        reasonRequiredFor: PROFILE_REASON_REQUIRED,
      }),
    ).toThrow(/reason is required/i);

    expect(() =>
      assertTransition('Profile', PROFILE_TRANSITIONS, 'SUBMITTED', 'CHANGES_REQUESTED', {
        reason: 'Please add two work samples to your portfolio.',
        reasonRequiredFor: PROFILE_REASON_REQUIRED,
      }),
    ).not.toThrow();
  });

  it('enforces employer rejection reason', () => {
    expect(() =>
      assertTransition('Employer', EMPLOYER_TRANSITIONS, 'PENDING', 'REJECTED', {
        reasonRequiredFor: EMPLOYER_REASON_REQUIRED,
      }),
    ).toThrow(/reason is required/i);
  });

  it('prevents transitions out of terminal interview states', () => {
    expect(canTransition(INTERVIEW_TRANSITIONS, 'COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransition(INTERVIEW_TRANSITIONS, 'PENDING', 'ACCEPTED')).toBe(true);
  });
});

describe('schemas', () => {
  it('rejects compensation range filters without currency and period', () => {
    const res = TalentSearchQuerySchema.safeParse({ compMinMinor: 100000 });
    expect(res.success).toBe(false);

    const ok = TalentSearchQuerySchema.safeParse({
      compMinMinor: 100000,
      compCurrency: 'usd',
      compPeriod: 'MONTHLY',
    });
    expect(ok.success).toBe(true);
  });

  it('formats money from minor units accurately', () => {
    expect(formatMoney(100000, 'USD')).toBe('$1,000.00');
    expect(formatMoney(5000, 'USD')).toBe('$50.00');
    expect(formatMoney(95000, 'USD')).toBe('$950.00');
  });
});
