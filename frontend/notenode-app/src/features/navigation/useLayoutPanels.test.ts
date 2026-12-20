import { describe, it, expect } from 'vitest';

import {
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MIN_WIDTH,
  ASSISTANT_DEFAULT_WIDTH,
  ASSISTANT_MIN_WIDTH,
  MIN_EDITOR_WIDTH,
  RESIZE_HANDLE_WIDTH,
  RESIZE_HANDLE_TOTAL,
  SIDEBAR_STORAGE_KEY,
  ASSISTANT_STORAGE_KEY,
  PANEL_WIDTH_CEILING,
  DRAG_SCRATCH_TOLERANCE,
  SIDEBAR_OPEN_STORAGE_KEY,
  ASSISTANT_OPEN_STORAGE_KEY,
  MOBILE_MODE_STORAGE_KEY,
  FONT_DEFAULT_SIZE,
  FONT_MIN_SIZE,
  FONT_STEP,
  nextMobileMode,
  modeLabelFor,
  clampSidebarWidth,
  clampAssistantWidth,
  clampDraggedWidth,
  maxSidebarWidth,
  maxAssistantWidth,
  parseStoredPanelWidth,
  readStoredPanelWidth,
  browserPanelWidthStorage,
  browserPanelFlagStorage,
  parseStoredFlag,
  parseStoredMobileMode,
  readStoredFlag,
  readStoredMobileMode,
  shelteredWidth,
  shouldStoreDraggedWidth,
  increaseFontSize,
  decreaseFontSize,
  PREFERS_DARK_QUERY,
  prefersDarkAtBoot,
  dispatchPanelResize,
  type MobileMode,
  type PanelWidthStorage,
  type PanelFlagStorage,
  type PreferredDarkReader,
} from './useLayoutPanels';
// Vite `?raw` imports (same pattern src/api/client.test.ts established in P4.0e): the source text of
// the file P4.2 emptied and the file that now owns the flag IS the evidence. No `node:fs` - this
// project has no @types/node.
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the `useLayoutPanels` call, its fourteen-name destructuring and the
   `setEditorTheme` thunk it is handed left the view with the rest of the setup body - the composition owns them now,
   and `useQuasar` travelled with them. RE-POINTED, never dropped, never softened; the view-side 0-pins stay, and the
   declaration negatives are extended to BOTH new files so "the view declares none of it" cannot survive by moving
   the declaration one file down. */
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
import uiStoreSource from '../../stores/uiStore?raw';
import historyDialogSource from '../../features/history/HistoryDialog.vue?raw';
import layoutPanelsSource from './useLayoutPanels?raw';
// NEW 2026-11-10 (`P8` working session 45, NIGHT AT BOOT): the startup file is read here because the act had to be
// pinned as NOT being there -- `main.ts` keeps no `matchMedia`, no boot call and one Quasar import line, and the
// stale sentence its own comment carries is corrected in NEW text beside it rather than edited.
import mainSource from '../../main?raw';
// Re-pointed by P4.6: the file that now owns the `watch(isMobileLayout, …)` pinned below.
import markdownEditorSource from '../editor/useMarkdownEditor?raw';
// Re-pointed by P4.collapse-2c (decision D25 shape B): the chrome markup - the mode chip, the two toggle buttons,
// the mobile drawer toggle and the drawer itself - left BrowseView.vue for this component. The five template
// bindings pinned below are read from it now, in the `model.x` spelling decision D26 option 1 gave them.
import chromeSource from '../../components/BrowseChrome.vue?raw';
// Re-pointed by P4.collapse-2f (docs/P4-PLAN.md sec E.1, decision D-17): `isDark`'s template binding left
// BrowseView.vue for the History dialog's renderer, which is fed ONE prop, so the spelling became `model.isDark`.
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';
/* ADDED 2026-12-20 (review row 2, THE DESKTOP FLAG LEAKING TO THE PHONE): the flag's other half -- the mobile layout --
   is read here because that is where the leak was, and a markup claim about which gate the tree drawer rides is a
   SOURCE-SHAPE claim (G50), the same shape `MobileLayout.test.ts` and `DesktopLayout.test.ts` make about this file. */
import mobileLayoutSource from '../../components/MobileLayout.vue?raw';
/* ADDED with the row above (review row 2): the DESKTOP half is read too, because the ruling of that row is a pair --
   the phone drawer stops reading the flag, and the desktop sidebar keeps reading it. `DesktopLayout.test.ts:204` counts
   the same pair from that file; the count below is the same measurement from this one, so a later hand cannot move the
   leak to the half that has no sidebar to hide. */
import desktopLayoutSource from '../../components/DesktopLayout.vue?raw';

/*
 * P4.2 - why this test exists.
 *
 * `useLayoutPanels.ts` is an extraction: sidebar/assistant/mobile state, the drag-resize handlers, the
 * font scale, the mode chip label and the day/night handlers moved out of `Browse.vue`. Extracting a
 * layout is the kind of change no gate can see - typecheck, lint, build and the backend capture pair
 * all stay green while the sidebar stops toggling or the mode chip labels the wrong panel. So the
 * decisions the moved code makes are pinned here as data, and the shape of the move is pinned from the
 * source text.
 *
 * The functions below are pure on purpose (the Vitest harness has no DOM - `vitest.config.ts` runs in
 * a `node` environment), which is why the logic is exported separately from the composable that wires
 * it to `ref`s, `document` and Quasar's `$q.screen`.
 */

describe('the mobile mode cycle (Browse.vue toggleSidebar, moved unchanged)', () => {
  it('cycles tree -> editor -> assistant -> tree', () => {
    expect(nextMobileMode('tree')).toBe('editor');
    expect(nextMobileMode('editor')).toBe('assistant');
    expect(nextMobileMode('assistant')).toBe('tree');
  });

  it('is a closed loop: three clicks from any mode land back on that mode', () => {
    const modes: MobileMode[] = ['tree', 'editor', 'assistant'];

    for (const start of modes) {
      let mode = start;
      for (let click = 0; click < 3; click++) {
        mode = nextMobileMode(mode);
      }
      expect(mode).toBe(start);
    }
  });

  it('never produces a mode the mobile layout does not render', () => {
    const rendered = new Set<string>(['tree', 'editor', 'assistant']);
    const modes: MobileMode[] = ['tree', 'editor', 'assistant'];

    for (const start of modes) {
      let mode = start;
      for (let click = 0; click < 12; click++) {
        mode = nextMobileMode(mode);
        expect(rendered.has(mode)).toBe(true);
      }
    }
  });
});

describe('the mode chip (Browse.vue modeLabel, moved unchanged)', () => {
  it('says Desktop on a wide screen whatever the mobile mode is set to', () => {
    const modes: MobileMode[] = ['tree', 'editor', 'assistant'];

    for (const mode of modes) {
      expect(modeLabelFor(false, mode)).toBe('Desktop');
    }
  });

  it('names the active panel on a narrow screen', () => {
    expect(modeLabelFor(true, 'tree')).toBe('Tree');
    expect(modeLabelFor(true, 'editor')).toBe('Editor');
    expect(modeLabelFor(true, 'assistant')).toBe('AI');
  });

  it('labels exactly one mode "AI" - the assistant chip is the honest placeholder one', () => {
    const labels = (['tree', 'editor', 'assistant'] as MobileMode[]).map((mode) => modeLabelFor(true, mode));

    expect(labels).toEqual(['Tree', 'Editor', 'AI']);
    expect(labels.filter((label) => label === 'AI')).toHaveLength(1);
  });
});

describe('the sidebar drag (startResize / onResize / stopResize, moved unchanged)', () => {
  it('starts at 300 px and floors at 150 px', () => {
    expect(SIDEBAR_DEFAULT_WIDTH).toBe(300);
    expect(SIDEBAR_MIN_WIDTH).toBe(150);
  });

  it('applies the drag delta from the width the drag started at', () => {
    expect(clampSidebarWidth(300, 40)).toBe(340);
    expect(clampSidebarWidth(300, -40)).toBe(260);
    // a drag measured from a start point, not compounded per mousemove
    expect(clampSidebarWidth(300, -10)).toBe(290);
    expect(clampSidebarWidth(300, -60)).toBe(240);
  });

  it('clamps at 150 px instead of going negative or flipping the sidebar', () => {
    expect(clampSidebarWidth(300, -150)).toBe(150);
    expect(clampSidebarWidth(300, -151)).toBe(150);
    expect(clampSidebarWidth(300, -2000)).toBe(150);
    expect(clampSidebarWidth(150, -1)).toBe(150);
  });
});

describe('the font scale (handleFontIncrease / Decrease / Defaults, moved unchanged)', () => {
  it('keeps the baseline, the step and the floor the literals were', () => {
    expect(FONT_DEFAULT_SIZE).toBe(1);
    expect(FONT_STEP).toBe(0.1);
    expect(FONT_MIN_SIZE).toBe(0.5);
  });

  it('steps up by 0.1 without binary floating-point drift', () => {
    expect(increaseFontSize(1)).toBe(1.1);
    // 1.1 + 0.1 is 1.2000000000000002 in raw binary arithmetic; the original rounded with toFixed(2)
    expect(increaseFontSize(1.1)).toBe(1.2);
    expect(increaseFontSize(1.2)).toBe(1.3);
  });

  it('steps down by 0.1, rounding the same way', () => {
    expect(decreaseFontSize(1)).toBe(0.9);
    // 1 - 0.1 is 0.9 exactly, but 1.1 - 0.1 is 1.0000000000000002
    expect(decreaseFontSize(1.1)).toBe(1);
  });

  it('refuses to go below the floor: 0.5 is reachable, 0.4 is not', () => {
    let size = FONT_DEFAULT_SIZE;
    for (let click = 0; click < 20; click++) {
      size = decreaseFontSize(size);
    }

    expect(size).toBe(FONT_MIN_SIZE);
    expect(decreaseFontSize(FONT_MIN_SIZE)).toBe(FONT_MIN_SIZE);
  });

  it('resets to the baseline', () => {
    expect(FONT_DEFAULT_SIZE).toBe(1);
    expect(increaseFontSize(FONT_MIN_SIZE)).toBe(0.6);
  });
});

describe('the shape of the move (what a gate cannot see)', () => {
  it('Browse.vue no longer declares any of the moved layout state', () => {
    for (const declaration of [
      'const showSidebar = ref(',
      'const showAssistant = ref(',
      'const sidebarWidth = ref(',
      'const mobileMenuOpen = ref(',
      'const mobileMode = ref(',
      'const isDark = ref(',
      'const fontSize = ref(',
      'const editorIsMobile = computed(',
      'const modeLabel = computed(',
      'const startResize = ',
      'const onResize = ',
      'const stopResize = ',
      'const toggleSidebar = ',
      'const toggleAssistant = ',
      'const handleFontIncrease = ',
      'const handleFontDecrease = ',
      'const handleFontDefaults = ',
      'const dayMode = ',
      'const nightMode = ',
      'const applyFontSize = ',
    ]) {
      expect(browseSource).not.toContain(declaration);
      expect(compositionSource).not.toContain(declaration);
      expect(dialogViewsSource).not.toContain(declaration);
    }
    // G54, named: the composition DESTRUCTURES fourteen of these names (two-space-then-`const {`), which is a
    // different spelling from the `const NAME = ` the loop above counts - so the 0s it answers are a fact, not a
    // shadow of its own destructure.
    expect(count(compositionSource, '} = useLayoutPanels({')).toBe(1);
    expect(count(dialogViewsSource, '} = useLayoutPanels({')).toBe(0);
  });

  it('the composition builds it and the view still hands the same names to its template', () => {
    /* RE-POINTED by `P4.collapse-2h`: the call and its destructure left the view - the view's whole script is one
       composable call now - so both call-shaped needles count 1 in the composition and 0 in the view and in the
       dialog half, which is the point `P4.2` made when it pinned "built through the composable, not declared
       here": the name is still declared in exactly ONE place (`useLayoutPanels.ts`) and destructured in exactly one
       place (the composition). */
    expect(compositionSource).toContain('useLayoutPanels({');
    expect(compositionSource).toContain('} = useLayoutPanels({');
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'useLayoutPanels({'), 'no call here').toBe(0);
    }

    // the template bindings P4.2 was not allowed to change. RE-POINTED by P4.collapse-2c, never dropped and never
    // softened: the chrome left the view for src/components/BrowseChrome.vue, so the five chrome-side bindings are
    // now counted in THAT file with the `model.` spelling the single reactive prop gave them (a binding moved, its
    // name did not), while THREE of the four layout-side bindings below still stay bound in the view - the fourth is
    // re-pointed under them by `P4.collapse-2f`.
    expect(browseSource).toContain(':show-sidebar="showSidebar"');
    expect(browseSource).toContain(':show-assistant="showAssistant"');
    expect(browseSource).toContain(':mobile-mode="mobileMode"');

    /* RE-POINTED by `P4.collapse-2f`, not dropped and not softened. `isDark` is the fourth of these four that is no
       longer bound in the view: the History dialog's markup moved to src/components/BrowseOtherDialogs.vue, and the
       ONE prop that component is fed re-spells it `model.isDark` (D25 shape B + the D-17 ruling). Counted on that
       file's `<template>` slice - its header names the owners it reaches and the openers it must not see (G50).
       The name and its single owner (`src/stores/uiStore.ts`, read through this composable) are unchanged, and the
       declaration pins below still answer the same. Nothing here re-declares or fixes the dead resize half recorded
       above it (D18). */
    const occurrences = (source: string, needle: string) => source.split(needle).length - 1;
    const otherTemplate = otherDialogsSource.slice(
      otherDialogsSource.indexOf('<template>'),
      otherDialogsSource.indexOf('</template>'),
    );

    expect(occurrences(browseSource, ':isDark="isDark"'), ':isDark="isDark"').toBe(0);
    expect(occurrences(otherTemplate, ':isDark="model.isDark"'), ':isDark="model.isDark"').toBe(1);

    // G50, said out loud: the chrome's own script comment QUOTES these bindings, so they are counted in its
    // template block only - markup, not prose about the markup.
    const chromeTemplate = chromeSource.slice(chromeSource.indexOf('<template>'), chromeSource.indexOf('</template>'));

    for (const binding of [
      '{{ model.modeLabel }}',
      '@click="model.toggleSidebar"',
      '@click="model.toggleAssistant"',
      'v-model="model.mobileMenuOpen"',
      '@click="model.mobileMenuOpen = !model.mobileMenuOpen"',
    ]) {
      expect(chromeTemplate, binding).toContain(binding);
    }

    // ...and the view answers 0 for every old spelling: the chrome reads these five through the model, it does not
    // duplicate them, and the view no longer renders them at all.
    for (const binding of [
      '{{ modeLabel }}',
      '@click="toggleSidebar"',
      '@click="toggleAssistant"',
      'v-model="mobileMenuOpen"',
      '@click="mobileMenuOpen = !mobileMenuOpen"',
    ]) {
      expect(browseSource, binding).not.toContain(binding);
    }

    /* and the D-3 layout watcher still keys on the flag useLayoutPanels owns — re-pointed by P4.6, never
       softened: the watcher no longer sits in the view (the composable owns the instance it rebuilds), so the
       same fact is now asserted from both sides: Browse.vue is empty of it, useMarkdownEditor.ts holds it. */
    expect(browseSource).not.toContain('watch(isMobileLayout,');
    expect(markdownEditorSource).toContain('watch(isMobileLayout,');
  });

  /* The script block only, on purpose: Browse.vue's <style scoped> block still carries the two
     day/night class rules and the `.vditor--dark` rule, and moving CSS is not what P4.2 is. Reading
     the whole file would make an assertion about the code match styling text that never moved - the
     reverse of gotcha G36.
     RE-POINTED by P4.collapse-2g: the finder used to cut from the literal script-with-lang tag, and 2g renamed that
     tag to the setup form, which made the finder slice from -1 and turned every assertion under it into a match
     against garbage. The opening tag is therefore found by SHAPE now (a line that opens a script block), and the
     spelling itself is pinned in the test below instead of being assumed by the finder. */
  const scriptBlock = (source: string) => {
    const open = source.search(/^<script[^>]*>$/m);
    return source.slice(open, source.indexOf('\n</script>', open));
  };

  /* Plain `split` counting (gotcha G48): three of the needles below carry `$`, `(` and `)`, which match nothing
     once built into a RegExp. */
  const count = (source: string, needle: string) => source.split(needle).length - 1;

  /* `P4.collapse-2h` removed the helper this file used to carry here (`quasarImportLine`, a slice-then-match over
     the script block): its two assertions now run on the composition, which is where the import line lives, and
     they build their one line inside the test below. A helper nothing calls is not a harmless leftover - it is a
     lint error and a typecheck error - so it leaves in the commit that stopped using it. */

  it("the day/night theme calls and the document side effects left Browse.vue's script", () => {
    const script = scriptBlock(browseSource);

    // the tag the finder no longer assumes (2g), and the factory the same step removed
    expect(count(browseSource, '<script setup lang="ts">')).toBe(1);
    expect(count(browseSource, '<script lang="ts">')).toBe(0);
    expect(count(browseSource, 'export default defineComponent({')).toBe(0);

    expect(script).not.toContain('Dark.set(');
    expect(script).not.toContain('my-app-');
    expect(script).not.toContain('--app-font-size');
    expect(script).not.toContain('document.documentElement');
    expect(script).not.toContain('document.addEventListener');
    expect(script).not.toContain('document.removeEventListener');
    expect(script).not.toContain('classList');

    // the Quasar import line lost Dark and kept useQuasar ($q is still needed: three $q.dialog calls)
    /* RE-POINTED by `P4.collapse-2h`, not softened and not widened into a vacuity: the VIEW now has NO quasar import
       line at all, which is pinned as a COUNT (0 lines) rather than as a `not.toContain` on an empty slice - the
       shape G52's mirror case warns about. The line itself travelled to the composition, and there the two original
       assertions (lost `Dark`, kept `useQuasar`) are re-taken verbatim on exactly one line. */
    const quasarLine = (source: string) => (source.match(/^import \{[^}]*\} from 'quasar';$/m) ?? [''])[0];

    expect(count(scriptBlock(browseSource), "} from 'quasar';")).toBe(0);
    expect(count(browseSource, "from 'quasar';")).toBe(0);
    expect(count(compositionSource, "} from 'quasar';")).toBe(1);
    expect(quasarLine(compositionSource)).not.toContain('Dark');
    expect(quasarLine(compositionSource)).toContain('useQuasar');
    expect(quasarLine(dialogViewsSource)).toBe('');
  });

  it('...and arrived in useLayoutPanels, which also removes its own listeners on unmount', () => {
    expect(layoutPanelsSource).toContain('Dark.set(false)');
    expect(layoutPanelsSource).toContain('Dark.set(true)');
    expect(layoutPanelsSource).toContain("classList.remove('my-app-dark')");
    expect(layoutPanelsSource).toContain("classList.add('my-app-day')");
    expect(layoutPanelsSource).toContain('--app-font-size');
    // RE-POINTED 2026-12-20 (the owner's ordered iPad pointer swap, option 1): the needle this row quotes is the drag
    // machine's START listener, and that listener is a `pointermove` now -- 0 claim of THIS row moved (the machine still
    // attaches its own listeners and still removes them on unmount).
    expect(layoutPanelsSource).toContain("document.addEventListener('pointermove', onResize)");
    expect(layoutPanelsSource).toContain('onUnmounted(removeResizeListeners)');
    expect(layoutPanelsSource).toContain("from 'quasar'");
  });

  it('isDark is declared exactly once, in src/stores/uiStore.ts', () => {
    expect(uiStoreSource).toContain('isDark: false');
    expect(uiStoreSource).toContain('this.isDark = value');
  });

  it('HistoryDialog still READS isDark as a prop (one direction: store -> Browse -> dialog prop)', () => {
    expect(historyDialogSource).toContain('isDark: { type: Boolean, required: true }');
    expect(historyDialogSource).not.toContain('useUiStore');
    // and the P4.fix-1 watcher that closed D-2 is still there
    expect(historyDialogSource).toContain('{ deep: true }');
  });
});

/* --------------------------------------------------------------------------------------------- *
 * NIGHT AT BOOT -- 2026-11-10, `P8` working session 45, the owner's word "4 ok do it" and his shape ruling
 * "Do the recommendation", option (B) of `docs/P8-PLAN.md` section 74's four: FOLLOW `prefers-color-scheme` AT
 * BOOT. The rows below are the harness this project has (no mount harness, G50): the DECISION is pinned as data
 * through a pure function, and the WIRING is pinned as source shape. What they CANNOT prove is said here and not
 * left for a browser: no row of this suite can put a `prefers-color-scheme` on a machine, put `body--dark` on a
 * `<body>`, or show one of the eight tag pairs wearing its night face. Those are a live reading and his eye.
 * --------------------------------------------------------------------------------------------- */
describe('NIGHT AT BOOT: the pure decision (follow prefers-color-scheme at boot, and nothing else)', () => {
  it('a machine that reports dark is answered YES', () => {
    expect(prefersDarkAtBoot(() => ({ matches: true }))).toBe(true);
  });

  it('a machine that reports light is answered NO -- and NO means the shipped day face, unchanged', () => {
    expect(prefersDarkAtBoot(() => ({ matches: false }))).toBe(false);
  });

  it('NO reader is answered NO, which is this harness, a node run and an SSR pass', () => {
    // The three answers below are the whole reason the decision is a function and not an inline call on the
    // browser object: `vitest.config.ts` runs `environment: 'node'`, so `window` does not exist in this harness.
    expect(prefersDarkAtBoot()).toBe(false);
    expect(prefersDarkAtBoot(undefined)).toBe(false);
    // and a value that is NOT a function (a caller handing the wrong shape) is answered NO and never called
    expect(prefersDarkAtBoot('auto' as unknown as PreferredDarkReader)).toBe(false);
  });

  it(
    'a reader that THROWS is answered NO -- a boot act that touches the store, Quasar, the document classes and ' +
      'the editor theme fails SAFE to the face every earlier session already saw',
    () => {
      expect(
        prefersDarkAtBoot(() => {
          throw new Error('matchMedia is not a function on this platform');
        }),
      ).toBe(false);
    },
  );

  it('an answer with no `matches` is answered NO -- `matches === true` is the only YES this function takes', () => {
    expect(prefersDarkAtBoot(() => ({}) as { matches: boolean })).toBe(false);
    expect(prefersDarkAtBoot(() => ({ matches: undefined }) as unknown as { matches: boolean })).toBe(false);
    expect(prefersDarkAtBoot(() => ({ matches: 'dark' }) as unknown as { matches: boolean })).toBe(false);
  });

  it('the query is spelled ONCE, and it is the query Quasar asks with its own Dark plugin', () => {
    // `node_modules/quasar/src/plugins/dark/Dark.js:24` spells `window.matchMedia('(prefers-color-scheme: dark)')`.
    // The VALUE is copied and named; this act does NOT call Quasar's `set('auto')` -- pinned below.
    expect(PREFERS_DARK_QUERY).toBe('(prefers-color-scheme: dark)');
  });
});

describe('NIGHT AT BOOT: the wiring in useLayoutPanels, pinned as source shape', () => {
  // The same helper the describe above this one defines locally (it is not exported; two describes, two copies).
  const count = (source: string, needle: string) => source.split(needle).length - 1;

  it('the boot act asks the browser exactly once, through the pure decision', () => {
    expect(count(layoutPanelsSource, 'window.matchMedia(PREFERS_DARK_QUERY)')).toBe(1);
    expect(count(layoutPanelsSource, 'prefersDarkAtBoot(')).toBe(2); // the export + the one call site
  });

  it('it runs `nightMode` -- THE SAME handler the View menu runs -- and it is the only call site in this file', () => {
    expect(count(layoutPanelsSource, 'nightMode();')).toBe(1);
    // THE NIGHT SIDE ONLY: the shipped default IS day, so a light machine must not be re-themed behind anyone's back.
    expect(count(layoutPanelsSource, 'dayMode();')).toBe(0);
  });

  it('ONE BOOT ACT PER PAGE LOAD, declared once as page state and not as a ref of a component', () => {
    expect(count(layoutPanelsSource, 'let bootColourSchemeTaken = false;')).toBe(1);
    expect(count(layoutPanelsSource, 'bootColourSchemeTaken = true;')).toBe(1);
    expect(count(layoutPanelsSource, 'if (!bootColourSchemeTaken)')).toBe(1);
  });

  /* THE FAULT THIS ACT PUT IN AND THE OWNER CAUGHT AT THE SCREEN, 2026-11-10, HIS WORDS VERBATIM: "Something is
     broken in the front end fix it / Uncaught (in promise) ReferenceError: can't access lexical declaration
     'setEditorTheme' before initialization", his console's chain reading `setEditorTheme
     useBrowseComposition.ts:90` <- `nightMode useLayoutPanels.ts:318` <- `useLayoutPanels
     useLayoutPanels.ts:332` <- `useBrowseComposition useBrowseComposition.ts:89` <- `setup BrowseView.vue:126`.
     THE SHAPE OF IT: `useBrowseComposition.ts:89-91` hands this composable a THUNK whose body reads a name that
     is destructured from `useMarkdownEditor(...)` at `:96`, three lines below the call that hands it over. A
     thunk is a promise to look, and the look happens when it is CALLED -- so calling `nightMode()` INLINE in
     this composable called it inside its own temporal dead zone, and `/browse` never mounted on a
     dark-reporting machine. THE FIX IS A MOUNTED HOOK, and these rows are the negative and the ORDER that keep a
     later hand from moving the call back inline and re-opening the same trap. */
  it('the boot act is DEFERRED to one mounted hook, and the hook stands before it in the source', () => {
    // RE-POINTED 2026-12-19 (the deferred transfer wake, `toggleSidebar`): the Vue import line this needle quotes
    // grew by ONE name, `nextTick`, which that act needs. 0 claim of THIS row moved: the mounted hook is still
    // the only one and it still stands before the boot act in the source.
    // RE-POINTED AGAIN 2026-12-19 THIRD ACT (the reverse wake watcher, the REMAINS fix of the "Copy to Editor"
    // transfer): the same line grew by a SECOND name, `watch`. 0 claim of THIS row moved again -- one mounted hook,
    // standing before the boot act -- and `watch(` in that file is counted by its own row below and by
    // `src/stores/transferStore.test.ts`, not here.
    expect(layoutPanelsSource).toContain(
      "import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';",
    );
    expect(count(layoutPanelsSource, 'onMounted(')).toBe(1); // the hook itself; comments never spell it
    const hookAt = layoutPanelsSource.indexOf('onMounted(() => {');
    const bootAt = layoutPanelsSource.indexOf('bootColourSchemeTaken = true;');
    expect(hookAt).toBeGreaterThan(-1);
    expect(bootAt).toBeGreaterThan(hookAt);
  });

  it('the composition that sets the trap is pinned as committed: this composable is built FIRST, the editor name later', () => {
    expect(count(compositionSource, 'setEditorTheme: (theme) => setEditorTheme(theme),')).toBe(1);
    expect(count(compositionSource, 'useLayoutPanels({')).toBe(1);
    expect(count(compositionSource, 'useMarkdownEditor({')).toBe(1);
    expect(compositionSource.indexOf('} = useLayoutPanels({')).toBeLessThan(
      compositionSource.indexOf('const { currentNote, editor'),
    );
  });

  it("Quasar's live-following mode was NOT taken, so `uiStore.isDark` stays the one owner of the fact", () => {
    // `Dark.set('auto')` (`Dark.js:22-33`) would let Quasar move `body--dark` on an OS change while the flag the
    // dialogs and the editor read stayed where it was -- two owners of one fact, the exact shape uiStore.ts ends.
    expect(count(layoutPanelsSource, "Dark.set('auto')")).toBe(0);
    expect(layoutPanelsSource).toContain('Dark.set(true)'); // reached through nightMode, as a press reaches it
  });

  it('the act is in the composable and NOWHERE ELSE -- main.ts keeps no `matchMedia`, no store import and no request', () => {
    expect(count(mainSource, 'matchMedia')).toBe(0);
    expect(count(mainSource, 'prefersDarkAtBoot')).toBe(0);
    expect(count(mainSource, "from 'quasar'")).toBe(1); // the one Quasar import line, unchanged in its plugin list
    expect(count(layoutPanelsSource, 'fetch(')).toBe(0);
    expect(count(layoutPanelsSource, 'axios')).toBe(0);
  });

  it('the two stale sentences this act corrected are corrected in NEW TEXT, and the old lines stand', () => {
    // `main.ts`'s "Dark is NOT imported here: Browse.vue and HistoryDialog.vue import and drive it directly"
    // and `uiStore.ts`'s "through `setDayMode` / `setNightMode`" are quoted as they were committed, beside them.
    expect(mainSource).toContain('Browse.vue and HistoryDialog.vue import and drive it directly');
    expect(mainSource).toContain('CORRECTION IN NEW TEXT');
    expect(uiStoreSource).toContain('setDayMode');
    expect(uiStoreSource).toContain('CORRECTION IN NEW TEXT');
    // and the two names that stale text offers do not exist anywhere in this file's own wiring
    expect(count(layoutPanelsSource, 'setDayMode')).toBe(0);
    expect(count(layoutPanelsSource, 'setNightMode')).toBe(0);
    // while the store's own shape is untouched: still one flag, still one writer's action
    expect(uiStoreSource).toContain('isDark: false');
    expect(uiStoreSource).toContain('this.isDark = value');
  });
});

/* ===================================================================================== *
 * THE RESIZE ACT -- 2026-12-18 (Option A: user-resizable desktop panels), on the owner's ordered
 * word VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'.
 *
 * WHAT THE FOUR ROWS BELOW CAN PROVE and what they cannot, said rather than left for a browser: this harness runs
 * `environment: 'node'` (`vitest.config.ts:13`), there is no mount harness and no `window`, so no row here can drag a
 * handle, move a pixel or show a wrap. What CAN be pinned is (a) the numbers the clamp is built from, (b) the clamp's
 * own arithmetic against a row width handed to it as a number, (c) the storage half's guard -- which is exactly the
 * half a `node` run reaches, since a `node` run HAS no `localStorage` -- and (d) the source shape of the wiring, read
 * from the file. The pixels are a live reading, taken in the scratch proof beside this commit.
 *
 * ONE STALE POINTER THIS ACT MADE WIDER, named and not chased: `MobileLayout.vue:97` and `MobileLayout.test.ts:68`
 * both cite `useLayoutPanels.test.ts:100` for the `AI` chip row. Re-taken off `git show HEAD` for this file, that row
 * stood at `:107` BEFORE this act -- the pointer was already seven lines off, landing on a blank -- and the FIFTEEN
 * names this file's own import list grew by move it to `:122` now. The committed sentences are the record of the stops
 * that wrote them; this block is the re-take.
 * ===================================================================================== */

// Plain `split` counting for this whole section (G48): the needles below carry `$`, `(` and `)`, which match nothing
// once built into a RegExp. Module-level for these four describes only -- the two `count` helpers the older describes
// of this file define for themselves are untouched.
const countWidths = (source: string, needle: string) => source.split(needle).length - 1;

describe('THE PANEL NUMBERS, named (2026-12-18, Option A)', () => {
  it('the two defaults, the two floors, the editor floor and the handle width all answer their named value', () => {
    expect(SIDEBAR_DEFAULT_WIDTH).toBe(300); // UNMOVED -- the pinned default stands
    expect(SIDEBAR_MIN_WIDTH).toBe(150); // UNMOVED
    expect(ASSISTANT_DEFAULT_WIDTH).toBe(420); // the `col-4` share read at 1280: 33.3333% = 426.66, minus 6.66
    expect(ASSISTANT_MIN_WIDTH).toBe(220);
    expect(MIN_EDITOR_WIDTH).toBe(250);
    expect(RESIZE_HANDLE_WIDTH).toBe(8);
    expect(RESIZE_HANDLE_TOTAL).toBe(16);
  });

  it('the two storage keys are named, spelled once each, and carry this app prefix', () => {
    expect(SIDEBAR_STORAGE_KEY).toBe('notenode.sidebarWidth');
    expect(ASSISTANT_STORAGE_KEY).toBe('notenode.assistantWidth');
    // The same prefix `src/i18n/locale.ts` gives its own key, spelled once here and read from that file.
    expect(SIDEBAR_STORAGE_KEY.split('.')[0]).toBe('notenode');
  });
});

describe('THE MAX CLAMP (2026-12-18, Option A): the row caps what a drag may do', () => {
  it('with no max handed, the clamp is what it was in 2026-10-21: floor only, no cap', () => {
    // The pinned two-argument calls above this act still answer the same numbers; the third argument is optional.
    expect(clampSidebarWidth(300, 400)).toBe(700);
    expect(clampSidebarWidth(300, -200)).toBe(150);
    expect(clampDraggedWidth(420, 0, ASSISTANT_MIN_WIDTH)).toBe(420);
  });

  it('a drag PAST the max lands ON the max, and a drag under it lands on the dragged number', () => {
    expect(clampSidebarWidth(300, 50, 400)).toBe(350);
    expect(clampSidebarWidth(300, 100, 400)).toBe(400);
    expect(clampSidebarWidth(300, 900, 400)).toBe(400);
    expect(clampAssistantWidth(420, -300, 700)).toBe(220); // the floor still answers on the way down
    expect(clampAssistantWidth(420, 500, 700)).toBe(700);
  });

  it('the FLOOR beats a max that would undercut it -- a panel of 40 px is not a panel', () => {
    expect(clampSidebarWidth(300, -200, 40)).toBe(150);
    expect(clampAssistantWidth(420, -300, 60)).toBe(220);
    // and the same fact read through the shared clamp, once for each side
    expect(clampDraggedWidth(300, 0, SIDEBAR_MIN_WIDTH, 40)).toBe(150);
    expect(clampDraggedWidth(420, 0, ASSISTANT_MIN_WIDTH, 60)).toBe(220);
  });

  it('the two maxima are the row minus the editor, minus both handles, minus what the OTHER panel holds', () => {
    // 1280 px, the width this project's scratch proofs stand at, assistant at its default 420 / sidebar at 300.
    expect(maxSidebarWidth(1280, 420, true)).toBe(1280 - 250 - 16 - 420); // 594
    expect(maxAssistantWidth(1280, 300, true)).toBe(1280 - 250 - 16 - 300); // 714
    // A closed panel charges 0 for its width -- the row is free to hand the rest to the other side.
    expect(maxSidebarWidth(1280, 420, false)).toBe(1014);
    expect(maxAssistantWidth(1280, 300, false)).toBe(1014);
  });

  it('THE ARITHMETIC THAT REFUSES A WRAP, pinned at two widths: the clamped sum never passes the row', () => {
    // 1280, both panels open: sidebar at its max, assistant at its default, the editor at its floor, both handles.
    const at1280 =
      maxSidebarWidth(1280, ASSISTANT_DEFAULT_WIDTH, true) +
      ASSISTANT_DEFAULT_WIDTH +
      MIN_EDITOR_WIDTH +
      RESIZE_HANDLE_TOTAL;
    expect(at1280).toBe(1280);
    // The narrowest width the desktop half is drawn at at all (`quasar.css:12124-12127` hides the desktop row through
    // 1023.98px): each side at its own floor, and the sum still answers 88 px of slack -- which is why a max can never
    // meet a floor here, and why the two clamps never fight.
    const at1024 = SIDEBAR_MIN_WIDTH + ASSISTANT_MIN_WIDTH + MIN_EDITOR_WIDTH + RESIZE_HANDLE_TOTAL;
    expect(at1024).toBe(636);
    expect(1024 - at1024).toBe(388);
    // ...and read the other way, the maxima at that same 1024 both stand above their own floors.
    expect(maxSidebarWidth(1024, ASSISTANT_MIN_WIDTH, true)).toBe(538);
    expect(maxAssistantWidth(1024, SIDEBAR_DEFAULT_WIDTH, true)).toBe(458);
    expect(maxSidebarWidth(1024, ASSISTANT_MIN_WIDTH, true) > SIDEBAR_MIN_WIDTH).toBe(true);
    expect(maxAssistantWidth(1024, SIDEBAR_DEFAULT_WIDTH, true) > ASSISTANT_MIN_WIDTH).toBe(true);
    /* DATED NOTE 2026-12-20 (the owner's ordered iPad clamp fix, option 3): every number this row pins is the PURE
     function's answer to a width handed to it as a number, and 0 of them moved -- a 1024 handed in is still a 1024. What
     moved is WHERE the composable gets the width it hands in: the row, not `window.innerWidth`. That half is pinned by
     the row below, which is the one that carries the 240 this act closes. */
  });

  /* THE 240 THAT THIS ACT CLOSES -- 2026-12-20 (option 3). MEASURED, live at :5173 with `/api` stubbed
     (`/c/msys64/Downloads/nn_ipadfix_20261220/fix3_*.json` beside this commit, and the 20 Dec
     `/c/msys64/Downloads/nn_vdresize_20261220/minwidth_*.json` that first read it): a forced over-drag on the sidebar
     handle landed the editor column at 240 px at 1024, 1180, 1280 and 1536, because the max was computed from
     `window.innerWidth` (1024, 1180, 1280, 1536) while the row those panels actually live in answers 1014, 1170, 1270,
     1526. The clamp promised `MIN_EDITOR_WIDTH` and the row kept 10 px of it. What the live run answers NOW is spelled
     in the JSON; what THIS `node` run can pin is the arithmetic that makes 240 unreachable. */
  it('THE MAXES ARE COMPUTED FROM THE LIVE ROW, and a worst-case over-drag never lands under 250', () => {
    // Source shape: one read of the row that carries the handles, one fallback to the window, and 0 second source.
    const code = layoutPanelsSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(countWidths(code, "document.querySelectorAll('.row.gt-sm')"), 'the row read').toBe(1);
    expect(countWidths(code, "querySelector('.resize-handle')"), 'the handle picks which row').toBe(1);
    expect(countWidths(code, 'row.clientWidth'), 'the width taken from that row').toBe(1);
    expect(countWidths(code, 'window.innerWidth'), 'the fallback, spelled ONCE').toBe(1);

    // The measured row of each desktop width this project's proofs stand at: 10 px narrower than the window, always.
    const rows = [1014, 1170, 1270, 1526];
    for (const row of rows) {
      // Sidebar dragged past everything it can take, assistant open at its default: the editor is what is left.
      const sidebarMax = maxSidebarWidth(row, ASSISTANT_DEFAULT_WIDTH, true);
      const sidebarLanded = clampSidebarWidth(SIDEBAR_DEFAULT_WIDTH, 4000, sidebarMax);
      const editorLeft = row - sidebarLanded - ASSISTANT_DEFAULT_WIDTH - RESIZE_HANDLE_TOTAL;
      expect(editorLeft, `editor left at a ${row} row after an over-drag`).toBe(MIN_EDITOR_WIDTH);

      // The mirror: the assistant over-dragged, sidebar open at its default.
      const assistantMax = maxAssistantWidth(row, SIDEBAR_DEFAULT_WIDTH, true);
      const assistantLanded = clampAssistantWidth(ASSISTANT_DEFAULT_WIDTH, 4000, assistantMax);
      const editorLeftMirror = row - assistantLanded - SIDEBAR_DEFAULT_WIDTH - RESIZE_HANDLE_TOTAL;
      expect(editorLeftMirror, `editor left at a ${row} row, assistant side`).toBe(MIN_EDITOR_WIDTH);

      // And a max still never undercuts a floor at that row, the ruling the row above already pins at 1024.
      expect(sidebarMax > SIDEBAR_MIN_WIDTH, `sidebar max over its floor at ${row}`).toBe(true);
      expect(assistantMax > ASSISTANT_MIN_WIDTH, `assistant max over its floor at ${row}`).toBe(true);
    }

    // The reading this act retires, pinned AS the number it measured so the gap it left stays readable: the same 1014
    // row with the max taken from a 1024 window keeps 240, 10 px under the named floor.
    expect(maxSidebarWidth(1024, ASSISTANT_DEFAULT_WIDTH, true)).toBe(338);
    expect(1014 - 338 - ASSISTANT_DEFAULT_WIDTH - RESIZE_HANDLE_TOTAL).toBe(240);
    expect(maxSidebarWidth(1014, ASSISTANT_DEFAULT_WIDTH, true)).toBe(328);
  });
});

describe('THE TWO WIDTHS, STORED (2026-12-18, Option A): read, written, and guarded where no storage exists', () => {
  it('a `node` run has no storage object, and this half answers it without crashing', () => {
    // `vitest.config.ts:13` -- `environment: 'node'`. This is not a mock: the harness genuinely has no storage here.
    expect(typeof globalThis.localStorage).toBe('undefined');
    expect(browserPanelWidthStorage.read(SIDEBAR_STORAGE_KEY)).toBe(null);
    // A write is the half that could throw. It answers "nothing stored" and this run keeps going.
    expect(() => browserPanelWidthStorage.write(ASSISTANT_STORAGE_KEY, 420)).not.toThrow();
    expect(readStoredPanelWidth(browserPanelWidthStorage, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH)).toBe(300);
    expect(readStoredPanelWidth(browserPanelWidthStorage, ASSISTANT_STORAGE_KEY, ASSISTANT_DEFAULT_WIDTH)).toBe(420);
  });

  it('a browser that OWNS a storage object and still REFUSES it is answered the same way -- the two guards, tested', () => {
    // The `typeof` guard cannot be reached in a `node` run (there is no object to be absent), so the throwing half is
    // tested by handing the global a storage object that throws on both doors, then removing it.
    const refusing = {
      getItem() {
        throw new Error('storage refused');
      },
      setItem() {
        throw new Error('storage refused');
      },
    };
    Object.defineProperty(globalThis, 'localStorage', { value: refusing, configurable: true, writable: true });
    try {
      expect(browserPanelWidthStorage.read(SIDEBAR_STORAGE_KEY)).toBe(null);
      expect(() => browserPanelWidthStorage.write(SIDEBAR_STORAGE_KEY, 500)).not.toThrow();
      expect(readStoredPanelWidth(browserPanelWidthStorage, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH)).toBe(300);
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
    expect(typeof globalThis.localStorage).toBe('undefined');
  });

  it('a stored width is read back as a number; anything untrustworthy answers null, and null answers the default', () => {
    expect(parseStoredPanelWidth('460')).toBe(460);
    expect(parseStoredPanelWidth('460.4')).toBe(460);
    expect(parseStoredPanelWidth('460.6')).toBe(461);
    expect(parseStoredPanelWidth(460)).toBe(460);
    expect(parseStoredPanelWidth(null)).toBe(null);
    expect(parseStoredPanelWidth('')).toBe(null);
    expect(parseStoredPanelWidth('wide')).toBe(null);
    expect(parseStoredPanelWidth('0')).toBe(null);
    expect(parseStoredPanelWidth('-250')).toBe(null);
    expect(parseStoredPanelWidth('Infinity')).toBe(null);

    const fake: PanelWidthStorage = {
      read: () => '460',
      write: () => undefined,
    };
    expect(readStoredPanelWidth(fake, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH)).toBe(460);
  });

  it('a drag WRITES the width once, at the end of the drag, under its own key -- pinned from the source text', () => {
    const writes = [
      'browserPanelWidthStorage.write(SIDEBAR_STORAGE_KEY, sidebarWidth.value);',
      'browserPanelWidthStorage.write(ASSISTANT_STORAGE_KEY, assistantWidth.value);',
    ];
    for (const line of writes) {
      expect(countWidths(layoutPanelsSource, line), line).toBe(1);
    }
    // One write per drag END and not one per mousemove: the two writes live in the two stop handlers.
    expect(countWidths(layoutPanelsSource, 'browserPanelWidthStorage.write(')).toBe(2);
  });
});

describe('THE ASSISTANT TRIO AND THE WINDOW WATCHER, pinned as source shape (2026-12-18, Option A)', () => {
  it('the trio is declared in its owner and NOWHERE else -- the composition, the view and the dialog half answer 0', () => {
    for (const declaration of [
      'const assistantWidth = ref(',
      'const startResizeAssistant = ',
      'const onResizeAssistant = ',
      'const stopResizeAssistant = ',
      'const reclampPanelWidths = ',
      'const sidebarMaxWidth = ',
      'const assistantMaxWidth = ',
    ]) {
      expect(compositionSource, declaration).not.toContain(declaration);
      expect(browseSource, declaration).not.toContain(declaration);
      expect(dialogViewsSource, declaration).not.toContain(declaration);
    }
    // ...and declared exactly ONCE in the owner.
    for (const declaration of [
      'const assistantWidth = ref(',
      'const startResizeAssistant = ',
      'const onResizeAssistant = ',
      'const stopResizeAssistant = ',
      'const reclampPanelWidths = ',
    ]) {
      expect(countWidths(layoutPanelsSource, declaration), declaration).toBe(1);
    }
  });

  it('the window re-clamp is ATTACHED once and REMOVED once, and the removal rides the unmount that already exists', () => {
    expect(countWidths(layoutPanelsSource, "window.addEventListener('resize', reclampPanelWidths)")).toBe(1);
    expect(countWidths(layoutPanelsSource, "window.removeEventListener('resize', reclampPanelWidths)")).toBe(1);
    // RE-POINTED 2026-12-20 (the LAYOUT STORAGE act, option 2b): this count was 1 -- the boot re-clamp alone -- and
    // that was the measured gap RESULTS 6 P paid for (a stored 1004 sidebar + an assistant opened with 0 drags = a
    // 30 px editor, sane again only after a window resize tick). The re-clamp now rides THREE paths: the boot, the
    // sidebar toggle, the assistant toggle. 0 claim of this row moved: still attached once, removed once, on the
    // unmount that already exists.
    expect(countWidths(layoutPanelsSource, 'reclampPanelWidths();')).toBe(3); // boot + the two toggle paths
    expect(layoutPanelsSource).toContain('onUnmounted(removeResizeListeners)');
    // The drag listeners of BOTH panels leave through one function, and that function is the unmount's argument.
    expect(countWidths(layoutPanelsSource, 'const removeDragListeners = () => {')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'removeDragListeners();')).toBe(3); // two drag ends + the unmount path
    // RE-POINTED 2026-12-20 (the pointer swap, option 1): the same two removals, the other half of the pair, read under
    // the names the machine now uses. 0 claim of this row moved -- one removal function, one unmount route.
    expect(countWidths(layoutPanelsSource, "document.removeEventListener('pointermove', onResizeAssistant)")).toBe(1);
    expect(countWidths(layoutPanelsSource, "document.removeEventListener('pointerup', stopResizeAssistant)")).toBe(1);
  });

  /* THE POINTER SWAP, pinned as source shape -- 2026-12-20 (the owner's ordered iPad fix, option 1). The pixels a finger
     moves are a live reading, taken in the scratch proof beside this commit; what CAN be pinned in a `node` run is that
     the drag machine attaches and removes ONE add-site and ONE remove-site per handler per name, and that 0 mouse name
     of it is left live. Prose is excluded here for the same reason `src/stores/transferStore.test.ts` excludes it with
     its own `codeOnly`: this file carries committed sentences about `mousemove` / `mouseup` (the P4.2 header item 2,
     the storage-write note) and a count through prose measures the sentence, not the machine. */
  it('THE DRAG MACHINE IS POINTER-ONLY (2026-12-20, option 1): 0 live mouse listener, and every pair balances', () => {
    // Comments stripped the same way `transferStore.test.ts:codeOnly` strips them: block first, then line.
    const codeOnly = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    const code = codeOnly(layoutPanelsSource);

    for (const dead of [
      "document.addEventListener('mousemove'",
      "document.removeEventListener('mousemove'",
      "document.addEventListener('mouseup'",
      "document.removeEventListener('mouseup'",
    ]) {
      expect(countWidths(code, dead), `${dead} -- 0 live site left`).toBe(0);
    }

    // One add-site and one remove-site per handler, both halves, per the idiom the rows above already count.
    for (const name of ['onResize', 'onResizeAssistant', 'stopResize', 'stopResizeAssistant']) {
      const kind = name.startsWith('stop') ? 'pointerup' : 'pointermove';
      expect(countWidths(code, `document.addEventListener('${kind}', ${name})`), `the add-site of ${name}`).toBe(1);
      expect(countWidths(code, `document.removeEventListener('${kind}', ${name})`), `the remove-site of ${name}`).toBe(
        1,
      );
    }

    // THE DRAG STARTS TAKE A PointerEvent, and 0 mouse-typed relay is left in the machine.
    for (const declaration of [
      'const startResize = (event: PointerEvent) => {',
      'const onResize = (event: PointerEvent) => {',
      'const stopResize = () => {',
      'const startResizeAssistant = (event: PointerEvent) => {',
      'const onResizeAssistant = (event: PointerEvent) => {',
      'const stopResizeAssistant = () => {',
    ]) {
      expect(countWidths(layoutPanelsSource, declaration), declaration).toBe(1);
    }
    expect(countWidths(code, 'event: MouseEvent'), '0 MouseEvent handler left live in this file').toBe(0);
  });

  it('the clamp is READ where the width is WRITTEN -- no panel width is set anywhere but through a clamp', () => {
    expect(countWidths(layoutPanelsSource, 'sidebarWidth.value = ')).toBe(2); // the drag, and the re-clamp
    expect(countWidths(layoutPanelsSource, 'assistantWidth.value = ')).toBe(2);
    expect(countWidths(layoutPanelsSource, 'clampSidebarWidth(')).toBe(2); // the export + its one call site
    expect(countWidths(layoutPanelsSource, 'clampAssistantWidth(')).toBe(2);
    expect(countWidths(layoutPanelsSource, 'clampDraggedWidth(')).toBe(5); // the export + 4 call sites
  });

  it('the Vue import line this file is quoted by stands EXACTLY as it was -- no watcher was added to get this (RE-POINTED 2026-12-19 THIRD ACT: a watcher WAS added, the reverse wake, and 0 name of this import stands unmoved -- the claim this row now guards is the ONE `watch(` and the ONE `matchMedia(`)', () => {
    // RE-POINTED 2026-12-19 (the deferred transfer wake): the line grew by ONE name, `nextTick`, and ONLY for that.
    // THE TWO CLAIMS THIS ROW GUARDS ARE UNMOVED and still asked below: 0 `watch(` in the file, and the ONE
    // `matchMedia(` that the boot colour query owns.
    // RE-POINTED AGAIN 2026-12-19 THIRD ACT (the REMAINS fix of the "Copy to Editor" transfer, the owner's ordered word
    // VERBATIM "Copy to Editor" is "really annoying"): 0 `watch(` became ONE. The reverse direction needed a hand that
    // owns `mobileMode`, and this file is that owner -- the press side cannot flip a mode it does not own. The 0 above
    // stands as the measurement of the tree it was written on, and the claim under it stands re-asked: the watcher is
    // ONE, its desktop branch returns before 0 write, and its wake is deferred (pinned in
    // `src/stores/transferStoreReverse.test.ts`), so 0 timer, 0 poll and 0 observer still answer 0 here.
    expect(layoutPanelsSource).toContain(
      "import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';",
    );
    expect(countWidths(layoutPanelsSource, 'watch(')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'setTimeout(')).toBe(0);
    expect(countWidths(layoutPanelsSource, 'setInterval(')).toBe(0);
    expect(countWidths(layoutPanelsSource, 'IntersectionObserver')).toBe(0);
    expect(countWidths(layoutPanelsSource, 'matchMedia(')).toBe(1); // the boot colour query only -- the resize half is a listener
  });
});

/* THE SYNTHETIC WINDOW RESIZE AT EVERY DRAG STEP -- 2026-12-18 (review row 4 rework, the owner's ordered word).
   Vditor recomputes its own padding only at render and on a window 'resize' (vditor dist/index.js:7205); a panel
   drag fired 0 such event, and the CSS band-aid that papered over that is deleted in `src/style.css` the same act.
   The pin below pairs with the live re-take in the commit report (dragged 842 == fresh 842; Outline-open toolbar
   answers 285 and not the crushed 72). Harness shape note: `vitest.config.ts` runs `environment: 'node'`, so the
   test hands `globalThis` a fake `window` with spied `dispatchEvent` / `requestAnimationFrame` -- the same
   define-and-delete shape the storage test above uses for `localStorage`. */
describe('THE SYNTHETIC RESIZE DISPATCHED AT EVERY DRAG STEP (2026-12-18, row 4 rework)', () => {
  it('fires one Event("resize") on the spot AND one from the frame callback (spied window.dispatchEvent)', () => {
    const seen: Event[] = [];
    const frames: (() => void)[] = [];
    const fakeWindow = {
      dispatchEvent: (event: Event) => {
        seen.push(event);
        return true;
      },
      requestAnimationFrame: (callback: () => void) => {
        frames.push(callback);
        return 1;
      },
    };
    Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true, writable: true });
    try {
      dispatchPanelResize();
      // One immediate fire and exactly ONE follow-up: the frame callback is the fire that sees the width Vue has
      // just flushed, and 0 later frame may re-fire on its own. The callback runs INSIDE the guarded window.
      expect(frames.length).toBe(1);
      frames[0]?.();
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
    expect(seen.length).toBe(2);
    for (const event of seen) {
      expect(event).toBeInstanceOf(Event);
      expect(event.type).toBe('resize');
    }
  });

  it('runs from BOTH drag-step handlers, AFTER each clamp writes the width -- pinned from the source text', () => {
    expect(countWidths(layoutPanelsSource, 'dispatchPanelResize();')).toBe(2); // the sidebar step + the assistant step
    expect(countWidths(layoutPanelsSource, "new Event('resize')")).toBe(1); // one dispatch, in the helper alone
    const sidebarStep = 'sidebarWidth.value = clampSidebarWidth(startWidth, delta, sidebarMaxWidth());';
    const assistantStep = 'assistantWidth.value = clampAssistantWidth(startWidth, delta, assistantMaxWidth());';
    expect(layoutPanelsSource.indexOf(sidebarStep), 'the sidebar dispatch rides after its clamp').toBeLessThan(
      layoutPanelsSource.indexOf('dispatchPanelResize();'),
    );
    expect(
      layoutPanelsSource.lastIndexOf('dispatchPanelResize();'),
      'the assistant dispatch rides after its clamp',
    ).toBeGreaterThan(layoutPanelsSource.indexOf(assistantStep));
  });
});

/* ===================================================================================== *
 * THE LAYOUT STORAGE ACT -- 2026-12-20, the owner's ordered options 2 + 3 of the analysis stored at
 * `/c/msys64/Downloads/nn_layoutstore_20261220/` (README.md + RESULTS.md, nine probes, live at :5173 at HEAD b3c4642,
 * every `/api` answered by a stub, 0 login, 0 backend write). THE THREE CLAMP HOLES and the STATE a reload forgets.
 *
 * WHAT THESE ROWS CAN PROVE and what they cannot, said rather than left for a browser -- the same ruling the resize act
 * above states: this harness is `environment: 'node'` (`vitest.config.ts:13`), with no mount and no `window`. So what is
 * pinned here is (a) the numbers and the read-time doors, (b) the clamp/shelter arithmetic run on the measured numbers
 * of RESULTS 4 J5 and RESULTS 6 P as DATA, (c) the shape of the wiring, read from the file, and (d) the ordering of the
 * restore and the clamp in the source text. The pixels -- a 33.5M px row, a 30 px editor, a 151 that eats a 500, an
 * assistant that comes back open -- are the live re-take in the scratch proof beside this commit
 * (`/c/msys64/Downloads/nn_layoutfix_20261220/`), following the probe shapes of the analysis above.
 * A NOTE THIS ACT MADE THE HARD WAY, named: a folder glob ending in a slash INSIDE a block comment is the end of
 * that comment mid-line -- the glob `nn_layoutfix_` followed by a slash and a star closes the block early, so the
 * remainder of the sentence is CODE. This row's spelling keeps the star off the slash.
 * ===================================================================================== */

describe('THE READ-TIME CEILING (2026-12-20, option 2a): an absurd stored width never reaches the row', () => {
  it('the ceiling is named, and it is named against the two measurements that bound it', () => {
    expect(PANEL_WIDTH_CEILING).toBe(4000);
    // RESULTS 1 (probe 1 + probe 9): 1e9 shipped a 33,554,162 px row -- 8388x the ceiling ("8x" was the wording,
    // corrected in place 2026-12-20 by review row 7f: 33,554,162 / 4000 = 8388.54, and the stored 1e9 itself is 250000x
    // it, pinned on the row below), and chromium's own element
    // cap 2^25 = 33,554,432 is what stopped it, not this file.
    expect(1000000000).toBeGreaterThan(PANEL_WIDTH_CEILING);
    expect(1000000000 / PANEL_WIDTH_CEILING).toBe(250000);
    // RESULTS 3 (probe 9): the widest sidebar the clamp has ever been MEASURED to allow is 1224 px, at a 1920 px row
    // with the assistant open at its default -- re-taken here off the pure max this file exports, and it fits.
    const widestMeasuredMax = maxSidebarWidth(1910, ASSISTANT_DEFAULT_WIDTH, true);
    expect(widestMeasuredMax).toBe(1224);
    expect(widestMeasuredMax < PANEL_WIDTH_CEILING).toBe(true);
    /* RE-TAKEN 2026-12-20 (review row 7f, the stale-prose sweep: a wording fix above and two pins here). What measures:
       the row Chromium actually drew -- 33,554,162 px -- is 8388x the ceiling, and the stored 1e9 itself is 250000x it. */
    expect(33554162 / PANEL_WIDTH_CEILING).toBe(8388.5405);
    expect(Math.floor(33554162 / PANEL_WIDTH_CEILING)).toBe(8388);
    // ...and the ceiling leaves every floor and default reachable: it undercuts nothing this layout can ask for.
    expect(PANEL_WIDTH_CEILING > SIDEBAR_MIN_WIDTH).toBe(true);
    expect(PANEL_WIDTH_CEILING > ASSISTANT_MIN_WIDTH).toBe(true);
    expect(PANEL_WIDTH_CEILING > SIDEBAR_DEFAULT_WIDTH).toBe(true);
    expect(PANEL_WIDTH_CEILING > ASSISTANT_DEFAULT_WIDTH).toBe(true);
  });

  it('the absurd value answers null, and null answers the shipped default -- the same door the garbage already uses', () => {
    expect(parseStoredPanelWidth('1000000000')).toBe(null);
    expect(parseStoredPanelWidth(1000000000)).toBe(null);
    expect(parseStoredPanelWidth('1e9')).toBe(null); // `Number('1e9')` IS 1e9, so the door is the ceiling and not a typo
    const fake: PanelWidthStorage = { read: () => '1000000000', write: () => undefined };
    expect(readStoredPanelWidth(fake, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH)).toBe(300);
    expect(readStoredPanelWidth(fake, ASSISTANT_STORAGE_KEY, ASSISTANT_DEFAULT_WIDTH)).toBe(420);
  });

  it('the boundary: 4000 is a width, 4001 is not, and the rounding is asked BEFORE the ceiling', () => {
    expect(parseStoredPanelWidth('4000')).toBe(4000);
    expect(parseStoredPanelWidth(4000)).toBe(4000);
    expect(parseStoredPanelWidth('4001')).toBe(null);
    // The order this function now runs in: round, then ask the ceiling. `4000.6` rounds to 4001 and is refused.
    expect(parseStoredPanelWidth('4000.4')).toBe(4000);
    expect(parseStoredPanelWidth('4000.6')).toBe(null);
    // The lower door is UNMOVED: a 0, a negative, a word, an empty and a non-finite number still answer null.
    expect(parseStoredPanelWidth('0')).toBe(null);
    expect(parseStoredPanelWidth('-250')).toBe(null);
    expect(parseStoredPanelWidth('Infinity')).toBe(null);
    expect(parseStoredPanelWidth('wide')).toBe(null);
  });

  it('a refused value is REFUSED AND NOT REPAIRED: a read writes 0, the house precedent RESULTS 1 names', () => {
    const writes: [string, number][] = [];
    const fake: PanelWidthStorage = {
      read: () => '1000000000',
      write: (key, value) => {
        writes.push([key, value]);
      },
    };
    expect(readStoredPanelWidth(fake, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH)).toBe(300);
    expect(readStoredPanelWidth(fake, ASSISTANT_STORAGE_KEY, ASSISTANT_DEFAULT_WIDTH)).toBe(420);
    expect(writes.length).toBe(0);
    // The one door to a width this file owns is still a drag END: two write sites, both of them drag ends.
    expect(countWidths(layoutPanelsSource, 'browserPanelWidthStorage.write(')).toBe(2);
  });

  it('THE WRITE SIDE MEETS THE READ SIDE (2026-12-20 review row 1): the 4600 px window caps its drag AT the ceiling, and the capped width survives the reload it used to fail', () => {
    /* THE MEASURED CONTRADICTION, as arithmetic (`/c/msys64/Downloads/nn_review_layout_20261220/probe_review4.mjs`, leg
       W): a 4600 px window carries a 4590 px row, the sidebar max answers 4590 - 250 - 16 = 4324, the drag landed 4324,
       WROTE 4324, and the next boot refused its own stored number and drew 300. The read side and the write side were
       guarding different numbers. */
    const row = 4590;
    const dragMax = maxSidebarWidth(row, 0, false);
    expect(dragMax).toBe(4324);
    expect(dragMax > PANEL_WIDTH_CEILING).toBe(true);

    // The over-drag that used to land on the row's own max now lands ON the ceiling, displayed and written as one number.
    const landed = clampDraggedWidth(500, 4000, SIDEBAR_MIN_WIDTH, dragMax);
    expect(landed).toBe(PANEL_WIDTH_CEILING);
    expect(landed).toBeLessThanOrEqual(PANEL_WIDTH_CEILING);

    // WHY THAT IS THE FIX: 4324 is a width this file's own reader refuses; 4000 is one it trusts and restores.
    const refuse = (raw: string): number =>
      readStoredPanelWidth({ read: () => raw, write: () => undefined }, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH);
    expect(parseStoredPanelWidth(4324)).toBe(null);
    expect(refuse('4324')).toBe(300);
    expect(parseStoredPanelWidth(landed)).toBe(PANEL_WIDTH_CEILING);
    expect(refuse(String(landed))).toBe(PANEL_WIDTH_CEILING);

    // BELOW the ceiling 0 behaviour moved: the same probe's 3200 window landed 2924 and restored 2924 before this act,
    // and it still lands 2924 now -- the cap only ever bites where the row promises more than 4000.
    const narrower = maxSidebarWidth(3190, 0, false);
    expect(narrower).toBe(2924);
    expect(clampDraggedWidth(500, 3000, SIDEBAR_MIN_WIDTH, narrower)).toBe(2924);
    expect(parseStoredPanelWidth(2924)).toBe(2924);

    // 0 window, 0 row (this `node` harness, an SSR pass): the uncapped branch is capped by the SAME number -- the write
    // side has no branch that can produce a width the read side will refuse.
    expect(clampDraggedWidth(500, 5000, SIDEBAR_MIN_WIDTH)).toBe(PANEL_WIDTH_CEILING);
    expect(clampDraggedWidth(500, 3000, SIDEBAR_MIN_WIDTH)).toBe(3500);

    // THE FLOOR-VS-CAP RULING STANDS, ceiling asked or not: a row that promises less than a panel's floor gets the floor.
    expect(clampDraggedWidth(300, 0, SIDEBAR_MIN_WIDTH, 40)).toBe(150);
    expect(clampDraggedWidth(420, 0, ASSISTANT_MIN_WIDTH, 60)).toBe(220);

    // And the ceiling is asked INSIDE the shared clamp, not bolted onto a write site -- pinned from the source text.
    const clampAt = layoutPanelsSource.indexOf('export function clampDraggedWidth(');
    const clampBody = layoutPanelsSource.slice(
      clampAt,
      layoutPanelsSource.indexOf('/** The widest the SIDEBAR', clampAt),
    );
    expect(clampBody).toContain('Math.min(maxWidth, PANEL_WIDTH_CEILING)');
    expect(clampBody).toContain('Math.min(floored, PANEL_WIDTH_CEILING)');
  });
});

describe('THE TOGGLE RE-CLAMP (2026-12-20, option 2b): opening a panel re-asks the row', () => {
  it('THE 30 PX EDITOR OF RESULTS 6 P, pinned as arithmetic -- the bug, and the same numbers after the toggle clamp', () => {
    const row = 1270; // the row measured at a 1280 window (README: the row is 10 px under innerWidth at every width)
    const stored = 1004; // probe 6 P seeded exactly this: the max the clamp allows at 1280 with the assistant CLOSED
    expect(maxSidebarWidth(row, ASSISTANT_DEFAULT_WIDTH, false)).toBe(1004);

    // WHAT MEASURED: sidebar 1004 + assistant 220 (its floor) + 16 of handles over a 1270 px row answers 30 -- the row
    // over-subscribes, the 250 editor floor is broken, and 0 re-clamp had run because 0 toggle ran.
    const editorWithoutToggleClamp = row - stored - ASSISTANT_MIN_WIDTH - RESIZE_HANDLE_TOTAL;
    expect(editorWithoutToggleClamp).toBe(30);
    expect(editorWithoutToggleClamp < MIN_EDITOR_WIDTH).toBe(true);

    // WHAT THE TOGGLE CLAMP NOW COMPUTES, the same call `toggleAssistant` makes: the assistant's width is charged, the
    // sidebar lands on the max, and the editor keeps its floor. Probe 6 P read 785 / 250 after a resize TICK; the same
    // arithmetic asked at the toggle instead of after it answers 784 / 250 on the named row.
    const landed = clampDraggedWidth(stored, 0, SIDEBAR_MIN_WIDTH, maxSidebarWidth(row, ASSISTANT_MIN_WIDTH, true));
    expect(landed).toBe(784);
    const editorAfterToggleClamp = row - landed - ASSISTANT_MIN_WIDTH - RESIZE_HANDLE_TOTAL;
    expect(editorAfterToggleClamp).toBe(MIN_EDITOR_WIDTH);
    expect(editorAfterToggleClamp >= MIN_EDITOR_WIDTH).toBe(true);
  });

  it('the re-clamp is CALLED from both toggle paths, pinned from the source text', () => {
    expect(countWidths(layoutPanelsSource, 'const toggleSidebar = () => {')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'const toggleAssistant = () => {')).toBe(1);

    const sidebarToggleAt = layoutPanelsSource.indexOf('const toggleSidebar = () => {');
    const mobileCycleAt = layoutPanelsSource.indexOf('mobileMode.value = nextMobileMode(mobileMode.value);');
    const sidebarToggleDesktopBranch = layoutPanelsSource.slice(sidebarToggleAt, mobileCycleAt);
    expect(sidebarToggleDesktopBranch, 'the desktop branch of the sidebar toggle re-clamps').toContain(
      'reclampPanelWidths();',
    );

    const assistantToggleAt = layoutPanelsSource.indexOf('const toggleAssistant = () => {');
    const assistantToggleBody = layoutPanelsSource.slice(
      assistantToggleAt,
      layoutPanelsSource.indexOf('};', assistantToggleAt),
    );
    expect(assistantToggleBody, 'the assistant toggle re-clamps').toContain('reclampPanelWidths();');

    // Three call sites and 0 more: the boot, the sidebar toggle, the assistant toggle. The resize listener and the two
    // drag steps still run the SAME function, attached once and removed once (the row above this act re-points it).
    expect(countWidths(layoutPanelsSource, 'reclampPanelWidths();')).toBe(3);
  });

  it("the re-clamp still writes 0 storage -- a width the row took away is not the user's choice", () => {
    const reclampAt = layoutPanelsSource.indexOf('const reclampPanelWidths = () => {');
    const reclampBody = layoutPanelsSource.slice(reclampAt, layoutPanelsSource.indexOf('};', reclampAt));
    expect(reclampBody).not.toContain('.write(');
    expect(reclampBody).not.toContain('localStorage');
  });
});

describe('THE CLAMPED-FLOOR DRAG RULE (2026-12-20, option 2c): a phone detour cannot erase a desktop choice', () => {
  it('THE J5 SEQUENCE OF RESULTS 4, run as data on the exported clamps: 500 -> clamp -> scratch -> still 500', () => {
    const stored = 500;
    // 1. A boot at a 412 window: the desktop row answers 0, so the clamp runs on `window.innerWidth` (412 - 266 = 146),
    //    which sits UNDER the 150 floor -- the panel lands at the floor, storage untouched. This is what C5 measured.
    const phoneMax = maxSidebarWidth(412, ASSISTANT_DEFAULT_WIDTH, false);
    expect(phoneMax).toBe(146);
    const phoneLanded = clampDraggedWidth(stored, 0, SIDEBAR_MIN_WIDTH, phoneMax);
    expect(phoneLanded).toBe(SIDEBAR_MIN_WIDTH);
    const shelter = shelteredWidth(stored, phoneLanded, null);
    expect(shelter).toBe(500);

    // 2. The same tab widened to 1280: the ref does NOT grow back (B5 measured it), so the shelter simply stands.
    const widened = clampDraggedWidth(phoneLanded, 0, SIDEBAR_MIN_WIDTH, maxSidebarWidth(1270, 420, false));
    expect(widened).toBe(150);
    expect(shelteredWidth(phoneLanded, widened, shelter)).toBe(500);

    // 3. ONE 1 px drag -- the act that wrote 151 and lost the 500. It starts at the clamp-parked floor and lands inside
    //    the band, so it writes 0 and the remembered 500 stays. RE-POINTED 2026-12-20 (review row 3): the reason it
    //    writes 0 is no longer WHERE it sits but how far it MOVED -- 1 px, under `DRAG_SCRATCH_TOLERANCE`.
    expect(shouldStoreDraggedWidth(151, 150, shelter)).toBe(false);

    // 4. A reload at 1280 reads what storage still holds.
    const fake: PanelWidthStorage = { read: () => '500', write: () => undefined };
    expect(readStoredPanelWidth(fake, SIDEBAR_STORAGE_KEY, SIDEBAR_DEFAULT_WIDTH)).toBe(500);
    expect(clampDraggedWidth(500, 0, SIDEBAR_MIN_WIDTH, maxSidebarWidth(1270, 420, false))).toBe(500);
  });

  it('RE-POINTED 2026-12-20 (review row 3): THE REFINED GUARD BLOCKS A SCRATCH AND NOTHING ELSE -- 4 px, and a real near-floor choice costs ONE drag', () => {
    expect(DRAG_SCRATCH_TOLERANCE).toBe(4);

    // WHAT IS STILL BLOCKED, the half the refinement keeps: a drag that barely moved while a shelter stood. The 1 px
    // scratch of RESULTS 4 J5 (re-taken live as proof 3, storage kept 500), the same scratch the other way, and a drag
    // that lands exactly where it started.
    expect(shouldStoreDraggedWidth(151, 150, 500)).toBe(false);
    expect(shouldStoreDraggedWidth(149, 150, 500)).toBe(false);
    expect(shouldStoreDraggedWidth(150, 150, 500)).toBe(false);
    expect(shouldStoreDraggedWidth(220, 220, 420)).toBe(false);

    // WHAT THE BAND USED TO REFUSE AND NO LONGER REFUSES -- the measured two-pull cost, pinned as the choice it is.
    // `probe_review3.mjs` K1 (150 -> 170, 20 px, storage stayed 500) and `probe_review2.mjs` C9c (assistant 220 -> 230,
    // 10 px, storage stayed 420): both write now, on the drag that makes them.
    expect(shouldStoreDraggedWidth(170, 150, 500)).toBe(true);
    expect(shouldStoreDraggedWidth(230, 220, 420)).toBe(true);
    expect(shouldStoreDraggedWidth(155, 150, 500)).toBe(true); // the 5 px just past the line

    // A real drag writes from any start, near a floor or far from one (K2 170 -> 230, K3 230 -> 170).
    expect(shouldStoreDraggedWidth(350, 150, 500)).toBe(true);
    expect(shouldStoreDraggedWidth(230, 170, 500)).toBe(true);
    expect(shouldStoreDraggedWidth(170, 230, 500)).toBe(true);
    expect(shouldStoreDraggedWidth(160, 500, 500)).toBe(true);

    // OLD TRUTH KEPT, 0 row below pins it: this act replaced `CLAMP_FLOOR_TOLERANCE = 24`, a band measured from each
    // panel's own FLOOR. That rule answered `false` for 174 from 150 and for 244 from 220 and `true` for 175 and 245 --
    // a 1 px scratch and a 20 px choice, and every near-floor choice between them, were the SAME answer.

    // 0 shelter, 0 protection, UNMOVED: a fresh-context near-floor drag writes what it landed on.
    expect(shouldStoreDraggedWidth(151, 150, null)).toBe(true);
    expect(shouldStoreDraggedWidth(170, 150, null)).toBe(true);
    expect(shouldStoreDraggedWidth(420, 420, null)).toBe(true);

    // THE FLOOR LEFT THE SIGNATURE (the fourth argument is gone, and with it the band): both drag ends still hand their
    // floor to the clamp and pass 0 floor here.
    const guardCode = layoutPanelsSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(countWidths(guardCode, 'shouldStoreDraggedWidth(')).toBe(3); // the export + the two drag ends
    expect(
      countWidths(guardCode, 'shouldStoreDraggedWidth(sidebarWidth.value, startWidth, sidebarShelter.value)'),
    ).toBe(1);
    expect(
      countWidths(guardCode, 'shouldStoreDraggedWidth(assistantWidth.value, startWidth, assistantShelter.value)'),
    ).toBe(1);
    expect(countWidths(guardCode, 'CLAMP_FLOOR_TOLERANCE')).toBe(0);
    expect(guardCode).not.toContain('pinnedAtFloor');
  });

  it('both drag ENDS ride the guard, and a write clears the shelter it was standing on', () => {
    expect(countWidths(layoutPanelsSource, 'shouldStoreDraggedWidth(')).toBe(3); // the export + the two drag ends
    expect(countWidths(layoutPanelsSource, 'sidebarShelter.value = null;')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'assistantShelter.value = null;')).toBe(1);
    // The shelter is fed by the re-clamp and by nothing else -- 0 storage key of its own, 0 write.
    expect(countWidths(layoutPanelsSource, 'shelteredWidth(')).toBe(3); // the export + the two re-clamp sites
    expect(countWidths(layoutPanelsSource, 'sidebarShelter = ref<number | null>(null)')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'assistantShelter = ref<number | null>(null)')).toBe(1);
    const shelterKeyAt = layoutPanelsSource.indexOf('sidebarShelter');
    expect(layoutPanelsSource.slice(0, shelterKeyAt)).not.toContain('notenode.shelter');
  });
});

describe('THE THREE LAYOUT FLAGS, STORED (2026-12-20, option 3): open, open, which half', () => {
  it('the three keys are named, spelled once each, and carry this app prefix', () => {
    expect(SIDEBAR_OPEN_STORAGE_KEY).toBe('notenode.sidebarOpen');
    expect(ASSISTANT_OPEN_STORAGE_KEY).toBe('notenode.assistantOpen');
    expect(MOBILE_MODE_STORAGE_KEY).toBe('notenode.mobileMode');
    for (const key of [SIDEBAR_OPEN_STORAGE_KEY, ASSISTANT_OPEN_STORAGE_KEY, MOBILE_MODE_STORAGE_KEY]) {
      expect(key.split('.')[0]).toBe('notenode');
      expect(countWidths(layoutPanelsSource, `'${key}'`), key).toBe(1);
    }
    // 0 `notenode.layoutVersion` key was added: this act has 0 reader for one (the reason is spelled in the file).
    // The word survives in the file ONLY as the dated sentence that records the drop, so the count runs on
    // comment-stripped code -- the same `codeOnly` shape the pointer-swap row above this act uses.
    const flagCode = layoutPanelsSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(countWidths(layoutPanelsSource, 'layoutVersion'), 'the prose naming the drop').toBe(1);
    expect(countWidths(flagCode, 'layoutVersion'), '0 code site of it').toBe(0);
    expect(countWidths(flagCode, 'MIGRATION_MARKER_KEY'), 'this act reaches no migration key').toBe(0);
  });

  it('a flag is the two strings this file writes, and NOTHING else: garbage answers the shipped default', () => {
    expect(parseStoredFlag('true', false)).toBe(true);
    expect(parseStoredFlag('false', true)).toBe(false);
    // The shapes the live probe wrote into these keys (RESULTS 5's namespace is new, so 0 legacy spelling exists).
    expect(parseStoredFlag('yes', false)).toBe(false);
    expect(parseStoredFlag('1', true)).toBe(true);
    expect(parseStoredFlag('0', false)).toBe(false);
    expect(parseStoredFlag('', true)).toBe(true);
    expect(parseStoredFlag(null, true)).toBe(true);
    expect(parseStoredFlag('TRUE', false)).toBe(false);
    expect(parseStoredFlag('on', true)).toBe(true);
    expect(parseStoredFlag(undefined, false)).toBe(false);
    expect(parseStoredFlag(1, false)).toBe(false); // a NUMBER is garbage too: the door is the string, not the coercion
  });

  it('a mode is one of the three this layout renders, and 0 other word survives the read', () => {
    expect(parseStoredMobileMode('tree')).toBe('tree');
    expect(parseStoredMobileMode('editor')).toBe('editor');
    expect(parseStoredMobileMode('assistant')).toBe('assistant');
    for (const garbage of ['yes', '1', '', null, undefined, 'TREE', 'Assistant', 'tree ', 'ai', 'AI', 'half']) {
      expect(parseStoredMobileMode(garbage), String(garbage)).toBe(null);
    }
    // ...and the default the garbage answers is the half this app has always booted on.
    const fake: PanelFlagStorage = { read: () => 'nonsense', write: () => undefined };
    expect(readStoredMobileMode(fake, MOBILE_MODE_STORAGE_KEY, 'tree')).toBe('tree');
    const assistant: PanelFlagStorage = { read: () => 'assistant', write: () => undefined };
    expect(readStoredMobileMode(assistant, MOBILE_MODE_STORAGE_KEY, 'tree')).toBe('assistant');
  });

  it('a `node` run has no storage object, and the flag half answers it without crashing (same shape as the widths)', () => {
    expect(typeof globalThis.localStorage).toBe('undefined');
    expect(browserPanelFlagStorage.read(SIDEBAR_OPEN_STORAGE_KEY)).toBe(null);
    expect(() => browserPanelFlagStorage.write(ASSISTANT_OPEN_STORAGE_KEY, 'true')).not.toThrow();
    expect(readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY, true)).toBe(true);
    expect(readStoredFlag(browserPanelFlagStorage, ASSISTANT_OPEN_STORAGE_KEY, false)).toBe(false);
    expect(readStoredMobileMode(browserPanelFlagStorage, MOBILE_MODE_STORAGE_KEY, 'tree')).toBe('tree');
  });

  it('a browser that REFUSES storage is answered the same way, and a browser that grants it round-trips the exact form', () => {
    const refusing = {
      getItem() {
        throw new Error('storage refused');
      },
      setItem() {
        throw new Error('storage refused');
      },
    };
    Object.defineProperty(globalThis, 'localStorage', { value: refusing, configurable: true, writable: true });
    try {
      expect(browserPanelFlagStorage.read(SIDEBAR_OPEN_STORAGE_KEY)).toBe(null);
      expect(() => browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY, 'false')).not.toThrow();
      expect(readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY, true)).toBe(true);
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }

    // The writer's form and the reader's door are the SAME two strings: a write read back is the flag, not a guess.
    const rows = new Map<string, string>();
    const granting = {
      getItem: (key: string) => (rows.has(key) ? rows.get(key)! : null),
      setItem: (key: string, value: string) => {
        rows.set(key, value);
      },
    };
    Object.defineProperty(globalThis, 'localStorage', { value: granting, configurable: true, writable: true });
    try {
      browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY, String(false));
      browserPanelFlagStorage.write(ASSISTANT_OPEN_STORAGE_KEY, String(true));
      browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, 'assistant');
      expect(rows.get('notenode.sidebarOpen')).toBe('false');
      expect(rows.get('notenode.assistantOpen')).toBe('true');
      expect(readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY, true)).toBe(false);
      expect(readStoredFlag(browserPanelFlagStorage, ASSISTANT_OPEN_STORAGE_KEY, false)).toBe(true);
      expect(readStoredMobileMode(browserPanelFlagStorage, MOBILE_MODE_STORAGE_KEY, 'tree')).toBe('assistant');
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
    expect(typeof globalThis.localStorage).toBe('undefined');
  });

  it('ONE write per toggle / per cycle / per reverse landing -- pinned from the source text (RE-POINTED 2026-12-20, review row 4)', () => {
    expect(countWidths(layoutPanelsSource, 'browserPanelFlagStorage.write(')).toBe(4);
    expect(countWidths(layoutPanelsSource, 'browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY,')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'browserPanelFlagStorage.write(ASSISTANT_OPEN_STORAGE_KEY,')).toBe(1);
    /* RE-POINTED 1 -> 2 (review row 4, the owner's ruling on a STORED HALF VS A VISIBLE HALF): the chip cycle and the
       reverse-transfer landing now BOTH write this key -- 2026-12-20's own pin of 1 is the record of the act that
       wrote 0 there, and `probe_review5.mjs` P6 is the measurement that reversed it. */
    expect(countWidths(layoutPanelsSource, 'browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY,')).toBe(2);
    // The three reads ride the ref initialisers, one per key per page load -- not a watcher, not a render.
    expect(countWidths(layoutPanelsSource, 'readStoredFlag(')).toBe(3); // the export + the two flag refs
    expect(countWidths(layoutPanelsSource, 'readStoredMobileMode(')).toBe(2); // the export + the mode ref
    expect(countWidths(layoutPanelsSource, 'watch(')).toBe(1); // still the ONE reverse wake -- and it now writes the half it lands
    const wakeWatcherAt = layoutPanelsSource.indexOf('() => useTransferStore().editorWakeTick,');
    const watcherBody = layoutPanelsSource.slice(wakeWatcherAt, layoutPanelsSource.indexOf('nextTick(', wakeWatcherAt));

    // OLD TRUTH KEPT: this row used to pin `not.toContain('browserPanelFlagStorage.write(')` -- 0 flag write in the
    // watcher. The ruling reversed it; what the row still guards is the ORDER, and it guards it harder.
    const desktopGuardAt = watcherBody.indexOf('if (!$q.screen.lt.md) return;');
    const echoGuardAt = watcherBody.indexOf("if (mobileMode.value === 'editor') return;");
    const landingAt = watcherBody.indexOf("mobileMode.value = 'editor';");
    const writeAt = watcherBody.indexOf('browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);');
    const wakeDefAt = watcherBody.indexOf('const wakeTheEditorHalf = () => {');
    for (const at of [desktopGuardAt, echoGuardAt, landingAt, writeAt, wakeDefAt])
      expect(at, 'present in the watcher').toBeGreaterThan(-1);
    // 0 desktop write: the mobile guard still stands FIRST, ahead of the landing and of the write.
    expect(desktopGuardAt).toBeLessThan(landingAt);
    expect(echoGuardAt).toBeLessThan(writeAt);
    expect(landingAt).toBeLessThan(writeAt);
    // The wake is still deferred and 0 wake fires inline: the write sits BEFORE the wake's own definition, and the
    // definition sits before the `nextTick(` this slice ends at.
    expect(writeAt).toBeLessThan(wakeDefAt);
    expect(watcherBody).toContain('useTransferStore().wakeEditor();');
    expect(layoutPanelsSource.slice(wakeWatcherAt, wakeWatcherAt + watcherBody.length + 30)).toContain(
      'nextTick(wakeTheEditorHalf);',
    );
    // 0 desktop flag write anywhere in the file: the sidebar write stands in the desktop toggle branch alone.
    expect(countWidths(layoutPanelsSource, 'browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY, String(')).toBe(1);
  });
});

describe('THE DESKTOP FLAG GOVERNS THE DESKTOP HALF ONLY (2026-12-20, review row 2): the phone drawer inherits 0 flag', () => {
  /* WHAT THIS ROW CAN PROVE, said the way `MobileLayout.test.ts` says it: no mount, no pixels -- a `node` harness reads
     MARKUP. The pixels are the live re-take in the scratch proof beside this commit (seed `notenode.sidebarOpen='false'`,
     boot 412: the tree drawer VISIBLE, the chip cycle normal, a reload stays fine; then boot 1280: the sidebar honors
     `false` exactly as it did). The measurement that opened the row is `nn_review_layout_20261220/probe_review2.mjs`
     H5a / H5b / H5d -- a seeded `false` drew a 0 px tree at 412 and 0 press below 1024 could bring it back. */
  const templateOf = (source: string): string =>
    source.slice(source.indexOf('<template>'), source.indexOf('</template>'));
  const markupOf = (source: string): string => templateOf(source).replace(/<!--[\s\S]*?-->/g, '');
  const mobileMarkup = markupOf(mobileLayoutSource);
  const desktopMarkup = markupOf(desktopLayoutSource);

  it('THE MOBILE TREE DRAWER RIDES THE MODE CHIP AND 0 FLAG: the gate that leaked is gone from what the file renders', () => {
    const treeWrapperAt = mobileMarkup.indexOf('<div v-show="mobileMode === \'tree\'" class="col-12">');
    expect(treeWrapperAt, 'the chip still gates the tree half').toBeGreaterThan(-1);
    // THE GATE THAT WAS THERE, gone from the RENDERED markup (it survives in the component's own dated comment, which
    // is why these counts run on comment-stripped markup -- the `MobileLayout.test.ts` lesson, G50).
    expect(countWidths(mobileMarkup, 'v-show="showSidebar"')).toBe(0);
    expect(countWidths(mobileMarkup, 'showSidebar'), 'this half reads the desktop flag NOWHERE').toBe(0);
    // The drawer is still there, ungated, inside the wrapper the chip gates -- one drawer, one gate.
    expect(countWidths(mobileMarkup, 'class="q-pa-sm scroll"'), 'the drawer itself is rendered, not gated').toBe(1);
    expect(mobileMarkup.slice(treeWrapperAt, treeWrapperAt + 120)).toContain('<div class="q-pa-sm scroll"');
    // The other two halves stand as they were: the editor and the assistant wrappers, and 0 `showAssistant` either.
    expect(countWidths(mobileMarkup, 'v-show="mobileMode')).toBe(3);
    expect(countWidths(mobileMarkup, 'showAssistant')).toBe(0);
  });

  it('THE FLAG ITSELF IS UNMOVED, AND THE DESKTOP HALF STILL GATES ITS SIDEBAR AND ITS HANDLE ON IT', () => {
    expect(countWidths(layoutPanelsSource, 'const showSidebar = ref(')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'showSidebar.value = !showSidebar.value;')).toBe(1);
    expect(countWidths(desktopMarkup, 'v-show="showSidebar"'), 'the sidebar div and its handle, unchanged').toBe(2);
    // 0 new storage key and 0 renamed one: the flag this act narrowed is still the same `notenode.sidebarOpen`.
    expect(countWidths(layoutPanelsSource, "'notenode.sidebarOpen'")).toBe(1);
  });

  it('THE TOGGLE BEHAVIOR THAT STANDS: desktop writes the flag, mobile cycles the chip and touches 0 flag', () => {
    const sidebarToggleAt = layoutPanelsSource.indexOf('const toggleSidebar = () => {');
    const mobileCycleAt = layoutPanelsSource.indexOf('mobileMode.value = nextMobileMode(mobileMode.value);');
    const desktopBranch = layoutPanelsSource.slice(sidebarToggleAt, mobileCycleAt);
    expect(countWidths(desktopBranch, 'showSidebar.value = !showSidebar.value;')).toBe(1);
    expect(countWidths(desktopBranch, 'browserPanelFlagStorage.write(SIDEBAR_OPEN_STORAGE_KEY,')).toBe(1);
    expect(countWidths(desktopBranch, 'reclampPanelWidths();')).toBe(1);
    // The mobile branch of the SAME handler -- a chip write and the mode flag write, and 0 touch of the open flag.
    const mobileBranch = layoutPanelsSource.slice(
      mobileCycleAt,
      layoutPanelsSource.indexOf('/* THE TRANSFER WAKE', mobileCycleAt),
    );
    expect(countWidths(mobileBranch, 'showSidebar')).toBe(0);
    expect(countWidths(mobileBranch, 'browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY,')).toBe(1);
  });
});

describe('RESTORE, THEN CLAMP -- and 0 WAKE ON A RESTORE (2026-12-20, option 3 with option 2b)', () => {
  it('THE FLAGS LAND BEFORE THE WIDTHS AND BEFORE THE CLAMP, pinned as source order', () => {
    const sidebarFlagAt = layoutPanelsSource.indexOf(
      'readStoredFlag(browserPanelFlagStorage, SIDEBAR_OPEN_STORAGE_KEY',
    );
    const assistantFlagAt = layoutPanelsSource.indexOf(
      'readStoredFlag(browserPanelFlagStorage, ASSISTANT_OPEN_STORAGE_KEY',
    );
    const modeAt = layoutPanelsSource.indexOf('readStoredMobileMode(browserPanelFlagStorage, MOBILE_MODE_STORAGE_KEY');
    const sidebarWidthAt = layoutPanelsSource.indexOf(
      'readStoredPanelWidth(browserPanelWidthStorage, SIDEBAR_STORAGE_KEY',
    );
    const assistantWidthAt = layoutPanelsSource.indexOf(
      'readStoredPanelWidth(browserPanelWidthStorage, ASSISTANT_STORAGE_KEY',
    );
    const bootClampAt = layoutPanelsSource.indexOf('reclampPanelWidths();');

    for (const at of [sidebarFlagAt, assistantFlagAt, modeAt]) expect(at, 'read at setup').toBeGreaterThan(-1);
    for (const at of [sidebarFlagAt, assistantFlagAt, modeAt]) {
      expect(at, 'before both width reads').toBeLessThan(sidebarWidthAt);
      expect(at, 'before the boot re-clamp').toBeLessThan(bootClampAt);
    }
    expect(sidebarWidthAt).toBeLessThan(assistantWidthAt);
    expect(assistantWidthAt).toBeLessThan(bootClampAt);
  });

  it('THE RESTORED ARRANGEMENT IS CLAMPED, not trusted: stored max sidebar + assistantOpen true lands sane at 1024', () => {
    // RESULTS 6 P's seed, and the window RESULTS 1 reads it at: a 1024 window carries a 1014 px row.
    const row = 1014;
    const storedSidebar = 1004; // what the clamp allowed at 1280 while the assistant was closed
    const storedAssistant = ASSISTANT_DEFAULT_WIDTH;
    const assistantOpen = true; // the flag option 3 stores, read at setup and therefore ALREADY true at this clamp

    const sidebarLanded = clampDraggedWidth(
      storedSidebar,
      0,
      SIDEBAR_MIN_WIDTH,
      maxSidebarWidth(row, storedAssistant, assistantOpen),
    );
    const assistantLanded = clampDraggedWidth(
      storedAssistant,
      0,
      ASSISTANT_MIN_WIDTH,
      maxAssistantWidth(row, sidebarLanded, true),
    );
    // The two clamps in the order `reclampPanelWidths` runs them: sidebar first, then the assistant charging the
    // sidebar it just landed on.
    expect(sidebarLanded).toBe(328);
    expect(assistantLanded).toBe(420);
    const editor = row - sidebarLanded - assistantLanded - RESIZE_HANDLE_TOTAL;
    expect(editor).toBe(MIN_EDITOR_WIDTH);
    expect(editor >= MIN_EDITOR_WIDTH).toBe(true);
    // The boot clamp needs 0 new rule for a restored arrangement -- it refuses the over-subscription it already
    // refuses on a resize. Left UNCLAMPED on this 1014 row, a stored 1004 + a 420 assistant over-subscribes it by 426 px;
    // the same seed on the 1270 row of RESULTS 6 P (probe 6, a 1280 window) is the measured 30 px editor.
    expect(row - storedSidebar - storedAssistant - RESIZE_HANDLE_TOTAL).toBe(-426);
    expect(1270 - storedSidebar - ASSISTANT_MIN_WIDTH - RESIZE_HANDLE_TOTAL).toBe(30);
  });

  it('A RESTORED MODE FIRES 0 WAKE: the wake lives in the chip cycle, and a restore never walks that path', () => {
    // The mode ref is a storage read and nothing else -- 0 wake, 0 nextTick, 0 handler reached, 0 flag write of its own.
    const modeRefAt = layoutPanelsSource.indexOf('const mobileMode = ref<MobileMode>(');
    const modeRefLine = layoutPanelsSource.slice(modeRefAt, layoutPanelsSource.indexOf('\n', modeRefAt));
    expect(modeRefLine).toContain('readStoredMobileMode(');
    expect(modeRefLine).not.toContain('wake');
    expect(modeRefLine).not.toContain('nextTick');
    expect(modeRefLine).not.toContain('toggleSidebar');
    expect(
      modeRefLine,
      'a restore READS the key and writes 0 -- the handle appears as the reader and nowhere else',
    ).not.toContain('.write(');

    // THE WAKE STANDS UNMOVED and is reached only from the cycle: one forward wake, one reverse wake, both deferred,
    // and the forward one sits AFTER the cycle write it follows.
    expect(countWidths(layoutPanelsSource, 'useTransferStore().wake();')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'useTransferStore().wakeEditor();')).toBe(1);
    expect(countWidths(layoutPanelsSource, 'nextTick(')).toBe(2);
    const cycleAt = layoutPanelsSource.indexOf('mobileMode.value = nextMobileMode(mobileMode.value);');
    const wakeGateAt = layoutPanelsSource.indexOf("if (mobileMode.value === 'assistant')");
    expect(cycleAt).toBeGreaterThan(-1);
    expect(wakeGateAt).toBeGreaterThan(cycleAt);
    // The flag write added to that cycle sits between the cycle and the wake gate -- one press, one write, one wake.
    const modeWriteAt = layoutPanelsSource.indexOf(
      'browserPanelFlagStorage.write(MOBILE_MODE_STORAGE_KEY, mobileMode.value);',
    );
    expect(modeWriteAt).toBeGreaterThan(cycleAt);
    expect(modeWriteAt).toBeLessThan(wakeGateAt);
    // 0 timer, 0 poll, 0 observer still answers 0 in this file (the row that pinned it stands unmoved).
    expect(countWidths(layoutPanelsSource, 'setTimeout(')).toBe(0);
    expect(countWidths(layoutPanelsSource, 'setInterval(')).toBe(0);
  });
});
