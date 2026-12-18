import { ref, watch } from 'vue';
import type { Session, SessionItem } from '../types';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the shift+click range-selection group moved here
// VERBATIM out of `../components/ChatList.vue` -- `lastCheckSeq`, the `shiftHeld` flag, `noteShift`,
// `onCheck` and the watch that kills the anchor when the session changes. `session` arrives as a getter
// over ChatList's prop and `sel` / `toggle` are that component's own props, so every read is the same
// read it made before; the watch still registers on ChatList's instance. 0 behavior change.

export interface UseCheckRangeDeps {
  session(): Session;
  sel(seq: number): boolean;
  toggle(seq: number): void;
}

export interface UseCheckRangeReturn {
  noteShift(e: MouseEvent): void;
  onCheck(it: SessionItem, e: Event): void;
}

export function useCheckRange(deps: UseCheckRangeDeps): UseCheckRangeReturn {
  // (17 Dec 2026, owner's ordered ask "add the power user version with Shift + Click on
  // the checkbox, performing the selection of items (and on unselect the reverse)"):
  // shift+click behaves like a click on the box you pressed, applied to the CONTIGUOUS
  // BLOCK between the last clicked row and this one, inclusive, in listed order.
  // Direction comes from the pressed box itself: shift-click an unchecked box ticks the
  // block; shift-click a checked box unticks it. 0 hint line, 0 height added -- the
  // owner's standing ruling against wasted rows. lastCheckSeq dies with the session
  // (watch below) so a range can never reach across tabs.
  const lastCheckSeq = ref<number | null>(null);
  let shiftHeld = false;
  watch(
    () => deps.session().id,
    () => {
      lastCheckSeq.value = null;
    },
  );

  // The shift state rides the click event; the change event that follows answers no
  // modifiers in any browser, so the click records it and the change consumes it.
  // Space on a focused box dispatches a real click too, so keyboard paths obey.
  function noteShift(e: MouseEvent): void {
    shiftHeld = e.shiftKey;
  }

  function onCheck(it: SessionItem, e: Event): void {
    const checked = (e.target as HTMLInputElement).checked;
    const shift = shiftHeld;
    shiftHeld = false;
    const prev = lastCheckSeq.value;
    lastCheckSeq.value = it.seq;
    if (!shift || prev === null || prev === it.seq) {
      deps.toggle(it.seq);
      return;
    }
    const seqs = deps.session().items.map((x) => x.seq);
    const a = seqs.indexOf(prev),
      b = seqs.indexOf(it.seq);
    if (a === -1 || b === -1) {
      deps.toggle(it.seq);
      return;
    }
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
      const s = seqs[i];
      // TYPECHECK FIX 2026-12-18 (`noUncheckedIndexedAccess`): `seqs[i]` is typed `number | undefined`; the range is
      // bounded by two indexes `indexOf` found, so every `s` in it exists. The guard says what the loop already means.
      if (s === undefined) continue;
      if (deps.sel(s) !== checked) deps.toggle(s);
    }
  }

  return { noteShift, onCheck };
}
