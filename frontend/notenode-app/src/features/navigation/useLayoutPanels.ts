import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Dark, useQuasar } from 'quasar';

import { msg } from '../../i18n/messages';
import { useUiStore } from '../../stores/uiStore';
// This file is the one layout that knows when the mobile assistant panel becomes visible, so it is the one
// layout that wakes the transfer store.
import { useTransferStore } from '../../stores/transferStore';

/**
 * P4.2: the layout chrome of `/browse` moved out of `Browse.vue`'s `setup()` unchanged - sidebar visibility
 * and width, the drag-resize handlers, the AI panel toggle, the mobile drawer flag, the mode cycle, the mode
 * chip label, the font scale, the day/night handlers. `isDark` itself lives in `stores/uiStore.ts` (one
 * source); this file is its only writer and the only place pushing a theme out to Quasar, the document
 * classes and the live editor.
 *
 * THE LEAK FIX P4.2 ADDS: `startResize` attaches drag listeners on `document` and only `stopResize` removed
 * them, so unmounting mid-drag left them writing a ref of a dead setup. `onUnmounted` removes them too - a
 * leak fix, not a behaviour change.
 *
 * 2026-12-18 (Option A: user-resizable desktop panels) re-bound the width trio: two drag handles, one width
 * binding per side panel, a flex binding on the editor, handed to the desktop half ONLY (the mobile half
 * stays a stacked column), with `assistantWidth` as the third panel's mirror. The clamp grew a max in the
 * same act: this row wraps rather than overflows (see THE RESIZE CLAMPS below).
 */

/* ------------------------------------------------------------------ *
 * The panel numbers, named.
 * ------------------------------------------------------------------ */

/** `sidebarWidth`'s starting value, in px ("Initial width in px"). */
export const SIDEBAR_DEFAULT_WIDTH = 300;
/** `onResize`'s floor, in px ("min 150px"). */
export const SIDEBAR_MIN_WIDTH = 150;

/* ------------------------------------------------------------------ *
 * THE RESIZE CLAMPS AND THE ASSISTANT MIRROR -- 2026-12-18 (Option A: user-resizable desktop panels).
 *
 * WHY A MAX IS MANDATORY: Quasar spells `.row` / `.column` / `.flex` with `flex-wrap: wrap`, and the row this
 * file sizes is one (`DesktopLayout.vue`'s root). A panel past what the row can hold does not overflow -- it
 * WRAPS. A floor alone cannot stop that; a max does.
 *
 * WHY AN INLINE `width` IN PX MOVES A `col-N` PANEL: `col-1..col-12` are `flex: 0 0 auto` with their share
 * spelled as a `width` rule (`col-3` 25%, `col-4` 33.3333%), so an inline `width: Npx` answers instead of the
 * percentage, the column class untouched.
 *
 * THE NUMBERS ARE A PICK, not a reading: the row draws from 1024 px up (`.gt-sm` hides it below), where the
 * maxima 538 / 458 stand above their floors 150 / 220 -- no clamp fight, no wrap. `ASSISTANT_DEFAULT_WIDTH`
 * 420 is the `col-4` share at 1280 px (426.66); the sidebar keeps its pinned 300.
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
/** Both handles budgeted together: the assistant's answers 0 width while that panel is closed, and charging it
 *  anyway is slack against a wrap, not a lie about what is on screen. */
export const RESIZE_HANDLE_TOTAL = 2 * RESIZE_HANDLE_WIDTH;

/** The storage keys of the two widths -- the shape and `notenode.` prefix `src/i18n/locale.ts` gives its
 *  `APP_LOCALE_STORAGE_KEY`. */
export const SIDEBAR_STORAGE_KEY = 'notenode.sidebarWidth';
export const ASSISTANT_STORAGE_KEY = 'notenode.assistantWidth';

/* ------------------------------------------------------------------ *
 * THE READ-TIME CEILING AND THE THREE LAYOUT FLAGS -- 2026-12-20 (LAYOUT STORAGE act, options 2 + 3;
 * measurements: `nn_layoutstore_20261220` scratch analysis, live at :5173).
 *
 * WHY A CEILING (option 2a): `parseStoredPanelWidth` once accepted `1e9`, and that shipped -- a 33.5M px
 * sidebar on a 33.5M px row (Chromium caps one element at 2^25). The clamp could not refuse it because its
 * max is computed FROM the row (`panelContainerWidth`, below), which had ALREADY grown to its own cap. The
 * widest sidebar measured from a real window is 1224 px (at 1920); `4000` is a pick well above that and far
 * below absurd, so a stored value over it is a damaged byte and falls back as today's garbage does.
 *
 * WHY NOT REPAIRED: the house precedent for untrustworthy stored rows -- "kept, never repaired". The reader
 * answers the default and writes 0; the bad byte leaves storage only on a drag the user actually made.
 *
 * THE THREE FLAGS (option 3): a reload used to forget an assistant opened at 1280 (back CLOSED), a sidebar
 * toggled off (back OPEN) and a phone chip cycled to AI (back on tree). Three `notenode.*` keys -- the
 * namespace `../stores/legacyStorageMigration.ts` rules for every new write -- carry that state, read at
 * setup under the widths' validated-read discipline: a boolean is `'true'` or `'false'` and nothing else, a
 * mode is one of the three `MobileMode` words and nothing else, anything else answers the shipped default.
 *
 * The `notenode.layoutVersion` MARKER WAS DROPPED: 0 reader would consult it -- new keys, self-describing,
 * every garbage shape already answers a safe default. The act that changes a layout key's FORM writes it.
 * ------------------------------------------------------------------ */

/** The widest a stored panel width may be and still be trusted at read time. Why 4000 is written above. */
export const PANEL_WIDTH_CEILING = 4000;

/** Whether the sidebar drawer is open, as the last toggle left it. */
export const SIDEBAR_OPEN_STORAGE_KEY = 'notenode.sidebarOpen';
/** Whether the assistant panel is open, as the last toggle left it. */
export const ASSISTANT_OPEN_STORAGE_KEY = 'notenode.assistantOpen';
/** Which half the mobile layout shows, as the last chip press left it. */
export const MOBILE_MODE_STORAGE_KEY = 'notenode.mobileMode';

/* How little a drag may MOVE, while a shelter stands, and still be a scratch rather than a choice.
 *
 *  RE-TAKEN 2026-12-20 (review row 3): it was a band measured UP FROM each panel's floor -- shelter by WHERE a
 *  drag sat, which refused choices users meant. It is now a movement tolerance on the drag itself. The
 *  measurements bounding 4: the scratch that destroyed a stored 500 moved 1 px, the smallest deliberate drags
 *  moved 10 and 38 px. 4 sits above pointer jitter, under every real drag. */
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
 * The decision logic, as pure functions: what P4.2 made testable without a browser or a DOM (the Vitest
 * harness runs in a `node` environment, see vitest.config.ts); `useLayoutPanels` below is the wiring.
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

/* The mode chip's text: `Desktop` on a wide screen, otherwise the active panel's label. All four words are
 * rows of `src/i18n/messages.ts` (R8.3 GROUP B), asked when the chip is drawn; the mode NAMED is unchanged,
 * only where the word comes from. */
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

/** `onResize`: the dragged width, floored at `SIDEBAR_MIN_WIDTH`. 2026-12-18 (Option A) added an optional max
 *  -- the one this clamp computes for the row as it stands. Left off it stays floor-only, so every earlier
 *  pinned call still answers the number it answered. */
export function clampSidebarWidth(startWidth: number, delta: number, maxWidth?: number): number {
  return clampDraggedWidth(startWidth, delta, SIDEBAR_MIN_WIDTH, maxWidth);
}

/** `onResizeAssistant`: the same clamp at the assistant's own floor (2026-12-18, Option A). */
export function clampAssistantWidth(startWidth: number, delta: number, maxWidth?: number): number {
  return clampDraggedWidth(startWidth, delta, ASSISTANT_MIN_WIDTH, maxWidth);
}

/** One dragged panel width, floored and capped. THE ORDER OF THE TWO CLAMPS IS THE RULING: floor first, cap
 *  second, EXCEPT where the cap sits under the floor -- there the floor wins, because a panel narrower than
 *  its own floor is useless to read while a row over-subscribed by a few px is what wraps the layout.
 *  Measured, that case is unreachable in the band this row is drawn in.
 *
 *  2026-12-20 (review row 1, the ULTRA-WIDE CEILING CONTRADICTION): a 4600 px window answered a 4324 max, the
 *  over-drag WROTE 4324, and the next boot refused its own stored number (read ceiling 4000) -- a broken band
 *  from about a 4,280 px window up. THE FIX'S SHAPE: the ceiling joins THIS shared clamp instead of becoming a
 *  second guard at a write site, so the width displayed, the width written at the drag end and the width the
 *  reader trusts are one number. 0 new constant. */
export function clampDraggedWidth(startWidth: number, delta: number, minWidth: number, maxWidth?: number): number {
  const floored = Math.max(minWidth, startWidth + delta);
  if (maxWidth === undefined) {
    return Math.min(floored, PANEL_WIDTH_CEILING);
  }

  /* The narrower of the two caps wins, and the floor still outranks both. */
  return Math.min(floored, Math.max(minWidth, Math.min(maxWidth, PANEL_WIDTH_CEILING)));
}

/** The widest the SIDEBAR may be: the row, minus what the editor must keep, minus both handles, minus the width
 *  the assistant is holding right now (0 while that panel is closed) -- read as it stands, not as its floor: a
 *  row is full of what its panels ARE, not of what they are allowed to be. */
export function maxSidebarWidth(containerWidth: number, assistantWidth: number, assistantOpen: boolean): number {
  return containerWidth - MIN_EDITOR_WIDTH - RESIZE_HANDLE_TOTAL - (assistantOpen ? assistantWidth : 0);
}

/** The widest the ASSISTANT may be, the mirror of the one above. */
export function maxAssistantWidth(containerWidth: number, sidebarWidth: number, sidebarOpen: boolean): number {
  return containerWidth - MIN_EDITOR_WIDTH - RESIZE_HANDLE_TOTAL - (sidebarOpen ? sidebarWidth : 0);
}

/* SYNTHETIC WINDOW RESIZE ON EVERY DRAG STEP -- 2026-12-18 (review row 4 rework), replacing the `!important`
 * CSS band-aid deleted in `src/style.css` the same act. Vditor recomputes its editor padding only at render
 * and on a window 'resize', and a panel drag fires 0 such event -- which left its inline padding reading the
 * number of the WIDER panel. WHY TWO FIRES: the first runs while the drag handler is still on the stack, so
 * Vue has only QUEUED the new width and Vditor measures the frame-old box; the frame callback runs after that
 * flush and sees the box this step just wrote. */
export function dispatchPanelResize(): void {
  if (typeof window === 'undefined') return;
  const fire = () => window.dispatchEvent(new Event('resize'));
  fire();
  window.requestAnimationFrame(fire);
}

/* THE TWO WIDTHS, STORED -- 2026-12-18 (Option A), the ruling shape `src/i18n/locale.ts` carries for the
 * locale: the handle is a PARAMETER, never a `localStorage` call in place -- `vitest.config.ts` runs
 * `environment: 'node'`, where no storage object exists, so a test hands a fake, the app hands the browser's
 * own, and a missing storage answers "stored nothing" instead of throwing. The two `try` halves are the
 * browser that owns storage and still refuses it (private mode): losing a width must not break a run that is
 * already open. */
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

/** A stored width, or null for anything this cannot trust: nothing at all, an empty string, a word, a number
 *  that is not finite, a 0 or a negative. `Number('')` and `Number(null)` are 0, which is why the empties are
 *  answered BEFORE the coercion and not by it. A width is rounded: a stored `420.5` is a browser divided by a
 *  zoom, and half a px is not a state worth keeping.
 *
 *  2026-12-20 (option 2a): a number over `PANEL_WIDTH_CEILING` answers null too -- the ceiling is the third
 *  door, asked LAST, after the rounding (a stored `4000.6` rounds to 4001 and is refused). Refused, never
 *  repaired: see the ruling at the keys. */
export function parseStoredPanelWidth(raw: unknown): number | null {
  if (raw === null || raw === '') return null;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return null;

  const rounded = Math.round(value);
  if (rounded > PANEL_WIDTH_CEILING) return null;

  return rounded;
}

/** The width this run starts from: a stored width when there is one to trust, the named default otherwise. No
 *  clamp here on purpose -- the width is clamped against the LIVE row once, by `reclampPanelWidths` below, the
 *  same call a window resize makes. */
export function readStoredPanelWidth(storage: PanelWidthStorage, key: string, fallback: number): number {
  const stored = parseStoredPanelWidth(storage.read(key));
  return stored ?? fallback;
}

/* THE THREE FLAGS, STORED -- 2026-12-20 (option 3). A SEPARATE handle from `browserPanelWidthStorage`,
 * deliberately: that one's `write` promises a NUMBER, a flag is a string, and this project keeps a promise
 * rather than widening one. Its two `try` halves are the width handle's two guards (no storage object at all;
 * a browser that owns one and still refuses it): losing a remembered toggle must not break a run already
 * open. */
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

/** A stored open/closed flag. THE ONLY TWO YES-SHAPES AND NO-SHAPES THIS TAKES are the two strings this file's
 *  own writer produces -- `String(true)` / `String(false)`; everything else answers the shipped default. `'1'`
 *  is answered as garbage on purpose: a flag key is a new namespace, so 0 legacy spelling of it exists to
 *  honour, and a reader that guesses at `'1'` / `'yes'` / `'on'` later guesses at whatever a third party writes. */
export function parseStoredFlag(raw: unknown, fallback: boolean): boolean {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

/** A stored mobile half, or null for anything that is not one of the three modes this layout can render -- the
 *  set `nextMobileMode` cycles over and `MobileLayout.vue`'s three `v-show` wrappers draw, so a value outside
 *  it answers the default `tree` and is never rendered. */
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
 * answers 0 and the max falls back to `window.innerWidth`, where 146 sits UNDER the floor -- then that tab is
 * widened to 1280, where the ref still answers 150 (a clamped width never grows back), and ONE 1 px drag
 * writes 151. A phone detour erased a desktop choice through one pixel; the same boot with 0 drag keeps 500,
 * so the drag alone is what destroyed it.
 *
 *  THE RULE, in two halves:
 *  1. A re-clamp that LOWERS a width remembers, in memory only, the width it lowered (0 storage write -- a
 *     width the row took away is not the user's choice).
 *  2. At a drag END, a drag that barely MOVED while such a shelter stands (`|dragged - startWidth| <=
 *     DRAG_SCRATCH_TOLERANCE`) writes 0: a scratch off a clamp-parked panel, not a choice, and the remembered
 *     width stays his. A drag that moved writes and clears the shelter.
 *  WHY BOTH ENDS: a desktop user parked at 500 who drags down to 160 starts outside the band, so his choice
 *  lands; a phone detour starts at the floor the clamp put it on, so its scratch does not. THE HONEST COST: a
 *  real drag starting at a clamp-parked floor AND landing within the tolerance reads as a scratch and writes
 *  0 -- the narrow band where a hand cannot tell the two apart.
 *
 *  REFINED 2026-12-20 (review row 3): half 2 first measured WHERE a drag sat and review measured a real user
 *  paying for it -- a deliberate 10 px and a real 20 px near the floor were refused, costing two drags for one
 *  number. Half 1 stands; half 2 now tests the drag's MOVEMENT. Re-taken live: the 1 px scratch still writes 0
 *  and the stored 500 survives, 0 shelter means 0 protection, a real drag out of the near-floor zone saves on
 *  the FIRST drag and clears its shelter, and a 20 px choice made on the floor writes 20 px. */
export function shelteredWidth(beforeClamp: number, afterClamp: number, current: number | null): number | null {
  if (afterClamp < beforeClamp) return beforeClamp;
  return current;
}

/** May this drag END write its width? See the block above. `sheltered` is the width an earlier re-clamp took
 *  away, or null when nothing was ever taken from this run.
 *
 *  2026-12-20 (review row 3): this function's FOURTH argument, the panel's own floor, left with the band it
 *  defined -- a movement asks nothing of where the drag sits. The clamp above still gets each drag end's
 *  floor. */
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
 * The night mode ALREADY EXISTS and already turns Quasar's dark mode on (`nightMode` below moves the store's
 * `isDark`, `Dark.set`, the `my-app-dark` document class and the Vditor `'dark'` theme; `dayMode` is its
 * mirror; the View menu reaches both). What no run had ever done was PRESS it: this act builds no night panel
 * and no toggle -- the mode the app can already be put into happens ONCE, AT BOOT, when the OS asks.
 *
 * WHY A PURE FUNCTION AND NOT AN INLINE BROWSER QUERY: the harness has no DOM (`environment: 'node'`), the same
 * reason `nextMobileMode`, `clampSidebarWidth`, `increaseFontSize` and `decreaseFontSize` above are pure -- a
 * test answers YES, NO, NOTHING and BROKEN without a browser.
 *
 * WHY NOT QUASAR'S OWN `set("auto")`, which the pinned Quasar offers: the auto branch reads the OS query live
 * AND attaches a listener, putting the `body--dark` fact in Quasar's hands while `stores/uiStore.ts`'s `isDark`
 * -- what the dialogs read and the editor builds from -- stayed where it was. Two owners of one fact is the
 * exact shape `uiStore.ts` was written to end. THE RULING: follow the OS at BOOT ONLY, through the app's OWN
 * `nightMode`, so the store, Quasar, the document class and the live editor all move together. THE HONEST
 * HALF: an OS flipping light to dark MID-SESSION is NOT followed -- a reload or the View menu moves it. A
 * limit of this shape, not an oversight to discover later.
 *
 * WHY THE NIGHT SIDE ONLY: the shipped default IS the day face (`uiStore.ts` initialises `isDark: false`), and
 * answering NO would call `dayMode`, which also re-themes a live editor -- a behaviour change for a user whose
 * OS says light. Dark-OS boots change; light-OS users do not.
 * ------------------------------------------------------------------ */

/** The query Quasar's own Dark plugin asks. Copied as a VALUE, not reached through a framework call:
 *  `node_modules/quasar/src/plugins/dark/Dark.js:24` spells `'(prefers-color-scheme: dark)'`. */
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

/** A reader for that query, handed in so a test can answer YES, NO, NOTHING or BROKEN; in the browser the
 *  composable below hands it the one `window` call this query has. */
export type PreferredDarkReader = () => { matches: boolean };

/** TRUE only when a reader exists, answers, and its `matches` is exactly `true`. Everything else -- no reader
 *  (this harness, a node run, an SSR pass), a reader that throws, an answer with no `matches` -- answers
 *  FALSE, the face the app ships in today: a boot act touching the editor theme and the document classes
 *  fails SAFE to the state every earlier run already showed. */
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

/** ONE BOOT ACT PER PAGE LOAD, not one per mount: `useLayoutPanels()` has exactly ONE call site
 *  (`../browse/useBrowseComposition.ts`, built when `BrowseView.vue` mounts), so a route change away from
 *  `/browse` and back would re-apply the OS's face over a mode the owner already chose from the View menu.
 *  A page reload is where a new OS preference lands. Module-level on purpose: the page's state, not a
 *  component's. */
let bootColourSchemeTaken = false;

/* ------------------------------------------------------------------ *
 * The composable: state + DOM side effects. Must be called from `setup()` (it uses `useQuasar` and
 * `onUnmounted`).
 * ------------------------------------------------------------------ */

export interface LayoutPanelsOptions {
  /**
   * Day/night re-themes whichever Vditor instance is live. This file does not own the editor (P4.6 moved it
   * to `features/editor/useMarkdownEditor.ts` + `vditorConfig.ts`), so the view injects this hook instead.
   * Without it, `dayMode` / `nightMode` still move Quasar and the document classes; no editor to re-theme.
   */
  setEditorTheme?: (theme: 'dark' | 'classic') => void;
}

export function useLayoutPanels(options: LayoutPanelsOptions = {}) {
  const $q = useQuasar();
  const ui = useUiStore();

  const mobileMenuOpen = ref(false);

  /* THE THREE FLAGS, READ AT SETUP (2026-12-20, option 3): at the ref initialisers, therefore BEFORE the two
     width reads and long before the boot re-clamp -- the clamp must see the arrangement the user left. The
     measured bug this ordering closes (RESULTS 6 P): the flags were never stored, the boot clamp ran against a
     CLOSED panel, and a stored max sidebar answered a 30 px editor. One read per key per page load, 0
     render-loop read. */
  const mobileMode = ref<MobileMode>(readStoredMobileMode(browserPanelFlagStorage, MOBILE_MODE_STORAGE_KEY, 'tree'));

  /** BEGIN SIDE BAR STUFF */
  /* `showSidebar` IS THE DESKTOP HALF'S FLAG -- 2026-12-20 (review row 2, DESKTOP FLAG LEAKING TO THE PHONE),
     why it is desktop-only: the phone half has no sidebar to hide (`mobileMode` already decides whether the
     tree is on screen) and 0 phone writer for the flag, so a `false` stored on a desktop made the phone tree
     unreachable with 0 phone control that could bring it back. THE ACTUAL GATE now lives in the layout markup
     -- `MobileLayout.vue` gates its tree drawer on the chip and reads 0 flag. THIS ref, its read, its one
     writer and its one storage key stand unmoved; the desktop toggle behavior is unchanged. */
  const showSidebar = ref(readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY, true));
  const showAssistant = ref(readStoredFlag(browserPanelFlagStorage, ASSISTANT_OPEN_STORAGE_KEY, false));

  /* THE TWO WIDTHS, AS STATE -- 2026-12-18 (Option A). `sidebarWidth` stood in this file unread since P4.2;
     `assistantWidth` is its new mirror. Both start from a stored width when one can be trusted, re-clamped
     against the live row before anything renders. */
  const sidebarWidth = ref(readStoredPanelWidth(browserPanelWidthStorage, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH));
  const assistantWidth = ref(
    readStoredPanelWidth(browserPanelWidthStorage, ASSISTANT_STORAGE_KEY, ASSISTANT_DEFAULT_WIDTH),
  );

  /* WHAT THE ROW HAS TAKEN AWAY FROM THIS RUN (2026-12-20, option 2c): the width each panel held before a
     re-clamp lowered it. IN MEMORY ONLY -- 0 storage key, 0 write, 0 of them survives a reload: the value they
     protect is already IN storage, and they exist only to stop a one-pixel scratch off a clamp-parked panel
     from overwriting it. See THE WIDTH THE ROW TOOK AWAY above and `shelteredWidth`. */
  const sidebarShelter = ref<number | null>(null);
  const assistantShelter = ref<number | null>(null);

  const toggleSidebar = () => {
    const isMobile = $q.screen.lt.md;
    if (!isMobile) {
      showSidebar.value = !showSidebar.value;
      /* THE FLAG, WRITTEN ONCE PER TOGGLE (2026-12-20, option 3): one write per press, 0 per render -- the same
         discipline the drag write carries (one per drag END, not one per pointermove). */
      browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY, String(showSidebar.value));
      /* THE TOGGLE RE-CLAMP (2026-12-20, option 2b): the re-clamp ran at boot, on a window resize and at every
         drag step, but NOT on either toggle path -- so a stored max sidebar plus an assistant opened with 0 drags
         left the row over-subscribed and the editor under its 250 floor (RESULTS 6 P) until a later resize tick.
         Opening or closing a panel changes what the row can promise the OTHER panel, so it owes a re-clamp. 0
         storage write here: the re-clamp never writes. */
      reclampPanelWidths();
      return;
    }

    // MOBILE MODE SWITCH
    mobileMode.value = nextMobileMode(mobileMode.value);
    /* THE HALF THE PHONE SHOWS, WRITTEN ONCE PER CYCLE (2026-12-20, option 3): one write per press. The
       reverse-wake landing below writes this key too (review row 4: a landing the user can SEE is a state
       change) -- two writes of this key in this file, this cycle and that landing. */
    browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);

    /* THE TRANSFER WAKE (2026-12-19, the owner's ordered fix) AND ITS ONE-RENDER DEFERRAL (same row, measured
       the same day). THE BREAK: below 1024 px the assistant's Composer footer mounts under `MobileLayout.vue`'s
       `v-show` and answers 0 client rects while the chip reads tree or editor; a transfer pressed there is
       DECLINED by that footer's own visibility gate (`components/Composer.vue`) and waits in the slot, and a
       watcher of the slot alone wakes only on a SLOT change -- a chip flip changes 0 value in the slot, so the
       now-visible footer never re-reads it. THE FIX: landing on assistant bumps the store's wake tick, and the
       Composer's (slot, tick) watcher re-runs its decline-or-consume -- with 0 knowledge of the mode or the
       wrapper on the composer side. THE DEFERRAL: the synchronous wake runs while the `v-show` wrapper is still
       collapsed (0 footer rects, 0 consume asked); at the post-flush microtask the footer stands and the app's
       own composer CONSUMES -- hence `nextTick`. 0 timer, 0 polling, 0 observer, 0 watcher added to this file;
       the desktop branch returned above and stays write-free -- a visible desktop footer consumes on the write
       itself. */
    if (mobileMode.value === 'assistant') {
      const wakeTheTransfer = () => {
        useTransferStore().wake();
      };
      nextTick(wakeTheTransfer);
    }
  };

  /* THE REVERSE WAKE, CONSUMED HERE (2026-12-19 THIRD ACT, the REMAINS fix on the mobile "Copy to Editor"
     button). THE BREAK: on a phone-width window the editor half stands under `MobileLayout.vue`'s `v-show`, so
     the press stands over a LIVE editor whose container answers 0 client rects, and
     `../assistant/composables/useSendToEditor.ts` answered it "The editor is not on screen" -- 0 text landing.
     THE FIX mirrors the forward wake rather than inventing a second mechanism: the press bumps the store's
     `editorWakeTick` as the REQUEST; this file is the ONLY owner of `mobileMode`, so it is the only hand that
     can answer it, and the answer is to land on the editor half -- which is what makes the press VISIBLY land.
     THE DEFERRAL IS THAT LESSON, KEPT: the second bump -- the one the editor's own decline-or-consume needs --
     runs inside `nextTick`, after the render flush this write queued has lifted the `display: none`; a wake
     spent while the half is still collapsed is spent on nothing. 0 LOOP: the deferred bump wakes this watcher a
     second time and the echo guard below answers first -- two bumps per queued press and a landing, not a
     cycle. The desktop branch stays write-free, like the forward wake: `lt.md` returns first and a desktop
     editor answers client rects at the press. 0 timer, 0 polling, 0 observer, 0 new store field.

     2026-12-20 (review row 4, STORED HALF VS VISIBLE HALF AFTER A TRANSFER): this watcher now WRITES the half
     it lands -- measured, a press moved the phone to the editor half, wrote 0 flag, and the next reload put the
     phone back on the AI half. A landing IS a state change: same key as the cycle, same act, 0 extra render,
     0 extra wake. Stands unmoved (each half pinned in `./useLayoutPanels.test.ts`): the RESTORE path writes 0
     and wakes 0; the FORWARD direction is untouched; the desktop branch returns before any of it. */
  watch(
    () => useTransferStore().editorWakeTick,
    () => {
      if (!$q.screen.lt.md) return; // 0 desktop write: the mode chip is the mobile drawer's business, as above
      if (mobileMode.value === 'editor') return; // the echo of this handler's own deferred bump lands here
      mobileMode.value = 'editor';
      /* THE LANDING WRITES ITS OWN HALF (2026-12-20, review row 4, dated above): one write per landing, the same
         key and value spelling the chip cycle uses -- a reload comes back on the half this press left. */
      browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);
      const wakeTheEditorHalf = () => {
        useTransferStore().wakeEditor();
      };
      nextTick(wakeTheEditorHalf);
    },
  );

  /* THE CONTAINER: THE ROW, WITH THE WINDOW AS FALLBACK. The row these widths go to is the desktop layout's
     own root, spanning the page; the only drawer this app mounts is `BrowseChrome.vue`'s `q-drawer`
     (`behavior="mobile"`, hidden from 1024 up) and an overlay drawer takes 0 row width. Measured: the draggable
     row answers 10 px narrower than `window.innerWidth` at EVERY window width (scrollbar plus this chrome's own
     frame -- the same 10 px at 1536, no scrollbar in the way), so every max was GENEROUS and a forced over-drag
     landed the editor at 240 px, under the 250 this file names. 2026-12-20 (the iPad clamp fix, option 3)
     retired the approximation: THE MAX IS COMPUTED FROM THE BOX THE PANELS LIVE IN -- the row's own
     `clientWidth` answers whatever page is on screen, so a clamp that promises 250 gets 250. THE HANDLES PICK
     WHICH ROW: two elements on this tree carry the `row` and `gt-sm` pair; the row asked for is the one
     carrying a `.resize-handle`. THE FALLBACK CHAIN IS THE OLD BEHAVIOUR, KEPT: while that row answers 0 (this
     `node` harness, an SSR pass, or the mobile half, where the desktop row is hidden outright) the container is
     the window as it was, and with no window either it answers 0 and every max answers no cap. */
  const panelContainerWidth = () => {
    /* 2026-12-20 (option 3, the clamp fix): the live width of the row that carries the handles first, the window
       only as the fallback the comment above names. One read per call, 0 cached number: a drag step, a re-clamp
       and a window resize all ask at the moment they need the answer. */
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

  /* THE RE-CLAMP, ONE CALL FOR BOTH PANELS, RUN ONCE AT SETUP AND ON EVERY WINDOW RESIZE. A stored width
     belongs to the window it was written in; the same page in a narrower window is a different row, and
     clamping both here is what keeps a 1280 px arrangement from landing in a 1024 px window as a wrap. THE ONE
     THING IT DOES NOT DO: it writes nothing to storage -- a width the row took away for a small window is not
     the user's choice, so widening the window and reloading returns the width he dragged to. */
  const reclampPanelWidths = () => {
    /* 2026-12-20 (option 2c): each clamp keeps its lowered value in the shelters above, in memory, 0 write --
       see THE WIDTH THE ROW TOOK AWAY. The widths are still set through the clamp and nothing else. */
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

  /* THE DRAG MACHINE RUNS ON POINTER EVENTS -- 2026-12-20 (the iPad fix, option 1), measured: a six-step touch
     drag on the sidebar handle moved the column 0 px at 1024, 1180 and 1280 while the same page's mouse drag
     moved it 38 / 180 / 180 -- the handle bound `mousedown`, which a finger never fires, and the machine then
     hung its move/up listeners off a start that never happened. WHY POINTER AND NOT A TOUCH BRANCH BESIDE THIS
     ONE: pointer down/move/up are the one set of events a mouse, a finger and a pen all fire, and every read
     of the payload here is `event.clientX`, a name `PointerEvent` carries exactly as `MouseEvent` did. THE
     LEAK DISCIPLINE IS UNMOVED: each half's two `document` listeners still leave at the drag end AND through
     the unmount below, same add/remove sites per name. `setPointerCapture` was TRIED and NOT KEPT: with
     `touch-action: none` spelled on the handle (`DesktopLayout.vue`'s own style block) the live run answers a
     full pointer sequence at `document` level and 0 `pointercancel` -- capture bought 0 px here. */
  const startResize = (event: PointerEvent) => {
    startX = event.clientX;
    startWidth = sidebarWidth.value;
    document.addEventListener('pointermove', onResize);
    document.addEventListener('pointerup', stopResize);
  };

  const onResize = (event: PointerEvent) => {
    const delta = event.clientX - startX;
    sidebarWidth.value = clampSidebarWidth(startWidth, delta, sidebarMaxWidth()); // min 150px, capped at the row
    dispatchPanelResize(); // 2026-12-18 (row 4 rework): let Vditor re-run its padding -- see the helper above
  };

  const stopResize = () => {
    removeDragListeners();
    // Stored at the END of a drag and not per mousemove: one drag is one choice, and a write per mousemove is a
    // write per pixel the pointer travels.
    /* THE CLAMPED-FLOOR GUARD (2026-12-20, option 2c; refined the same day by review row 3, dated at
       `shouldStoreDraggedWidth`): a drag that barely moved while a shelter stood writes 0, so a phone detour
       cannot overwrite the width this run remembers. A drag that moved writes and drops the shelter it was
       standing on -- on the FIRST drag, at 4 px. */
    if (shouldStoreDraggedWidth(sidebarWidth.value, startWidth, sidebarShelter.value)) {
      browserPanelWidthStorage.write(SIDEBAR_STORAGE_KEY, sidebarWidth.value);
      sidebarShelter.value = null;
    }
  };

  /* THE ASSISTANT MIRROR -- 2026-12-18 (Option A). THE ONE THAT RUNS THE OTHER WAY, and that is geometry not
     taste: the sidebar handle is the sidebar's RIGHT edge, so a rightward pointer move WIDENS that panel; the
     assistant handle is the assistant's LEFT edge, so the same move NARROWS it -- hence `startX -
     event.clientX` against the sidebar's `event.clientX - startX`. */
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
    // THE SAME GUARD on the mirror side (2026-12-20, option 2c; review row 3, dated above). The floor this panel
    // owns is still asked by the CLAMP above and 0 more.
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

  /* THE WINDOW'S OWN LISTENER, next to the drag listeners it shares a removal with: one removal path for every
     listener this file attaches, so the unmount below cannot leave one of them behind. */
  const removeResizeListeners = () => {
    removeDragListeners();
    window.removeEventListener('resize', reclampPanelWidths);
  };

  /* P4.2's leak fix (the plan asks for it by name): unmounting mid-drag used to leave the two `document` drag
     listeners attached, writing a `sidebarWidth` ref belonging to a dead setup. */
  onUnmounted(removeResizeListeners);

  const toggleAssistant = () => {
    showAssistant.value = !showAssistant.value;
    /* THE FLAG, ONE WRITE PER TOGGLE, AND THE TOGGLE RE-CLAMP -- 2026-12-20 (options 3 and 2b). THE FLAG closes
       the reload gap: an assistant opened at 1280 used to come back CLOSED. THE RE-CLAMP closes the under-floor
       editor at this toggle path specifically: the sidebar max charges this panel's width the moment the flag
       flips, so the row re-arranges in the act that opened it. 0 storage write in the re-clamp itself. */
    browserPanelFlagStorage.write(ASSISTANT_OPEN_STORAGE_KEY, String(showAssistant.value));
    reclampPanelWidths();
  };
  /** END SIDE BAR STUFF */

  /**
   * "Which layout is active" -- the decision the D-3 fix (P4.fix-2) needs and §K/D18 assigns to P4.2. The
   * watcher that rebuilds Vditor when it flips lives with the editor (P4.6 formalised it through
   * `useMarkdownEditor.ts` / `vditorConfig.ts`); it does not re-declare this.
   */
  const isMobileLayout = computed(() => $q.screen.lt.md);

  const modeLabel = computed(() => modeLabelFor($q.screen.lt.md, mobileMode.value));

  /* isDark: single source `stores/uiStore.ts`; this file is its only writer, and this computed is a read-only
     view of it (bound straight to HistoryDialog's `isDark` prop). */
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
    // REMAINS row 3 item 3 (owner-ordered console strip): 2 debug console.log lines removed; 0 behavior moved.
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

  /* NIGHT AT BOOT, THE WIRING -- the ruling is above, at `prefersDarkAtBoot`. It asks the browser the one
     question and on YES runs `nightMode` -- THE SAME FUNCTION the View menu's "Night Mode" entry runs: one
     owner, one route, so the store, Quasar's `Dark`, the `my-app-dark` class and the editor all move as they
     move for a press. A boot therefore runs exactly what a press runs -- 0 log (the console strip above took
     the handler's debug line out) and the same four side effects.

     WHY IT IS DEFERRED TO `onMounted` AND NOT RUN INLINE -- a fault this hand put in, caught at the owner's
     screen (`ReferenceError: can't access lexical declaration 'setEditorTheme' before initialization`): the
     composition hands this composable a thunk whose body reads the editor name destructured from the markdown
     editor hook THREE LINES AFTER the call that hands the thunk over; a thunk is only a promise to look, and
     an inline call looked while its target was still in its temporal dead zone -- the whole `/browse` setup
     threw before it returned, and ON A DARK-REPORTING MACHINE THE APP DID NOT MOUNT AT ALL. A mounted hook
     runs after the setup body has finished, so the name is initialised by the time the thunk is called; the
     editor hook's own mounted hook -- the one that builds the instance -- registers LATER than this file's,
     so the instance is null at this moment, the optional chain is a NO-OP, and no call lands on a half-built
     editor. THE THEME STILL LANDS: `isDark` is already true when that later hook builds Vditor, so the editor
     is built dark at mount. THE PINS BELOW ARE A NEGATIVE AND AN ORDER: the composable registers exactly ONE
     mounted hook, and the boot act's own line must sit AFTER it in the source text -- a later hand cannot
     move this call back inline and re-open the trap. */
  onMounted(() => {
    /* THE BOOT RE-CLAMP AND THE WINDOW WATCHER -- 2026-12-18 (Option A). Both ride INSIDE the one mounted hook
       this file already registers, on purpose: this file's test pins that hook as exactly ONE, and a second
       registration would be a second shot at the boot colour act below it. A window listener rather than a Vue
       watcher: 0 new Vue primitive. The re-clamp runs BEFORE anything can be seen at a stale width, and the
       listener is what keeps a shrunk window from ever wrapping the row. */
    reclampPanelWidths();
    window.addEventListener('resize', reclampPanelWidths);
    /* 2026-12-20 (option 3, the RESTORE ORDER): the three flags are already in the refs when this hook runs --
       read at their own ref initialisers, above both width reads -- so this clamp sees the arrangement the user
       LEFT (an open assistant charges its width against the sidebar's max), which is what makes a stored max
       sidebar land sane. A restored flag is CLAMPED, not trusted: 0 new width rule, the row is asked the same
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
