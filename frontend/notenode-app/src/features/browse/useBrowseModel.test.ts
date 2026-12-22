import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { computed, reactive, ref, toRaw } from 'vue';

import { useBrowseModel, type BrowseModelDeps } from './useBrowseModel';
import { useUserStore } from '../../stores/userStore';
import type { Note } from '../../models/Note';
import type { MenuGroup } from '../../models/MenuModel';
import type { SuggestionItem } from '../../models/SuggestionItem';

// Vite `?raw` imports (the pattern src/api/client.test.ts set in P4.0e): which file declares which ref is a claim
// about source text, and only source text answers it.
import browseSource from '../../views/BrowseView.vue?raw';
import modelSource from './useBrowseModel?raw';
/* `P4.collapse-2h` (docs/P4-PLAN.md sec E.1): the view's setup BODY - the facade call, the `reactive` view built
   from it, the seven-name destructuring and the wiring call - left `BrowseView.vue` for the composition, the composer
   calls and the dialog views for the dialog half. Every CALL-shaped slice and DESTRUCTURED-name count below reads the
   file that owns that code now; the view-side 0-pins stay, because "the view is empty of it" is only a fact once the
   file the script moved into is empty of it too. */
import compositionSource from './useBrowseComposition?raw';
import dialogViewsSource from './useBrowseDialogViews?raw';
// 2026-10-26 (the chrome seam): the file the facade CALL and the seven-name destructure of its raw return moved
// into. The slices below follow the code.
import chromeWiringSource from './useBrowseChromeWiring?raw';
// Re-pointed by P4.collapse-2f (decision D-17): the About pair and the network-error pair are bound in
// src/components/BrowseOtherDialogs.vue now, counted on its `<template>` slice with the `model.` spelling - that
// component is fed a 14-member view of its OWN, not this facade's 17 (G50: its header names both pairs).
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';

/*
 * P4.collapse-2b (docs/P4-PLAN.md sec E.1 "final, parts 2b+") - the Browse MODEL facade, driven.
 *
 * Why this file exists: a move of this shape is invisible to every gate. Typecheck, lint, build, format:check and
 * the backend capture pair all stay green if the About copy, the optional argument of the network-error opener or
 * the single column of the notes table breaks on the way. So the BEHAVIOUR is pinned here by calling the real
 * composable against the real Pinia store, and the SHAPE of the move is pinned from the source text of both files.
 *
 * What moved, and which pin holds each one:
 *  - the About pair (`user` + the visibility ref + `showAboutDialog`), moved AS-IS. The copy renders
 *    `firstname lastname (login)` out of `src/stores/userStore.ts`. Nothing wrote that store when this file was
 *    written - candidate **D-16**, recorded here rather than fixed (D18: a fix never rides inside a refactor
 *    commit) - and the identity read landed 2026-10-25 in `src/router/index.ts` (docs/P5-PLAN.md section 0), which
 *    is what the pin further down ("the model owns no lifecycle hook and no request") measures. The rendering is
 *    pinned out of whatever the store holds, empty included - what a failed identity read, or a backend answer of
 *    four empty strings, looks like.
 *  - the network-error trio: the two refs `src/features/browse/useBrowseTreeWiring.ts` writes in its two `catch`
 *    blocks, plus the opener with its OPTIONAL argument - the shipped `onNodeSelect` catch writes the copy itself
 *    and then calls the opener with nothing, which is what shows the dialog without overwriting that copy.
 *  - `noteColumns`: the ONE column array BOTH layouts render (`:note-columns`), its never-rendered commented-out
 *    `createDate` column travelling with it unrendered (D18 + G41).
 *
 * GOTCHA **G50** governs every count below: both files' header comments NAME the very things these tests look for.
 * Needles are therefore declaration-shaped or import-shaped, counts are taken with `split` (G48: a literal carrying
 * `$` `(` `)` matches nothing when built into a `RegExp`), and the composable's own CODE is sliced off its header
 * before it is counted.
 *
 * `P4.collapse-2c` made the facade TAKE deps, so the test hands it stand-ins for the three composables the view
 * really calls (sec 4 pins the identity that makes that honest: the facade returns THE OBJECTS IT WAS GIVEN, so in the
 * app it returns `useSearch`'s own ref); the `reactive()` wrapper decision D26 names is built in the view, and the
 * wrapper tests extend to the chrome's names because `model.searchQuery = $event` in `BrowseChrome.vue` rests on
 * exactly that write-through. RUNG (G46): this composes the wrapper and mounts nothing - no component-mounting harness
 * exists in this project - so the mounted-and-reacting half rests on the browser check each step asked for before its
 * commit.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** The composable's CODE only - its header quotes the members it owns (G50), so the header is sliced off. */
const modelBody = modelSource.slice(modelSource.indexOf('export function useBrowseModel'));

/** `P4.collapse-2g`: the view's setup return block - where G39's `TS18004` fired when a name was dropped - is gone,
 *  because `<script setup>` hands every top-level binding to the template by itself. What is read now is (a) the
 *  `<script setup>` body, for the count that the block is really gone, and (b) the view's own `<template>` block,
 *  which is where a name has to prove it is still a binding (G50: the comments name the same members, the markup
 *  does not). */
const scriptTagAt = browseSource.indexOf('<script setup lang="ts">');
const browseScript = browseSource.slice(scriptTagAt, browseSource.indexOf('\n</script>', scriptTagAt));
const browseTemplate = browseSource.slice(
  browseSource.indexOf('<template>'),
  browseSource.indexOf('</template>', browseSource.indexOf('<template>')),
);

/** The CALL, sliced out of the file that makes it (the comments in both files name the same members, G50). Since
 *  `P4.collapse-2c` the call takes an argument, so it is sliced from its own opening line to its own closing `});`;
 *  `2h` and the 2026-10-26 chrome seam moved the call - and with it this slice - out of the view. */
const modelCall = chromeWiringSource.slice(
  chromeWiringSource.indexOf('const browseModel = useBrowseModel({'),
  chromeWiringSource.indexOf('});', chromeWiringSource.indexOf('const browseModel = useBrowseModel({')),
);

/** The destructuring of the seven names - read out of the raw facade, not out of the `reactive` view (destructuring
 *  a reactive object hands out unwrapped values). It sits inside a function body, so prettier indents it four spaces
 *  and the start needle carries that indentation: a two-space spelling answers -1 here, and `slice(-1, ...)` is the
 *  G52 trap this file records. */
const modelDestructure = chromeWiringSource.slice(
  chromeWiringSource.indexOf('const {\n    user,\n'),
  chromeWiringSource.indexOf('} = browseModel;', chromeWiringSource.indexOf('const {\n    user,\n')),
);

/** The renderer's markup only, for the same reason (G50). */
const otherTemplate = otherDialogsSource.slice(
  otherDialogsSource.indexOf('<template>'),
  otherDialogsSource.indexOf('</template>'),
);

const noteRow = (id = 'n-1'): Note => ({
  id,
  title: `Title of ${id}`,
  content: 'body',
  parentNotenodeId: 'root-1',
  createDate: '2026-10-20T00:00:00.000Z',
  active: true,
  revision: 0,
});

let log: Mock;
let deps: BrowseModelDeps;
let model: ReturnType<typeof useBrowseModel>;

/* The chrome's ten names, as `P4.collapse-2c` hands them in: stand-ins for what `useLayoutPanels`, `useMenu` and
   `useSearch` own, because the facade must be driven on its own (this project mounts nothing, G46). The identity pins
   in sec 4 make a stand-in an honest proof of the shipped wiring: the facade hands back THE VERY objects it was
   given. */
const chromeDeps = (): BrowseModelDeps => ({
  mobileMenuOpen: ref(false),
  toggleSidebar: vi.fn(),
  modeLabel: computed(() => 'Desktop'),
  toggleAssistant: vi.fn(),
  modelItems: ref<MenuGroup[]>([]),
  searchQuery: ref(''),
  filteredSuggestions: ref<SuggestionItem[]>([]),
  getIcon: () => 'folder',
  onAutocompleteSearch: async () => {},
  onAutocompleteSelect: async () => {},
});

beforeEach(() => {
  setActivePinia(createPinia());
  log = vi.spyOn(console, 'log').mockImplementation(() => {});
  deps = chromeDeps();
  model = useBrowseModel(deps);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * 1. The About pair - moved AS-IS, empty user included (candidate D-16 answered 2026-10-25 in
 *    `src/router/index.ts`; this file measures the rendering only).
 * ------------------------------------------------------------------ */

describe('the About pair (user / aboutDialogVisible / showAboutDialog)', () => {
  it('starts closed and silent, the way the view shipped it', () => {
    expect(model.user.value).toBe('');
    expect(model.aboutDialogVisible.value).toBe(false);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): the opener's 'showAboutDialog' log
     left `./useBrowseModel.ts`, so the log pin is an absence pin; the copy read and the dialog open stand pinned. */
  it('the opener writes the shipped copy out of the user store and opens the dialog (old truth: it also logged its name)', () => {
    model.showAboutDialog();

    expect(log).not.toHaveBeenCalledWith('showAboutDialog');
    // A store this test never fills renders as two spaces and a pair of parentheses, and that is a REAL case: the
    // identity read the router guard makes may fail (no session, a refusal, a network failure) or answer four empty
    // strings (what an account with no profile gets). Whether a signed-in account shows a name is a browser reading.
    expect(model.user.value).toBe('  ()');
    expect(model.aboutDialogVisible.value).toBe(true);
  });

  it('the copy is the store shape: fill the store through Pinia and the same line renders the name', () => {
    const userStore = useUserStore();
    // Written as plain state on purpose: the store action has a call site now (the router guard, 2026-10-25, pinned in
    // `src/router/index.test.ts`), and calling it here would measure the guard from a harness that mounts nothing (G46)
    // rather than what the facade renders out of whatever the store holds.
    userStore.firstname = 'Ada';
    userStore.lastname = 'Lovelace';
    userStore.login = 'ada';

    model.showAboutDialog();

    expect(model.user.value).toBe('Ada Lovelace (ada)');
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): the facade's log count moved 1 -> 0 with the
     strip; the view always answered 0. The COPY travel halves below stand unmoved. */
  it('the copy travelled verbatim and no log line is left in facade or view', () => {
    expect(count(modelBody, "console.log('showAboutDialog');")).toBe(0);
    expect(count(browseSource, "console.log('showAboutDialog');")).toBe(0);
    expect(count(modelBody, 'user.value = `${userStore.firstname}')).toBe(1);
    expect(count(browseSource, 'user.value = `${userStore.firstname}')).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * 2. The network-error trio - the shape both of the tree wiring's catch blocks are written against.
 * ------------------------------------------------------------------ */

describe('the network-error trio (the two refs + the opener)', () => {
  it('starts closed, with an empty message', () => {
    expect(model.networkErrorDialogVisible.value).toBe(false);
    expect(model.networkErrorDialogMessage.value).toBe('');
  });

  it('an argument writes the copy and opens', () => {
    model.showNetworkErrorDialog('Failed to load notes for node root-1');

    expect(model.networkErrorDialogMessage.value).toBe('Failed to load notes for node root-1');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('NO argument opens without overwriting a copy the caller wrote first - the shipped onNodeSelect catch', () => {
    model.networkErrorDialogMessage.value = 'URL = /api/notenodes/active, error = Error: boom';

    model.showNetworkErrorDialog();

    expect(model.networkErrorDialogMessage.value).toBe('URL = /api/notenodes/active, error = Error: boom');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('the guard is truthiness, not presence: an empty argument leaves the copy alone', () => {
    model.showNetworkErrorDialog('first copy');
    model.showNetworkErrorDialog('');

    expect(model.networkErrorDialogMessage.value).toBe('first copy');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('the opener is passed as the handler it is: a thunk twice, the name itself three times', () => {
    /* Two composers are handed the opener DIRECTLY (`showNetworkError: showNetworkErrorDialog`), the editor and the
       attachments half take the deferred thunk spelling; both forms predate this step. The totals: 3 direct hand-offs
       in the dialog half - its two composer calls plus `src/features/move/useMoveFolderDialog.ts`, a third owner added
       2026-10-30 (docs/P5-PLAN.md sec 2 item 26) - and 2 thunks split 1 + 1, one per owner of a deferred dep: the
       editor's in the composition, the attachments' in the dialog half. The view answers 0 for all three needles. */
    expect(count(dialogViewsSource, 'showNetworkError: showNetworkErrorDialog')).toBe(3);
    expect(count(compositionSource, 'showNetworkError: (msg) => showNetworkErrorDialog(msg),')).toBe(1);
    expect(count(dialogViewsSource, 'showNetworkError: (msg) => showNetworkErrorDialog(msg),')).toBe(1);
    expect(
      count(compositionSource, 'showNetworkError: (msg) => showNetworkErrorDialog(msg),') +
        count(dialogViewsSource, 'showNetworkError: (msg) => showNetworkErrorDialog(msg),'),
      'the split total',
    ).toBe(2);
    for (const source of [browseSource, compositionSource]) {
      expect(count(source, 'showNetworkError: showNetworkErrorDialog'), 'the direct hand-off').toBe(0);
    }
    expect(count(compositionSource, 'showAbout: () => showAboutDialog(),')).toBe(1);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'showAbout: () => showAboutDialog(),'), 'the About thunk').toBe(0);
    }
  });
});

/* ------------------------------------------------------------------ *
 * 3. noteColumns - ONE array, TWO layouts (the tree's second copy closed D-1 in P4.4).
 * ------------------------------------------------------------------ */

describe('noteColumns (the notes table the two layouts render)', () => {
  it('exactly ONE column - the commented-out createDate column travelled with it, unrendered', () => {
    const columns = model.noteColumns.value;

    expect(columns).toHaveLength(1);
    // The commented-out half is the shipped shape, moved not cleaned (D18 + G41); it renders nothing, so it is
    // pinned as TEXT.
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of `name: 'createDate',` IN THE MODEL BODY is OUT -
       its only match is the commented-out column, so that assertion tested wording. The behavior half stands in this
       same `it`: length 1 here, the column named 'title' below. The 0 for the same needle in `BrowseView.vue`, on the
       line beside this one, is the moved-not-cleaned claim, and the commented-out column itself stands untouched. */
    expect(count(browseSource, "name: 'createDate',")).toBe(0);
  });

  it('the one column, as data: name, label, align literal, NO sortable key, and field reading the row title', () => {
    const column = model.noteColumns.value[0]!;

    expect(column.name).toBe('title');
    // The label is a VALUE read in `en` (the suite runs in `en`, `src/i18n/locale.ts`), and since `R8.3` group B
    // (2026-11-07) the word comes from the REUSED `common.title.label` row rather than being spelled here. Pinning
    // the value the table draws, not the source text that asks for it, is the point.
    expect(column.label).toBe('Title');
    expect(column.align).toBe('left');
    // RE-POINTED 2026-10-29 (P5.10): `sortable: true` left this column when the notes table began asking the backend
    // for one page at a time - with `:rows-number` set Quasar neither slices nor sorts what it is handed, and
    // `backend/.../web/Paging.java` drops a caller's sort, so an arrow would change nothing.
    expect(column.sortable).toBeUndefined();
    expect(typeof column.field).toBe('function');
    expect((column.field as (row: Note) => string)(noteRow())).toBe('Title of n-1');
  });

  it('the view hands the SAME array to both layouts (two bindings, no second copy)', () => {
    expect(count(browseSource, ':note-columns="noteColumns"')).toBe(2);
  });
});

/* ------------------------------------------------------------------ *
 * 4. The facade shape: what the view no longer owns, and what the model still does not own.
 * ------------------------------------------------------------------ */

describe('the shape of the move (G50: declaration-shaped and import-shaped needles)', () => {
  it('the chrome wiring imports the model exactly once and calls it exactly once; the composition and the view do neither', () => {
    /* The claim: exactly one import, exactly one call, one `reactive` view, one prop handed to the chrome, all in
       `./useBrowseChromeWiring.ts` (2026-10-26), and 0 in the composition, the dialog half and the view. Each
       import-shaped needle is spelled at its own file's relative depth (`P4.collapse-2h`). */
    expect(count(chromeWiringSource, "from './useBrowseModel'")).toBe(1);
    expect(count(compositionSource, "from './useBrowseModel'")).toBe(0);
    for (const source of [browseSource, dialogViewsSource, compositionSource]) {
      expect(count(source, "from '../features/browse/useBrowseModel'"), 'the old spelling').toBe(0);
      expect(count(source, "from './useBrowseModel'"), 'the new spelling').toBe(0);
    }
    // `P4.collapse-2c`: the call takes an argument now, hence the `useBrowseModel({` needle and the 0 on the
    // no-argument spelling.
    expect(count(chromeWiringSource, 'const browseModel = useBrowseModel({')).toBe(1);
    expect(count(compositionSource, 'const browseModel = useBrowseModel({')).toBe(0);
    expect(count(browseSource, 'const browseModel = useBrowseModel({')).toBe(0);
    expect(count(compositionSource, '} = useBrowseModel();')).toBe(0);
    expect(count(browseSource, '} = useBrowseModel();')).toBe(0);
    expect(count(chromeWiringSource, 'const model = reactive(browseModel);')).toBe(1);
    expect(count(compositionSource, 'const model = reactive(browseModel);')).toBe(0);
    expect(count(browseSource, 'const model = reactive(browseModel);')).toBe(0);
    expect(count(browseSource, '<BrowseChrome :model="model" />')).toBe(1);
  });

  it('the view owns NO state of its own any more: five state-holders left it, and the model declares exactly those five (four refs and one computed since `R8.3` group B)', () => {
    /* G50, and how it was answered here: a comment INSIDE the facade's return block once spelled the very needles this
       test counts, so the counted body carried its own measurement and the counts read 11 and 5 instead of 10 and 4.
       The NEEDLE is the claim: it stands exactly as written, and the facade's comment moved to name the test instead
       of quoting its needles. */
    // Both spellings are counted: the typed one (`ref<QTableColumn[]>([`) does not match the bare `ref(` needle, and
    // the two files the view's script moved into answer 0 for both - "no ref in the view" is only a fact once the file
    // the code moved into is empty of it too.
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, '= ref('), 'the bare ref').toBe(0);
      expect(count(source, '= ref<'), 'the typed ref').toBe(0);
    }
    expect(count(modelBody, '= ref(')).toBe(4);
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B, the owner's "Do the whole thing"): the typed needle answers 0 because the
       notes table's column array became a `computed` - a header asked from the dictionary cannot be built once at
       creation time. Nothing was deleted: the old needle is pinned GONE at 0, the same array is pinned as its computed
       needle at 1 below, `= ref(` above still answers 4 (the typed `ref<` never matched that bare needle), and five
       state-holders are still five. */
    expect(count(modelBody, '= ref<QTableColumn[]>(')).toBe(0);
    expect(count(modelBody, '= computed<QTableColumn[]>(() => [')).toBe(1);

    // Five declared, five moved, none added, and none of them a copy of a store or of another composable's state -
    // the "no new refs" half of decision D26 measured instead of claimed.
    for (const declaration of [
      "const user = ref('');",
      'const aboutDialogVisible = ref(false);',
      'const networkErrorDialogVisible = ref(false);',
      "const networkErrorDialogMessage = ref('');",
      /* The fifth state-holder's declaration, re-pointed in the same act: its spelling is the `computed` above now,
         and the ref spelling it pinned before is counted GONE in the facade right after the loop. */
      'const noteColumns = computed<QTableColumn[]>(() => [',
    ]) {
      for (const source of [browseSource, compositionSource, dialogViewsSource]) {
        expect(count(source, declaration), declaration).toBe(0);
      }
      expect(count(modelBody, declaration), declaration).toBe(1);
    }
    // The pre-`R8.3` spelling, pinned GONE in the facade (re-point, not delete).
    for (const old of ['const noteColumns = ref<QTableColumn[]>([', '= ref<']) {
      expect(count(modelBody, old), old).toBe(0);
    }
  });

  it('neither the view nor the two files its setup moved into declares either of the two handlers', () => {
    for (const handler of ['const showAboutDialog = () => {', 'const showNetworkErrorDialog = (msg?: string) => {']) {
      for (const source of [browseSource, compositionSource, dialogViewsSource]) {
        expect(count(source, handler), handler).toBe(0);
      }
      expect(count(modelBody, handler), handler).toBe(1);
    }
  });

  it('the three imports travelled with the things they typed (the store, the column type, the note model)', () => {
    // G50 / G54: the needles are spelled at each file's own DEPTH (`2h` put the composition in `features/browse/`, so
    // `../../` there). The claim: the three typed imports stayed with the facade and moved into NEITHER new file - and
    // the dialog half's own `Note` / `AppTreeNode` type imports (typed deps, not state) are pinned below, so this is
    // not "the new files import no model".
    for (const needle of [
      "from '../stores/userStore'",
      "from '../../stores/userStore'",
      'import type { QTableColumn }',
      "from '../models/Note'",
      "from '../../models/Note'",
    ]) {
      for (const source of [browseSource, compositionSource]) {
        expect(count(source, needle), needle).toBe(0);
      }
    }
    expect(count(modelSource, "import { useUserStore } from '../../stores/userStore';")).toBe(1);
    expect(count(modelSource, "import type { QTableColumn } from 'quasar';")).toBe(1);
    expect(count(modelSource, "import type { Note } from '../../models/Note';")).toBe(1);
    // The dialog half types its deps off the owners (`ReturnType<typeof useTreeStore>` and friends) and imports the
    // two models it hands on as TYPES only - a typed dep is not a second source of state (D26 rule 2).
    expect(count(dialogViewsSource, 'import type { Note }')).toBe(1);
    expect(count(dialogViewsSource, 'import type { AppTreeNode }')).toBe(1);
    expect(count(dialogViewsSource, 'QTableColumn')).toBe(0);
    expect(count(dialogViewsSource, 'userStore')).toBe(0);
  });

  it("the destructuring names all seven members, and the five names the setup block used to list are bound in the view's own template (G39)", () => {
    for (const name of [
      'user,',
      'aboutDialogVisible,',
      'showAboutDialog,',
      'networkErrorDialogVisible,',
      'networkErrorDialogMessage,',
      'showNetworkErrorDialog,',
      'noteColumns,',
    ]) {
      expect(count(modelDestructure, name), name).toBe(1);
    }

    // The seven come out of `browseModel`, the RAW facade - never out of the `reactive` view, whose property access
    // unwraps and would hand the destructure a plain value instead of a ref. The chrome wiring owns the destructure
    // since 2026-10-26 (`2h` moved it out of the view) and names all seven exactly once each.
    expect(count(chromeWiringSource, '} = browseModel;')).toBe(1);
    expect(count(compositionSource, '} = browseModel;')).toBe(0);
    expect(count(browseSource, '} = browseModel;')).toBe(0);
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, '} = model;'), 'the reactive view is never destructured').toBe(0);
    }

    /* `P4.collapse-2g`: no returned object is left to read these five names out of, and `<script setup>` makes a
       top-level binding a template binding, so the claim is pinned twice - where the name is destructured (above) and
       where the template reads it - with the block itself pinned ABSENT. That absence is what keeps G39's `TS18004`
       from being able to fire in this file. */
    expect(count(browseScript, 'return {'), 'return {').toBe(0);
    expect(count(browseSource, 'export default defineComponent({'), 'export default defineComponent({').toBe(0);
    /* `P4.collapse-2f`: the About pair is still bound to AboutDialog and the network-error pair to
       NetworkErrorDialog, in src/components/BrowseOtherDialogs.vue now and spelled `model.x` because that component is
       fed ONE prop (D25 shape B, ruling D-17). The VIEW still destructures all seven (above) and hands them over
       through `otherDialogModel`; `noteColumns` is the one member still bound in THIS markup, twice, because one array
       serves both tables. */
    expect(count(browseTemplate, '<AboutDialog v-model="aboutDialogVisible" :user="user" />'), 'user').toBe(0);
    expect(
      count(browseTemplate, 'v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage"'),
      'the network-error pair',
    ).toBe(0);
    expect(count(otherTemplate, '<AboutDialog v-model="model.aboutDialogVisible" :user="model.user" />'), 'user').toBe(
      1,
    );
    expect(
      count(otherTemplate, 'v-model="model.networkErrorDialogVisible" :message="model.networkErrorDialogMessage"'),
      'the network-error pair',
    ).toBe(1);
    expect(count(browseTemplate, ':note-columns="noteColumns"'), 'noteColumns').toBe(2);
  });

  it('the template is untouched: the same two dialog bindings and the same table binding, fed from the model now', () => {
    /* `P4.collapse-2f`: "untouched" means the same markup in the component that renders it - ONCE in
       BrowseOtherDialogs.vue's template, absent from the view's whole file. Both files keep the pair-shaped needle:
       the two names travel as a pair and neither half is dropped. */
    expect(count(browseSource, '<AboutDialog v-model="aboutDialogVisible" :user="user" />')).toBe(0);
    expect(count(browseSource, 'v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage"')).toBe(0);
    expect(count(otherDialogsSource, '<AboutDialog v-model="model.aboutDialogVisible" :user="model.user" />')).toBe(1);
    expect(
      count(otherDialogsSource, 'v-model="model.networkErrorDialogVisible" :message="model.networkErrorDialogMessage"'),
    ).toBe(1);
  });

  it('the tree wiring still receives the trio as three deps - the call, not a comment, is counted (G50)', () => {
    /* The wiring call left the view with the rest of the setup body (`P4.collapse-2h`), so the slice is cut from the
       composition: three deps, one occurrence each, and only the CALL slice is counted - the G50 rule against turning
       a header sentence into a measurement. The view answers 0 for the call itself. */
    const wiringStart = compositionSource.indexOf('useBrowseTreeWiring({');
    const wiringCall = compositionSource.slice(wiringStart, compositionSource.indexOf('});', wiringStart));

    expect(wiringStart).toBeGreaterThan(-1);
    expect(count(wiringCall, 'networkErrorDialogMessage,')).toBe(1);
    expect(count(wiringCall, 'networkErrorDialogVisible,')).toBe(1);
    expect(count(wiringCall, 'showNetworkErrorDialog,')).toBe(1);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'useBrowseTreeWiring({'), 'no wiring call here').toBe(0);
    }
  });

  it('the model owns no lifecycle hook and no request (the mount order and the axios gate are untouched)', () => {
    expect(count(modelBody, 'Mounted')).toBe(0);
    expect(count(modelBody, 'Unmounted')).toBe(0);
    expect(count(modelBody, 'Notify')).toBe(0);
    expect(count(modelBody, "from '../../api/")).toBe(0);
  });

  it('the model mirrors NO store: it reads the user store, and imports neither tree nor notes store', () => {
    expect(count(modelBody, 'useUserStore()')).toBe(1);
    expect(count(modelBody, 'storeToRefs')).toBe(0);
    expect(count(modelBody, 'TreeStore')).toBe(0);
    expect(count(modelBody, 'NotesStore')).toBe(0);
  });

  it('the model is inside the D20 budget (non-test source, <= 250 lines)', () => {
    expect(modelSource.split('\n').length).toBeLessThanOrEqual(250);
  });
});

/* ------------------------------------------------------------------ *
 * 4. The chrome deps `P4.collapse-2c` grew the boundary by: handed in, passed on, never declared.
 * ------------------------------------------------------------------ */

describe('the ten chrome names (D26 rule 2: the facade passes them on, it does not create them)', () => {
  // `as const` for the typecheck, not for cosmetics: with a plain `string[]` the two indexings below are
  // TS7053 (no index signature), and the identity claim this test exists to make would not compile.
  const chromeNames = [
    'mobileMenuOpen',
    'toggleSidebar',
    'modeLabel',
    'toggleAssistant',
    'modelItems',
    'searchQuery',
    'filteredSuggestions',
    'getIcon',
    'onAutocompleteSearch',
    'onAutocompleteSelect',
  ] as const;

  it('every one of them is THE OBJECT THE TEST HANDED IN - identity, not a copy (the D26 "no second source" claim)', () => {
    for (const name of chromeNames) {
      expect(model[name], name).toBe(deps[name]);
    }
  });

  it('the facade declares NONE of them: four refs and one computed total, and every chrome name leaves as `deps.x`', () => {
    // The counted needle is `deps.` - ten hand-offs, one per chrome name, unchanged by the facade comment fix.
    expect(count(modelBody, 'deps.')).toBe(10);
    // The ref count is the whole claim, measured on both files: five state-holders in the facade (4 bare refs + 1
    // typed holder), zero here, and the ten chrome names add nothing.
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): the typed ref this pinned at 1 is a `computed` now, and a `computed<`
       spelling does NOT answer the `computed(` needle this file carries, so the two shapes are pinned separately
       instead of letting the old 0 stand unexamined: `= computed(` answers 0, `= computed<` answers 1, the typed ref
       is pinned GONE at 0. The claim - the facade DECLARES none of the ten chrome names - did not move. */
    expect(count(modelBody, '= ref(')).toBe(4);
    expect(count(modelBody, '= ref<')).toBe(0);
    expect(count(modelBody, 'computed(')).toBe(0);
    expect(count(modelBody, '= computed(')).toBe(0);
    expect(count(modelBody, '= computed<')).toBe(1);
    // ... and it calls no composable: the names arrive from the caller.
    for (const call of ['useLayoutPanels(', 'useSearch(', 'useMenu(', 'useBrowseTreeWiring(']) {
      expect(count(modelBody, call), call).toBe(0);
    }
  });

  it('the composition hands exactly those ten, once each, in one call (the call is counted, not the comment, G50)', () => {
    // The needle names the four-space indentation (the call sits inside a function body): a two-space spelling would
    // match inside a four-space line (G54's substring family).
    for (const name of chromeNames) {
      expect(count(modelCall, `\n    ${name},`), name).toBe(1);
    }
    expect(count(modelCall, ',')).toBe(10);
    expect(count(compositionSource, 'const browseModel = useBrowseModel({')).toBe(0);
    expect(count(chromeWiringSource, 'const browseModel = useBrowseModel({')).toBe(1);
  });

  it('the four layout names and the five search names are still declared by their OWNERS, once each', () => {
    // The view destructures the chrome's names to hand them to the facade; it does not declare them.
    for (const declaration of [
      'const mobileMenuOpen = ref(',
      'const modeLabel = computed(',
      'const toggleSidebar = ',
      'const toggleAssistant = ',
      'const searchQuery = ref(',
      'const filteredSuggestions = ref(',
      'const onAutocompleteSearch =',
      'const onAutocompleteSelect =',
      'const getIcon =',
      'const modelItems = ref(',
    ]) {
      for (const source of [browseSource, compositionSource, dialogViewsSource]) {
        expect(count(source, declaration), declaration).toBe(0);
      }
    }
    /* Each owner is imported EXACTLY ONCE app-wide by the browse wiring and no new file joins them; the depth re-spells
       itself per file (`2h` put the composition at the facade's own depth) and the view answers 0 for both spellings.
       The dialog half names the FOUR owners it does call, once each, on the pins below. */
    for (const owner of [
      ['../navigation/useLayoutPanels', 1],
      ['../ui/useMenu', 1],
    ] as const) {
      expect(count(compositionSource, `from '${owner[0]}'`), owner[0]).toBe(owner[1]);
    }
    // RE-POINTED 2026-10-26 by the chrome seam: `useSearch` is still imported EXACTLY ONCE app-wide by the browse
    // wiring, by `./useBrowseChromeWiring.ts`, the one file that calls it.
    expect(count(compositionSource, "from '../search/useSearch'")).toBe(0);
    expect(count(chromeWiringSource, "from '../search/useSearch'")).toBe(1);
    for (const owner of [
      '../features/navigation/useLayoutPanels',
      '../features/search/useSearch',
      '../features/ui/useMenu',
      '../navigation/useLayoutPanels',
      '../search/useSearch',
      '../ui/useMenu',
    ]) {
      for (const source of [browseSource, dialogViewsSource]) {
        expect(count(source, `from '${owner}'`), owner).toBe(0);
      }
    }
    for (const owner of [
      '../note/useNoteDialogs',
      '../node/useNodeDialogs',
      '../history/useHistory',
      '../attachments/useAttachments',
    ]) {
      expect(count(dialogViewsSource, `from '${owner}'`), owner).toBe(1);
      expect(count(compositionSource, `from '${owner}'`), owner).toBe(0);
      expect(count(browseSource, `from '${owner}'`), owner).toBe(0);
    }
  });

  it("the ten names left the view's binding surface in the same commit that removed the bindings, and the setup block that listed them is gone (G39)", () => {
    /* `P4.collapse-2g`: these ten names used to be counted as entries of the setup return block - `      ${name},` -
       and the block no longer exists. The claim survives in its two real halves: the ten are handed to the facade, once
       each, in the CALL (sliced, because the view's comments name the same ten, G50), and they are NOT the view's own
       template bindings any more (they are `BrowseChrome.vue`'s). With `return {` pinned at 0, `2c`'s rule - never move
       one half of a pair without the other - is enforced by the compiler, not by a returned object. */
    expect(count(browseScript, 'return {'), 'return {').toBe(0);
    for (const name of chromeNames) {
      expect(count(modelCall, `\n    ${name},`), name).toBe(1);
      expect(count(browseTemplate, name), name).toBe(0);
    }
    // ... and they are not gone from the app: they reach the chrome through the ONE model prop, which the chrome
    // wiring builds (the view answers 0 for the view-building needle).
    expect(count(browseTemplate, '<BrowseChrome :model="model" />'), 'the chrome tag').toBe(1);
    expect(count(compositionSource, 'const model = reactive(browseModel);'), 'the reactive view').toBe(0);
    expect(count(chromeWiringSource, 'const model = reactive(browseModel);'), 'the reactive view').toBe(1);
    expect(count(browseSource, 'const model = reactive(browseModel);'), 'the reactive view').toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * 5. The boundary itself (decision D26): ONE reactive model object, refs unwrapped, writes landing through.
 *    RUNG (G46): this composes `reactive(...)` over the real model and reads it back - it proves the wrapper reads
 *    and writes THE SAME refs, not that a mounted component re-renders (this project mounts nothing); that half rests
 *    on the browser check `P4.collapse-2c` asked for BEFORE its commit.
 * ------------------------------------------------------------------ */

describe('the model as the boundary D26 will pass it (reactive wrapper, composed by the test)', () => {
  it('reactive() over the model unwraps the refs on property access', () => {
    const view = reactive(model);

    expect(view.aboutDialogVisible).toBe(false);
    expect(view.user).toBe('');
    expect(view.networkErrorDialogMessage).toBe('');
    expect(view.noteColumns).toHaveLength(1);
    expect(view.noteColumns[0]!.name).toBe('title');
  });

  it('a write through the proxy lands on the underlying ref - the mechanism `model.x = $event` rests on', () => {
    const view = reactive(model);

    view.aboutDialogVisible = true;

    expect(model.aboutDialogVisible.value).toBe(true);

    view.networkErrorDialogMessage = 'written through the proxy';
    expect(model.networkErrorDialogMessage.value).toBe('written through the proxy');
  });

  it('a handler reached through the proxy writes the same refs (this is how a child component will open the dialog)', () => {
    const view = reactive(model);

    view.showAboutDialog();

    expect(model.aboutDialogVisible.value).toBe(true);
    expect(model.user.value).toBe('  ()');

    view.showNetworkErrorDialog('copy through the proxy');
    expect(model.networkErrorDialogMessage.value).toBe('copy through the proxy');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('the wrapper is a view, not a copy: the state underneath is the very object the composable returned', () => {
    const view = reactive(model);

    expect(toRaw(view)).toBe(model);
    // `ref([...])` makes the ref's OWN value a reactive proxy, and `view.noteColumns` is the proxy of the same raw
    // array, so both sides are normalised with `toRaw` before the identity is claimed (G48's fourth trap: Pinia's and
    // Vue's reactive proxies, compared through `toRaw`). One array, the one both layouts render.
    expect(toRaw(view.noteColumns)).toBe(toRaw(model.noteColumns.value));
  });

  /* The mechanism the chrome's three writes rest on: `BrowseChrome.vue` spells them
     `model.mobileMenuOpen = !model.mobileMenuOpen`, `v-model="model.mobileMenuOpen"` and
     `v-model="model.searchQuery"`, each an assignment to a property of a `reactive` object. Every assertion below says
     where the value lands - on the ref the composable that owns it declared. */
  it('a chrome name read through the wrapper is the unwrapped value, not the ref', () => {
    const view = reactive(model);

    expect(view.mobileMenuOpen).toBe(false);
    expect(view.searchQuery).toBe('');
    expect(view.filteredSuggestions).toEqual([]);
    expect(view.modeLabel).toBe('Desktop');
    expect(view.modelItems).toEqual([]);
    expect(typeof view.getIcon).toBe('function');
    expect(typeof view.toggleSidebar).toBe('function');
    expect(typeof view.onAutocompleteSelect).toBe('function');
  });

  it('a chrome name WRITTEN through the wrapper lands on the ref `useLayoutPanels` / `useSearch` own', () => {
    const view = reactive(model);

    view.mobileMenuOpen = true;
    expect(deps.mobileMenuOpen.value).toBe(true);

    view.searchQuery = 'documentation';
    expect(deps.searchQuery.value).toBe('documentation');

    // ... and read back the other way: a write on the owner shows up through the wrapper.
    deps.filteredSuggestions.value = [{ label: 'Title of n-1', type: 'note', item: noteRow('n-1'), loaded: true }];
    expect(view.filteredSuggestions.map((item) => item.label)).toEqual(['Title of n-1']);
  });

  it('a chrome handler reached through the wrapper is the very function the view passed in', () => {
    const view = reactive(model);

    view.toggleSidebar();
    view.toggleAssistant();

    expect(deps.toggleSidebar).toHaveBeenCalledTimes(1);
    expect(deps.toggleAssistant).toHaveBeenCalledTimes(1);
  });

  it('the wrapper is one object for every consumer: the model the chrome gets IS the model the dialogs get', () => {
    const view = reactive(model);

    // One state, two spellings: the view hands the chrome the wrapper and its own template the destructured refs.
    view.aboutDialogVisible = true;
    expect(model.aboutDialogVisible.value).toBe(true);
    expect(toRaw(view)).toBe(model);
  });
});
