import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Dark, useQuasar } from 'quasar';

import { msg } from '../../i18n/messages';
import { useUiStore } from '../../stores/uiStore';
// This file is the one layout that knows when the mobile assistant panel becomes visible, so it is the one
// layout that wakes the transfer store.
import { useTransferStore } from '../../stores/transferStore';

/**
 * P4.2: the layout chrome of `/browse` moved out of `Browse.vue`'s `setup()` unchanged - sidebar visibility
 * and width, the drag-resize handlers, the AI panel toggle, the mobile drawer open flag, the mobile mode
 * cycle, the mode chip label, the font scale and the day/night handlers. `isDark` itself lives in
 * `stores/uiStore.ts` (one source); this file is its only writer and the only place that pushes a theme
 * change out to Quasar, the document classes and the live editor. Like `useMenu.ts` (P4.1), this is a move,
 * not a redesign: `Browse.vue` keeps the same names it returns to its template.
 *
 * THE LEAK FIX P4.2 ADDS ON PURPOSE: `startResize` attaches drag listeners on `document`, and until P4.2 only
 * `stopResize` removed them. Unmounting mid-drag left them attached with the component gone, writing a ref
 * belonging to a dead setup. `onUnmounted` now removes them - a leak fix, not a behaviour change.
 *
 * 2026-12-18 (Option A: user-resizable desktop panels) re-bound the width trio: `DesktopLayout.vue` carries two
 * drag handles and one width binding per side panel plus a flex binding on the editor, the browse composition
 * destructures the names, `BrowseView.vue` hands them to the desktop half ONLY (the mobile half stays a
 * stacked column), and `assistantWidth` joins as the third panel's mirror. The clamp grew a max in the same
 * act: this row wraps rather than overflows (see THE RESIZE CLAMPS below).
 */

/* ------------------------------------------------------------------ *
 * The numbers, named. They were literals inline in Browse.vue.
 * ------------------------------------------------------------------ */

/** `sidebarWidth`'s starting value, in px ("Initial width in px"). */
export const SIDEBAR_DEFAULT_WIDTH = 300;
/** `onResize`'s floor, in px ("min 150px"). */
export const SIDEBAR_MIN_WIDTH = 150;

/* ------------------------------------------------------------------ *
 * THE RESIZE CLAMPS AND THE ASSISTANT MIRROR -- 2026-12-18 (Option A: user-resizable desktop panels).
 *
 * WHY A MAX IS MANDATORY AND NOT A POLISH: Quasar's CSS spells `.row` / `.column` / `.flex` with
 * `flex-wrap: wrap`, and the row this file sizes is one of those rows (`DesktopLayout.vue`'s root). A panel
 * taken past what that row can hold does not overflow it -- it WRAPS, the next panel dropping a line. A
 * floor alone (`SIDEBAR_MIN_WIDTH`) cannot stop that; a max is what stops it.
 *
 * WHY AN INLINE `width` IN PX CAN MOVE A `col-N` PANEL: `col-1..col-12` are `flex: 0 0 auto` and their share
 * is spelled as a `width` rule (`col-3` 25%, `col-4` 33.3333%), so a basis of `auto` resolves to that width
 * and an inline `width: Npx` answers instead of the percentage, the column class untouched.
 *
 * THE NUMBERS ARE A PICK, not a reading. The row is drawn from 1024 px up (`.gt-sm` is hidden below it);
 * there `maxSidebarWidth` answers 538 and `maxAssistantWidth` 458, both above their own floors (150 / 220),
 * so the clamps never fight and no drag can produce a wrap. `ASSISTANT_DEFAULT_WIDTH` 420 is the `col-4`
 * share read at 1280 px (33.3333% = 426.66); the sidebar keeps its pinned 300.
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
 * options 2 + 3; the approved spec and its measurements live in the scratch analysis at
 * `/c/msys64/Downloads/nn_layoutstore_20261220/`). This act changes 0 width rule beyond those measurements.
 *
 * WHY A CEILING (option 2a). `parseStoredPanelWidth` once accepted `1e9`, and that shipped: a boot carrying
 * it rendered a 33,554,164 px sidebar on a 33,554,162 px row -- Chromium caps one element at 2^25. The
 * clamp could not refuse it because the max is computed FROM the row (`panelContainerWidth`, below) and
 * that row had ALREADY grown to its own cap. The widest sidebar the clamp has been MEASURED to allow in a
 * real window is 1224 px (at 1920). `4000` is a pick: well over three times that widest real width and far
 * under an absurd one, so a stored value above it is a damaged byte and falls back exactly the way today's
 * garbage already falls back.
 *
 * WHY THE STORED ABSURD VALUE IS NOT REPAIRED: the house precedent for every untrustworthy stored row is
 * "kept, never repaired". The reader answers the default and writes 0; the stale row leaves storage only
 * when the user drags a width he actually chose. Until such a drag the bad byte sits there, unread, doing
 * nothing -- and this file gains 0 write path it did not have.
 *
 * THE THREE FLAGS (option 3). A reload used to forget an assistant opened at 1280 (it came back CLOSED), a
 * sidebar toggled off (it came back OPEN) and a phone chip cycled to AI (it came back on tree). Three keys
 * in the `notenode.*` namespace -- the namespace `../stores/legacyStorageMigration.ts` rules for every new
 * write -- carry that state, read at setup through the same validated-read discipline
 * `parseStoredPanelWidth` carries for the widths: a boolean is `'true'` or `'false'` and nothing else, a
 * mode is one of the three `MobileMode` words and nothing else, anything else answers the shipped default.
 *
 * THE `notenode.layoutVersion` MARKER WAS CONSIDERED AND DROPPED, one line: 0 reader would consult it
 * today -- these keys are new, self-describing, and every garbage shape already answers a safe default. The
 * act that ever changes a layout key's FORM writes it then.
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
 *  Renamed and re-semantisiced 2026-12-20 by review row 3. It was `CLAMP_FLOOR_TOLERANCE = 24`: a band measured
 *  UP FROM each panel's own floor, which decided shelter by WHERE a drag sat -- and the band refused choices a
 *  user meant (a deliberate 10 px and a real 20 px were both refused). It is now a movement tolerance asked of
 *  the drag itself. THE FOUR MEASUREMENTS THAT BOUND THE NUMBER, re-taken and not inherited: the scratch that
 *  destroyed a stored 500 moved 1 px; the smallest DELIBERATE drags measured moved 10 px and 38 px. 4 stands
 *  above the 1-2 px of pointer jitter and under every real drag. */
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

/* The mode chip's text: `Desktop` on a wide screen, otherwise the active panel's label. R8.3 GROUP B made
 * all FOUR words this chip prints rows of `src/i18n/messages.ts`, asked at the moment the chip is drawn;
 * the mode it NAMES is unchanged -- only where the word comes from moved. */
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
 * 2026-12-18 (Option A) added an optional THIRD argument: the max this hand's own clamp arithmetic computes
 * for the row as it stands. Left off, the function is floor-only, which is why every pinned call below it
 * still answers the number it answered. */
export function clampSidebarWidth(startWidth: number, delta: number, maxWidth?: number): number {
  return clampDraggedWidth(startWidth, delta, SIDEBAR_MIN_WIDTH, maxWidth);
}

/** `onResizeAssistant`: the same clamp at the assistant's own floor (2026-12-18, Option A). */
export function clampAssistantWidth(startWidth: number, delta: number, maxWidth?: number): number {
  return clampDraggedWidth(startWidth, delta, ASSISTANT_MIN_WIDTH, maxWidth);
}

/** One dragged panel width, floored and capped. THE ORDER OF THE TWO CLAMPS IS THE RULING: the floor is applied
 *  first and the cap second, EXCEPT where the cap sits under the floor -- there the floor wins, because a panel
 *  narrower than its own floor is useless to read while a row that over-subscribes by a few px is what wraps the
 *  layout. Measured above, that case cannot be reached in the band this row is drawn in.
 *
 *  2026-12-20 (review row 1, the ULTRA-WIDE CEILING CONTRADICTION): the row's own max is now met by
 *  `PANEL_WIDTH_CEILING` before it is applied, so a drag cannot land on, write, or display a width the reader
 *  will refuse. Measured: a 4600 px window answered a 4324 sidebar max, the over-drag WROTE 4324, and the next
 *  boot refused its own stored number (read ceiling 4000) and came back at the default -- a broken band where
 *  `PANEL_WIDTH_CEILING < row max`, reachable from about a 4,280 px window up. THE FIX'S SHAPE: the ceiling
 *  joins THIS shared clamp instead of becoming a second guard at a write site, so the DISPLAYED width, the
 *  width written at the drag end and the width the reader trusts are one number. 0 new constant: it is the
 *  ceiling the read side already names, now asked on the write side too. 0 rule above moved. */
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

/* SYNTHETIC WINDOW RESIZE ON EVERY DRAG STEP -- 2026-12-18 (review row 4 rework), replacing the `!important`
 * CSS band-aid deleted in `src/style.css` the same act. Vditor recomputes its own editor padding only at render
 * and on a window 'resize' (vditor dist/index.js: `afterRender` -> `resizeCb` -> `setPadding`), and a panel drag
 * fires 0 such event -- which is what left its inline padding reading the number of the WIDER panel. WHY TWO
 * FIRES: the first runs while the drag handler is still on the stack and Vue has only QUEUED the panel's new
 * width (the style patch lands on the microtask flush), so that recompute reads the frame-old box; the frame
 * callback runs AFTER that flush, so the box Vditor measures is the one this step just wrote. */
export function dispatchPanelResize(): void {
  if (typeof window === 'undefined') return;
  const fire = () => window.dispatchEvent(new Event('resize'));
  fire();
  window.requestAnimationFrame(fire);
}

/* THE TWO WIDTHS, STORED -- 2026-12-18 (Option A), the same ruling shape `src/i18n/locale.ts` carries for the
 * locale: the handle is a PARAMETER, never a `localStorage` call in place, because `vitest.config.ts` runs
 * `environment: 'node'` and this harness has no storage object to borrow. A test hands a fake; the shipped app
 * hands the browser's own; a platform with no storage object answers "stored nothing" and "wrote nothing"
 * instead of throwing. The two `try` halves are the browser that owns a storage object and still refuses it
 * (private mode): losing a width must not break a run that is already open. */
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
 *  2026-12-20 (option 2a): a number over `PANEL_WIDTH_CEILING` answers null too, and therefore the same default
 *  every other untrustworthy value gets -- the ceiling is the third door, asked LAST, after the rounding (a stored
 *  `4000.6` rounds to 4001 and is refused). Nothing above this line moved. Measured reason for the door: `1e9`
 *  shipped a 33.5M px row, while the widest max the clamp itself ever allows measures 1224 px. THE RULING BESIDE
 *  IT: the stored value is refused, never repaired -- see the block at the keys. */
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

/* THE THREE FLAGS, STORED -- 2026-12-20 (option 3). A SEPARATE handle from `browserPanelWidthStorage`,
 * deliberately: that one's `write` promises a NUMBER, a flag is a string, and this project keeps a promise
 * rather than widening one. The two `try` halves are the same two guards the width handle carries (no
 * storage object at all; a browser that owns one and still refuses it): losing a remembered toggle must not
 * break a run that is already open. */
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
 *  writer produces -- `String(true)` / `String(false)`. Everything else answers the shipped default: `'1'` is answered
 *  as garbage on purpose (a flag key is a new namespace, so 0 legacy spelling of it exists to honour, and a reader
 *  that guesses at `'1'` / `'yes'` / `'on'` is a reader that later guesses at whatever a third party writes). */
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

/* THE WIDTH THE ROW TOOK AWAY, KEPT IN MEMORY -- 2026-12-20 (option 2c). THE BREAK, measured (RESULTS 4 J5,
 * probe 5): a boot at a 412 px window parks a stored 500 at the 150 floor -- below 1024 the desktop row
 * answers 0 and the max falls back to `window.innerWidth`, where 146 sits UNDER the floor -- then the same
 * tab is widened to 1280, where the ref still answers 150 (a clamped width never grows back), and ONE 1 px
 * drag writes 151 to storage. The user's 500 is gone: a phone detour erased a desktop choice through a drag
 * of one pixel. The same boot with 0 drag keeps 500, so the destruction belongs to the drag alone.
 *
 *  THE RULE THIS ACT WRITES, in two halves:
 *  1. A re-clamp that LOWERS a width remembers, in memory only, the width it lowered (0 storage write -- the
 *     same ruling the re-clamp already carries: a width the row took away is not the user's choice).
 *  2. At a drag END, a drag that barely MOVED while such a shelter stands (`|dragged - startWidth| <=
 *     DRAG_SCRATCH_TOLERANCE`) writes 0: it is a scratch off a clamp-parked panel, not a choice, and the
 *     remembered width stays his. A drag that moved writes, and clears the shelter: real drags still persist.
 *  WHY BOTH ENDS AND NOT ONE: a desktop user parked at 500 who drags down to 160 starts outside the band, so
 *  his choice lands; a phone detour starts at the floor because the clamp put it there, so its scratch does
 *  not. THE HONEST COST: a real drag that starts at a clamp-parked floor AND lands within the tolerance is
 *  read as a scratch and writes 0 -- the narrow band where a hand cannot tell a scratch from a choice.
 *
 *  THE RULE AS REFINED, 2026-12-20 (review row 3, the owner's ordered fix): the original half 2 measured
 *  shelter by WHERE a drag sat, and review measured a real user paying that cost -- a deliberate 10 px and a
 *  real 20 px near-floor choice were refused, so he needed two drags to keep one number. Half 1 stands
 *  untouched; half 2 now tests the drag's MOVEMENT (4 px). Re-taken live: the phone-boot 1 px scratch still
 *  writes 0 and the stored 500 survives; 0 shelter means 0 protection; a real drag out of the near-floor
 *  zone saves on the FIRST drag and clears the shelter it stood on; and a 20 px choice made standing on the
 *  floor is a choice, and it writes 20 px. */
export function shelteredWidth(beforeClamp: number, afterClamp: number, current: number | null): number | null {
  if (afterClamp < beforeClamp) return beforeClamp;
  return current;
}

/** May this drag END write its width? See the block above. `sheltered` is the width an earlier re-clamp took away, or
 *  null when nothing was ever taken from this run.
 *
 *  2026-12-20 (review row 3): this function's FOURTH argument, the panel's own floor, left with the band it defined --
 *  the test is the drag's movement now, and a movement asks nothing of where the drag sits. Both drag ends still hand
 *  their floor to the CLAMP above (`SIDEBAR_MIN_WIDTH` / `ASSISTANT_MIN_WIDTH`) and pass 0 floor here. */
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
 * NIGHT AT BOOT -- the decision, pure. P8 option (B) of `docs/P8-PLAN.md` section 74's four: FOLLOW
 * `prefers-color-scheme` AT BOOT.
 *
 * The night mode ALREADY EXISTS and already turns Quasar's dark mode on (`nightMode` below moves the
 * store's `isDark`, `Dark.set`, the `my-app-dark` document class and the Vditor `'dark'` theme; `dayMode`
 * is its mirror; the View menu reaches both). What no run had ever done was PRESS it. This act builds no
 * night panel and no toggle: it makes the mode the app can already be put into happen ONCE, AT BOOT, when
 * the operating system asks for it.
 *
 * WHY THE DECISION IS A PURE FUNCTION HERE AND NOT AN INLINE BROWSER QUERY: the harness has no DOM
 * (`environment: 'node'`), the same reason `nextMobileMode`, `clampSidebarWidth`, `increaseFontSize` and
 * `decreaseFontSize` above are pure. A test can answer YES, NO, NOTHING and BROKEN without a browser.
 *
 * WHY QUASAR'S OWN `set("auto")` MODE IS NOT USED, although the pinned Quasar offers it: the auto branch
 * reads the OS query live AND attaches a listener, which would put the `body--dark` fact in Quasar's hands
 * while `stores/uiStore.ts`'s `isDark` -- what the dialogs read and what the editor builds from -- stayed
 * where it was. Two owners of one fact is the exact shape `uiStore.ts` was written to end. THE RULING:
 * follow the OS at BOOT ONLY, through the app's OWN `nightMode`, so the store, Quasar, the document class
 * and the live editor all move together. THE HONEST HALF: an OS that flips from light to dark MID-SESSION
 * is NOT followed -- a reload or the View menu is what moves it. That is a limit of this shape, not an
 * oversight to discover later.
 *
 * WHY THE NIGHT SIDE ONLY: the shipped default IS the day face (`uiStore.ts` initialises `isDark: false`).
 * Answering NO would call `dayMode`, which also re-themes a live editor -- a behaviour change for a user
 * whose OS says light and who is already seeing what he sees today. This act changes the boot state of
 * dark-OS users and leaves light-OS users exactly as they are.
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
 *  (`../browse/useBrowseComposition.ts`) and that composition is built when `BrowseView.vue` mounts, so a route
 *  change away from `/browse` and back would re-run the composable and re-apply the OS's face on top of a mode
 *  the owner had already chosen from the View menu. A page reload is where a new OS preference is meant to be
 *  picked up. Module-level on purpose: it is the page's state and not a component's. */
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
     BEFORE the two width reads below and long before the boot re-clamp in `onMounted` runs: a clamp computed against
     an OPEN panel is a different max than the same clamp computed against a closed one, and the measured bug this
     ordering closes is storage carrying the widest sidebar the clamp allows while the assistant opens -- the row
     answered a 30 px editor because the flags a reload is supposed to remember were never stored and the boot clamp
     ran against a CLOSED panel. Reading the flags first is what makes the boot clamp see the arrangement the user
     left. 0 render-loop read here: one read per key per page load, at the same moment the two widths are read. */
  const mobileMode = ref<MobileMode>(readStoredMobileMode(browserPanelFlagStorage, MOBILE_MODE_STORAGE_KEY, 'tree'));

  /** BEGIN SIDE BAR STUFF */
  /* `showSidebar` IS THE DESKTOP HALF'S FLAG -- 2026-12-20 (review row 2, DESKTOP FLAG LEAKING TO THE PHONE). Why
     it is desktop-only: (1) the phone half has no sidebar to hide -- its tree is one of the three halves the mode
     chip cycles, so `mobileMode` already decides whether the tree is on screen and the flag can only contradict
     it; (2) the flag has no phone writer -- `toggleSidebar`'s mobile branch changes `mobileMode` and touches 0
     flag, so a `false` stored on a desktop made the phone tree unreachable with 0 phone control that could bring
     it back. THE ACTUAL GATE now lives in the layout markup -- `MobileLayout.vue` gates its tree drawer on the
     chip and reads 0 flag, the way that file already reads 0 `showAssistant`. THIS ref, its read, its one writer
     and its one storage key all stand unmoved, and the desktop toggle behavior is unchanged. */
  const showSidebar = ref(readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY, true));
  const showAssistant = ref(readStoredFlag(browserPanelFlagStorage, ASSISTANT_OPEN_STORAGE_KEY, false));

  /* THE TWO WIDTHS, AS STATE -- 2026-12-18 (Option A: user-resizable desktop panels). `sidebarWidth` stood in
     this file unread since P4.2 moved it; `assistantWidth` is its new mirror. Both start from a stored width
     when one can be trusted, and both are re-clamped against the live row before anything renders. */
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
      /* THE TOGGLE RE-CLAMP (2026-12-20, option 2b): the re-clamp used to run at boot, on a window resize and at
         every drag step, but NOT on either toggle path -- so a stored max sidebar plus an assistant opened with 0
         drags left the row over-subscribed and the editor under its 250 floor until a later resize tick put it
         right. Opening or closing a panel is exactly the act that changes what the row can promise the OTHER panel,
         so it is exactly the act that owes a re-clamp. 0 storage write in this call: the re-clamp is the one that
         never writes. */
      reclampPanelWidths();
      return;
    }

    // MOBILE MODE SWITCH
    mobileMode.value = nextMobileMode(mobileMode.value);
    /* THE HALF THE PHONE SHOWS, WRITTEN ONCE PER CYCLE (2026-12-20, option 3): one write per press. THE WRITE THE
       CYCLE DOES NOT GAIN, named: the reverse-wake watcher below also lands a mode (`'editor'`, on a phone "Copy
       to Editor" press). The ruling there (review row 4, measured live) is that such a landing WRITES this key
       too: the press moved the phone to the editor half while the stored key stayed on the AI half, so a reload
       put the phone back where the user had not left it -- a landing the user can SEE is a state change. Two
       writes of this key in this file: this cycle and that landing. */
    browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);

    /* THE TRANSFER WAKE (2026-12-19, the owner's ordered fix), AND ITS ONE-RENDER DEFERRAL (same row, second
       act). THE BREAK: below 1024 px the assistant panel lives inside `MobileLayout.vue`'s `v-show` wrapper, so
       its Composer footer is mounted from page load and answers 0 client rects whenever the chip reads tree or
       editor. A transfer pressed there is DECLINED by that footer's own visibility gate (`components/Composer.vue`)
       and waits in the slot -- but a watcher of the slot alone wakes only on a SLOT change, and flipping this chip
       changes 0 value in the slot, so the now-visible footer never re-reads it. THE FIX: landing on assistant
       bumps the store's wake tick, and the Composer's watcher (slot, tick) re-runs its decline-or-consume -- with 0
       knowledge of the mode, the wrapper or this file on the composer side. THE DEFERRAL: the first act assumed
       the wake lands after the render it queues; measured live, that is FALSE -- this handler's synchronous wake
       runs while the `v-show` wrapper is still collapsed (0 footer rects, `consumePendingDraft` asked 0 time),
       while a wake re-run at the post-flush microtask measures the footer standing and the app's own composer
       CONSUMES. So the wake runs in `nextTick`, Vue's own post-flush microtask. 0 timer, 0 polling, 0 observer,
       0 watcher added to this file; the desktop branch returned above and stays write-free -- a visible desktop
       footer still consumes on the write itself. */
    if (mobileMode.value === 'assistant') {
      const wakeTheTransfer = () => {
        useTransferStore().wake();
      };
      nextTick(wakeTheTransfer);
    }
  };

  /* THE REVERSE WAKE, CONSUMED HERE (2026-12-19 THIRD ACT, the REMAINS fix on the mobile "Copy to Editor"
     button). THE BREAK: on a phone-width window the editor half stands under `MobileLayout.vue`'s `v-show`, so a
     press made in the assistant half stands over a LIVE editor whose container answers 0 client rects, and
     `../assistant/composables/useSendToEditor.ts` answered it "The editor is not on screen" -- 0 slot written, 0
     text landing. THE FIX, one watcher of the store's `editorWakeTick`, mirroring the forward wake above rather
     than inventing a second mechanism: the press bumps that tick as the REQUEST, this file is the ONLY owner of
     `mobileMode` (BrowseView hands the name across and decides nothing), so this file is the only hand that can
     answer it -- and the answer is to land on the editor half, which is what makes the press VISIBLY land.
     THE DEFERRAL IS THAT LESSON, KEPT: the second bump -- the one the editor's own decline-or-consume needs --
     runs inside `nextTick`, i.e. after the render flush this very write queued has lifted the `display: none`; a
     wake spent while the half is still collapsed is spent on nothing. WHY 0 LOOP: this handler's own deferred
     bump wakes this watcher a second time, the echo guard below answers first, and the handler writes nothing
     more -- TWO bumps per queued press and a landing, not a cycle. WHY THE DESKTOP BRANCH STAYS WRITE-FREE, like
     the forward wake above: `lt.md` returns first, and a desktop editor answers client rects at the press, so the
     desktop press never asks and never needs an answer. 0 timer, 0 polling, 0 observer, 0 new store field of its
     own, and the forward wake of `toggleSidebar` above stands UNMOVED at its one call site.

     2026-12-20 (review row 4, STORED HALF VS VISIBLE HALF AFTER A TRANSFER): this watcher now WRITES the half it
     lands. Measured: a press moved the phone to the editor half and wrote 0 flag, so the stored mode stayed on
     the AI half and the next reload put the phone back there -- visible half and stored half disagreed until the
     user pressed the chip. THE RULING: a landing IS a state change, so it writes the same key the cycle writes,
     in the same act, 0 extra render and 0 extra wake. WHAT STANDS UNMOVED, each half pinned in
     `./useLayoutPanels.test.ts`: the RESTORE path still writes 0 and wakes 0 -- the mode ref is a storage read at
     its own initialiser and reaches neither this watcher nor the two wake actions; the FORWARD direction (chip
     lands on assistant, the draft wakes there) is untouched; and the desktop branch still returns before any of
     it. */
  watch(
    () => useTransferStore().editorWakeTick,
    () => {
      if (!$q.screen.lt.md) return; // 0 desktop write: the mode chip is the mobile drawer's business, as above
      if (mobileMode.value === 'editor') return; // the echo of this handler's own deferred bump lands here
      mobileMode.value = 'editor';
      /* THE LANDING WRITES ITS OWN HALF (2026-12-20, review row 4, dated above): one write per landing, the same
         key and the same value spelling the chip cycle uses -- so a reload comes back on the half this press left
         the phone on. */
      browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);
      const wakeTheEditorHalf = () => {
        useTransferStore().wakeEditor();
      };
      nextTick(wakeTheEditorHalf);
    },
  );

  /* THE CONTAINER: THE ROW, WITH THE WINDOW AS FALLBACK. The row these widths are handed to is the desktop
     layout's own root and it spans the page; the only drawer this app mounts is `BrowseChrome.vue`'s own
     `q-drawer` (`behavior="mobile"`, hidden from 1024 up), and an overlay drawer takes 0 row width in any case.
     `window.innerWidth` was the original approximation, measured: the draggable row answers 10 px narrower at
     every window width (1024 -> 1014, 1280 -> 1270 -- the scrollbar plus this chrome's own frame, and the same
     10 px at 1536 where no scrollbar is in the way), which made every max GENEROUS: a forced over-drag past the
     clamp landed the EDITOR column at 240 px, under the 250 this file names. 2026-12-20 (the iPad clamp fix,
     option 3) retired the approximation: THE MAX IS NOW COMPUTED FROM THE BOX THE PANELS LIVE IN, so a clamp
     that promises 250 gets 250. WHY THE ROW AND NOT A NUMBER SUBTRACTED FROM THE WINDOW: the row IS the row --
     the flex line that wraps instead of overflowing, whose children are the sidebar, the editor, the assistant
     and the two handles every max below budgets; a scrollbar or frame allowance is a guess about one page, the
     row's own `clientWidth` answers whatever page is on screen. THE HANDLES PICK WHICH ROW: on this tree TWO
     elements carry the `row` and `gt-sm` pair, so the row asked for is the one carrying a `.resize-handle` -- 0
     class list of `DesktopLayout.vue` became a contract this file must keep. THE FALLBACK CHAIN IS THE OLD
     BEHAVIOUR, KEPT: while that row answers 0 (this `node` harness, an SSR pass, or the mobile half, where the
     desktop row is hidden outright) the container is the window as it was, and where there is no window either
     it answers 0 and every max answers no cap. */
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
    /* 2026-12-20 (option 2c): the two clamps now keep their lowered value in `sidebarShelter` /
       `assistantShelter`, in memory and 0 write -- see THE WIDTH THE ROW TOOK AWAY above. The two widths are
       still set through the clamp and nothing else, and this call still writes 0 to storage. */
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

  /* THE DRAG MACHINE RUNS ON POINTER EVENTS -- 2026-12-20 (the iPad fix, option 1: the pointer swap), measured
     and 0 of it reasoned out: a six-step touch drag on the sidebar handle moved the column 0 px at 1024, 1180
     and 1280, while the same page's mouse drag moved it 38 / 180 / 180. The handle bound `mousedown`, which a
     finger never fires, and the machine then hung its move/up listeners off a start that never happened.
     WHY POINTER AND NOT A TOUCH BRANCH BESIDE THIS ONE: pointer down/move/up are the one set of events a
     mouse, a finger and a pen all fire, and every read this file makes of the payload is `event.clientX`, a
     name `PointerEvent` carries exactly as `MouseEvent` did. THE LEAK DISCIPLINE IS UNMOVED: the two
     `document` listeners of each half still leave at the drag end AND through `onUnmounted` mid-drag, the same
     add-sites and remove-sites per name this file had before. `setPointerCapture` was TRIED and NOT KEPT:
     with `touch-action: none` spelled on the handle (`DesktopLayout.vue`'s own style block) the live run
     answers a full pointer sequence at `document` level and 0 `pointercancel`, so capture buys 0 px here. */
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
    /* THE FLAG, ONE WRITE PER TOGGLE, AND THE TOGGLE RE-CLAMP -- 2026-12-20 (options 3 and 2b). THE FLAG
       closes the reload gap: an assistant opened at 1280 used to come back CLOSED. THE RE-CLAMP closes the
       under-floor editor at this toggle path specifically -- this is the toggle a stored max sidebar plus 0
       drags reached with the assistant opening, and `sidebarMaxWidth` charges the assistant's width the moment
       this flag flips, so the row re-arranges in the same act that opened the panel. 0 storage write in the
       re-clamp itself. */
    browserPanelFlagStorage.write(ASSISTANT_OPEN_STORAGE_KEY, String(showAssistant.value));
    reclampPanelWidths();
  };
  /** END SIDE BAR STUFF */

  /**
   * "Which layout is active" - the decision the D-3 fix (P4.fix-2) needs and the decision §K/D18 assigns to
   * P4.2. `Browse.vue` keeps the watcher that rebuilds Vditor when it flips; the flag itself is owned here,
   * next to the mobile mode it belongs to. P4.6 formalises the rebuild through `useMarkdownEditor.ts` /
   * `vditorConfig.ts`; it does not re-declare this.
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
    // REMAINS row 3 item 3 (owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.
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
     question, and when the answer is YES it runs `nightMode` -- THE SAME FUNCTION the View menu's "Night
     Mode" entry runs, which is the whole point: one owner, one route, and the store, Quasar's `Dark`, the
     `my-app-dark` class and the editor all move as they move for a press. THE CONSEQUENCE OF REUSING IT,
     said rather than hidden: a boot runs exactly what a press runs -- today that is 0 log (the console
     strip took the handler's debug line out; its dated note stands above `dayMode`) and the same four side
     effects.

     WHY IT IS DEFERRED TO `onMounted` AND NOT RUN INLINE -- a fault this hand put in and the owner caught
     at the screen (`ReferenceError: can't access lexical declaration 'setEditorTheme' before
     initialization`): the composition hands this composable a thunk whose body reads the editor name
     destructured from the markdown editor hook THREE LINES AFTER the call that hands the thunk over. A
     thunk is only a promise to look; the look happens when it is CALLED. Calling the boot act inline here
     called the thunk while its target was still in its temporal dead zone, and the whole `/browse` setup
     threw before it returned: ON A DARK-REPORTING MACHINE THE APP DID NOT MOUNT AT ALL. A mounted hook
     runs after the setup body has finished, so the name is initialised by the time the thunk is called.
     THE SECOND FACT THAT MAKES IT SAFE: the editor hook's own mounted hook -- the one that builds the
     instance -- registers LATER than this file's, so at this moment the instance is null, the optional
     chain is a NO-OP, and not a call on a half-built editor. THE THEME STILL LANDS: `isDark` is already
     true when that later hook builds Vditor, so the editor is built dark at mount. THE PINS BELOW ARE A
     NEGATIVE AND AN ORDER, so a later hand cannot move this call back inline and re-open the same trap:
     the Vue hook import carries the mounted hook, the composable registers exactly ONE mounted hook, and
     the boot act's own line must sit AFTER that hook in the source text. */
  onMounted(() => {
    /* THE BOOT RE-CLAMP AND THE WINDOW WATCHER -- 2026-12-18 (Option A). Both ride INSIDE the one mounted hook
       this file already registers, on purpose: this file's test pins that hook as exactly ONE, and a second
       registration would be a second shot at the boot colour act below it. A window listener rather than a Vue
       watcher: this act adds no Vue primitive. The re-clamp runs BEFORE anything can be seen at a stale width,
       and the listener is what keeps a shrunk window from ever wrapping the row. */
    reclampPanelWidths();
    window.addEventListener('resize', reclampPanelWidths);
    /* 2026-12-20 (option 3, the RESTORE ORDER): the three flags are already in the refs by the time this hook
       runs -- they are read at their own ref initialisers, above both width reads -- so this clamp sees the
       arrangement the user LEFT (an open assistant charges its width against the sidebar's max), which is what
       makes a stored max sidebar land sane. THE CONSEQUENCE, said rather than hidden: a restored flag is
       CLAMPED, not trusted -- 0 new width rule is needed for a restored arrangement, the row is asked the same
       question it is asked on a resize. */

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
