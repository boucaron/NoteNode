import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import type { NoteNode } from '../../models/NoteNode';
import { folderRowIsDeleted } from '../trash/deletedSelection';
import { folderCreateBlocked } from '../tree/newRowRules';
import { useTreeStore } from '../../stores/treeStore';
import { msg } from '../../i18n/messages';

/**
 * The New node dialog and its three handlers, split out of `./useNodeDialogs.ts` by decision **D23**: that file
 * reached 262 lines, past the <= 250 budget for a non-test source file, and **D22** had answered SPLIT the same
 * way for `treeOps.ts`. The cut is the one this folder makes by itself: New node is the only node dialog that
 * BUILDS a `NoteNode`, so this half owns the model import and `./useNodeRenameAndDeleteDialogs.ts`, which acts on
 * rows the tree already has, imports none. `./useNodeDialogs.ts` is still the one entry point the view calls, and
 * the body here is `P4.5`'s, moved as it was.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving): an empty name alerts and returns BEFORE the
 * `try`/`finally` that closes the dialog, so it stays OPEN; a node created with nothing selected is a ROOT
 * (`parentId: null` is the shipped meaning of "no selection", and `treeOps.insertNodeIntoTree` puts a parentless
 * insert at the FRONT of the root list); an answer without an id inserts nothing and still closes the dialog.
 *
 * P5.1 row 5's frontend half, ONE refusal in ONE place: a folder THE DELETE MARKED is no longer a parent this
 * dialog files a new folder under. `confirmNewNode` refuses the pick before the request - alert the sentence,
 * close, insert nothing into the tree - and **D2** moves the same refusal up to the opener: the `Node` group's
 * `New` entry is dark over a marked folder and `handleNewNode` answers nothing over one, before the dialog
 * opens. Both ask the ONE account `../tree/newRowRules.ts`'s `folderCreateBlocked`; the sentence in
 * `confirmNewNode` stays as the backstop for the case a grey-out cannot see - a dialog already open on a folder
 * marked while it is open - and, since no keyboard route reaches this opener, the grey-out plus that guard is
 * the whole refusal above the confirm. The backend refuses the same pick with its own 409 sentence
 * (`NoteNodeService#requireUsableParentFolder`); this half refuses BEFORE it, the rule
 * `features/tree/rootRules.ts` already states for the protected root: never let a user walk into a 409 the app
 * offered them. Selecting such a folder is still ruled (selected but not restored) and the Tree Nodes tick still
 * draws it; what stops is the PARENT role it was being given.
 *
 * THE ROOT PATH STAYS OPEN, the other half of the same item: an account with an empty tree must still be able to
 * make a root, so NOTHING picked is NOT a refusal here - the body names no parent and the row that arrives is a
 * root. `New node` stays LIVE over an empty selection while its `Note` twin goes dark over the same selection:
 * the asymmetry IS the ruling, both halves of it live in `../tree/newRowRules.ts`, and the refusal above is never
 * widened into "every write names a folder" - this file's test pins the door on an EMPTY tree.
 *
 * A FOREIGN parent is not refused here or anywhere in this app: since row 5 commit 9 both folder reads carry the
 * caller, no other account's folder is ever in the tree a pick could select, so a second guard here can never fire.
 *
 * **D3**: the dialog picks its OWN folder. The one thing here that is NOT a copy of the note twin - on the note
 * dialog nothing picked is a refusal, on this one nothing picked is a ROOT, a ruling and not a default - is why
 * `newNodeParentKey` may be empty, why the opener pre-fills it from the sidebar (and with NOTHING when the
 * sidebar holds nothing), and why the picker inside `NewNodeDialog.vue` LABELS what it offers - the marked folder
 * struck through with its `Deleted` badge - instead of refusing a pick: refusing there would fall back to `null`
 * and quietly turn a click on a deleted folder into a new ROOT, a different row than the one asked for. One
 * refusal, one place, one account: `confirmNewNode`, asking `folderRowIsDeleted` of the folder THIS dialog
 * picked, looked up in the ONE model (what closed **D-1**).
 *
 * `newNodeInput` is declared and returned as `P4.5` returned it: the view binds it as the dialog's `:title`, and
 * `confirmNewNode` takes its name from its argument. Needles and this file's count: the census `test/census.ts`.
 */

export interface NewNodeDialogDeps {
  /** The one tree (`P4.4`): its selection is what the OPENER is judged on (**D2**) and what the picker's own key
   *  is pre-filled from (**D3**), `insertNode` is the write, and the picked parent is looked up in its `index`
   *  (**D-1**). The Move-note dialog reads the same array. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by the view: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, handed down via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNewNodeDialog(deps: NewNodeDialogDeps) {
  const { treeStore, showNetworkError } = deps;

  const newNodeDialogVisible = ref(false);
  const newNodeInput = ref('');

  /* **D3**: THE NEW-NODE DIALOG PICKS ITS OWN PARENT - the twin of the note half's `newNoteParentKey`, with one
     difference that is a ruling and not a detail: on THIS dialog `null` is not "no parent picked", it is a ROOT.
     Hence the picker labels rather than refuses, the refusal sits in `confirmNewNode` with its own ruled
     sentence, and the pre-fill may be empty. This ref is the dialog's own, not the store's selected key. */
  const newNodeParentKey = ref<string | null>(null);

  /* ------------------------------------------------------------------ *
   * New node
   * ------------------------------------------------------------------ */

  const handleNewNode = () => {
    // REMAINS row 3 item 3: 2 debug console.log lines removed here; 0 behavior moved beyond the printing.

    /* **D2**: refused BEFORE the dialog, on ONE state only - the MARKED PARENT. Nothing picked is NOT a refusal:
       nothing picked IS a root, the ruling above. A silent return: no dialog, no alert, no request. The
       marked-parent sentence in `confirmNewNode` below stays as the backstop a grey-out cannot reach. */
    if (folderCreateBlocked(treeStore.selectedNode)) {
      return;
    }

    // **D3**: the dialog opens ON the folder the tree is standing on, and on NOTHING when it stands on nothing -
    // which this dialog reads as a root. The only crossing from the sidebar into this dialog's own ref.
    newNodeParentKey.value = treeStore.selectedKey;

    newNodeDialogVisible.value = true;
  };

  /** **D3**: the picker's route, deliberately NOTHING MORE than writing the pick; `confirmNewNode` is the refusal. */
  const onNewNodeParentSelect = (key: string | null) => {
    newNodeParentKey.value = key ?? null;
  };

  const cancelNewNode = () => {
    newNodeDialogVisible.value = false;
    // **D3**: a pick thrown away with the dialog is not a pick. `handleNewNode` re-fills on EVERY open, so this is
    // hygiene - the twin of `cancelMoveFolder` clearing the folder move's target.
    newNodeParentKey.value = null;
  };

  /**
   * `updateNewNodeAppendChild` moved to `treeOps.insertNodeIntoTree` (via `treeStore.insertNode`) in `P4.4`: the
   * index write, the "Tree corruption: parent not found" guard and the **unshift** are one atomic operation.
   */
  const confirmNewNode = async (title: string) => {
    const name = title?.trim();

    if (!name) {
      alert(msg('alert.nameEmpty.copy'));
      return;
    }

    /* **D3**: the parent is the folder THIS DIALOG PICKED, looked up in the model's `index` (**D-1** - the picker
       renders that same model, so a key the tree emitted is a key the index holds), and the opener's pre-fill
       keeps every dialog opened the way it always was filing where it always filed. THE REFUSAL BELOW ASKS THAT
       PICK, not the sidebar, and its sentence is unchanged. */
    const pickedKey = newNodeParentKey.value;
    const picked = pickedKey === null ? null : (treeStore.index[pickedKey] ?? null);

    /* THE PARENT, judged before anything is posted, through the ONE account this application has of a marked
       folder (`../trash/deletedSelection.ts`, **D26** rule 2: one account of a rule, never a second copy).
       `null` / `undefined` is NOT refused - a root is what "nothing picked" means here - only a marked folder. */
    if (folderRowIsDeleted(picked)) {
      alert(msg('alert.folderParentDeleted.copy'));
      newNodeDialogVisible.value = false;
      return;
    }

    const parent = picked ? picked.key : null;

    const node: NoteNode = {
      id: null,
      name,
      parentId: parent,
      // Ask 3 answered `b`, the folder twin of the note create's same line: the browser's clock left this body too.
      // `backend/.../model/NoteNode.java` maps `create_date` `insertable = false` with `@Generated(event = INSERT)`,
      // so the column's own `DEFAULT CURRENT_TIMESTAMP` answers it and a date named here could only be ignored. The
      // key stays (`models/NoteNode.ts` declares `createDate: string | null`), `null` says "this request names no
      // date", and the stamp the row ends up with is read off the ANSWER below (`adoptStamp`).
      createDate: null,
      active: true,
      // **P5.7**: a create names no counter the backend has to judge - a folder row has no earlier state to be out
      // of date against - and `NoteNodeService.insertNoteNode` writes 0 whatever the body names. The key is here
      // because `NoteNode` requires it; the folder this dialog inserts takes the answer's 0.
      revision: 0,
    };

    try {
      const created = await NodeService.createNode(node);

      if (!created?.id) return;

      node.id = created.id;
      // **P5.7**: the counter is adopted from the ANSWER, the folder twin of the note create's rule - the row the
      // tree now holds is the row the next rename, delete or restore has to name.
      node.revision = carriedRevision(created, node.revision);
      // Item 28 answered 3 (a): and the same answer's WHO and WHEN. The folder table carries the two columns since
      // `setup/sql/p5_20_everyWriteNamesItsCaller.SQL`, this answer names them, and the tree row is what the hover
      // text and the `Properties` dialog read - so a new folder arrives carrying the server's stamp.
      adoptStamp(node, created);

      treeStore.insertNode(node, parent);
    } catch (error) {
      console.error('Error creating node:', error);

      // **P5.7**: a refusal the server WROTE is not a network failure - read `detail` first, keep the shipped copy
      // for the case where there is no sentence to read. **R8.3** census #4 group G: that copy is the row
      // `dialog.networkError.createNodeFailed.copy` - one sentence, no interpolation, English words unchanged.
      showNetworkError(refusalSentence(error) || msg('dialog.networkError.createNodeFailed.copy'));
    } finally {
      newNodeDialogVisible.value = false;
    }
  };

  return {
    newNodeDialogVisible,
    newNodeInput,
    newNodeParentKey,
    onNewNodeParentSelect,
    handleNewNode,
    confirmNewNode,
    cancelNewNode,
  };
}
