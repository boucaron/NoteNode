import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1) - the DIALOG HALF of the setup that left `src/views/BrowseView.vue`:
 * src/features/browse/useBrowseDialogViews.ts, pinned on the SOURCE-SHAPE rung only.
 *
 * The claim a gate cannot see: this file COMPOSES, it does not OWN. Five state owners are CALLED here and the three
 * model views the dialog components are typed to are BUILT here (D-17 member counts: 15 / 11 / 14 when `2h` wrote
 * it, 15 / 11 / 15 on 2026-10-25, 15 / 11 / 17 on 2026-10-26, 15 / 17 / 20 on 2026-10-30, 17 / 19 / 20 since D3 on
 * 2026-11-02) - yet nothing is declared here, and every opener travels UP to the caller instead of down into a
 * renderer. typecheck / lint / build / format:check stay green if a view re-declares a ref, if a composer call moves
 * to the other file, or if an opener is handed to a component that renders none.
 *
 * THE RUNG (G46): source-shape pins only - `vitest.config.ts` runs `environment: 'node'` with no mount harness, so
 * this file proves OWNERSHIP and COUNT; the rendering half is the browser check's and Stage 6's.
 *
 * NEEDLE RULES (full statement in the pair file's header): G50 - a DECLARATION or CALL shape, never prose; G52 -
 * every helper below THROWS on a missing anchor, because an empty slice answers 0 and an assertion expecting 0 reads
 * as a pass; G54 - member lines spelled with their four-space indent and newline anchor (a two-space needle is a
 * SUBSTRING of a four-space line); G36 - no comment here spells a needle the tests count, and the request module is
 * named from pieces so the Stage-6 gate keeps answering two files.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

// G36: built from pieces, as src/api/client.test.ts, useAttachments.test.ts and BrowseDialogs.test.ts build theirs.
const AXIOS_FROM = ['from', "'axios'"].join(' ');

// Vite `?raw` (the `src/api/client.test.ts` pattern). No `node:fs` - this project has no @types/node.
import dialogViewsSource from './useBrowseDialogViews?raw';
import compositionSource from './useBrowseComposition?raw';
// 2026-10-25 (Piece B): the file the composition's row half moved into, measured from here too.
import rowWiringSource from './useBrowseRowWiring?raw';
// 2026-10-26 (the chrome seam): the file the composition's chrome half moved into, measured from here too.
import chromeWiringSource from './useBrowseChromeWiring?raw';
import browseSource from '../../views/BrowseView.vue?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

/** `wc -l`'s number, not `split('\n').length` (which counts the element after the final newline: 251 for a 250-line
 *  file). */
const lineCount = (source: string) => source.replace(/\n$/, '').split('\n').length;

/** G52: a slice with BOTH anchors checked, each throwing. */
const block = (source: string, opener: string, closer: string, what: string) => {
  const start = source.indexOf(opener);
  if (start < 0) throw new Error(`no opener for ${what}`);
  const end = source.indexOf(closer, start);
  if (end < 0) throw new Error(`no closer for ${what}`);
  return source.slice(start, end);
};

/** Members of one `const NAME = ... ({ ... });` literal, in the owner's order (any indent: `2h` moved them inside a
 *  function body, where prettier indents a member with four spaces - measured, both spellings). */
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
 *  import reaches a shared folder (models / stores) - both excluded (measured: 4 here, 7 in the composition). */
const featureValueImports = (source: string) =>
  source
    .split('\n')
    .filter((line) => line.startsWith('import {') && line.includes("from '../") && !line.includes("from '../."));

/** The names this half hands back (measured order, re-taken 2026-10-27): the three views, the two history openers
 *  (the folder menu's since 2026-10-25), the attachment opener the editor's thunk calls, and the dialog openers the
 *  caller's menu thunks call - EIGHT of them since item 26 on 2026-10-30. Fourteen names, every one still a view or
 *  an opener. The two trash openers this list carried from 2026-10-26 left with the dialog they opened
 *  (docs/P5-PLAN.md item 22), and so did the two names that markup read: a panel the two wiring files call needs no
 *  view member, which `useTrashPanel.test.ts` and `useBrowseTreeWiring.test.ts` pin. */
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

/** The openers of the two note-and-node dialog groups, spelled once: what travels UP to the caller rather than down
 *  to a renderer. RE-POINTED 2026-10-30 by item 26 (the folder move): seven became EIGHT, `handleMoveFolder` appended
 *  at the end of the node group like every earlier name. The folder-history opener (2026-10-25) is NOT here: like
 *  `handleHistory` it is destructured on its owner's call line rather than on a four-space line of its own, so the
 *  "appears twice here" arithmetic below does not fit it. */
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

/** The two names that LEFT this half on 2026-10-27, kept as a list and pinned as ABSENT rather than deleted: a
 *  re-pointed test says what it stopped asserting. The openers that bring a row back are now
 *  `src/features/trash/useTrashPanel.ts`'s own two menu guards, handed up by `./useBrowseRowWiring.ts`. */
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
    /* RE-POINTED 2026-10-26 by the chrome seam, every number re-taken: this file unmoved at 224 (26 lines of
       headroom); the pair at 251 - over the cap both files' tests enforce - so the chrome half (`useSearch`, the facade
       call, the one `reactive` view, the seven names read off it) left for `./useBrowseChromeWiring.ts`, which took 38
       lines and gave 27 back: 249 -> 245, headroom 1 -> 5. A moved call sheds nothing until a NAME stops travelling;
       here five do. G40 / D24: the answer to a 251 is a smaller file, never an exception.

       RE-POINTED 2026-10-26 a second time that day by the recycle bin's browser half (docs/P5-PLAN.md item 21): this
       half 224 -> 238 (the
       fifth owner's one-line call, its four-name destructure, the comment naming the two names allowed across the
       boundary, the two new members of the third model view); the pair 245 -> 249 with two new menu thunks and their
       two destructure lines - ONE line of headroom left in it, written rather than kept quiet. The file the seam moved
       into did not move (142, pinned below), and what the trash owed a split it split (`src/features/trash/`: four new
       files, its columns out of that panel at 277 measured lines) - a proof of G40 / D24, not an exception to them. */
    // RE-POINTED 2026-10-30 (P5.11, docs/P5-PLAN.md section 6 row 7): 244 -> 254, crossing the 250 cap on the way. The
    // ten lines: one dep named by the interface and destructured, the thunk handed to `useAttachments`, the two names
    // that file returns and this one passes through, the two members `otherDialogModel` grew, and the comments naming
    // each ruling. Nothing here re-declares a ref or a handler (D26) - BOTH halves measured, both OVER, both named rather
    // than shaved.
    // RE-POINTED 2026-10-30 A SECOND TIME IN THE SAME DAY (docs/P5-ITEM26-STOP-20261030-2255.md, item 26 - the folder
    // move's frontend WIRING): 254 -> 303, 49 insertions / 0 deletions off `git diff HEAD --numstat` - the
    // `../move/useMoveFolderDialog` import, the 18th dep (interface member, its comment, the destructure line), the new
    // owner call with its six-name destructure, the six `nodeDialogModel` members with their two comment lines, the
    // returned opener, and the header naming the ruling. NOTHING WAS SHED and NOTHING WAS SPLIT: 53 OVER the 250 aim,
    // 197 short of the 500 redesign line.
    // RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, the word "YES", the New note dialog's folder
    // picker): 303 -> 312, 9 insertions / 0 deletions off `git diff HEAD --numstat` - the import-free half of a picker:
    // two names destructured, two members added to `noteDialogModel`, and the comment MOVED OUT of that destructure (a
    // comment inside it is COUNTED as a name by `destructureNames`, which reads the block line by line - measured, and
    // the reason the D3 comment sits ABOVE the `const {`). 62 OVER the aim, 188 short of the redesign line: the answer
    // to a file over the aim has always been a smaller file (D20).
    // RE-POINTED THE SAME DAY BY D3'S SECOND HALF (the New NODE dialog's picker, the other row of the same ruling):
    // 312 -> 322, 10 insertions / 0 deletions - the same shape: two names destructured from the node composer, two
    // members added to `nodeDialogModel`, the comment kept OUT of the destructure block. STILL no import, no ref, no
    // handler: 72 OVER the aim, 178 short of the redesign line.
    expect(lineCount(dialogViewsSource)).toBe(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']);
    // 72 OVER the 250 aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']).toBeGreaterThan(250);
    // of the pair: the 500-line redesign line, read off the census value.
    expect(EXPECTED_LINES['features/browse/useBrowseDialogViews.ts']).toBeLessThan(500);
    // RE-POINTED 2026-12-18 (Option A: user-resizable desktop panels, the owner's ordered word 'Go for recommendation
    // delegate the work, delegate after the review/tests'): 221 -> 199 in the PAIR, THIS file 0 line - four resize names
    // cross a caller that only hands them on, and such a caller adds names to ITSELF, not to the dialog half it calls.
    // RE-POINTED 2026-12-20 (the owner's ordered iPad pointer swap, option 1): 199 -> 192, the 7 lines being the dated
    // comments the swap wrote BESIDE that file's two stale `mousemove / mouseup` sentences rather than over them. THIS
    // file moved 0 line again: the rows below re-take it at 322 / 72 OVER unchanged.
    expect(EXPECTED_LINES['features/browse/useBrowseComposition.ts']).toBeLessThan(500);
    /* MEASURED TWICE ON 2026-10-27 (docs/P5-PLAN.md item 22), and again on 2026-10-29 (P5.10), each time off this tree.
       2026-10-27: 238 here with 12 lines of headroom, the pair 249 with one - after a morning run measured the pair at
       257 (7 OVER) and item 22's `Restore`-button reshape paid it back by shedding ten lines of finished-work comment.
       2026-10-29, both halves re-taken: this half 238 -> 244 - the three members the attachment pager carries across
       the D-17 boundary (`attachmentsTotal`, `attachmentsPagination`, `onAttachmentPagination`) plus the lines that hand
       them to the composer - and the pair 249 -> 259 while the piece was written, 253 after `prettier --write`
       re-broke its long destructuring lines: THE PAIR 3 OVER the 250 both files' tests measure against, the overshoot
       written as a number rather than smoothed (ruled on 2026-10-29 with six other files over 250: "Ok all" - nothing
       shed, nothing split). `useBrowseComposition.test.ts` pins the same pair from its side with the same numbers. The
       row half (92) and the chrome half (142) did not move.
       RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, "EVERY WRITE NAMES ITS CALLER"): THIS file 254 -> 254,
       no line of that piece in it, while the pair went 257 -> 270 - 13 insertions, 0 deletions:
       the `usePropertiesStore` import, the store call with the block naming why this file reaches it, and the two new
       menu thunks with the block naming which row each reads. THE PAIR 20 OVER the 250 aim, 230 short of the redesign
       line.
       RE-POINTED A THIRD TIME THAT DAY (docs/P5-PLAN.md section 2 item 26, the folder move): the pair 270 -> 279 - 9
       insertions, 0 deletions: the `moveFolder` menu thunk with its three comment lines, the `handleMoveFolder`
       destructure line, the `reloadTree` dep with its four comment lines. THE PAIR 29 OVER the 250 aim, 221 short - and
       the answer 4 to that item is what kept the OTHER band file (`./useBrowseTreeWiring.ts`) at 283 lines with no move
       half of its own: re-measured at this stop at 302, the 18 lines the word of 2026-10-31 ("Yes same job") added to
       its `onMoveNoteSelect` as a pick refusal. */
    // RE-POINTED 2026-12-18 (Option A, same ordered word): the pair 279 -> 301, 29 -> 51 OVER the 250 aim, both read
    // off `git diff HEAD --numstat` for that file at that stop (22 insertions, 0 deletions).
    // `./useBrowseDialogViews.ts` itself stands UNMOVED at 322 / 72 OVER.
    expect(lineCount(compositionSource)).toBe(EXPECTED_LINES['features/browse/useBrowseComposition.ts']);
    // RE-POINTED 2026-12-20 (the pointer swap): 301 -> 308 and 51 -> 58, the same seven comment lines read as overshoot.
    expect(EXPECTED_LINES['features/browse/useBrowseComposition.ts']).toBeGreaterThan(250);
    // the pair's budget claim is measured in both directions: this half 72 OVER the 250 aim with 178 lines before the
    // redesign line (2026-11-02), its pair's overshoot pinned above and in `useBrowseComposition.test.ts`.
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
    // Item 26 (2026-10-30, docs/P5-PLAN.md section 2, answer 4): the 18th, and the second of the two that are a THUNK
    // over another owner's state - the tree's own re-read (`./useBrowseTreeWiring.ts`'s `handleRefresh`), handed to the
    // folder move's owner so a successful move RE-BUILDS the model instead of splicing a row into it.
    'reloadTree',
    'selectedNote',
    'isDark',
    'insertValue',
    // P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, answer 4): the 17th, the only one of the seventeen that is a
    // THUNK rather than a ref or a handler - which note the Attachments dialog is opened for is decided by
    // `useBrowseComposition.ts`, the file that holds `currentNote`.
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
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the fifth entry this list carried - the trash opening, which took
       no dep at all - left when the dialog it opened was deleted. What replaced it is NOT a fifth call in this file:
       `../trash/useTrashPanel.ts` is called by the two wiring files that own the two panels it feeds
       (`./useBrowseTreeWiring.ts`, `./useBrowseRowWiring.ts`), pinned in `useTrashPanel.test.ts` and
       `useBrowseTreeWiring.test.ts`. The claim this test keeps is the one it was written for: this half composes its
       owners and calls nothing else. Each call spelling is built from three pieces so that no complete call spelling is
       written anywhere in this file (G36). */
    const CALLS: [string, string, string][] = [
      ['useHistory', '(', '{'],
      ['useAttachments', '(', '{'],
      ['useNoteDialogs', '(', '{'],
      ['useNodeDialogs', '(', '{'],
      // 2026-10-30 (docs/P5-PLAN.md section 2 item 26): the folder move's owner, the fifth this half calls, here and
      // nowhere else.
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
       owns both ways into the History dialog and the folder route's guard reads the tree's own selection, whose one
       owner is `src/stores/treeStore.ts` (D26 rule 2) - so the call gained that dep, and prettier wrote the two deps on
       their own lines at its 120-column width. The pinned claim is unchanged: this file makes the call, once, with the
       deps its owner is typed for. */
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
      // 2026-10-30 (item 26, answer 4): the whole `src/features/move/` folder this half imports from
      ['../move/useMoveFolderDialog', '../features/move/useMoveFolderDialog'],
    ];
    for (const [used, old] of depths) {
      expect(count(dialogViewsSource, `from '${used}'`), used).toBe(1);
      for (const source of [dialogViewsSource, compositionSource, browseSource]) {
        expect(count(source, `from '${old}'`), `absent: ${old}`).toBe(0);
      }
    }
    // RE-POINTED 2026-10-27: the fifth import this file carried (`../trash/useTrash`) is gone from all three files.
    for (const source of [dialogViewsSource, compositionSource, browseSource]) {
      expect(count(source, "from '../trash/useTrash'"), 'absent: the opening half').toBe(0);
      expect(count(source, "from '../features/trash/useTrash'"), 'absent: the old depth').toBe(0);
    }
    /* Exactly FIVE value imports reach a feature folder here, and they are those five owners and nothing else.
       RE-POINTED 2026-10-25 by the chrome seam (the composition 5 -> 4: its `../search/` import went to
       `./useBrowseChromeWiring.ts`), 2026-10-27 by item 22 (this file 5 -> 4, the row half 2 -> 3: `../note/` twice -
       the guard and the row path - and `../trash/` once, the panel whose two MENU openers it hands up), and 2026-10-30
       by item 26: this half 4 -> 5 with `../move/` once, the composition still 4 - a new owner file, and no new import
       in the caller. */
    expect(featureValueImports(dialogViewsSource)).toHaveLength(5);
    expect(featureValueImports(compositionSource)).toHaveLength(4);
    expect(featureValueImports(rowWiringSource)).toHaveLength(3);
    expect(featureValueImports(chromeWiringSource)).toHaveLength(1); // ../search/ - the one owner it calls
  });

  it('the note composer hands 18 names and the node composer 16, in the order their own test files pin', () => {
    // RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, the word "YES"): 16 -> 18, the two names the
    // New note dialog's folder picker is drawn from, in the order this file destructures them - the order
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
    // RE-POINTED 2026-11-02 by D3 (same ruling): 14 -> 16, the same two-name move, in the order
    // `../node/useNewNodeDialog.ts` returns them.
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
    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 26): 2 -> 3 - the folder move's owner is the THIRD owner this
    // half hands the network-error opener to (`useNoteDialogs`, `useNodeDialogs`, `useMoveFolderDialog`). The count moved,
    // not the formatting: the alias is spelled once per owner, on its own line.
    expect(count(dialogViewsSource, 'showNetworkError: showNetworkErrorDialog,')).toBe(3);
    expect(count(compositionSource, 'showNetworkError: showNetworkErrorDialog,')).toBe(0);
  });
});

describe('the three model views: 17 / 19 / 20, built here and nowhere else (re-pointed by D3, 2026-11-02)', () => {
  it('each literal is a list of shorthands, at the measured count, and names no opener', () => {
    /* RE-POINTED 2026-10-25 by Piece B: `otherDialogModel` 14 -> 15 with `historyTarget`, the ref
       `src/features/history/useHistory.ts` owns and the History dialog's markup reads - a SHORTHAND like the other 14
       (this half re-declares nothing, D26 rule 2), counted on the interface side by `BrowseDialogs.test.ts`.

       RE-POINTED 2026-10-26 (that day's other piece), 15 -> 17, and the WAY it grew is the claim worth holding: the
       trash dialog needed TWO members, not a bundle of everything a trash is - D-17 types a child's model prop to what
       that child's own markup reads, and `src/features/trash/TrashDialog.vue` reads a visibility flag and a target. Its
       rows, columns, two requests and the sentence a refused restore writes belong to the panel that dialog calls.

       RE-POINTED 2026-10-29 by P5.10 (the paging piece), 15 -> 18: the attachment list's server-driven pager needed
       THREE members and nothing else - `attachmentsTotal` (how many rows the address holds), `attachmentsPagination`
       (which page the dialog shows), `onAttachmentPagination` (the handler asking for the next) - SHORTHANDS of refs
       and a handler `src/features/attachments/useAttachments.ts` owns.

       RE-POINTED 2026-10-30 by item 26 (the folder move): the MIDDLE view 11 -> 17 - the six members the Move Folder
       dialog's markup reads (`moveFolderDialogVisible`, `confirmMoveFolder`, `cancelMoveFolder`,
       `moveFolderTargetKey`, `onMoveFolderTargetSelect`, `treeData`). Five SHORTHAND what
       `src/features/move/useMoveFolderDialog.ts` owns; the sixth is `src/stores/treeStore.ts`'s own array, the very ref
       `noteDialogModel` already carries - the same tree crossing the D-17 boundary a second time because a second
       component reads it (D-1). `BrowseDialogs.test.ts` counts each of these on the interface side. */
    const counts: [string, number, string, string][] = [
      // RE-POINTED 2026-11-02 by D3: the FIRST view 15 -> 17 - the two members the New note dialog's folder picker is
      // drawn from, both SHORTHANDS of what `src/features/note/useNoteNewAndDeleteDialogs.ts` owns. The picker's third
      // binding is not a member and is not counted twice: `treeData` is the ONE member this group's markup now READS
      // twice (the note move's picker and the new note's), which `BrowseDialogs.test.ts` pins on the read side - 17
      // members against 18 reads.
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
         RE-POINTED 2026-10-30 by item 26, and what changed is WHERE the claim is measured, not the claim: the two comment
         lines item 26 wrote inside `nodeDialogModel` carry a colon and a semicolon, so the whole-literal readings this
         test used (`body.includes(':')`, `count(body, '=>')`) counted PROSE (G50: a DECLARATION shape, never prose about
         one) and went red on a view whose 17 members are still 17 shorthands. The claim is about the MEMBER LINES: drop
         the comment lines, and every line left must be exactly a four-space name and a comma, at the same `expected`
         the loop checks. */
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
    /* The two names 2026-10-26 added to this view are pinned the other way round now: ABSENT, in the G54 spelling
       (four-space indent, newline anchor, read out of the literal rather than out of the file), spelled here so a
       reader can see which two of the 17 became the 15. */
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
    /* RE-POINTED 2026-10-25 by Piece B: the 12th name is `handleNodeHistory`, the folder menu's opener - it follows the
       rule the seven dialog openers follow (declared by its owner, returned here, called from the caller's menu thunk)
       and is NOT a member `BrowseOtherDialogs.vue` could reach: an opener goes UP, never down (D-17).
       RE-POINTED 2026-10-26 by item 21 to 15 (the two trash openers, ruling (f), at the end of the `Node` and `Note`
       groups) and 2026-10-27 back to 13: they left with the dialog they opened, and the openers that bring a row back
       since then are handed up by `./useBrowseRowWiring.ts`, counted by `useBrowseComposition.test.ts` and driven by
       `useTrashPanel.test.ts` - same rule, same direction, a different owner.
       RE-POINTED 2026-10-30 by item 26: 13 -> 14, `handleMoveFolder` at the END - declared by its owner in
       `src/features/move/`, handed UP here, called only by the caller's `moveFolder` menu thunk, never down into the
       dialog it belongs to. */
    expect(returnNames(dialogViewsSource)).toEqual(RETURNS);
    expect(returnNames(dialogViewsSource)).toHaveLength(14);
  });

  it('the composition destructures exactly those 14, in the order the caller writes them, once', () => {
    /* RE-POINTED 2026-10-25 by Piece B, nothing softened: the 12-name equality held because caller and owner happened
       to list the names the same way, and the 13th does not. The bundle order is the OWNER's (both history openers sit
       together, `useHistory` declaring both) while the composition's destructure APPENDS the folder opener at the end of
       its node group. Both orders are pinned below, and the claim that matters - the two lists are the SAME names, none
       dropped, none renamed - is pinned as a sorted comparison, no weaker than the equality it replaces. RE-POINTED
       2026-10-26 by item 21 to 15 (the trash pair appended to both lists, each at the end of the group its own file
       lists last), 2026-10-27 back to 13 when that pair left, and 2026-10-30 by item 26 with `handleMoveFolder`: the
       title said 15 until that stop, and 14 is what both lists measure now. */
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
    // RE-POINTED 2026-10-25 by Piece B, nothing softened: `handleHistory`'s own line is no longer a one-line history call
    // (the call gained the `treeStore` dep, prettier wrote it over four lines) and `handleNodeHistory` is its new sibling
    // - ONE four-space line here (its bundle entry; its destructure rides on the call's own line), ONE in the caller's
    // destructure, NONE in the view.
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
    /* THE TWO TRASH OPENERS, measured the other way round since 2026-10-27 (item 22). What this test used to pin - ONE
       four-space spelling in this file, ONE in the caller's destructure, NONE in the view - is re-pointed to the ABSENCE
       of all three, which is what the ruling bought: the dialog they opened is deleted, and the openers answering the
       two `Restore` menu entries since then belong to `../trash/useTrashPanel.ts` and travel up through
       `./useBrowseRowWiring.ts`. Saying which three counts stopped being 1 is the pin; dropping the loop would be the
       softening. */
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
       2026-10-27 the caller calls them in the plain `() => handleX()` idiom. RE-POINTED the same day, nothing softened:
       the `rowWiring.` spelling these pins carried is GONE - the reshape made all five names the row half returns worth
       destructuring once (ASK 14, closed on measurement) - and the two thunks it stood for are pinned at 1 in the
       spelling the file uses now. RE-POINTED 2026-10-28 (ASK 30): the two panels' own `Restore` BUTTONS and the view's
       bindings of them are out, so the composition's BUNDLE ENTRIES for these two names are out too - 1 -> 0 below, not
       deleted - and so are the view's two destructure lines. What neither ask touched: the row half's own hand-off and
       the two menu thunks, still 1. */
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
