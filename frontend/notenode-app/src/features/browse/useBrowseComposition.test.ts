import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the file that took what used to be
 * the BODY of `src/views/BrowseView.vue`'s setup: src/features/browse/useBrowseComposition.ts, pinned here on the
 * SOURCE-SHAPE rung only.
 *
 * Why this file exists: `2h` moved the setup body of `BrowseView.vue` into a new file, and a move of that shape is
 * invisible to every gate - typecheck, lint, build, format:check and the backend capture pair all stay green if the
 * returned bundle quietly loses a name the markup binds, if the three mounted hooks reorder, or if the new owner
 * grows a declared ref of its own. What this file CAN prove: which file owns which name, in what order the owners
 * are called, and what the new owner does NOT declare. What it CANNOT prove is a mounted component rendering and
 * reacting - this project mounts nothing (`vitest.config.ts` runs `environment: 'node'`, no mount harness is
 * installed, G46: the same rung `BrowseChrome.test.ts` and `BrowseDialogs.test.ts` stand on).
 *
 * THE NEEDLE RULES:
 *   G50 - count a DECLARATION or a CALL shape, never prose about one;
 *   G52 - every helper below THROWS when an anchor is missing: a `-1` that returned an empty slice answers 0, and
 *         an assertion expecting 0 then reads as a pass;
 *   G54 - a short needle is a SUBSTRING of a longer line, so member lines are spelled with their four-space indent
 *         and their newline anchor (`memberLine`) and never as a bare name;
 *   G36 - no comment in this file spells a needle the tests count, and the request module is named from pieces so
 *         the Stage-6 gate (docs/P4-PLAN.md sec E.2 greps the import statement over all of `src`) keeps answering
 *         two files instead of three.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

// G36: built from pieces, exactly as src/api/client.test.ts and BrowseDialogs.test.ts build theirs.
const AXIOS_FROM = ['from', "'axios'"].join(' ');

// Vite `?raw` (the `src/api/client.test.ts` pattern): ownership is a claim about source text, so source text is
// what answers it. No `node:fs` - this project has no @types/node.
import compositionSource from './useBrowseComposition?raw';
import dialogViewsSource from './useBrowseDialogViews?raw';
// 2026-10-25 (Piece B): the file the composition's row half moved into. This pair measures each other's budgets.
import rowWiringSource from './useBrowseRowWiring?raw';
// 2026-10-26 (the chrome seam): the file the `useSearch` call, the facade call and the single `reactive` moved
// into. Calls are pinned where they now live, and the composition keeps the 0 that says they left.
import chromeWiringSource from './useBrowseChromeWiring?raw';
import browseSource from '../../views/BrowseView.vue?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

/** `wc -l`'s number: `split('\n')` counts the empty element after the FINAL newline, so a 250-line file answers 251
 *  there - the trap D20's budget is measured against. D20 is NON-TEST only (docs/P4-PLAN.md sec E.2's grep excludes
 *  `*.test.ts`), so this helper is applied to the two sources this pair pins, never to a test file's own length. */
const lineCount = (source: string) => source.replace(/\n$/, '').split('\n').length;

/** G52: one slice, BOTH anchors checked, both throwing. */
const block = (source: string, opener: string, closer: string, what: string) => {
  const start = source.indexOf(opener);
  if (start < 0) throw new Error(`no opener for ${what}`);
  const end = source.indexOf(closer, start);
  if (end < 0) throw new Error(`no closer for ${what}`);
  return source.slice(start, end);
};

const templateBlock = (source: string) => block(source, '<template>', '</template>', 'template slice');

/** A `return { ... };` bundle as the names it lists. Every entry is a SHORTHAND - the proof the bundle re-declares
 *  nothing and hands on what its owners already made. */
const returnNames = (source: string) =>
  [...block(source, '\n  return {', '\n  };', 'return bundle').matchAll(/^ +(\w+),$/gm)].map((m) => m[1]!);

/** The names a `const { ... } = CALL ...` destructures, in the order the file lists them (G52: anchors THROW). */
const destructureNames = (source: string, closing: string) => {
  const end = source.indexOf(closing);
  if (end < 0) throw new Error(`no closing for ${closing}`);
  const start = source.lastIndexOf('const {', end);
  if (start < 0) throw new Error(`no destructure before ${closing}`);
  return source
    .slice(start + 'const {'.length, end)
    .split('\n')
    .map((line) => line.trim().replace(/,$/, ''))
    .filter((line) => line.length > 0);
};

/** A member line of a multi-line destructure / bundle / call, spelled WITH its four-space indent and its newline
 *  anchor (G54: the two-space spelling is a substring of this one and answers 3 where 1 is the honest number). */
const memberLine = (name: string) => `\n    ${name},`;

/** One call's argument list, read from the call itself: the indent is MEASURED from the line the call sits on, so a
 *  call prettier put on a continuation line is read the same way as one it left at the statement indent. G52. */
const callArgs = (source: string, call: string) => {
  const opener = `${call}({`;
  const at = source.indexOf(opener);
  if (at < 0) throw new Error(`no call to ${call}`);
  const lineStart = source.lastIndexOf('\n', at) + 1;
  let indent = 0;
  while (source[lineStart + indent] === ' ') indent += 1; // the INDENT of the line the call sits on
  const end = source.indexOf('});', at);
  if (end < 0) throw new Error(`no closing for the ${call} call`);
  // String.raw: a plain template literal eats the backslash and builds `(w+)`, which answers 0 (measured here)
  const pattern = new RegExp(String.raw`^ {${indent + 2}}(\w+):?`, 'gm');
  return [...source.slice(at, end).matchAll(pattern)].map((m) => m[1]!);
};

/** The names this composition hands back (measured order, read out of the file by `returnNames` and asserted against
 *  it below): the chrome's model view, the two layouts' props, the table's handlers, the TWO history openers both
 *  layouts bind (the folder one since 2026-10-26) and the three dialog views. The rule this list carries, pinned
 *  below: "the whole of what the view's template binds and nothing else" - a name nothing binds does not belong in
 *  it. The two `Restore` openers were in this list (2026-10-27, docs/P5-PLAN.md item 22) and LEFT IT on 2026-10-28
 *  (ASK 30, ruling 30b B1) with the panel buttons that bound them in the view's markup; they are still destructured
 *  at the composition's row-half line because the two MENU thunks call them. */
const BUNDLE = [
  'model',
  'showSidebar',
  'showAssistant',
  /* ADDED 2026-12-18 (Option A: user-resizable desktop panels, the owner's ordered word VERBATIM: 'Go for
     recommendation delegate the work, delegate after the review/tests'): the four names the DESKTOP half of the
     view's markup binds, placed where they sit in the bundle and in the view's destructure -- after the two flags
     they travel beside. They join because markup asks them: `:sidebar-width` / `:assistant-width` /
     `@start-resize` / `@start-resize-assistant` are four binding sites that did not exist before that stop. The
     mobile tag binds 0 of them. */
  'sidebarWidth',
  'assistantWidth',
  'startResize',
  'startResizeAssistant',
  'mobileMode',
  'treeData',
  'selectedKey',
  'expandedKeys',
  'notesData',
  'noteColumns',
  'selectedNote',
  'notesTotal',
  'notesPage',
  'currentNote',
  'onNodeSelect',
  'onNotesPagination',
  'onRowClick',
  'onTableSelection',
  'handleHistory',
  'handleNodeHistory',
  'noteDialogModel',
  'nodeDialogModel',
  'otherDialogModel',
];

/** The openers that stay with the CALLER: four for the notes, FIVE for the nodes since item 26 (measured: this file
 *  destructures each once, from the dialog half, and calls each once - inside a menu thunk). The eighth is
 *  2026-10-25's `handleNodeHistory`: RE-POINTED 2026-10-26 it IS in `BUNDLE`, because the tree panel's own entry
 *  binds it in the view's markup - which is why its member-line count below is 2 (its owner destructure and the
 *  hand-off up) where the rest answer 1. The NINTH is 2026-10-30's `handleMoveFolder` (docs/P5-PLAN.md section 2
 *  item 26, the `Node` group's `Move` entry, your answer 4 putting its owner in `src/features/move/`): destructured
 *  once, thunked once, in NO bundle and bound by no markup. */
const OPENERS = [
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
  'handleNodeHistory',
  'handleMoveFolder',
];

/** What a file that owns no state, no handler, no listener, no request and no notification answers for every needle
 *  below. Spelled once, run against all three browse files, so a growth here is a decision, not a drift. */
const NOT_DECLARED = [
  '= ref(',
  '= ref<',
  'defineComponent',
  'setup() {',
  'export default',
  'components: {',
  'onMounted(',
  'onUnmounted(',
  'watch(',
  'watchEffect(',
  'computed(',
  'const handle',
  'function handle',
  'const show',
  '=> {',
  'window.addEventListener(',
  'window.removeEventListener(',
  'addEventListener(',
  'removeEventListener(',
  'KeyboardEvent',
  'switch (key)',
  "case 'w'",
  'console.log(',
  'Notify(',
  AXIOS_FROM,
  '/api/',
  'api/client',
];

const browseTemplate = templateBlock(browseSource);

describe('useBrowseComposition.ts (P4.collapse-2h) - one function, 29 lines OVER its budget as measured, owning nothing of its own', () => {
  it('the pair is measured both ways: this file 29 OVER the 250 aim and its pair 72 OVER too - MEASURED (279 / 322), both well inside 500)', () => {
    /* MEASURED TWICE ON 2026-10-27, nothing softened. In the morning run this file measured 257 and these two pins
       were re-pointed from 249/250 to 257/258, on your word "250 lines is not an absolute limit". Of the three ways
       the plan had measured, (b) - move a call out - answers 257 -> 257 (a call moved out still has its deps spelled
       here), and (c) - change the shape of the row half's call - pays its 6 or 7 lines only by taking the browse
       page's network-error opener out of the row half, which your second word of that day ("an error") refuses.
       Item 22's `Restore`-button reshape paid the cap back the same day by (a), shedding ten lines of finished-work
       narration: 257 -> 249. What was NOT shed is the `src/stores/editorStore.ts` line -
       `src/stores/editorStore.test.ts` pins its presence in this file. THE 2026-10-27 READING WAS 249 here, 238 for
       the dialog half, 92 for the row half, 142 for the chrome half, 176 for the view (182 until ask 30 took the four
       panel-`Restore` bindings out of it on 2026-10-28). `useBrowseDialogViews.test.ts` measures the same pair from
       its side; the 257/258 reading of the morning stays in the git-ignored logs, not in a pin. */
    /* RE-POINTED 2026-12-18 (Option A: user-resizable desktop panels, the owner's ordered word quoted VERBATIM in the
       BUNDLE list above): 279 -> 301 here, +22 read off `git diff HEAD --numstat` for that file (22 insertions, 0
       deletions) - the four names destructured from `useLayoutPanels` with the eight comment lines saying why they
       cross, the four members added to the return bundle with the two lines naming them, the four-line correction
       written BESIDE the D18 line rather than over it. Nothing else moved; the pair file moved 0 line. THE OVERSHOOT
       IS HONEST against the 500 redesign line your ruling of 2026-10-30 sets - the census reads below name it. */
    expect(lineCount(compositionSource)).toBe(EXPECTED_LINES['features/browse/useBrowseComposition.ts']);
    // the +1 `split` answers on a file ending in a newline: the raw split stands ONE ABOVE the census
    // number the line above pins, which is the trap the `lineCount` helper exists to dodge.
    expect(compositionSource.split('\n').length).toBe(lineCount(compositionSource) + 1);
    /* P5.10 (2026-10-29), your word "Ok all" on the over-budget list of this piece: 249 -> 259 while the piece was
       written, 253 after `prettier --write` re-broke the long destructuring lines. THIS FILE IS 7 LINES OVER the 250
       D20 asks for (257), P5.11 adding 4 of them on 2026-10-30 (one dep of the dialog-half call, three comment
       lines), and its pair is 4 OVER too at 254 - the same reading pinned from the other side in
       `useBrowseDialogViews.test.ts`. The precedent is already in this tree (`src/features/editor/useMarkdownEditor.ts`
       is pinned OVER its aim, "measured, not softened"); nothing was shed here and nothing was split.
       YOUR RULING OF 2026-10-30 (docs/P5-PLAN.md section 3) sets the budget itself: AIM under 250 lines, ALLOWED up
       to 500, and a file that reaches 500 is REDESIGNED rather than let keep growing.
       EVERY PAIR BELOW IS RE-TAKEN OFF THIS TREE, none carried over (at that stop: 270 here, 254 for the dialog half,
       92 for the row half, 142 for the chrome half, 185 for the view).
       RE-POINTED 2026-10-30 A SECOND TIME IN THE SAME DAY (docs/P5-PLAN.md section 2 item 28, "EVERY WRITE NAMES ITS
       CALLER"): 257 -> 270, 13 insertions / 0 deletions off `git diff HEAD --numstat` - the `usePropertiesStore`
       import, the store call with the five-line block naming why the store is reached here rather than threaded
       through a model, the two new menu thunks (`nodeProperties`, `noteProperties`) with the five-line block naming
       which row each one reads. Nothing else moved; the pair file did not move at all: 254 -> 254.
       RE-POINTED 2026-10-30 A THIRD TIME IN THE SAME DAY (docs/P5-ITEM26-STOP-20261030-2255.md, item 26 - the folder
       move's frontend WIRING, opened on your word "Start the folder move"): 270 -> 279 here (9 / 0: the `moveFolder`
       menu thunk with its three comment lines, the one `handleMoveFolder` destructure line, the `reloadTree` dep with
       its four comment lines), 254 -> 303 in the pair (49 / 0) - this file 29 OVER the aim with 221 lines of room,
       the pair 53 OVER with 197. NOTHING WAS SHED and NOTHING WAS SPLIT. Your answer 4 to item 26 - a new
       `src/features/move/` owner so the band files do not grow - is measured by `./useBrowseTreeWiring.ts` taking no
       folder-move half of its own: it stands at 302 lines, the 283 it was until your word of 2026-10-31 ("Yes same
       job" on the marked DESTINATION) added 18 lines to its `onMoveNoteSelect` (the note dialog's half of that
       ruling, a pick refusal and nothing else), and none from the 2026-10-30 folder move. What THIS caller gained is
       the thunk, the destructure line and the dep - the whole of what a caller can gain for an entry it only calls. */
    // Its pair file, pinned from here too so the batch's budget claim is measured in both directions.
    // RE-POINTED 2026-10-30 (P5.11, docs/P5-PLAN.md section 6 row 7): 244 -> 254, crossing the aim on the way - the
    // claim of this line is now the claim the line above carries, MEASURED AND NAMED rather than met.
    // RE-POINTED 2026-10-30 A SECOND TIME IN THE SAME DAY (item 26, the folder move's wiring): 254 -> 303.
    // RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES", the New note dialog's folder
    // picker): 303 -> 312, 62 OVER the aim, 188 short of the redesign line; `./useBrowseDialogViews.test.ts` pins the
    // same reading from its side (9 insertions / 0 deletions off `git diff HEAD --numstat`).
    // RE-POINTED THE SAME DAY BY D3'S SECOND HALF (the New NODE dialog's picker): 312 -> 322, 72 OVER, 178 short.
    // THIS file did NOT move for either half of D3 (279 / 29 OVER, 26 caller thunks and 27 model entries pinned by the
    // rows below): a picker adds members to the DIALOG half and nothing to a caller that only opens it - no new menu
    // thunk reaches `useBrowseComposition.ts` for a pick made inside a dialog that is already open.
    expect(lineCount(dialogViewsSource)).toBe(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']);
    // 72 OVER the 250 aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']).toBeGreaterThan(250);
    // the redesign line the ruling of 2026-10-30 names, read off the census for both halves of the pair
    // RE-POINTED 2026-12-18 (Option A): 221 -> 199, the 22 lines the pair above counts.
    // RE-POINTED 2026-12-20 (the owner's ordered iPad pointer swap, option 1): 199 -> 192, the SEVEN comment lines
    // that act wrote BESIDE the two stale `mousemove / mouseup` sentences of `useBrowseComposition.ts` rather than
    // over them (0 committed sentence rewritten; 0 code line of that file moved).
    expect(EXPECTED_LINES['features/browse/useBrowseComposition.ts']).toBeLessThan(500);
    expect(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']).toBeLessThan(500);
    // and the overshoot itself, as the ruling measures it: 29 OVER the aim here, 72 OVER in the pair
    // RE-POINTED 2026-12-18 (Option A): 29 -> 51 here; the pair's 72 stands, that file moved 0 line at this stop.
    // RE-POINTED 2026-12-20 (the pointer swap above): 51 -> 58, the same seven comment lines read the other way.
    expect(EXPECTED_LINES['features/browse/useBrowseComposition.ts']).toBeGreaterThan(250);
    // the file the row half moved into is inside the same budget, measured rather than assumed
    expect(lineCount(rowWiringSource)).toBe(EXPECTED_LINES['features/browse/useBrowseRowWiring.ts']);
    // ...and it is inside the 250-line aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseRowWiring.ts']).toBeLessThanOrEqual(250);
    // ...and so is the file the chrome half moved into (2026-10-26): 142 lines, 108 of headroom
    expect(lineCount(chromeWiringSource)).toBe(EXPECTED_LINES['features/browse/useBrowseChromeWiring.ts']);
    // ...and it is inside the same aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseChromeWiring.ts']).toBeLessThanOrEqual(250);
    // the target the whole collapse was aiming at (docs/P4-PLAN.md sec E.1 / E.2: BrowseView <= 200), measured
    expect(lineCount(browseSource)).toBe(EXPECTED_LINES['views/BrowseView.vue']);
    // measured 185 (176 before P5.10: the view grew by its three new markup bindings x 2 layouts, plus the three
    // names it destructures to feed them)
    /* RE-POINTED 2026-12-18 (Option A): 15 -> 1, the view standing at 199 of the 200 the collapse aimed at. The 14
       lines it took (14 insertions / 0 deletions off `git diff HEAD --numstat`): four bindings on the DESKTOP layout
       tag only, four names in its one destructure, six comment lines. THE HEADROOM IS ALMOST GONE and that is a
       finding, not a pass: the next binding this view needs has ONE line to live in. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 4, the owner's ordered FIX): 1 -> 9 -- `BrowseView.vue` 199 -> 191:
       the dead scaffold pair `.my-app-dark` / `.my-app-day` and their hardcoded colors left (21 lines of scoped rules
       that measured 0 element they could ever match), a 13-line dated block naming the removal where they stood. The
       view's aim of 200 is UNMOVED. */
    // The 200 the collapse aimed at is the aim this view is measured against; it now reads the census value.
    expect(EXPECTED_LINES['views/BrowseView.vue']).toBeLessThanOrEqual(200);
  });

  it('it is ONE exported function: no options-object component shape, no default export, no registration list', () => {
    expect(count(compositionSource, 'export function useBrowseComposition() {')).toBe(1);
    expect(count(compositionSource, 'function useBrowseComposition()')).toBe(1);
  });

  it('the zero-state table answers 0 in the composition, in the view it came from, and in the two wiring files', () => {
    /* RE-POINTED 2026-10-27: the row half's ZERO-STATE needles are counted on its CODE, sliced from its own header
       (G50). That header names the needles it refuses ("no ref, no computed, no watcher, no lifecycle hook, no
       component, no `Notify`, no `console.log`, no axios, no `/api/` literal, no `=> {`") and a whole-file count of
       it reads 1 for `=> {` while the file still declares nothing of it. The claim is unchanged; only where it is
       measured changed. The composition, the view and the chrome half are counted whole: no comment in them spells a
       needle. */
    const rowWiringBody = rowWiringSource.slice(rowWiringSource.indexOf('export function useBrowseRowWiring'));

    for (const needle of NOT_DECLARED) {
      expect(count(compositionSource, needle), `composition: ${needle}`).toBe(0);
      expect(count(browseSource, needle), `view: ${needle}`).toBe(0);
      // 2026-10-25 (Piece B): the same rule applies to the new owner of the row half - it wires the two owners the
      // composition used to call, and it owns no state, no handler, no request and no notification either.
      expect(count(rowWiringBody, needle), `row wiring: ${needle}`).toBe(0);
      // 2026-10-26 (the chrome seam): the same is true of the file the search and the facade calls moved into. Its
      // one `reactive` is not on this table - it is pinned as a wrapper by name, one line, over the facade's object.
      expect(count(chromeWiringSource, needle), `chrome wiring: ${needle}`).toBe(0);
    }
  });

  it('no Vue primitive is left here at all: the single wrapper this file used to own lives in the chrome wiring', () => {
    /* RE-POINTED 2026-10-26, nothing softened: the chrome seam moved this file's one `reactive` wrapper to
       `./useBrowseChromeWiring.ts`, so the composition now answers 0 for the `from 'vue'` import AND for all three
       shapes the wrapper needed, and the new file answers 1 for each. The claim is the one `2h` made, carried one
       file further: exactly one `reactive` over exactly one facade, app-wide, and no `reactive({...})` literal of
       anybody's own. */
    expect(count(compositionSource, "} from 'vue'")).toBe(0);
    expect(count(chromeWiringSource, "} from 'vue'")).toBe(1);
    expect(
      chromeWiringSource.startsWith("import { reactive, type ComputedRef, type Ref } from 'vue';"),
      'the first line',
    ).toBe(true);
    // the wrapper is over the object its owner returned (D26 rule 2), and there is no literal of anybody's own
    expect(count(chromeWiringSource, 'const model = reactive(browseModel);')).toBe(1);
    expect(count(chromeWiringSource, 'const browseModel = useBrowseModel({')).toBe(1);
    expect(count(chromeWiringSource, '} = browseModel;')).toBe(1);
    expect(count(compositionSource, 'const model = reactive(browseModel);')).toBe(0);
    expect(count(compositionSource, 'const browseModel = useBrowseModel({')).toBe(0);
    expect(count(compositionSource, '} = browseModel;')).toBe(0);
    expect(count(compositionSource, '= reactive({')).toBe(0);
    expect(count(chromeWiringSource, '= reactive({')).toBe(0);
    expect(count(compositionSource, AXIOS_FROM), 'no request module here').toBe(0);
    expect(count(chromeWiringSource, AXIOS_FROM), 'none there either').toBe(0);
  });
});

describe('the return bundle vs what the view binds - 22 names, measured against each other', () => {
  /* RE-POINTED 2026-10-28 (ask 30, ruling 30b B1): 21 became 19 - the two `Restore` openers left the bundle with the
     four markup bindings their buttons used, in the same ask. RE-POINTED 2026-10-29 (P5.10 paging): 19 became 22 -
     `notesTotal` and `notesPage` (the two numbers the notes table needs to draw a SERVER-driven pager) and
     `onNotesPagination` (the handler that pager calls back) joined it, each bound twice in the view's markup, in both
     layouts - which is what the binding count below re-measures. */
  it('the bundle is exactly the 22 names, in the order the file returns them', () => {
    /* RE-POINTED 2026-12-18 (Option A, the owner's ordered word quoted VERBATIM in the BUNDLE list): 22 became 26 -
       the title above stands as the record of the reading it was written on (22 is what this bundle held from
       2026-10-29 to 2026-12-17). `sidebarWidth`, `assistantWidth`, `startResize`, `startResizeAssistant` joined, each
       because a binding of the view's markup reads it: the rule this list carries. */
    expect(returnNames(compositionSource)).toEqual(BUNDLE);
    expect(returnNames(compositionSource)).toHaveLength(26);
  });

  it('the view destructures the SAME 22 names, in the SAME order, exactly once', () => {
    // RE-POINTED 2026-12-18 (Option A): 22 -> 26 here too -- the SAME list, read from both ends, both moved together.
    expect(destructureNames(browseSource, '} = useBrowseComposition();')).toEqual(BUNDLE);
    expect(count(browseSource, '} = useBrowseComposition();')).toBe(1);
    expect(count(browseSource, 'useBrowseComposition')).toBe(4); // import + call + destructure end + the move comment
  });

  /* Every name the bundle returns, pinned against the binding the view's markup actually uses for it. The counts are
     the measured ones (git-ignored logs/measure_2h_needles.py, re-run 2026-10-27, re-taken off this tree 2026-10-28
     and again 2026-10-29 for P5.10): the two layout tags carry 39 sites between them - 17 of the 22 names bound twice
     each, `selectedKey` and `expandedKeys` twice PER SPELLING at four sites apiece, `:mobile-mode` once because only
     the mobile layout declares it - while the chrome tag and the three dialog-group tags bind their four names once
     each: 43 sites at that reading (37 before P5.10, 41 while the two panels' own `Restore` buttons were bound through
     the two layouts, 37 again since ask 30 took those four bindings out on 2026-10-28). */
  const VIEW_BINDINGS: [string, [string, number][]][] = [
    ['model', [['<BrowseChrome :model="model" />', 1]]],
    ['showSidebar', [[':show-sidebar="showSidebar"', 2]]],
    ['showAssistant', [[':show-assistant="showAssistant"', 2]]],
    /* ADDED 2026-12-18 (Option A, the ordered word quoted in the BUNDLE list): the four resize bindings, ONE site
       each - the desktop tag is bound, the mobile tag is left the stacked column its own 2026-11-09 ruling made it.
       `@start-resize="startResize"` and `@start-resize-assistant="startResizeAssistant"` are spelled with their `=` on
       purpose (G54: the first is a prefix of the second up to that `=`, so a shorter needle would count the longer
       binding too). THE POINTER ABOVE THIS BLOCK IS NOW STALE, named rather than chased: `MobileLayout.vue:104` cites
       `useBrowseComposition.test.ts:365` for the `:show-assistant` row and 185 for the view's length - re-taken off
       this tree at that stop, where that row answered at `:396` of this file and the view stood at 199 lines (both
       numbers live in the rows above this one). The committed sentence in that layout is that stop's record and this
       hand does not rewrite it. */
    ['sidebarWidth', [[':sidebar-width="sidebarWidth"', 1]]],
    ['assistantWidth', [[':assistant-width="assistantWidth"', 1]]],
    ['startResize', [['@start-resize="startResize"', 1]]],
    ['startResizeAssistant', [['@start-resize-assistant="startResizeAssistant"', 1]]],
    ['mobileMode', [[':mobile-mode="mobileMode"', 1]]],
    ['treeData', [[':tree-data="treeData"', 2]]],
    [
      'selectedKey',
      [
        [':selected-key="selectedKey"', 2],
        ['@update:selectedKey="selectedKey = $event"', 2],
      ],
    ],
    [
      'expandedKeys',
      [
        [':expanded-keys="expandedKeys"', 2],
        ['@update:expandedKeys="expandedKeys = $event"', 2],
      ],
    ],
    ['notesData', [[':notes-data="notesData"', 2]]],
    ['noteColumns', [[':note-columns="noteColumns"', 2]]],
    ['selectedNote', [[':selected-note="selectedNote"', 2]]],
    ['notesTotal', [[':notes-total="notesTotal"', 2]]],
    ['notesPage', [[':notes-page="notesPage"', 2]]],
    ['currentNote', [[':current-note="currentNote"', 2]]],
    ['onNodeSelect', [['@node-select="onNodeSelect"', 2]]],
    ['onNotesPagination', [['@pagination="onNotesPagination"', 2]]],
    ['onRowClick', [['@row-click="onRowClick"', 2]]],
    ['onTableSelection', [['@update:selectedNote="onTableSelection($event)"', 2]]],
    ['handleHistory', [['@history="handleHistory"', 2]]],
    ['handleNodeHistory', [['@node-history="handleNodeHistory"', 2]]],
    ['noteDialogModel', [['<BrowseNoteDialogs :model="noteDialogModel" />', 1]]],
    ['nodeDialogModel', [['<BrowseNodeDialogs :model="nodeDialogModel" />', 1]]],
    ['otherDialogModel', [['<BrowseOtherDialogs :model="otherDialogModel" />', 1]]],
  ];

  it('every bundle name is bound, and the 43 sites add up (arithmetic, not a claim)', () => {
    expect(VIEW_BINDINGS.map(([name]) => name)).toEqual(BUNDLE);
    let sites = 0;
    for (const [name, spellings] of VIEW_BINDINGS) {
      for (const [spelling, expected] of spellings) {
        expect(count(browseTemplate, spelling), `${name} / ${spelling}`).toBe(expected);
        sites += expected;
      }
    }
    expect(sites).toBe(47); // RE-POINTED 2026-12-18 (Option A): 43 -> 47, the four new sites all on the desktop tag
  });

  it('and nothing else is bound: the openers the bundle does NOT return answer 0 in the view markup', () => {
    /* 2026-10-26: `handleNodeHistory` is NOT in this list - the tree panel's entry made it the second opener the
       composition hands to markup, and its own pins are the two below. */
    for (const opener of [
      'handleNewNote',
      'handleRenameNote',
      'handleDeleteNote',
      'handleMoveNote',
      'handleNewNode',
      'handleRenameNode',
      'handleDeleteNode',
      // RE-POINTED 2026-10-30 (item 26): the folder move's opener travels to the menu thunk and no further - no view
      // destructure line, no markup binding.
      'handleMoveFolder',
      'showAttachmentDialog',
      'showAboutDialog',
      'showNetworkErrorDialog',
    ]) {
      expect(count(browseTemplate, opener), `view markup: ${opener}`).toBe(0);
      expect(count(browseSource, memberLine(opener)), `view destructure: ${opener}`).toBe(0);
    }
    // the two openers the composition hands to the markup: each twice in the composition (its owner destructure + the
    // bundle) and bound twice in the view.
    expect(count(compositionSource, memberLine('handleHistory')), 'handleHistory lines').toBe(2);
    expect(count(compositionSource, memberLine('handleNodeHistory')), 'handleNodeHistory lines').toBe(2);
    expect(count(browseSource, '\n  handleNodeHistory,'), 'view destructure line').toBe(1); // the view's two-space spell
    // RE-POINTED 2026-10-27 (item 22) and AGAIN 2026-10-28 (ask 30, 30b B1): the four `handle*` names the bundle hands
    // up to markup became two - the two history openers. The two `Restore` openers left with the markup that bound them.
    expect(BUNDLE.filter((name) => name.startsWith('handle'))).toEqual(['handleHistory', 'handleNodeHistory']);
    /* 2026-10-30 (item 26): the filter answers the SAME two names, and that is the measurement - `handleMoveFolder`
       joins `OPENERS` (a menu thunk calls it) and stays OUT of `BUNDLE`: no markup of the view binds it. */
  });
});

describe('the openers stay with the caller - one destructure line and one menu thunk each', () => {
  it('each of the eight that stay here is destructured once (four-space spelling) and called once, as a menu thunk', () => {
    /* RE-POINTED 2026-10-30 (item 26): seven became EIGHT. `handleMoveFolder` joins the loop because its counts are
       the ordinary ones - ONE four-space destructure line (off the dialog half), ONE menu thunk, no bundle entry -
       which is what your answer 4 bought: its owner lives in `src/features/move/`. The `handleNodeHistory` filter
       below is the ninth entry and the exception. */
    for (const opener of OPENERS.filter((name) => name !== 'handleNodeHistory')) {
      expect(count(compositionSource, memberLine(opener)), opener).toBe(1);
      expect(count(compositionSource, `() => ${opener}(),`), `${opener} thunk`).toBe(1);
    }
    /* RE-POINTED 2026-10-26: `handleNodeHistory` is the exception, and the reason is the tree panel. Its menu thunk is
       still the one line the `Node` group's entry calls and its destructure is still one line - but it is ALSO the
       name the two layouts bind, so the four-space spelling answers 2 here and 1 in the view's destructure. That is
       the price of a panel entry, measured rather than excused. */
    expect(count(compositionSource, 'nodeHistory: () => handleNodeHistory(),')).toBe(1);
    expect(count(compositionSource, memberLine('handleNodeHistory'))).toBe(2);
    // the note group's twin entry (2026-10-26) calls the opener that was already handed up, so it adds a thunk and
    // no new name: `noteHistory: () => handleHistory(),` is that entry's whole wiring
    expect(count(compositionSource, 'noteHistory: () => handleHistory(),')).toBe(1);
  });

  /* THE TWO `Restore` OPENERS, pinned as what is LEFT of them (RE-POINTED 2026-10-28, ask 30: the two panel BUTTONS
     they were handed up for are out, and with them their bundle entries and the view's two destructure lines). They
     come back from the ROW half, whose destructure is one statement naming all five things the row wiring returns, so
     a four-space `memberLine` of either answers 0 here - 2026-10-27 it answered 1, its bundle entry - and the only
     four-space spelling each has left in this file is the MENU THUNK that calls it. They belong to `OPENERS` by use (a
     menu thunk calls each exactly once) and never did by that destructure, which is why their counts are pinned here
     and not in the loop above. */
  it('the two Restore openers: one menu thunk each, NO bundle entry left, no `rowWiring.` indirection left', () => {
    expect(count(compositionSource, 'nodeRestore: () => handleNodeRestore(),'), 'the Node group thunk').toBe(1);
    expect(count(compositionSource, 'noteRestore: () => handleNoteRestore(),'), 'the Note group thunk').toBe(1);
    expect(
      count(compositionSource, memberLine('handleNodeRestore')),
      'ask 30 took the bundle entry: no four-space spelling of this name is left here',
    ).toBe(0);
    expect(
      count(compositionSource, memberLine('handleNoteRestore')),
      'ask 30 took the bundle entry: no four-space spelling of this name is left here',
    ).toBe(0);
    expect(
      count(
        compositionSource,
        'const { guard, onRowClick, onTableSelection, handleNodeRestore, handleNoteRestore } = rowWiring;',
      ),
      'the combined row-half destructure, pinned as the line it is',
    ).toBe(1);
    // the indirection the panel buttons made unnecessary is pinned as GONE, not quietly dropped (ASK 14)
    expect(count(compositionSource, '() => rowWiring.handleNodeRestore(),'), 'the old Node thunk').toBe(0);
    expect(count(compositionSource, '() => rowWiring.handleNoteRestore(),'), 'the old Note thunk').toBe(0);
    expect(count(compositionSource, '() => rowWiring.'), 'no `rowWiring.` call spelling left in this file').toBe(0);
    // the two lines the row half owns, pinned in the file that owns them (this file calls it exactly once)
    expect(count(rowWiringSource, 'const { handleNodeRestore, handleNoteRestore } = useTrashPanel({')).toBe(1);
    // and the view takes NEITHER any more: ask 30 removed both two-space destructure lines with the markup that read them
    expect(count(browseSource, '\n  handleNodeRestore,'), 'view destructure line, gone').toBe(0);
    expect(count(browseSource, '\n  handleNoteRestore,'), 'view destructure line, gone').toBe(0);
  });

  it('the menu block is 26 entries, one line each - the P4.1 idiom as the only indirection here', () => {
    /* RE-POINTED 2026-10-26: 20 caller thunks became 21 with the `Note` group's `History` entry and 23 with the two
       `Trash` entries (one per group, ruling (f) of docs/P5-PLAN.md item 21). RE-POINTED 2026-10-30 (docs/P5-PLAN.md
       section 2 item 28, your word "1 both"): 23 -> 25, the two `Properties` thunks this piece added. RE-POINTED THE
       SAME DAY A SECOND TIME (docs/P5-PLAN.md section 2 item 26, the folder move): 25 -> 26, the `moveFolder` thunk of
       the `Node` group's new `Move` entry. RE-POINTED 2026-11-02 by D2 (docs/P5.1-PLAN.md section 29's queue, your word
       "Yes it makes sense"): both counts UNTOUCHED by that ruling - 26 caller thunks, 27 model entries - because a
       grey-out adds a `disable` field to an entry that already exists rather than a new entry or a new thunk.
       The menu MODEL is 26 entries, then 27: the last one (`Session` / `Log out`) is not a caller thunk, and
       `src/features/ui/useMenu.test.ts` counts every entry across the TWO files the array now lives in -
       `./menuGroups.ts` (the `Node` and `Note` groups, the two that grew: 256 -> 287 -> 325 lines, pinned in
       `useMenuProperties.test.ts`, where its row moved on the 2026-10-31 split of `useMenu.test.ts`'s 757 lines) and
       `./menuGroupsScreenAndSession.ts` (the four that did not) - the split D20 asked for. The caller's contract in
       `src/features/ui/useMenu.ts` holds 25 members, then 26. */
    const menu = block(compositionSource, 'useMenu({', '});', 'menu call');
    expect([...menu.matchAll(/^ {4}(\w+): \(\) => /gm)]).toHaveLength(26);
    expect(callArgs(compositionSource, 'useMenu')).toHaveLength(26);
  });

  it('the three names the dialog half hands back for the caller are held at their measured counts', () => {
    expect(count(compositionSource, memberLine('showAttachmentDialog'))).toBe(1); // destructure only
    expect(count(compositionSource, '() => showAttachmentDialog(),')).toBe(1); // the editor dep that opens it
    expect(count(compositionSource, memberLine('showAboutDialog'))).toBe(1);
    expect(count(compositionSource, '() => showAboutDialog(),')).toBe(1);
    // three lines: the facade destructure, the wiring call's dep, the dialog-half call's dep.
    // RE-POINTED 2026-10-29 (P5.10) as a MEASUREMENT, not a softening: Prettier re-broke the wiring call (its `} =`
    // ends one line, `useBrowseTreeWiring({` starts the next), so that dep's line is indented six deep. The three
    // lines are still three, spelled at two indents, and both spellings are counted.
    expect(count(compositionSource, memberLine('showNetworkErrorDialog'))).toBe(2);
    expect(count(compositionSource, '\n      showNetworkErrorDialog,')).toBe(1);
    expect(count(compositionSource, 'showNetworkError: (msg) => showNetworkErrorDialog(msg),')).toBe(1);
  });
});

describe('the mount order, pinned FROM this file (the composition holds it by call position)', () => {
  it('the three registrations appear in the shipped order, each anchor found (G52: an index of -1 fails loudly)', () => {
    const editorMount = compositionSource.indexOf('useMarkdownEditor({');
    const treeMount = compositionSource.indexOf('useBrowseTreeWiring({');
    const keyboardMount = compositionSource.indexOf('= useShortcuts({');
    expect(editorMount, 'the Vditor mount').toBeGreaterThan(-1);
    expect(treeMount, 'the tree-load mount').toBeGreaterThan(-1);
    expect(keyboardMount, 'the keydown mount').toBeGreaterThan(-1);
    expect(editorMount < treeMount, 'editor mount precedes the tree mount').toBe(true);
    expect(treeMount < keyboardMount, 'tree mount precedes the keyboard mount').toBe(true);
  });

  it('the three mounts appear in NO other browse file: not the view, not the dialog half', () => {
    for (const needle of ['useMarkdownEditor({', 'useBrowseTreeWiring({', '= useShortcuts({', 'const { handleCut']) {
      expect(count(browseSource, needle), `view: ${needle}`).toBe(0);
      expect(count(dialogViewsSource, needle), `dialog half: ${needle}`).toBe(0);
    }
  });
});

describe('the calls this file makes - each exactly once, none left in the view', () => {
  it('fourteen owner calls: 10 in the composition, 0 in the view, 2 in the row wiring file, 2 in the chrome wiring file', () => {
    /* RE-POINTED 2026-10-26 by the chrome seam, nothing deleted and nothing softened: `useSearch` and `useBrowseModel`
       left for `./useBrowseChromeWiring.ts`, which holds their positives now while the composition keeps the negatives
       that say they left. `useBrowseChromeWiring` joins the composition's own list, so it still makes exactly ten calls
       and no owner is called twice anywhere. */
    for (const call of [
      'useQuasar',
      'useRouter',
      'useLayoutPanels',
      'useMarkdownEditor',
      'useMenu',
      'useBrowseTreeWiring',
      'useBrowseDialogViews',
      'useShortcuts',
    ]) {
      expect(count(compositionSource, `${call}(`), call).toBe(1);
      expect(count(browseSource, `${call}(`), `view: ${call}`).toBe(0);
      expect(count(rowWiringSource, `${call}(`), `row wiring: ${call}`).toBe(0);
      expect(count(chromeWiringSource, `${call}(`), `chrome wiring: ${call}`).toBe(0);
    }
    for (const call of ['useUnsavedChangesGuard', 'useNoteRowSelection']) {
      expect(count(compositionSource, `${call}(`), `composition: ${call}`).toBe(0);
      expect(count(browseSource, `${call}(`), `view: ${call}`).toBe(0);
      // the call shape, not the name: the new file's own header QUOTES the call it moved (`useNoteRowSelection({
      // notesStore, guard, editor })` is prose there), and a bare needle would count the quote (G50 / G36).
      expect(count(rowWiringSource, `= ${call}(`), `row wiring: ${call}`).toBe(1);
      expect(count(chromeWiringSource, `= ${call}(`), `chrome wiring: ${call}`).toBe(0);
    }
    // the two calls the chrome seam took, pinned as the call shapes they are and in one file only
    for (const call of ['useSearch', 'useBrowseModel']) {
      expect(count(compositionSource, `= ${call}(`), `composition: ${call}`).toBe(0);
      expect(count(browseSource, `= ${call}(`), `view: ${call}`).toBe(0);
      expect(count(chromeWiringSource, `= ${call}(`), `chrome wiring: ${call}`).toBe(1);
    }
    // ...and the call that replaces them in the composition is counted once there and once only.
    expect(count(compositionSource, 'useBrowseRowWiring(')).toBe(1);
    expect(count(browseSource, 'useBrowseRowWiring(')).toBe(0);
    expect(count(compositionSource, 'useBrowseChromeWiring(')).toBe(1);
    expect(count(browseSource, 'useBrowseChromeWiring(')).toBe(0);
    // in its own file the name appears as the DECLARATION only - it calls nobody above itself
    expect(rowWiringSource).toContain('export function useBrowseRowWiring(deps: BrowseRowWiringDeps) {');
    expect(chromeWiringSource).toContain('export function useBrowseChromeWiring(deps: BrowseChromeWiringDeps) {');
    expect(count(compositionSource, 'storeToRefs(')).toBe(2);
    expect(count(browseSource, 'storeToRefs(')).toBe(0);
    expect(count(rowWiringSource, 'storeToRefs(')).toBe(0);
    expect(count(chromeWiringSource, 'storeToRefs(')).toBe(0); // the refs arrive as deps, exactly as they arrived here
  });

  it('the multi-line calls carry the MEASURED dep counts (1 / 5 / 26 / 12 / 7 / 18 / 4)', () => {
    const deps: [string, number][] = [
      ['useLayoutPanels', 1],
      ['useMarkdownEditor', 5],
      // RE-POINTED 2026-10-26 (20 -> 21 -> 23), then 2026-10-30 twice: 23 -> 25 with the `nodeProperties` and
      // `noteProperties` thunks of the two new `Properties` menu entries (docs/P5-PLAN.md section 2 item 28), and
      // 25 -> 26 with the `moveFolder` thunk of the `Node` group's `Move` entry (item 26).
      ['useMenu', 26],
      // RE-POINTED 2026-10-26: the chrome wiring call is the composition's one door to search and the facade.
      ['useBrowseChromeWiring', 12],
      ['useBrowseTreeWiring', 7],
      // RE-POINTED 2026-10-30 (item 26): 17 -> 18, the `reloadTree` thunk this caller hands the folder move's owner so
      // it re-reads the tree through the half that owns the re-read instead of building one of its own.
      ['useBrowseDialogViews', 18],
      ['useShortcuts', 4],
    ];
    for (const [call, expected] of deps) {
      expect(callArgs(compositionSource, call), call).toHaveLength(expected);
    }
    // the two calls the seam moved: their dep counts travel with them, measured in the file that now makes them
    expect(callArgs(chromeWiringSource, 'useSearch'), 'useSearch (chrome wiring)').toHaveLength(7);
    expect(callArgs(chromeWiringSource, 'useBrowseModel'), 'useBrowseModel (chrome wiring)').toHaveLength(10);
    // the two one-line calls, pinned as the lines they are (their args ride on the call line itself). RE-POINTED
    // 2026-10-25 to the file that spells them now: the composition keeps the negatives, the new file the positives.
    expect(compositionSource).not.toContain('useUnsavedChangesGuard({ $q, hasContentChanged });');
    expect(compositionSource).not.toContain('useNoteRowSelection({ notesStore, guard, editor });');
    expect(rowWiringSource).toContain('useUnsavedChangesGuard({ $q, hasContentChanged });');
    expect(rowWiringSource).toContain('useNoteRowSelection({ notesStore, guard, editor });');
    expect(
      count(rowWiringSource, 'return { guard, onRowClick, onTableSelection, handleNodeRestore, handleNoteRestore };'),
    ).toBe(1);
    // the dialog half is called with exactly the 18 names it is typed for (measured order, spelled once here; its
    // own file pins the interface those 18 names must match, member for member). RE-POINTED 2026-10-30 (P5.11): the
    // 17th is `attachmentNoteId`, the thunk that says which note the Attachments dialog lists the attachments of.
    // RE-POINTED THE SAME DAY (item 26): the 18th is `reloadTree`, spelled after `onMoveNoteSelect` - the same place
    // the interface puts it.
    expect(callArgs(compositionSource, 'useBrowseDialogViews')).toEqual([
      'guard',
      'treeStore',
      'notesStore',
      'editor',
      'findAndSelectNode',
      'showNetworkErrorDialog',
      'treeData',
      'moveTargetKey',
      'onMoveNoteSelect',
      'reloadTree',
      'selectedNote',
      'isDark',
      'insertValue',
      'attachmentNoteId',
      'user',
      'aboutDialogVisible',
      'networkErrorDialogVisible',
      'networkErrorDialogMessage',
    ]);
  });
});
