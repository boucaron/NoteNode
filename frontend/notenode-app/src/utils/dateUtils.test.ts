import { describe, expect, it } from 'vitest';

import { formatShortDate } from './dateUtils';

// P4.0c - the first tests in the project, deliberately written against a util that already
// exists (both layouts import it for the notes-table date cell) so the harness is proven
// BEFORE any Browse.vue split code exists to test.
//
// These are behaviour DOCUMENTATION, not a wish list: the last case records what the function
// does today (it throws on an unparseable value). If a later P4/P5 step decides to make that
// safe, the test changes on purpose and the change is named in its commit message.
describe('formatShortDate', () => {
  it('returns an empty string for the empty values the SPA hands it', () => {
    expect(formatShortDate(null)).toBe('');
    expect(formatShortDate(undefined)).toBe('');
    expect(formatShortDate('')).toBe('');
  });

  it('renders an ISO string as a plain YYYY-MM-DD', () => {
    expect(formatShortDate('2026-10-17T19:26:00.000Z')).toBe('2026-10-17');
  });

  it('renders a Date object the same way - and in UTC, because it uses toISOString', () => {
    expect(formatShortDate(new Date('2026-10-17T23:30:00.000Z'))).toBe('2026-10-17');
    // A local-time string is interpreted by Date(), then rendered in UTC: the calendar day can
    // move. Recorded so nobody is surprised later.
    expect(formatShortDate('2026-10-17T23:30:00Z')).toBe('2026-10-17');
  });

  it('throws on an unparseable value (measured behaviour of toISOString on Invalid Date)', () => {
    expect(() => formatShortDate('not a date')).toThrow(RangeError);
  });
});
