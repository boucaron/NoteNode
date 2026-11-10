import { describe, it, expect } from 'vitest';

import {
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MIN_WIDTH,
  FONT_DEFAULT_SIZE,
  FONT_MIN_SIZE,
  FONT_STEP,
  nextMobileMode,
  modeLabelFor,
  clampSidebarWidth,
  increaseFontSize,
  decreaseFontSize,
  PREFERS_DARK_QUERY,
  prefersDarkAtBoot,
  type MobileMode,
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
    expect(layoutPanelsSource).toContain("document.addEventListener('mousemove', onResize)");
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
    expect(layoutPanelsSource).toContain("import { computed, onMounted, onUnmounted, ref } from 'vue';");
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
