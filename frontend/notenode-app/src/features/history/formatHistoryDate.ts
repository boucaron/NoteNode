/**
 * The History dialog's own detailed date formatter, moved out of `src/features/history/HistoryDialog.vue` on
 * 2026-10-25 by the folder-history piece. It is NOT `src/utils/dateUtils.ts` and it is not exported from there:
 * the disagreement between this one and that one on an empty value is candidate 5 of `docs/P5-PLAN.md` section 5
 * ("the two date formatters disagree") and that candidate is still open, still unfixed, and this move changes
 * neither half of it.
 *
 * WHY THE MOVE. The folder-history table and the folder row's plain-text pane that Piece B adds next print the same
 * kind of value the note table prints - a history row's `createDate` - and the ruling in `docs/P5-PLAN.md` section 3
 * fixes the History dialog's date text as it stands: a day, a space, a clock time to the second, read on this
 * machine's clock, and `1970-01-01 00:00:00` for an empty value. Copying the body into a second file would have made
 * this dialog hold two formatters of its own and turned an already-named defect into a pair of them, so the one body
 * moved to a file both sides can read and every word of it came across unchanged. The name is unchanged too:
 * `formatDetailDate` is the name `useHistory.test.ts` counts.
 *
 * WHAT THE BODY IS, kept verbatim from `HistoryDialog.vue` (D-18, docs/P4-LOG.md sec 4, 2026-10-22). The history
 * endpoint answers a NAIVE LOCAL date-time with microseconds and no offset - e.g. `2025-04-01T23:29:46.085548` - and
 * the language itself reads such a value as LOCAL wall-clock time (measured, not assumed: that value reads back as
 * 23:29:46 on a +0200 box, while reading the same instant as UTC puts it 2 h earlier). The six parts are read back
 * out of the date instead of the instant being shifted to UTC and then cut, which is the one spelling that cannot
 * shift the clock - and this file's own history records what the shifting spelling did: some rows' DAY changed when
 * the shift was removed, named there rather than left for a walk to notice. Every part is padded to two digits so the
 * one line stays readable and sorts by string the way the naive value already does.
 *
 * ITS EMPTY-VALUE BEHAVIOUR IS THE SHIPPED ONE, ON PURPOSE: NO guard is added here either. A row with nothing in the
 * field prints `1970-01-01` plus the local midnight offset, exactly as it printed `1970-01-01` before any of this
 * existed, because inventing a guard would be a behaviour change riding inside a display change (decision D18) and
 * the ruling in `docs/P5-PLAN.md` section 3 keeps the empty value as it is.
 *
 * THE ONE LINE THE MOVE CHANGED, AND IT IS A TYPE AND NOTHING ELSE. The history answers carry a STRING and the
 * shipped declaration asked for a `Date`, which `new Date(...)` accepts either way; `HistoryDialog.vue` got away with
 * the mismatch because a QTable body-cell slot hands its `props.row` over loosely typed. The folder-history table
 * Piece B adds next types its rows, so the same call in the folder panel answers a type error. The parameter is
 * therefore widened to `Date | string` - the two things the callers really hand it - rather than papered over with a
 * cast at one of the
 * call sites. `new Date(x)` is the same expression and the same reading of the clock whichever half of that union
 * arrives, so no printed value changes: the widening is the one line here that is not the shipped text, and it is
 * pinned as "the same output for the same input" in `src/features/history/useHistory.test.ts`.
 */
export const formatDetailDate = (createDate: Date | string) => {
  const d = new Date(createDate);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const time = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  return day + ' ' + time;
};
