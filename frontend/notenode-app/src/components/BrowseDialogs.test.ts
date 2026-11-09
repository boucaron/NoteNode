import { describe, expect, it } from 'vitest';

/*
 * P4.collapse-2d + 2e + 2f (docs/P4-PLAN.md sec E.1 "final, parts 2b+", the `2d`+`2e`+`2f` batch, decision D-17) -
 * the three dialog components, driven. ONE file, THREE describes: one per component, because the ruling this batch
 * exists to record is a claim about each component's OWN surface (15 / 11 / 17 as of 2026-10-26 - the third number was
 * 14 until the folder-history piece added `:historyTarget` and 15 until the trash added its two bindings), not about
 * "the dialogs" in general.
 * A fourth describe states the D-17 boundary once for all three. A FIFTH was added at rung `P5.8` (docs/P5-PLAN.md
 * sec C position 1) and pins the four LEAF dialogs' own markup - the 255 cap - which nothing in this project pinned
 * before that rung.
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

/** A `props: { ... }` block read whole - one prop or many, the block answers, not a wish.
 *  RE-POINTED 2026-10-30: the end needle used to be the FIRST `\n  },` in the file, which happened to be the end of the
 *  `props` block only while the `components:` registration above it fitted on ONE line. Six registered names no longer
 *  fit prettier's 120 columns (the one-line spelling measures 123), so prettier wraps that block - and its closing
 *  `\n  },` now comes BEFORE `props: {`, which made the slice empty. The claim is unchanged; the needle is anchored to
 *  start after the block it is meant to read. */
const propsBlock = (source: string) => {
  const start = source.indexOf('props: {');

  return source.slice(start, source.indexOf('\n  },', start));
};

/** A `components: { ... }` registration read whole: nothing registered extra, nothing dropped. */
const componentsLine = (source: string) => source.slice(source.indexOf('components: {'), source.indexOf('},') + 2);

/** The names inside it, in the order the file writes them - the claim `componentsLine` was pinned for, spelled so it
 *  survives prettier wrapping one name per line (which is what it did on 2026-10-30, see `propsBlock` above). */
const componentsNames = (source: string) => [...componentsLine(source).matchAll(/(\w+),/g)].map((match) => match[1]!);

/** The names that OPEN something: the seven the caller destructures (four note, three node) plus the four the rest
 *  of the page opens with. They are wiring, not markup, and the rule this batch rules - inherited by `2h` - is that
 *  none of them reaches a RENDERER. Measured counts, spelled WITH their indent: the composition holds one
 *  destructure line per opener plus one menu thunk per opener, and the dialog half names its own seven TWICE - its
 *  destructure of the four owners plus the bundle it hands back - because handing them back IS the design its own
 *  header names, and `2h`'s whole point is that the CALLER keeps them (`useShortcuts.test.ts` now reads them there).
 *  Its own comments stay free of the needles the tests below count. */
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

/** A member line of a multi-line destructure or return bundle, spelled WITH its four-space indent and its newline
 *  anchor (G54, re-tripped by `2h`): the shorter two-space spelling is a SUBSTRING of the four-space line, so it
 *  answers 3 where the honest answer is 1 and it cannot tell a destructure from a literal. A needle that is a
 *  substring proves nothing, so the indent is named. */
const memberLine = (name: string) => `\n    ${name},`;

/** One `const NAME = ... ({ ... });` literal read as a SLICE. G52: BOTH anchors THROW - a `-1` that returned an
 *  empty slice would answer 0 for every length below and make a broken anchor look like a green run. The SLICE and
 *  not the whole file: a member name also appears in the destructure that feeds the literal, so a whole-file count
 *  of one member answers 4 (`renameNoteDialogVisible`) or 2 (`historyDialogVisible`) and proves nothing - measured,
 *  both spellings, in the git-ignored logs/measure_2h_needles.py. */
const reactiveBlock = (source: string, name: string) => {
  const start = source.indexOf(`const ${name} = reactive({`);
  if (start < 0) throw new Error(`no reactive literal for ${name}`);
  const end = source.indexOf('});', start);
  if (end < 0) throw new Error(`no closing brace for the reactive literal ${name}`);
  return source.slice(start, end);
};

/** The members of one such literal, in the order its owner lists them - a bare name and a comma, ANY indent.
 *  `P4.collapse-2h` moved these three literals inside a function body, and prettier indents a member with FOUR
 *  spaces there, so the two-space member regex this file used to carry now answers 0 for all three (measured) -
 *  that is three of its four failures. The claim this file makes is the MEMBER SET and its count, which is
 *  indentation-independent; the four-space spelling itself is pinned once per group, from the slice, with the
 *  newlines anchored (G54). A member line is still a bare name and a comma - the proof its owner re-declares
 *  nothing and hands on the owner's own state. */
const reactiveMembers = (source: string, name: string) =>
  [...reactiveBlock(source, name).matchAll(/^ +(\w+),$/gm)].map((match) => match[1]!);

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
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the three `reactive` VIEWS this file pins were built at the foot of the
   view's setup; `2h` moved that setup into src/features/browse/useBrowseComposition.ts (which owns the chrome's
   model view) and src/features/browse/useBrowseDialogViews.ts (which owns these three, together with the four state
   owners they are read through). Every literal / count / opener pin below follows them - RE-POINTED, never dropped
   and never softened, and the view-side pins stay as extra evidence that the move left nothing behind. */
import compositionSource from '../features/browse/useBrowseComposition?raw';
// 2026-10-26 (the chrome seam): the `reactive` VIEW of the facade is built in this file now - the same claim,
// followed one file further, exactly as `2h` followed it out of the view.
import chromeWiringSource from '../features/browse/useBrowseChromeWiring?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';
import modelsSource from '../features/browse/browseDialogModels?raw';
import browseModelSource from '../features/browse/useBrowseModel?raw';
import noteDialogsSource from './BrowseNoteDialogs.vue?raw';
import nodeDialogsSource from './BrowseNodeDialogs.vue?raw';
import otherDialogsSource from './BrowseOtherDialogs.vue?raw';
/* P5.8 rung 1 (this file's describe 5): the four LEAF dialogs whose one q-input each now carries the 255 cap. No
   test pinned these four files' markup before this rung - `grep -rn maxlength frontend/notenode-app/src` on the
   pre-rung tree answers ZERO (logs/p5_f6_p58_facts.txt recorded the same). */
import newNoteDialogSource from '../features/note/NewNoteDialog.vue?raw';
import renameNoteDialogSource from '../features/note/RenameNoteDialog.vue?raw';
import newNodeDialogSource from '../features/node/NewNodeDialog.vue?raw';
import renameNodeDialogSource from '../features/node/RenameNodeDialog.vue?raw';

const browseTemplate = templateBlock(browseSource);
const noteTemplate = templateBlock(noteDialogsSource);
const nodeTemplate = templateBlock(nodeDialogsSource);
const otherTemplate = templateBlock(otherDialogsSource);

/* The 40 binding sites measured on the committed 731-line tree (docs/P4-LOG.md sec 1's `2d`+`2e`+`2f` row names the
   ranges they came from): 15 in the four note dialogs (63-85), 11 in the three node dialogs (88-104), 14 in About /
   NetworkError / History / Attachments (58, 60, 107, 110-118). RE-POINTED 2026-10-25 by Piece B (the folder-history
   read side): the History dialog's tag gained ONE attribute - `:historyTarget="model.historyTarget"`, the name that
   says whether this opening was for a note row or for a folder - so the third group is 15 and the total is 41. It was
   re-pointed a second time on 2026-10-26 by the trash (docs/P5-PLAN.md item 21): the same tag pattern again, TWO more
   attributes on one new tag, so the third group is 17 and the total is 43. The
   40 measured on the committed tree stands as what it measured; the pairs below are re-taken against THIS tree.
   Every pair below is (the spelling the view used to carry, the spelling the component carries now): the left side is
   asserted GONE from the view's markup and the right side PRESENT in the component's, which is the only way a MOVE is
   told apart from a rewrite. */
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
  /* NOT moved bindings - the TWO that D3 added on 2026-11-02 (docs/P5.1-PLAN.md section 29's queue, your word "YES" to a
     folder picker inside the New note dialog), kept in the same list for the same reason item 26's six are kept in the
     NODE group's list below: the view never carried either name, because no picker inside the New note dialog existed to
     ask for one. Their left halves are the spellings a moved binding would have had and never had. The picker's THIRD
     binding is NOT in this list and is not a new member either: `:tree-data="model.treeData"` is read a SECOND time by
     this group - the New note dialog's picker and the note move's picker render the ONE array the two layouts render, which
     is D-1 holding rather than a second tree being built - and the loop below pins that one spelling at 2 for that reason.
     15 became 17 sites, and the `model.` reads became 18: the first stop where the two numbers are not equal, named rather
     than smoothed. */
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
  /* NOT moved bindings - the SIX that item 26 of docs/P5-PLAN.md section 2 added on 2026-10-30 (the folder move, opened
     on your word "Start the folder move"), kept in the same list for the same reason `historyTarget` is kept apart in the
     other group's list: the view never carried any of these names, because no folder move existed to ask for one. Their
     left halves are the spellings a moved binding would have had and never had. ONE of the six is the exception and it is
     pinned as a measurement rather than smoothed: `:tree-data="treeData"` is still bound TWICE in the view's markup - the
     two layouts - because the layouts render the tree itself, and this component reads the very same array as
     `model.treeData`. Three renderers now read that one array (both layouts' trees and both move dialogs), which is D-1
     holding rather than a second tree being built. */
  ['v-model="moveFolderDialogVisible"', 'v-model="model.moveFolderDialogVisible"'],
  [':tree-data="treeData"', ':tree-data="model.treeData"'],
  [':move-target-key="moveFolderTargetKey"', ':move-target-key="model.moveFolderTargetKey"'],
  ['@selected="onMoveFolderTargetSelect"', '@selected="model.onMoveFolderTargetSelect"'],
  ['@confirm="confirmMoveFolder"', '@confirm="model.confirmMoveFolder"'],
  ['@cancel="cancelMoveFolder"', '@cancel="model.cancelMoveFolder"'],
  /* NOT moved bindings - the TWO that D3 added on 2026-11-02 (docs/P5.1-PLAN.md section 29's queue, your word "YES"), the
     New NODE dialog's folder picker, the twin of the two the same ruling gave the New note dialog above. Kept in the same
     list for the same reason: the view never carried either name, because no picker inside the New node dialog existed to ask
     for one, so their left halves are the spellings a moved binding would have had and never had. The picker's THIRD binding
     is NOT a new member and is not in this list either: `:tree-data="model.treeData"` is read a SECOND time by this group —
     the New node dialog's picker and the folder move's picker render the ONE array the two layouts render (D-1) — and the loop
     below pins that one spelling at 2 here for that reason. 17 became 19 sites and 17 became 20 reads: the second picker of
     the two this file now has to name. */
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
  /* NOT a moved binding - a NEW one, added 2026-10-25 by Piece B, and its left side is the spelling a moved binding
     would have had and never had here: the view never carried `historyTarget`, because no folder history existed to
     ask for it. The left half is still asserted 0 in the view's markup, which is what says the new name reached the
     RENDERER and not the view. */
  [':historyTarget="historyTarget"', ':historyTarget="model.historyTarget"'],
  ['v-model="attachmentDialogVisible"', 'v-model="model.attachmentDialogVisible"'],
  [':attachments="attachments"', ':attachments="model.attachments"'],
  [':attachments-columns="attachmentsColumns"', ':attachments-columns="model.attachmentsColumns"'],
  ['v-model:selectedAttachment="selectedAttachment"', 'v-model:selectedAttachment="model.selectedAttachment"'],
  ['@row-click="onRowAttachmentClick"', '@row-click="model.onRowAttachmentClick"'],
  ['@insert="insertDialogAttachment"', '@insert="model.insertDialogAttachment"'],
  ['@close="closeDialogAttachment"', '@close="model.closeDialogAttachment"'],
  /* NOT moved bindings - the three P5.10 (2026-10-29) added, kept separately for the same reason `historyTarget` is:
     the view never carried these names because no pager existed to ask for them. The attachment table is paginated by
     the server now, so its renderer is fed the count of the whole list, the page Quasar is shown and one route for a
     page change - and all three cross the D-17 boundary here, which is what took this boundary from 15 to 18. */
  [':attachments-total="attachmentsTotal"', ':attachments-total="model.attachmentsTotal"'],
  [':attachments-pagination="attachmentsPagination"', ':attachments-pagination="model.attachmentsPagination"'],
  ['@pagination="onAttachmentPagination"', '@pagination="model.onAttachmentPagination"'],
  /* NOT moved bindings - the two P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7) added, kept separately for the same
     reason as the three above: the view never carried either name, because no note filter existed to ask for one. The
     Attachments dialog can now be switched between the note on screen's attachments and every attachment the application
     holds, so its renderer is fed WHICH list it is showing and is handed the one route that changes it - and this is
     what took the boundary from 18 to 20. */
  [':attachments-scope="attachmentsScope"', ':attachments-scope="model.attachmentsScope"'],
  ['@scope-toggle="onAttachmentScopeToggle"', '@scope-toggle="model.onAttachmentScopeToggle"'],
  /* NOT moved bindings - the two that ARRIVED on 2026-10-26 and LEFT on 2026-10-27. Their left halves are the
     spellings a moved binding would have had and never had, exactly as `historyTarget`'s left half above: the view
     never carried a trash name because no trash existed to ask for one. They are kept here as a separate list, pinned
     ABSENT on both sides, because the dialog they fed is deleted (docs/P5-PLAN.md item 22) and the two names they
     carried are read out of `src/stores/trashStore.ts` by the two panels instead. */
];

/** The two bindings the trash dialog needed and the panels that replaced it do not (G54: pinned on both sides, in the
 *  view's markup and in the renderer's, so "gone" means gone and not "un-counted"). */
const TRASH_BINDINGS_GONE: [string, string][] = [
  ['v-model="trashDialogVisible"', 'v-model="model.trashDialogVisible"'],
  [':trash-target="trashTarget"', ':trash-target="model.trashTarget"'],
];

/* ------------------------------------------------------------------ *
 * describe 1 - 2d, the four NOTE dialogs
 * ------------------------------------------------------------------ */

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
      // `:tree-data="treeData"` is the ONE pair that must survive on the view side: the two layouts still bind it,
      // and `stores/treeStore.test.ts` pins that its count dropped 3 -> 2 because the third view moved here.
      if (oldSpelling === ':tree-data="treeData"') {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(2);
      } else {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      }
      /* RE-POINTED 2026-11-02 by D3 (your word "YES"): ONE spelling of this group is read TWICE. `:tree-data` is bound by
         the note move's dialog AND by the new note's picker - the same `model.treeData`, the same `treeStore.roots` ref the
         two layouts render (D-1). Every other site of this group stays at 1, which is what says the exception is a shared
         member and not a second array entering the file. */
      expect(count(noteTemplate, newSpelling), newSpelling).toBe(newSpelling === ':tree-data="model.treeData"' ? 2 : 1);
    }
    expect(NOTE_BINDINGS).toHaveLength(17);
    // 18 reads of 17 members, every one of them off the one prop, and no bare name left in the moved markup. The extra read
    // is the shared `treeData` above; the boundary's member count and this read count are pinned as two numbers on purpose.
    expect(count(noteTemplate, 'model.')).toBe(18);
    // D3's picker markup is drawn: the tree tag this dialog now renders, once, and its picked key + select route bound.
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
    // RE-POINTED 2026-11-02 by D3: 15 -> 17 on both sides (`newNoteParentKey` and `onNewNoteParentSelect`, both owned by
    // `src/features/note/useNoteNewAndDeleteDialogs.ts`), and the READS at 18 for the reason the row above names.
    expect(iface).toHaveLength(17);
    expect(literal).toHaveLength(17);
    expect([...literal].sort()).toEqual([...iface].sort());
    // RE-POINTED by `2h` (the literal moved with the setup that built it); the view answers 0 for it because the
    // view hands on the finished view rather than building one.
    expect(count(dialogViewsSource, 'const noteDialogModel = reactive({')).toBe(1);
    expect(count(browseSource, 'const noteDialogModel = reactive({')).toBe(0);
    // and the composition owns this view neither: it builds the CHROME's view only
    expect(count(compositionSource, 'const noteDialogModel = reactive({')).toBe(0);
    // the indent `2h` moved the members to, pinned from the SLICE once per group (whole-file the same member name
    // also appears in the destructure above the literal: measured 4, which proves nothing)
    expect(reactiveBlock(dialogViewsSource, 'noteDialogModel')).toContain('\n    renameNoteDialogVisible,\n');
    // The boundary file declares no state at all: it lists owners, it does not become one.
    expect(count(modelsSource, '= ref('), 'the boundary owns no state').toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * describe 2 - 2e, the NODE dialogs (three since `2e`, four since item 26 of docs/P5-PLAN.md section 2)
 * ------------------------------------------------------------------ */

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
      // 2026-10-30, item 26 (your answer 4): the folder move's dialog lives in the folder its owner lives in.
      ['MoveFolderDialog', '../features/move/MoveFolderDialog.vue'],
    ] as [string, string][]) {
      expect(count(nodeDialogsSource, `import ${dialog} from '${path}'`), dialog).toBe(1);
    }
    /* The one-line spelling, pinned as the line it is. `componentsNames` (the matchAll reading this file uses for the
       SIX-name registration of `BrowseOtherDialogs.vue`, which prettier wraps one name per line because it measures 123
       columns) is NOT used here: four names fit this file's registration inside 120 columns, and a wrapped list is what
       `componentsNames` was written for. Measured: this line is 88 characters with its indent. */
    expect(componentsLine(nodeDialogsSource)).toBe(
      'components: { NewNodeDialog, DeleteNodeDialog, RenameNodeDialog, MoveFolderDialog },',
    );
  });

  it('ONE prop typed to this 19-member surface, and the 19 binding sites in place (11 moved by `2e`, 6 added by item 26, 2 added by D3)', () => {
    const props = propsBlock(nodeDialogsSource);
    expect(props).toContain('model: {');
    expect(props).toContain('PropType<ReactiveBrowseNodeDialogModel>');
    expect(count(props, 'type: Object as PropType<')).toBe(1);
    // RE-POINTED 2026-10-30 (item 26): 11 -> 17, the six the Move Folder dialog is drawn from. None of them is a
    // re-declaration: five belong to `src/features/move/useMoveFolderDialog.ts` and `treeData` belongs to
    // `src/stores/treeStore.ts`, the same ref the note group's move dialog already carries. RE-POINTED AGAIN 2026-11-02 by
    // D3 (your word "YES"): 17 -> 19, the two the New node dialog's own picker is drawn from — `newNodeParentKey` and
    // `onNewNodeParentSelect`, both owned by `src/features/node/useNewNodeDialog.ts` and handed up through
    // `src/features/node/useNodeDialogs.ts`. Also a re-declaration of nothing.
    expect(NODE_BINDINGS).toHaveLength(19);
    for (const [oldSpelling, newSpelling] of NODE_BINDINGS) {
      // The one left half the view STILL binds: both layouts bind the tree array itself.
      if (oldSpelling === ':tree-data="treeData"') {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(2);
      } else {
        expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      }
      /* RE-POINTED 2026-11-02 by D3, the same exception the note group carries: ONE spelling of this group is read TWICE.
         `:tree-data` is bound by the folder move's dialog AND by the new node's picker — the same `model.treeData`, the same
         `treeStore.roots` ref the two layouts render (D-1). Every other site of this group stays at 1, which is what says the
         exception is a shared member and not a second array entering the file. */
      expect(count(nodeTemplate, newSpelling), newSpelling).toBe(newSpelling === ':tree-data="model.treeData"' ? 2 : 1);
    }
    // RE-POINTED 2026-11-02 by D3: 19 reads of 19 members — 17 sites became 19, and the extra read is the shared `treeData`
    // the two pickers of this group render. Every one of them is off the one prop, and no bare name is left in this markup.
    expect(count(nodeTemplate, 'model.')).toBe(20);
    expect(count(nodeTemplate, '<MoveFolderDialog')).toBe(1);
    // D3's picker markup is drawn: the tree tag this dialog now renders, once, and its picked key + select route bound.
    expect(count(newNodeDialogSource, '<q-tree'), 'the New node dialog renders one tree').toBe(1);
    expect(count(nodeTemplate, ':new-node-parent-key="model.newNodeParentKey"')).toBe(1);
  });

  it(
    "the eight openers stay the CALLER'S (menu thunks, and the composer test reads them there) - none is handed " +
      'down to a renderer',
    () => {
      /* RE-POINTED by `P4.collapse-2h`, MEASURED (git-ignored logs/measure_2h_needles.py) and RE-STATED rather than
       softened: the destructuring that makes each opener a binding moved from the view to the composition, which is
       where the menu thunks that call them now live; the dialog half names each of its own seven TWICE because it
       destructures them from the four owners AND returns them - handing the openers back to the caller IS the design
       that half's own header names, and `2h`'s whole point is that the caller keeps them. What this test asserted
       before was written with a two-space needle (`  handleNewNode,`) that answers 2 in the dialog half for one
       honest reason: it is a SUBSTRING of a four-space line (G54). Its 0 never measured what this test means. So
       the indent is spelled, the counts are the measured ones, and the point - NO OPENER REACHES A RENDERER - is
       pinned where it is actually claimed: the four components' markup and the three model literals. All eight
       openers, not this group's three, because the claim is about the whole opener set. RE-POINTED 2026-10-30 (item 26,
       docs/P5-PLAN.md section 2): seven became EIGHT with `handleMoveFolder`, and it follows the rule the other seven
       follow rather than bringing a new shape - declared by its owner (`src/features/move/useMoveFolderDialog.ts`),
       handed UP through the dialog half, called from the caller's own menu thunk, and counted 1 / 1 / 2 / 0 exactly as
       every one of the others is counted below. */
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
        // no opener of ANY group reaches a renderer: not this component's markup, not its file, not a view handed to
        // it (the three literals this file pins below list state owners, never openers)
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
    // The fourth dialog is IMPORTED and rendered, never called or built here: this file reaches no composable and
    // owns no state, which is what every needle above answers 0 for. RE-POINTED 2026-10-30: 11 -> 17 members.
    // RE-POINTED 2026-11-02 by D3 (your word "YES"): 17 -> 19, and the file is STILL under the 250 aim at the length
    // below — the markup this group gained is the component's own tag lines, not a new owner.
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

/* ------------------------------------------------------------------ *
 * describe 3 - 2f, About / NetworkError / History / Attachments / Trash
 * ------------------------------------------------------------------ */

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
      // 2026-10-30, item 28 (your word "1 both"): the same ruling for the same measured reason - one mount, not two.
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
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22, your word "you remove me the dialog for the trash, I don't like
       that at all"): the fifth import and the fifth registration this test pinned on 2026-10-26 are pinned GONE, both
       the import line and the name inside the registration line, and the file that held the component is deleted -
       `src/features/trash/TrashDialog.vue` answers nothing to any `?raw` import in this suite any more. */
    expect(count(otherDialogsSource, "import TrashDialog from '../features/trash/TrashDialog.vue'")).toBe(0);
    /* ASK 27, 2026-10-28 (docs/P5-PLAN.md sec 0 item 27): the sixth import, in the same folder the two message dialogs
       it copies the shape of live in. */
    expect(count(otherDialogsSource, "import RestoreRefusalDialog from './RestoreRefusalDialog.vue'")).toBe(1);
    /* 2026-10-30, docs/P5-PLAN.md section 2 item 28 (your word "1 both"): the seventh import, in the same folder as the
       two message dialogs and this file, because it is mounted by this file and by nothing else. */
    expect(count(otherDialogsSource, "import PropertiesDialog from './PropertiesDialog.vue'")).toBe(1);
    /* RE-POINTED 2026-10-30, and the reason is a measurement: this registration was pinned as ONE line because it WAS
       one line. Six names do not fit prettier's 120 columns any more - the one-line spelling measures 123 characters -
       so prettier wraps it, one name per line. The claim is the same one this row has always made, read the way the
       file now spells it: six components registered, seven tags mounted (the refusal dialog is mounted TWICE, one per
       store name - pinned in its own row below) and no seventh component - `TrashDialog` is still pinned absent. */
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
    /* The two tags this file mounts for one refusal each - `:detail` fed by one of the two names
       `src/stores/trashStore.ts` owns. No `model.` read in either of them (the 15 reads below are unchanged), no
       `v-model` either: nothing in this file opens anything, and the dialog opens on the ARRIVAL of a sentence the
       restore attempt wrote. Which name is which is pinned by the binding, not by the tag order. */
    expect(count(otherTemplate, '<RestoreRefusalDialog :detail="noteRestoreRefusal" />')).toBe(1);
    expect(count(otherTemplate, '<RestoreRefusalDialog :detail="folderRestoreRefusal" />')).toBe(1);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63; the owner's word, verbatim:
       "Restore yes, using the revision scheme too, uniform technique"): 2 -> 3. The third tag is
       `<RestoreRefusalDialog :detail="tagRestoreRefusal" />`, the tag half of the same ruled shape - a refused restore is a
       DIALOG and not a caption line, which is ask 27's ruling applied to the third table that now has a Restore button. The
       reason for mounting it HERE and not in `TagManageDialog.vue` is the measured reason already written above and unchanged
       by this act: both layout halves are in the DOM and a Quasar dialog is teleported beside `body`. The refusal name comes
       from `src/stores/tagsStore.ts`, is written by `src/features/tags/useTagPanel.ts` alone and is read by this tag alone --
       pinned in the two rows below and in `../features/tags/useTagPanel.test.ts`. */
    expect(count(otherTemplate, '<RestoreRefusalDialog')).toBe(3);
    expect(count(otherTemplate, '<RestoreRefusalDialog :detail="tagRestoreRefusal" />')).toBe(1);
    /* THE THIRD NAME, counted at BOTH readings because both are measurements and one of them is prose (G50, the same split
       the two rows above give the other two names): FIVE in the whole file -- the header paragraph that records the act, the
       template comment that names which store feeds this tag, the tag itself, the destructure and the return of the one setup
       body -- and TWO inside the template block, which are the tag and that comment. The two trash names still answer FOUR
       and ONE: their account is unchanged by the arrival of the third. */
    expect(count(otherDialogsSource, 'tagRestoreRefusal')).toBe(5);
    expect(count(otherTemplate, 'tagRestoreRefusal')).toBe(2);
    // Once per name, and no third way in: each name appears FOUR times in this file and the four are named - the
    // header paragraph that says which tag is fed by which store name, the tag above, the destructure and the return
    // of the one setup body. Nothing else in this file says either name at all.
    expect(count(otherDialogsSource, 'noteRestoreRefusal')).toBe(4);
    expect(count(otherDialogsSource, 'folderRestoreRefusal')).toBe(4);
    expect(count(otherTemplate, 'noteRestoreRefusal')).toBe(1);
    expect(count(otherTemplate, 'folderRestoreRefusal')).toBe(1);
    // The two panels that used to print the sentence are pinned in `RestoreRefusalDialog.test.ts`; here the claim is
    // only that THIS is where a refusal is mounted, once.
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
    /* RE-POINTED THREE TIMES, nothing softened. 14 reads became 15 on 2026-10-25 with `:historyTarget`, and prettier
       re-wrapped that tag at its 120-column width - one attribute per line, which is what the count above reads. 15
       became 17 on 2026-10-26 with the trash's two bindings, and that tag stayed on one line because two attributes of
       those names fit inside 120 columns. 17 became 15 on 2026-10-27 when the tag they belonged to went: the count is
       `model.` reads, attributes the markup reads off the one prop and nothing else, and the trash stopped being one
       of them because a tick and a refusal sentence are read out of `src/stores/trashStore.ts` by whoever needs them -
       the two ticks by `src/components/TreePanel.vue` and `src/components/NotesPanel.vue` since 2026-10-27, and the two
       refusal sentences by `src/components/BrowseOtherDialogs.vue` itself since ask 27 (2026-10-28), the way
       `FolderHistoryPane.vue` already
       reads `src/stores/treeStore.ts`. RE-POINTED A FOURTH TIME 2026-10-30 (P5.11): 18 -> 20, one attribute for the
       scope the table is drawn from and one route for the user's switch. Same rule as every read counted here - an
       attribute the markup reads off the one prop and nothing else - and the switch is drawn only when a note is open,
       which is a `v-if` inside the tag and not a read of the prop. */
    expect(count(otherTemplate, 'model.')).toBe(20);
    expect(count(otherTemplate, '<HistoryDialog')).toBe(1);
    expect(count(otherTemplate, '<TrashDialog')).toBe(0);
  });

  it('item 28 (2026-10-30): the `Properties` dialog is mounted ONCE here, and it takes no prop, no v-model and no store read', () => {
    /* ONE tag, for the same measured reason the two refusal tags above have: both layout halves are in the DOM and a
       Quasar dialog is teleported out to a node beside `body`, so a dialog written inside a panel answers one menu click
       with two dialogs. This component is rendered exactly once - the `<BrowseOtherDialogs :model="otherDialogModel" />`
       count in the first row of this describe is that proof - which is what makes one tag one dialog.
       What differs from the refusal pair: this tag carries NOTHING. No `v-model`, no prop, no `model.` read. The two
       `Properties` menu thunks in `src/features/browse/useBrowseComposition.ts` write the subject into
       `src/stores/propertiesStore.ts` and `PropertiesDialog.vue` reads it there, so the 20 `model.` reads pinned above
       are unchanged by the seventh tag and this file gains no second store read - `usePropertiesStore(` is 0 here and 1
       in the dialog's own file, which is pinned in `src/components/PropertiesDialog.test.ts`. */
    expect(count(otherTemplate, '<PropertiesDialog')).toBe(1);
    expect(count(otherTemplate, '<PropertiesDialog />')).toBe(1);
    expect(count(otherTemplate, 'model.')).toBe(20);
    expect(count(otherDialogsSource, 'usePropertiesStore(')).toBe(0);
    // Still the ONE setup body ask 27 asked for - the seventh tag did not add a second read.
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 1 -> 2, and the claim "ONE setup body" still holds -- the count that moved is the
       CALL of `storeToRefs`, not the number of setup bodies. The second call reads `src/stores/tagsStore.ts` for the third
       refusal name of this shape, and it creates nothing, exactly as the first one creates nothing: this file still holds no
       ref, no computed, no reactive wrapper, no watcher and no opener (every needle of the row below is still 0), and the 20
       `model.` reads are unchanged by it because a refusal sentence is read out of the store that owns it -- the same answer
       ask 27 gave for the two trash names and the answer `PropertiesDialog` gave for its store on 2026-10-30. */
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
    /* RE-POINTED 2026-10-30 (item 28): SIX owners, not five - the seventh dialog belongs to a sixth owner, and this file
       still reaches only ONE store. `PropertiesDialog` is the one of the seven this file neither opens nor feeds: its
       subject is written by the two menu thunks and read inside the dialog, so this file's own reads are still the two
       refusal names of ask 27 and nothing else (the row above pins `usePropertiesStore(` at 0 here). */
    /* ASK 27, 2026-10-28 - the one needle that left this zero-list, and why it left. `setup(` answered 0 for the whole
       P4 collapse because the moved markup needed no body: every name it rendered arrived through the one `model`
       prop. Ask 27 added two dialogs fed by two names the boundary was DELIBERATELY not grown for - `model` is still
       15 members and the markup still reads 15 of them, pinned above and below - so this file now has ONE setup body,
       and its whole content is a `storeToRefs` on `src/stores/trashStore.ts`, the reach `NotesPanel.vue` and
       `TreePanel.vue` already use on that very store. What it creates is still nothing: every needle below stays 0,
       and the two names of the new body are pinned to 1 each rather than dropped from the list.
       `useTrash(` and `useTrashPanel(` stay 0 and stay meaningful: ask 27 added a store read, not a second opening
       half - the one writer of both sentences is still `src/features/trash/useTrashPanel.ts`. */
    for (const needle of [
      '= ref(',
      'ref(',
      'computed(',
      'reactive(',
      'watch(',
      'useHistory(',
      'useAttachments(',
      // 2026-10-26, unchanged by 2026-10-27: the trash's owners stay in the feature folder. This renderer mounts no
      // trash at all now - the dialog is deleted - and it never called the opening half, the panel or the columns file.
      // `TrashDialog` is NOT one of these needles: the component's own header names it once, in the sentence that
      // records its removal, and a bare needle there would be a count of prose (G50). The import line, the
      // registration line and the `<TrashDialog` tag are pinned above, in the three shapes code has to take.
      'useTrash(',
      'useTrashPanel(',
    ]) {
      expect(count(otherDialogsSource, needle), needle).toBe(0);
    }
    expect(count(otherDialogsSource, 'setup('), 'the ONE setup body ask 27 asked for').toBe(1);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 1 -> 2 for the reason the row above names -- ONE body, TWO `storeToRefs` calls in
       it, and the second one reads `src/stores/tagsStore.ts` for `tagRestoreRefusal`. "all it does is read that store" became
       "all it does is read two stores and render what they hold": no ref, no computed, no watcher, no request, no opener.
       `useTagsStore(` is pinned at 1 below and `usePropertiesStore(` still answers 0 here. */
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
    /* RE-POINTED FOUR TIMES, nothing softened. 14 became 15 on 2026-10-25 (`historyTarget`,
       `src/features/history/useHistory.ts`'s ref) and 15 became 17 on 2026-10-26 (`trashDialogVisible` and
       `trashTarget`, `src/features/trash/useTrash.ts`'s refs), and 17 became 15 on 2026-10-27 when the component that
       read them was deleted. P5.10 (2026-10-29) made it 18: the three names the attachment table's server-driven
       pager is fed (`attachmentsTotal`, `attachmentsPagination`, `onAttachmentPagination`), all three owned by
       `src/features/attachments/useAttachments.ts`. P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7) made it 20:
       `attachmentsScope` and `onAttachmentScopeToggle`, the two names the same owner declares for the switch between
       the note's attachments and all of them. The interface members and the `reactive` literal members are the
       same refs, counted as equal here exactly as every other member is, which is the claim this test has always
       carried. */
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

/* ------------------------------------------------------------------ *
 * describe 4 - the D-17 boundary, stated once for all three
 * ------------------------------------------------------------------ */

describe('the D-17 boundary (ruled 2026-10-22): each prop is exactly as wide as the markup that reads it', () => {
  // TITLE RE-SPOKEN 2026-11-02 (the third time this trap bites, `p6_r296` and `p6_r299` name the two earlier): the
  // possessive apostrophes are replaced by the demonstrative, because a `'` inside a `'…'` title is not an escape case,
  // it is an unterminated string — oxc, vue-tsc and prettier all refuse the whole FILE over it. No number moved.
  it('17 / 19 / 20 = the 56 sites measured on THIS tree (40 at the 2d+2e+2f batch, 41 after 2026-10-25, 43 after 2026-10-26, back to 41 after 2026-10-27, 44 after P5.10 on 2026-10-29, 46 after P5.11 on 2026-10-30, 52 after item 26 on 2026-10-30, 54 after the D3 note half on 2026-11-02, 56 after the D3 node half the same day), and 58 `model.` reads in the three templates', () => {
    /* RE-POINTED eight times, each number re-taken and none softened: the other-dialog view went 14 to 15 with
       `:historyTarget` and the sum 40 to 41 (2026-10-25), 15 to 17 with the trash's two bindings and the sum 41 to 43
       (2026-10-26), and back to 15 / 41 when the dialog those two bindings fed was deleted (2026-10-27, item 22), then
       to 18 / 44 with the three names the attachment table's server-driven pager is fed (2026-10-29, P5.10 -
       `attachmentsTotal`, `attachmentsPagination`, `onAttachmentPagination`, all three owned by
       `src/features/attachments/useAttachments.ts`), then to 20 / 46 with the two the same owner feeds the attachment
       scope switch (2026-10-30, P5.11 - `attachmentsScope`, `onAttachmentScopeToggle`). The NOTE view moved once, on
       2026-11-02: 15 -> 17 with the two names D3's folder picker is drawn from (docs/P5.1-PLAN.md section 29's queue, your
       word "YES"), and the sum 52 -> 54. The NODE view moved twice: 11 -> 17 with the six the folder move's dialog is drawn
       from (2026-10-30, item 26 of docs/P5-PLAN.md section 2, your answer 4, the sum 46 -> 52), and 17 -> 19 on 2026-11-02
       with the two the New NODE dialog's own picker is drawn from (D3 again, the half this ruling closed after its note
       half), the sum 54 -> 56. THE READ COUNT AND THE SITE COUNT PART COMPANY, and D3 is the stop that made them part: 55
       reads against 54 sites at the note half, 58 against 56 here, because `model.treeData` is now read FOUR times across
       the two dialog groups - the note move's picker, the new note's picker, the folder move's picker and the new node's
       picker, all rendering the ONE `treeStore.roots` array (D-1). That is pinned as a number rather than hidden by counting
       the member once. The check that nothing ELSE moved is the same arithmetic this file has always run. */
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
    /* 2h built the chrome's `reactive` VIEW in the composition; 2026-10-26 moved it to `./useBrowseChromeWiring.ts`.
       One call, one view, and both the composition and the view file answer 0 for it. `BrowseModel` is still 17
       members and still not a dialog carrier - the seam moved the call, it did not widen the facade. */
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
      // 2026-10-30, item 26: the fourth node-group dialog joins the list of tags the view keeps NO markup of.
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

/* ------------------------------------------------------------------ *
 * describe 5 - P5.8 rung 1 (docs/P5-PLAN.md sec C position 1): the four title / name inputs carry the 255 the
 * backend now refuses above. Nothing pinned these four inputs before this rung - measured on the pre-rung tree,
 * `grep -rn maxlength frontend/notenode-app/src` answered ZERO, and logs/p5_f6_p58_facts.txt recorded 0 maxlength.
 * The needle is built from pieces (G50 / G36): the four dialog files write their explanation in comments that do NOT
 * spell `maxlength="255"`, so a repo-wide grep for the attribute finds the four markup lines and this assertion's
 * own pieces answer nothing.
 *
 * WHAT THIS CANNOT PROVE, said rather than discovered later (G46): this is source-shape. Quasar's maxlength is a
 * browser `maxlength` attribute - what it does to a typed character and to a PASTED one is a browser fact, and only
 * the user answers it (logs/p5_f38_browser_ask_p58.txt items 3, 4 and 5c). This file proves the attribute is on the
 * four inputs and on exactly those four.
 * ------------------------------------------------------------------ */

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
