import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import type { NoteNode } from '../../models/NoteNode';
import { folderRowIsDeleted } from '../trash/deletedSelection';
import { folderCreateBlocked } from '../tree/newRowRules';
import { useTreeStore } from '../../stores/treeStore';
import { msg } from '../../i18n/messages';

/**
 * The New node dialog and its three handlers, split out of `./useNodeDialogs.ts` by **D23** (262 lines, past the
 * <= 250 budget). The one node dialog that BUILDS a `NoteNode`; `./useNodeDialogs.ts` stays the view's entry.
 *
 * Quirks pinned, not fixed (`P4` is behaviour-preserving): an empty name alerts and returns BEFORE the
 * `try`/`finally`, so the dialog stays OPEN; nothing selected means a ROOT (`parentId: null`, and
 * `treeOps.insertNodeIntoTree` unshifts parentless inserts to the FRONT of the root list); an answer without an
 * id inserts nothing and still closes.
 *
 * P5.1 row 5: a folder THE DELETE MARKED is not a parent here. ONE refusal, ONE account each - the opener asks
 * `folderCreateBlocked` of the tree selection (**D2**: dark `New` entry, silent return before the dialog);
 * `confirmNewNode` asks `folderRowIsDeleted` of the folder THIS dialog picked (the backstop for a dialog already
 * open when its folder gets marked). The backend answers the same pick with a 409
 * (`NoteNodeService#requireUsableParentFolder`); the rule `features/tree/rootRules.ts` states: never let a user
 * walk into a 409 the app offered them. Selecting a marked folder is still allowed; only the PARENT role stops.
 *
 * THE ROOT PATH STAYS OPEN: NOTHING picked is NOT a refusal - an empty tree must still be able to make a root.
 * `New node` stays LIVE over an empty selection while its `Note` twin goes dark: the asymmetry IS the ruling
 * (both halves in `../tree/newRowRules.ts`), and this file's test pins the door on an EMPTY tree.
 *
 * A FOREIGN parent can never reach a pick: since row 5 commit 9 both folder reads carry the caller.
 *
 * **D3**: the dialog picks its OWN folder; `newNodeParentKey` may be empty and the opener pre-fills it from the
 * sidebar because, unlike the note twin, nothing picked is a ROOT - a ruling, not a default. So the picker in
 * `NewNodeDialog.vue` LABELS a marked folder (struck through, `Deleted` badge) instead of refusing: refusing
 * would fall back to `null` and turn a click on a deleted folder into a new ROOT. The refusal looks the pick up
 * in the ONE model (**D-1**).
 *
 * `newNodeInput` is returned as `P4.5` returned it: the view binds it as the dialog's `:title`.
 * Census: `test/census.ts`.
 */

export interface NewNodeDialogDeps {
  /** The one tree (`P4.4`): selection judged by the opener (**D2**), pre-fill source for the picker (**D3**),
   *  `insertNode` the write, the picked parent looked up in its `index` (**D-1**). */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, owned by the view, handed down via `showNetworkError(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNewNodeDialog(deps: NewNodeDialogDeps) {
  const { treeStore, showNetworkError } = deps;

  const newNodeDialogVisible = ref(false);
  const newNodeInput = ref('');

  /* **D3**: this dialog's OWN parent ref - on THIS dialog `null` is a ROOT, not "no parent picked". */
  const newNodeParentKey = ref<string | null>(null);

  /* ------------------------------------------------------------------ *
   * New node
   * ------------------------------------------------------------------ */

  const handleNewNode = () => {
    // REMAINS row 3 item 3 (2026-12-19 console strip): 2 debug console.log lines removed; 0 behavior moved.

    /* **D2**: refused BEFORE the dialog, on the MARKED PARENT only - nothing picked is a root, not a refusal.
       A silent return; `confirmNewNode`'s sentence is the backstop a grey-out cannot reach. */
    if (folderCreateBlocked(treeStore.selectedNode)) {
      return;
    }

    // **D3**: opens ON the folder the tree stands on, NOTHING when it stands on nothing (a root here).
    newNodeParentKey.value = treeStore.selectedKey;

    newNodeDialogVisible.value = true;
  };

  /** **D3**: the picker's route writes the pick and NOTHING MORE; `confirmNewNode` is the refusal. */
  const onNewNodeParentSelect = (key: string | null) => {
    newNodeParentKey.value = key ?? null;
  };

  const cancelNewNode = () => {
    newNodeDialogVisible.value = false;
    // **D3**: hygiene - `handleNewNode` re-fills the pick on EVERY open.
    newNodeParentKey.value = null;
  };

  /**
   * `updateNewNodeAppendChild` moved to `treeOps.insertNodeIntoTree` (via `treeStore.insertNode`) in `P4.4`: the
   * index write, the parent-not-found guard and the unshift are one atomic operation.
   */
  const confirmNewNode = async (title: string) => {
    const name = title?.trim();

    if (!name) {
      alert(msg('alert.nameEmpty.copy'));
      return;
    }

    /* **D3**: the parent is the folder THIS DIALOG PICKED, looked up in the model's `index` (**D-1** - the picker
       renders that same model, so a tree-emitted key is a key the index holds). The refusal below asks THAT pick,
       not the sidebar. */
    const pickedKey = newNodeParentKey.value;
    const picked = pickedKey === null ? null : (treeStore.index[pickedKey] ?? null);

    /* Judged before anything is posted, through the ONE account of a marked folder
       (`../trash/deletedSelection.ts`, **D26** rule 2). `null` / `undefined` is NOT refused - a root is what
       "nothing picked" means here - only a marked folder. */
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
      // Ask 3 answered `b`: `NoteNode.java` maps `create_date` `insertable = false` with
      // `@Generated(event = INSERT)`, so the column's DEFAULT CURRENT_TIMESTAMP answers it; the stamp the row ends
      // up with is read off the ANSWER (`adoptStamp`).
      createDate: null,
      active: true,
      // **P5.7**: a create names no counter the backend judges - `NoteNodeService.insertNoteNode` writes 0
      // whatever the body names. The key is here because `NoteNode` requires it.
      revision: 0,
    };

    try {
      const created = await NodeService.createNode(node);

      if (!created?.id) return;

      node.id = created.id;
      // **P5.7**: the counter is adopted from the ANSWER - the row the tree holds is the row the next rename,
      // delete or restore has to name.
      node.revision = carriedRevision(created, node.revision);
      // Item 28 answered 3 (a): the folder table carries who/when columns
      // (`setup/sql/p5_20_everyWriteNamesItsCaller.SQL`) and this answer names them, so a new folder arrives
      // carrying the server's stamp.
      adoptStamp(node, created);

      treeStore.insertNode(node, parent);
    } catch (error) {
      console.error('Error creating node:', error);

      // **P5.7**: a refusal the server WROTE is not a network failure - read `detail` first, keep the shipped
      // copy (`dialog.networkError.createNodeFailed.copy`, **R8.3** census #4 group G) when there is none.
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
