import type { Ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import type { Note } from '../../models/Note';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { folderRowIsDeleted } from '../trash/deletedSelection';
import { useReReadAfterMarking } from '../trash/useReReadAfterMarking';
import type { NoteEditorPort } from './noteEditorPort';
import { msg } from '../../i18n/messages';

/**
 * P6 ROW 5 (2026-11-03, ASK 24 ruled "(b)"): the frontend files over decision D20's 250-line aim get a
 * row of their own and only the tallest two are cut. This is the SECOND of them - the pair of CONFIRM
 * handlers left ./useNoteNewAndDeleteDialogs.ts (412 lines, now 250) because they are the only two places
 * in that half that talk to the server.
 *
 * WHAT MOVED, precisely: lines 190..313 (the New note confirm - the pick read out of the tree's one index,
 * the two ruled refusals, the body a create posts, the request, the row built field by field out of the
 * answer and both failure halves) and lines 342..391 (the Delete note confirm - the request, the fork
 * between the two row writes a marking-delete may take, the re-read only the ticked half owes, the editor
 * reset and the catch's sentence), sliced out BY LINE RANGE and written here unchanged. Both were complete
 * `const ... = ...;` statements at the same indentation, so - unlike the history cut of the same day - NOT
 * ONE moved line differs from what stood there: 174 out, 174 in, byte for byte, comments included.
 *
 * WHAT THIS FILE IS NOT: it owns no dialog state. The four refs its handlers write, the notes panel's
 * Show-deleted tick and the re-read handle are handed in by the dialog half, which keeps owning them (D26),
 * and the openers, the picker route and the two cancels stay there. WHAT IT DOES OWN: the two requests - it
 * is this half's only importer of the note endpoint module - the body a create posts, the row a create
 * adopts, which row write a marking-delete takes, and the sentence each failure shows. The claims counted
 * in the file this text left are counted ACROSS BOTH files now: the one account of a marked folder, the one
 * index lookup, both failure halves reading `detail`, and the '/api/notes' string, dialog text and not a
 * request (G27 / G44). Nothing was rewritten, so every quirk P4.5 pinned is the same code, same order.
 */

export interface NoteConfirmHandlerDeps {
  /** The tree, for the ONE index lookup a picked parent is read out of (D-1). Owned by `treeStore`. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection: the row writes happen where the request is awaited. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** The "a request failed" dialog, still owned by `Browse.vue`. */
  showNetworkError: (message: string) => void;
  /** THE DIALOG STATE: written here, owned and HELD by ./useNoteNewAndDeleteDialogs.ts. */
  newNoteInput: Ref<string>;
  newNoteDialogVisible: Ref<boolean>;
  newNoteParentKey: Ref<string | null>;
  deleteNoteDialogVisible: Ref<boolean>;
  /** The notes panel's Show-deleted tick, read from its one owner by the dialog half and handed in. */
  trash: ReturnType<typeof useTrashStore>;
  /** The re-read a marking delete owes, built once by the dialog half and handed in. */
  reRead: ReturnType<typeof useReReadAfterMarking>;
}

export function useNoteConfirmHandlers(deps: NoteConfirmHandlerDeps) {
  const {
    treeStore,
    notesStore,
    editor,
    showNetworkError,
    newNoteInput,
    newNoteDialogVisible,
    newNoteParentKey,
    deleteNoteDialogVisible,
    trash,
    reRead,
  } = deps;

  const confirmNewNote = (title: string) => {
    newNoteInput.value = title;
    console.log('NewNote confirmed:', newNoteInput.value);

    if (!newNoteInput.value.trim()) {
      alert(msg('alert.titleEmpty.copy'));
      newNoteDialogVisible.value = false;
      return;
    }

    /* D3 (2026-11-02, your word "YES"): the parent is the folder THIS DIALOG PICKED, not the folder the sidebar happens
       to be standing on. `newNoteParentKey` is pre-filled from the sidebar by `handleNewNote`, so every case that opened
       this dialog the way it has always been opened lands on the same row it always landed on - and a pick made inside the
       dialog changes the parent without touching the sidebar's selection. Looked up in `treeStore.index` (D-1: the picker
       renders that same model, so the key the tree emitted is a key the index holds). */
    const pickedKey = newNoteParentKey.value;
    const selectedNode = pickedKey === null ? null : (treeStore.index[pickedKey] ?? null);
    const folderId = selectedNode?.data?.id ?? undefined;

    /* THE FOLDER THIS NOTE WOULD LIVE IN IS PICKED BEFORE THE REQUEST IS SENT (2026-11-02, P5.1 row 5's frontend half,
       docs/P5.1-PLAN.md section 21 item 2). Nothing picked is not a request with a key missing any more - see the header. */
    if (folderId === undefined) {
      alert(msg('alert.noteParentMissing.copy'));
      newNoteDialogVisible.value = false;
      return;
    }

    /* A folder the delete marked is not a parent, and the ONE account of that fact is asked here (`../trash/
       deletedSelection.ts`, D26 rule 2), not a third spelling of the flag. */
    if (folderRowIsDeleted(selectedNode)) {
      alert(msg('alert.noteParentDeleted.copy'));
      newNoteDialogVisible.value = false;
      return;
    }

    const note: Note = {
      id: null,
      title: newNoteInput.value,
      content: '',
      // 2026-11-01 (docs/P5-ITEM26-STOP-20261101-1125.md WHAT REMAINS ask 3, your word `b`, riding on your `(b)` of the
      // same stop and docs/P5-PLAN.md section 5's closed creation-date entry): THE BROWSER'S CLOCK LEFT THIS BODY. The
      // mapping `backend/…/model/Note.java` now sends no creation date at all (`insertable = false` plus
      // `@Generated(event = INSERT)`), the column's own `DEFAULT CURRENT_TIMESTAMP` answers it on the DATABASE's clock,
      // and every value this dialog used to name was thrown away - proved live the same morning, when this very dialog
      // named `2026-11-01T10:18:38.959Z` in its body and the answer named `2026-11-01T11:18:38.996157`. What this file
      // reads the date from was already the ANSWER, not the body: `createDate: data.createDate` in the block below and
      // `adoptStamp`. `null` is "this request names no date", which is now the whole truth; the KEY stays because
      // `models/Note.ts:6` declares `createDate: string | null` and a body with no key at all was option (c) of that
      // ask, which you did not choose. Pinned by `useNoteNewAndDeleteDialogs.test.ts`.
      createDate: null,
      active: true,
      // THE FOLDER THIS NOTE IS FILED UNDER, named in every body this dialog sends (2026-11-02, P5.1 row 5's frontend half,
      // docs/P5.1-PLAN.md section 21 item 2 - "Notes should always have a folder", and "…update the backend AND THE FRONTEND to
      // prevent it"). RE-POINTED THE SAME DAY by D3 (your word "YES"): the value is no longer the folder the sidebar happens to
      // be standing on - it is the folder THE DIALOG PICKED (`newNoteParentKey`, looked up in `treeStore.index`, the one model
      // the sidebar renders too, D-1), pre-filled from the sidebar's selection when the dialog opens. Read through the store
      // that owns the tree either way; what changed is WHICH pick the body names.
      parentNotenodeId: folderId,
      // P5.7 (your answer "start at zero"): a create does not name a counter the backend has to judge - there is no
      // earlier state of this row - and `NoteService.createNote` writes 0 whatever the body says. The key is here
      // because `Note` requires it, and the answer's own 0 is adopted below, off the row the backend sent back.
      revision: 0,
    };

    // P5.14's "nothing selected posts a body with no key" shape left this file with the two refusals above. There is no
    // case left here for a body to omit the key: a create without a folder is refused at the pick, and the backend's own
    // filing rule (`NoteService#fileParentlessOnRoot`) stays where it is for any caller that does ask it.

    // Not a request: dialog text. The request is `NoteService.createNote` — the POST that creates a note, and
    // `client.test.ts` composes the URI. Since P5.6 (2026-10-29) this is the only POST to `/notes` left in this app.
    const url = '/api/notes';

    NoteService.createNote(note)
      .then(function (data) {
        // handle success
        console.log(data);
        console.log('Success');
        if (data !== null && data !== undefined) {
          // Map the response data into the correct Note structure
          const createdNote: Note = {
            id: data.id,
            title: data.title,
            content: data.content,
            createDate: data.createDate,
            parentNotenodeId: data.parentNotenodeId,
            active: data.active,
            // P5.7: the counter is read off the ANSWER, not kept from the body - the row's first counter is the
            // backend's 0, and the note this dialog selects is the note the editor saves next.
            revision: carriedRevision(data, 0),
          };

          // Item 28 (2026-10-30, your word "3 (a)"): the same answer also names who wrote this row and when, and this
          // file builds the row FIELD BY FIELD out of the answer - which is exactly how the stamp used to be lost. A note
          // created at 19:20 by `notenodedemo` reached the tree, the editor and the table carrying no author at all, while
          // the row in the database carried one. `adoptStamp` reads the two keys off the same answer this block already
          // reads the counter off, so the row this dialog selects is the row the next save reads.
          adoptStamp(createdNote, data);

          // Add the created note to the notes list and select it (P4.4: two notesStore actions instead of
          // rebuilding the array here)
          notesStore.prependRow(createdNote);
          notesStore.selectRow(createdNote);
          editor.currentNote.value = createdNote;

          // Select the last note created
          editor.writeContent(createdNote.content);
          editor.currentNote.value = createdNote;
        }
        newNoteDialogVisible.value = false;
      })
      .catch(function (error) {
        newNoteDialogVisible.value = false;
        // handle error
        console.error('Error ' + error);
        /* P5.7, the half this file had WRONG (your word 2026-10-30, "a network error but not the message"): a refusal is
           not a network failure. This application says why in the body - `detail`, in the one `application/problem+json`
           shape (the ruling of 2026-10-25) - and the shipped copy below is now the FALLBACK, so a failure with no
           sentence still reads exactly as it always did while a 409 reads as what the server wrote. */
        // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): the fallback the comment above
        // names is a pair of dictionary rows now -- `dialog.networkError.urlStart.copy` then the address, then
        // `dialog.networkError.errorWord.copy` then the error. The refusal sentence still wins first, unchanged.
        showNetworkError(
          refusalSentence(error) ||
            msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
        );
      })
      .finally(function () {
        // always executed
      });
  };

  const confirmDeleteNote = async () => {
    console.log('ConfirmDeleteNote triggered !');

    const currentNote = editor.currentNote.value;

    if (!currentNote) return;

    const noteId = currentNote.id;

    try {
      await NoteService.deleteNote(noteId, currentNote.revision);

      console.log('Note deleted successfully!');

      /* WHICH OF THE TWO ROW WRITES a marking-delete gets is the notes panel's tick, not a rule this handler invents.
         TICK OFF - the shipped splice, unchanged: an unticked table is the node's live rows and a marked row belongs to
         neither the list nor the address it came from.
         TICK ON - the row keeps its place in the table and gains the flag the backend just wrote, by the same
         in-place `patchRow` the save and rename paths use: `noteStateLabel` turns it into the word `Deleted`,
         `noteRowClass` into the strike, and the row stays inside `notesStore.selected`, which is what lets the
         `Restore` menu entry bring it back without a second click anywhere. Your word, 2026-10-27: "if 'Show deleted'
         is selected and you delete a note or a node, it is not shown while it should be shown". */
      const kept = trash.showDeletedNotes
        ? notesStore.patchRow(noteId, { active: false })
        : notesStore.removeRow(noteId);

      if (!kept) {
        console.warn('Note not found in local list');
      }

      /* Only the ticked half re-reads, and it re-reads AFTER the patch, so the patch is what the screen keeps if the
         read fails and the read is what replaces it with what the server says - including the counter the delete just
         raised, which is the whole point of the item. A tick-off delete needs no read of its own: the row left the
         list and the next read of it comes from the server anyway. */
      if (trash.showDeletedNotes) {
        await reRead.reReadAfterNoteMarking();
      }

      // reset editor state
      editor.writeContent('');

      editor.currentNote.value = null;
    } catch (error) {
      console.error('Error deleting note:', error);

      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): the delete half's
      // fallback is the row `dialog.networkError.deleteNoteFailedPrefix.copy`, cut at `(id=` with the note identifier and
      // the bracket supplied here. The create half of this file was keyed at the previous stop; this is its twin.
      showNetworkError(refusalSentence(error) || msg('dialog.networkError.deleteNoteFailedPrefix.copy') + noteId + ')');
    } finally {
      deleteNoteDialogVisible.value = false;
    }
  };

  /* The two confirm handlers, unchanged in name and behaviour. The dialog half hands them back up through
     `useNoteDialogs.ts`, so `Browse.vue`, the four note dialogs and every binding they draw are untouched. */
  return { confirmNewNote, confirmDeleteNote };
}
