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
 * ASK 27 (2026-10-28, docs/P5-PLAN.md sec 0 item 27): the refused restore moved out of a caption line and into a
 * dialog. Four rulings: 27a ONE dialog for both surfaces (the panel's own `Restore` button came OUT the same day in
 * ASK 30, so the menu entry is the only route a refusal travels; 27a's ONE dialog stands unchanged by that removal),
 * 27b both caption lines GONE while both `trashStore` names stay as what feeds the dialog, 27c option A - the shipped
 * message dialog's shape, as a dedicated component rather than the network-error one, a toast or a `Dialog.create` -
 * and 27d the folder refusal follows the note side.
 *
 * WHAT THIS HARNESS CAN PROVE (as in `NotAuthorizedDialog.test.ts`, `BrowseDialogs.test.ts`,
 * `BrowseChrome.test.ts`): `vitest.config.ts` runs `environment: 'node'` and no mount harness is installed, so this
 * file pins WHICH MARKUP AND WHICH WIRING EXISTS - one Quasar popup of the ruled shape carrying the backend's
 * sentence as a prop, opening on that sentence's arrival, owning no store and reaching no request library, the caption
 * lines gone from both panels, the store names and their one writer untouched. That the dialog appears, is one and not
 * two, and ends on `Close` is a browser reading (the plan's rule: browser evidence is never mine).
 *
 * Counts are on the `<template>` block for markup needles and on the whole file for script needles - gotcha G50, which
 * ask 27 nearly tripped: this component's header comment is an account of the shape it pins, so it lives in `script`
 * and NOT in the template, where a markup word in it would be counted. Needles a comment could otherwise spell are
 * built from pieces (G36 / G50).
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
    // 27c option A: the borrowed shape, counted as the OTHER file answers it (same card, width, headline class,
    // right-aligned actions) - copied, not invented.
    expect(count(dialogTemplate, '<q-card style="width: 600px; max-width: 95vw">')).toBe(1);
    expect(count(networkErrorTemplate, 'width: 600px; max-width: 95vw')).toBe(1);
    expect(count(dialogTemplate, '<q-card-section class="text-h6">')).toBe(1);
    expect(count(dialogTemplate, '<q-card-actions align="right">')).toBe(1);
    expect(count(networkErrorTemplate, '<q-card-actions align="right">')).toBe(1);
  });

  it("carries the backend's sentence as a prop and prints it verbatim", () => {
    expect(count(dialogTemplate, '{{ detail }}')).toBe(1);
    // ONE paragraph: the refused request's words and nothing under them. 2 -> 1 on your word of 2026-10-28 - the
    // first shape had a plain-English explanation under the sentence and you rejected it ("what the fuck is
    // this sentence in the dialog, remove this crap"); it stays out.
    expect(count(dialogTemplate, '<p>')).toBe(1);
    expect(count(dialogSource, 'detail: string;')).toBe(1);
    expect(count(dialogSource, 'defineProps')).toBe(1);
    // The heading is this component's own words, not the backend's sentence (nothing here holds a refusal sentence of
    // its own: the 2026-10-25 error ruling in `NotAuthorizedDialog.vue`'s header). RE-POINTED 2026-11-07 (`R8.3`,
    // dialogs tranche): still its own two words, now ASKED as `msg('dialog.restore.refusal.copy')`, a row of
    // `src/i18n/messages.ts` whose English side is pinned in `src/i18n/messages.test.ts` - which is why `Restore
    // refused` spelled plainly answers 0 here.
    expect(count(dialogTemplate, "msg('dialog.restore.refusal.copy')")).toBe(1);
  });

  it('is dismissible - the 403 dialog is the persistent one, and a read refusal needs no second way out', () => {
    expect(count(dialogTemplate, 'persistent')).toBe(0);
    expect(count(dialogTemplate, '<q-btn')).toBe(1);
    // RE-POINTED 2026-11-07 (`R8.3`): still this dialog's own `Close` and still Quasar's own `v-close-popup`; only the
    // WORD moved, into the row SIX dialogs share (`common.button.close.label`).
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
    // RE-POINTED 2026-11-07 (`R8.3`): 1 -> 2, the second being `import { msg } from '../i18n/messages';` (the ask for
    // its heading and its close label). Still no store, composable, request or emit: the loop below proves that.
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
    // Ask 27 changed WHO reads the two names, not who writes them: the restore attempt writes them and the two setters
    // below are the only lines doing it. (`clearRefusals` went with the trash dialog on 2026-10-27 and did not come
    // back - decision D26 rule 2: a second way to wipe a name is a second owner of it.)
    expect(count(trashStoreSource, 'Refusal(sentence: string) {')).toBe(2);
    expect(count(trashStoreSource, 'this.')).toBe(4);
  });
});

describe('27a, your answer "one for both" - one mount per refusal name, and it is not in a panel', () => {
  it('the mount is the dialog group BrowseView renders once, twice in it: one tag per refusal name', () => {
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63, your word "Restore
       yes, using the revision scheme too, uniform technique"): 2 -> 3. Still one tag per refusal name; the
       third carries `src/stores/tagsStore.ts`'s `tagRestoreRefusal`, the tag twin of the two names this file was
       written to pin, written by `src/features/tags/useTagPanel.ts` alone. The absence half stands UNMOVED: neither
       panel mounts the dialog (`NotesPanel.vue`, `TreePanel.vue` answer 0 to `DIALOG_TAG` below) - both are mounted
       twice and a teleported dialog would answer one refusal with two. `BrowseDialogs.test.ts` pins the same mount
       from the other side; the tag panel's own test pins the write. */
    expect(count(otherDialogsSource, DIALOG_TAG)).toBe(3);
    expect(count(otherDialogsSource, "import RestoreRefusalDialog from './RestoreRefusalDialog.vue'")).toBe(1);
  });

  it('the two panels are mounted twice each, desktop and mobile halves - so no dialog is written in them', () => {
    /* The measured reason: `DesktopLayout` and `MobileLayout` each mount their own notes and tree panel and Quasar
       hides one half from the other with CSS only. Two mounts of a panel plus a dialog teleported out of its parent to
       a node beside `body` means a per-panel dialog answers one refusal with two. Markup counts, not a browser claim. */
    expect(count(desktopLayoutSource, '<NotesPanel')).toBe(1);
    expect(count(desktopLayoutSource, '<TreePanel')).toBe(1);
    expect(count(mobileLayoutSource, '<NotesPanel')).toBe(1);
    expect(count(mobileLayoutSource, '<TreePanel')).toBe(1);
    expect(count(browseTemplate, '<DesktopLayout')).toBe(1);
    expect(count(browseTemplate, '<MobileLayout')).toBe(1);
  });
});
