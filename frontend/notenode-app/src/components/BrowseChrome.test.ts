import { describe, it, expect } from 'vitest';
// 2026-12-18 (night-editor hljs row, option A): `src/style.css` is read root-relative -- `useHistory.test.ts
// :2172-2175` measured every relative read of a stylesheet at 0 (Vitest stubs them) and the door opened at this
// stop only through the scoped inline rule recorded in `vitest.config.ts`; the byte-for-byte shape of what ships
// is pinned at the bottom of this file.
import styleSource from '/src/style.css?raw';

/*
 * P4.collapse-2c (docs/P4-PLAN.md sec E.1 "final, parts 2c-2f") - the FIRST of the four D25 components, driven.
 *
 * Why this file exists: a move of this shape is invisible to every gate. Typecheck, lint, build, format:check and
 * the backend capture pair all stay green if the mode chip loses its label, if the drawer toggle stops writing the
 * flag, if the `button` rule follows the markup halfway out of the view, or if the chrome quietly re-declares one of
 * the ten names it was handed instead of reading it off the model. So the SHAPE of the move is pinned here, from
 * the source text of the three files it touched: the view that lost the markup, the component that gained it, and
 * the facade that hands it the model.
 *
 * THE RUNG, said out loud (G46): every assertion below is source-shape (G50) - import-shaped, declaration-shaped
 * and binding-shaped needles, counted with `split` (G48). This file proves WHICH FILE OWNS WHICH NAME and that the
 * chrome creates nothing. It CANNOT prove a mounted component renders and reacts: this project mounts nothing
 * (`vitest.config.ts` runs `environment: 'node'`, and the last test below counts the absence of a component
 * mounting harness in `package.json`). The mounted-and-reacting half of `2c` is carried by the browser check this
 * step asked for BEFORE its commit existed, and by Stage 6's per-step walk.
 *
 * WHAT THIS FILE DOES NOT REPEAT: the wrapper mechanism `BrowseChrome.vue`'s three writes rest on (`model.x` read
 * unwrapped, `model.x = ...` written onto the ref another file declared, `toRaw(model)` being the object
 * `useBrowseModel` returned) is pinned in `src/features/browse/useBrowseModel.test.ts` sec 5, where the real model
 * is composed and driven. Here the same writes are pinned only as TEXT - which file spells them.
 *
 * GOTCHA G50 governs every count below, and it is worse here than anywhere else in the phase: `BrowseChrome.vue`'s
 * own header comments QUOTE the bindings, the `button` rule and the composables its template does not call. Every
 * count is therefore taken either on a needle too declaration-shaped to appear in prose (`= ref(`, `computed(`,
 * `useSearch(`) or on a SLICE of markup/style, never on the whole file. The slices are named where they are built.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** A file's `<template> ... </template>` block only: both files' comments name the bindings counted here (G50), so
 *  a binding count is taken on markup, not on prose about markup. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/** A file's `<style scoped> ... </style>` block only - same reason, one step further: `BrowseChrome.vue`'s style
 *  comment names the very rule the next section counts. */
const styleBlock = (source: string) => source.slice(source.indexOf('<style scoped>'), source.indexOf('</style>'));

/** The night-hljs block 2026-12-18 -- everything in `src/style.css` from its first shipped rule to the file's end.
 *  A slice for the same G50 reason as the two above: the OLDER comment blocks quote `!important`; this region is
 *  13 rules and 0 comment. */
const hljsShield = () => styleSource.slice(styleSource.indexOf('body.body--dark .vditor--dark .hljs {'));

// Vite `?raw` imports (the pattern `src/api/client.test.ts` set in P4.0e): which file owns which name is a claim
// about source text, and only source text answers it. No `node:fs` - this project has no @types/node.
import browseSource from '../views/BrowseView.vue?raw';
// P4.collapse-2h: the view's setup body - the model facade call and the one `reactive` view of it - lives in
// src/features/browse/useBrowseComposition.ts now. The two pins below follow it (RE-POINTED, not dropped).
import compositionSource from '../features/browse/useBrowseComposition?raw';
// 2026-10-26 (the chrome seam): the composition's chrome half - the facade call and the one `reactive` view - moved
// into this file, so the two counts below follow it, exactly as they followed it from the view in `2h`.
import chromeWiringSource from '../features/browse/useBrowseChromeWiring?raw';
import chromeSource from './BrowseChrome.vue?raw';
// The chrome's OWN D-17 half (docs/P4-PLAN.md sec B's D-17 row + sec E.1's "the chrome's D-17 narrowing" row, landed
// as its own commit per D18): the file that spells the surface this child is fed. Read here for the same reason
// `BrowseDialogs.test.ts` reads `browseDialogModels.ts` - a boundary type is a claim about source text, and a prop
// that is narrower than the model it came from is only a fact if a file says how wide it is.
import chromeModelSource from '../features/browse/browseChromeModel?raw';
import modelSource from '../features/browse/useBrowseModel?raw';
import searchBarSource from './SearchBar.vue?raw';
import menuListSource from './MenuList.vue?raw';
import packageSource from '../../package.json?raw';
import eslintConfigSource from '../../eslint.config.mjs?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../test/census';

const browseTemplate = templateBlock(browseSource);
const chromeTemplate = templateBlock(chromeSource);

/** The chrome's `components: { ... }` registration line, read whole - a registration list is one line here, and
 *  reading it whole is what proves nothing else was registered and nothing was dropped. */
const chromeComponents = chromeSource.slice(chromeSource.indexOf('components: {'), chromeSource.indexOf('},') + 2);

/** The chrome's single `props: { ... }` block, read whole for the same reason. */
const chromeProps = chromeSource.slice(chromeSource.indexOf('props: {'), chromeSource.indexOf('\n  },'));

/** The chrome's one `vue` import, read whole: it is the place a state primitive would have to be named. */
const chromeVueImport = chromeSource.slice(
  chromeSource.indexOf('import { defineComponent'),
  chromeSource.indexOf("from 'vue';", chromeSource.indexOf('import { defineComponent')) + "from 'vue';".length,
);

/* `R8.3` GROUP A (2026-11-07): the chrome's whole `setup` body, read the same way - a body is pinned as the text it is, so
   the ONE name it hands up is visible and nothing else can hide inside it. */
const chromeSetup = chromeSource.slice(
  chromeSource.indexOf('  setup() {'),
  chromeSource.indexOf('  },', chromeSource.indexOf('  setup() {')) + '  },'.length,
);

/** An interface's members read out of ITS OWN slice (the same act `BrowseDialogs.test.ts` uses for the dialog
 *  surfaces): a surface is pinned by its member NAMES, never by a count of a name its own prose quotes (G50). */
const interfaceMembers = (source: string, name: string) => {
  const start = source.indexOf(`export interface ${name} {`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const body = source.slice(start, source.indexOf('\n}', start));
  return [...body.matchAll(/^ {2}(\w+): /gm)].map((match) => match[1]!);
};

/* The ten names `BrowseChrome.vue` binds, spelled the way its template spells them (D26 option 1: every read is
   `model.x`). `:menus=` counts twice on purpose: `MenuList` is rendered twice, `variant="bar"` in the toolbar and
   `variant="drawer"` in the mobile drawer - the P3.3 single-component rule (D15) that the move had to keep. */
const chromeBindings: [string, number][] = [
  ['@click="model.mobileMenuOpen = !model.mobileMenuOpen"', 1],
  ['v-model="model.mobileMenuOpen"', 1],
  ['@click="model.toggleSidebar"', 1],
  ['{{ model.modeLabel }}', 1],
  [':menus="model.modelItems"', 2],
  ['@click="model.toggleAssistant"', 1],
  ['v-model="model.searchQuery"', 1],
  [':filtered-suggestions="model.filteredSuggestions"', 1],
  [':get-icon="model.getIcon"', 1],
  ['@search="model.onAutocompleteSearch"', 1],
  ['@select="model.onAutocompleteSelect"', 1],
];

/* The same ten, spelled the way `BrowseView.vue`'s template spelled them before this step. They are the OLD side of
   one move: the count that used to answer 1 in the view answers 0 there now, and 1 (or 2) in the chrome. */
const viewBindings = [
  '@click="mobileMenuOpen = !mobileMenuOpen"',
  'v-model="mobileMenuOpen"',
  '@click="toggleSidebar"',
  '{{ modeLabel }}',
  ':menus="modelItems"',
  '@click="toggleAssistant"',
  'v-model="searchQuery"',
  ':filtered-suggestions="filteredSuggestions"',
  ':get-icon="getIcon"',
  '@search="onAutocompleteSearch"',
  '@select="onAutocompleteSelect"',
];

const chromeNames = [
  'mobileMenuOpen',
  'toggleSidebar',
  'modeLabel',
  'modelItems',
  'toggleAssistant',
  'searchQuery',
  'filteredSuggestions',
  'getIcon',
  'onAutocompleteSearch',
  'onAutocompleteSelect',
];

/* ------------------------------------------------------------------ *
 * 1. The view's side of the move: one import, one registration, one tag, ONE prop.
 * ------------------------------------------------------------------ */

describe('the view hands the chrome ONE prop (decision D25 shape B + decision D26 option 1)', () => {
  it('BrowseView.vue imports BrowseChrome once, registers it once and renders it once', () => {
    expect(count(browseSource, "import BrowseChrome from '../components/BrowseChrome.vue';")).toBe(1);
    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened. This used to read the registration out of the
       view's `components: { ... }` list as one line (`BrowseChrome,`) because a bare-name count answers 12 - the
       name is spelled all over the view's comments (G50). `2g` made the view `<script setup>`, where an imported
       component registers itself: the list is gone. The same fact is pinned from both sides now, with tag-shaped and
       declaration-shaped needles only - the one `<script setup>` tag, no old-style tag, no factory call, no
       registration list - and the single import and the single tag keep their counts. */
    expect(count(browseSource, '<script setup lang="ts">')).toBe(1);
    expect(count(browseSource, '<script lang="ts">')).toBe(0);
    expect(count(browseSource, 'export default defineComponent({')).toBe(0);
    expect(count(browseSource, 'components: {')).toBe(0);
    expect(count(browseTemplate, '<BrowseChrome :model="model" />')).toBe(1);
  });

  it('exactly one prop is handed, and it is the model', () => {
    /* RE-POINTED by `P4.collapse-2d` + `2e` + `2f`, not deleted and not softened. `:model=` answered 1 for the
       whole phase because the chrome was the ONLY tag in this markup fed a model prop; the three dialog groups
       added three more, so the bare needle now answers 4 (BrowseDialogs.test.ts pins that 4 and names the three).
       The claim this file owns survives spelled exactly: the chrome's binding is the only one of the four written
       with a bare `model` - the three new ones read `noteDialogModel` / `nodeDialogModel` / `otherDialogModel`. */
    expect(count(browseTemplate, ':model="')).toBe(4);
    expect(count(browseTemplate, ':model="model"')).toBe(1);
    /* RE-POINTED 2026-10-26 by the chrome seam on top of `2h`'s re-point, not dropped and not softened: the one call
       and the one `reactive` view are still exactly one each app-wide, and they are `./useBrowseChromeWiring.ts`'s
       now. The composition keeps the 0 that says they left, and the view keeps the 0 `2h` gave it. The claim is the
       same one `2c` made: the chrome is fed ONE model view, not ten explicit props. */
    expect(count(chromeWiringSource, 'const browseModel = useBrowseModel({')).toBe(1);
    expect(count(chromeWiringSource, 'const model = reactive(browseModel);')).toBe(1);
    expect(count(compositionSource, 'const browseModel = useBrowseModel({')).toBe(0);
    expect(count(compositionSource, 'const model = reactive(browseModel);')).toBe(0);
    expect(count(browseSource, 'useBrowseModel(')).toBe(0);
    expect(count(browseSource, 'const model = reactive(browseModel);')).toBe(0);
    // ...and the ten names are NOT handed one by one - the alternative D26 rejected (forty explicit props).
    for (const name of chromeNames) {
      expect(count(browseTemplate, name), name).toBe(0);
    }
  });

  it('the markup that used to feed those names left the template, all of it', () => {
    for (const binding of viewBindings) {
      expect(browseSource, binding).not.toContain(binding);
      expect(count(browseTemplate, binding), binding).toBe(0);
    }
  });

  it('the chrome is fed the model TYPE, never the composable call', () => {
    /* RE-POINTED by the chrome's own D-17 narrowing commit, not dropped and not softened: this import used to be the
       chrome's only type import. The claim it made (a TYPE, not the composable call) is unchanged - only WHICH type
       moved. The old spelling is pinned at 0 here so the move is visible, and `useBrowseModel`'s own alias stays 1 in
       the facade, where it lives. */
    expect(
      count(chromeSource, "import type { ReactiveBrowseModel } from '../features/browse/useBrowseModel';"),
      'the 17-member view type',
    ).toBe(0);
    expect(count(chromeSource, 'useBrowseModel(')).toBe(0);
    expect(count(modelSource, 'export type ReactiveBrowseModel = UnwrapNestedRefs<BrowseModel>;')).toBe(1);
  });

  /* NEW WITH THE CHROME'S OWN COMMIT (D-17 option (c), the ruling already applied to the three dialog children): the
     prop is typed to the surface THIS TEMPLATE RENDERS. Measured both ways: the chrome binds 10 distinct names across
     13 `model.` read sites, the surface declares exactly those 10, and the model it is handed carries 17. */
  it('ONE prop, typed to the TEN-name surface this child renders, not to the 17-member view (D-17)', () => {
    expect(
      count(chromeSource, "import type { ReactiveBrowseChromeModel } from '../features/browse/browseChromeModel';"),
      'the narrowed surface',
    ).toBe(1);
    expect(count(chromeProps, 'type: Object as PropType<ReactiveBrowseChromeModel>')).toBe(1);
    expect(count(chromeProps, 'PropType<ReactiveBrowseModel>')).toBe(0);

    const surface = interfaceMembers(chromeModelSource, 'BrowseChromeModel');
    expect(surface).toHaveLength(10);
    expect([...surface].sort()).toEqual([...chromeNames].sort());
    expect(count(chromeModelSource, 'export interface BrowseChromeModel {')).toBe(1);
    expect(
      count(chromeModelSource, 'export type ReactiveBrowseChromeModel = UnwrapNestedRefs<BrowseChromeModel>;'),
    ).toBe(1);
    // the boundary declares NO state and NO handler - the claim BrowseDialogs.test.ts makes of the dialog types
    for (const needle of ['= ref(', 'ref(', 'computed(', '= reactive(', 'watch(', 'defineComponent']) {
      expect(count(chromeModelSource, needle), needle).toBe(0);
    }

    // `BrowseModel` is UNTOUCHED by this step (D18 + the row's own "do not grow the 17"): same members, same alias
    expect(count(modelSource, 'export interface BrowseModel {')).toBe(1);
    expect(interfaceMembers(modelSource, 'BrowseModel')).toHaveLength(17);

    // The seven names that crossed this boundary and were never read are now outside the child's reach, NAMED:
    // the About pair, the network-error trio, its opener and the notes table's columns (the layouts bind those).
    const unreachable = [
      'user',
      'aboutDialogVisible',
      'showAboutDialog',
      'networkErrorDialogVisible',
      'networkErrorDialogMessage',
      'showNetworkErrorDialog',
      'noteColumns',
    ];
    expect(unreachable).toHaveLength(7);
    for (const name of unreachable) {
      expect(surface.includes(name), name).toBe(false);
      expect(count(chromeTemplate, `model.${name}`), name).toBe(0);
    }

    // The enforcement is typecheck's, not this file's: the measured TS2339 this step produced by ADDING a
    // `model.noteColumns` read is recorded in docs/P4-LOG.md sec 1's row for this commit and in its message.
    expect(chromeModelSource.split('\n').length).toBeLessThanOrEqual(250);
  });
});

/* ------------------------------------------------------------------ *
 * 2. The chrome's own declarations: it creates nothing and calls nothing.
 * ------------------------------------------------------------------ */

describe('what BrowseChrome.vue declares (D26 rule 2, measured in the component that RECEIVES the model)', () => {
  it('it declares exactly one prop and that prop is the model', () => {
    expect(count(chromeSource, 'props: {')).toBe(1);
    expect(count(chromeProps, 'model: {')).toBe(1);
    expect(count(chromeProps, 'type: Object as PropType<ReactiveBrowseChromeModel>')).toBe(1);
    expect(count(chromeProps, 'PropType<ReactiveBrowseModel>')).toBe(0);
    expect(count(chromeProps, 'required: true')).toBe(1);
    // `PropType` twice: the vue import and the one use. Any second prop would answer 3 or more.
    expect(count(chromeSource, 'PropType')).toBe(2);
  });

  it('its single vue import names no state primitive (the chrome owns no state to create)', () => {
    expect(chromeVueImport).toBe("import { defineComponent, type PropType } from 'vue';");
    expect(count(chromeSource, "from 'vue'")).toBe(1);
  });

  it('it declares no ref, no computed, no reactive wrapper and no composable call', () => {
    // Declaration-shaped needles only (G50). The chrome's header prose says `ref`, `computed` and writes
    // `reactive(browseModel)` / `reactive()` in SENTENCES about where the wrapper is built, so every needle below
    // carries the shape a declaration has and the prose answers 0 - except `reactive`, which the prose quotes with
    // parentheses (a whole-file count of `reactive(` answers 3 here, all of it in the header). That claim is pinned
    // import-shaped instead: the test above asserts the chrome's single vue import line WHOLE, and it names no
    // `reactive`, and no assignment in this file builds a wrapper.
    for (const needle of [
      'ref(',
      'computed(',
      '= reactive(',
      'watch(',
      'storeToRefs(',
      'useLayoutPanels(',
      'useSearch(',
      'useMenu(',
      'useBrowseModel(',
      'useNoteDialogs(',
      'useNodeDialogs(',
      'useAttachments(',
      'useHistory(',
      'useMarkdownEditor(',
      'useShortcuts(',
      'useUserStore(',
    ]) {
      expect(count(chromeSource, needle), needle).toBe(0);
    }
  });

  /* RE-POINTED 2026-11-07 (`R8.3` GROUP A -- the owner's report "There is still a 'Search notes...' place holder that is not
     translated for french", his letter "B" naming the whole of group A). The title used to read "it has no setup body at all",
     and the chrome now HAS one, for one measured reason: an Options-API template can reach only what `setup` returns, and
     three words of this chrome (its own name, and the two toggle buttons' accessible words) became rows of
     `src/i18n/messages.ts`. The claim this test was for did not soften -- it is pinned harder: the setup body is ONE, it is
     WHOLE below, and it hands up ONE name and creates nothing. The test above still pins that no state primitive is imported
     and the test above that still pins that nothing is declared. */
  it('it has ONE setup body, and it creates NOTHING - it hands up the one name its template asks', () => {
    expect(count(chromeSource, 'setup(')).toBe(1);
    expect(count(chromeSource, 'setup()')).toBe(1);
    expect(chromeSetup).toBe('  setup() {\n    return { msg };\n  },');
  });

  it('it registers exactly the tags its own template renders - and the view lost those three registrations', () => {
    /* RE-POINTED 2026-11-09 (`P8` line 899 STAGE 2, THE TAGS, the owner's word "start the job"): FIVE registrations became SIX,
       and the sixth is `TagPickerBar` - the picker row mounted beside `SearchBar`. The claim this row holds did not move and is
       still the claim the number is for: the registration list is EXACTLY the components this template renders, no more (the
       shape `vue/no-unused-components` catches when a registration stays behind a moved markup). `BrowseView.vue` still registers
       NONE of them - the 0-pins below are re-taken unchanged, because no tag left the chrome for the view. The row's own text is
       read whole from the source (`chromeComponents`, the slice this file cuts at `components: {`), so the number is not typed
       from memory. */
    expect(chromeComponents).toBe('components: { QBtn, QDrawer, QToolbarTitle, MenuList, SearchBar, TagPickerBar },');
    expect(count(chromeSource, "import { QBtn, QDrawer, QToolbarTitle } from 'quasar';")).toBe(1);
    expect(count(chromeSource, "import MenuList from './MenuList.vue';")).toBe(1);
    expect(count(chromeSource, "import SearchBar from './SearchBar.vue';")).toBe(1);
    // RE-POINTED the same act: the import that travels with a registration, pinned in the same idiom as the two above it.
    expect(count(chromeSource, "import TagPickerBar from './TagPickerBar.vue';")).toBe(1);

    // The view registers none of them any more: the tags went with the markup (D25), and vue/no-unused-components
    // is what catches a registration that stays behind.
    for (const needle of [
      'QBtn',
      'QDrawer',
      'QToolbarTitle',
      "from '../components/MenuList.vue'",
      "from '../components/SearchBar.vue'",
    ]) {
      expect(count(browseSource, needle), needle).toBe(0);
    }
  });

  it('the tags it renders are the tags that moved: three q-btn, one drawer, one title, one chip, two MenuList, one SearchBar', () => {
    expect(count(chromeTemplate, '<q-btn')).toBe(3);
    expect(count(chromeTemplate, '<q-drawer')).toBe(1);
    expect(count(chromeTemplate, '<q-toolbar-title')).toBe(1);
    expect(count(chromeTemplate, '<q-chip')).toBe(1);
    expect(count(chromeTemplate, '<MenuList')).toBe(2);
    expect(count(chromeTemplate, '<SearchBar')).toBe(1);
    /* RE-POINTED 2026-11-09 (`P8` line 899 STAGE 2, THE TAGS): the list gains ONE name and it is the tag picker, mounted
       immediately after the search and never inside it. THE OLD SIX COUNTS ARE RE-TAKEN UNCHANGED above - nothing this act wrote
       moved a `q-btn`, a drawer, a title, a chip, a `MenuList` or the search - and the new seventh is a component with NO PROP on
       it, which is the half that keeps this chrome's own rule (no state, no composable, no new name on
       `ReactiveBrowseChromeModel`) standing. `TagPickerBar.test.ts` pins the mount tag as an empty tag; the count below is the
   same claim from the chrome's side. */
    expect(count(chromeTemplate, '<TagPickerBar')).toBe(1);
    expect(count(chromeTemplate, '<TagPickerBar :')).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * 3. The ten names, read through the one prop: the same ten, the same bindings, one file further down.
 * ------------------------------------------------------------------ */

describe('the ten chrome names (the same ten, spelled `model.x`)', () => {
  it('every binding is there, the same count it always had, in the `model.` spelling', () => {
    for (const [binding, expected] of chromeBindings) {
      expect(count(chromeTemplate, binding), binding).toBe(expected);
    }
  });

  it('all ten are read off the model and nothing else: 13 `model.` reads, and no bare read survives in the chrome', () => {
    // 13, not 10: `mobileMenuOpen` is read twice on the toggle line and once by the drawer's v-model, and
    // `modelItems` is read twice because MenuList is rendered twice (D15). One name, one read site per binding.
    expect(count(chromeTemplate, 'model.')).toBe(13);
    for (const binding of viewBindings) {
      expect(count(chromeTemplate, binding), binding).toBe(0);
    }
  });

  it('the three writes are the three the wrapper test says write through - and only three', () => {
    expect(count(chromeTemplate, 'v-model=')).toBe(2);
    expect(count(chromeTemplate, '@click=')).toBe(3);
    expect(count(chromeTemplate, '@click="model.mobileMenuOpen = !model.mobileMenuOpen"')).toBe(1);
    expect(count(chromeTemplate, 'v-model="model.mobileMenuOpen"')).toBe(1);
    expect(count(chromeTemplate, 'v-model="model.searchQuery"')).toBe(1);
  });

  it('the renderers it binds to are untouched by this step (only their CALL moved)', () => {
    expect(count(searchBarSource, 'v-model')).toBeGreaterThan(0);
    expect(count(searchBarSource, 'PropType<SuggestionItem[]>')).toBe(1);
    expect(count(searchBarSource, 'PropType<(item: SuggestionItem) => string>')).toBe(1);
    expect(count(menuListSource, 'variant')).toBeGreaterThan(0);
    // ...and neither renderer imports the model, so the model is not a dependency they share behind the chrome's back.
    expect(count(searchBarSource, 'useBrowseModel')).toBe(0);
    expect(count(menuListSource, 'useBrowseModel')).toBe(0);
  });

  it('ASK 29 (2026-10-28): the grey-out is bound in BOTH variants and refused in `runItem` - entries darkened, not removed', () => {
    // Your answer 29c (A) was "disable it", not "take it out of the menu". `MenuList.vue` is the only renderer of a
    // menu entry (decision D15: one component, drawn twice - `variant="bar"` in the desktop toolbar, `variant="drawer"`
    // in the mobile drawer), so the grey-out has to be bound twice to be true in both surfaces, exactly as the tooltip
    // rule is. `:disable` is Quasar's own `q-item` prop (`QItem.js:76` drops its clickability, `:110` adds the
    // `disabled` class, `:196-199` binds no click and sets `aria-disabled`); `isDisabled` is the one call site of the
    // entry's own thunk, and `runItem` refuses on it because this file's `@click` is a fall-through attribute that
    // Vue keeps binding to the child's root element even when Quasar has stopped binding its own handler.
    expect(count(menuListSource, ':disable="isDisabled(item)"')).toBe(4);
    expect(count(menuListSource, 'const isDisabled =')).toBe(1);
    expect(count(menuListSource, 'if (isDisabled(item)) {')).toBe(1);
    // Still two loops over `menu.items` and one entry tag per variant - nothing was filtered out of the list.
    // RE-POINTED 2026-11-07 by THE `R8.3` SUBMENU: 2 became 4 for `:disable`, because the grey-out is bound FOUR times --
    // the group-level entry of each variant AND the submenu parent of each variant (`q-expansion-item` carries the same
    // `disable` prop its header `QItem` is built on), and `isDisabled` is still the ONE call site of the entry's thunk:
    // four bindings, one helper, one guard in `runItem`.
    expect(count(menuListSource, 'v-for="item in menu.items"')).toBe(2);
    expect(count(menuListSource, ':key="item.label"')).toBe(2);
  });

  it('ASK 29 (2026-11-07, THE `R8.3` SUBMENU): the level below is drawn in BOTH variants too, and the component still holds no state', () => {
    /* The same rule as the row above, one level deeper: a submenu is drawn in the bar AND in the drawer from the same
       model, so its children get their own loop, their own key, their own grey-out binding - twice each. THE OPENING
       ITSELF is drawn differently in the two surfaces, on purpose and for the reason this file's own header gives (a
       touch surface has no hover): on the bar it is a `<q-menu hover>` opened by the pointer, in the drawer a nested
       `q-expansion-item` opened by a tap. WHAT IS PINNED HERE IS TEXT, because `MenuList.vue` has no test file of its
       own and the suite runs `environment: 'node'` with no DOM: that the drawing EXISTS, once per surface, and that no
       open-state was introduced to get it - the component's own state is still the two menu props and nothing else, and
       the new helpers are READS of the model (`hasSubmenu` / `submenuOf`), not refs. That a hover actually opens it, and
       that a pick closes what opened, is the owner's browser reading. */
    expect(count(menuListSource, 'v-for="child in submenuOf(item)"')).toBe(2);
    expect(count(menuListSource, ':key="child.label"')).toBe(2);
    expect(count(menuListSource, ':disable="isDisabled(child)"')).toBe(2);
    expect(count(menuListSource, '<q-menu hover>')).toBe(1);
    expect(count(menuListSource, '<q-menu context-menu')).toBe(0);
    expect(count(menuListSource, '<q-expansion-item')).toBe(2);
    expect(count(menuListSource, 'const hasSubmenu =')).toBe(1);
    expect(count(menuListSource, 'const submenuOf =')).toBe(1);
    expect(count(menuListSource, 'hasSubmenu(item)')).toBe(2);
    // The model field is read TWICE, both times inside the two helpers and never in a template (`=> item.items` is the ASK
    // needle; the template's needles are the two helper calls above), which is what keeps `vue-tsc` from having to narrow
    // an optional field across a `v-if` / `v-for` pair.
    expect(count(menuListSource, '=> item.items')).toBe(2);
    expect(count(menuListSource, 'v-for="child in item.items"')).toBe(0);
    // The component is measured now, because this act is the biggest single change this file has ever taken and it has
    // no test file of its own to lean on: 128 lines before, 221 after, still UNDER the 250-line aim (D20) - 29 short.
    const lines = (source: string) => source.split('\n').length - 1;

    expect(lines(menuListSource)).toBe(EXPECTED_LINES['components/MenuList.vue']);
    // Still UNDER the 250-line aim (D20); the rule now reads the census value.
    expect(EXPECTED_LINES['components/MenuList.vue']).toBeLessThan(250);
  });
});

/* ------------------------------------------------------------------ *
 * 4. What did NOT travel: state, handlers, hooks, requests (the mount order and the axios gate are untouched).
 * ------------------------------------------------------------------ */

describe('what did not come with the chrome (mount order and the axios gate are untouched)', () => {
  it('no lifecycle hook, no Notify, no request module, no store', () => {
    for (const needle of [
      'Mounted',
      'Unmounted',
      'onMounted',
      'Notify',
      "from '../../api/",
      'axios',
      "'pinia'",
      'Store',
    ]) {
      expect(count(chromeSource, needle), needle).toBe(0);
    }
  });

  it('the mount order the view holds by CALL POSITION is unchanged - the chrome registers no hook to change it with', () => {
    // `useShortcuts.test.ts` owns the editor < tree wiring < shortcuts pin and `useBrowseTreeWiring.test.ts` owns the
    // wiring's own `onMounted`; this is the `2c` half of the same claim - a component that registers nothing cannot
    // reorder what the view registers. The view-side needle is declaration-shaped: its comments name `onMounted`
    // twice (G50) but the view has not called a hook since `P4.collapse-2a` moved the tree load out.
    expect(count(chromeSource, 'onMounted')).toBe(0);
    expect(count(chromeSource, 'Mounted')).toBe(0);
    expect(count(browseSource, 'onMounted(')).toBe(0);
    // `P4.collapse-2h`: the composition holds the three composable CALLS whose hooks decide the order, and it
    // registers no hook of its own either - the order is still call position, now inside that file.
    expect(count(compositionSource, 'onMounted(')).toBe(0);
    expect(count(compositionSource, 'Mounted')).toBe(0);
  });

  it('the deep q-item icon rule stays in the view (measured reasoning, browser confirmation owed)', () => {
    // `:deep(...)` compiles to "any descendant of an element carrying THIS file's scope id". The chrome's root div
    // is rendered by the view's template, so it carries the view's scope id and the rule still reaches the q-icons
    // inside the chrome - which is why this one rule stayed while `button {}` moved.
    expect(count(browseSource, ':deep(.q-item__section--side > .q-icon)')).toBe(1);
    expect(count(chromeSource, ':deep(')).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * 5. The style rule that could match the moved markup travelled with it (G41).
 * ------------------------------------------------------------------ */

describe('the `button` rule travelled with the markup it can match (G41)', () => {
  it('the chrome owns it once and the view owns it no more', () => {
    // Line-anchored needle: `BrowseChrome.vue`'s own style comment quotes `button {}` (G50), so an unanchored count
    // would answer 2 in the file that has one rule.
    expect(count(chromeSource, '\nbutton {')).toBe(1);
    expect(count(styleBlock(chromeSource), '\nbutton {')).toBe(1);
    expect(count(browseSource, '\nbutton {')).toBe(0);
    expect(count(styleBlock(browseSource), '\nbutton {')).toBe(0);
    expect(count(chromeSource, 'font-size: 1.2rem;')).toBe(1);
    expect(count(browseSource, 'font-size: 1.2rem;')).toBe(0);
  });

  it('the rules the view still renders markup for stayed put', () => {
    /* RE-POINTED 2026-12-18 (review row 5, the owner's ordered word): the fourth needle of this loop -- the view's own
       night-panel copy, the block that stood at `BrowseView.vue:189-193` -- is OUT of the view and stands ONCE in
       `src/style.css` now. It is 0 longer a view rule, and it cannot be pinned from here either: `useHistory.test.ts
       :2167-2170` measures that this harness reads NO stylesheet (`css: false` -- `../../style.css?raw` answers 0), so
       the landing spot is recorded in that file's own dated block and in the view's new comment rather than counted in
       this one. What IS pinned here is the move itself, from the side it can be seen from: 1 -> 0 on the old selector,
       and 1 on the view's own dated record of it. */
    for (const needle of ['font-size: 1.1rem;', '.full-width-input {']) {
      expect(count(browseSource, needle), needle).toBe(1);
    }
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 4, the owner's ordered FIX): the loop used to carry a THIRD
       needle -- '.my-app-dark {' at 1. The scaffold pair `.my-app-dark` / `.my-app-day` and their hardcoded
       colors left `BrowseView.vue` with that act, DEAD as measured there (a scoped rule cannot reach the
       `document.documentElement` that carries the classes; 0 element, 0 reader of their two custom properties).
       D18's "left alone, not cleaned" was the ruling this ordered act supersedes for these two, and the view's
       own dated block is the record. The old needle stands here as the record: 1 -> 0 for '.my-app-dark {'. */
    expect(count(browseSource, '.my-app-dark {'), "'.my-app-dark {' -- RE-POINTED 2026-12-19, 1 -> 0").toBe(0);
    expect(count(browseSource, '.my-app-day {'), "'.my-app-day {' -- never pinned here, re-taken 2026-12-19").toBe(0);
    expect(
      count(browseSource, '.vditor--dark {'),
      'the night-panel copy left the view -- RE-POINTED 2026-12-18, 1 -> 0',
    ).toBe(0);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of '(review row 5, the owner' in `BrowseView.vue` is
       OUT. Its only match is the view's own dated comment block at `BrowseView.vue:189`, so it tested wording. The
       move it recorded is still pinned here by the line above it -- `count(browseSource, '.vditor--dark {')` answering
       0 (1 -> 0) -- and the landing spot by the dated block in `src/features/history/useHistory.test.ts:2167-2170`.
       The view's comment stands untouched; 0 behavior changed. */
    // The dead ones are left alone, not cleaned (D18): `p {}` and `.header-image` still sit in the view with
    // nothing in this view's template for them to match.
    expect(count(browseSource, '.header-image {')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * 6. The budget and the rung.
 * ------------------------------------------------------------------ */

describe('the budget (D20) and the rung this file can reach (G46)', () => {
  it('BrowseChrome.vue is inside the 250-line non-test budget (D20)', () => {
    expect(chromeSource.split('\n').length).toBeLessThanOrEqual(250);
  });

  it('the D27 lint decision is pinned where it can be audited: the override is in the config, not in the markup', () => {
    // The chrome's three `model.x` writes are allowed by decision D27 (`vue/no-mutating-props` kept as an error,
    // narrowed with the rule's own `shallowOnly` option). What this pin protects is WHERE that lives: one
    // declaration-shaped read of the rule line in `eslint.config.mjs`, plus the shipped templates answering 0 for
    // any suppression of their own. A relaxation scattered across templates is how a gate quietly disappears.
    expect(count(eslintConfigSource, "'vue/no-mutating-props': ['error', { shallowOnly: true }],")).toBe(1);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the two counts of decision markers in `eslint.config.mjs` --
       'D27' and 'D-17', one match each -- are OUT. Both needles live only in that file's comments (`eslint.config.mjs:76`
       and `:86`), so they tested wording. The decision itself is pinned by the line above them -- the shipped
       `'vue/no-mutating-props': ['error', { shallowOnly: true }],` answering 1 -- and by the three 0 answers for
       `eslint-disable` below. The config's comments stand untouched; 0 behavior changed. */
    expect(count(chromeSource, 'eslint-disable')).toBe(0);
    expect(count(browseSource, 'eslint-disable')).toBe(0);
    expect(count(compositionSource, 'eslint-disable')).toBe(0);
  });

  it('the rung is named, not assumed: this project has no component-mounting harness, so nothing here mounts', () => {
    // `@vue/test-utils` (or any mount helper) answering 0 in `package.json` is the measurable form of G46's rung:
    // a wrapper test proves props -> value, a source-shape test proves who owns which name, and only the browser
    // answers "the drawer opened". If a harness ever lands, this pin moves with it - and the G50 test pairs with it.
    expect(count(packageSource, 'test-utils')).toBe(0);
  });

  it('the night hljs shield scopes .hljs under BOTH night flags in style.css, 0 !important', () => {
    /* 2026-12-18 (night-editor hljs row, option A, at the owner's ordered word). THE RUNG: a fence color is
       invisible to lint, typecheck and build, so the shipped bytes are pinned here -- declaration-shaped needles
       on `styleSource` / `hljsShield` (G50 again: only the 13-rule region is counted where the file's own older
       comments quote `!important`). WHAT STANDS: one base rule gated on `body.body--dark` AND `.vditor--dark`,
       (0,3,1) against the vendor sheet's `.hljs` at (0,1,0), and 0 `!important` in the region -- vendor loses on
       specificity alone. */
    expect(styleSource.indexOf('body.body--dark .vditor--dark .hljs {')).toBeGreaterThan(-1);
    expect(count(styleSource, 'body.body--dark .vditor--dark .hljs {')).toBe(1);
    expect(count(hljsShield(), '!important')).toBe(0);
  });

  it('the night token map ships the github-dark twins, section substituted for contrast', () => {
    /* 2026-12-18 (same row). github-dark's own `.hljs-section` blue #1f6feb measures 2.64 on the fence bg
       #2f363d -- under the 3.0 floor -- so the map ships the same sheet's #79c0ff (6.29) there: the file answers
       0 for `color: #1f6feb` as a value, 1 for the section rule, and the rule's own color line is #79c0ff (the
       `color: #79c0ff;` needle alone is 2 -- the callout block quotes the same hex -- so the color is read off
       the section rule itself). The addition/deletion rules ship github-dark's own chips, each spelled once:
       #aff5b4 on #033a16 (10.21), #ffdcd7 on #67060c (10.24). */
    expect(count(styleSource, 'color: #1f6feb')).toBe(0);
    expect(count(styleSource, 'body.body--dark .vditor--dark .hljs-section {')).toBe(1);
    expect(styleSource).toMatch(/\.hljs-section \{\n  color: #79c0ff;/);
    expect(count(styleSource, 'background-color: #033a16;')).toBe(1);
    expect(count(styleSource, 'background-color: #67060c;')).toBe(1);
  });

  it('the night fence wears the chat face and the chip wears the chat chip hex', () => {
    /* 2026-12-18 (same row, second act, at the owner's ordered comparison with the Assistant chat): a fence face is
       as invisible to the four runs as a token color, so the shipped bytes are pinned again -- the two new rules
       by selector-and-brace, and each by its one declaration. WHY THE CHIP RULE IS SPELLED THROUGH
       `.vditor-reset`: `count(styleSource, 'body.body--dark .vditor--dark .hljs {')` above answers 1 and must stay
       1, so this act adds 0 rule of that exact shape -- it rides (0,4,1) through `.vditor-reset` and outranks the
       committed base rule at (0,3,1) by specificity instead of position. THE HEXES are the chat's own night pair:
       #2c2c32 = --sc-input-bg (`assistant.css:66`), #3a3a42 = --sc-border (:65). */
    /* 2026-12-19 RE-TAKE (the ABC NOTATION PAPER act, the owner's ordered ai-tab fix): the selector needle moved
       to RULE SHAPE (selector line + the rule's own declaration line) because the NIGHT ABC NOTATION PAPER block
       quotes the owner's report VERBATIM -- his quote spells this very selector and its face hex as one prose
       line, and committed text is not rewritten to dodge a quote. The house way, same as the hljs-section note
       above: read the fact off the rule body. The shape answers 1 -- one rule of that shape still ships, and the
       paper act added 0 fence rule. The face-hex prose count moves 1 -> 2 for the same quote, re-taken below;
       the border and chip hexes answer 1 still. */
    expect(count(styleSource, 'body.body--dark .vditor--dark .vditor-reset pre {\n  background: #2c2c32;')).toBe(1);
    expect(count(styleSource, 'body.body--dark .vditor--dark .vditor-reset .hljs {')).toBe(1);
    /* 2026-12-19 RE-TAKE (same act): the face-hex count moves 1 -> 2 with 0 chip rule touched -- the owner's
       verbatim quote spells this very declaration as prose (a one-line quote; 0 rule added). */
    expect(count(styleSource, 'background: #2c2c32;')).toBe(2);
    expect(count(styleSource, 'border: 1px solid #8b949e;')).toBe(1);
    expect(count(styleSource, 'background: #3a3a42;')).toBe(1);
  });

  it('the chip act is an append: 2 rules, 0 color line, 0 flag, committed base line intact', () => {
    /* 2026-12-18 (same row). THE APPEND-ONLY PROOF: the region measured here starts at THIS act's first rule --
       past every older comment that quotes `!important` (G50 again) and past the committed 13-rule map -- so a
       `color:` count of 0 means 0 token rule was retouched and 0 chip color was added (a chip color at (0,4,1)
       would have flattened the 12 token rules below it at (0,3,1)). Beside it, the committed base line
       `background: #2f363d;` still answers exactly 1: the block above was appended to, never rewritten. */
    const chipFaceAt = styleSource.indexOf('body.body--dark .vditor--dark .vditor-reset pre {');
    expect(chipFaceAt).toBeGreaterThan(-1);
    const chipAct = styleSource.slice(chipFaceAt);
    expect(count(chipAct, 'color:')).toBe(0);
    expect(count(chipAct, '!important')).toBe(0);
    /* 2026-12-19 RE-TAKE (the ABC NOTATION PAPER act): this region now runs to the sheet's end and carries
       THREE closing braces of rule -- the committed two chip rules plus the appended paper rule -- and the
       owner's quoted rule inside that block's comment spells its own closing brace, so the count is 4, re-taken.
       The color census 0 stands: the paper rule writes 0 color line and its comment quotes none either. */
    expect(count(chipAct, '}')).toBe(4);
    expect(count(styleSource, 'background: #2f363d;')).toBe(1);
  });
});
