import { computed, onMounted, onUnmounted, ref } from 'vue';
import { Dark, useQuasar } from 'quasar';

import { msg } from '../../i18n/messages';
import { useUiStore } from '../../stores/uiStore';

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
 */

/* ------------------------------------------------------------------ *
 * The numbers, named. They were literals inline in Browse.vue.
 * ------------------------------------------------------------------ */

/** `sidebarWidth`'s starting value, in px ("Initial width in px"). */
export const SIDEBAR_DEFAULT_WIDTH = 300;
/** `onResize`'s floor, in px ("min 150px"). */
export const SIDEBAR_MIN_WIDTH = 150;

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

/** `onResize`: the dragged width, floored at `SIDEBAR_MIN_WIDTH`. */
export function clampSidebarWidth(startWidth: number, delta: number): number {
  return Math.max(SIDEBAR_MIN_WIDTH, startWidth + delta);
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
  const mobileMode = ref<MobileMode>('tree');

  /** BEGIN SIDE BAR STUFF */
  const showSidebar = ref(true);
  const showAssistant = ref(false);
  const sidebarWidth = ref(SIDEBAR_DEFAULT_WIDTH); // Initial width in px

  const toggleSidebar = () => {
    const isMobile = $q.screen.lt.md;
    if (!isMobile) {
      showSidebar.value = !showSidebar.value;
      return;
    }

    // MOBILE MODE SWITCH
    mobileMode.value = nextMobileMode(mobileMode.value);
  };

  // Resizing logic
  let startX = 0;
  let startWidth = 0;

  const startResize = (event: MouseEvent) => {
    startX = event.clientX;
    startWidth = sidebarWidth.value;
    document.addEventListener('mousemove', onResize);
    document.addEventListener('mouseup', stopResize);
  };

  const onResize = (event: MouseEvent) => {
    const delta = event.clientX - startX;
    sidebarWidth.value = clampSidebarWidth(startWidth, delta); // min 150px
  };

  const removeResizeListeners = () => {
    document.removeEventListener('mousemove', onResize);
    document.removeEventListener('mouseup', stopResize);
  };

  const stopResize = () => {
    removeResizeListeners();
  };

  /* P4.2's addition (the plan asks for it by name): if the view unmounts mid-drag - a route change, a
     hot reload - only stopResize ever removed the two document listeners, so they stayed attached to
     the document and went on writing a `sidebarWidth` ref belonging to a dead setup. */
  onUnmounted(removeResizeListeners);

  const toggleAssistant = () => {
    showAssistant.value = !showAssistant.value;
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
    console.log('dayMode');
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
    console.log('nightMode');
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
    startResize,
    onResize,
    stopResize,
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
