export const formatShortDate = (createDate?: string | Date | null): string => {
  if (!createDate) {
    return '';
  }

  /* D-28 (candidate id recorded by P4 at its tag close; phase P5; rung P5.0a): the calendar day is read out of the
     value on the clock this box is on, instead of the value being shifted to UTC and then cut. The old body made that
     round trip, so a naive local timestamp written before 02:00 local printed the PREVIOUS DAY here (+0200): measured
     again at this rung, the value `2025-04-01T00:30:00.085548` - the shape the notes and history endpoints actually
     answer, `java.time.LocalDateTime` with no offset - printed `2025-03-31`.

     `split('T')[0]` is gone with the round trip, and with it the `string | undefined` arm that
     `noUncheckedIndexedAccess` forced on the old body; the empty string below is now only the falsy guard's arm.

     Everything ELSE this function has always done is kept exactly as it shipped, because a day fix is one change and
     not two (decision D18): the falsy guard still answers `''` for null / undefined / empty string, and an
     unparseable value still THROWS - the shipped reader threw `RangeError` with the message `Invalid time value` on an
     Invalid Date, so the throw is spelled out here rather than being replaced by a `NaN-NaN-NaN` string, which would
     have been a second behaviour change riding inside this one. The exported name, the signature and the return type
     are unchanged: this commit is a fix, not a rename (D18 again). */
  const date = new Date(createDate);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid time value');
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
};
