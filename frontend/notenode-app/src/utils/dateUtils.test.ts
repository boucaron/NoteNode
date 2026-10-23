import { describe, expect, it } from 'vitest';

import { formatShortDate } from './dateUtils';
import dateUtilsSource from './dateUtils?raw';

/* P4.0c wrote the first four cases in this file, against a util that already existed (both notes layouts import it
   for the notes-table date cells) so the Vitest harness was proven BEFORE any Browse.vue split code existed to test.
   Their header called them "behaviour DOCUMENTATION, not a wish list" - and one of them was documenting a defect:
   the shipped body shifted the value to UTC before cutting it, which is candidate D-28. P5.0a changes what two of
   those four cases expect, ON PURPOSE, and says so here rather than letting a reader find out from a red diff.
   Everything that was not the defect is still pinned unchanged: the falsy guard, the YYYY-MM-DD shape, and the throw
   on an unparseable value.

   TWO SPELLINGS ARE USED BELOW, and the difference between them is the whole defect:
     localDay - what the calendar day is on the clock this box is on, spelled with Intl (NOT with this util), so the
                pin is independent of the function under test;
     utcDay   - what the day is when the instant is cut in UTC, which is what the old body returned.
   The naive-string cases below hold in ANY timezone (a naive string is read as local wall-clock time and rendered
   back out of the same clock), and the offset-bearing cases are pinned against localDay so this file does not become
   a hidden dependency on this box being +0200. The control case then proves the pin is not a tautology - on this box
   (Europe/Paris, +0200) the two spellings genuinely disagree for 23:30Z. */
const localDay = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const utcDay = (date: Date): string => date.toISOString().slice(0, 10);

describe('formatShortDate', () => {
  it('returns an empty string for the empty values the SPA hands it', () => {
    expect(formatShortDate(null)).toBe('');
    expect(formatShortDate(undefined)).toBe('');
    expect(formatShortDate('')).toBe('');
  });

  it('renders an ISO string as a plain YYYY-MM-DD', () => {
    expect(formatShortDate('2026-10-17T19:26:00.000Z')).toBe('2026-10-17');
  });

  /* D-28, the defect itself: a naive local timestamp - the shape `java.time.LocalDateTime` answers, no offset - keeps
     the day it was written with, whichever side of 02:00 local it falls on. Before this commit the first of these
     three read 2025-03-31. */
  it('keeps the day a naive local timestamp carries (D-28), on both sides of the local-day boundary', () => {
    expect(formatShortDate('2025-04-01T00:30:00.085548')).toBe('2025-04-01');
    expect(formatShortDate('2025-04-01T01:59:59.999999')).toBe('2025-04-01');
    expect(formatShortDate('2025-04-01T02:30:00.085548')).toBe('2025-04-01');
    expect(formatShortDate('2025-04-01T23:29:46.085548')).toBe('2025-04-01');
  });

  it('renders a Date object as the same local day the box itself is in (D-28)', () => {
    const naive = new Date('2025-04-01T00:30:00.085548');
    expect(formatShortDate(naive)).toBe('2025-04-01');
    expect(formatShortDate(naive)).toBe(localDay(naive));

    const zulu = new Date('2026-10-17T23:30:00.000Z');
    expect(formatShortDate(zulu)).toBe(localDay(zulu));
  });

  it('renders an offset-bearing string as the LOCAL day, and the control proves that is a real change', () => {
    const instant = new Date('2026-10-17T23:30:00Z');
    expect(formatShortDate('2026-10-17T23:30:00Z')).toBe(localDay(instant));

    // CONTROL (the D-8 precedent: a guard pin is worthless without a case showing it can fail). The UTC cut of the
    // same instant is what the old body returned, and on any box that is not on UTC the two days differ - so the
    // pin above is not comparing the function with itself.
    expect(utcDay(instant)).toBe('2026-10-17');
    if (instant.getTimezoneOffset() !== 0) {
      expect(localDay(instant)).not.toBe(utcDay(instant));
    }
  });

  it('throws on an unparseable value - the shipped contract, spelled out instead of becoming NaN-NaN-NaN', () => {
    expect(() => formatShortDate('not a date')).toThrow(RangeError);
    expect(() => formatShortDate('not a date')).toThrow('Invalid time value');
  });

  it('no longer shifts the value to UTC before cutting it (the source shape the defect lived in)', () => {
    // The needle is built from pieces on purpose: a test that spells the very reader it is counting is gotcha G50,
    // the same family as G36 (a gate grep that matches its own comment).
    const isoReader = ['to', 'ISO', 'String'].join('');
    const count = (text: string, needle: string): number => text.split(needle).length - 1;
    expect(count(dateUtilsSource, isoReader)).toBe(0);
    expect(count(dateUtilsSource, 'getTimezoneOffset')).toBe(0);
    expect(count(dateUtilsSource, 'getFullYear')).toBe(1);
    expect(count(dateUtilsSource, 'getMonth')).toBe(1);
    expect(count(dateUtilsSource, 'getDate')).toBe(1);
    expect(count(dateUtilsSource, 'Number.isNaN')).toBe(1);
  });
});
