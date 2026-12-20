import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Dark, useQuasar } from 'quasar';

import { msg } from '../../i18n/messages';
import { useUiStore } from '../../stores/uiStore';
// 2026-12-19 (the mobile wake, see the dated note at the mode switch below): this file is the one layout that
// knows when the mobile assistant panel becomes visible, so it is the one layout that wakes the transfer store.
import { useTransferStore } from '../../stores/transferStore';

/**
 * P4.2 (docs/P4-PLAN.md §E Stage 5, row P4.2): the layout chrome of `/browse` moved out of
 * `Browse.vue`'s `setup()` unchanged - sidebar visibility and width, the drag-resize handlers, the AI
 * panel toggle, the mobile drawer open flag, the mobile mode cycle, the mode chip label, the font
 * scale and the day/night handlers. `isDark` itself now lives in `stores/uiStore.ts` (one source);
 * this file is its only writer and the only place that pushes a theme change out to Quasar, the
 * document classes and the live editor.
 *
 * Like `useMenu.ts` (P4.1), this is a move, not a redesign: `Browse.vue` keeps the same names it
 * returns to its template, so no binding in the template moved and nothing rendered differently.
 *
 * Two measured facts belong in the record:
 *
 * 1. `sidebarWidth`, `startResize`, `onResize` and `stopResize` are dead on the current tree: no
 *    template binds them (`Browse.vue` returns them, `DesktopLayout.vue` sizes the sidebar with
 *    `col-3` / `col-5` classes and takes no width prop). They moved unchanged - deleting a feature
 *    is not what an extraction PR is for, and the width hook is what a real resizable sidebar needs.
 *
 * 2. The one thing P4.2 adds on purpose, because the plan asks for it: `startResize` registers
 *    `mousemove` / `mouseup` on `document`, and until now only `stopResize` removed them. Unmounting
 *    mid-drag left both listeners attached to the document with the component gone (they would then
 *    write a ref belonging to a dead setup). `onUnmounted` now removes them. That is a leak fix, not
 *    a behaviour change any UI walk can see.
 *
 * 3. RECORDED 2026-12-18 (Option A: user-resizable desktop panels), on the owner's ordered word VERBATIM: 'Go for
 *    recommendation delegate the work, delegate after the review/tests'. Item 1 above stands as the reading of the day
 *    it was written and is no longer the reading of this tree: the trio is BOUND now. `DesktopLayout.vue` carries two
 *    drag handles and one width binding per side panel plus a flex binding on the editor, `../browse/useBrowseComposition.ts`
 *    destructures the names it used to leave undestructured, `src/views/BrowseView.vue` hands them to the desktop half
 *    ONLY (the mobile half stays a stacked column, which is the owner's standing scope), and `assistantWidth` joins as
 *    the third panel's mirror. The clamp grew a max in the same act, for the reason spelled under THE RESIZE CLAMPS
 *    below: this row wraps rather than overflows.
 */

/* ------------------------------------------------------------------ *
 * The numbers, named. They were literals inline in Browse.vue.
 * ------------------------------------------------------------------ */

/** `sidebarWidth`'s starting value, in px ("Initial width in px"). */
export const SIDEBAR_DEFAULT_WIDTH = 300;
/** `onResize`'s floor, in px ("min 150px"). */
export const SIDEBAR_MIN_WIDTH = 150;

/* ------------------------------------------------------------------ *
 * THE RESIZE CLAMPS AND THE ASSISTANT MIRROR -- 2026-12-18 (Option A: user-resizable desktop panels), on the owner's
 * ordered word VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'.
 *
 * WHY A MAX IS MANDATORY AND NOT A POLISH. `node_modules/quasar/dist/quasar.css:9763-9765` spells
 * `.row, .column, .flex { display: flex; flex-wrap: wrap }`, and the row this file sizes is one of those rows
 * (`DesktopLayout.vue`'s root). A panel taken past what that row can hold therefore does not overflow it -- it WRAPS,
 * the next panel dropping to a line below, which is exactly the sideways jump `DesktopLayout.vue`'s 2026-11-09 block
 * records and pays 24 px to close. A floor alone (`SIDEBAR_MIN_WIDTH`) cannot stop that; a max is what stops it.
 *
 * WHY AN INLINE `width` IN PX IS EVEN ALLOWED TO MOVE A `col-N` PANEL. `quasar.css:10032-10033` gives every
 * `col-1..col-12` `flex: 0 0 auto` -- a flex basis of `auto` -- and `:10074-10077` spells the share itself as a width
 * rule (`.row > .col-3 { height: auto; width: 25% }`, and `:10085-10087` the `col-4` twin at 33.3333%). A basis of
 * `auto` resolves to that `width`, so an inline `width: Npx` handed to the same element answers instead of the
 * percentage, and the panel keeps its column class untouched.
 *
 * THE THREE NUMBERS THIS HAND PICKED, and the arithmetic they are picked for (stated as a pick, not as a reading --
 * no measurement in this tree names an editor's or the assistant's minimum today). The row is drawn from 1024 px up:
 * `quasar.css:12124-12127` hides `.gt-sm` through 1023.98px. At that narrowest drawing,
 * `maxSidebarWidth` answers 1024 - 250 - 220 - 16 = 538 and `maxAssistantWidth` answers 1024 - 250 - 300 - 16 = 458,
 * both ABOVE their own floors (150 / 220), so a max can never undercut a floor at any width this layout renders --
 * the two clamps never fight, and no drag can produce a wrap. WIDER than that the room only grows.
 *
 * `ASSISTANT_DEFAULT_WIDTH` 420 is the shipped `col-4` share read at the 1280 px width this project's own scratch
 * proofs stand at: 33.3333% of 1280 = 426.66 px, so the panel opens 6.66 px narrower than it does today and a resize
 * is what moves it from there. The sidebar keeps its pinned 300 and is 20 px narrower than its own `col-3` share at
 * 1280 (25% = 320) -- a fact named in the report and not smoothed over.
 * ------------------------------------------------------------------ */

/** `assistantWidth`'s starting value, in px. Why 420 is written above. */
export const ASSISTANT_DEFAULT_WIDTH = 420;
/** `onResizeAssistant`'s floor, in px. */
export const ASSISTANT_MIN_WIDTH = 220;
/** What the editor keeps whatever both handles are doing. It is the term every max below subtracts. */
export const MIN_EDITOR_WIDTH = 250;
/** The width of one drag handle, in px. `DesktopLayout.vue`'s style block spells the SAME number: a handle is a row
 *  child like the panels, so its width is room the row can no longer promise to a panel. */
export const RESIZE_HANDLE_WIDTH = 8;
/** Both handles of the desktop row, budgeted together (the assistant's handle answers 0 width while that panel is
 *  closed, and charging it anyway is slack against a wrap, never a lie about what is on screen). */
export const RESIZE_HANDLE_TOTAL = 2 * RESIZE_HANDLE_WIDTH;

/** The storage keys of the two widths, named once each -- the same shape and the same `notenode.` prefix
 *  `src/i18n/locale.ts` gives its `APP_LOCALE_STORAGE_KEY`. */
export const SIDEBAR_STORAGE_KEY = 'notenode.sidebarWidth';
export const ASSISTANT_STORAGE_KEY = 'notenode.assistantWidth';

/* ------------------------------------------------------------------ *
 * THE READ-TIME CEILING AND THE THREE LAYOUT FLAGS -- 2026-12-20 (the owner's ordered LAYOUT STORAGE act,
 * options 2 + 3). THE APPROVED SPEC is the scratch analysis `/c/msys64/Downloads/nn_layoutstore_20261220/`
 * (README.md + RESULTS.md: nine probes, live at :5173 at HEAD b3c4642, every `/api` answered by a stub, 0 login,
 * 0 backend write). Its findings are the measurements quoted below; this act changes 0 width rule beyond them.
 *
 * WHY A CEILING (option 2a). `parseStoredPanelWidth` accepted `1e9`, and RESULTS 1 (probe 1 + probe 9) measured what
 * that shipped: a boot carrying it rendered a **33,554,164 px sidebar on a 33,554,162 px row** at both 1024 and 1280,
 * in 2 wrapped lines. Chromium caps one element at 2^25 = 33,554,432, and the clamp could not refuse it because the
 * max is computed FROM the row (`panelContainerWidth`, below) and that row had ALREADY grown to its own cap -- a max
 * big enough to pass anything. The widest sidebar the clamp has ever been MEASURED to allow is **1224 px**, at a
 * 1920 px window (RESULTS 3, probe 9). `4000` is stated as a pick: over three times the widest width a real row of
 * this app can host, and far under an absurd one -- so a stored value above it is a damaged byte and not a choice,
 * and it falls back exactly the way today's garbage already falls back.
 *
 * WHY THE STORED ABSURD VALUE IS NOT REPAIRED. RESULTS 1 spells the house precedent for every untrustworthy row --
 * `0`, `-200`, `'abc'`, `''`, `'NaN'` and `1000000000` alike -- as "kept, never repaired". This act FOLLOWS that
 * precedent rather than breaking it: the reader answers the default and writes 0, and the stale row leaves storage
 * only when the user drags a width he actually chose. THE COST, said: until such a drag the bad byte sits there,
 * unread, doing nothing -- and this file gains 0 write path it did not have.
 *
 * THE THREE FLAGS (option 3). RESULTS 5 (probe 2 D + probe 7 M) measured what a reload forgets today, and none of it
 * is a width: an assistant opened at 1280 comes back CLOSED, a sidebar toggled off comes back OPEN, a phone chip
 * cycled to `AI` comes back on `tree`. Three keys in the same `notenode.*` namespace -- the namespace
 * `../stores/legacyStorageMigration.ts` rules for every new write -- carry that state, read at setup through the same
 * validated-read discipline `parseStoredPanelWidth` carries for the widths: a boolean is `'true'` or `'false'` and
 * nothing else, a mode is one of the three `MobileMode` words and nothing else, and anything else answers the default
 * this file has always shipped with.
 *
 * THE `notenode.layoutVersion` MARKER WAS CONSIDERED AND DROPPED, one line: 0 reader would consult it today -- these
 * three keys are new, self-describing, and every garbage shape already answers a safe default. A version byte written
 * by nobody and read by nobody is a byte, not a plan; the act that ever changes a layout key's FORM writes it then.
 * ------------------------------------------------------------------ */

/** The widest a stored panel width may be and still be trusted at read time. Why 4000 is written above. */
export const PANEL_WIDTH_CEILING = 4000;

/** Whether the sidebar drawer is open, as the last toggle left it. */
export const SIDEBAR_OPEN_STORAGE_KEY = 'notenode.sidebarOpen';
/** Whether the assistant panel is open, as the last toggle left it. */
export const ASSISTANT_OPEN_STORAGE_KEY = 'notenode.assistantOpen';
/** Which half the mobile layout shows, as the last chip press left it. */
export const MOBILE_MODE_STORAGE_KEY = 'notenode.mobileMode';

/* How little a drag may MOVE, while a shelter stands, and still be read as a scratch and not as a choice.
 *
 *  RENAMED AND RE-SEMANTICISED 2026-12-20 by review row 3 (the owner's ordered REFINEMENT, `nn_review_layout_20261220`).
 *  It was `CLAMP_FLOOR_TOLERANCE = 24`: a band measured UP FROM each panel's own floor, which decided shelter by WHERE a
 *  drag sat. It is now a movement tolerance asked of the drag itself, because what measured was that the band refused
 *  choices a user meant -- see THE RULE AS REFINED, 2026-12-20 (review row 3) in the block below `shelteredWidth`.
 *
 *  THE SAME FOUR MEASUREMENTS BOUND THE NEW NUMBER, re-taken off the two scratch folders and not inherited: the scratch
 *  that destroyed a stored 500 moved 1 px (150 -> 151, RESULTS 4 J5, re-taken live as `probe_review3` K0 and as this
 *  act's live proof 3); the smallest DELIBERATE drag this project has measured moved 10 px (the +10 px assistant drag of
 *  `probe_review2` C9c, 220 -> 230); the smallest one measured before it moved 38 px (the pointer-swap note above cites
 *  38 / 180 / 180); and the near-floor choice the band used to refuse moved 20 px (150 -> 170, `probe_review3` K1). 4
 *  stands above the 1 px scratch and under all three real drags -- the widest scratch this layout can be seen to make
 *  is one or two px of pointer jitter, and the narrowest drag a user means is wider than that. */
export const DRAG_SCRATCH_TOLERANCE = 4;

/** `fontSize`'s baseline, in rem ("1rem baseline"). */
export const FONT_DEFAULT_SIZE = 1;
/** The step one Font Increase / Font Decrease click moves by. */
export const FONT_STEP = 0.1;
/** `handleFontDecrease`'s floor: it refuses to go below this, so 0.5 is reachable and 0.4 is not. */
export const FONT_MIN_SIZE = 0.5;

/** The three panels the mobile layout can show, in the order the mode chip cycles them. */
export type MobileMode = 'tree' | 'editor' | 'assistant';

/* ------------------------------------------------------------------ *
 * The decision logic, as pure functions. These are the parts of P4.2 that can be tested without a
 * browser and without a DOM (the Vitest harness runs in a `node` environment, see vitest.config.ts);
 * `useLayoutPanels` below is the wiring. `useLayoutPanels.test.ts` pins them.
 * ------------------------------------------------------------------ */

/** `toggleSidebar`'s mobile branch: tree -> editor -> assistant -> tree. */
export function nextMobileMode(current: MobileMode): MobileMode {
  switch (current) {
    case 'tree':
      return 'editor';
    case 'editor':
      return 'assistant';
    default:
      return 'tree';
  }
}

/* The mode chip's text: `Desktop` on a wide screen, otherwise the active panel's label.
 * RE-POINTED 2026-11-07 (`R8.3` GROUP B, the owner's "Do the whole thing"): all FOUR words this function answers are rows
 * of `src/i18n/messages.ts` now, asked at the moment the chip is drawn. FOUR and not the TWO a scratch census counted for
 * this file: its `return '...'` rule missed `Tree` and `AI`, which are two more English words this chip prints on a narrow
 * screen -- named as a finding, in the commit message, and not corrected in that script. `AI` keeps the honest placeholder
 * the ruling of 2026-11-01 kept; its French is 'IA'. The mode it NAMES is unchanged: only where the word comes from moved. */
export function modeLabelFor(isMobile: boolean, mobileMode: MobileMode): string {
  if (!isMobile) return msg('layout.mode.desktop.label');

  switch (mobileMode) {
    case 'tree':
      return msg('layout.mode.tree.label');
    case 'editor':
      return msg('layout.mode.editor.label');
    case 'assistant':
      return msg('layout.mode.assistant.label');
    default:
      return '';
  }
}

/** `onResize`: the dragged width, floored at `SIDEBAR_MIN_WIDTH`.
 *
 * ADDED 2026-12-18 (Option A, the owner's ordered word VERBATIM: 'Go for recommendation delegate the work, delegate
 * after the review/tests'): an optional THIRD argument, the max this hand's own clamp arithmetic computes for the row
 * as it stands. Left off, the function is what it was on 2026-10-21 -- floor only -- which is why every pinned call
 * below it still answers the number it answered. */
export function clampSidebarWidth(startWidth: number, delta: number, maxWidth?: number): number {
  return clampDraggedWidth(startWidth, delta, SIDEBAR_MIN_WIDTH, maxWidth);
}

/** `onResizeAssistant`: the same clamp at the assistant's own floor (2026-12-18, Option A). */
export function clampAssistantWidth(startWidth: number, delta: number, maxWidth?: number): number {
  return clampDraggedWidth(startWidth, delta, ASSISTANT_MIN_WIDTH, maxWidth);
}

/** One dragged panel width, floored and capped. THE ORDER OF THE TWO CLAMPS IS THE RULING: the floor is applied first
 *  and the cap second, EXCEPT where the cap sits under the floor -- there the floor wins, because a panel narrower
 *  than its own floor is useless to read while a row that over-subscribes by a few px is what wraps the layout.
 *  Measured above, that case cannot be reached in the band this row is drawn in.
 *
 *  DATED APPEND 2026-12-20 (review row 1, the ULTRA-WIDE CEILING CONTRADICTION, the owner's ordered fix): the row's own
 *  max is now met by `PANEL_WIDTH_CEILING` before it is applied, so a drag cannot land on, write, or display a width the
 *  reader will refuse. THE MEASURED CASE (`/c/msys64/Downloads/nn_review_layout_20261220/probe_review4.mjs`, leg W):
 *  a 4600 px window carries a 4590 px row, and the sidebar max answers 4590 - 250 - 16 = **4324**; the over-drag landed
 *  4324, WROTE 4324, and the next boot refused its own number (read ceiling 4000) and came back at the 300 default -- a
 *  choice the write side made and the read side erased. The same probe at 3200 landed 2924 and restored 2924, which is
 *  what names the broken band: `PANEL_WIDTH_CEILING < row max`, reachable from about a 4,280 px window up. THE SHAPE OF
 *  THE FIX: the ceiling joins THIS shared clamp instead of becoming a second guard at a write site, so the DISPLAYED
 *  width, the width written at the drag end and the width the reader trusts are the same number -- a wider window caps
 *  at 4000, persists 4000 and restores 4000 (live proof 1). 0 new constant: it is the ceiling the read side already
 *  names, now asked on the write side too. 0 rule above moved: the floor-vs-cap ruling, the row as the max, and the
 *  no-window fallback all stand, capped by the same 4000. */
export function clampDraggedWidth(startWidth: number, delta: number, minWidth: number, maxWidth?: number): number {
  const floored = Math.max(minWidth, startWidth + delta);
  if (maxWidth === undefined) {
    return Math.min(floored, PANEL_WIDTH_CEILING);
  }

  /* The narrower of the two caps wins, and the floor still outranks both -- a row that promises less than a panel's
     floor gets the floor, ceiling asked or not. */
  return Math.min(floored, Math.max(minWidth, Math.min(maxWidth, PANEL_WIDTH_CEILING)));
}

/** The widest the SIDEBAR may be: the row, minus what the editor must keep, minus both handles, minus the width the
 *  assistant is holding right now (0 while that panel is closed). `assistantWidth` is read as it stands and not as
 *  its floor, because a row is full of what its panels ARE and not of what they are allowed to be. */
export function maxSidebarWidth(containerWidth: number, assistantWidth: number, assistantOpen: boolean): number {
  return containerWidth - MIN_EDITOR_WIDTH - RESIZE_HANDLE_TOTAL - (assistantOpen ? assistantWidth : 0);
}

/** The widest the ASSISTANT may be, the mirror of the one above. */
export function maxAssistantWidth(containerWidth: number, sidebarWidth: number, sidebarOpen: boolean): number {
  return containerWidth - MIN_EDITOR_WIDTH - RESIZE_HANDLE_TOTAL - (sidebarOpen ? sidebarWidth : 0);
}

/* SYNTHETIC WINDOW RESIZE ON EVERY DRAG STEP -- 2026-12-18 (review row 4 rework, the owner's ordered word), replacing
 * the `!important` CSS band-aid deleted in `src/style.css` the same act (its dated SUPERSEDED note carries the 285-vs-72
 * measurement). Vditor recomputes its own editor padding only at render and on a window 'resize' (node_modules/vditor/
 * dist/index.js:7205, `afterRender` -> `resizeCb` -> `setPadding`), and a panel drag fires 0 such event -- which is what
 * left its inline padding reading the number of the WIDER panel. WHY TWO FIRES: the first runs while the drag handler is
 * still on the stack, and Vue has only QUEUED the panel's new width (the style patch lands on the microtask flush), so
 * that recompute can read the frame-old box; the frame callback runs AFTER that flush, so the box Vditor measures is the
 * one this step just wrote. 0 new import: `requestAnimationFrame` rides the same `window` `panelContainerWidth` reads. */
export function dispatchPanelResize(): void {
  if (typeof window === 'undefined') return;
  const fire = () => window.dispatchEvent(new Event('resize'));
  fire();
  window.requestAnimationFrame(fire);
}

/* THE TWO WIDTHS, STORED -- 2026-12-18 (Option A), the same ruling shape `src/i18n/locale.ts` carries for the locale:
 * the handle is a PARAMETER, never a `localStorage` call in place, because `vitest.config.ts:13` runs
 * `environment: 'node'` and this harness has no storage object to borrow. A test hands a fake; the shipped app hands
 * the browser's own; a platform with no storage object answers "stored nothing" and "wrote nothing" instead of
 * throwing. The two `try` halves are the browser that owns a storage object and still refuses it (private mode):
 * losing a width must not break a run that is already open. */
export type PanelWidthStorage = {
  read(key: string): string | null;
  write(key: string, value: number): void;
};

export const browserPanelWidthStorage: PanelWidthStorage = {
  read(key) {
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key, value) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, String(value));
    } catch {
      // Nothing to do: the width is not remembered, and this run keeps the width it was given.
    }
  },
};

/** A stored width, or null for anything this cannot trust: nothing at all, an empty string, a word, a number that is
 *  not finite, a 0 or a negative. `Number('')` is 0 and `Number(null)` is 0, which is why the empties are answered
 *  BEFORE the coercion and not by it. A width is rounded -- a stored `420.5` is a browser that has been divided by a
 *  zoom, and half a px is not a state worth keeping.
 *
 *  DATED APPEND 2026-12-20 (option 2a, the LAYOUT STORAGE act): a number over `PANEL_WIDTH_CEILING` answers null too,
 *  and therefore the same default every other untrustworthy value gets. Nothing above this line moved -- the floor of
 *  the range (a 0 or a negative) and the rounding stand as written, and the ceiling is the third door, asked last.
 *  Measured reason for the door: `1e9` shipped a 33.5M px row, while the widest max the clamp itself ever allows
 *  measures 1224 px. THE RULING BESIDE IT: the stored value is refused, never repaired -- see the block at the keys.
 *  Out of `[1 .. PANEL_WIDTH_CEILING]` answers the default exactly as `'abc'` and `''` do today. */
export function parseStoredPanelWidth(raw: unknown): number | null {
  if (raw === null || raw === '') return null;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return null;

  const rounded = Math.round(value);
  if (rounded > PANEL_WIDTH_CEILING) return null;

  return rounded;
}

/** The width this run starts from: a stored width when there is one to trust, the named default otherwise. No clamp
 *  here on purpose -- the width is clamped against the LIVE row once, by `reclampPanelWidths` below, which is the
 *  same call a window resize makes. */
export function readStoredPanelWidth(storage: PanelWidthStorage, key: string, fallback: number): number {
  const stored = parseStoredPanelWidth(storage.read(key));
  return stored ?? fallback;
}

/* THE THREE FLAGS, STORED -- 2026-12-20 (option 3). A SEPARATE handle from `browserPanelWidthStorage`, deliberately:
 * that one's `write` promises a NUMBER, and a flag is a string, and this project keeps a promise rather than widening
 * one. The two `try` halves are the same two guards the width handle carries (no storage object at all; a browser that
 * owns one and still refuses it), because losing a remembered toggle must not break a run that is already open. */
export type PanelFlagStorage = {
  read(key: string): string | null;
  write(key: string, value: string): void;
};

export const browserPanelFlagStorage: PanelFlagStorage = {
  read(key) {
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key, value) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Nothing to do: the toggle is not remembered, and this run keeps the state it was given.
    }
  },
};

/** A stored open/closed flag. THE ONLY TWO YES-SHAPES AND NO-SHAPES THIS TAKES are the two strings this file's own
 *  writer produces -- `String(true)` / `String(false)`. Everything else answers the fallback: `'1'` is answered as
 *  garbage on purpose (measured live: a flag key is a new namespace, so 0 legacy spelling of it exists to honour, and
 *  a reader that guesses at `'1'` / `'yes'` / `'on'` is a reader that later guesses at whatever a third party writes).
 *  `''`, `null`, `'yes'`, `'0'`, `'TRUE'` and a number all answer the shipped default -- the default this app has
 *  booted with on every page until today. */
export function parseStoredFlag(raw: unknown, fallback: boolean): boolean {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

/** A stored mobile half, or null for anything that is not one of the three modes this layout can render. The mode set
 *  is the one `nextMobileMode` cycles over and the one `MobileLayout.vue`'s three `v-show` wrappers draw, so a value
 *  outside it is answered the default `tree` and never rendered. */
export function parseStoredMobileMode(raw: unknown): MobileMode | null {
  if (raw === 'tree' || raw === 'editor' || raw === 'assistant') return raw;
  return null;
}

/** A stored flag, or the shipped default for anything untrustworthy. */
export function readStoredFlag(storage: PanelFlagStorage, key: string, fallback: boolean): boolean {
  return parseStoredFlag(storage.read(key), fallback);
}

/** A stored mobile half, or the shipped default for anything untrustworthy. */
export function readStoredMobileMode(storage: PanelFlagStorage, key: string, fallback: MobileMode): MobileMode {
  return parseStoredMobileMode(storage.read(key)) ?? fallback;
}

/* THE WIDTH THE ROW TOOK AWAY, KEPT IN MEMORY -- 2026-12-20 (option 2c). THE BREAK, measured in RESULTS 4 J5 (probe
 * 5, the guarded seed): a boot at 412 px parks a stored 500 at the 150 floor -- the phone clamp, because below 1024 the
 *  desktop row answers 0 and the max falls back to `window.innerWidth`, where 412 - 266 = 146 sits UNDER the floor --
 *  then the same tab is widened to 1280, where the ref still answers 150 (a clamped width never grows back), and ONE
 *  1 px drag writes 151 to storage. The user's 500 is gone: a phone detour erased a desktop choice, through a drag of
 *  one pixel. C5 proves the same boot with 0 drag keeps 500, so the destruction belongs to the drag and to nothing else.
 *
 *  THE RULE THIS ACT WRITES, in two halves:
 *  1. A re-clamp that LOWERS a width remembers, in memory only, the width it lowered (0 storage write -- the same
 *     ruling the re-clamp already carries: a width the row took away is not the user's choice).
 *  2. At a drag END, a width that both STARTED and LANDED inside `CLAMP_FLOOR_TOLERANCE` of its own floor, while such a
 *     shelter stands, writes 0 -- it is a scratch off a clamp-parked panel, not a choice, and the remembered width stays
 *     his. A drag that leaves the neighbourhood writes, and clears the shelter: real drags still persist (live proof 4).
 *  WHY BOTH ENDS AND NOT ONE: a desktop user parked at 500 who drags down to 160 starts outside the band, so his choice
 *  lands; a phone detour starts at the floor because the clamp put it there, so its scratch does not. THE HONEST COST:
 *  a real drag that starts at a clamp-parked floor AND lands within 24 px of it is read as a scratch and 0 write -- the
 *  narrow band where a hand cannot tell a scratch from a choice, paid to keep a desktop width alive.
 *
 *  THE RULE AS REFINED, 2026-12-20 (review row 3, the owner's ordered fix; 0 line above is rewritten -- the cost the
 *  paragraph just named is the one that turned out to be paid by a real choice, and the review measured him paying it):
 *  half 1 stands untouched -- a re-clamp that lowers a width shelters it, in memory, 0 write. Half 2 changed: the
 *  shelter now blocks a drag END only when that drag barely MOVED, `|dragged - startWidth| <= DRAG_SCRATCH_TOLERANCE`
 *  (4 px). WHAT MEASURED THE CHANGE, re-taken (`probe_review2.mjs` C9c / C9d / C9e and `probe_review3.mjs` K0-K4): a
 *  deliberate +10 px assistant drag off a clamp-parked 220 was REFUSED and a reload still answered 420 (C9c), a 20 px
 *  150 -> 170 was REFUSED (K1), and only a third drag that left the band wrote (K2 -> K3 -> K4: 230, then 170, then a
 *  reload at 170). A user meant one number and had to make two drags to keep it. WHAT THE REFINEMENT PRESERVES, each
 *  half re-taken live (proof 3): the phone-boot 1 px scratch still writes 0 and the stored 500 survives; 0 shelter means
 *  0 protection, so a fresh-context near-floor drag writes what it landed on; and a real drag out of the near-floor
 *  zone saves on the FIRST drag and clears the shelter it stood on. WHAT THE POSITION NO LONGER DECIDES: a 20 px choice
 *  made standing on the floor is a choice, and it writes 20 px. */
export function shelteredWidth(beforeClamp: number, afterClamp: number, current: number | null): number | null {
  if (afterClamp < beforeClamp) return beforeClamp;
  return current;
}

/** May this drag END write its width? See the block above. `sheltered` is the width an earlier re-clamp took away, or
 *  null when nothing was ever taken from this run.
 *
 *  DATED APPEND 2026-12-20 (review row 3): this function's FOURTH argument, the panel's own floor, left with the band it
 *  defined -- the test is the drag's movement now, and a movement asks nothing of where the drag sits. Both drag ends
 *  still hand their floor to the CLAMP above (`SIDEBAR_MIN_WIDTH` / `ASSISTANT_MIN_WIDTH`) and pass 0 floor here. */
export function shouldStoreDraggedWidth(dragged: number, startWidth: number, sheltered: number | null): boolean {
  if (sheltered === null) return true;

  const scratched = Math.abs(dragged - startWidth) <= DRAG_SCRATCH_TOLERANCE;
  return !scratched;
}

/** `handleFontIncrease`: one step up, rounded the way the original rounded (`toFixed(2)` + unary `+`). */
export function increaseFontSize(current: number): number {
  return +(current + FONT_STEP).toFixed(2);
}

/** `handleFontDecrease`: one step down, or unchanged when already at the floor. */
export function decreaseFontSize(current: number): number {
  if (current > FONT_MIN_SIZE) {
    return +(current - FONT_STEP).toFixed(2);
  }

  return current;
}

/* ------------------------------------------------------------------ *
 * NIGHT AT BOOT -- the decision, pure. 2026-11-10, `P8` working session 45, the owner's word
 * "4 ok do it" plus his shape ruling "Do the recommendation", which is option (B) of
 * `docs/P8-PLAN.md` section 74's four: FOLLOW `prefers-color-scheme` AT BOOT.
 *
 * WHAT WAS MEASURED BEFORE THIS LINE WAS WRITTEN, because the plan's own sentence about the night panel
 * was stale and this hand corrected it in measurement and not in editing. The night mode ALREADY EXISTS
 * and it already turns Quasar's dark mode on: `nightMode` below (this file, `:307-320` at this act's close) does `ui.setDark(true)`, `Dark.set(true)`, the `my-app-dark` document class and the
 * Vditor `'dark'` theme; `dayMode` is its mirror; and both are reached from the View menu
 * (`../ui/menuGroupsScreenAndSession.ts:131-140`, `menu.view.dayMode.label` / `menu.view.nightMode.label`),
 * which `MenuList.vue` renders in BOTH variants -- `variant="bar"` at `:12` and `variant="drawer"` at
 * `:101`. What no run had ever done was PRESS it, which is why `p8_r982` measured `body--light` and why
 * `src/style.css:152` (`body.body--dark .tag-chip`) had nothing to paint against. So this act builds no
 * night panel and no toggle: it makes the mode the app can already be put into happen ONCE, AT BOOT, when
 * the operating system asks for it.
 *
 * WHY THE DECISION IS A PURE FUNCTION HERE AND NOT AN INLINE `window.matchMedia` CALL: the harness has no
 * DOM (`vitest.config.ts` runs `environment: 'node'`), which is the same reason `nextMobileMode`,
 * `clampSidebarWidth`, `increaseFontSize` and `decreaseFontSize` above are pure. A test can answer YES, NO,
 * NOTHING and BROKEN without a browser.
 *
 * WHY QUASAR'S OWN `set("auto")` MODE IS NOT USED, although the pinned Quasar offers it (`node_modules/quasar/
 * src/plugins/dark/Dark.js:17-33` -- the auto branch reads `window.matchMedia` for this very query AND attaches
 * a listener so the page follows the OS live): it would put the `body--dark` fact in Quasar's hands while
 * `stores/uiStore.ts`'s `isDark` -- what the dialogs read at `components/BrowseOtherDialogs.vue:90` and
 * what the editor builds from (`../editor/useMarkdownEditor.ts:59-60`, `:106`) -- stayed where it was.
 * Two owners of one fact is the exact shape `uiStore.ts` was written to end. THE RULING THIS ACT KEEPS,
 * therefore: follow the OS at BOOT ONLY, through the app's OWN `nightMode`, so the store, Quasar, the
 * document class and the live editor all move together. THE HONEST HALF: an OS that flips from light to
 * dark MID-SESSION is NOT followed -- a reload or the View menu is what moves it. That is a limit of this
 * shape and not an oversight to discover later.
 *
 * WHY THE NIGHT SIDE ONLY: the shipped default IS the day face (`uiStore.ts` initialises `isDark: false`).
 * Answering NO would call `dayMode`, which also re-themes a live editor to `'classic'` -- a behaviour
 * change for a user whose OS says light and who is already seeing what he sees today. This act changes the
 * boot state of dark-OS users and leaves light-OS users exactly as they are.
 * ------------------------------------------------------------------ */

/** The query Quasar's own Dark plugin asks. Copied as a VALUE, not reached through a framework call:
 *  `node_modules/quasar/src/plugins/dark/Dark.js:24` spells `'(prefers-color-scheme: dark)'`. */
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

/** A reader for that query, handed in so a test can answer YES, NO, NOTHING or BROKEN. In the browser the
 *  composable below hands it the one call `window` offers for this query. */
export type PreferredDarkReader = () => { matches: boolean };

/** TRUE only when a reader exists, answers, and its `matches` is exactly `true`. Everything else -- no
 *  reader (this harness, a node run, an SSR pass), a reader that throws, an answer with no `matches` --
 *  answers FALSE, which is the face the app ships in today. A boot act that touches the editor theme and
 *  the document classes fails SAFE to the state every earlier session has already seen. */
export function prefersDarkAtBoot(readPreferredDark?: PreferredDarkReader): boolean {
  if (typeof readPreferredDark !== 'function') {
    return false;
  }

  try {
    return readPreferredDark().matches === true;
  } catch {
    return false;
  }
}

/** ONE BOOT ACT PER PAGE LOAD, and not one per mount. `useLayoutPanels()` has exactly ONE call site
 *  (`../browse/useBrowseComposition.ts:89`) and that composition is built when `BrowseView.vue` mounts, so
 *  a route change away from `/browse` and back would re-run the composable and re-apply the OS's face on
 *  top of a mode the owner had already chosen from the View menu. A page reload resets it, because a
 *  reload is where a new OS preference is meant to be picked up. Module-level on purpose: it is the page's
 *  state and not a component's. */
let bootColourSchemeTaken = false;

/* ------------------------------------------------------------------ *
 * The composable: state + DOM side effects. Must be called from `setup()` (it uses `useQuasar` and
 * `onUnmounted`).
 * ------------------------------------------------------------------ */

export interface LayoutPanelsOptions {
  /**
   * Day/night mode has to re-theme whichever Vditor instance is live. P4.2 does not own the editor -
   * P4.6 moves it to `features/editor/useMarkdownEditor.ts` + `vditorConfig.ts` - so the view injects
   * this one hook instead of this file reaching for `vditorInstance`. Without it, `dayMode` /
   * `nightMode` still move Quasar and the document classes; they just have no editor to re-theme.
   */
  setEditorTheme?: (theme: 'dark' | 'classic') => void;
}

export function useLayoutPanels(options: LayoutPanelsOptions = {}) {
  const $q = useQuasar();
  const ui = useUiStore();

  const mobileMenuOpen = ref(false);

  /* THE THREE FLAGS, READ AT SETUP (2026-12-20, option 3). They land HERE, at the ref initialisers, and therefore
     BEFORE `readStoredPanelWidth` below reads the two widths and long before the boot re-clamp in `onMounted` runs:
     a clamp computed against an OPEN panel is a different max than the same clamp computed against a closed one, and
     the measured bug this ordering closes is RESULTS 6 P -- storage sidebar 1004 (the widest the clamp allows at 1280
     while the assistant is closed) + an assistant that opens: the row answers a 30 px editor, because the flags a
     reload is supposed to remember were never stored and the boot clamp ran against a CLOSED panel. Reading the flags
     first is what makes the boot clamp see the arrangement the user left. 0 render-loop read here: one read per key
     per page load, at the same moment the two widths are read. */
  const mobileMode = ref<MobileMode>(readStoredMobileMode(browserPanelFlagStorage, MOBILE_MODE_STORAGE_KEY, 'tree'));

  /** BEGIN SIDE BAR STUFF */
  /* `showSidebar` IS THE DESKTOP HALF'S FLAG -- 2026-12-20 (review row 2, DESKTOP FLAG LEAKING TO THE PHONE, the owner's
     ordered fix). WHY THE FLAG IS DESKTOP-ONLY, in the two lines the ruling asked for: (1) the phone half has no sidebar
     to hide -- its tree is one of the three halves the mode chip cycles, so `mobileMode` already decides whether the
     tree is on screen and the flag can only contradict it; (2) the flag has no phone writer -- `toggleSidebar`'s mobile
     branch changes `mobileMode` and touches 0 flag, so a `false` stored on a desktop made the phone tree unreachable
     with 0 phone control that could bring it back (measured: seeded `sidebarOpen='false'`, a 412 boot answers tree
     drawer hidden, `probe_review2.mjs` H5a / H5b, and recovery needed a press at >= 1024, H5d). THE ACTUAL GATE now
     lives in the layout markup -- `MobileLayout.vue` gates its tree drawer on the chip and reads 0 flag, the way that
     file already reads 0 `showAssistant`. THIS ref, its read, its one writer and its one storage key all stand
     unmoved, and the desktop toggle behavior is unchanged (`DesktopLayout.vue` still gates its sidebar and handle on
     it, pinned at `DesktopLayout.test.ts:204`). */
  const showSidebar = ref(readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY, true));
  const showAssistant = ref(readStoredFlag(browserPanelFlagStorage, ASSISTANT_OPEN_STORAGE_KEY, false));

  /* THE TWO WIDTHS, AS STATE -- 2026-12-18 (Option A: user-resizable desktop panels), the owner's ordered word
     VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'. `sidebarWidth` stood in this
     file unread since P4.2 moved it (the D18 row of `../browse/browseChromeModel.ts:35-39` records that no binding ever
     read it); `assistantWidth` is its new mirror. Both start from a stored width when one can be trusted, and both are
     re-clamped against the live row before anything renders. */
  const sidebarWidth = ref(readStoredPanelWidth(browserPanelWidthStorage, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH));
  const assistantWidth = ref(
    readStoredPanelWidth(browserPanelWidthStorage, ASSISTANT_STORAGE_KEY, ASSISTANT_DEFAULT_WIDTH),
  );

  /* WHAT THE ROW HAS TAKEN AWAY FROM THIS RUN (2026-12-20, option 2c): the width each panel was holding before a
     re-clamp lowered it. IN MEMORY ONLY -- 0 storage key of their own, 0 write, and 0 of them survives a reload, which
     is the point: the value they protect is already IN storage, and they exist only to stop a one-pixel scratch off a
     clamp-parked panel from overwriting it. See THE WIDTH THE ROW TOOK AWAY above and `shelteredWidth`. */
  const sidebarShelter = ref<number | null>(null);
  const assistantShelter = ref<number | null>(null);

  const toggleSidebar = () => {
    const isMobile = $q.screen.lt.md;
    if (!isMobile) {
      showSidebar.value = !showSidebar.value;
      /* THE FLAG, WRITTEN ONCE PER TOGGLE (2026-12-20, option 3): one write per press and 0 write per render -- the
         same discipline the drag write carries (one write per drag END, not one per pointermove). */
      browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY, String(showSidebar.value));
      /* THE TOGGLE RE-CLAMP (2026-12-20, option 2b). THE GAP, measured in RESULTS 6 P (probe 3b G + probe 6 P): the
         re-clamp ran at boot, on a window resize and at every drag step, but NOT on either toggle path -- so a stored
         1004 sidebar plus an assistant opened with 0 drags left the row at sidebar 1004 + assistant 220 + 16 of handles
         over a 1270 px row: a **30 px editor**, under the 250 this file names, and only a later window resize tick put
         it right (785 / 250). Opening or closing a panel is exactly the act that changes what the row can promise the
         OTHER panel, so it is exactly the act that owes a re-clamp. 0 storage write in this call: the re-clamp is the
         one that never writes. */
      reclampPanelWidths();
      return;
    }

    // MOBILE MODE SWITCH
    mobileMode.value = nextMobileMode(mobileMode.value);
    /* THE HALF THE PHONE SHOWS, WRITTEN ONCE PER CYCLE (2026-12-20, option 3): RESULTS 5 measured that a chip cycled
       tree -> editor -> AI and a reload at 412 came back on tree. One write per press. THE WRITE THE CYCLE DOES NOT
       GAIN, named: the reverse-wake watcher below also lands a mode (`'editor'`, on a phone "Copy to Editor" press),
       and it writes 0 -- a half a TRANSFER moved is not a half the user chose with the chip, which is the same ruling
       the re-clamp carries for a width the row took away.
       DATED APPEND 2026-12-20 (review row 4, the owner's ordered ruling on a STORED HALF VS A VISIBLE HALF): the
       sentence naming 0 write in that watcher is the ruling of this act, and review row 4 reversed it. A reverse
       "Copy to Editor" press LANDS the phone on the editor half -- measured at 412 (`probe_review5.mjs` P6: the halves
       moved to `[false,true,false]`, the chip read `Editor`) while `notenode.mobileMode` still read `assistant`, so a
       reload put the phone back on the AI half the user had left. A landing the user can SEE is a state change, and the
       watcher now writes the half it lands (two writes of this key in this file: this cycle and that landing). */
    browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);

    /* THE TRANSFER WAKE (2026-12-19, the owner's ordered fix, his report VERBATIM "in mobile mode it does not
       work"). THE BREAK, read out of this tree: the assistant panel below 1024 px lives inside the `v-show`
       wrapper at `MobileLayout.vue:133`, so the Composer inside it is mounted from page load and answers 0 client
       rects whenever the chip reads tree or editor. A transfer pressed there is DECLINED by that footer's own
       visibility gate (`components/Composer.vue`, dated 2026-12-19) and waits in the slot -- but a watcher of the
       slot alone wakes only on a SLOT change, and flipping this chip changes 0 value in the slot, so the
       now-visible footer never re-reads it. THE FIX, three lines: landing on assistant bumps the store's wake
       tick, and the Composer's watcher (slot, tick) re-runs its decline-or-consume -- with 0 knowledge of the
       mode, the wrapper or this file on the composer side. WHY IT LANDS VISIBLE: Vue runs a component watcher job
       ordered by that component's uid (see the runtime-core citation in `Composer.vue`), a parent's render carries
       a LOWER uid than a child's watcher, and this chip write is what queues the layout render that lifts the
       `display: none` -- so the visibility patch runs before the wake job asks for client rects. 0 timer, 0
       polling, 0 observer: the desktop branch returned above and stays write-free -- a visible desktop footer
       still consumes on the write itself. */
    /* THE WAKE IS DEFERRED ONE RENDER -- 2026-12-19 (second act of the same row, at the owner's ordered word "not
       working IN MOBILE MODE"), because the scheduling sentence above is FALSE as measured. THE READING (live app,
       chromium 160 Pixel 7 emulation 412 x 839, 0 login: every `/api/**` answered by the scratch stub; scratch
       `~/Downloads/nn_mobile_repro_20261219/live4.mjs` wraps the store's own actions in the running page):
       the transfer press writes the slot -- `sendToAssistant` 102 chars, toast "Selection sent to assistant: 102";
       the chip press calls `wake` with the composer footer answering 0 client rects (`{"call":"wake",
       "footerRectsNow":0,"slotBefore":102}`), the footer's own visibility read 2 ms later still answers 0, and
       `consumePendingDraft` is asked 0 time -- the slot stands at 102 chars and the composer stays empty.
       THE TIMELINE (`live8.mjs`, MutationObserver on the footer's ancestor chain + one reading per animation
       frame): chip press at dt 2 ms, the `v-show` wrapper `div.col-12` flips `display: none` -> `block` at dt 5 ms,
       the first frame that measures the footer says `h 95, rects 1` at dt 22 ms. So the write of this handler
       reaches the composer BEFORE the render it queues has lifted the wrapper: the synchronous wake is spent on a
       footer that is still collapsed, and 0 later wake ever comes. THE FIX, one line of shape: the wake runs in a
       `nextTick` callback, i.e. after the render flush this very handler queued. PROVEN IN THE APP'S OWN CODE,
       0 file of the composer touched (`live9.mjs`, same live page, the store's `wake` wrapped so the app's call is
       re-run at four deferral levels): the synchronous call sees `rects 0` and 0 consume; a wake re-run at the
       microtask 9 ms later sees `rects 1, h 95` and the app's own composer CONSUMES -- slot `null`, footer 143 px,
       the Send guard answers enabled. `nextTick` is that microtask, Vue's own (`vue`'s `nextTick` resolves when
       `flushJobs` ends, and the wrapper flip above happens inside that flush). STILL 0 timer, 0 polling, 0
       observer, 0 watcher added to this file, and the desktop branch above still returns before any of it. */
    if (mobileMode.value === 'assistant') {
      const wakeTheTransfer = () => {
        useTransferStore().wake();
      };
      nextTick(wakeTheTransfer);
    }
  };

  /* THE REVERSE WAKE, CONSUMED HERE (2026-12-19 THIRD ACT, the owner's ordered REMAINS fix on the mobile "Copy to
     Editor" button, his words VERBATIM "Copy to Editor" is "really annoying"). THE BREAK, read out of this tree: on a
     phone-width window the editor half stands under the `v-show` at `MobileLayout.vue:77`, so a press made in the
     assistant half stands over a LIVE editor whose container answers 0 client rects, and
     `../assistant/composables/useSendToEditor.ts` used to answer it "The editor is not on screen", 0 slot written, 0
     text landing. THE FIX, one watcher of the store's `editorWakeTick`, mirroring the forward wake above rather than
     inventing a second mechanism: the press bumps that tick as the REQUEST, this file is the ONLY owner of
     `mobileMode` (BrowseView hands the name across and decides nothing), so this file is the only hand that can answer
     it -- and the answer is to land on the editor half, which is what makes the press VISIBLY land for the owner.
     THE DEFERRAL IS THE `8d5b945` LESSON, KEPT, not re-argued: the second bump -- the one the editor's own
     decline-or-consume needs -- runs inside `nextTick`, i.e. after the render flush this very write queued has lifted
     the `display: none`; a wake spent while the half is still collapsed is spent on nothing.
     WHY 0 LOOP, measured line by line: this handler's own deferred bump wakes this watcher a second time, the guard
     below answers `mobileMode.value === 'editor'` by then, and the handler writes nothing more -- TWO bumps per
     queued press and a landing, not a cycle. WHY THE DESKTOP BRANCH STAYS WRITE-FREE, like the forward wake above:
     `lt.md` returns first, and a desktop editor answers client rects at the press, so the desktop press never asks
     and never needs an answer. 0 timer, 0 polling, 0 observer, 0 new store field of its own, and the forward wake of
     `toggleSidebar` above stands UNMOVED at its one call site.

     DATED APPEND 2026-12-20 (review row 4, STORED HALF VS VISIBLE HALF AFTER A TRANSFER, the owner's ordered ruling):
     this watcher now WRITES the half it lands. WHY, measured (`/c/msys64/Downloads/nn_review_layout_20261220/probe_review5.mjs`,
     leg P6 at 412): the press moved the phone to the editor half -- halves `[false,true,false]`, chip `Editor`, the
     draft landed in the editor -- and wrote 0 flag, so `notenode.mobileMode` stayed `assistant` and the next reload put
     the phone back on the AI half. The visible half and the stored half disagreed until the user pressed the chip. THE
     RULING: a landing IS a state change, so it writes the same key the cycle writes, in the same act, 0 extra render
     and 0 extra wake. WHAT STANDS UNMOVED, each half pinned in `./useLayoutPanels.test.ts`: the RESTORE path still
     writes 0 and wakes 0 -- the mode ref is a storage read at its own initialiser and reaches neither this watcher nor
     `wake` / `wakeEditor` (the afb9140 pin); the FORWARD direction (chip lands on `assistant`, the draft wakes there)
     is untouched; and the desktop branch still returns before any of it. */
  watch(
    () => useTransferStore().editorWakeTick,
    () => {
      if (!$q.screen.lt.md) return; // 0 desktop write: the mode chip is the mobile drawer's business, as above
      if (mobileMode.value === 'editor') return; // the echo of this handler's own deferred bump lands here
      mobileMode.value = 'editor';
      /* THE LANDING WRITES ITS OWN HALF (2026-12-20, review row 4, dated above): one write per landing, the same key and
         the same value spelling the chip cycle uses -- so a reload comes back on the half this press left the phone on. */
      browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);
      const wakeTheEditorHalf = () => {
        useTransferStore().wakeEditor();
      };
      nextTick(wakeTheEditorHalf);
    },
  );

  /* THE CONTAINER, AND WHY IT IS THE WINDOW. The row these widths are handed to is the desktop layout's own root and
     it spans the page. The only drawer this app mounts is `BrowseChrome.vue`'s own `q-drawer`, which spells
     `behavior="mobile"` and is opened by the chrome button carrying `lt-md` -- hidden from 1024 up -- and an overlay
     drawer takes 0 row width in any case, so nothing hands a strip off this row on the desktop half. `window.innerWidth`
     is therefore the row's own width, bar the scrollbar -- the honest approximation, named rather than discovered, and
     measured in the scratch proof at exactly that much: innerWidth 1280 against a row measured 1270, the 10 px of the
     scrollbar, which makes every max 10 px GENEROUS and lands the editor at 240 where 250 is the named floor. It is on
     the safe side of a wrap because innerWidth is the width INSIDE a scrollbar, never wider than the row it is meant to
     be. Where there is no window at all -- this node harness, an SSR pass -- it answers 0, every max below answers no
     cap, and the behaviour is the one this file had before.

     THE APPROXIMATION IS RETIRED -- DATED APPEND 2026-12-20 (the owner's ordered iPad clamp fix, option 3). THE BLOCK
     ABOVE STANDS AS COMMITTED, including the 240 it already named: this act is the one that closes that number. WHAT
     WAS RE-TAKEN HERE (`/c/msys64/Downloads/nn_ipadfix_20261220/` and `/c/msys64/Downloads/nn_vdresize_20261220/minwidth_*
     .json`, live at :5173, stubbed `/api`, 0 login): the draggable row answers 1014 / 1170 / 1270 / 1526 at a window of
     1024 / 1180 / 1280 / 1536 -- 10 px narrower at every one of them, and the same 10 px at 1536 where no scrollbar is
     in the way (live at 1024: the document answers clientWidth == innerWidth == 1024 while the row answers 1014, so the
     10 px is this chrome's own frame and not only a scrollbar). A forced over-drag on the sidebar handle -- steps past
     what the clamp allows -- landed the EDITOR column at 240 px at all four widths, 10 px under the 250 this file names.
     HOW THAT SITS BESIDE THE 248-vs-250 row this project already committed (`DesktopLayout.vue`, the four column tokens
     act: "At 1280 the row answers 1014 + 8 + 248 and at 1024 it answers 758 + 8 + 248"): the same 1014 row, the same 250
     floor, TWO readings of what a clamped drag leaves -- 248 there, 240 here, one 8 px handle charged or not. Both
     readings sit under 250, and this act is what stops either of them: the max is now computed from the box the panels
     actually live in, so a clamp that promises 250 gets 250.
     WHY THE ROW AND NOT A NUMBER SUBTRACTED FROM THE WINDOW: the row IS the row -- `DesktopLayout.vue`'s root, the flex
     line that wraps instead of overflowing (`quasar.css:9763-9765`, spelled at the top of this file) and the element
     whose children are the sidebar, the editor, the assistant and the two handles every max below budgets. A scrollbar
     allowance or a frame allowance is a guess about one page; the row's own `clientWidth` is the answer for whatever
     page is on screen. THE HANDLES PICK WHICH ROW: on this tree TWO elements carry the `row` and `gt-sm` pair (the
     chrome's own picker row answers 513 at 1024), so the row asked for is the one carrying a `.resize-handle` -- the row
     these two widths are dragged in, and 0 class list of `DesktopLayout.vue` became a contract this file must keep. THE
     FALLBACK CHAIN IS THE OLD BEHAVIOUR, KEPT: while that row answers 0 (this `node` harness, an SSR pass, or the mobile
     half, where `quasar.css:12124-12127` hides the desktop row outright) the container is the window as it was, and
     where there is no window either it answers 0 and every max answers no cap. */
  const panelContainerWidth = () => {
    /* 2026-12-20 (option 3, the clamp fix): the live width of the row that carries the handles first, the window only
       as the fallback the comment above names. One read per call and 0 cached number: a drag step, a re-clamp and a
       window resize all ask this question at the moment they need the answer. */
    if (typeof document !== 'undefined') {
      const rows = Array.from(document.querySelectorAll('.row.gt-sm'));
      const row = rows.find((candidate) => candidate.querySelector('.resize-handle'));
      const rowWidth = row === undefined ? 0 : row.clientWidth;
      if (rowWidth > 0) return rowWidth;
    }

    return typeof window === 'undefined' ? 0 : window.innerWidth;
  };

  const sidebarMaxWidth = () => {
    const container = panelContainerWidth();
    return container > 0 ? maxSidebarWidth(container, assistantWidth.value, showAssistant.value) : undefined;
  };

  const assistantMaxWidth = () => {
    const container = panelContainerWidth();
    return container > 0 ? maxAssistantWidth(container, sidebarWidth.value, showSidebar.value) : undefined;
  };

  /* THE RE-CLAMP, ONE CALL FOR BOTH PANELS, RUN ONCE AT SETUP AND ON EVERY WINDOW RESIZE. A stored width belongs to
     the window it was written in; the same page in a narrower window is a different row. Clamping both here is what
     keeps a 1280 px arrangement from landing in a 1024 px window as a wrap. THE ONE THING IT DOES NOT DO, named: it
     writes nothing to storage. A width the row took away for the sake of a small window is not the user's choice, so
     widening the window and reloading returns the width he dragged to. */
  const reclampPanelWidths = () => {
    /* DATED APPEND 2026-12-20 (option 2c): the two clamps now keep their lowered value in `sidebarShelter` /
       `assistantShelter`, in memory and 0 write -- see THE WIDTH THE ROW TOOK AWAY above. The two widths are still set
       through `clampDraggedWidth` and nothing else, and this call still writes 0 to storage. */
    const sidebarClamped = clampDraggedWidth(sidebarWidth.value, 0, SIDEBAR_MIN_WIDTH, sidebarMaxWidth());
    sidebarShelter.value = shelteredWidth(sidebarWidth.value, sidebarClamped, sidebarShelter.value);
    sidebarWidth.value = sidebarClamped;

    const assistantClamped = clampDraggedWidth(assistantWidth.value, 0, ASSISTANT_MIN_WIDTH, assistantMaxWidth());
    assistantShelter.value = shelteredWidth(assistantWidth.value, assistantClamped, assistantShelter.value);
    assistantWidth.value = assistantClamped;
  };

  // Resizing logic
  let startX = 0;
  let startWidth = 0;

  /* THE DRAG MACHINE RUNS ON POINTER EVENTS NOW -- 2026-12-20 (the owner's ordered iPad fix, option 1: the pointer
     swap). WHAT MEASURED, and 0 of it reasoned out (`/c/msys64/Downloads/nn_ipad_matrix_20261220/matrix.mjs`, live at
     :5173, iPad UA, `hasTouch: true`): a six-step touch drag on the sidebar handle moved the column 0 px at 1024, 1180
     and 1280, while the same page's mouse drag moved it 38 / 180 / 180. The handle bound `mousedown`, which a finger
     never fires, and this machine then hung `mousemove` / `mouseup` off a start that never happened.
     WHY POINTER AND NOT A TOUCH BRANCH BESIDE THIS ONE: `pointerdown` / `pointermove` / `pointerup` are the one set of
     events a mouse, a finger and a pen all fire (`PointerEvent extends MouseEvent`, typescript's own `lib.dom.d.ts`), so
     one machine covers all three instead of two half-machines -- and every read this file makes of the payload is
     `event.clientX`, a name `PointerEvent` carries exactly as `MouseEvent` did. THE LEAK DISCIPLINE IS UNMOVED: the two
     `document` listeners of each half still leave through `removeDragListeners` at the drag end AND through
     `onUnmounted(removeResizeListeners)` mid-drag, the same two add-sites and two remove-sites per name this file had
     before. `setPointerCapture` was TRIED and NOT KEPT: with `touch-action: none` spelled on the handle
     (`DesktopLayout.vue`'s own style block, same act) the live run answers a full pointer sequence at `document` level
     and 0 `pointercancel`, so capture buys 0 px here -- a fact of the scratch JSON beside this commit, not an opinion.
     THE PINS OF THIS MACHINE live in `./useLayoutPanels.test.ts`; the mouse spellings that prose in this file still
     carries (item 2 of the header above, and the two comments below at the storage write and at this file's own D18 note
     in `../browse/useBrowseComposition.ts`) stand as committed text of the stops that wrote them. */
  const startResize = (event: PointerEvent) => {
    startX = event.clientX;
    startWidth = sidebarWidth.value;
    document.addEventListener('pointermove', onResize);
    document.addEventListener('pointerup', stopResize);
  };

  const onResize = (event: PointerEvent) => {
    const delta = event.clientX - startX;
    sidebarWidth.value = clampSidebarWidth(startWidth, delta, sidebarMaxWidth()); // min 150px, capped at the row
    dispatchPanelResize(); // 2026-12-18 (row 4 rework): let Vditor re-run its own padding -- see the helper above
  };

  const stopResize = () => {
    removeDragListeners();
    // Stored at the END of a drag and not per mousemove: one drag is one choice, and a write per mousemove is a write
    // per pixel the pointer travels.
    /* THE CLAMPED-FLOOR GUARD (2026-12-20, option 2c), REFINED THE SAME DAY by review row 3 (dated at `shouldStoreDraggedWidth`):
       a drag that barely moved while a shelter stood writes 0, so a phone detour cannot overwrite the width this run
       remembers. A drag that moved writes, and drops the shelter it was standing on -- on the FIRST drag, at 4 px. */
    if (shouldStoreDraggedWidth(sidebarWidth.value, startWidth, sidebarShelter.value)) {
      browserPanelWidthStorage.write(SIDEBAR_STORAGE_KEY, sidebarWidth.value);
      sidebarShelter.value = null;
    }
  };

  /* THE ASSISTANT MIRROR -- 2026-12-18 (Option A). THE ONE THAT RUNS THE OTHER WAY, and that is geometry and not
     taste: the sidebar handle is the sidebar's RIGHT edge, so a pointer moved right WIDENS that panel; the assistant
     handle is the assistant's LEFT edge, so the same rightward move NARROWS it. Hence `startX - event.clientX` below
     against the sidebar's `event.clientX - startX`. */
  const startResizeAssistant = (event: PointerEvent) => {
    startX = event.clientX;
    startWidth = assistantWidth.value;
    document.addEventListener('pointermove', onResizeAssistant);
    document.addEventListener('pointerup', stopResizeAssistant);
  };

  const onResizeAssistant = (event: PointerEvent) => {
    const delta = startX - event.clientX;
    assistantWidth.value = clampAssistantWidth(startWidth, delta, assistantMaxWidth());
    dispatchPanelResize(); // 2026-12-18 (row 4 rework): the same synthetic resize on this side
  };

  const stopResizeAssistant = () => {
    removeDragListeners();
    // THE SAME GUARD on the mirror side (2026-12-20, option 2c; refined by review row 3, dated above). The floor this
    // panel owns is still asked by the CLAMP on the line above and 0 more.
    if (shouldStoreDraggedWidth(assistantWidth.value, startWidth, assistantShelter.value)) {
      browserPanelWidthStorage.write(ASSISTANT_STORAGE_KEY, assistantWidth.value);
      assistantShelter.value = null;
    }
  };

  const removeDragListeners = () => {
    document.removeEventListener('pointermove', onResize);
    document.removeEventListener('pointerup', stopResize);
    document.removeEventListener('pointermove', onResizeAssistant);
    document.removeEventListener('pointerup', stopResizeAssistant);
  };

  /* THE WINDOW'S OWN LISTENER, next to the drag listeners it now shares a removal with: one removal path for every
     listener this file attaches, so the unmount below cannot leave one of them behind. */
  const removeResizeListeners = () => {
    removeDragListeners();
    window.removeEventListener('resize', reclampPanelWidths);
  };

  /* P4.2's addition (the plan asks for it by name): if the view unmounts mid-drag - a route change, a
     hot reload - only stopResize ever removed the two document listeners, so they stayed attached to
     the document and went on writing a `sidebarWidth` ref belonging to a dead setup. */
  onUnmounted(removeResizeListeners);

  const toggleAssistant = () => {
    showAssistant.value = !showAssistant.value;
    /* THE FLAG, ONE WRITE PER TOGGLE, AND THE TOGGLE RE-CLAMP -- 2026-12-20 (options 3 and 2b). THE FLAG closes
       RESULTS 5's first row: an assistant opened at 1280 came back CLOSED after a reload. THE RE-CLAMP closes the 30 px
       editor of RESULTS 6 P at this toggle path specifically -- this is the toggle the scratch probe pressed with a
       stored 1004 sidebar and 0 drags, and `sidebarMaxWidth` charges the assistant's width the moment this flag flips,
       so the row re-arranges in the same act that opened the panel. 0 storage write in the re-clamp itself. */
    browserPanelFlagStorage.write(ASSISTANT_OPEN_STORAGE_KEY, String(showAssistant.value));
    reclampPanelWidths();
  };
  /** END SIDE BAR STUFF */

  /**
   * "Which layout is active" - the decision the D-3 fix (P4.fix-2, `29cba0e`) needs and the decision
   * §K/D18 assigns to P4.2. `Browse.vue` keeps the watcher that rebuilds Vditor when it flips; the
   * flag itself is owned here, next to the mobile mode it belongs to. P4.6 formalises the rebuild
   * through `useMarkdownEditor.ts` / `vditorConfig.ts`; it does not re-declare this.
   */
  const isMobileLayout = computed(() => $q.screen.lt.md);

  const modeLabel = computed(() => modeLabelFor($q.screen.lt.md, mobileMode.value));

  /* isDark: the single source is `stores/uiStore.ts`. This file is its only writer, and the computed
     below is a read-only view of it - Browse.vue binds it straight to HistoryDialog's `isDark` prop. */
  const isDark = computed(() => ui.isDark);

  // Dynamic font size control (affects whole app)
  const fontSize = ref(FONT_DEFAULT_SIZE); // 1rem baseline

  const applyFontSize = () => {
    document.documentElement.style.setProperty('--app-font-size', `${fontSize.value}rem`);
  };

  const handleFontIncrease = () => {
    fontSize.value = increaseFontSize(fontSize.value);
    applyFontSize();
  };

  const handleFontDecrease = () => {
    // The guard, moved unchanged: at or below the floor nothing changes and nothing is re-applied.
    if (fontSize.value > FONT_MIN_SIZE) {
      fontSize.value = decreaseFontSize(fontSize.value);
      applyFontSize();
    }
  };

  const handleFontDefaults = () => {
    fontSize.value = FONT_DEFAULT_SIZE;
    applyFontSize();
  };

  const dayMode = () => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.
    ui.setDark(false);

    // Quasar light mode
    Dark.set(false);

    // Optional: remove any leftover custom dark classes
    document.documentElement.classList.remove('my-app-dark');
    document.documentElement.classList.add('my-app-day');

    // Vditor theme
    options.setEditorTheme?.('classic');
  };

  const nightMode = () => {
    ui.setDark(true);

    // Quasar dark mode
    Dark.set(true);

    // Optional compatibility class
    document.documentElement.classList.remove('my-app-day');
    document.documentElement.classList.add('my-app-dark');

    // Vditor theme
    options.setEditorTheme?.('dark');
  };

  /* NIGHT AT BOOT, THE WIRING -- the ruling is above, in `prefersDarkAtBoot`. It asks the browser the one
     question, and when the answer is YES it runs `nightMode` -- THE SAME FUNCTION the View menu's
     "Night Mode" entry runs (`../ui/menuGroupsScreenAndSession.ts:137-140`), which is the whole point:
     one owner, one route, and the store, Quasar's `Dark`, the `my-app-dark` class and the editor all move
     as they move for a press. THE CONSEQUENCE OF REUSING IT, said rather than hidden: `nightMode`'s own
     `console.log('nightMode')` (`:308`) now answers once at boot for a dark-OS visitor, beside the
     log a press gives -- a committed line of a committed handler, left as it is.

     RE-TAKEN 2026-12-20 (review row 7, the stale-prose sweep -- comments only, 0 behaviour touched): the three lines
     above name a printed line this file no longer has. `7b985ac` ("console strip: 99 debug logs out, 4 refusals
     re-classified to warn", 2026-12-19) took `nightMode`'s and `dayMode`'s debug lines out; the strip's own dated note
     stands above `dayMode`, a few lines below this block. So a dark-OS boot now moves the store, Quasar's `Dark`, the
     document class and the editor theme and prints nothing at all. THE CONSEQUENCE THIS SENTENCE MEANT TO NAME is
     unchanged in kind and truer than it was: reusing the handler means a boot runs exactly what a press runs -- which
     today is 0 log and the same four side effects.

     WHY IT IS DEFERRED TO `onMounted` AND NOT RUN INLINE -- A FAULT THIS HAND PUT IN AND THE OWNER CAUGHT AT
     THE SCREEN, HIS WORDS VERBATIM: "Uncaught (in promise) ReferenceError: can't access lexical declaration
     'setEditorTheme' before initialization", his console's chain reading `setEditorTheme
     useBrowseComposition.ts:90` <- `nightMode useLayoutPanels.ts:318` <- `useLayoutPanels
     useLayoutPanels.ts:332` <- `useBrowseComposition useBrowseComposition.ts:89` <- `setup BrowseView.vue:126`.
     THE MECHANISM, read off the committed composition and not guessed: `../browse/useBrowseComposition.ts:89-91`
     hands this composable the thunk `setEditorTheme: (theme) => setEditorTheme(theme)`, and the name that arrow
     reads is the `const` destructured from `useMarkdownEditor(...)` THREE LINES LATER at `:96`. A thunk is only a
     promise to look; the look happens when it is CALLED. Until this act nothing ever called it during setup --
     only a menu press did, long after the composition was built -- so the trap was never stepped in. Running
     `nightMode()` INLINE here calls that thunk while its target is still in its own temporal dead zone, and the
     whole `/browse` setup throws before it returns: ON A DARK-REPORTING MACHINE THE APP DOES NOT MOUNT AT ALL.
     DEFERRING TO `onMounted` IS THE FIX, AND IT IS THE VUE-SHAPED ONE: a mounted hook runs after the setup body
     has finished, so `setEditorTheme` is initialised by the time the thunk is called. THE SECOND FACT THAT MAKES
     IT SAFE, read off `./useMarkdownEditor.ts:143-145`: `setEditorTheme` is `vditorInstance.value?.setTheme(theme)`
     -- and a mounted hook registered HERE (this call site, `../browse/useBrowseComposition.ts:89`) runs BEFORE the
     one `useMarkdownEditor` registers at `:186` to build the instance, so at this moment the instance is null and
     the optional chain is a NO-OP and not a call on a half-built editor. THE THEME STILL LANDS: `isDark` is
     already true when that later hook builds Vditor, so `editorTheme(isDark.value)` answers `'dark'` at mount, as
     section 74 records. THE PINS BELOW ARE A NEGATIVE AND AN ORDER, so a later hand cannot move this call back
     inline and re-open the same trap: the Vue hook import carries `onMounted`, the composable registers exactly
     ONE mounted hook, and the boot act's own line must sit AFTER that hook in the source text. */
  onMounted(() => {
    /* THE BOOT RE-CLAMP AND THE WINDOW WATCHER -- 2026-12-18 (Option A, the owner's ordered word VERBATIM: 'Go for
       recommendation delegate the work, delegate after the review/tests'). Both ride INSIDE the one mounted hook this
       file already registers, on purpose: `useLayoutPanels.test.ts:458` pins that hook as exactly ONE, and a second
       registration would be a second shot at the boot colour act below it. A window listener rather than a Vue watcher
       for the same quoting reason -- a watcher needs `watch` added to the Vue import line this file's own test quotes
       whole (`useLayoutPanels.test.ts:457`), and this act adds no Vue primitive. The re-clamp runs BEFORE anything can
       be seen at a stale width, and the listener is what keeps a shrunk window from ever wrapping the row. */
    reclampPanelWidths();
    window.addEventListener('resize', reclampPanelWidths);
    /* DATED APPEND 2026-12-20 (option 3, the RESTORE ORDER): the three flags are already in the refs by the time this
       hook runs -- they are read at their own ref initialisers, above both width reads -- so this clamp sees the
       arrangement the user LEFT (an open assistant charges its width against the sidebar's max), which is what makes a
       stored max sidebar land sane instead of at the 30 px editor of RESULTS 6 P. THE CONSEQUENCE, said rather than
       hidden: a restored flag is CLAMPED, not trusted -- 0 new width rule is needed for a restored arrangement, the row
       is asked the same question it is asked on a resize. */

    if (!bootColourSchemeTaken) {
      bootColourSchemeTaken = true;

      if (prefersDarkAtBoot(() => window.matchMedia(PREFERS_DARK_QUERY))) {
        nightMode();
      }
    }
  });

  return {
    mobileMenuOpen,
    mobileMode,
    showSidebar,
    showAssistant,
    sidebarWidth,
    assistantWidth,
    startResize,
    onResize,
    stopResize,
    startResizeAssistant,
    onResizeAssistant,
    stopResizeAssistant,
    toggleSidebar,
    toggleAssistant,
    isMobileLayout,
    modeLabel,
    isDark,
    fontSize,
    handleFontIncrease,
    handleFontDecrease,
    handleFontDefaults,
    dayMode,
    nightMode,
  };
}
