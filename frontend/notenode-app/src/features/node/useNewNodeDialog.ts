import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import type { NoteNode } from '../../models/NoteNode';
import { folderRowIsDeleted } from '../trash/deletedSelection';
import { folderCreateBlocked } from '../tree/newRowRules';
import { useTreeStore } from '../../stores/treeStore';
import { msg } from '../../i18n/messages';

/**
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — the New node dialog and its three handlers, split out of
 * `useNodeDialogs.ts` when that file reached 262 lines, past the <= 250 budget for a non-test source file. D23
 * answered SPLIT (the same answer **D22** gave for `treeOps.ts`, executed as `P4.4d`), and the cut is the one
 * this folder makes by itself: **New node is the only node dialog that builds a `NoteNode`**, so it is the only
 * half that imports the model, and the two that act on a node the tree already has (`handleRenameNode` and
 * `handleDeleteNode`, which address it by the handle it already carries — `data.id` for the rename, `key` for
 * the delete) live together in `./useNodeRenameAndDeleteDialogs.ts` and import no model at all.
 * `./useNodeDialogs.ts` stays the one entry point `Browse.vue` calls.
 *
 * The body is `P4.5`'s, moved as it was: same `alert()` copy, same `console` lines, same order of `treeStore`
 * calls, same `finally` that closes the dialog, same `node.id = created.id` mutation on the very record the
 * handler posted (pinned through `toRaw` in the test, because Pinia hands out the proxy of that same object).
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): an empty name alerts and
 * `return`s BEFORE the `try`/`finally` that closes it, so the dialog stays OPEN; a node created with nothing
 * selected is a ROOT (`parentId: null` is the shipped meaning of "no selection", and `treeOps.insertNodeIntoTree`
 * puts a parentless insert at the front of the root list); an answer without an id inserts nothing and still
 * closes the dialog.
 *
 * ONE ADDITION THIS STOP MAKES, on your word of 2026-11-02 (P5.1 row 5's frontend half, docs/P5.1-PLAN.md section 21 item
 * 2: "the folder pickers must stop offering a foreign or marked parent"). A FOLDER THE DELETE MARKED is no longer a parent
 * this dialog files a new folder under: the handler refuses it before the request, alerts the sentence, closes, and inserts
 * nothing into the tree. Selecting such a folder is still ruled - your word of 2026-10-27, "it is selected but not restored"
 * - and the Tree Nodes tick still draws it; what stops is the PARENT role it was being given. The backend has refused the
 * same pick since row 5 commit 12 (`NoteNodeService#requireUsableParentFolder`, 409 with its own sentence, measured live at
 * `C:/msys64/tmp/p6_r173_out.txt` probe P3); what this half adds is the refusal BEFORE it, the courtesy
 * `features/tree/rootRules.ts` already states for the protected root: never let a user walk into a 409 the app offered them.
 * THE SAME DAY, THE SAME REFUSAL MOVED UP TOO, on your word "Yes it makes sense" to D2 (docs/P5.1-PLAN.md section 29's
 * queue): the `Node` group's `New` entry is dark over a marked folder AND `handleNewNode` answers nothing over one, before
 * the dialog opens, so the opener and the confirm ask the ONE account `../tree/newRowRules.ts`'s `folderCreateBlocked` -
 * the sentence below stays as the backstop, for the case a grey-out cannot see (a dialog already open on a folder that is
 * marked while it is open).
 *
 * THE ROOT PATH STAYS OPEN, and that is part of the same item ("an account with an empty tree must still be able to make a
 * root"): NOTHING selected is still not a refusal here, the body still names no parent, and the row that arrives is a root.
 * A folder is the one thing an account with no folders can still make, and `notenodeallowed`'s own `yesy` is this exact path
 * (`C:/msys64/tmp/p6_r133_out.txt`, made in your tab at 00:41:34; 1 root of its 2-folder tree re-read at
 * `C:/msys64/tmp/p6_r171_out.txt`). Pinned on an EMPTY tree, on purpose, so the refusal above cannot be widened into "every
 * write names a folder" and strand an account that owns nothing.
 *
 * A FOREIGN parent is not refused here and is not refused anywhere in this app, because since row 5 commit 9 there is nothing
 * left to refuse: `GET /notenodes/active` and `GET /notenodes/inactive` both carry the caller, so no other account's folder is
 * ever in the tree a pick could select (`C:/msys64/tmp/p6_r170_out.txt`, `C:/msys64/tmp/p6_r171_out.txt`).
 *
 * **D3, THE SAME DAY, YOUR WORD "YES": THE NEW-NODE DIALOG NOW PICKS ITS OWN FOLDER TOO.** The note twin writes its own
 * half; what is written here is the one thing that is NOT a copy of it. On the note dialog a note with no folder is a
 * refusal; on THIS dialog no folder is a ROOT, and that is a ruling and not a default (section 21 item 2, "an account with
 * an empty tree must still be able to make a root", pinned on an empty tree below). So `newNodeParentKey` is allowed to be
 * empty, `handleNewNode` pre-fills it from the sidebar and pre-fills it with NOTHING when the sidebar holds nothing, and
 * the picker inside `NewNodeDialog.vue` LABELS what it offers - the marked folder struck through with its `Deleted` badge -
 * instead of refusing the pick: refusing it here would fall back to `null` and quietly turn a click on a deleted folder
 * into a new ROOT, which is a different row than the one the user asked for. One refusal, one place, one account:
 * `confirmNewNode` below, asking `folderRowIsDeleted` of the folder THIS dialog picked.
 *
 * `newNodeInput` is declared and returned exactly as `P4.5` returned it — `Browse.vue` still binds it as the
 * dialog's `:title`, and `confirmNewNode` takes its name from its argument, which is the shipped shape, not an
 * oversight of the move.
 */

export interface NewNodeDialogDeps {
  /** The one tree (`P4.4`): `selectedNode` is what the OPENER is judged on (D2) and where the picker's own key is
   *  pre-filled from (D3); the parent a new node is actually filed under is `newNodeParentKey`, read back out of the same
   *  model's `index` (D-1). `insertNode` / `renameNodeLabel` are the writes, and the Move-note dialog reads the same
   *  array — which is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNewNodeDialog(deps: NewNodeDialogDeps) {
  const { treeStore, showNetworkError } = deps;

  const newNodeDialogVisible = ref(false);
  const newNodeInput = ref('');

  /* D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"): THE NEW-NODE DIALOG PICKS ITS OWN PARENT - the
     twin of `../note/useNoteNewAndDeleteDialogs.ts`'s `newNoteParentKey`, and the twin for one reason that is not a
     detail: on THIS dialog `null` is not "no parent picked", it is a ROOT. That is why the picker labels rather than
     refuses (a refused pick here would fall back to `null` and quietly make a root out of a click on a deleted folder),
     why the refusal stays in `confirmNewNode` below with its own ruled sentence, and why the pre-fill is allowed to be
     empty: `New node` over an empty selection is LIVE on purpose (docs/P5.1-PLAN.md section 21 item 2 - an account with an
     empty tree must still be able to make a root - and the D2 asymmetry that keeps it that way). This ref is this dialog's
     own, not `treeStore.selectedKey` and not a shared one - the rule `../move/useMoveFolderDialog.ts:77` writes. */
  const newNodeParentKey = ref<string | null>(null);

  /* ------------------------------------------------------------------ *
   * New node
   * ------------------------------------------------------------------ */

  const handleNewNode = () => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.

    /* D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense"): refused BEFORE the dialog,
       the same ask-29 (29b A) shape `handleDeleteNote` keeps in `../note/useNoteNewAndDeleteDialogs.ts` - and refused on
       ONE state only: the MARKED PARENT. Nothing picked is NOT a refusal here. Nothing picked IS a root, and the standing
       ruling of docs/P5.1-PLAN.md section 21 item 2 - an account with an empty tree must still be able to make a root -
       is what keeps this entry LIVE over an empty selection while its `Note` twin goes dark over the same selection; the
       asymmetry is the ruling and `../tree/newRowRules.ts` carries both halves, and
       `src/features/node/useNewNodeDialog.test.ts` pins the empty tree. A silent return: no dialog, no alert, no request.
       `confirmNewNode`'s marked-parent sentence below stays exactly as it is, as the backstop, for the case a grey-out
       cannot see: a dialog opened over a live folder whose folder is marked while it is open. */
    if (folderCreateBlocked(treeStore.selectedNode)) {
      return;
    }

    // D3: the dialog opens ON the folder the tree is standing on - and, when the tree is standing on nothing, it opens on
    // NOTHING, which this dialog reads as a root. The only crossing from the sidebar's pick into this dialog; after it the
    // dialog answers to its own ref.
    newNodeParentKey.value = treeStore.selectedKey;

    newNodeDialogVisible.value = true;
  };

  /** D3: the picker's route, and deliberately NOTHING MORE than writing the pick - see the header above for why this one
   *  does not refuse what it is offered, and why `confirmNewNode` below is the single place that does. */
  const onNewNodeParentSelect = (key: string | null) => {
    newNodeParentKey.value = key ?? null;
  };

  const cancelNewNode = () => {
    newNodeDialogVisible.value = false;
    // D3 (2026-11-02): a pick thrown away with the dialog is not a pick. `handleNewNode` re-fills on EVERY open, so this is
    // hygiene - the twin of `cancelMoveFolder` clearing the folder move's target.
    newNodeParentKey.value = null;
  };

  /**
   * `updateNewNodeAppendChild` moved to `treeOps.insertNodeIntoTree` (via `treeStore.insertNode`) in `P4.4`:
   * the index write, the "Tree corruption: parent not found" guard and the **unshift** into the parent's
   * children (or the root list) are the same three steps, in the same order, in one atomic operation the
   * index and the tree can never drift apart from.
   */
  const confirmNewNode = async (title: string) => {
    const name = title?.trim();

    if (!name) {
      alert(msg('alert.nameEmpty.copy'));
      return;
    }

    /* D3 (2026-11-02, your word "YES"): the parent is the folder THIS DIALOG PICKED, looked up in `treeStore.index` (D-1 -
       the picker renders that same model, so the key the tree emitted is a key the index holds). `handleNewNode` pre-fills
       the pick from the sidebar's own selection, so every case that opened this dialog the way it has always been opened
       files in the same place it always filed in - and `null` is still what "nothing picked" means here, still a ROOT.
       THE MARKED-PARENT REFUSAL BELOW ASKS THAT PICK, not the sidebar, and its sentence is unchanged. */
    const pickedKey = newNodeParentKey.value;
    const picked = pickedKey === null ? null : (treeStore.index[pickedKey] ?? null);

    /* THE PARENT THIS FOLDER WOULD BE FILED UNDER, judged before anything is posted - and asked through the ONE account
       this application has of a marked folder (`../trash/deletedSelection.ts`, D26 rule 2: one account of a rule, never a
       second copy). `null` / `undefined` is NOT refused: a root is what "nothing picked" means on this dialog, and the
       ruling needs it. See the header. */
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
      // 2026-11-01 (docs/P5-ITEM26-STOP-20261101-1125.md WHAT REMAINS ask 3, your word `b`), the folder twin of the note
      // create's same line: the browser's clock left this body too. `backend/…/model/NoteNode.java` maps `create_date`
      // `insertable = false` with `@Generated(event = INSERT)`, so the column's own `DEFAULT CURRENT_TIMESTAMP` answers
      // the column and a date named here could only ever be ignored. The key stays because `models/NoteNode.ts:5`
      // declares `createDate: string | null`; `null` says "this request names no date". The stamp this row ends up with
      // is read off the ANSWER below (`adoptStamp(node, created)`), exactly as the note dialog reads its own. Pinned by
      // `useNewNodeDialog.test.ts`.
      createDate: null,
      active: true,
      // P5.7 (your answer "start at zero"): a create names no counter the backend has to judge - a folder row has no
      // earlier state to be out of date against - and `NoteNodeService.insertNoteNode` writes 0 whatever the body
      // names. The key is here because `NoteNode` requires it; the folder this dialog inserts takes the answer's 0.
      revision: 0,
    };

    try {
      const created = await NodeService.createNode(node);

      if (!created?.id) return;

      node.id = created.id;
      // P5.7: the counter is adopted from the ANSWER, the folder twin of the note create's rule - the row the tree now
      // holds is the row the next rename, delete or restore has to name.
      node.revision = carriedRevision(created, node.revision);
      // Item 28 (2026-10-30, your word "3 (a)"): and the same answer's WHO and WHEN. The folder table carries the two
      // columns since `setup/sql/p5_20_everyWriteNamesItsCaller.SQL`, this answer names them, and the tree row is the
      // object the hover text and the `Properties` dialog read - so a folder this dialog just created has to arrive
      // carrying the stamp the server wrote for it instead of answering "nobody, never".
      adoptStamp(node, created);

      treeStore.insertNode(node, parent);
    } catch (error) {
      console.error('Error creating node:', error);

      // P5.7 (your word 2026-10-30): a refusal the server WROTE is not a network failure - read `detail` first, and keep
      // the shipped copy for the case where there is no sentence to read.
      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): that shipped copy is the
      // row `dialog.networkError.createNodeFailed.copy` now -- one complete sentence, no interpolation, and the ENGLISH
      // answer is the same words this file has always shown.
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
