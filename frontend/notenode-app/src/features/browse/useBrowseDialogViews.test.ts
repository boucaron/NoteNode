import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the DIALOG HALF of the setup that
 * left `src/views/BrowseView.vue`: src/features/browse/useBrowseDialogViews.ts, pinned on the SOURCE-SHAPE rung only.
 *
 * The claim this file has to hold up is narrow and it is the one a gate cannot see: this file composes, it does not
 * own. Four state owners are CALLED here (the two note composers, the two node-composer halves' owner, and the two
 * `P4.7` owners whose dialogs sit in the third view), and the three model views the dialog components are typed to
 * (D-17: 15 / 11 / 14) are BUILT here - but nothing is declared here, and the opener half of the same composables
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
// budget from its own side, and the two feature imports that left it landed here - so the count of what left is
// measured here too.
import rowWiringSource from './useBrowseRowWiring?raw';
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

/** The names this half hands back (measured order): the three views, the history opener both layouts bind, the
 *  attachment opener the editor's thunk calls, and the seven dialog openers the caller's menu thunks call. */
const RETURNS = [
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
];

/** The seven openers, spelled once: what travels UP to the caller rather than down to a renderer. */
const OPENERS = [
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
];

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
  it('inside the D20 budget, MEASURED (wc -l 210, 40 lines of headroom; the pair has 1)', () => {
    expect(lineCount(dialogViewsSource)).toBeLessThanOrEqual(250);
    expect(250 - lineCount(dialogViewsSource)).toBe(40);
    // the pair file, pinned from here too: it is re-measured after every edit rather than trusted to a note
    // (G40 / D24: the answer to a 251 is a smaller file, never an exception)
    expect(lineCount(compositionSource)).toBeLessThanOrEqual(250);
    expect(250 - lineCount(compositionSource)).toBe(1);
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

describe('the four owners: called once each, and the two composers read whole', () => {
  it('the calls: 1 in this file, 0 in the composition, 0 in the view (the view called none of them either)', () => {
    for (const call of ['useHistory', 'useAttachments', 'useNoteDialogs', 'useNodeDialogs']) {
      expect(count(dialogViewsSource, `${call}({`), call).toBe(1);
      expect(count(compositionSource, `${call}({`), `composition: ${call}`).toBe(0);
      expect(count(browseSource, `${call}({`), `view: ${call}`).toBe(0);
    }
    expect(dialogViewsSource).toContain('useHistory({ selectedNote });');
  });

  /* The imports. `2h` wrote the new files at the SHORTER relative depth ('../history/useHistory') and left the old
     one ('../features/history/useHistory') nowhere - both spellings counted in every browse file (measured). */
  it('the four owners are imported once each, at one depth, and no other feature file is imported at all', () => {
    const depths: [string, string][] = [
      ['../history/useHistory', '../features/history/useHistory'],
      ['../attachments/useAttachments', '../features/attachments/useAttachments'],
      ['../note/useNoteDialogs', '../features/note/useNoteDialogs'],
      ['../node/useNodeDialogs', '../features/node/useNodeDialogs'],
    ];
    for (const [used, old] of depths) {
      expect(count(dialogViewsSource, `from '${used}'`), used).toBe(1);
      for (const source of [dialogViewsSource, compositionSource, browseSource]) {
        expect(count(source, `from '${old}'`), `absent: ${old}`).toBe(0);
      }
    }
    // exactly four value imports reach a feature folder here, and they are those four owners and nothing else.
    // RE-POINTED 2026-10-25 (Piece B): the composition went 7 to 5 - it gave its two `../note/` value imports
    // (`useUnsavedChangesGuard`, `useNoteRowSelection`) to `./useBrowseRowWiring.ts`, and the one import it gained in
    // exchange is a SIBLING of its own folder (`'./useBrowseRowWiring'`), which this helper does not count by design:
    // it counts imports that reach a DIFFERENT feature folder. `useBrowseComposition.test.ts` pins the moved calls
    // where they now live.
    expect(featureValueImports(dialogViewsSource)).toHaveLength(4);
    expect(featureValueImports(compositionSource)).toHaveLength(5);
    expect(featureValueImports(rowWiringSource)).toHaveLength(2); // ../note/ twice: the two owners it now calls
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

describe('the three model views: 15 / 11 / 14, built here and nowhere else', () => {
  it('each literal is a list of shorthands, at the measured count, and names no opener', () => {
    const counts: [string, number, string, string][] = [
      ['noteDialogModel', 15, 'renameNoteDialogVisible', 'renameNoteDialogVisible'],
      ['nodeDialogModel', 11, 'newNodeDialogVisible', 'newNodeDialogVisible'],
      ['otherDialogModel', 14, 'user', 'historyDialogVisible'],
    ];
    for (const [name, expected, first, pinned] of counts) {
      const members = literalMembers(dialogViewsSource, name);
      expect(members, name).toHaveLength(expected);
      expect(members[0], `${name} first member`).toBe(first);
      const body = literalBody(dialogViewsSource, name);
      // every member is a SHORTHAND: no colon, no arrow, no call - the proof this half re-declares nothing (D26)
      expect(body.includes(':'), `${name} has no typed member`).toBe(false);
      expect(count(body, '=>'), `${name} has no inline function`).toBe(0);
      for (const opener of [...OPENERS, 'showAttachmentDialog', 'showAboutDialog', 'showNetworkErrorDialog']) {
        expect(body, `${name} / ${opener}`).not.toContain(opener);
      }
      // the four-space spelling, anchored (G54), read from the literal and not from the whole file
      expect(body).toContain(`\n    ${pinned},`);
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

describe('what this half hands back: exactly 12 names, and the openers go UP, not down', () => {
  it('the bundle is the 12 names, in the order the file returns them', () => {
    expect(returnNames(dialogViewsSource)).toEqual(RETURNS);
    expect(returnNames(dialogViewsSource)).toHaveLength(12);
  });

  it('the composition destructures exactly those 12, same order, once', () => {
    expect(destructureNames(compositionSource, '} = useBrowseDialogViews({')).toEqual(RETURNS);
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
    // the two openers that are NOT dialog openers of these two groups keep their own measured counts
    expect(count(dialogViewsSource, '\n    handleHistory,')).toBe(1); // its own line is the one-line history call
    expect(
      count(dialogViewsSource, 'const { historyDialogVisible, handleHistory } = useHistory({ selectedNote });'),
    ).toBe(1);
    expect(count(dialogViewsSource, '\n    showAttachmentDialog,')).toBe(2);
    expect(count(dialogViewsSource, '\n    noteDialogModel,')).toBe(1);
  });
});
