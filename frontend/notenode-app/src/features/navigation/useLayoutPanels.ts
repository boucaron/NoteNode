import { computed, onUnmounted, ref } from 'vue';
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
