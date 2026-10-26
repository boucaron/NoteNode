import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the DIALOG HALF of the setup that
 * left `src/views/BrowseView.vue`: src/features/browse/useBrowseDialogViews.ts, pinned on the SOURCE-SHAPE rung only.
 *
 * The claim this file has to hold up is narrow and it is the one a gate cannot see: this file composes, it does not
 * own. Five state owners are CALLED here (the two note composers, the two node-composer halves' owner, the two
 * `P4.7` owners whose dialogs sit in the third view, and - since 2026-10-26, `docs/P5-PLAN.md` item 21 - the trash
 * opening whose dialog sits in that same third view), and the three model views the dialog components are typed to
 * (D-17: 15 / 11 / 14 when `2h` wrote it, 15 / 11 / 15 from 2026-10-25, 15 / 11 / 17 from 2026-10-26) are BUILT here - but nothing is declared here, and the opener half of the same composables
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

/** The names this half hands back (measured order): the three views, the two history openers (the one both layouts
 *  bind, and since 2026-10-25 the folder menu's), the attachment opener the editor's thunk calls, the seven dialog
 *  openers the caller's menu thunks call, and - since 2026-10-26, `docs/P5-PLAN.md` item 21 ruling (f) - the two
 *  trash openers those same thunks call. Fifteen names, and every one of them is still a view or an opener: this half
 *  hands back no state of its own, and the only two names the trash markup reads go DOWN, as members of a view. */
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
  'handleNoteTrash',
  'handleNodeTrash',
];

/** The seven openers of the two note-and-node dialog groups, spelled once: what travels UP to the caller rather than
 *  down to a renderer. The folder-history opener added on 2026-10-25 is NOT in this list: like `handleHistory` it is
 *  destructured on its owner's call line rather than on a four-space line of its own, so the "appears twice here"
 *  arithmetic below does not fit it and it is pinned in that test by name. */
const OPENERS = [
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
];

/** The two trash openers, kept OUT of the list above for the same measured reason the two history openers are kept
 *  out of it, and pinned by name in the test that uses them: the arithmetic that list feeds (TWICE in this file -
 *  its owner's destructure plus the bundle line - ONCE in the caller) fits an owner whose names each ride their own
 *  four-space line, and these two are destructured on ONE line of their owner's call. Their own counts are taken
 *  there, and they are not the counts above: saying so is the pin, hiding it would be the softening. */
const TRASH_OPENERS = ['handleNoteTrash', 'handleNodeTrash'];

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
  it('inside the D20 budget, MEASURED (wc -l 238, 12 lines of headroom; the pair has 1)', () => {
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
    expect(lineCount(dialogViewsSource)).toBeLessThanOrEqual(250);
    expect(250 - lineCount(dialogViewsSource)).toBe(12);
    // the pair file, pinned from here too: it is re-measured after every edit rather than trusted to a note
    expect(lineCount(compositionSource)).toBeLessThanOrEqual(250);
    expect(250 - lineCount(compositionSource)).toBe(1);
    // and the file the seam moved into is inside the same budget, measured rather than assumed
    expect(lineCount(chromeWiringSource)).toBeLessThanOrEqual(250);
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

describe('the deps it is handed: 16 named by the interface, all 16 destructured, none re-declared', () => {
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
    'selectedNote',
    'isDark',
    'insertValue',
    'user',
    'aboutDialogVisible',
    'networkErrorDialogVisible',
    'networkErrorDialogMessage',
  ];

  it('the interface lists 16 (measured) and the destructure takes all 16, in the same order', () => {
    expect(interfaceMembers(dialogViewsSource, 'BrowseDialogViewsDeps')).toEqual(DEPS);
    expect(destructureNames(dialogViewsSource, '} = deps;')).toEqual(DEPS);
    expect(count(dialogViewsSource, '} = deps;')).toBe(1);
  });

  it('none of the 16 is re-declared here: every one arrives through that one destructure', () => {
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
    /* The five owners, each paired with the ARITY its call site spells. Four of them take a deps object. The fifth
       joined 2026-10-26 (`docs/P5-PLAN.md` item 21, rulings (b)4 and (f)): the trash opening takes NOTHING at all -
       no selection, no store, no dep, and the reason is measured and written in that feature's own header, a marked
       folder is not in the tree so an entry that waited for a selection could never list the folders it lists - and
       the two names its dialog reads travel back OUT of the call rather than in to it. Each call spelling is built
       from three pieces so that no complete call spelling is written anywhere in this file (G36: a comment must not
       spell a needle the tests count). */
    const CALLS: [string, string, string][] = [
      ['useHistory', '(', '{'],
      ['useAttachments', '(', '{'],
      ['useNoteDialogs', '(', '{'],
      ['useNodeDialogs', '(', '{'],
      ['useTrash', '(', ')'],
    ];
    for (const [call, open, close] of CALLS) {
      expect(count(dialogViewsSource, `${call}${open}${close}`), call).toBe(1);
      expect(count(compositionSource, `${call}${open}${close}`), `composition: ${call}`).toBe(0);
      expect(count(browseSource, `${call}${open}${close}`), `view: ${call}`).toBe(0);
    }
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
      // 2026-10-26 (item 21): the fifth owner, written at the same SHORTER depth as the other four, so the older
      // spelling of it is the one that has to answer 0 in every file this pair measures.
      ['../trash/useTrash', '../features/trash/useTrash'],
    ];
    for (const [used, old] of depths) {
      expect(count(dialogViewsSource, `from '${used}'`), used).toBe(1);
      for (const source of [dialogViewsSource, compositionSource, browseSource]) {
        expect(count(source, `from '${old}'`), `absent: ${old}`).toBe(0);
      }
    }
    // exactly five value imports reach a feature folder here, and they are those five owners and nothing else.
    /* RE-POINTED 2026-10-26 by the chrome seam: the composition went 5 to 4. It gave its `../search/` value import to
       `./useBrowseChromeWiring.ts`, and the import it gained in exchange is a SIBLING of its own folder
       (`'./useBrowseChromeWiring'`), which this helper does not count by design: it counts imports that reach a
       DIFFERENT feature folder. `useBrowseComposition.test.ts` pins the moved calls where they now live.

       RE-POINTED the same day by the recycle bin's browser half, and only on the side that moved: THIS file went 4 to
       5 - the fifth value import is the trash owner named by the depths list above - while the pair held at 4, which
       is the half of this pin that says something: the caller calls that owner's two OPENERS (its menu thunks) and
       imports nothing from that feature folder, because it never calls the owner itself. One call site, here and
       nowhere else. */
    expect(featureValueImports(dialogViewsSource)).toHaveLength(5);
    expect(featureValueImports(compositionSource)).toHaveLength(4);
    expect(featureValueImports(rowWiringSource)).toHaveLength(2); // ../note/ twice: the two owners it now calls
    expect(featureValueImports(chromeWiringSource)).toHaveLength(1); // ../search/ - the one owner it calls
  });

  it('the note composer hands 16 names and the node composer 14, in the order their own test files pin', () => {
    expect(destructureNames(dialogViewsSource, '} = useNoteDialogs({')).toEqual([
      'renameNoteDialogVisible',
      'renameNoteInput',
      'handleRenameNote',
      'confirmNoteRename',
      'cancelNoteRename',
      'newNoteDialogVisible',
      'handleNewNote',
      'confirmNewNote',
      'deleteNoteDialogVisible',
      'handleDeleteNote',
      'confirmDeleteNote',
      'cancelDeleteNote',
      'moveNoteDialogVisible',
      'handleMoveNote',
      'confirmMoveNote',
      'cancelMoveNote',
    ]);
    expect(destructureNames(dialogViewsSource, '} = useNodeDialogs({')).toEqual([
      'newNodeDialogVisible',
      'newNodeInput',
      'handleNewNode',
      'confirmNewNode',
      'cancelNewNode',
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
    // the composer calls carry the alias the network pair needs, and nothing else
    expect(count(dialogViewsSource, 'showNetworkError: showNetworkErrorDialog,')).toBe(2);
    expect(count(compositionSource, 'showNetworkError: showNetworkErrorDialog,')).toBe(0);
  });
});

describe('the three model views: 15 / 11 / 17, built here and nowhere else', () => {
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
       counts these same two members on the interface side, the way it counts the 2026-10-25 addition. */
    const counts: [string, number, string, string][] = [
      ['noteDialogModel', 15, 'renameNoteDialogVisible', 'renameNoteDialogVisible'],
      ['nodeDialogModel', 11, 'newNodeDialogVisible', 'newNodeDialogVisible'],
      ['otherDialogModel', 17, 'user', 'historyDialogVisible'],
    ];
    for (const [name, expected, first, pinned] of counts) {
      const members = literalMembers(dialogViewsSource, name);
      expect(members, name).toHaveLength(expected);
      expect(members[0], `${name} first member`).toBe(first);
      const body = literalBody(dialogViewsSource, name);
      // every member is a SHORTHAND: no colon, no arrow, no call - the proof this half re-declares nothing (D26)
      expect(body.includes(':'), `${name} has no typed member`).toBe(false);
      expect(count(body, '=>'), `${name} has no inline function`).toBe(0);
      for (const opener of [
        ...OPENERS,
        ...TRASH_OPENERS,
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
    /* The two names 2026-10-26 added to the same view, pinned exactly the way the name above is pinned: SHORTHANDS of
       refs this half does not own and cannot own (`src/features/trash/useTrash.ts` declares both), spelled with their
       four-space indent and their newline anchor (G54), read out of the literal rather than out of the file. */
    expect(literalBody(dialogViewsSource, 'otherDialogModel')).toContain('\n    trashDialogVisible,');
    expect(literalBody(dialogViewsSource, 'otherDialogModel')).toContain('\n    trashTarget,');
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

describe('what this half hands back: exactly 15 names, and the openers go UP, not down', () => {
  it('the bundle is the 15 names, in the order the file returns them', () => {
    /* RE-POINTED 2026-10-25 by Piece B: the 12th name is `handleNodeHistory`, the folder menu's opener. It follows the
       rule the seven dialog openers follow (declared by its owner, returned here, called from the caller's menu
       thunk) and it is NOT a member `BrowseOtherDialogs.vue` could reach - an opener goes UP, never down (D-17).
       RE-POINTED 2026-10-26 by item 21: the 14th and 15th are the two trash openers, the two menu entries ruling (f)
       put at the end of the `Node` group and at the end of the `Note` group. Same rule, same direction - declared by
       their owner, handed UP through this bundle, called by the caller's own menu thunks - and not members of any
       model view either, which the model-views test now checks for them by name. */
    expect(returnNames(dialogViewsSource)).toEqual(RETURNS);
    expect(returnNames(dialogViewsSource)).toHaveLength(15);
  });

  it('the composition destructures exactly those 15, in the order the caller writes them, once', () => {
    /* RE-POINTED 2026-10-25 by Piece B, nothing softened. The 12-name equality this asserted held because the caller
       and the owner happened to list the names the same way; the 13th does not. The bundle order is the OWNER's (the
       two history openers sit together, `useHistory` declaring both), and the composition's destructure APPENDS the
       folder opener at the end of its node group, the way every earlier name was appended there. Both orders are
       pinned below, and the claim that matters - the two lists are the SAME thirteen names, none dropped, none
       renamed - is pinned as a sorted comparison, which is no weaker than the equality it replaces. RE-POINTED
       2026-10-26 by item 21 and the number is now fifteen: the trash pair is APPENDED to both lists, each at the end
       of the group its own file lists last, and the sorted claim - same names, none dropped, none renamed - is what
       carries the two new ones. */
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
      'handleNodeHistory',
      'handleNoteTrash',
      'handleNodeTrash',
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
    /* THE TWO TRASH OPENERS (2026-10-26, item 21), measured the way the two names above are measured and for the same
       reason they are kept out of the loop: ONE four-space spelling in this file - the bundle entry, because their
       destructure rides on their owner's one-line call - and NONE in the view. The caller answers ONE, and that ONE
       is a measured difference from `handleNodeHistory`'s two rather than a fourth spelling of the same claim: these
       two names STOP in the caller's destructure, because the caller's own menu thunks are the only thing that calls
       them and the caller's return bundle hands views to the markup, which reads no opener (D-17). */
    for (const opener of TRASH_OPENERS) {
      expect(count(dialogViewsSource, `\n    ${opener},`), `dialog half: ${opener}`).toBe(1);
      expect(count(compositionSource, `\n    ${opener},`), `composition: ${opener}`).toBe(1);
      expect(count(browseSource, `\n    ${opener},`), `view: ${opener}`).toBe(0);
    }
    expect(
      count(dialogViewsSource, 'const { trashDialogVisible, trashTarget, handleNoteTrash, handleNodeTrash } ='),
    ).toBe(1);
    for (const source of [compositionSource, browseSource]) {
      expect(
        count(source, 'const { trashDialogVisible, trashTarget, handleNoteTrash, handleNodeTrash } ='),
        'that one-line destructure is not here',
      ).toBe(0);
    }
  });
});
