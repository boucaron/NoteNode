import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2d + 2e + 2f (docs/P4-PLAN.md sec E.1 "final, parts 2b+", the `2d`+`2e`+`2f` batch, decision D-17) -
 * the three dialog components, driven. ONE file, THREE describes: one per component, because the ruling this batch
 * exists to record is a claim about each component's OWN surface (15 / 11 / 14), not about "the dialogs" in general.
 * A fourth describe states the D-17 boundary once for all three.
 *
 * Why a move this big needs its own file: a move of this shape is invisible to every gate. Typecheck, lint, build,
 * format:check and the backend capture pair all stay green if the Move dialog quietly loses `@selected`, if the
 * Rename dialog's title arrives empty because an alias died on the way, if the Attachments dialog's selection
 * `v-model` stops writing, or if a component re-declares a name it was handed instead of reading it off its prop.
 * The four leaf dialogs' own test files cannot see any of that: they drive the leaf components, not the wiring above
 * them. So the SHAPE of the move is pinned here, from the source text of the five files it touched: the view that
 * lost the markup and gained three tags, the three components that gained the markup, the boundary file that lists
 * what each component may read, and the chrome facade that must NOT grow.
 *
 * THE RUNG, said out loud (G46): every assertion below is source-shape (G50) - import-shaped, declaration-shaped and
 * binding-shaped needles, counted with `split` (G48). This file proves WHICH FILE OWNS WHICH NAME, that each new
 * component creates nothing, and that each prop is exactly as wide as the markup that reads it. It CANNOT prove a
 * mounted component renders and reacts: this project mounts nothing (`vitest.config.ts` runs `environment: 'node'`,
 * no `@vue/test-utils` - its absence counted in `BrowseChrome.test.ts`). That half is carried by the browser check
 * this batch asks for BEFORE any of its commits exist, and by Stage 6's per-step walk.
 *
 * GOTCHA G50 governs every count here and this batch is the worst case for it yet: three new files whose headers
 * discuss the bindings they render and the openers they must not see, and a view whose comments name dialogs it no
 * longer imports. So: every binding count is taken on a `<template>` slice (never a whole file); every import and
 * registration count uses a declaration-shaped needle (`import AboutDialog from`, `components: {`) prose cannot
 * produce by accident; and the three component headers plus the view's comments were written WITHOUT the needles this
 * file counts - the `useBrowseModel.ts` lesson `2c` recorded (the comment moved, the needles stayed).
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** G36, said out loud because this batch is the one that tripped it: the Stage-6 axios gate greps all of `src` for
 *  the axios import statement (docs/P4-PLAN.md sec E.2), and a needle list in a test file that SPELLS that
 *  statement answers the gate 5 instead of 2 - the assertion would be matched by the very file written to make it.
 *  So the two import-shaped needles below are built from pieces, exactly as `src/api/client.test.ts` (its
 *  `AXIOS_IMPORT_TEXT` / `CLIENT_IMPORT_TEXT`) and `useAttachments.test.ts` build theirs. Same text counted, fewer
 *  files found. */
const AXIOS_FROM = ['from', "'axios'"].join(' ');
const QUASAR_FROM = ['from', "'quasar'"].join(' ');

/** A file's `<template> ... </template>` block only: a binding count is markup, not prose about markup (G50). */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/** A `props: { ... }` block read whole - one prop or many, the block answers, not a wish. */
const propsBlock = (source: string) => source.slice(source.indexOf('props: {'), source.indexOf('\n  },'));

/** A `components: { ... }` registration line read whole: nothing registered extra, nothing dropped. */
const componentsLine = (source: string) => source.slice(source.indexOf('components: {'), source.indexOf('},') + 2);

/** The members of one `const NAME = reactive({ ... });` literal, in the order the view lists them. A member line is
 *  exactly two spaces, a bare name and a comma - a shorthand, which is also the proof it re-declares nothing. */
const reactiveMembers = (source: string, name: string) => {
  const start = source.indexOf(`const ${name} = reactive({`);
  if (start < 0) throw new Error(`no reactive literal for ${name}`);
  const body = source.slice(start, source.indexOf('});', start));
  return [...body.matchAll(/^ {2}(\w+),$/gm)].map((match) => match[1]!);
};

/** The members of one `export interface NAME { ... }`: only lines that start two-space-then-a-name-then-a colon, so
 *  the doc comments between members (which start `/**` or ` * `) cannot join the count (G50 again). */
const interfaceMembers = (source: string, name: string) => {
  const start = source.indexOf(`export interface ${name} {`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const body = source.slice(start, source.indexOf('\n}', start));
  return [...body.matchAll(/^ {2}(\w+): /gm)].map((match) => match[1]!);
};

// Vite `?raw` imports (the pattern `src/api/client.test.ts` set in P4.0e): which file owns which name is a claim
// about source text, and only source text answers it. No `node:fs` - this project has no @types/node.
import browseSource from '../views/BrowseView.vue?raw';
import modelsSource from '../features/browse/browseDialogModels?raw';
import browseModelSource from '../features/browse/useBrowseModel?raw';
import noteDialogsSource from './BrowseNoteDialogs.vue?raw';
import nodeDialogsSource from './BrowseNodeDialogs.vue?raw';
import otherDialogsSource from './BrowseOtherDialogs.vue?raw';

const browseTemplate = templateBlock(browseSource);
const noteTemplate = templateBlock(noteDialogsSource);
const nodeTemplate = templateBlock(nodeDialogsSource);
const otherTemplate = templateBlock(otherDialogsSource);

/* The 40 binding sites measured on the committed 731-line tree (docs/P4-LOG.md sec 1's `2d`+`2e`+`2f` row names the
   ranges they came from): 15 in the four note dialogs (63-85), 11 in the three node dialogs (88-104), 14 in About /
   NetworkError / History / Attachments (58, 60, 107, 110-118). Every pair below is (the spelling the view used to
   carry, the spelling the component carries now): the left side is asserted GONE from the view's markup and the right
   side PRESENT in the component's, which is the only way a MOVE is told apart from a rewrite. */
const NOTE_BINDINGS: [string, string][] = [
  ['v-model="renameNoteDialogVisible"', 'v-model="model.renameNoteDialogVisible"'],
  [':title="renameInput"', ':title="model.renameNoteInput"'],
  ['@confirm="confirmNoteRename"', '@confirm="model.confirmNoteRename"'],
  ['@cancel="cancelNoteRename"', '@cancel="model.cancelNoteRename"'],
  ['v-model="newNoteDialogVisible"', 'v-model="model.newNoteDialogVisible"'],
  ['@confirm="confirmNewNote"', '@confirm="model.confirmNewNote"'],
  ['v-model="deleteNoteDialogVisible"', 'v-model="model.deleteNoteDialogVisible"'],
  ['@confirm="confirmDeleteNote"', '@confirm="model.confirmDeleteNote"'],
  ['@cancel="cancelDeleteNote"', '@cancel="model.cancelDeleteNote"'],
  ['v-model="moveNoteDialogVisible"', 'v-model="model.moveNoteDialogVisible"'],
  [':tree-data="treeData"', ':tree-data="model.treeData"'],
  [':move-target-key="moveTargetKey"', ':move-target-key="model.moveTargetKey"'],
  ['@selected="onMoveNoteSelect"', '@selected="model.onMoveNoteSelect"'],
  ['@confirm="confirmMoveNote"', '@confirm="model.confirmMoveNote"'],
  ['@cancel="cancelMoveNote"', '@cancel="model.cancelMoveNote"'],
];

const NODE_BINDINGS: [string, string][] = [
  ['v-model="newNodeDialogVisible"', 'v-model="model.newNodeDialogVisible"'],
  [':title="newNodeInput"', ':title="model.newNodeInput"'],
  ['@confirm="confirmNewNode"', '@confirm="model.confirmNewNode"'],
  ['@cancel="cancelNewNode"', '@cancel="model.cancelNewNode"'],
  ['v-model="deleteNodeDialogVisible"', 'v-model="model.deleteNodeDialogVisible"'],
  ['@confirm="confirmDeleteNode"', '@confirm="model.confirmDeleteNode"'],
  ['@cancel="cancelDeleteNode"', '@cancel="model.cancelDeleteNode"'],
  ['v-model="renameNodeDialogVisible"', 'v-model="model.renameNodeDialogVisible"'],
  [':title="renameNodeInput"', ':title="model.renameNodeInput"'],
  ['@confirm="confirmNodeRename"', '@confirm="model.confirmNodeRename"'],
  ['@cancel="cancelNodeRename"', '@cancel="model.cancelNodeRename"'],
];

const OTHER_BINDINGS: [string, string][] = [
  ['v-model="aboutDialogVisible"', 'v-model="model.aboutDialogVisible"'],
  [':user="user"', ':user="model.user"'],
  ['v-model="networkErrorDialogVisible"', 'v-model="model.networkErrorDialogVisible"'],
  [':message="networkErrorDialogMessage"', ':message="model.networkErrorDialogMessage"'],
  ['v-model="historyDialogVisible"', 'v-model="model.historyDialogVisible"'],
  [':selectedNote="selectedNote"', ':selectedNote="model.selectedNote"'],
  [':isDark="isDark"', ':isDark="model.isDark"'],
  ['v-model="attachmentDialogVisible"', 'v-model="model.attachmentDialogVisible"'],
  [':attachments="attachments"', ':attachments="model.attachments"'],
  [':attachments-columns="attachmentsColumns"', ':attachments-columns="model.attachmentsColumns"'],
  ['v-model:selectedAttachment="selectedAttachment"', 'v-model:selectedAttachment="model.selectedAttachment"'],
  ['@row-click="onRowAttachmentClick"', '@row-click="model.onRowAttachmentClick"'],
  ['@insert="insertDialogAttachment"', '@insert="model.insertDialogAttachment"'],
  ['@close="closeDialogAttachment"', '@close="model.closeDialogAttachment"'],
];

/* ------------------------------------------------------------------ *
 * describe 1 - 2d, the four NOTE dialogs
 * ------------------------------------------------------------------ */

describe('BrowseNoteDialogs.vue (2d) - four dialogs, 15 bindings, ONE prop typed to exactly those 15', () => {
  it('the view imports no dialog component and renders exactly one tag for this group', () => {
    for (const dialog of ['RenameNoteDialog', 'NewNoteDialog', 'DeleteNoteDialog', 'MoveNoteDialog']) {
      expect(count(browseSource, `import ${dialog} from`), dialog).toBe(0);
    }
    expect(count(browseTemplate, '<BrowseNoteDialogs :model="noteDialogModel" />')).toBe(1);
  });

  it('the component imports the four dialogs and registers exactly those four', () => {
    for (const [dialog, path] of [
      ['RenameNoteDialog', '../features/note/RenameNoteDialog.vue'],
      ['NewNoteDialog', '../features/note/NewNoteDialog.vue'],
      ['DeleteNoteDialog', '../features/note/DeleteNoteDialog.vue'],
      ['MoveNoteDialog', '../features/note/MoveNoteDialog.vue'],
    ] as [string, string][]) {
      expect(count(noteDialogsSource, `import ${dialog} from '${path}'`), dialog).toBe(1);
    }
    expect(componentsLine(noteDialogsSource)).toBe(
      'components: { RenameNoteDialog, NewNoteDialog, DeleteNoteDialog, MoveNoteDialog },',
    );
  });

  it('ONE prop, named `model`, required, typed to THIS surface and not to the 17-member chrome model (D-17)', () => {
    const props = propsBlock(noteDialogsSource);
    expect(props).toContain('model: {');
    expect(props).toContain('PropType<ReactiveBrowseNoteDialogModel>');
    expect(props).toContain('required: true');
    expect(count(props, 'type: Object as PropType<')).toBe(1);
    expect(props).toContain('D-17');
    // the chrome's type and the chrome's facade are both absent: this prop is not a slice of the model facade
    expect(count(noteDialogsSource, 'ReactiveBrowseModel'), 'the chrome type').toBe(0);
    expect(count(noteDialogsSource, 'useBrowseModel'), 'the chrome facade').toBe(0);
    expect(count(noteDialogsSource, "from '../features/browse/browseDialogModels'")).toBe(1);
  });

  it('the 15 binding sites moved whole: the old spellings are gone from the view, the new ones are in the component', () => {
    for (const [oldSpelling, newSpelling] of NOTE_BINDINGS) {
      // `:tree-data="treeData"` is the ONE pair that must survive on the view side: the two layouts still bind it,
      // and `stores/treeStore.test.ts` pins that its count dropped 3 -> 2 because the third view moved here.
      if (oldSpelling === ':tree-data="treeData"') {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(2);
      } else {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      }
      expect(count(noteTemplate, newSpelling), newSpelling).toBe(1);
    }
    expect(NOTE_BINDINGS).toHaveLength(15);
    // 15 reads, every one of them off the one prop, and no bare name left in the moved markup.
    expect(count(noteTemplate, 'model.')).toBe(15);
  });

  it('the component creates nothing: no state, no setup body, no composable call, no request, no Quasar tag', () => {
    for (const needle of ['= ref(', 'ref(', 'computed(', 'reactive(', 'watch(', 'setup(', 'useNoteDialogs(']) {
      expect(count(noteDialogsSource, needle), needle).toBe(0);
    }
    for (const needle of [AXIOS_FROM, QUASAR_FROM, '/api/', 'api/client', 'Notify']) {
      expect(count(noteDialogsSource, needle), needle).toBe(0);
    }
    expect(noteDialogsSource.split('\n').length).toBeLessThanOrEqual(250);
  });

  it('the boundary and the view agree exactly: interface members, the view literal and the reads are the same 15', () => {
    const iface = interfaceMembers(modelsSource, 'BrowseNoteDialogModel');
    const literal = reactiveMembers(browseSource, 'noteDialogModel');
    expect(iface).toHaveLength(15);
    expect(literal).toHaveLength(15);
    expect([...literal].sort()).toEqual([...iface].sort());
    expect(count(browseSource, 'const noteDialogModel = reactive({')).toBe(1);
    // The boundary file declares no state at all: it lists owners, it does not become one.
    expect(count(modelsSource, '= ref('), 'the boundary owns no state').toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * describe 2 - 2e, the three NODE dialogs
 * ------------------------------------------------------------------ */

describe('BrowseNodeDialogs.vue (2e) - three dialogs, 11 bindings, one owner behind all eleven', () => {
  it('the view imports no dialog component and renders exactly one tag for this group', () => {
    for (const dialog of ['NewNodeDialog', 'DeleteNodeDialog', 'RenameNodeDialog']) {
      expect(count(browseSource, `import ${dialog} from`), dialog).toBe(0);
    }
    expect(count(browseTemplate, '<BrowseNodeDialogs :model="nodeDialogModel" />')).toBe(1);
  });

  it('the component imports the three dialogs and registers exactly those three', () => {
    for (const [dialog, path] of [
      ['NewNodeDialog', '../features/node/NewNodeDialog.vue'],
      ['DeleteNodeDialog', '../features/node/DeleteNodeDialog.vue'],
      ['RenameNodeDialog', '../features/node/RenameNodeDialog.vue'],
    ] as [string, string][]) {
      expect(count(nodeDialogsSource, `import ${dialog} from '${path}'`), dialog).toBe(1);
    }
    expect(componentsLine(nodeDialogsSource)).toBe(
      'components: { NewNodeDialog, DeleteNodeDialog, RenameNodeDialog },',
    );
  });

  it('ONE prop typed to this 11-member surface, and the 11 binding sites moved whole', () => {
    const props = propsBlock(nodeDialogsSource);
    expect(props).toContain('model: {');
    expect(props).toContain('PropType<ReactiveBrowseNodeDialogModel>');
    expect(count(props, 'type: Object as PropType<')).toBe(1);
    expect(NODE_BINDINGS).toHaveLength(11);
    for (const [oldSpelling, newSpelling] of NODE_BINDINGS) {
      expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      expect(count(nodeTemplate, newSpelling), newSpelling).toBe(1);
    }
    expect(count(nodeTemplate, 'model.')).toBe(11);
  });

  it("the three openers stay the VIEW'S (menu thunks, and the composer test reads them there) - none is handed down", () => {
    for (const opener of ['handleNewNode', 'handleRenameNode', 'handleDeleteNode']) {
      expect(count(browseSource, `  ${opener},`), opener).toBe(1); // once, in the destructuring: the menu thunk
      // spells it as `x: () => handleX(),` and the model literal does not list an opener at all
    }
    expect(count(nodeTemplate, 'handle'), 'no opener in this markup').toBe(0);
    expect(count(nodeDialogsSource, 'handleNewNode'), 'the opener name').toBe(0);
  });

  it('the component creates nothing, and the boundary lists exactly the 11 the view hands it', () => {
    for (const needle of ['= ref(', 'ref(', 'computed(', 'reactive(', 'watch(', 'setup(', 'useNodeDialogs(']) {
      expect(count(nodeDialogsSource, needle), needle).toBe(0);
    }
    for (const needle of [AXIOS_FROM, QUASAR_FROM, '/api/', 'api/client', 'Notify']) {
      expect(count(nodeDialogsSource, needle), needle).toBe(0);
    }
    expect(nodeDialogsSource.split('\n').length).toBeLessThanOrEqual(250);
    const iface = interfaceMembers(modelsSource, 'BrowseNodeDialogModel');
    const literal = reactiveMembers(browseSource, 'nodeDialogModel');
    expect(iface).toHaveLength(11);
    expect(literal).toHaveLength(11);
    expect([...literal].sort()).toEqual([...iface].sort());
    expect(count(browseSource, 'const nodeDialogModel = reactive({')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * describe 3 - 2f, About / NetworkError / History / Attachments
 * ------------------------------------------------------------------ */

describe('BrowseOtherDialogs.vue (2f) - four dialogs, 14 bindings, FOUR owners and no fifth', () => {
  it('the view imports no dialog component and renders exactly one tag for this group', () => {
    for (const dialog of ['AboutDialog', 'NetworkErrorDialog', 'HistoryDialog', 'AttachmentDialog']) {
      expect(count(browseSource, `import ${dialog} from`), dialog).toBe(0);
    }
    expect(count(browseTemplate, '<BrowseOtherDialogs :model="otherDialogModel" />')).toBe(1);
  });

  it('the four dialogs are imported once each, from the folders P4.5 / P4.7 gave them, and registered whole', () => {
    expect(count(otherDialogsSource, "import AboutDialog from './AboutDialog.vue'")).toBe(1);
    expect(count(otherDialogsSource, "import NetworkErrorDialog from './NetworkErrorDialog.vue'")).toBe(1);
    expect(count(otherDialogsSource, "import HistoryDialog from '../features/history/HistoryDialog.vue'")).toBe(1);
    expect(
      count(otherDialogsSource, "import AttachmentDialog from '../features/attachments/AttachmentDialog.vue'"),
    ).toBe(1);
    expect(componentsLine(otherDialogsSource)).toBe(
      'components: { AboutDialog, NetworkErrorDialog, HistoryDialog, AttachmentDialog },',
    );
  });

  it('ONE prop typed to the 14-member surface, and the 14 binding sites moved whole', () => {
    const props = propsBlock(otherDialogsSource);
    expect(props).toContain('model: {');
    expect(props).toContain('PropType<ReactiveBrowseOtherDialogModel>');
    expect(count(props, 'type: Object as PropType<')).toBe(1);
    expect(OTHER_BINDINGS).toHaveLength(14);
    for (const [oldSpelling, newSpelling] of OTHER_BINDINGS) {
      expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      expect(count(otherTemplate, newSpelling), newSpelling).toBe(1);
    }
    expect(count(otherTemplate, 'model.')).toBe(14);
  });

  it("the openers stay the VIEW'S: nothing in this renderer can open a dialog or write the error pair", () => {
    for (const opener of ['show', 'handle', 'const networkError']) {
      expect(count(otherTemplate, opener), opener).toBe(0);
    }
    // both layouts still bind their own @history (the pin useHistory.test.ts owns, re-pointed nowhere)
    expect(count(browseTemplate, '@history="handleHistory"')).toBe(2);
  });

  it('the component creates nothing, and four owners are named by the boundary it is typed to', () => {
    for (const needle of [
      '= ref(',
      'ref(',
      'computed(',
      'reactive(',
      'watch(',
      'setup(',
      'useHistory(',
      'useAttachments(',
    ]) {
      expect(count(otherDialogsSource, needle), needle).toBe(0);
    }
    for (const needle of [AXIOS_FROM, QUASAR_FROM, '/api/', 'api/client', 'Notify']) {
      expect(count(otherDialogsSource, needle), needle).toBe(0);
    }
    expect(otherDialogsSource.split('\n').length).toBeLessThanOrEqual(250);
    const iface = interfaceMembers(modelsSource, 'BrowseOtherDialogModel');
    const literal = reactiveMembers(browseSource, 'otherDialogModel');
    expect(iface).toHaveLength(14);
    expect(literal).toHaveLength(14);
    expect([...literal].sort()).toEqual([...iface].sort());
    expect(count(browseSource, 'const otherDialogModel = reactive({')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * describe 4 - the D-17 boundary, stated once for all three
 * ------------------------------------------------------------------ */

describe('the D-17 boundary (ruled 2026-10-22): each prop is exactly as wide as the markup that reads it', () => {
  it('15 / 11 / 14 = the 40 sites measured on the committed tree, and 40 `model.` reads in the three templates', () => {
    expect([NOTE_BINDINGS.length, NODE_BINDINGS.length, OTHER_BINDINGS.length]).toEqual([15, 11, 14]);
    expect(NOTE_BINDINGS.length + NODE_BINDINGS.length + OTHER_BINDINGS.length).toBe(40);
    expect([count(noteTemplate, 'model.'), count(nodeTemplate, 'model.'), count(otherTemplate, 'model.')]).toEqual([
      15, 11, 14,
    ]);
    expect([
      interfaceMembers(modelsSource, 'BrowseNoteDialogModel').length,
      interfaceMembers(modelsSource, 'BrowseNodeDialogModel').length,
      interfaceMembers(modelsSource, 'BrowseOtherDialogModel').length,
    ]).toEqual([15, 11, 14]);
  });

  it('`BrowseModel` is NOT grown to carry the dialogs: it stays the chrome view, and no dialog file imports it', () => {
    expect(count(browseModelSource, 'export interface BrowseModel {')).toBe(1);
    expect(count(browseSource, 'const model = reactive(browseModel);')).toBe(1);
    expect(count(browseTemplate, '<BrowseChrome :model="model" />')).toBe(1);
    for (const source of [noteDialogsSource, nodeDialogsSource, otherDialogsSource]) {
      expect(count(source, 'ReactiveBrowseModel'), 'the chrome type').toBe(0);
      expect(count(source, 'browseModel'), 'the chrome facade').toBe(0);
    }
    // the boundary file creates no state: 15 + 11 + 14 members, zero refs declared
    expect(count(modelsSource, '= ref(')).toBe(0);
    expect(count(modelsSource, 'ref(')).toBe(0);
    expect(modelsSource.split('\n').length).toBeLessThanOrEqual(250);
  });

  it('the view keeps the chrome, keeps both layouts, and keeps no dialog markup of its own', () => {
    for (const tag of [
      '<RenameNoteDialog',
      '<NewNoteDialog',
      '<DeleteNoteDialog',
      '<MoveNoteDialog',
      '<NewNodeDialog',
    ]) {
      expect(count(browseTemplate, tag), tag).toBe(0);
    }
    for (const tag of [
      '<DeleteNodeDialog',
      '<RenameNodeDialog',
      '<AboutDialog',
      '<HistoryDialog',
      '<AttachmentDialog',
    ]) {
      expect(count(browseTemplate, tag), tag).toBe(0);
    }
    expect(count(browseTemplate, '<DesktopLayout')).toBe(1);
    expect(count(browseTemplate, '<MobileLayout')).toBe(1);
    // four `:model=` bindings in the view's markup: the chrome plus the three dialog groups
    expect(count(browseTemplate, ':model="')).toBe(4);
    // three reactive views built here, and only three
    expect(count(browseSource, '= reactive({')).toBe(3);
    expect(count(browseSource, 'const model = reactive(browseModel);')).toBe(1);
  });
});
