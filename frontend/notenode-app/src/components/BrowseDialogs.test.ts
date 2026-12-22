import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2d + 2e + 2f (docs/P4-PLAN.md sec E.1, decision D-17) - the three dialog components,
 * ONE file, THREE describes, one per component: the ruling is a claim about each component's OWN surface (17
 * / 19 / 20 binding sites since D3 on 2026-11-02, 15 / 11 / 17 at 2026-10-26), not "the dialogs" in general.
 * A fourth describe states the D-17 boundary once for all three; a FIFTH came at `P5.8` (docs/P5-PLAN.md sec C
 * position 1): the four LEAF dialogs' own markup, the 255 cap.
 *
 * Why a move this big needs its own file: it is invisible to every gate. Typecheck, lint, build, format:check
 * and the backend capture pair all stay green if the Move dialog loses `@selected`, if the Rename dialog's
 * title arrives empty because an alias died on the way, or if a component re-declares a name it was handed
 * instead of reading it off its prop. The leaf dialogs' own tests drive the components, not the wiring above
 * them, so the SHAPE of the move is pinned here from source text: the view that lost the markup, the three
 * components that gained it, the boundary listing what each may read, and the chrome facade that must NOT grow.
 *
 * THE RUNG (G46): every assertion is source-shape (G50) - import-, declaration- and binding-shaped needles
 * counted with `split` (G48). It proves WHICH FILE OWNS WHICH NAME, that each new component creates nothing,
 * and that each prop is exactly as wide as the markup reading it. It CANNOT prove a mounted component renders
 * and reacts: the project mounts nothing (`vitest.config.ts` runs `environment: 'node'`, no `@vue/test-utils`
 * - counted in `BrowseChrome.test.ts`); that half is the browser check this batch asked for before its commits
 * and Stage 6's per-step walk.
 *
 * G50 governs every count and this batch is its worst case: new files whose headers discuss the bindings they
 * render and the openers they must not see, and a view whose comments name dialogs it no longer imports. So
 * binding counts are taken on a `<template>` slice, never a whole file; import and registration counts use
 * declaration-shaped needles (`import AboutDialog from`, `components: {`) prose cannot produce by accident; and
 * those headers were written WITHOUT the needles counted here.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** G36, said out loud because this batch tripped it: the Stage-6 axios gate greps all of `src` for the
 *  axios import statement (docs/P4-PLAN.md sec E.2), and a needle list that SPELLS that statement answers
 *  the gate 5 instead of 2 - matched by the very file written to make it. Both import-shaped needles are built
 *  from pieces, as `src/api/client.test.ts` and `useAttachments.test.ts` build theirs. */
const AXIOS_FROM = ['from', "'axios'"].join(' ');
const QUASAR_FROM = ['from', "'quasar'"].join(' ');

/** A file's `<template> ... </template>` block only: a binding count is markup, not prose about markup (G50). */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/** A `props: { ... }` block read whole - one prop or many, the block answers, not a wish.
 *  RE-POINTED 2026-10-30: the end needle was the FIRST `\n  },`, which ended the `props` block only while
 *  the `components:` registration above it fitted ONE line. Six names measure 123 columns > prettier's 120, so
 *  it is wrapped and that `\n  },` now comes BEFORE `props: {`, emptying the slice. The needle is anchored after
 *  `props: {`; the claim is unchanged. */
const propsBlock = (source: string) => {
  const start = source.indexOf('props: {');

  return source.slice(start, source.indexOf('\n  },', start));
};

/** A `components: { ... }` registration read whole: nothing registered extra, nothing dropped. */
const componentsLine = (source: string) => source.slice(source.indexOf('components: {'), source.indexOf('},') + 2);

/** The names inside it, in file order - spelled so the claim survives prettier wrapping one name per line
 *  (what it did on 2026-10-30, see `propsBlock`). */
const componentsNames = (source: string) => [...componentsLine(source).matchAll(/(\w+),/g)].map((match) => match[1]!);

/** The names that OPEN something: the seven the caller destructures (four note, three node) plus the four
 *  the rest of the page opens with. Wiring, not markup, and the rule this batch rules - inherited by `2h`
 *  - is that none of them reaches a RENDERER. Measured counts, spelled WITH their indent: one destructure line
 *  plus one menu thunk per opener in the composition, and the dialog half naming its own seven TWICE (its
 *  destructure of the four owners plus the bundle it hands back) - handing them back IS the design its header
 *  names and `2h`'s point is that the CALLER keeps them (`useShortcuts.test.ts` reads them there). */
const OPENERS = [
  'handleNewNote',
  'handleRenameNote',
  'handleDeleteNote',
  'handleMoveNote',
  'handleNewNode',
  'handleRenameNode',
  'handleDeleteNode',
  'handleHistory',
  'showAttachmentDialog',
  'showAboutDialog',
  'showNetworkErrorDialog',
  // 2026-10-30, item 26 (docs/P5-PLAN.md section 2): the folder move's opener, the eighth of the dialog openers.
  'handleMoveFolder',
];

/** A member line of a multi-line destructure or return bundle, spelled WITH its four-space indent and its
 *  newline anchor (G54, re-tripped by `2h`): the two-space spelling is a SUBSTRING of the four-space line,
 *  so it answers 3 where the honest answer is 1 and cannot tell a destructure from a literal. */
const memberLine = (name: string) => `\n    ${name},`;

/** One `const NAME = ... ({ ... });` literal read as a SLICE. G52: BOTH anchors THROW - a `-1` returning an
 *  empty slice answers 0 for every length below and makes a broken anchor look green. The SLICE, not the
 *  whole file: a member name also appears in the destructure feeding the literal, so a whole-file count answers
 *  4 (`renameNoteDialogVisible`) or 2 (`historyDialogVisible`) and proves nothing. */
const reactiveBlock = (source: string, name: string) => {
  const start = source.indexOf(`const ${name} = reactive({`);
  if (start < 0) throw new Error(`no reactive literal for ${name}`);
  const end = source.indexOf('});', start);
  if (end < 0) throw new Error(`no closing brace for the reactive literal ${name}`);
  return source.slice(start, end);
};

/** The members of one such literal, in the order its owner lists them - a bare name and a comma, ANY
 *  indent. `2h` moved the literals inside a function body, where prettier indents a member with FOUR
 *  spaces, so the old two-space regex answers 0 for all three. The claim is the MEMBER SET and its count,
 *  indentation-independent; the four-space spelling is pinned once per group from the slice, newlines anchored
 *  (G54). A member line is a bare name and a comma: the owner re-declares nothing. */
const reactiveMembers = (source: string, name: string) =>
  [...reactiveBlock(source, name).matchAll(/^ +(\w+),$/gm)].map((match) => match[1]!);

/** The members of one `export interface NAME { ... }`: only two-space-then-name-then-colon lines, so the
 *  doc comments between members cannot join the count (G50). */
const interfaceMembers = (source: string, name: string) => {
  const start = source.indexOf(`export interface ${name} {`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const body = source.slice(start, source.indexOf('\n}', start));
  return [...body.matchAll(/^ {2}(\w+): /gm)].map((match) => match[1]!);
};

// Vite `?raw` imports (the pattern `src/api/client.test.ts` set in P4.0e): which file owns which
// name is a claim about source text, and only source text answers it. No `node:fs` - no @types/node.
import browseSource from '../views/BrowseView.vue?raw';
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the three `reactive` VIEWS were built at the foot of the
   view's setup; `2h` moved it to src/features/browse/useBrowseComposition.ts (the chrome's model view)
   and src/features/browse/useBrowseDialogViews.ts (these three, with the four state owners they read through).
   Every literal / count / opener pin follows them - RE-POINTED, not dropped, not softened; the view-side pins
   stay as evidence the move left nothing behind. */
import compositionSource from '../features/browse/useBrowseComposition?raw';
// 2026-10-26 (the chrome seam): the `reactive` VIEW of the facade is built in this file now - the
// same claim, followed one file further as `2h` followed it out of the view.
import chromeWiringSource from '../features/browse/useBrowseChromeWiring?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';
import modelsSource from '../features/browse/browseDialogModels?raw';
import browseModelSource from '../features/browse/useBrowseModel?raw';
import noteDialogsSource from './BrowseNoteDialogs.vue?raw';
import nodeDialogsSource from './BrowseNodeDialogs.vue?raw';
import otherDialogsSource from './BrowseOtherDialogs.vue?raw';
/* P5.8 rung 1 (describe 5): the four LEAF dialogs whose one q-input each now carries the 255 cap. No test
   pinned these four files' markup before this rung: `grep -rn maxlength frontend/notenode-app/src` on the
   pre-rung tree answers ZERO (logs/p5_f6_p58_facts.txt recorded the same). */
import newNoteDialogSource from '../features/note/NewNoteDialog.vue?raw';
import renameNoteDialogSource from '../features/note/RenameNoteDialog.vue?raw';
import newNodeDialogSource from '../features/node/NewNodeDialog.vue?raw';
import renameNodeDialogSource from '../features/node/RenameNodeDialog.vue?raw';

const browseTemplate = templateBlock(browseSource);
const noteTemplate = templateBlock(noteDialogsSource);
const nodeTemplate = templateBlock(nodeDialogsSource);
const otherTemplate = templateBlock(otherDialogsSource);

/* The 40 binding sites measured on the committed 731-line tree (docs/P4-LOG.md sec 1's `2d`+`2e`+`2f` row
   names the ranges): 15 note (63-85), 11 node (88-104), 14 About / NetworkError / History / Attachments
   (58, 60, 107, 110-118). RE-POINTED 2026-10-25 by Piece B (`:historyTarget`, one new attribute): 15 and 41.
   RE-POINTED 2026-10-26 by the trash (docs/P5-PLAN.md item 21, two attributes on one new tag): 17 and 43. The
   40 stands as what it measured; the pairs below are re-taken against THIS tree.
   Each pair is (the spelling the view used to carry, the spelling the component carries now): left asserted
   GONE from the view's markup, right PRESENT in the component's - the only way a MOVE is told from a rewrite. */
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
  /* NOT moved bindings - the TWO D3 added 2026-11-02 (docs/P5.1-PLAN.md section 29's queue: a folder picker
     in the New note dialog). The view never carried either name (no such picker existed), so the left
     halves are the spellings a moved binding would have had and never had. The picker's THIRD binding is not a
     new member and not in this list: `:tree-data="model.treeData"` is read a SECOND time by this group - the New
     note's picker and the note move's picker render the ONE array the two layouts render (D-1) - and the loop
     below pins it at 2. 15 -> 17 sites, 18 `model.` reads: the first stop where the two counts differ, named
     rather than smoothed. */
  [':new-note-parent-key="newNoteParentKey"', ':new-note-parent-key="model.newNoteParentKey"'],
  ['@selected="onNewNoteParentSelect"', '@selected="model.onNewNoteParentSelect"'],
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
  /* NOT moved bindings - the SIX item 26 of docs/P5-PLAN.md section 2 added 2026-10-30 (the folder move),
     kept apart like `historyTarget`: the view never carried these names because no folder move existed to
     ask for one. ONE of the six is the exception, pinned as a measurement: `:tree-data="treeData"` is still bound
     TWICE in the view's markup - the layouts render the tree itself - while this component reads the same array
     as `model.treeData`: three renderers, one array (D-1). */
  ['v-model="moveFolderDialogVisible"', 'v-model="model.moveFolderDialogVisible"'],
  [':tree-data="treeData"', ':tree-data="model.treeData"'],
  [':move-target-key="moveFolderTargetKey"', ':move-target-key="model.moveFolderTargetKey"'],
  ['@selected="onMoveFolderTargetSelect"', '@selected="model.onMoveFolderTargetSelect"'],
  ['@confirm="confirmMoveFolder"', '@confirm="model.confirmMoveFolder"'],
  ['@cancel="cancelMoveFolder"', '@cancel="model.cancelMoveFolder"'],
  /* NOT moved bindings - the TWO D3 added 2026-11-02 (docs/P5.1-PLAN.md section 29's queue): the New NODE
     dialog's picker, twin of the note pair above, kept for the same reason (the view never carried either
     name) and with the same `:tree-data="model.treeData"` second read, pinned at 2 below. 17 -> 19 sites, 17 ->
     20 reads. */
  [':new-node-parent-key="newNodeParentKey"', ':new-node-parent-key="model.newNodeParentKey"'],
  ['@selected="onNewNodeParentSelect"', '@selected="model.onNewNodeParentSelect"'],
];

const OTHER_BINDINGS: [string, string][] = [
  ['v-model="aboutDialogVisible"', 'v-model="model.aboutDialogVisible"'],
  [':user="user"', ':user="model.user"'],
  ['v-model="networkErrorDialogVisible"', 'v-model="model.networkErrorDialogVisible"'],
  [':message="networkErrorDialogMessage"', ':message="model.networkErrorDialogMessage"'],
  ['v-model="historyDialogVisible"', 'v-model="model.historyDialogVisible"'],
  [':selectedNote="selectedNote"', ':selectedNote="model.selectedNote"'],
  [':isDark="isDark"', ':isDark="model.isDark"'],
  /* NOT a moved binding - a NEW one, added 2026-10-25 by Piece B. The view never carried `historyTarget`
     because no folder history existed to ask for it: the left half, asserted 0 in the view's markup, is
     what says the new name reached the RENDERER and not the view. */
  [':historyTarget="historyTarget"', ':historyTarget="model.historyTarget"'],
  ['v-model="attachmentDialogVisible"', 'v-model="model.attachmentDialogVisible"'],
  [':attachments="attachments"', ':attachments="model.attachments"'],
  [':attachments-columns="attachmentsColumns"', ':attachments-columns="model.attachmentsColumns"'],
  ['v-model:selectedAttachment="selectedAttachment"', 'v-model:selectedAttachment="model.selectedAttachment"'],
  ['@row-click="onRowAttachmentClick"', '@row-click="model.onRowAttachmentClick"'],
  ['@insert="insertDialogAttachment"', '@insert="model.insertDialogAttachment"'],
  ['@close="closeDialogAttachment"', '@close="model.closeDialogAttachment"'],
  /* NOT moved bindings - the three P5.10 (2026-10-29) added, kept apart like `historyTarget`: no pager
     existed for the view to carry them. The attachment table is paginated by the server now, so its
     renderer is fed the whole-list count, the page Quasar shows and one route for a page change: 15 -> 18 across
     the D-17 boundary. */
  [':attachments-total="attachmentsTotal"', ':attachments-total="model.attachmentsTotal"'],
  [':attachments-pagination="attachmentsPagination"', ':attachments-pagination="model.attachmentsPagination"'],
  ['@pagination="onAttachmentPagination"', '@pagination="model.onAttachmentPagination"'],
  /* NOT moved bindings - the two P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7) added: no note filter
     existed for the view to carry them. The Attachments dialog switches between the note on screen's
     attachments and every attachment the application holds, so its renderer is fed WHICH list it shows and the
     one route that changes it: 18 -> 20. */
  [':attachments-scope="attachmentsScope"', ':attachments-scope="model.attachmentsScope"'],
  ['@scope-toggle="onAttachmentScopeToggle"', '@scope-toggle="model.onAttachmentScopeToggle"'],
  /* NOT moved bindings - the two that ARRIVED 2026-10-26 and LEFT 2026-10-27, kept apart and pinned ABSENT
     on both sides: the view never carried a trash name, the dialog they fed is deleted (docs/P5-PLAN.md
     item 22), and the names are read out of `src/stores/trashStore.ts` by the panels instead. */
];

/** The two bindings the trash dialog needed and the panels replacing it do not (G54: pinned in the view's
 *  markup AND the renderer's, so "gone" means gone, not "un-counted"). */
const TRASH_BINDINGS_GONE: [string, string][] = [
  ['v-model="trashDialogVisible"', 'v-model="model.trashDialogVisible"'],
  [':trash-target="trashTarget"', ':trash-target="model.trashTarget"'],
];

// describe 1 - 2d, the four NOTE dialogs

describe('BrowseNoteDialogs.vue (2d) - four dialogs, 17 bindings (D3, 2026-11-02), ONE prop typed to exactly those 17', () => {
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

  it('the 17 binding sites are in place: the old spellings gone from the view, the new ones in the component', () => {
    for (const [oldSpelling, newSpelling] of NOTE_BINDINGS) {
      // `:tree-data="treeData"` is the ONE pair that must survive on the view side: the two layouts still
      // bind it, and `stores/treeStore.test.ts` pins that its count dropped 3 -> 2 as the third view moved.
      if (oldSpelling === ':tree-data="treeData"') {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(2);
      } else {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      }
      /* RE-POINTED 2026-11-02 by D3: ONE spelling of this group is read TWICE - `:tree-data` is bound by the
         note move's dialog AND the new note's picker: one `model.treeData`, one `treeStore.roots` ref (D-1).
         Every other site stays at 1, so the exception is a shared member, not a second array entering the file. */
      expect(count(noteTemplate, newSpelling), newSpelling).toBe(newSpelling === ':tree-data="model.treeData"' ? 2 : 1);
    }
    expect(NOTE_BINDINGS).toHaveLength(17);
    // 18 reads of 17 members, all off the one prop, no bare name left in the moved markup. The extra read
    // is the shared `treeData`: member count and read count are pinned as two numbers on purpose.
    expect(count(noteTemplate, 'model.')).toBe(18);
    // D3's picker markup is drawn: the tree tag the dialog now renders, its picked key and its select route.
    expect(count(newNoteDialogSource, '<q-tree'), 'the New note dialog renders one tree').toBe(1);
    expect(count(noteTemplate, ':new-note-parent-key="model.newNoteParentKey"')).toBe(1);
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

  it('the boundary and the view agree exactly: interface members, the model literal and the reads - 17 / 17 / 18', () => {
    const iface = interfaceMembers(modelsSource, 'BrowseNoteDialogModel');
    const literal = reactiveMembers(dialogViewsSource, 'noteDialogModel');
    // RE-POINTED 2026-11-02 by D3: 15 -> 17 on both sides (`newNoteParentKey`, `onNewNoteParentSelect`,
    // both owned by `src/features/note/useNoteNewAndDeleteDialogs.ts`), and the READS at 18 as above.
    expect(iface).toHaveLength(17);
    expect(literal).toHaveLength(17);
    expect([...literal].sort()).toEqual([...iface].sort());
    // RE-POINTED by `2h`: the literal moved with the setup that built it; the view answers 0 because it
    // hands on the finished view rather than building one.
    expect(count(dialogViewsSource, 'const noteDialogModel = reactive({')).toBe(1);
    expect(count(browseSource, 'const noteDialogModel = reactive({')).toBe(0);
    // and the composition owns this view neither: it builds the CHROME's view only
    expect(count(compositionSource, 'const noteDialogModel = reactive({')).toBe(0);
    // the indent `2h` moved the members to, pinned from the SLICE once per group (whole-file the same name
    // also appears in the destructure above the literal: measured 4, which proves nothing)
    expect(reactiveBlock(dialogViewsSource, 'noteDialogModel')).toContain('\n    renameNoteDialogVisible,\n');
    // The boundary file declares no state at all: it lists owners, it does not become one.
    expect(count(modelsSource, '= ref('), 'the boundary owns no state').toBe(0);
  });
});

// describe 2 - 2e, the NODE dialogs (three since `2e`, four since item 26 of docs/P5-PLAN.md section 2)

describe('BrowseNodeDialogs.vue (2e) - four dialogs, 19 bindings, two owners behind all nineteen', () => {
  it('the view imports no dialog component and renders exactly one tag for this group', () => {
    for (const dialog of ['NewNodeDialog', 'DeleteNodeDialog', 'RenameNodeDialog', 'MoveFolderDialog']) {
      expect(count(browseSource, `import ${dialog} from`), dialog).toBe(0);
      expect(count(browseTemplate, `<${dialog}`), dialog).toBe(0);
    }
    expect(count(browseTemplate, '<BrowseNodeDialogs :model="nodeDialogModel" />')).toBe(1);
  });

  it('the component imports the four dialogs and registers exactly those four', () => {
    for (const [dialog, path] of [
      ['NewNodeDialog', '../features/node/NewNodeDialog.vue'],
      ['DeleteNodeDialog', '../features/node/DeleteNodeDialog.vue'],
      ['RenameNodeDialog', '../features/node/RenameNodeDialog.vue'],
      // 2026-10-30, item 26: the folder move's dialog lives in the folder its owner lives in.
      ['MoveFolderDialog', '../features/move/MoveFolderDialog.vue'],
    ] as [string, string][]) {
      expect(count(nodeDialogsSource, `import ${dialog} from '${path}'`), dialog).toBe(1);
    }
    /* The one-line spelling, pinned as the line it is. `componentsNames` (the matchAll reading used for
       `BrowseOtherDialogs.vue`'s SIX-name registration, which prettier wraps because it measures 123 columns)
       is NOT used here: four names fit inside 120 columns. Measured: 88 characters with its indent. */
    expect(componentsLine(nodeDialogsSource)).toBe(
      'components: { NewNodeDialog, DeleteNodeDialog, RenameNodeDialog, MoveFolderDialog },',
    );
  });

  it('ONE prop typed to this 19-member surface, and the 19 binding sites in place (11 moved by `2e`, 6 added by item 26, 2 added by D3)', () => {
    const props = propsBlock(nodeDialogsSource);
    expect(props).toContain('model: {');
    expect(props).toContain('PropType<ReactiveBrowseNodeDialogModel>');
    expect(count(props, 'type: Object as PropType<')).toBe(1);
    // RE-POINTED 2026-10-30 (item 26): 11 -> 17, the six the Move Folder dialog is drawn from. None is a
    // re-declaration: five belong to `src/features/move/useMoveFolderDialog.ts` and `treeData` to
    // `src/stores/treeStore.ts`, the ref the note group already carries. RE-POINTED 2026-11-02 by D3:
    // 17 -> 19, the two the New node dialog's own picker is drawn from (`newNodeParentKey`,
    // `onNewNodeParentSelect`, owned by `src/features/node/useNewNodeDialog.ts`, handed up through
    // `src/features/node/useNodeDialogs.ts`) - also a re-declaration of nothing.
    expect(NODE_BINDINGS).toHaveLength(19);
    for (const [oldSpelling, newSpelling] of NODE_BINDINGS) {
      // The one left half the view STILL binds: both layouts bind the tree array itself.
      if (oldSpelling === ':tree-data="treeData"') {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(2);
      } else {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      }
      /* RE-POINTED 2026-11-02 by D3: the exception the note group carries too - `:tree-data` bound by the folder
         move's dialog AND the new node's picker (one `model.treeData`, one `treeStore.roots` ref, D-1), every
         other site of this group at 1. */
      expect(count(nodeTemplate, newSpelling), newSpelling).toBe(newSpelling === ':tree-data="model.treeData"' ? 2 : 1);
    }
    // RE-POINTED 2026-11-02 by D3: 19 reads of 19 members - 17 sites became 19, the extra read being the
    // shared `treeData` the two pickers render. All off the one prop, no bare name left in this markup.
    expect(count(nodeTemplate, 'model.')).toBe(20);
    expect(count(nodeTemplate, '<MoveFolderDialog')).toBe(1);
    // D3's picker markup is drawn: the tree tag the dialog now renders, its picked key and its select route.
    expect(count(newNodeDialogSource, '<q-tree'), 'the New node dialog renders one tree').toBe(1);
    expect(count(nodeTemplate, ':new-node-parent-key="model.newNodeParentKey"')).toBe(1);
  });

  it(
    "the eight openers stay the CALLER'S (menu thunks, and the composer test reads them there) - none is handed " +
      'down to a renderer',
    () => {
      /* RE-POINTED by `P4.collapse-2h`, MEASURED (logs/measure_2h_needles.py) and RE-STATED rather than
       softened: the destructuring that makes each opener a binding moved from the view to the composition,
       where the menu thunks now live; the dialog half names each of its own seven TWICE because it destructures
       them from the four owners AND returns them - handing the openers back IS that half's design and `2h`'s point.
       The needle this test used before (`  handleNewNode,`, two spaces) answered 2 in the dialog half for one
       honest reason: it is a SUBSTRING of a four-space line (G54), so its 0 never measured what this test means.
       The indent is spelled, the counts are the measured ones, and the claim - NO OPENER REACHES A RENDERER - is
       pinned where it is made: the components' markup and the three model literals, for all eight openers.
       RE-POINTED 2026-10-30 (item 26, docs/P5-PLAN.md section 2): seven became EIGHT with `handleMoveFolder`, same
       rule as the other seven, counted 1 / 1 / 2 / 0 below. */
      for (const opener of [
        'handleNewNote',
        'handleRenameNote',
        'handleDeleteNote',
        'handleMoveNote',
        'handleNewNode',
        'handleRenameNode',
        'handleDeleteNode',
        'handleMoveFolder',
      ]) {
        expect(count(compositionSource, memberLine(opener)), opener).toBe(1); // its destructure of the dialog half
        expect(count(compositionSource, `() => ${opener}(),`), opener).toBe(1); // the P4.1 menu thunk that calls it
        expect(count(dialogViewsSource, memberLine(opener)), opener).toBe(2); // its destructure + its return bundle
        expect(count(browseSource, memberLine(opener)), opener).toBe(0); // the view names no opener at all
      }
      for (const opener of OPENERS) {
        // no opener of ANY group reaches a renderer: not this component's markup, not its file, not a view
        // handed to it (the three literals pinned below list state owners, never openers)
        expect(count(nodeTemplate, opener), `${opener} in the node markup`).toBe(0);
        expect(count(nodeDialogsSource, opener), opener).toBe(0);
        for (const view of ['noteDialogModel', 'nodeDialogModel', 'otherDialogModel']) {
          expect(reactiveBlock(dialogViewsSource, view), view).not.toContain(opener);
        }
      }
      expect(count(nodeTemplate, 'handle'), 'no opener in this markup').toBe(0);
    },
  );

  it('the component creates nothing, and the boundary lists exactly the 17 the view hands it', () => {
    for (const needle of ['= ref(', 'ref(', 'computed(', 'reactive(', 'watch(', 'setup(', 'useNodeDialogs(']) {
      expect(count(nodeDialogsSource, needle), needle).toBe(0);
    }
    for (const needle of [AXIOS_FROM, QUASAR_FROM, '/api/', 'api/client', 'Notify']) {
      expect(count(nodeDialogsSource, needle), needle).toBe(0);
    }
    // The fourth dialog is IMPORTED and rendered, never called or built here: no composable reached, no
    // state owned - what every needle above answers 0 for. RE-POINTED 2026-10-30: 11 -> 17 members.
    // RE-POINTED 2026-11-02 by D3: 17 -> 19, and the file is STILL under the 250 aim below - the markup
    // gained is the component's own tag lines, not a new owner.
    expect(nodeDialogsSource.split('\n').length).toBeLessThanOrEqual(250);
    const iface = interfaceMembers(modelsSource, 'BrowseNodeDialogModel');
    const literal = reactiveMembers(dialogViewsSource, 'nodeDialogModel');
    expect(iface).toHaveLength(19);
    expect(literal).toHaveLength(19);
    expect([...literal].sort()).toEqual([...iface].sort());
    expect(count(dialogViewsSource, 'const nodeDialogModel = reactive({')).toBe(1);
    expect(count(browseSource, 'const nodeDialogModel = reactive({')).toBe(0);
    expect(count(compositionSource, 'const nodeDialogModel = reactive({')).toBe(0);
    expect(reactiveBlock(dialogViewsSource, 'nodeDialogModel')).toContain('\n    newNodeDialogVisible,\n');
  });
});

// describe 3 - 2f, About / NetworkError / History / Attachments / Trash

describe('BrowseOtherDialogs.vue (2f) - seven dialogs (ask 27 added two, item 28 added one), 20 `model.` reads, SIX owners', () => {
  it('the view imports no dialog component and renders exactly one tag for this group', () => {
    for (const dialog of [
      'AboutDialog',
      'NetworkErrorDialog',
      'HistoryDialog',
      'AttachmentDialog',
      'TrashDialog',
      // ask 27 (2026-10-28): the refusal dialog is mounted by THIS group, never by the view.
      'RestoreRefusalDialog',
      // 2026-10-30, item 28: the same ruling for the same measured reason - one mount, not two.
      'PropertiesDialog',
    ]) {
      expect(count(browseSource, `import ${dialog} from`), dialog).toBe(0);
      expect(count(browseTemplate, `<${dialog}`), dialog).toBe(0);
    }
    expect(count(browseTemplate, '<BrowseOtherDialogs :model="otherDialogModel" />')).toBe(1);
  });

  it('the seven dialogs are imported once each, from the folders P4.5 / P4.7 and P5 gave them, and registered whole', () => {
    expect(count(otherDialogsSource, "import AboutDialog from './AboutDialog.vue'")).toBe(1);
    expect(count(otherDialogsSource, "import NetworkErrorDialog from './NetworkErrorDialog.vue'")).toBe(1);
    expect(count(otherDialogsSource, "import HistoryDialog from '../features/history/HistoryDialog.vue'")).toBe(1);
    expect(
      count(otherDialogsSource, "import AttachmentDialog from '../features/attachments/AttachmentDialog.vue'"),
    ).toBe(1);
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the fifth import and fifth registration pinned on
       2026-10-26 are pinned GONE, and the file holding the component is deleted -
       `src/features/trash/TrashDialog.vue` answers nothing to any `?raw` import in this suite. */
    expect(count(otherDialogsSource, "import TrashDialog from '../features/trash/TrashDialog.vue'")).toBe(0);
    /* ASK 27, 2026-10-28 (docs/P5-PLAN.md sec 0 item 27): the sixth import, in the folder the two message
       dialogs it copies the shape of live in. */
    expect(count(otherDialogsSource, "import RestoreRefusalDialog from './RestoreRefusalDialog.vue'")).toBe(1);
    /* 2026-10-30, docs/P5-PLAN.md section 2 item 28: the seventh import, in this file's own folder, because
       this file mounts it and nothing else does. */
    expect(count(otherDialogsSource, "import PropertiesDialog from './PropertiesDialog.vue'")).toBe(1);
    /* RE-POINTED 2026-10-30 by a measurement: pinned as ONE line because it WAS one line. Six names no longer
       fit prettier's 120 columns (the one-line spelling measures 123), so it wraps one name per line. Same
       claim: six components registered, seven tags mounted (the refusal dialog TWICE, one per store name - pinned
       below), no seventh component - `TrashDialog` still pinned absent. */
    expect(componentsLine(otherDialogsSource)).toContain('PropertiesDialog');
    expect(componentsNames(otherDialogsSource)).toEqual([
      'AboutDialog',
      'NetworkErrorDialog',
      'HistoryDialog',
      'AttachmentDialog',
      'RestoreRefusalDialog',
      'PropertiesDialog',
    ]);
  });

  it('ask 27: the refusal sentence is mounted TWICE here, once per name, read out of the store', () => {
    /* The two tags mounting one refusal each - `:detail` fed by one of the two names
       `src/stores/trashStore.ts` owns. No `model.` read and no `v-model` in either: nothing here opens
       anything; the dialog opens on the ARRIVAL of a sentence the restore attempt wrote. Which name feeds which tag
       is pinned by the binding, not the tag order. */
    expect(count(otherTemplate, '<RestoreRefusalDialog :detail="noteRestoreRefusal" />')).toBe(1);
    expect(count(otherTemplate, '<RestoreRefusalDialog :detail="folderRestoreRefusal" />')).toBe(1);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, docs/P8-PLAN.md section 63): 2 -> 3. The third tag is
       `<RestoreRefusalDialog :detail="tagRestoreRefusal" />` - a refused restore is a DIALOG, not a caption
       line: ask 27's ruling applied to the third table that now has a Restore button. It mounts HERE, not in
       `TagManageDialog.vue`, for the reason above (both layout halves are in the DOM and a Quasar dialog is
       teleported beside `body`). The name comes from `src/stores/tagsStore.ts`, is written by
       `src/features/tags/useTagPanel.ts` alone and read by this tag alone. */
    expect(count(otherTemplate, '<RestoreRefusalDialog')).toBe(3);
    expect(count(otherTemplate, '<RestoreRefusalDialog :detail="tagRestoreRefusal" />')).toBe(1);
    /* THE THIRD NAME, counted at BOTH readings because one of them is prose (G50): FIVE in the whole file -
       the header paragraph, the template comment naming the store behind the tag, the tag, the destructure
       and the return - and TWO inside the template block. The two trash names still answer FOUR and ONE. */
    expect(count(otherDialogsSource, 'tagRestoreRefusal')).toBe(5);
    expect(count(otherTemplate, 'tagRestoreRefusal')).toBe(2);
    // Once per name, no third way in: each name appears FOUR times in this file and the four are named -
    // the header paragraph saying which tag is fed by which store name, the tag above, the destructure and
    // the return of the one setup body. Nothing else here says either name.
    expect(count(otherDialogsSource, 'noteRestoreRefusal')).toBe(4);
    expect(count(otherDialogsSource, 'folderRestoreRefusal')).toBe(4);
    expect(count(otherTemplate, 'noteRestoreRefusal')).toBe(1);
    expect(count(otherTemplate, 'folderRestoreRefusal')).toBe(1);
    // The two panels that used to print the sentence are pinned in `RestoreRefusalDialog.test.ts`; here
    // the claim is only that THIS is where a refusal is mounted.
    expect(count(otherDialogsSource, 'useTrashStore(')).toBe(1);
  });

  it('ONE prop typed to the 20-member surface, and the 20 binding sites in place (15th added 2026-10-25, 16th and 17th added 2026-10-26 and removed 2026-10-27, 18th to 20th added 2026-10-29 by P5.10, 19th and 20th added 2026-10-30 by P5.11)', () => {
    const props = propsBlock(otherDialogsSource);
    expect(props).toContain('model: {');
    expect(props).toContain('PropType<ReactiveBrowseOtherDialogModel>');
    expect(count(props, 'type: Object as PropType<')).toBe(1);
    // RE-POINTED 2026-10-30 (P5.11): 18 -> 20, the two bindings the attachment scope switch is drawn from.
    expect(OTHER_BINDINGS).toHaveLength(20);
    for (const [oldSpelling, newSpelling] of OTHER_BINDINGS) {
      expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      expect(count(otherTemplate, newSpelling), newSpelling).toBe(1);
    }
    for (const [oldSpelling, newSpelling] of TRASH_BINDINGS_GONE) {
      expect(count(browseTemplate, oldSpelling), `never in the view: ${oldSpelling}`).toBe(0);
      expect(count(otherTemplate, newSpelling), `gone from the renderer: ${newSpelling}`).toBe(0);
    }
    /* RE-POINTED four times, nothing softened. 14 reads became 15 on 2026-10-25 with `:historyTarget`
       (prettier then wrapped that tag one attribute per line at 120 columns, which is what this count reads), 15
       became 17 on 2026-10-26 with the trash's two bindings (one line: they fit inside 120 columns), and 17 became
       15 on 2026-10-27 when that tag went: this count is `model.` READS - attributes the markup reads off the one
       prop and nothing else - and the trash stopped being one, its tick and its refusal sentence read out of
       `src/stores/trashStore.ts` by whoever needs them. 18 -> 20 on 2026-10-30 (P5.11): one attribute for the scope
       the table is drawn from, one route for the switch - a read of the prop, while the switch showing only when a
       note is open is a `v-if` inside the tag. */
    expect(count(otherTemplate, 'model.')).toBe(20);
    expect(count(otherTemplate, '<HistoryDialog')).toBe(1);
    expect(count(otherTemplate, '<TrashDialog')).toBe(0);
  });

  it('item 28 (2026-10-30): the `Properties` dialog is mounted ONCE here, and it takes no prop, no v-model and no store read', () => {
    /* ONE tag, for the measured reason the refusal tags above have: both layout halves are in the DOM and a
       Quasar dialog is teleported beside `body`, so a dialog written inside a panel answers one menu click
       with two dialogs. This component renders exactly once - the `<BrowseOtherDialogs
       :model="otherDialogModel" />` count in this describe's first row is that proof - which is what makes one tag
       one dialog. Unlike the refusal pair this tag carries NOTHING: no `v-model`, no prop, no `model.` read. The
       two `Properties` menu thunks in `src/features/browse/useBrowseComposition.ts` write the subject into
       `src/stores/propertiesStore.ts` and `PropertiesDialog.vue` reads it there, so the 20 `model.` reads above are
       unchanged and `usePropertiesStore(` stays 0 here. */
    expect(count(otherTemplate, '<PropertiesDialog')).toBe(1);
    expect(count(otherTemplate, '<PropertiesDialog />')).toBe(1);
    expect(count(otherTemplate, 'model.')).toBe(20);
    expect(count(otherDialogsSource, 'usePropertiesStore(')).toBe(0);
    // Still the ONE setup body ask 27 asked for - the seventh tag did not add a second read.
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 1 -> 2, and "ONE setup body" still holds - what moved is the
       number of `storeToRefs` CALLS. The second call reads `src/stores/tagsStore.ts` for the third refusal
       name and creates nothing: no ref, no computed, no reactive wrapper, no watcher, no opener (every needle of
       the row below is still 0), and the 20 `model.` reads are unchanged - a refusal sentence is read out of the
       store that owns it, as ask 27 ruled for the trash names. */
    expect(count(otherDialogsSource, 'storeToRefs(')).toBe(2);
  });

  it("the openers stay the VIEW'S: nothing in this renderer can open a dialog or write the error pair", () => {
    for (const opener of ['show', 'handle', 'const networkError']) {
      expect(count(otherTemplate, opener), opener).toBe(0);
    }
    // both layouts still bind their own @history (the pin useHistory.test.ts owns, re-pointed nowhere)
    expect(count(browseTemplate, '@history="handleHistory"')).toBe(2);
  });

  it('the component creates nothing but the one read ask 27 gave it, and six owners are named by it', () => {
    /* RE-POINTED 2026-10-30 (item 28): SIX owners, not five - the seventh dialog belongs to a sixth owner,
       and this file still reaches only ONE store. `PropertiesDialog` is the one of the seven this file
       neither opens nor feeds, so its own reads stay the two refusal names of ask 27. */
    /* ASK 27, 2026-10-28 - the one needle that left this zero-list. `setup(` answered 0 through the whole P4
       collapse because the moved markup needed no body: every name it rendered arrived through the one
       `model` prop. Ask 27 added two dialogs fed by two names the boundary was DELIBERATELY not grown for (`model`
       was 15 members then and the markup read 15), so this file has ONE setup body whose whole content is a
       `storeToRefs` on `src/stores/trashStore.ts`, the reach `NotesPanel.vue` and `TreePanel.vue` already use. It
       creates nothing: every needle below stays 0, and the two names of the new body are pinned to 1 each.
       `useTrash(` and `useTrashPanel(` stay 0: a store read, not a second opening half - the one writer of both
       sentences is still `src/features/trash/useTrashPanel.ts`. */
    for (const needle of [
      '= ref(',
      'ref(',
      'computed(',
      'reactive(',
      'watch(',
      'useHistory(',
      'useAttachments(',
      // 2026-10-26, unchanged by 2026-10-27: the trash's owners stay in the feature folder. This renderer
      // mounts no trash now - the dialog is deleted - and never called the opening half, the panel or the
      // columns file. `TrashDialog` is NOT one of these needles: the component's own header names it once,
      // in the sentence recording its removal, and a bare needle there would count prose (G50). The import
      // line, the registration line and the `<TrashDialog` tag are pinned above, in code shapes.
      'useTrash(',
      'useTrashPanel(',
    ]) {
      expect(count(otherDialogsSource, needle), needle).toBe(0);
    }
    expect(count(otherDialogsSource, 'setup('), 'the ONE setup body ask 27 asked for').toBe(1);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 1 -> 2 - ONE body, TWO `storeToRefs` calls, the second reading
       `src/stores/tagsStore.ts` for `tagRestoreRefusal`. Still no ref, no computed, no watcher, no request,
       no opener; `useTagsStore(` is 1 below and `usePropertiesStore(` still 0 here. */
    expect(count(otherDialogsSource, 'storeToRefs('), 'and all it does is read the stores that own those names').toBe(
      2,
    );
    expect(count(otherDialogsSource, 'useTagsStore('), 'the third refusal name has ONE store and ONE mount').toBe(1);

    for (const needle of [AXIOS_FROM, QUASAR_FROM, '/api/', 'api/client', 'Notify']) {
      expect(count(otherDialogsSource, needle), needle).toBe(0);
    }
    expect(otherDialogsSource.split('\n').length).toBeLessThanOrEqual(250);
    const iface = interfaceMembers(modelsSource, 'BrowseOtherDialogModel');
    const literal = reactiveMembers(dialogViewsSource, 'otherDialogModel');
    /* RE-POINTED four times: 14 -> 15 (`historyTarget`, `src/features/history/useHistory.ts`'s ref,
       2026-10-25), 15 -> 17 (`trashDialogVisible`, `trashTarget`, `src/features/trash/useTrash.ts`'s refs,
       2026-10-26), 17 -> 15 (2026-10-27, the component reading them deleted), 18 (P5.10, 2026-10-29:
       `attachmentsTotal`, `attachmentsPagination`, `onAttachmentPagination`), 20 (P5.11, 2026-10-30:
       `attachmentsScope`, `onAttachmentScopeToggle`) - the last five owned by
       `src/features/attachments/useAttachments.ts`. Interface members and `reactive` literal members are the same
       refs, counted equal exactly as every other member. */
    expect(iface).toHaveLength(20);
    expect(literal).toHaveLength(20);
    expect([...literal].sort()).toEqual([...iface].sort());
    for (const member of ['trashDialogVisible', 'trashTarget']) {
      expect(reactiveBlock(dialogViewsSource, 'otherDialogModel'), `gone from the literal: ${member}`).not.toContain(
        `\n    ${member},\n`,
      );
      expect(
        interfaceMembers(modelsSource, 'BrowseOtherDialogModel'),
        `gone from the interface: ${member}`,
      ).not.toContain(member);
    }
    expect(count(dialogViewsSource, 'const otherDialogModel = reactive({')).toBe(1);
    expect(count(browseSource, 'const otherDialogModel = reactive({')).toBe(0);
    expect(count(compositionSource, 'const otherDialogModel = reactive({')).toBe(0);
    expect(reactiveBlock(dialogViewsSource, 'otherDialogModel')).toContain('\n    historyDialogVisible,\n');
    expect(reactiveBlock(dialogViewsSource, 'otherDialogModel')).toContain('\n    historyTarget,\n');
  });
});

// describe 4 - the D-17 boundary, stated once for all three

describe('the D-17 boundary (ruled 2026-10-22): each prop is exactly as wide as the markup that reads it', () => {
  // TITLE RE-SPOKEN 2026-11-02 (`p6_r296` and `p6_r299` name the two earlier bites): no possessive
  // apostrophe in the title - a `'` inside a quoted title is an unterminated string, and oxc, vue-tsc
  // and prettier all refuse the whole FILE over it. No number moved.
  it('17 / 19 / 20 = the 56 sites measured on THIS tree (40 at the 2d+2e+2f batch, 41 after 2026-10-25, 43 after 2026-10-26, back to 41 after 2026-10-27, 44 after P5.10 on 2026-10-29, 46 after P5.11 on 2026-10-30, 52 after item 26 on 2026-10-30, 54 after the D3 note half on 2026-11-02, 56 after the D3 node half the same day), and 58 `model.` reads in the three templates', () => {
    /* RE-POINTED eight times, each number re-taken, none softened (the title spells the chain). Group / sum:
       14 / 40 at the 2d+2e+2f batch; 15 / 41 (`:historyTarget`, 2026-10-25); 17 / 43 (the trash's two bindings,
       2026-10-26); 15 / 41 after that dialog was deleted (2026-10-27, item 22); 18 / 44 (the pager's three names,
       2026-10-29, P5.10); 20 / 46 (the scope switch's two, 2026-10-30, P5.11). NOTE: 15 -> 17 with the two names
       D3's folder picker is drawn from (2026-11-02, docs/P5.1-PLAN.md section 29's queue), sum 52 -> 54. NODE
       twice: 11 -> 17 (2026-10-30, item 26 of docs/P5-PLAN.md section 2, sum 46 -> 52) and 17 -> 19 (D3,
       2026-11-02, sum 54 -> 56). READS AND SITES PART COMPANY at D3: 55 reads against 54 sites at the note half,
       58 against 56 here, because `model.treeData` is read FOUR times across the two dialog groups - four pickers
       rendering the ONE `treeStore.roots` array (D-1) - pinned as a number, not hidden by counting the member
       once. */
    expect([NOTE_BINDINGS.length, NODE_BINDINGS.length, OTHER_BINDINGS.length]).toEqual([17, 19, 20]);
    expect(NOTE_BINDINGS.length + NODE_BINDINGS.length + OTHER_BINDINGS.length).toBe(56);
    expect([count(noteTemplate, 'model.'), count(nodeTemplate, 'model.'), count(otherTemplate, 'model.')]).toEqual([
      18, 20, 20,
    ]);
    expect([
      interfaceMembers(modelsSource, 'BrowseNoteDialogModel').length,
      interfaceMembers(modelsSource, 'BrowseNodeDialogModel').length,
      interfaceMembers(modelsSource, 'BrowseOtherDialogModel').length,
    ]).toEqual([17, 19, 20]);
  });

  it('`BrowseModel` is NOT grown to carry the dialogs: it stays the chrome view, and no dialog file imports it', () => {
    expect(count(browseModelSource, 'export interface BrowseModel {')).toBe(1);
    /* `2h` built the chrome's `reactive` VIEW in the composition; 2026-10-26 moved it to
       `./useBrowseChromeWiring.ts`. One call, one view; the composition and the view file both answer 0.
       `BrowseModel` is still 17 members and still not a dialog carrier: the seam moved the call, it did not widen
       the facade. */
    expect(count(chromeWiringSource, 'const model = reactive(browseModel);')).toBe(1);
    expect(count(compositionSource, 'const model = reactive(browseModel);')).toBe(0);
    expect(count(browseSource, 'const model = reactive(browseModel);')).toBe(0);
    expect(count(browseTemplate, '<BrowseChrome :model="model" />')).toBe(1);
    for (const source of [noteDialogsSource, nodeDialogsSource, otherDialogsSource]) {
      expect(count(source, 'ReactiveBrowseModel'), 'the chrome type').toBe(0);
      expect(count(source, 'browseModel'), 'the chrome facade').toBe(0);
    }
    // the boundary file creates no state: 17 + 19 + 20 members, zero refs declared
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
      // 2026-10-30, item 26: the fourth node-group dialog joins the tags the view keeps NO markup of.
      '<MoveFolderDialog',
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
    // three reactive views built by the dialog half, and only three there / none left behind in the view
    expect(count(dialogViewsSource, '= reactive({')).toBe(3);
    expect(count(compositionSource, '= reactive({')).toBe(0);
    expect(count(browseSource, '= reactive({')).toBe(0);
    expect(count(browseSource, 'const model = reactive(browseModel);')).toBe(0);
  });
});

const MAX_LENGTH_ATTR = ['max', 'length', '="255"'].join('');

const newNoteTemplate = templateBlock(newNoteDialogSource);
const renameNoteTemplate = templateBlock(renameNoteDialogSource);
const newNodeTemplate = templateBlock(newNodeDialogSource);
const renameNodeTemplate = templateBlock(renameNodeDialogSource);

/* describe 5 - P5.8 rung 1 (docs/P5-PLAN.md sec C position 1): the four title / name inputs carry the
 * 255 the backend now refuses above. Nothing pinned these four inputs before this rung: on the
 * pre-rung tree `grep -rn maxlength frontend/notenode-app/src` answered ZERO
 * (logs/p5_f6_p58_facts.txt recorded 0 maxlength). The needle is built from pieces (G50 / G36): the four dialog
 * files explain the cap in comments that do NOT spell `maxlength="255"`, so a repo-wide grep finds the four
 * markup lines and this assertion's own pieces answer nothing.
 *
 * WHAT THIS CANNOT PROVE (G46): this is source-shape. Quasar's maxlength is a browser attribute - what it does
 * to a typed character and to a PASTED one is a browser fact only the user answers
 * (logs/p5_f38_browser_ask_p58.txt items 3, 4 and 5c). What is proved: the attribute is on those four inputs
 * and on exactly those four. */

describe('the four note-title / node-name inputs carry the backend 255 (P5.8)', () => {
  it('one maxlength on each of the four dialog inputs, and none anywhere else in those four files', () => {
    for (const [name, wholeFile, template] of [
      ['NewNoteDialog', newNoteDialogSource, newNoteTemplate],
      ['RenameNoteDialog', renameNoteDialogSource, renameNoteTemplate],
      ['NewNodeDialog', newNodeDialogSource, newNodeTemplate],
      ['RenameNodeDialog', renameNodeDialogSource, renameNodeTemplate],
    ] as [string, string, string][]) {
      // the attribute once in the whole file (a comment spelling it would answer 2), and inside the markup too
      expect(count(wholeFile, MAX_LENGTH_ATTR), `${name} whole file`).toBe(1);
      expect(count(template, MAX_LENGTH_ATTR), `${name} template`).toBe(1);
      // and it is the dialog's ONE q-input that carries it - none of these dialogs renders a second input
      expect(count(template, '<q-input'), `${name} inputs`).toBe(1);
    }
  });
});
