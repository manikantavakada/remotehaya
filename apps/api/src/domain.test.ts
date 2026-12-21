import { describe, expect, it } from 'vitest';
import { buildIcsInvite, hasOverlap } from './interviews/interviews.module';
import { canApproveFeeAdjustment } from './admin/admin.module';

describe('Interview scheduling utilities', () => {
  it('detects overlapping UTC interview intervals accurately', () => {
    const aStart = new Date('2026-06-10T10:00:00Z');
    const aEnd = new Date('2026-06-10T10:45:00Z');
    const bOverlap = new Date('2026-06-10T10:30:00Z');
    const bOverlapEnd = new Date('2026-06-10T11:15:00Z');
    const cAdjacent = new Date('2026-06-10T10:45:00Z');
    const cAdjacentEnd = new Date('2026-06-10T11:30:00Z');

    expect(hasOverlap(aStart, aEnd, bOverlap, bOverlapEnd)).toBe(true);
    expect(hasOverlap(aStart, aEnd, cAdjacent, cAdjacentEnd)).toBe(false);
  });

  it('generates a valid RFC 5545 .ics calendar invite in UTC', () => {
    const ics = buildIcsInvite({
      uid: 'test-123',
      summary: 'Intro Call',
      description: 'Discussion with RemoteHaya candidate',
      startsAtUtc: new Date('2026-06-10T10:00:00Z'),
      endsAtUtc: new Date('2026-06-10T10:30:00Z'),
    });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20260610T100000Z');
    expect(ics).toContain('DTEND:20260610T103000Z');
    expect(ics).toContain('UID:test-123@remotehaya');
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('Dual-approval fee governance', () => {
  it('prevents the requester from self-approving a fee adjustment', () => {
    expect(canApproveFeeAdjustment('admin-1', 'admin-1')).toBe(false);
    expect(canApproveFeeAdjustment('admin-1', 'admin-2')).toBe(true);
  });
});
