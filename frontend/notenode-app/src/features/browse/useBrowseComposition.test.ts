import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the file that took what used to be
 * the BODY of `src/views/BrowseView.vue`'s setup: src/features/browse/useBrowseComposition.ts, pinned here on the
 * SOURCE-SHAPE rung only.
 *
 * Why this file exists: `2h` moves a 235-code-line / 339-comment-line block, and a move of that shape is invisible
 * to every gate. Typecheck, lint, build, format:check and the backend capture pair all stay green if the returned
 * bundle quietly loses a name the markup binds, if the three mounted hooks reorder, or if the new owner grows a
 * declared ref of its own. What this file CAN prove: which file owns which name, in what order the owners are
 * called, and what the new owner does NOT declare. What it CANNOT prove is a mounted component rendering and
 * reacting - this project mounts nothing (`vitest.config.ts` runs `environment: 'node'`, no mount harness is
 * installed, G46: the same rung `BrowseChrome.test.ts` and `BrowseDialogs.test.ts` stand on). That half is carried
 * by the browser check this batch asks for and by Stage 6's per-step walk.
 *
 * THE NEEDLE RULES, named because `2h` is the batch that re-tripped two of them:
 *   G50 - count a DECLARATION or a CALL shape, never prose about one;
 *   G52 - every helper below THROWS when an anchor is missing: a `-1` that returned an empty slice answers 0, and
 *         an assertion expecting 0 then reads as a pass;
 *   G54 - a short needle is a SUBSTRING of a longer line, so member lines are spelled with their four-space indent
 *         and their newline anchor (`memberLine`) and never as a bare name.
 * `2c`'s lesson (G36) is respected twice over: no comment in this file spells a needle the tests count, and the
 * request module is named from pieces so the Stage-6 gate (docs/P4-PLAN.md sec E.2 greps the import statement over
 * all of `src`) keeps answering two files instead of three.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

// G36: built from pieces, exactly as src/api/client.test.ts and BrowseDialogs.test.ts build theirs.
const AXIOS_FROM = ['from', "'axios'"].join(' ');

// Vite `?raw` (the `src/api/client.test.ts` pattern): ownership is a claim about source text, so source text is
// what answers it. No `node:fs` - this project has no @types/node.
import compositionSource from './useBrowseComposition?raw';
import dialogViewsSource from './useBrowseDialogViews?raw';
// Added 2026-10-25 (Piece B, the folder-history read side): the file the composition's row half moved into. This
// pair measures each other's budgets, and the two calls this file used to pin IN the composition now live here -
// re-pointed to the file that owns them, with the composition keeping the 0 that says the call left it.
import rowWiringSource from './useBrowseRowWiring?raw';
import browseSource from '../../views/BrowseView.vue?raw';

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
 *  it below): the chrome's model view, the two layouts' props, the table's three handlers, the history opener both
 *  layouts bind, and the three dialog views. */
const BUNDLE = [
  'model',
  'showSidebar',
  'showAssistant',
  'mobileMode',
  'treeData',
  'selectedKey',
  'expandedKeys',
  'notesData',
  'noteColumns',
  'selectedNote',
  'currentNote',
  'onNodeSelect',
  'onRowClick',
  'onTableSelection',
  'handleHistory',
  'noteDialogModel',
  'nodeDialogModel',
  'otherDialogModel',
];

/** The openers that stay with the CALLER: four for the notes, four for the nodes (measured: this file destructures
 *  each once, from the dialog half, and calls each once - inside a menu thunk). The eighth is 2026-10-25's
 *  `handleNodeHistory`, the folder-history menu entry; it is NOT in `BUNDLE` below, because no markup binds it - the
 *  same rule the other seven follow (D-17: a renderer gets no opener). */
const OPENERS = [
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
  'handleNodeHistory',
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

describe('useBrowseComposition.ts (P4.collapse-2h) - one function, inside the budget, owning nothing of its own', () => {
  it('the file is inside the D20 budget, MEASURED (249 lines, 1 line of headroom left; the pair has 26)', () => {
    /* RE-POINTED 2026-10-25 by Piece B, every number re-taken and none softened. The folder menu entry needed two
       lines here and the file was already AT the 250 budget with zero headroom, so the row half (the unsaved-changes
       guard and the two notes-table paths) moved into `./useBrowseRowWiring.ts` - the rule for a file over budget is
       a smaller file, never an exception (D20). That left 249 lines here, so the `split` answer this pin names is 250
       rather than 251, and the pair file grew 210 to 224 with the eighth opener and the 15th model member: its
       headroom went 40 to 26. `useBrowseDialogViews.test.ts` measures the same two numbers from its own side. */
    expect(lineCount(compositionSource)).toBeLessThanOrEqual(250);
    expect(lineCount(compositionSource)).toBe(249);
    expect(compositionSource.split('\n').length).toBe(250); // the +1 `split` answers on a file ending in a newline
    // its pair file, pinned from here too so the batch's budget claim is measured in both directions
    expect(lineCount(dialogViewsSource)).toBeLessThanOrEqual(250);
    expect(250 - lineCount(dialogViewsSource)).toBe(26);
    // the file the row half moved into is inside the same budget, measured rather than assumed
    expect(lineCount(rowWiringSource)).toBeLessThanOrEqual(250);
    // the target the whole collapse was aiming at (docs/P4-PLAN.md sec E.1 / E.2: BrowseView <= 200), measured
    expect(lineCount(browseSource)).toBeLessThanOrEqual(200);
    expect(200 - lineCount(browseSource)).toBe(27); // measured 173: template 72 + script 42 + style 57 + gaps
  });

  it('it is ONE exported function: no options-object component shape, no default export, no registration list', () => {
    expect(count(compositionSource, 'export function useBrowseComposition() {')).toBe(1);
    expect(count(compositionSource, 'function useBrowseComposition()')).toBe(1);
  });

  it('the zero-state table answers 0 in the composition, in the view it came from, and in the wiring file the row half moved into', () => {
    for (const needle of NOT_DECLARED) {
      expect(count(compositionSource, needle), `composition: ${needle}`).toBe(0);
      expect(count(browseSource, needle), `view: ${needle}`).toBe(0);
      // 2026-10-25 (Piece B): the same rule applies to the new owner of the row half - it wires the two owners the
      // composition used to call, and it owns no state, no handler, no request and no notification either.
      expect(count(rowWiringSource, needle), `row wiring: ${needle}`).toBe(0);
    }
  });

  it('exactly ONE line is sourced from Vue, and it is the single wrapper this file owns', () => {
    expect(count(compositionSource, "} from 'vue'")).toBe(1);
    expect(compositionSource.startsWith("import { reactive } from 'vue';"), 'the first line').toBe(true);
    // the wrapper is over the object its owner returned (D26 rule 2), and there is no literal of this file's own
    expect(count(compositionSource, 'const model = reactive(browseModel);')).toBe(1);
    expect(count(compositionSource, 'const browseModel = useBrowseModel({')).toBe(1);
    expect(count(compositionSource, '} = browseModel;')).toBe(1);
    expect(count(compositionSource, '= reactive({')).toBe(0);
    expect(count(compositionSource, AXIOS_FROM), 'no request module here').toBe(0);
  });
});

describe('the return bundle vs what the view binds - 18 names, measured against each other', () => {
  it('the bundle is exactly the 18 names, in the order the file returns them', () => {
    expect(returnNames(compositionSource)).toEqual(BUNDLE);
    expect(returnNames(compositionSource)).toHaveLength(18);
  });

  it('the view destructures the SAME 18 names, in the SAME order, exactly once', () => {
    expect(destructureNames(browseSource, '} = useBrowseComposition();')).toEqual(BUNDLE);
    expect(count(browseSource, '} = useBrowseComposition();')).toBe(1);
    expect(count(browseSource, 'useBrowseComposition')).toBe(4); // import + call + destructure end + the move comment
  });

  /* Every name the bundle returns, pinned against the binding the view's markup actually uses for it. The counts are
     the measured ones (git-ignored logs/measure_2h_needles.py): two layouts bind 15 of the 18 twice each, the chrome
     tag and the three dialog-group tags bind their four once each. 35 binding sites in the view's markup. */
  const VIEW_BINDINGS: [string, [string, number][]][] = [
    ['model', [['<BrowseChrome :model="model" />', 1]]],
    ['showSidebar', [[':show-sidebar="showSidebar"', 2]]],
    ['showAssistant', [[':show-assistant="showAssistant"', 2]]],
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
    ['currentNote', [[':current-note="currentNote"', 2]]],
    ['onNodeSelect', [['@node-select="onNodeSelect"', 2]]],
    ['onRowClick', [['@row-click="onRowClick"', 2]]],
    ['onTableSelection', [['@update:selectedNote="onTableSelection($event)"', 2]]],
    ['handleHistory', [['@history="handleHistory"', 2]]],
    ['noteDialogModel', [['<BrowseNoteDialogs :model="noteDialogModel" />', 1]]],
    ['nodeDialogModel', [['<BrowseNodeDialogs :model="nodeDialogModel" />', 1]]],
    ['otherDialogModel', [['<BrowseOtherDialogs :model="otherDialogModel" />', 1]]],
  ];

  it('every bundle name is bound, and the 35 sites add up (arithmetic, not a claim)', () => {
    expect(VIEW_BINDINGS.map(([name]) => name)).toEqual(BUNDLE);
    let sites = 0;
    for (const [name, spellings] of VIEW_BINDINGS) {
      for (const [spelling, expected] of spellings) {
        expect(count(browseTemplate, spelling), `${name} / ${spelling}`).toBe(expected);
        sites += expected;
      }
    }
    expect(sites).toBe(35);
  });

  it('and nothing else is bound: the openers the bundle does NOT return answer 0 in the view markup', () => {
    for (const opener of [...OPENERS, 'showAttachmentDialog', 'showAboutDialog', 'showNetworkErrorDialog']) {
      expect(count(browseTemplate, opener), `view markup: ${opener}`).toBe(0);
      expect(count(browseSource, memberLine(opener)), `view destructure: ${opener}`).toBe(0);
    }
    // the only opener the composition hands to the markup is the history one, and it hands it once
    expect(count(compositionSource, memberLine('handleHistory')), 'handleHistory lines').toBe(2);
    expect(BUNDLE.filter((name) => name.startsWith('handle'))).toEqual(['handleHistory']);
  });
});

describe('the openers stay with the caller - one destructure line and one menu thunk each', () => {
  it('each of the eight is destructured once (four-space spelling) and called once, as a menu thunk', () => {
    for (const opener of OPENERS) {
      expect(count(compositionSource, memberLine(opener)), opener).toBe(1);
      expect(count(compositionSource, `() => ${opener}(),`), `${opener} thunk`).toBe(1);
    }
  });

  it('the menu block is 20 entries, one line each - the P4.1 idiom as the only indirection here', () => {
    /* RE-POINTED 2026-10-25 by Piece B, not softened: 19 caller thunks became 20 when the `Node` group gained its
       `History` entry (the menu model itself is 21 entries - the 21st, `Session` / `Log out`, is not a caller thunk
       and `src/features/ui/useMenu.test.ts` pins it). `src/features/ui/useMenu.ts` now holds the caller's contract at
       20 members and the array moved out to `./menuGroups.ts`, which its own test counts entry by entry. */
    const menu = block(compositionSource, 'useMenu({', '});', 'menu call');
    expect([...menu.matchAll(/^ {4}(\w+): \(\) => /gm)]).toHaveLength(20);
    expect(callArgs(compositionSource, 'useMenu')).toHaveLength(20);
  });

  it('the three names the dialog half hands back for the caller are held at their measured counts', () => {
    expect(count(compositionSource, memberLine('showAttachmentDialog'))).toBe(1); // destructure only
    expect(count(compositionSource, '() => showAttachmentDialog(),')).toBe(1); // the editor dep that opens it
    expect(count(compositionSource, memberLine('showAboutDialog'))).toBe(1);
    expect(count(compositionSource, '() => showAboutDialog(),')).toBe(1);
    // three lines: the facade destructure, the wiring call's dep, the dialog-half call's dep
    expect(count(compositionSource, memberLine('showNetworkErrorDialog'))).toBe(3);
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
  it('twelve owner calls: 10 in the composition, 0 in the view it came from, 2 in the file the row half moved into', () => {
    /* RE-POINTED 2026-10-25 by Piece B, not deleted and not softened: `useUnsavedChangesGuard` and
       `useNoteRowSelection` left this file for `./useBrowseRowWiring.ts` (the folder menu entry took this file over
       the 250-line budget and a file over budget gets split, never excused - D20). Both calls are still proven to
         exist EXACTLY ONCE and to exist in exactly one file, and the composition keeps the 0 that says they left. */
    for (const call of [
      'useQuasar',
      'useRouter',
      'useLayoutPanels',
      'useMarkdownEditor',
      'useMenu',
      'useSearch',
      'useBrowseModel',
      'useBrowseTreeWiring',
      'useBrowseDialogViews',
      'useShortcuts',
    ]) {
      expect(count(compositionSource, `${call}(`), call).toBe(1);
      expect(count(browseSource, `${call}(`), `view: ${call}`).toBe(0);
      expect(count(rowWiringSource, `${call}(`), `row wiring: ${call}`).toBe(0);
    }
    for (const call of ['useUnsavedChangesGuard', 'useNoteRowSelection']) {
      expect(count(compositionSource, `${call}(`), `composition: ${call}`).toBe(0);
      expect(count(browseSource, `${call}(`), `view: ${call}`).toBe(0);
      // the call shape, not the name: the new file's own header QUOTES the call it moved (`useNoteRowSelection({
      // notesStore, guard, editor })` is prose there), and a bare needle would count the quote (G50 / G36).
      expect(count(rowWiringSource, `= ${call}(`), `row wiring: ${call}`).toBe(1);
    }
    // ...and the call that replaces them in the composition is counted once there and once only.
    expect(count(compositionSource, 'useBrowseRowWiring(')).toBe(1);
    expect(count(browseSource, 'useBrowseRowWiring(')).toBe(0);
    // in its own file the name appears as the DECLARATION only - it calls nobody above itself
    expect(rowWiringSource).toContain('export function useBrowseRowWiring(deps: BrowseRowWiringDeps) {');
    expect(count(compositionSource, 'storeToRefs(')).toBe(2);
    expect(count(browseSource, 'storeToRefs(')).toBe(0);
    expect(count(rowWiringSource, 'storeToRefs(')).toBe(0);
  });

  it('the multi-line calls carry the MEASURED dep counts (1 / 5 / 20 / 7 / 10 / 7 / 16 / 4)', () => {
    const deps: [string, number][] = [
      ['useLayoutPanels', 1],
      ['useMarkdownEditor', 5],
      // RE-POINTED 2026-10-25 (Piece B): 19 thunks became 20 with the folder `History` menu entry.
      ['useMenu', 20],
      ['useSearch', 7],
      ['useBrowseModel', 10],
      ['useBrowseTreeWiring', 7],
      ['useBrowseDialogViews', 16],
      ['useShortcuts', 4],
    ];
    for (const [call, expected] of deps) {
      expect(callArgs(compositionSource, call), call).toHaveLength(expected);
    }
    // the two one-line calls, pinned as the lines they are (their args ride on the call line itself).
    // RE-POINTED 2026-10-25 to the file that spells them now: the composition keeps the negatives, the new file
    // carries the positives, and the two lines are pinned with the same exactness this file has always used.
    expect(compositionSource).not.toContain('useUnsavedChangesGuard({ $q, hasContentChanged });');
    expect(compositionSource).not.toContain('useNoteRowSelection({ notesStore, guard, editor });');
    expect(rowWiringSource).toContain('useUnsavedChangesGuard({ $q, hasContentChanged });');
    expect(rowWiringSource).toContain('useNoteRowSelection({ notesStore, guard, editor });');
    expect(count(rowWiringSource, 'return { guard, onRowClick, onTableSelection };')).toBe(1);
    // the dialog half is called with exactly the 16 names it is typed for (measured order, spelled once here; its
    // own file pins the interface those 16 names must match, member for member)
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
      'selectedNote',
      'isDark',
      'insertValue',
      'user',
      'aboutDialogVisible',
      'networkErrorDialogVisible',
      'networkErrorDialogMessage',
    ]);
  });
});
