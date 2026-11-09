import { describe, expect, it } from 'vitest';

import dialogSource from './RestoreRefusalDialog.vue?raw';
import networkErrorSource from './NetworkErrorDialog.vue?raw';
import notesPanelSource from './NotesPanel.vue?raw';
import otherDialogsSource from './BrowseOtherDialogs.vue?raw';
import treePanelSource from './TreePanel.vue?raw';
import desktopLayoutSource from './DesktopLayout.vue?raw';
import mobileLayoutSource from './MobileLayout.vue?raw';
import browseSource from '../views/BrowseView.vue?raw';
import trashStoreSource from '../stores/trashStore?raw';

/*
 * ASK 27 (given 2026-10-28, docs/P5-PLAN.md sec 0 item 27) - the refused restore read out of a caption line and into a
 * dialog. Four rulings, all yours: 27a ONE dialog for both surfaces (the menu `Restore` entry and the panel's own
 * button - the second of those two came OUT the same day in ASK 30, so the route a refusal travels now is the menu
 * entry alone, and 27a's ruling about ONE dialog stands unchanged by that removal), 27b the two caption lines under
 * the two panels GONE while the two `trashStore` names stay as what feeds the
 * dialog, 27c option A - the shipped message dialog's shape, a dedicated component rather than the network-error one,
 * a toast or a `Dialog.create`, and 27d the folder refusal follows the note side.
 *
 * WHAT THIS HARNESS CAN PROVE (the rule every component test here follows - `NotAuthorizedDialog.test.ts`,
 * `BrowseDialogs.test.ts`, `BrowseChrome.test.ts`): `vitest.config.ts` runs `environment: 'node'` and this project
 * installs no mount harness, so what is pinned is WHICH MARKUP AND WHICH WIRING EXISTS - that the dialog is one Quasar
 * popup of the ruled shape carrying the backend's sentence as a prop, that it opens on the arrival of that sentence,
 * that it owns no store and reaches no request library, that the two caption lines are gone from both panels, and that
 * the store names and their one writer are untouched. What only a browser can prove - that the dialog really appears,
 * that it is one dialog and not two, that `Close` ends it - is the user's reading on the plan's rule that browser
 * evidence is never mine.
 *
 * Counts are taken on the `<template>` block for markup needles and on the whole file for script needles, because
 * gotcha G50 is exactly what ask 27 nearly tripped: this component's own header comment is a long account of the shape
 * it pins, so it lives in the `script` block and NOT inside the template, where a word like the one below would be
 * counted as markup. Needles that a comment could otherwise spell are built from pieces (G36 / G50).
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

const AXIOS_FROM = ['from', "'axios'"].join(' ');
const TRASH_STORE_IMPORT = ['from', "'../stores/trashStore'"].join(' ');
const CAPTION_CLASS = ['text-caption', ' text-neg', 'ative'].join('');
const NOTE_CAPTION_TAG = ['<div v-if="note', 'RestoreRefusal"'].join('');
const FOLDER_CAPTION_TAG = ['<div v-if="folder', 'RestoreRefusal"'].join('');
const DIALOG_TAG = ['<Restore', 'RefusalDialog'].join('');

const dialogTemplate = templateBlock(dialogSource);
const networkErrorTemplate = templateBlock(networkErrorSource);
const notesTemplate = templateBlock(notesPanelSource);
const treeTemplate = templateBlock(treePanelSource);
const browseTemplate = templateBlock(browseSource);

describe('RestoreRefusalDialog - the ruled shape (27c, option A): the shipped message dialog, reused', () => {
  it('is ONE Quasar popup, the card size and close structure of the dialog it borrows the shape from', () => {
    expect(count(dialogTemplate, '<q-dialog')).toBe(1);
    expect(count(dialogTemplate, '</q-dialog>')).toBe(1);
    // The borrowed shape, counted as the OTHER file answers it: same card, same width, same headline class, same
    // right-aligned actions. Copied shape, not a new invention.
    expect(count(dialogTemplate, '<q-card style="width: 600px; max-width: 95vw">')).toBe(1);
    expect(count(networkErrorTemplate, 'width: 600px; max-width: 95vw')).toBe(1);
    expect(count(dialogTemplate, '<q-card-section class="text-h6">')).toBe(1);
    expect(count(dialogTemplate, '<q-card-actions align="right">')).toBe(1);
    expect(count(networkErrorTemplate, '<q-card-actions align="right">')).toBe(1);
  });

  it("carries the backend's sentence as a prop and prints it verbatim", () => {
    expect(count(dialogTemplate, '{{ detail }}')).toBe(1);
    // ONE paragraph: the refused request's words and nothing under them. RE-POINTED 2026-10-28 on your word - the first
    // shape of this dialog carried a plain-English explanation under the sentence and you rejected it ("what the fuck is
    // this sentence in the dialog, remove this crap"), so 2 became 1 and the file says do not add one back.
    expect(count(dialogTemplate, '<p>')).toBe(1);
    expect(count(dialogSource, 'detail: string;')).toBe(1);
    expect(count(dialogSource, 'defineProps')).toBe(1);
    // The heading is this component's own words, and it is not the backend's sentence: nothing here holds a refusal
    // sentence of its own, which is the 2026-10-25 error ruling `NotAuthorizedDialog.vue` states in its own header.
    // RE-POINTED 2026-11-07 (`R8.3`, the dialogs tranche): the heading is still THIS component's own two words, it is
    // now ASKED -- `msg('dialog.restore.refusal.copy')`, a row of `src/i18n/messages.ts` whose English side is pinned
    // as text in `src/i18n/messages.test.ts`. `Restore refused` spelled plainly answers 0 here for that reason alone.
    expect(count(dialogTemplate, "msg('dialog.restore.refusal.copy')")).toBe(1);
  });

  it('is dismissible - the 403 dialog is the persistent one, and a read refusal needs no second way out', () => {
    expect(count(dialogTemplate, 'persistent')).toBe(0);
    expect(count(dialogTemplate, '<q-btn')).toBe(1);
    // RE-POINTED 2026-11-07 (`R8.3`): the one way out is still this dialog's own `Close` button and still Quasar's own
    // `v-close-popup`; only the WORD moved, into the row SIX dialogs share (`common.button.close.label`).
    expect(count(dialogTemplate, `:label="msg('common.button.close.label')"`)).toBe(1);
    expect(count(dialogTemplate, 'v-close-popup')).toBe(1); // Quasar's own way out, so this component emits nothing
  });

  it('opens on the ARRIVAL of a sentence and owns nothing else: no store, no composable, no request, no emit', () => {
    expect(count(dialogSource, 'const visible = ref(false);')).toBe(1);
    expect(count(dialogSource, 'watch(')).toBe(1);
    expect(count(dialogSource, '() => props.detail')).toBe(1);
    expect(count(dialogSource, "visible.value = sentence !== '';")).toBe(1);
    expect(count(dialogSource, 'computed(')).toBe(0);
    expect(count(dialogSource, 'defineEmits')).toBe(0);
    // RE-POINTED 2026-11-07 (`R8.3`): 1 became 2. The second is `import { msg } from '../i18n/messages';` -- the ask
    // for its heading and its close label. Still no store, no composable, no request and no emit: the loop below is
    // what still proves that.
    expect(count(dialogSource, 'import ')).toBe(2);
    expect(count(dialogSource, "from 'vue'")).toBe(1);
    for (const needle of [AXIOS_FROM, TRASH_STORE_IMPORT, '/api/', 'api/client', 'axios', 'Notify']) {
      expect(count(dialogSource, needle), needle).toBe(0);
    }
  });
});

describe('27b, your answer "Yes both" - the two caption lines are gone, and the two panels read neither name', () => {
  it('no caption div is left in either panel, and neither panel mounts the dialog that replaced it', () => {
    for (const [name, template] of [
      ['NotesPanel.vue', notesTemplate],
      ['TreePanel.vue', treeTemplate],
    ] as [string, string][]) {
      expect(count(template, CAPTION_CLASS), `${name}: the caption class`).toBe(0);
      expect(count(template, DIALOG_TAG), `${name}: mounts no refusal dialog`).toBe(0);
    }
    expect(count(notesPanelSource, NOTE_CAPTION_TAG), 'the notes caption tag, gone').toBe(0);
    expect(count(treePanelSource, FOLDER_CAPTION_TAG), 'the folder caption tag, gone').toBe(0);
  });

  it('the two panels now read ONE trash-store name each - their own tick - and no refusal sentence at all', () => {
    expect(count(notesPanelSource, 'noteRestoreRefusal')).toBe(0);
    expect(count(notesPanelSource, 'folderRestoreRefusal')).toBe(0);
    expect(count(treePanelSource, 'folderRestoreRefusal')).toBe(0);
    expect(count(treePanelSource, 'noteRestoreRefusal')).toBe(0);
    expect(count(notesPanelSource, 'const { showDeletedNotes } = storeToRefs(trashStore);')).toBe(1);
    expect(count(treePanelSource, 'const { showDeletedFolders } = storeToRefs(trashStore);')).toBe(1);
  });

  it('the store still owns both names, still starts both empty, and still has exactly one writer per name', () => {
    expect(count(trashStoreSource, 'noteRestoreRefusal: string;')).toBe(1);
    expect(count(trashStoreSource, 'folderRestoreRefusal: string;')).toBe(1);
    expect(count(trashStoreSource, "noteRestoreRefusal: '',")).toBe(1);
    expect(count(trashStoreSource, "folderRestoreRefusal: '',")).toBe(1);
    expect(count(trashStoreSource, 'setNoteRestoreRefusal(sentence: string) {')).toBe(1);
    expect(count(trashStoreSource, 'setFolderRestoreRefusal(sentence: string) {')).toBe(1);
    expect(count(trashStoreSource, 'this.noteRestoreRefusal = sentence;')).toBe(1);
    expect(count(trashStoreSource, 'this.folderRestoreRefusal = sentence;')).toBe(1);
    // Ask 27 changed WHO reads the two names, not who writes them: the writer is the restore attempt, and the two
    // setters below are the only lines in this store that write either name. (`clearRefusals` is named twice in this
    // file's own prose, both times as the action that went with the trash dialog on 2026-10-27 and did not come back -
    // decision D26 rule 2, a second way to wipe a name being a second owner of it.)
    expect(count(trashStoreSource, 'Refusal(sentence: string) {')).toBe(2);
    expect(count(trashStoreSource, 'this.')).toBe(4);
  });
});

describe('27a, your answer "one for both" - one mount per refusal name, and it is not in a panel', () => {
  it('the mount is the dialog group BrowseView renders once, twice in it: one tag per refusal name', () => {
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63, the owner's word "Restore yes,
       using the revision scheme too, uniform technique"): 2 -> 3. "one tag per refusal name" is still exactly what this row
       pins, and the name the third tag carries is `src/stores/tagsStore.ts`'s `tagRestoreRefusal` -- the tag twin of the two
       names this file was written to pin, written by `src/features/tags/useTagPanel.ts` alone. The absence half of this file's
       claim stands UNMOVED: neither panel mounts the dialog (`NotesPanel.vue` and `TreePanel.vue` answer 0 to `DIALOG_TAG`
       below), because both are mounted twice and a teleported dialog would answer one refusal with two dialogs.
       `BrowseDialogs.test.ts` pins the same mount from the other side, and the tag panel's own test pins the write. */
    expect(count(otherDialogsSource, DIALOG_TAG)).toBe(3);
    expect(count(otherDialogsSource, "import RestoreRefusalDialog from './RestoreRefusalDialog.vue'")).toBe(1);
  });

  it('the two panels are mounted twice each, desktop and mobile halves - so no dialog is written in them', () => {
    /* The measured reason, pinned where it can be re-measured: `DesktopLayout` and `MobileLayout` each mount their own
       notes panel and their own tree panel, and Quasar hides one half from the other with CSS only. Two mounts of a
       panel, and a dialog teleported out of its parent to a node beside `body` - so a per-panel dialog answers one
       refusal with two. Pinned as markup counts, not as a claim about a browser. */
    expect(count(desktopLayoutSource, '<NotesPanel')).toBe(1);
    expect(count(desktopLayoutSource, '<TreePanel')).toBe(1);
    expect(count(mobileLayoutSource, '<NotesPanel')).toBe(1);
    expect(count(mobileLayoutSource, '<TreePanel')).toBe(1);
    expect(count(browseTemplate, '<DesktopLayout')).toBe(1);
    expect(count(browseTemplate, '<MobileLayout')).toBe(1);
  });
});
