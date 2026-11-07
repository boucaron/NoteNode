import { describe, expect, it } from 'vitest';

import dialogSource from './PropertiesDialog.vue?raw';
import otherDialogsSource from './BrowseOtherDialogs.vue?raw';
import treePanelSource from './TreePanel.vue?raw';
import notesPanelSource from './NotesPanel.vue?raw';
import browseSource from '../views/BrowseView.vue?raw';
import storeSource from '../stores/propertiesStore?raw';
import modelsSource from '../features/browse/browseDialogModels?raw';
import labelsSource from '../features/changeAttribution/changeLabels?raw';

/*
 * ITEM 28 (2026-10-30, docs/P5-PLAN.md section 2, your word "1 both") — the `Properties` dialog of BOTH menu groups:
 * the who-and-when of the row a person clicked, read off the row itself.
 *
 * WHAT THIS HARNESS CAN PROVE (the rule every component test here follows — `RestoreRefusalDialog.test.ts`,
 * `BrowseDialogs.test.ts`, `BrowseChrome.test.ts`, `NotAuthorizedDialog.test.ts`): `vitest.config.ts` runs
 * `environment: 'node'` and this project installs no mount harness, so what is pinned is WHICH MARKUP AND WHICH WIRING
 * exists — that the dialog is one Quasar popup of the shape the other message dialogs use, that it reads its subject out
 * of `src/stores/propertiesStore.ts` rather than taking a prop, that it issues no request and owns no state of its own,
 * that it is mounted ONCE, and that the words it prints come from the one file that owns them. What only a browser can
 * prove — that the dialog appears, that it is one dialog and not two, that `Close` ends it, what the six lines look like
 * over a real row — is your reading, and none has been taken of this piece.
 *
 * Markup counts are taken on the `<template>` slice and script counts on the whole file, for the reason gotcha **G50**
 * gives: this component's header is a long account of the shape it pins, and a needle spelled plainly would be counting
 * that prose. Needles a comment could otherwise spell are built from pieces (the G36 family).
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

const dialogTemplate = templateBlock(dialogSource);

const AXIOS_FROM = ['from', "'axios'"].join(' ');
const CLIENT_IMPORT = ['..', "/api/client'"].join('');
const SHARED_CLIENT = ['api', 'Client'].join('');
const SERVICE_CALL = ['Note', 'Service.'].join('');
/* The PROXY PREFIX as a STRING LITERAL (`'/api/...'`), not the substring `/api/`: this file's own header names
   `src/api/client.test.ts`, and a bare `/api/` needle would count that sentence (G50). What the gate in
   `src/api/client.test.ts` counts is a literal, and a literal is what is pinned here. */
const PROXY_PREFIX = ["'", '/api/'].join('');

/* `R8.3` (2026-11-07, the owner's word "The dialogs are not done, do it"): the Close button's WORD moved into
 * `src/i18n/messages.ts` (the row SIX dialogs share, `common.button.close.label`). The markup line is unchanged
 * apart from the leading `:` and the call, and `v-close-popup` AND `@click="close"` are still on the SAME button --
 * so the fragment is pinned whole, spelled in two pieces (G36) because it carries both quote kinds. */
const CLOSE_BUTTON_MARKUP = [
  `<q-btn dense size="md" flat :label="msg('common.button.close.label')" v-close-popup`,
  ` @click="close" />`,
].join('');

describe('PropertiesDialog — the ruled shape: one popup, six lines, the row itself', () => {
  it('is ONE Quasar popup, the card and close structure the two message dialogs already use', () => {
    expect(count(dialogTemplate, '<q-dialog')).toBe(1);
    expect(count(dialogTemplate, '</q-dialog>')).toBe(1);
    // The borrowed shape, counted as `RestoreRefusalDialog.vue` and `NetworkErrorDialog.vue` answer it: same card, same
    // 600px / 95vw, same right-aligned actions, one Close button. A borrowed shape, not a new invention.
    expect(count(dialogTemplate, '<q-card style="width: 600px; max-width: 95vw">')).toBe(1);
    expect(count(dialogTemplate, '<q-card-actions align="right">')).toBe(1);
    expect(count(dialogTemplate, CLOSE_BUTTON_MARKUP)).toBe(1);
    // `v-close-popup` AND `@click="close"` on the same button: Quasar closes the popup, and the handler writes `null`
    // through the store's own `closeProperties`. Two halves of one close, pinned as one line of markup.
    expect(count(dialogSource, 'store.closeProperties();')).toBe(2);
  });

  it('prints the pair IN THE OPEN: no tooltip, no hover attribute, no anchor — the shape your 2026-10-22 pass left', () => {
    /* Your own browser pass of 2026-10-22 rejected this dialog family's popup twice ("the dialog is shrinking and
       growing very quickly when the tooltip is selected", then "a scroll that is shown on the right of the dialog nearly
       on the outside", then "This is worse actually, so we will have to revert back") and rejected the plain hover
       attribute too ("It does not work"). The value is printed instead, which is what `HistoryDialog.vue`'s date cell
       already does and what this dialog's own line beside it does. */
    expect(count(dialogTemplate, '<q-tooltip')).toBe(0);
    expect(count(dialogTemplate, ':title=')).toBe(0);
    expect(count(dialogTemplate, 'anchor=')).toBe(0);
  });

  it('the six lines it prints are SIX, named, and one of them is the pair this piece exists to make visible', () => {
    // The labels are data in the `lines` computed (the script half), not markup, because the rows are drawn by one
    // `v-for` and a sixth fact must not need a sixth piece of markup.
    // RE-POINTED 2026-11-07 (`R8.3`, the dialogs tranche): SIX lines are still SIX and still NAMED, but the six names
    // are ASKED now -- `common.title.label` / `common.name.label` for the first (the pair this piece exists to make
    // visible), then `dialog.properties.identifier.label`, `.state.label`, `.created.label`, `.revision.label`,
    // `.lastChanged.label`. The pair still moves on `isNote.value`, and every entry is still one line, which is what
    // keeps the `{ label:` count below at SIX.
    for (const label of [
      `isNote.value ? msg('common.title.label') : msg('common.name.label')`,
      `label: msg('dialog.properties.identifier.label')`,
      `label: msg('dialog.properties.state.label')`,
      `label: msg('dialog.properties.created.label')`,
      `label: msg('dialog.properties.revision.label')`,
      `label: msg('dialog.properties.lastChanged.label')`,
    ]) {
      expect(count(dialogSource, label), label).toBe(1);
    }

    expect(count(dialogSource, '{ label:')).toBe(6);
    expect(count(dialogTemplate, 'v-for="line in lines"')).toBe(1);
    // The heading names which group opened the dialog, from the subject's own `kind` -- not from a guess about what the
    // person clicked. RE-POINTED 2026-11-07 (`R8.3`): the two headings are the two rows
    // `dialog.properties.noteTitle.label` / `dialog.properties.folderTitle.label` ('Note properties' /
    // 'Proprietes de la note', 'Folder properties' / 'Proprietes du dossier'), asked through the same `isNote.value`.
    expect(count(dialogSource, "msg('dialog.properties.noteTitle.label')")).toBe(1);
    expect(count(dialogSource, "msg('dialog.properties.folderTitle.label')")).toBe(1);
  });

  it('every value is read off the row: no request, no derivation, no second account of a name', () => {
    expect(dialogSource).not.toContain(AXIOS_FROM);
    expect(dialogSource).not.toContain(CLIENT_IMPORT);
    expect(dialogSource).not.toContain(PROXY_PREFIX);
    expect(dialogSource).not.toContain(SHARED_CLIENT);
    /* What is NOT pinned here, and why: the ABSENCE of a `const url = ...` line. This component's own header spells that
       very phrase to explain the shape it pins, so a needle for it would be counting prose (G50). The sweep that DOES
       measure it is `src/api/client.test.ts`'s, over every non-test file outside `src/api` - this file is one of the 97
       it sweeps, and its 7 proxy-prefix occurrences are unchanged by this piece. */
    expect(dialogSource).not.toContain(SERVICE_CALL);
    // Own state: none. `visible` is a getter over the store's subject, which is why there is no `ref` of its own here.
    expect(dialogSource).not.toContain('= ref(');
  });

  it('the words are the shared ones: `changedLine` / `changedMoment` from the one file that owns the spelling', () => {
    expect(
      count(dialogSource, "import { changedLine, changedMoment } from '../features/changeAttribution/changeLabels';"),
    ).toBe(1);
    expect(count(dialogSource, 'changedLine(')).toBe(1);
    expect(count(dialogSource, 'changedMoment(')).toBe(1);
    // The two words themselves are pinned as data where they are defined, not here.
    // RE-POINTED 2026-11-07 (`R8.3`, the history tranche): the two consts this pair counted are GONE. `nobody` and
    // `never` are rows of `src/i18n/messages.ts` now, and what is countable in this file is the ASK -- one per
    // function, in the one file that owns the spelling. The words themselves are pinned in BOTH languages in
    // `src/i18n/messages.test.ts` and as English data in `src/features/changeAttribution/changeLabels.test.ts`.
    expect(count(labelsSource, "msg('common.change.noAuthor.label')")).toBe(1);
    expect(count(labelsSource, "msg('common.change.noMoment.label')")).toBe(1);
    // The state word is the one `trashLabels.ts` already owns, so the dialog cannot call a struck-through row live.
    expect(
      count(dialogSource, "import { folderStateLabel, noteStateLabel } from '../features/trash/trashLabels';"),
    ).toBe(1);
  });

  it('it reads the store rather than a prop, and it writes only the close', () => {
    expect(count(dialogSource, 'usePropertiesStore()')).toBe(1);
    expect(count(dialogSource, 'storeToRefs(')).toBe(1);
    // No props at all: two menu groups open this dialog over two different selections, so no single host could feed it.
    expect(count(dialogSource, 'defineProps')).toBe(0);
    expect(count(dialogSource, 'withDefaults')).toBe(0);
    expect(count(dialogSource, 'props:')).toBe(0);
    // Open exactly while a subject exists — the store's null is the close, and this file adds no second flag.
    expect(count(dialogSource, 'get: () => subject.value !== null')).toBe(1);
    expect(count(storeSource, 'visible: ')).toBe(0);
  });
});

describe('mounted ONCE — the measured reason it is not mounted in a panel', () => {
  it('the tag exists in `BrowseOtherDialogs.vue` alone, and in neither panel that is mounted twice', () => {
    /* `DesktopLayout.vue` and `MobileLayout.vue` are BOTH in the DOM at all times (root classes `gt-sm` and `lt-md`,
       hidden from each other by CSS only) and each mounts its own tree panel and its own notes panel, while a Quasar
       dialog is teleported out to a node beside `body` where a hidden ancestor cannot hide it. A `Properties` dialog
       written in a panel would answer one menu click with two dialogs — the same measured reason
       `RestoreRefusalDialog.vue` is mounted here (ask 27, 2026-10-28), and the reason this file is rendered exactly once
       is pinned in `BrowseDialogs.test.ts`. */
    expect(count(otherDialogsSource, '<PropertiesDialog')).toBe(1);
    expect(count(treePanelSource, '<PropertiesDialog')).toBe(0);
    expect(count(notesPanelSource, '<PropertiesDialog')).toBe(0);
    expect(count(browseSource, '<PropertiesDialog')).toBe(0);
    expect(count(browseSource, 'import PropertiesDialog')).toBe(0);
    // And the mount carries nothing: the tag has no attribute to bind, so no model member was needed to place it.
    expect(count(otherDialogsSource, '<PropertiesDialog />')).toBe(1);
  });

  it('the dialog view this piece did not grow: `BrowseOtherDialogModel` keeps its 20 members', () => {
    /* D26 rule 2 again: a facade cannot hand out a name its owner already owns. The subject is owned by
       `src/stores/propertiesStore.ts`, so `browseDialogModels.ts` gained no member for it and
       `useBrowseDialogViews.ts` gained no line — measured at 254 lines, unchanged, in its own test file. */
    expect(count(modelsSource, 'Properties')).toBe(0);
    expect(count(modelsSource, 'propertiesStore')).toBe(0);
  });
});
