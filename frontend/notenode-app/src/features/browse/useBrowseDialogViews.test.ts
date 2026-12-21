import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the DIALOG HALF of the setup that
 * left `src/views/BrowseView.vue`: src/features/browse/useBrowseDialogViews.ts, pinned on the SOURCE-SHAPE rung only.
 *
 * The claim this file has to hold up is narrow and it is the one a gate cannot see: this file composes, it does not
 * own. Five state owners are CALLED here (the two note composers, the two node-composer halves' owner, the two
 * `P4.7` owners whose dialogs sit in the third view, and - since 2026-10-26, `docs/P5-PLAN.md` item 21 - the trash
 * opening whose dialog sits in that same third view), and the three model views the dialog components are typed to
 * (D-17: 15 / 11 / 14 when `2h` wrote it, 15 / 11 / 15 from 2026-10-25, 15 / 11 / 17 from 2026-10-26, 15 / 17 / 20
 * since item 26 on 2026-10-30) are BUILT here - but nothing is declared here, and the opener half of the same composables
 * travels back up to the caller instead of down into a renderer. A gate sees none of that: typecheck, lint, build
 * and format:check stay green if a view here re-declares a ref, if a composer call moves to the other file, or if an
 * opener is handed to a component that renders no opener at all.
 *
 * THE RUNG (G46): source-shape pins only, no mount - `vitest.config.ts` runs `environment: 'node'` and this project
 * installs no mount harness, so what this file proves is OWNERSHIP and COUNT, and the browser check this batch asks
 * for plus Stage 6's per-step walk carry the rendering half.
 *
 * NEEDLE RULES (the pair file's header carries the full statement of each; named here because this batch tripped
 * them): G50 - a DECLARATION or CALL shape, never prose; G52 - every helper below THROWS when an anchor is missing,
 * because an empty slice answers 0 and an assertion expecting 0 reads as a pass; G54 - member lines are spelled with
 * their four-space indent and newline anchor, never as a bare name or a two-space needle (a two-space needle is a
 * SUBSTRING of a four-space line). The `2c` lesson (G36) holds too: no comment here spells a needle the tests count,
 * and the request module is named from pieces so the Stage-6 gate keeps answering two files.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

// G36: built from pieces, as src/api/client.test.ts, useAttachments.test.ts and BrowseDialogs.test.ts build theirs.
const AXIOS_FROM = ['from', "'axios'"].join(' ');

// Vite `?raw` (the `src/api/client.test.ts` pattern). No `node:fs` - this project has no @types/node.
import dialogViewsSource from './useBrowseDialogViews?raw';
import compositionSource from './useBrowseComposition?raw';
// Added 2026-10-25 (Piece B): the file the composition's row half moved into. This pair measures the composition's
// budget from its own side, and the two calls that left it landed here - so the count of what left is measured here too.
import rowWiringSource from './useBrowseRowWiring?raw';
// 2026-10-26 (the chrome seam): the file the composition's chrome half moved into, measured from here too.
import chromeWiringSource from './useBrowseChromeWiring?raw';
import browseSource from '../../views/BrowseView.vue?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

/** `wc -l`'s number, not `split('\n').length` (which counts the element after the final newline: 251 for a 250-line
 *  file). The measured numbers are in the git-ignored logs/measure_2h_needles.py run this batch wrote. */
const lineCount = (source: string) => source.replace(/\n$/, '').split('\n').length;

/** G52: a slice with BOTH anchors checked, each throwing. */
const block = (source: string, opener: string, closer: string, what: string) => {
  const start = source.indexOf(opener);
  if (start < 0) throw new Error(`no opener for ${what}`);
  const end = source.indexOf(closer, start);
  if (end < 0) throw new Error(`no closer for ${what}`);
  return source.slice(start, end);
};

/** Members of one `const NAME = ... ({ ... });` literal, in the order the owner lists them (any indent: `2h` moved
 *  these three inside a function body, where prettier indents a member with four spaces - measured, both spellings). */
const literalMembers = (source: string, name: string) =>
  [...block(source, `const ${name} = reactive({`, '});', `${name} literal`).matchAll(/^ +(\w+),$/gm)].map((m) => m[1]!);

/** The member lines of one such literal, WITH their newline anchor and four-space indent (G54). */
const literalBody = (source: string, name: string) =>
  block(source, `const ${name} = reactive({`, '});', `${name} literal`);

/** A `return { ... };` bundle as the names it lists (every entry a SHORTHAND: the bundle re-declares nothing). */
const returnNames = (source: string) =>
  [...block(source, '\n  return {', '\n  };', 'return bundle').matchAll(/^ +(\w+),$/gm)].map((m) => m[1]!);

/** The names a `const { ... } = CALL ...` destructures, in file order (G52: both anchors THROW). */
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

/** The members of `export interface NAME { ... }`: only a two-space name followed by a colon, so the comments between
 *  members cannot join the count (G50 again). */
const interfaceMembers = (source: string, name: string) => {
  const body = block(source, `export interface ${name} {`, '\n}', `${name} interface`);
  return [...body.matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]!);
};

/** A value import from a SIBLING feature folder. `import type` lines are boundaries, not owners, and a `'../../'`
 *  import reaches a shared folder (models / stores), not a feature - both are excluded (measured: 4 here, 7 in the
 *  composition). */
const featureValueImports = (source: string) =>
  source
    .split('\n')
    .filter((line) => line.startsWith('import {') && line.includes("from '../") && !line.includes("from '../."));

/** The names this half hands back (measured order, re-taken 2026-10-27): the three views, the two history openers
 *  (the one both layouts bind, and since 2026-10-25 the folder menu's), the attachment opener the editor's thunk
 *  calls, and the dialog openers the caller's menu thunks call - EIGHT of them since item 26 on 2026-10-30. Fourteen
 *  names, and every one of them is still a view or an opener. The two trash openers this list carried since
 *  2026-10-26 left with the dialog they opened (docs/P5-PLAN.md item 22), and the two names the trash markup used to
 *  read left with them: a panel that the two wiring files call needs no view member, which is what
 *  `useTrashPanel.test.ts` and `useBrowseTreeWiring.test.ts` now pin where those calls live. */
const RETURNS = [
  'noteDialogModel',
  'nodeDialogModel',
  'otherDialogModel',
  'handleHistory',
  'handleNodeHistory',
  'showAttachmentDialog',
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
  // NEW 2026-10-30 (docs/P5-PLAN.md section 2 item 26): the folder move's opener, at the end of the node group.
  'handleMoveFolder',
];

/** The openers of the two note-and-node dialog groups, spelled once: what travels UP to the caller rather than
 *  down to a renderer. RE-POINTED 2026-10-30 by item 26 (the folder move): seven became EIGHT, `handleMoveFolder`
 *  appended at the end of the node group the same way every earlier name was appended. The folder-history opener
 *  added on 2026-10-25 is NOT in this list: like `handleHistory` it is destructured on its owner's call line rather
 *  than on a four-space line of its own, so the "appears twice here" arithmetic below does not fit it and it is
 *  pinned in that test by name. */
const OPENERS = [
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
  'handleMoveFolder',
];

/** The two names that LEFT this half on 2026-10-27, kept as a list and pinned as ABSENT rather than deleted from the
 *  file: the plan's rule is that a re-pointed test says what it stopped asserting. They are not openers of this half
 *  any more - the openers that bring a row back are `src/features/trash/useTrashPanel.ts`'s own two menu guards,
 *  handed up by `./useBrowseRowWiring.ts`, which `useBrowseComposition.test.ts` counts. */
const TRASH_OPENERS_GONE = ['handleNoteTrash', 'handleNodeTrash'];
const TRASH_VIEW_MEMBERS_GONE = ['trashDialogVisible', 'trashTarget'];

/** What a composing file that owns nothing answers for every needle below. */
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
  '$q',
  AXIOS_FROM,
  '/api/',
  'api/client',
  "from 'quasar'",
];

describe('useBrowseDialogViews.ts (P4.collapse-2h) - it composes, it does not own', () => {
  it('inside the budget the owners agreed to, MEASURED 2026-11-02 (this file 72 OVER at 322; the pair 29 OVER at 279)', () => {
    /* RE-POINTED 2026-10-26 by the chrome seam, every number re-taken. This file did not move at all: still 224 with
       26 lines of headroom, exactly as Piece B left it (the eighth opener, the `historyTarget` name, the `treeStore`
       dep line and the header that writes all of it). The pair file went the other way again: the two lines the
       folder icon and the note menu entry needed put it at 251 - over the cap both files' tests enforce - and the
       chrome half (`useSearch`, the facade call, the one `reactive` view and the seven names read off it) left for
       `./useBrowseChromeWiring.ts`, which took 38 lines and gave 27 back. A moved call sheds nothing until a NAME
       stops travelling, and here five names stop travelling: the facade consumes the search output inside that file
       now. 249 became 245, so the pair's headroom went 1 to 5. G40 / D24 still hold: the answer to a 251 is a
       smaller file, never an exception - which is exactly what happened here.

       RE-POINTED 2026-10-26 by the recycle bin's browser half (`docs/P5-PLAN.md` item 21), every number re-taken
       against THIS tree, and both files moved. This half grew 224 -> 238: the fifth owner's one-line call, its
       four-name destructure, the comment that names the two names allowed across the boundary, and the two new
       members of the third model view. The pair grew 245 -> 249 with two new menu thunks and the two new destructure
       lines those thunks call, and ONE line of headroom is left in it - written here rather than kept quiet, so the
       next piece that wants a line in the pair pays for it the way the chrome seam paid for the one before it. The
       file the seam moved into did not move (142 lines, pinned below). G40 / D24 still hold, and this piece is a
       proof of them rather than an exception to them: what the trash owed a split it split (`src/features/trash/` is
       four new files, its columns moved out of that panel at 277 measured lines), and no exception was asked for
       here. */
    // RE-POINTED 2026-10-30 (P5.11, docs/P5-PLAN.md section 6 row 7): 244 -> 254, and this file crossed the 250 cap on
    // the way. The claim of this pair is now the claim its neighbour's pin carries: BOTH measured, both OVER, both named
    // rather than shaved. What the ten lines are: one dep named by the interface and destructured, the thunk handed to
    // `useAttachments`, the two names that file returns and this one passes through, the two members `otherDialogModel`
    // grew, and the comments naming the ruling each comes from. Nothing here re-declares a ref or a handler (D26), which
    // is what the rest of this file checks.
    // RE-POINTED 2026-10-30 A SECOND TIME IN THE SAME DAY (docs/P5-ITEM26-STOP-20261030-2255.md, item 26 - the folder
    // move's frontend WIRING): 254 -> 303, measured 49 insertions / 0 deletions off `git diff HEAD --numstat`. The 49
    // are: the `../move/useMoveFolderDialog` import, the 18th dep (interface member + its comment + the destructure
    // line), the new owner call with its six-name destructure and its comment, the six `nodeDialogModel` members with
    // their two comment lines, the returned opener, and the header paragraph naming the ruling. NOTHING WAS SHED and
    // NOTHING WAS SPLIT: 53 OVER the 250 aim, 197 short of the 500 redesign line.
    // RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES", the New note dialog's folder
    // picker): 303 -> 312, measured 9 insertions / 0 deletions off `git diff HEAD --numstat` - the import-free half of a
    // picker: two names destructured, two members added to `noteDialogModel`, the comment MOVED OUT of that destructure
    // (a comment inside it is COUNTED as a name by `destructureNames`, which reads the block line by line - measured, and
    // the reason the D3 comment now sits above the `const {`), and nothing else. 62 OVER the aim, 188 short of the redesign
    // line - and the answer to a file over the aim has always been a smaller file (D20), 188 lines
    // of room from here to that answer.
    // RE-POINTED THE SAME DAY BY D3'S SECOND HALF (the New NODE dialog's picker, the other row of the same ruling): 312 ->
    // 322, measured 10 insertions / 0 deletions off `git diff HEAD --numstat` at this stop - the same shape again: two names
    // destructured from the node composer, two members added to `nodeDialogModel`, and the comment that keeps them OUT of the
    // destructure block. STILL no import, no ref, no handler: 72 OVER the aim, 178 short of the redesign line.
    expect(lineCount(dialogViewsSource)).toBe(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']);
    // 72 OVER the 250 aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']).toBeGreaterThan(250);
    // of the pair: the 500-line redesign line, read off the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']).toBeLessThan(500);
    // RE-POINTED 2026-12-18 (Option A: user-resizable desktop panels, the owner's ordered word VERBATIM: 'Go for
    // recommendation delegate the work, delegate after the review/tests'): 221 -> 199 in the PAIR. This file moved 0 line
    // at that stop -- four resize names cross a caller that only hands them on, and a caller that hands names on adds
    // names and comments to ITSELF, not to the dialog half it calls.
    // RE-POINTED 2026-12-20 (the owner's ordered iPad pointer swap, option 1): 199 -> 192, and the 7 lines are the
    // dated comments the swap wrote BESIDE the two stale `mousemove / mouseup` sentences of that file rather than over
    // them. THIS file moved 0 line again at this stop -- the two rows below re-take it at 322 / 72 OVER unchanged.
    expect(EXPECTED_LINES['features/browse/useBrowseComposition.ts']).toBeLessThan(500);
    /* MEASURED TWICE ON 2026-10-27 (docs/P5-PLAN.md item 22), and again on 2026-10-29 (P5.10), each time off this tree.
       The 2026-10-27 reading: 238 here with 12 lines of headroom, the pair 249 with one - after a morning run measured
       the pair at 257 (7 OVER) and item 22's `Restore`-button reshape paid it back by shedding ten lines of
       finished-work comment from the pair file. THE 2026-10-29 READING, both halves re-taken: this half 238 -> 244 -
       the three members the attachment pager carries across the D-17 boundary (`attachmentsTotal`,
       `attachmentsPagination`, `onAttachmentPagination`) plus the lines that hand them to the composer - and the pair
       249 -> 259 while the piece was written, 253 after `prettier --write` re-broke its long destructuring lines.
       THE PAIR IS 3 LINES OVER the 250 both files' tests measure against; the overshoot is written as a number rather
       than smoothed, it was put to you on 2026-10-29 together with the six other files this piece left over 250, and
       the answer was "Ok all" - the measurements stand, nothing shed, nothing split. `useBrowseComposition.test.ts`
       pins the same pair from its side with the same numbers. The row half (92) and the chrome half (142) did not
       move; the 257/258 reading of 2026-10-27's morning stays in the git-ignored logs, not in a pin here.
       RE-POINTED 2026-10-30 A SECOND TIME IN THE SAME DAY (docs/P5-PLAN.md section 2 item 28, "EVERY WRITE NAMES ITS
       CALLER"): THIS file did not move at all - 254 -> 254, measured, no line of this piece is in it - while its pair
       went 257 -> 270. The 13 lines are counted one by one against `git diff HEAD --numstat` for that file (13
       insertions, 0 deletions): the `usePropertiesStore` import, the store call with its five-line "why this file
       reaches it" block, and the two new menu thunks with the five-line block naming which row each one reads. THE PAIR
       IS NOW 20 OVER the 250 aim and 230 short of the redesign line; the overshoot is written as a number, not smoothed,
       and `useBrowseComposition.test.ts` pins the same pair from its side with the same numbers.
       RE-POINTED A THIRD TIME IN THE SAME DAY (docs/P5-PLAN.md section 2 item 26, the folder move): the pair moved,
       270 -> 279 - 9 insertions, 0 deletions, measured: the `moveFolder` menu thunk with its three comment lines, the
       one `handleMoveFolder` destructure line, the `reloadTree` dep with its four comment lines. THE PAIR IS NOW 29
       OVER the 250 aim and 221 short of the redesign line, and your answer 4 to that item is what kept the OTHER band
       file (`./useBrowseTreeWiring.ts`) at 283 lines with no move half of its own - re-measured at this stop at 302,
       the 18 lines your word of 2026-10-31 ("Yes same job" on the marked DESTINATION) added to its `onMoveNoteSelect` as
       a pick refusal, and no folder-move half of 2026-10-30 landed in it either. */
    // RE-POINTED 2026-12-18 (Option A, same ordered word): the pair 279 -> 301, 29 -> 51 OVER the 250 aim, both read off
    // `git diff HEAD --numstat` for that file at that stop (22 insertions, 0 deletions). `./useBrowseDialogViews.ts`
    // itself stands UNMOVED at 322 / 72 OVER -- the two rows above this one are its own re-take.
    expect(lineCount(compositionSource)).toBe(EXPECTED_LINES['features/browse/useBrowseComposition.ts']);
    // RE-POINTED 2026-12-20 (the pointer swap): 301 -> 308 and 51 -> 58, the same seven comment lines read as overshoot.
    expect(EXPECTED_LINES['features/browse/useBrowseComposition.ts']).toBeGreaterThan(250);
    // the same allowance read from this side, so the pair's budget claim is measured in both directions: this half is
    // 72 OVER the 250 aim and has 178 lines before the redesign line, its pair 29 OVER with 221.
    // and the file the seam moved into is inside the same budget, measured rather than assumed
    expect(lineCount(chromeWiringSource)).toBe(EXPECTED_LINES['features/browse/useBrowseChromeWiring.ts']);
    // ...inside the same aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseChromeWiring.ts']).toBeLessThanOrEqual(250);
  });

  it('ONE exported function taking one typed deps object: no options-object component shape, no default export', () => {
    expect(count(dialogViewsSource, 'export function useBrowseDialogViews(deps: BrowseDialogViewsDeps) {')).toBe(1);
    expect(count(compositionSource, 'export function useBrowseDialogViews(')).toBe(0);
  });

  it('the zero-state table answers 0 here and in the view this setup left', () => {
    for (const needle of NOT_DECLARED) {
      expect(count(dialogViewsSource, needle), `dialog half: ${needle}`).toBe(0);
      expect(count(browseSource, needle), `view: ${needle}`).toBe(0);
    }
  });

  it('exactly ONE line is sourced from Vue, and it carries the wrapper plus the two boundary types', () => {
    expect(count(dialogViewsSource, "} from 'vue'")).toBe(1);
    expect(dialogViewsSource.startsWith("import { reactive, type ComputedRef, type Ref } from 'vue';")).toBe(true);
    // the types are the ONLY way this half names an owner without calling it (measured 6: the two model types, the
    // two store types it types its deps against, and the guard / editor boundaries)
    expect(count(dialogViewsSource, 'import type')).toBe(6);
  });
});

describe('the deps it is handed: 18 named by the interface, all 18 destructured, none re-declared', () => {
  const DEPS = [
    'guard',
    'treeStore',
    'notesStore',
    'editor',
    'findAndSelectNode',
    'showNetworkErrorDialog',
    'treeData',
    'moveTargetKey',
    'onMoveNoteSelect',
    // Item 26 (2026-10-30, docs/P5-PLAN.md section 2, your answer 4): the 18th, and the second of the two that are a
    // THUNK over another owner's state - the tree's own re-read (`./useBrowseTreeWiring.ts`'s `handleRefresh`), handed
    // to the folder move's owner so a successful move RE-BUILDS the model instead of splicing a row into it.
    'reloadTree',
    'selectedNote',
    'isDark',
    'insertValue',
    // P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the 17th, and the only one of the seventeen
    // that is a THUNK over another owner's state rather than a ref or a handler - which note the Attachments dialog is
    // opened for is decided by `useBrowseComposition.ts`, which is the file that holds `currentNote`.
    'attachmentNoteId',
    'user',
    'aboutDialogVisible',
    'networkErrorDialogVisible',
    'networkErrorDialogMessage',
  ];

  it('the interface lists 18 (measured) and the destructure takes all 18, in the same order', () => {
    expect(interfaceMembers(dialogViewsSource, 'BrowseDialogViewsDeps')).toEqual(DEPS);
    expect(destructureNames(dialogViewsSource, '} = deps;')).toEqual(DEPS);
    expect(count(dialogViewsSource, '} = deps;')).toBe(1);
  });

  it('none of the 18 is re-declared here: every one arrives through that one destructure', () => {
    for (const dep of DEPS) {
      expect(count(dialogViewsSource, `  ${dep}: `), `typed dep ${dep}`).toBe(1);
      expect(count(dialogViewsSource, `const ${dep} =`), `no local ${dep}`).toBe(0);
    }
    // the two types that make `editor` and `guard` boundaries rather than owners
    expect(count(dialogViewsSource, 'import type { NoteEditorPort }')).toBe(1);
    expect(count(dialogViewsSource, 'import type { UnsavedChangesGuard }')).toBe(1);
  });
});

describe('the five owners: called once each, and the two composers read whole', () => {
  it('the calls: 1 in this file, 0 in the composition, 0 in the view (the view called none of them either)', () => {
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the fifth entry this list carried - the trash opening, which
       took no dep at all - left when the dialog it opened was deleted on your word. What replaced it is NOT a fifth
       call in this file: `../trash/useTrashPanel.ts` is called by the two wiring files that own the two panels it feeds
       (`./useBrowseTreeWiring.ts` and `./useBrowseRowWiring.ts`), and those calls are pinned in
       `useTrashPanel.test.ts` and `useBrowseTreeWiring.test.ts`. The claim this test keeps is the one it was written
       for: this half composes its owners and calls nothing else. Each call spelling is built from three pieces so that
       no complete call spelling is written anywhere in this file (G36: a comment must not spell a needle the tests
       count). */
    const CALLS: [string, string, string][] = [
      ['useHistory', '(', '{'],
      ['useAttachments', '(', '{'],
      ['useNoteDialogs', '(', '{'],
      ['useNodeDialogs', '(', '{'],
      // NEW 2026-10-30 (docs/P5-PLAN.md section 2 item 26): the folder move's owner, the fifth this half calls. It is
      // called here and nowhere else, exactly like the four above it.
      ['useMoveFolderDialog', '(', '{'],
    ];
    for (const [call, open, close] of CALLS) {
      expect(count(dialogViewsSource, `${call}${open}${close}`), call).toBe(1);
      expect(count(compositionSource, `${call}${open}${close}`), `composition: ${call}`).toBe(0);
      expect(count(browseSource, `${call}${open}${close}`), `view: ${call}`).toBe(0);
    }
    // and the owner that left is absent from both browse halves and from the view, as a call shape
    expect(count(dialogViewsSource, 'useTrash(')).toBe(0);
    expect(count(compositionSource, 'useTrash(')).toBe(0);
    expect(count(browseSource, 'useTrash(')).toBe(0);
    // the new owner's destructure is read whole too (2026-10-30, item 26): six names, every one of them SHORTHANDed
    // into `nodeDialogModel` or handed up - none declared here (D26 rule 2)
    expect(destructureNames(dialogViewsSource, '} = useMoveFolderDialog({')).toEqual([
      'moveFolderDialogVisible',
      'moveFolderTargetKey',
      'handleMoveFolder',
      'onMoveFolderTargetSelect',
      'confirmMoveFolder',
      'cancelMoveFolder',
    ]);
    /* RE-POINTED 2026-10-25 by Piece B, not deleted and not softened: this call is no longer one line. `useHistory`
       owns both ways into the History dialog now and the folder route's guard reads the tree's own selection, whose
       one owner is `src/stores/treeStore.ts` (D26 rule 2) - so the call gained that dep, and prettier wrote the two
       deps on their own lines at its 120-column width. The pinned claim is unchanged: this file makes the call, once,
       with the deps its owner is typed for. */
    expect(dialogViewsSource).toContain('useHistory({\n    selectedNote,\n    treeStore,\n  });');
    expect(dialogViewsSource).not.toContain('useHistory({ selectedNote });');
    // the dep this call newly needs is the one this file is ALREADY typed for (it is member 2 of the 16), so the call
    // reaches no store this file does not already name as a dep
    expect(count(dialogViewsSource, 'treeStore: ReturnType<typeof useTreeStore>;')).toBe(1);
  });

  /* The imports. `2h` wrote the new files at the SHORTER relative depth ('../history/useHistory') and left the old
     one ('../features/history/useHistory') nowhere - both spellings counted in every browse file (measured). */
  it('the five owners are imported once each, at one depth, and no other feature file is imported at all', () => {
    const depths: [string, string][] = [
      ['../history/useHistory', '../features/history/useHistory'],
      ['../attachments/useAttachments', '../features/attachments/useAttachments'],
      ['../note/useNoteDialogs', '../features/note/useNoteDialogs'],
      ['../node/useNodeDialogs', '../features/node/useNodeDialogs'],
      // NEW 2026-10-30 (item 26, your answer 4): the whole `src/features/move/` folder this half imports from
      ['../move/useMoveFolderDialog', '../features/move/useMoveFolderDialog'],
    ];
    for (const [used, old] of depths) {
      expect(count(dialogViewsSource, `from '${used}'`), used).toBe(1);
      for (const source of [dialogViewsSource, compositionSource, browseSource]) {
        expect(count(source, `from '${old}'`), `absent: ${old}`).toBe(0);
      }
    }
    // RE-POINTED 2026-10-27: the fifth import this file carried (`../trash/useTrash`) is gone from all three files, and
    // the pair's answer goes back to what it was before the dialog existed.
    for (const source of [dialogViewsSource, compositionSource, browseSource]) {
      expect(count(source, "from '../trash/useTrash'"), 'absent: the opening half').toBe(0);
      expect(count(source, "from '../features/trash/useTrash'"), 'absent: the old depth').toBe(0);
    }
    /* exactly FIVE value imports reach a feature folder here, and they are those five owners and nothing else.
       RE-POINTED 2026-10-25 by the chrome seam (the composition went 5 to 4, giving its `../search/` value import to
       `./useBrowseChromeWiring.ts`) and RE-POINTED again 2026-10-27 by item 22, which took this file back from 5 to 4
       and moved the row half from 2 to 3: `../note/` twice (the guard and the row path) and `../trash/` once (the panel
       whose two MENU openers it hands up). `useTrashPanel.test.ts` pins the calls this import now makes nowhere near
       this file. RE-POINTED 2026-10-30 by item 26: this half is 4 -> 5 again, `../move/` once, and the composition
       stays at 4 - your answer 4 is exactly that: a new owner file, and no new import in the caller. */
    expect(featureValueImports(dialogViewsSource)).toHaveLength(5);
    expect(featureValueImports(compositionSource)).toHaveLength(4);
    expect(featureValueImports(rowWiringSource)).toHaveLength(3);
    expect(featureValueImports(chromeWiringSource)).toHaveLength(1); // ../search/ - the one owner it calls
  });

  it('the note composer hands 18 names and the node composer 16, in the order their own test files pin', () => {
    // RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"): 16 -> 18, the two names the New
    // note dialog's folder picker is drawn from, in the order this file destructures them - which is the order
    // `../note/useNoteNewAndDeleteDialogs.ts` returns them, pinned there by `../note/useNoteDialogs.test.ts`.
    expect(destructureNames(dialogViewsSource, '} = useNoteDialogs({')).toEqual([
      'renameNoteDialogVisible',
      'renameNoteInput',
      'handleRenameNote',
      'confirmNoteRename',
      'cancelNoteRename',
      'newNoteDialogVisible',
      'handleNewNote',
      'confirmNewNote',
      'newNoteParentKey',
      'onNewNoteParentSelect',
      'deleteNoteDialogVisible',
      'handleDeleteNote',
      'confirmDeleteNote',
      'cancelDeleteNote',
      'moveNoteDialogVisible',
      'handleMoveNote',
      'confirmMoveNote',
      'cancelMoveNote',
    ]);
    // RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"): 14 -> 16, the same two-name move
    // the note composer made in the same ruling, in the order `../node/useNewNodeDialog.ts` returns them.
    expect(destructureNames(dialogViewsSource, '} = useNodeDialogs({')).toEqual([
      'newNodeDialogVisible',
      'newNodeInput',
      'handleNewNode',
      'confirmNewNode',
      'cancelNewNode',
      'newNodeParentKey',
      'onNewNodeParentSelect',
      'renameNodeDialogVisible',
      'renameNodeInput',
      'handleRenameNode',
      'confirmNodeRename',
      'cancelNodeRename',
      'deleteNodeDialogVisible',
      'handleDeleteNode',
      'confirmDeleteNode',
      'cancelDeleteNode',
    ]);
    // the composer calls carry the alias the network pair needs, and nothing else.
    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 26): 2 -> 3, because the folder move's owner is the THIRD
    // owner this half hands the network-error opener to (`useNoteDialogs`, `useNodeDialogs`, `useMoveFolderDialog`).
    // The count was re-pointed, not the call reformatted: the alias is spelled once per owner, on its own line.
    expect(count(dialogViewsSource, 'showNetworkError: showNetworkErrorDialog,')).toBe(3);
    expect(count(compositionSource, 'showNetworkError: showNetworkErrorDialog,')).toBe(0);
  });
});

describe('the three model views: 17 / 19 / 20, built here and nowhere else (re-pointed by D3, 2026-11-02)', () => {
  it('each literal is a list of shorthands, at the measured count, and names no opener', () => {
    /* RE-POINTED 2026-10-25 by Piece B: `otherDialogModel` went 14 members to 15 with `historyTarget`, the ref
       `src/features/history/useHistory.ts` owns and the History dialog's markup reads. It is a SHORTHAND like the
       other 14 - this half re-declares nothing (D26 rule 2) - and `BrowseDialogs.test.ts` counts the same member on
       the interface side of the boundary.

       RE-POINTED 2026-10-26 by the same day's other piece, 15 to 17, and the WAY it grew is the claim worth holding:
       the trash dialog needed TWO members and not a bundle of everything a trash is, because the D-17 ruling types a
       child's model prop to what that child's own markup reads, and `src/features/trash/TrashDialog.vue` reads a
       visibility flag and a target. Its rows, its columns, its two requests and the sentence a refused restore writes
       belong to the panel that dialog calls itself, exactly as the folder-history body's do. `BrowseDialogs.test.ts`
       counts these same two members on the interface side, the way it counts the 2026-10-25 addition.

       RE-POINTED 2026-10-29 by P5.10 (the paging piece), 15 to 18, and the way it grew is again the claim worth
       holding: the attachment list's server-driven pager needed THREE members and nothing else - `attachmentsTotal`
       (how many rows the address holds), `attachmentsPagination` (which page of them the dialog is showing) and
       `onAttachmentPagination` (the handler that asks for the next one). They are SHORTHANDS of refs and a handler
       `src/features/attachments/useAttachments.ts` owns, exactly as the 2026-10-26 trash pair was; `BrowseDialogs.test.ts`
       counts the same three on the interface side of the boundary.

       RE-POINTED 2026-10-30 by item 26 (the folder move): the MIDDLE view grew, 11 to 17 - the six members the Move
       Folder dialog's markup reads (`moveFolderDialogVisible`, `confirmMoveFolder`, `cancelMoveFolder`,
       `moveFolderTargetKey`, `onMoveFolderTargetSelect` and `treeData`). Five are SHORTHANDS of what
       `src/features/move/useMoveFolderDialog.ts` owns; the sixth is `src/stores/treeStore.ts`'s own array, the very
       ref `noteDialogModel` already carries - the same tree crossing the D-17 boundary a second time because a second
       component reads it (D-1). `BrowseDialogs.test.ts` counts the same six on the interface side. */
    const counts: [string, number, string, string][] = [
      // RE-POINTED 2026-11-02 by D3: the FIRST view grew, 15 to 17 - the two members the New note dialog's folder picker is
      // drawn from, both SHORTHANDS of what `src/features/note/useNoteNewAndDeleteDialogs.ts` owns. The picker's third
      // binding is not a member and is not counted twice here either: `treeData` is the ONE member this group's markup now
      // READS twice (the note move's picker and the new note's), which `BrowseDialogs.test.ts` pins on the read side -
      // 17 members against 18 reads.
      ['noteDialogModel', 17, 'renameNoteDialogVisible', 'renameNoteDialogVisible'],
      ['nodeDialogModel', 19, 'newNodeDialogVisible', 'newNodeDialogVisible'],
      ['otherDialogModel', 20, 'user', 'historyDialogVisible'],
    ];
    for (const [name, expected, first, pinned] of counts) {
      const members = literalMembers(dialogViewsSource, name);
      expect(members, name).toHaveLength(expected);
      expect(members[0], `${name} first member`).toBe(first);
      const body = literalBody(dialogViewsSource, name);
      /* Every member is a SHORTHAND: no colon, no arrow, no call - the proof this half re-declares nothing (D26).
         RE-POINTED 2026-10-30 by item 26, and what changed is WHERE the claim is measured, not the claim. The two
         comment lines item 26 wrote inside `nodeDialogModel` carry a colon ("the six the Move Folder dialog reads")
         and a semicolon, and the whole-literal readings this test used - `body.includes(':')` and
         `count(body, '=>')` - count PROSE (G50: a DECLARATION shape, never prose about one): they went red on a view
         whose 17 members are still 17 shorthands. The claim is about the MEMBER LINES, so the member lines are what
         is measured now: drop the comment lines, then every line left must be exactly a four-space name and a comma,
         and the count of those lines is the same `expected` the loop is checking. */
      const memberLines = body
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .filter((line) => !line.trim().startsWith('//'))
        .filter((line) => !line.trim().startsWith(`const ${name}`) && line.trim() !== '});');
      expect(memberLines, `${name} member lines`).toHaveLength(expected);
      for (const line of memberLines) {
        expect(line, `${name} shorthand line: ${line.trim()}`).toMatch(/^ {4}[A-Za-z]\w*,$/);
      }
      expect(count(memberLines.join('\n'), ':'), `${name} has no typed member`).toBe(0);
      expect(count(memberLines.join('\n'), '=>'), `${name} has no inline function`).toBe(0);
      for (const opener of [
        ...OPENERS,
        ...TRASH_OPENERS_GONE,
        'showAttachmentDialog',
        'showAboutDialog',
        'showNetworkErrorDialog',
        'handleNodeHistory',
      ]) {
        expect(body, `${name} / ${opener}`).not.toContain(opener);
      }
      // the four-space spelling, anchored (G54), read from the literal and not from the whole file
      expect(body).toContain(`\n    ${pinned},`);
    }
    expect(literalBody(dialogViewsSource, 'otherDialogModel')).toContain('\n    historyTarget,');
    /* The two names 2026-10-26 added to this view are pinned the other way round now: SHORTHANDS of refs a component
       that no longer exists used to read (G54 - four-space spelling, newline anchor, read out of the literal rather
       than out of the file), spelled here so a reader can see which two of the 17 became the 15. */
    for (const member of TRASH_VIEW_MEMBERS_GONE) {
      expect(literalBody(dialogViewsSource, 'otherDialogModel'), `absent from the view: ${member}`).not.toContain(
        `\n    ${member},`,
      );
      expect(count(dialogViewsSource, `\n    ${member},`), `absent from the file: ${member}`).toBe(0);
    }
  });

  it('the three live in this file only: 3 here, 0 in the composition, 0 in the view', () => {
    expect(count(dialogViewsSource, '= reactive({')).toBe(3);
    expect(count(compositionSource, '= reactive({')).toBe(0);
    expect(count(browseSource, '= reactive({')).toBe(0);
    for (const name of ['noteDialogModel', 'nodeDialogModel', 'otherDialogModel']) {
      expect(count(dialogViewsSource, `const ${name} = reactive({`), name).toBe(1);
      expect(count(compositionSource, `const ${name} = reactive({`), `composition: ${name}`).toBe(0);
      expect(count(browseSource, `const ${name} = reactive({`), `view: ${name}`).toBe(0);
    }
  });
});

describe('what this half hands back: exactly 14 names, and the openers go UP, not down', () => {
  it('the bundle is the 14 names, in the order the file returns them', () => {
    /* RE-POINTED 2026-10-25 by Piece B: the 12th name is `handleNodeHistory`, the folder menu's opener. It follows the
       rule the seven dialog openers follow (declared by its owner, returned here, called from the caller's menu
       thunk) and it is NOT a member `BrowseOtherDialogs.vue` could reach - an opener goes UP, never down (D-17).
       RE-POINTED 2026-10-26 by item 21 to 15 (the two trash openers ruling (f) put at the end of the `Node` group and
       at the end of the `Note` group) and RE-POINTED 2026-10-27 back to 13: the two openers left with the dialog they
       opened, and the two openers that bring a row back since then are handed up by `./useBrowseRowWiring.ts`, which
       `useBrowseComposition.test.ts` counts and `useTrashPanel.test.ts` drives. Same rule, same direction - declared
       by an owner, handed UP, called by the caller's own menu thunks - a different owner.
       RE-POINTED 2026-10-30 by item 26: 13 -> 14, `handleMoveFolder` at the END (the folder move's opener follows the
       same rule as the seven dialog openers before it - declared by its owner in `src/features/move/`, handed UP here,
       called only by the caller's `moveFolder` menu thunk, never down into the dialog it belongs to). */
    expect(returnNames(dialogViewsSource)).toEqual(RETURNS);
    expect(returnNames(dialogViewsSource)).toHaveLength(14);
  });

  it('the composition destructures exactly those 14, in the order the caller writes them, once', () => {
    /* RE-POINTED 2026-10-25 by Piece B, nothing softened. The 12-name equality this asserted held because the caller
       and the owner happened to list the names the same way; the 13th does not. The bundle order is the OWNER's (the
       two history openers sit together, `useHistory` declaring both), and the composition's destructure APPENDS the
       folder opener at the end of its node group, the way every earlier name was appended there. Both orders are
       pinned below, and the claim that matters - the two lists are the SAME thirteen names, none dropped, none
       renamed - is pinned as a sorted comparison, which is no weaker than the equality it replaces. RE-POINTED
       2026-10-26 by item 21 and the number is now fifteen: the trash pair is APPENDED to both lists, each at the end
       of the group its own file lists last, and the sorted claim - same names, none dropped, none renamed - is what
       carries the two new ones. RE-POINTED 2026-10-27 back to THIRTEEN when the trash pair left, and again
       2026-10-30 by item 26 with `handleMoveFolder` - the title said 15 until this stop, and the re-typed 14 is what
       both lists measure now. */
    const CALLER_ORDER = [
      'noteDialogModel',
      'nodeDialogModel',
      'otherDialogModel',
      'handleHistory',
      'showAttachmentDialog',
      'handleNewNote',
      'handleRenameNote',
      'handleDeleteNote',
      'handleMoveNote',
      'handleNewNode',
      'handleRenameNode',
      'handleDeleteNode',
      // RE-POINTED 2026-10-30 (item 26): appended where the caller appends every node-group name.
      'handleMoveFolder',
      'handleNodeHistory',
    ];

    expect(destructureNames(compositionSource, '} = useBrowseDialogViews({')).toEqual(CALLER_ORDER);
    expect([...CALLER_ORDER].sort()).toEqual([...RETURNS].sort());
    expect(count(compositionSource, '} = useBrowseDialogViews({')).toBe(1);
    expect(count(browseSource, '} = useBrowseDialogViews({')).toBe(0);
  });

  it('each opener appears twice here (its owner destructure + the bundle) and once in the caller', () => {
    for (const opener of OPENERS) {
      const line = `\n    ${opener},`;
      expect(count(dialogViewsSource, line), `dialog half: ${opener}`).toBe(2);
      expect(count(compositionSource, line), `composition: ${opener}`).toBe(1);
      expect(count(browseSource, line), `view: ${opener}`).toBe(0);
    }
    // the two openers that are NOT dialog openers of these two groups keep their own measured counts.
    // RE-POINTED 2026-10-25 by Piece B, nothing softened: `handleHistory`'s own line is no longer a one-line history
    // call (the call gained the `treeStore` dep and prettier wrote it over four lines), and `handleNodeHistory` is the
    // new sibling - ONE four-space line here (its bundle entry; its destructure rides on the call's own line), ONE in
    // the caller's destructure, and NONE in the view.
    expect(count(dialogViewsSource, '\n    handleHistory,')).toBe(1); // the bundle entry, and nothing else now
    expect(count(dialogViewsSource, '\n    handleNodeHistory,')).toBe(1);
    /* RE-POINTED 2026-10-26: the folder opener is handed UP now, because the tree panel's own entry binds it in the
       view's markup - so its four-space spelling answers 2 in the caller (its owner destructure and its bundle line)
       where the seven openers that stay with the caller answer 1. */
    expect(count(compositionSource, '\n    handleNodeHistory,')).toBe(2);
    expect(count(browseSource, '\n    handleNodeHistory,')).toBe(0);
    expect(
      count(
        dialogViewsSource,
        'const { historyDialogVisible, historyTarget, handleHistory, handleNodeHistory } = useHistory({',
      ),
    ).toBe(1);
    expect(
      count(dialogViewsSource, 'const { historyDialogVisible, handleHistory } = useHistory({ selectedNote });'),
    ).toBe(0); // the one-line shape Piece B replaced, pinned as gone
    expect(count(dialogViewsSource, '\n    showAttachmentDialog,')).toBe(2);
    expect(count(dialogViewsSource, '\n    noteDialogModel,')).toBe(1);
    /* THE TWO TRASH OPENERS, measured the other way round since 2026-10-27 (item 22). What this test used to pin -
       ONE four-space spelling in this file (the bundle entry, their destructure riding on their owner's one-line call),
       ONE in the caller's destructure, NONE in the view - is re-pointed to the ABSENCE of all three, which is what the
       ruling bought: the dialog they opened is deleted, and the two openers that answer the two `Restore` menu entries
       since then belong to `../trash/useTrashPanel.ts` and travel up through `./useBrowseRowWiring.ts`. Saying which
       three counts stopped being 1 is the pin; dropping the loop would be the softening. */
    for (const opener of TRASH_OPENERS_GONE) {
      expect(count(dialogViewsSource, `\n    ${opener},`), `dialog half: ${opener}`).toBe(0);
      expect(count(compositionSource, `\n    ${opener},`), `composition: ${opener}`).toBe(0);
      expect(count(browseSource, `\n    ${opener},`), `view: ${opener}`).toBe(0);
      expect(count(compositionSource, opener), `composition, anywhere: ${opener}`).toBe(0);
    }
    expect(
      count(dialogViewsSource, 'const { trashDialogVisible, trashTarget, handleNoteTrash, handleNodeTrash } ='),
      'the one-line destructure this file used to carry',
    ).toBe(0);
    for (const source of [compositionSource, browseSource, rowWiringSource, chromeWiringSource]) {
      expect(
        count(source, 'const { trashDialogVisible, trashTarget, handleNoteTrash, handleNodeTrash } ='),
        'that one-line destructure is nowhere',
      ).toBe(0);
    }
    /* the two openers that replaced them, pinned where they now travel: the row half hands them up, and since
       2026-10-27 the caller calls them in the plain `() => handleX()` idiom again. RE-POINTED the same day, nothing
       softened: the `rowWiring.` spelling these two pins used to carry is GONE, and the two thunks it stood for are
       pinned at 1 in the spelling the file uses now. The spelling disappeared because the reshape made all five names
       the row half returns worth destructuring once (ASK 14, closed on measurement). RE-POINTED A SECOND TIME
       2026-10-28 (ASK 30): the two panels' own `Restore` BUTTONS and the view's bindings of them are out, so the
       composition's BUNDLE ENTRIES for these two names are out too - 1 -> 0 below, not deleted - and so are the view's
       two destructure lines. What neither ask touched is the row half's own hand-off and the two menu thunks, still 1. */
    expect(count(rowWiringSource, 'const { handleNodeRestore, handleNoteRestore } = useTrashPanel({')).toBe(1);
    expect(count(compositionSource, 'nodeRestore: () => handleNodeRestore(),'), 'the Node group thunk').toBe(1);
    expect(count(compositionSource, 'noteRestore: () => handleNoteRestore(),'), 'the Note group thunk').toBe(1);
    expect(count(compositionSource, '() => rowWiring.handleNodeRestore(),'), 'the old spelling is gone').toBe(0);
    expect(count(compositionSource, '() => rowWiring.handleNoteRestore(),'), 'the old spelling is gone').toBe(0);
    expect(count(compositionSource, '() => rowWiring.'), 'no qualified call of the row half left').toBe(0);
    expect(
      count(compositionSource, '\n    handleNodeRestore,'),
      'the pair: no bundle entry left since ask 30 took the markup that needed it out',
    ).toBe(0);
    expect(
      count(compositionSource, '\n    handleNoteRestore,'),
      'the pair: no bundle entry left since ask 30 took the markup that needed it out',
    ).toBe(0);
    expect(count(browseSource, '\n  handleNodeRestore,')).toBe(0); // the view's two-space spell, gone with its bindings
    expect(count(browseSource, '\n  handleNoteRestore,')).toBe(0);
    expect(count(browseSource, '@node-restore="handleNodeRestore"'), 'the view binds neither').toBe(0);
    expect(count(browseSource, '@note-restore="handleNoteRestore"'), 'the view binds neither').toBe(0);
    expect(count(dialogViewsSource, 'handleNodeRestore')).toBe(0);
    expect(count(dialogViewsSource, 'handleNoteRestore')).toBe(0);
  });
});
