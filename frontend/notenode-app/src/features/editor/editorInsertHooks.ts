/* THE TWO INSERT HOOKS AND THE ONE REFUSAL BOTH CALL, split off `./useMarkdownEditor.ts` 2026-12-22 (the 250-line
   aim pass, the second split of the file): the read-only refusal (P5.2 pin 5) and the two hooks it guards -- the
   attachment dialog's insert path and the upload `success` insert. `./noteReadOnly.ts` carries the rule and the
   copy; this file carries the hooks that ask it. A refusal is a word and a toast: 0 request, 0 counter, 0 payload,
   0 baseline. */

import { Notify } from 'quasar';
import type { Ref } from 'vue';

import type { MarkedNoteReadOnly } from './noteReadOnly';
import { markedNoteInsertCopy } from './noteReadOnly';

/** The one method the hooks call, spelled structurally so this file imports neither `Vditor` nor its stylesheet
 *  (the `./noteReadOnly.ts` `ReadOnlyTarget` / `./noteSave.ts` `SaveTarget` idiom, G32's pinned sites stay put). */
export interface InsertTarget {
  insertValue(markdown: string, render?: boolean): void;
}

export interface EditorInsertHooksDeps {
  /** The composable's instance ref: the hooks write only through Vditor's `insertValue`, never through the DOM. */
  vditorInstance: Ref<InsertTarget | null>;
  /** The core's read-only switch: both hooks ask it before they write, and both refuse through the one function. */
  readOnlyNote: MarkedNoteReadOnly;
}

/** The two insert hooks, built for one live editor: the attachment dialog's path and the upload `success` path. */
export function createEditorInsertHooks(deps: EditorInsertHooksDeps) {
  const { vditorInstance, readOnlyNote } = deps;

  /** ONE refusal, called by BOTH insert hooks, so the hooks are not two accounts of one refusal
   *  (P5.2 pin 5, 2026-11-02: before the pin the two hooks refused SILENTLY -- the row lost the text). */
  const refuseInsert = () => {
    console.warn('insert refused - the note on screen is read-only, and nothing was inserted');
    Notify.create({ type: 'negative', message: markedNoteInsertCopy(), timeout: 5000 });
  };

  /** `insertDialogAttachment`'s path: Vditor's `insertValue(value, render)` with the flag the dialog passed. */
  const insertValue = (markdown: string, render: boolean) => {
    if (readOnlyNote.isOn()) {
      refuseInsert(); // ask 6 (b): Vditor's insert writes through a DOM Range
      return;
    }
    vditorInstance.value?.insertValue(markdown, render);
  };
  /** The upload `success` insert: one argument, because `render` defaults to `true`, as the original did. */
  const insertMarkdown = (markdown: string) => {
    if (readOnlyNote.isOn()) {
      refuseInsert(); // ask 6 (b)
      return;
    }
    vditorInstance.value?.insertValue(markdown);
  };

  return { insertValue, insertMarkdown };
}
