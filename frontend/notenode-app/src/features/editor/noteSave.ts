/* THE SAVE PATH (the 2026-12-21 split of `./useMarkdownEditor.ts`, which stood 108 lines past the 500-line redesign
   line): the three refusals that answer before any request, the baseline dirty check, the ONE
   `PATCH /notes/{id}`, and the counter and stamp the ANSWER carries adopted into both rows this client holds. The
   instance and the rebuild routes stay in the core. Every line moved as it stood; the three that reached the
   composable's own locals now read them through the deps this file is handed -- `openNote()` for the note on screen,
   `editorTarget()` for the live instance (as `SaveTarget`, so 0 `Vditor` import lands here) and the network-error
   dialog dep. */

import { Notify } from 'quasar';
import { storeToRefs } from 'pinia';

import { NoteService } from '../../api/endpoints/noteService';
import { carriedRevision, carriedStamp, refusalSentence } from '../../api/revisionAdoption';
import { msg } from '../../i18n/messages';
import { useEditorStore } from '../../stores/editorStore';
import type { useNotesStore } from '../../stores/notesStore';
import type { Note } from '../../models/Note';
import { isMarkedByTheDelete, markedNoteSaveCopy } from './noteReadOnly';

/** The seven fields `PATCH /notes/{id}` carries, in the order `Browse.vue` built them (the payload `patchRow`
 *  merges). `revision` (P5.7 row 5) is the seventh: the counter the row on screen was read at, which the backend
 *  compares before it lets the write through -- a payload without it is a save the app refuses with 400. */
export function savePayloadFor(note: Note, content: string): Note {
  return {
    id: note.id,
    title: note.title,
    content,
    createDate: note.createDate,
    ...(note.parentNotenodeId === undefined ? {} : { parentNotenodeId: note.parentNotenodeId }),
    active: note.active,
    revision: note.revision,
  };
}

/** Dirty or not — one function for both spellings it was written in (`hasContentChanged()` compared
 *  `!==`, the save path compared `===`). An `undefined` `liveValue` (no instance) is "dirty", as before. */
export function isEditorDirty(baseline: string, liveValue: string | undefined): boolean {
  return baseline !== liveValue;
}

/** The one method the save asks of the live instance, spelled structurally so this file imports neither `Vditor`
 *  nor its stylesheet: the import sites of `vditor` and of `vditor/dist/index.css` are pinned elsewhere (G32), the
 *  same reading `./noteReadOnly.ts` applies to `disabled()` / `enable()`. */
export interface SaveTarget {
  getValue(): string;
}

export interface NoteSaveDeps {
  /** The rows the save patches in place (`notesStore.patchRow`), on the objects `QTable` renders (P4.4, D-2). */
  notesStore: ReturnType<typeof useNotesStore>;
  /** `Browse.vue`'s `showNetworkErrorDialog(message?)`: the network-error dialog and its message ref. */
  showNetworkError: (message?: string) => void;
  /** The four-part editor check, spelled out once in the core (`noteEditorPort.ts` names it). */
  openNote(): Note | null;
  /** The live instance, or `null` while 0 stands (the rebuild sliver). */
  editorTarget(): SaveTarget | null;
}

/* RULING (b) (docs/P5-PLAN.md item 24): the copy a save whose row carries no identifier answers with, asked at the
 *  refusal itself as the dictionary row `editor.noIdentifier.copy` -- a const read at import time is a word a
 *  language press cannot move (`R8.3` group D). The refusal happens in `handleSaveNote`, before payload and request. */

/** The handler the toolbar `save` entry and `Alt+W` / `Cmd+W` (`../navigation/useShortcuts.ts`) both call. */
export function createNoteSaveHandler(deps: NoteSaveDeps): () => void {
  const editorStore = useEditorStore();
  const { notesStore, showNetworkError, openNote, editorTarget } = deps;
  const { contentBaseline } = storeToRefs(editorStore);

  const handleSaveNote = () => {
    const note = openNote();
    const instance = editorTarget();

    if (note === null || instance === null) {
      return;
    }

    // a marked note is read-only, so this write is refused: no payload, no request, and `Alt+W` / `Cmd+W`
    // (`useShortcuts.ts`) lands here for the same reason the toolbar's `save` button does.
    if (isMarkedByTheDelete(note)) {
      console.warn('handleSaveNote - the note on screen is marked deleted, nothing is sent');
      Notify.create({ type: 'negative', message: markedNoteSaveCopy(), timeout: 5000 });
      return;
    }

    // RULING (b): a row with no identifier has nothing to edit, so this refuses HERE instead of asking
    // `PATCH /notes/null` and taking its 400 -- `src/models/Note.ts` types an absent identifier as `null` and
    // `NoteService.updateNote` is typed `string`. No baseline moved, no payload built, no request sent.
    const noteId = note.id;
    if (noteId === null) {
      console.warn('handleSaveNote - the note on screen carries no identifier, nothing is sent');
      Notify.create({ type: 'negative', message: msg('editor.noIdentifier.copy'), timeout: 5000 });
      return;
    }

    const liveValue = instance.getValue();

    if (!isEditorDirty(contentBaseline.value, liveValue)) {
      console.warn('handleSave() - still the same content - skipping');
      return;
    }

    editorStore.setContentBaseline(liveValue);
    const payload = savePayloadFor(note, contentBaseline.value);

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it); the request itself is
    // `/notes/{id}` on the shared client -- the prefix is the client's, not this file's (G27/G44).
    const url = '/api/notes/' + noteId;

    NoteService.updateNote(noteId, payload)
      .then(function (response) {
        Notify.create({
          type: 'positive',
          message: msg('editor.note.saved.copy'),
          timeout: 3000,
        });

        if (response !== null && response !== undefined) {
          // the counter the ANSWER carries becomes the counter this client holds, in both places it holds a row - the
          // `patchRow` table row and the `currentNote` the next save reads (P5.7 row 5).
          const written: Note = {
            ...payload,
            revision: carriedRevision(response, payload.revision),
            // the stamp is adopted the same way, from the ANSWER: the fallback is the row the TABLE is showing
            // (`findRow`), not a body this client sent, which carries no name - the server reads the who (item 28).
            ...carriedStamp(response, notesStore.findRow(payload.id) ?? payload),
          };

          if (!notesStore.patchRow(written.id, written)) {
            console.error('After save - cannot find the row in the list to update...');
          }

          editorStore.setCurrentNote(written);
        }
      })
      .catch(function (error) {
        console.error('Error ' + error);

        // the copy the user sees is the SENTENCE the backend wrote - the 409 "This note has been changed by someone
        // else since it was last seen: the save was refused." and its 400 twin - because the request library's
        // "Request failed with status code 409" says nothing about the note on screen. `detail` is where this
        // application puts what it means, the same reading `../trash/useTrashPanel.ts` applies to a restore refusal.
        const sentence = refusalSentence(error);

        Notify.create({
          type: 'negative',
          message: sentence || error?.message || msg('editor.save.failed.copy'),
          timeout: 5000,
        });

        // the same message text `Browse.vue` built (deviation 2: one call sets it and opens the dialog). KEYED
        // (group D's leftover): the words around the address and the thrown value ask the dictionary; the address
        // and the error themselves follow no language -- one is the request, the other is an answer.
        showNetworkError(
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
        );
      })
      .finally(function () {
        // always executed
      });
  };

  return handleSaveNote;
}
