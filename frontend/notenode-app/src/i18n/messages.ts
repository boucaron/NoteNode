/**
 * P8 ROW `R8.3` (`MASTER_PLAN` line 902, i18n) STAGE B: THE APP'S OWN STRINGS, IN A DICTIONARY (2026-11-07).
 *
 * WHY A KEY AND NOT THE SENTENCE. The owner's ruling on `docs/P8-PLAN.md` section 20's first question is "(b) --
 * key by identifier": a dictionary keyed by the English source text makes a reword a SILENT key change, and 111 of
 * this app's 276 user-visible strings are quoted VERBATIM inside test files. A key like `menu.node.rename.tip`
 * survives a reword; the sentence does not. So every string below has an identifier, both languages sit side by
 * side under it, and `msg(key)` answers the one for the locale the app is running in right now.
 *
 * WHAT THIS FILE IS NOT. It is not a translation service and it owns no locale: the locale, its storage and its
 * setter are `./locale.ts`'s, and this file only reads the answer through `currentAppLocale()`. Because that read
 * happens INSIDE the function, a caller that reads it from inside a Vue render (or from inside a `computed`) is
 * re-run when the language changes -- which is what makes a menu label follow the switch without a reload. It
 * fetches nothing and adds no dependency: `vue-i18n` is still 0 in `package.json`, the owner's ruling "(B)" from
 * the day before.
 *
 * WHICH STRINGS ARE HERE, and which are not yet. This stage carries the drawer and the toolbar: the six group
 * labels, every entry label and every entry tooltip -- 35 labels and 29 tooltips, plus this row's own `Language`
 * entry. It is tranche 3 of `docs/P8-PLAN.md` section 20's table, chosen first because it is the surface the
 * switch itself lives on and the one a press is supposed to change. The tranches NOT here, named rather than left
 * to be discovered: the confirm and refusal sentences (tranche 2, 42 units / 14 of them pinned), the attachments,
 * tree wiring, Vditor toolbar names and the search bar (tranche 4, 36 / 15), the `About` dialog and `Home`
 * (tranche 1, 7 / 1), and `HelpPage.vue` -- whose 41 units the owner ruled DOCUMENTATION and left in English.
 * Every string still outside this file is an English literal in the file that draws it, and the census of what
 * that costs sits in `./locale.ts`.
 *
 * ACCENTS, and the ruling that allows them. `fr_FR` text below carries é, è, ê, à and ç. That is allowed by
 * `docs/P8-PLAN.md` section 19, the owner's word "Update the ruling we use UTF-8", and it was re-measured the
 * same day rather than assumed: `index.html` declares UTF-8, 87 tracked source files already carried non-ASCII
 * bytes, and git answers its default encoding. The French here is plain punctuation apart from those accents --
 * straight apostrophes, no curly quotes, no non-breaking spaces -- because a diff and a commit message stay
 * readable when the decoration stays out.
 *
 * ADDED 2026-11-07, GROUP C OF THIS ROW's STRING TRANCHES (a NEW paragraph, because every line above it stands as
 * committed). The paragraph that named what was NOT here is now half stale, and it is left exactly as it was written
 * rather than rewritten. What it called tranche 2 -- the eight dialog headings, the three labels their inputs carry,
 * the sentences those dialogs show, the eight `alert(...)` refusals their openers raise, and the unsaved-changes
 * guard -- IS in this file now: 31 rows, 97 in all, landed as `docs/P8-PLAN.md` section 21's group C together with
 * this row's `R2` ruling (`.copy` is a legal suffix) and `R3` ruling (the app's own `Cancel` / `Confirm`, not
 * Quasar's pack). What is STILL outside this file, re-measured at this commit by the scratch census section 21 names
 * -- 92 units and 75 distinct rows, in four groups: **A**, 17 rows across `views/Home.vue`,
 * `components/AboutDialog.vue`, `views/NotFoundPage.vue`, the search placeholder, the two toolbar toggles and the
 * assistant placeholder; **B**, 33 rows across the panels, the tables, the two show-deleted ticks,
 * `PropertiesDialog.vue` and the history panels; **D**, 15 rows of attachments, upload notices and the editor's own
 * messages; **E**, 14 rows of export refusals, trash re-reads and the network and permission dialogs. `Close` is
 * outside still, and it is owed to whichever of those four moves it first. `HelpPage.vue`'s 52 units stay outside BY
 * RULING, not by omission.
 *
 * ADDED 2026-11-07, THE REST OF THE DIALOGS (a NEW paragraph; every line above it stands exactly as committed). The
 * "97 in all" above is the previous stop's number and it is left as written: this commit adds 35 rows, so the file
 * answers 132, in the suffix mix `R2` ruled -- 80 `.label`, 30 `.tip`, 22 `.copy` -- and 69 of the 132 French rows
 * carry an accent. What is STILL outside this file, re-measured at this commit by the same scratch census section 21
 * names: 64 units across 25 files, needing 57 distinct rows. **A** 12 rows / 14 units in 6 files (`views/Home.vue`,
 * `views/NotFoundPage.vue`, the search placeholder, the two toolbar toggles, the two assistant placeholders --
 * `components/AboutDialog.vue` now answers 0 units). **B** 26 rows / 30 units in 10 files (the panels, the tables,
 * the two show-deleted ticks, the history panels and what their openers speak -- `PropertiesDialog.vue`,
 * `HistoryDialog.vue` and `HistoryDiffPane.vue` each now answer 0 units). **D** 12 rows / 12 units in 4 files (the
 * upload notices and the editor's own messages -- `AttachmentDialog.vue` now answers 0 units). **E** 8 rows / 8 units
 * in 5 files (the export refusals, the trash re-reads and `api/permissionRefusal.ts` -- `NetworkErrorDialog.vue`,
 * `NotAuthorizedDialog.vue` and `RestoreRefusalDialog.vue` each now answer 0 units). Three of the sentences this act
 * moved were INVISIBLE to that census, and saying so is part of why this paragraph exists: its text-node rule stops
 * at 220 characters and at any `{{ }}`, so `NotAuthorizedDialog`'s paragraph, `AboutDialog`'s `User:` line and
 * `HistoryDiffPane`'s header words read as nothing and are named here as MOVED, not as new rows discovered later.
 * And the sentence above that says `Close` "is owed to whichever of those four moves it first" is now out of date in
 * the good way: `Close` landed in this commit as one row SIX dialogs ask instead of spelling --
 * `common.button.close.label` -- so no group owes it any more.
 */

import { APP_LOCALE_DEFAULT, currentAppLocale } from './locale';
import type { AppLocale } from './locale';

/** One row per string: the identifier, then the two languages. The `satisfies` below is not decoration -- it is
 *  what makes vue-tsc refuse a row that forgot one language, and the reason `msg` can trust a row. Adding a
 *  locale to `AppLocale` is refused here too, which is the point: a new language means new rows, on purpose. */
const MESSAGES = {
  'menu.group.node.label': { en: 'Node', fr: 'Noeud' },
  'menu.group.note.label': { en: 'Note', fr: 'Note' },
  'menu.group.edit.label': { en: 'Edit', fr: 'Édition' },
  'menu.group.view.label': { en: 'View', fr: 'Affichage' },
  'menu.group.help.label': { en: 'Help', fr: 'Aide' },
  'menu.group.session.label': { en: 'Session', fr: 'Session' },

  'menu.node.new.label': { en: 'New', fr: 'Nouveau' },
  'menu.node.new.tip': { en: 'Create a new node', fr: 'Créer un nouveau nœud' },
  'menu.node.rename.label': { en: 'Rename', fr: 'Renommer' },
  'menu.node.rename.tip': { en: 'Rename a node', fr: 'Renommer un nœud' },
  'menu.node.delete.label': { en: 'Delete', fr: 'Supprimer' },
  'menu.node.delete.tip': { en: 'Delete a node', fr: 'Supprimer un nœud' },
  'menu.node.refresh.label': { en: 'Refresh', fr: 'Actualiser' },
  'menu.node.refresh.tip': { en: 'Refresh the Tree Node', fr: "Actualiser l'arborescence" },
  'menu.node.history.label': { en: 'History', fr: 'Historique' },
  'menu.node.history.tip': {
    en: 'Read the saved versions of a folder',
    fr: "Lire les versions enregistrées d'un dossier",
  },
  'menu.node.restore.label': { en: 'Restore', fr: 'Restaurer' },
  'menu.node.restore.tip': {
    en: 'Bring back the folder you deleted',
    fr: 'Ramener le dossier que vous avez supprimé',
  },
  'menu.node.properties.label': { en: 'Properties', fr: 'Propriétés' },
  'menu.node.properties.tip': {
    en: 'Read who last wrote a folder and when',
    fr: 'Lire qui a écrit ce dossier en dernier et quand',
  },
  'menu.node.move.label': { en: 'Move', fr: 'Déplacer' },
  'menu.node.move.tip': {
    en: 'Move a folder into another folder',
    fr: 'Déplacer un dossier dans un autre dossier',
  },
  'menu.node.exportFolder.label': { en: 'Export Folder', fr: 'Exporter le dossier' },
  'menu.node.exportFolder.tip': {
    en: 'Save this folder and everything under it as one ZIP file',
    fr: "Enregistrer ce dossier et tout ce qu'il contient dans un seul fichier ZIP",
  },

  'menu.note.new.label': { en: 'New', fr: 'Nouvelle' },
  'menu.note.new.tip': { en: 'Create a new note (Alt+N/Cmd+N)', fr: 'Créer une note (Alt+N/Cmd+N)' },
  'menu.note.rename.label': { en: 'Rename', fr: 'Renommer' },
  'menu.note.rename.tip': {
    en: 'Rename a note (Alt+R/Cmd+R, F2)',
    fr: 'Renommer une note (Alt+R/Cmd+R, F2)',
  },
  'menu.note.move.label': { en: 'Move', fr: 'Déplacer' },
  'menu.note.move.tip': { en: 'Move a note', fr: 'Déplacer une note' },
  'menu.note.save.label': { en: 'Save', fr: 'Enregistrer' },
  'menu.note.save.tip': { en: 'Save a note (Alt+W/Cmd+W)', fr: 'Enregistrer une note (Alt+W/Cmd+W)' },
  'menu.note.delete.label': { en: 'Delete', fr: 'Supprimer' },
  'menu.note.delete.tip': {
    en: 'Delete a note (Alt+D/Cmd+D)',
    fr: 'Supprimer une note (Alt+D/Cmd+D)',
  },
  'menu.note.history.label': { en: 'History', fr: 'Historique' },
  'menu.note.history.tip': {
    en: 'Read the saved versions of a note',
    fr: "Lire les versions enregistrées d'une note",
  },
  'menu.note.restore.label': { en: 'Restore', fr: 'Restaurer' },
  'menu.note.restore.tip': {
    en: 'Bring back the note you deleted',
    fr: 'Ramener la note que vous avez supprimée',
  },
  'menu.note.properties.label': { en: 'Properties', fr: 'Propriétés' },
  'menu.note.properties.tip': {
    en: 'Read who last wrote a note and when',
    fr: 'Lire qui a écrit cette note en dernier et quand',
  },
  'menu.note.exportNote.label': { en: 'Export Note', fr: 'Exporter la note' },
  'menu.note.exportNote.tip': {
    en: 'Save this note as a Markdown file',
    fr: 'Enregistrer cette note en fichier Markdown',
  },

  'menu.edit.cutNote.label': { en: 'Cut Note', fr: 'Couper la note' },
  'menu.edit.cutNote.tip': {
    en: 'Cut a note (Alt+X) - not implemented yet',
    fr: 'Couper une note (Alt+X) - pas encore implémenté',
  },
  'menu.edit.copyNote.label': { en: 'Copy Note', fr: 'Copier la note' },
  'menu.edit.copyNote.tip': {
    en: 'Copy a note (Alt+C) - not implemented yet',
    fr: 'Copier une note (Alt+C) - pas encore implémenté',
  },
  'menu.edit.pasteNote.label': { en: 'Paste Note', fr: 'Coller la note' },
  'menu.edit.pasteNote.tip': {
    en: 'Paste a note (Alt+V) - not implemented yet',
    fr: 'Coller une note (Alt+V) - pas encore implémenté',
  },

  'menu.view.fontIncrease.label': { en: 'Font Increase', fr: 'Agrandir le texte' },
  'menu.view.fontIncrease.tip': { en: 'Increase the font size', fr: 'Augmenter la taille du texte' },
  'menu.view.fontDecrease.label': { en: 'Font Decrease', fr: 'Réduire le texte' },
  'menu.view.fontDecrease.tip': { en: 'Decrease the font size', fr: 'Diminuer la taille du texte' },
  'menu.view.fontDefaults.label': { en: 'Font Defaults', fr: 'Taille par défaut' },
  'menu.view.fontDefaults.tip': { en: 'Reset the font size', fr: 'Réinitialiser la taille du texte' },
  'menu.view.dayMode.label': { en: 'Day Mode', fr: 'Mode jour' },
  'menu.view.dayMode.tip': { en: 'Day Mode Display', fr: 'Affichage en mode jour' },
  'menu.view.nightMode.label': { en: 'Night Mode', fr: 'Mode nuit' },
  'menu.view.nightMode.tip': { en: 'Night Mode Display', fr: 'Affichage en mode nuit' },
  // THE SWITCH'S OWN WORDS (stage C). The label NAMES THE LANGUAGE THE SCREEN IS IN, and the tooltip names the one
  // a press takes you to -- so the entry that changes the language is itself legible in the language you are in.
  'menu.view.language.label': { en: 'Language: English', fr: 'Langue : français' },
  'menu.view.language.tip': {
    en: 'Switch the interface to French',
    fr: "Basculer l'interface en anglais",
  },

  'menu.help.documentation.label': { en: 'Documentation', fr: 'Documentation' },
  'menu.help.documentation.tip': { en: 'Open Documentation', fr: 'Ouvrir la documentation' },
  'menu.help.about.label': { en: 'About', fr: 'À propos' },
  'menu.help.about.tip': { en: 'About the application', fr: "À propos de l'application" },

  'menu.session.logout.label': { en: 'Log out', fr: 'Se déconnecter' },
  'menu.session.logout.tip': { en: 'Sign out of this session', fr: 'Terminer cette session' },
  /* GROUP C OF `R8.3`'s STRING TRANCHES (2026-11-07, `docs/P8-PLAN.md` section 21's group list, run on the owner's
     word of this stop): THE EIGHT DIALOGS AND THE SENTENCES THEIR OPENERS SPEAK. 31 rows in five families -- the
     eight dialog HEADINGS, the three labels their inputs carry, the sentences a dialog shows before any button is
     pressed, the eight refusals its opener raises through `alert(...)`, and the unsaved-changes guard. TWO OF THIS
     ROW's OWN RULINGS LAND IN THIS COMMIT WITH THESE ROWS. `R2`: `.copy` becomes the third key suffix, because an
     alert, a refusal, a confirm question and a placeholder are neither a label nor a tooltip. `R3`: `Cancel` and
     `Confirm` stay THIS APP'S OWN WORDS rather than Quasar's live pack, which answers `cancel: 'Annuler'`,
     `close: 'Fermer'` and `ok: 'OK'` and has NO WORD FOR `Confirm` at all. A sentence several files speak is ONE
     row here, the way the census counts it: `alert.titleEmpty.copy` answers three owners, `common.button.cancel.label`
     answers nine call sites. What is NOT in this family is named rather than left to be found: `Close` belongs to the
     dialogs of groups A, B and E and is owed to the first of them that moves it; `HelpPage.vue` stays out by ruling;
     Vditor's own toolbar words are stage D, not a row. */

  // The eight dialog HEADINGS, and the labels their inputs carry. `common.title.label` is ONE row shared by the New
  // node input and the New note input -- and it is the same word the notes table column asks, which group B owns.
  'dialog.node.new.label': { en: 'New Node', fr: 'Nouveau nœud' },
  'dialog.node.rename.label': { en: 'Rename Node', fr: 'Renommer un nœud' },
  'dialog.node.delete.label': { en: 'Delete Node', fr: 'Supprimer un nœud' },
  'dialog.folder.move.label': { en: 'Move Folder', fr: 'Déplacer un dossier' },
  'dialog.note.new.label': { en: 'New Note', fr: 'Nouvelle note' },
  'dialog.note.rename.label': { en: 'Rename Note', fr: 'Renommer une note' },
  'dialog.note.delete.label': { en: 'Delete Note', fr: 'Supprimer une note' },
  'dialog.note.move.label': { en: 'Move Note', fr: 'Déplacer une note' },
  'common.title.label': { en: 'Title', fr: 'Titre' },
  'dialog.input.newName.label': { en: 'New Name', fr: 'Nouveau nom' },
  'dialog.input.newTitle.label': { en: 'New Title', fr: 'Nouveau titre' },

  // What a dialog ASKS on the screen, before any button is pressed.
  'dialog.node.newParent.copy': {
    en: 'Pick the folder this new folder should live in - or none, which makes it a root.',
    fr: 'Choisissez le dossier où doit se trouver ce nouveau dossier - ou aucun, ce qui en fait une racine.',
  },
  'dialog.note.newParent.copy': {
    en: 'Pick the folder this note should live in.',
    fr: 'Choisissez le dossier où doit se trouver cette note.',
  },
  'dialog.folder.moveTarget.copy': {
    en: 'Please select the folder to move this folder into.',
    fr: 'Veuillez choisir le dossier dans lequel déplacer ce dossier.',
  },
  'dialog.note.moveTarget.copy': {
    en: 'Please select the Node where you want to move this note.',
    fr: 'Veuillez choisir le nœud où vous voulez déplacer cette note.',
  },
  'dialog.node.deleteAsk.copy': {
    en: 'Are you sure you want to delete this node?',
    fr: 'Voulez-vous vraiment supprimer ce nœud ?',
  },
  'dialog.note.deleteAsk.copy': {
    en: 'Are you sure you want to delete this note?',
    fr: 'Voulez-vous vraiment supprimer cette note ?',
  },
  'dialog.delete.undoLater.copy': { en: 'You can undo this later.', fr: 'Vous pourrez annuler cela plus tard.' },

  // The pair EVERY one of the eight dialogs offers, and the pair the unsaved-changes guard offers too.
  'common.button.cancel.label': { en: 'Cancel', fr: 'Annuler' },
  'common.button.confirm.label': { en: 'Confirm', fr: 'Confirmer' },

  // The refusals and empty-field sentences the dialog OPENERS raise through `alert(...)`. Shared rows are named here
  // rather than duplicated: `alert.titleEmpty.copy` is the sentence the New note, the Rename note and the Rename node
  // owners all three raise, and the two deleted-folder refusals are the same rule said about a note and about a folder.
  'alert.titleEmpty.copy': { en: 'The title cannot be empty!', fr: 'Le titre ne peut pas être vide !' },
  'alert.nameEmpty.copy': { en: 'The name cannot be empty!', fr: 'Le nom ne peut pas être vide !' },
  'alert.noteParentMissing.copy': {
    en: 'Please select the folder this note should live in !',
    fr: 'Veuillez choisir le dossier où doit se trouver cette note !',
  },
  'alert.noteParentDeleted.copy': {
    en: 'This folder is deleted and cannot hold a new note: restore it, or choose another one.',
    fr: 'Ce dossier est supprimé et ne peut pas contenir de nouvelle note : restaurez-le, ou choisissez-en un autre.',
  },
  'alert.folderParentDeleted.copy': {
    en: 'This folder is deleted and cannot hold a new folder: restore it, or choose another one.',
    fr: 'Ce dossier est supprimé et ne peut pas contenir de nouveau dossier : restaurez-le, ou choisissez-en un autre.',
  },
  'alert.rootNodeUndeletable.copy': {
    en: 'The root node cannot be deleted: the tree needs a root.',
    fr: "Le nœud racine ne peut pas être supprimé : l'arborescence a besoin d'une racine.",
  },
  'alert.moveNoteTargetMissing.copy': {
    en: 'Please select a node on which to move !',
    fr: 'Veuillez choisir un nœud vers lequel déplacer !',
  },
  'alert.moveFolderTargetMissing.copy': {
    en: 'Please select a folder to move into !',
    fr: 'Veuillez choisir un dossier dans lequel déplacer !',
  },

  // The unsaved-changes guard: one dialog, three strings, asked by every route that can throw away work in progress.
  'dialog.unsaved.title.label': { en: 'Unsaved Changes', fr: 'Modifications non enregistrées' },
  'dialog.unsaved.ask.copy': {
    en: 'You have unsaved changes. Do you want to discard them?',
    fr: 'Vous avez des modifications non enregistrées. Voulez-vous les abandonner ?',
  },
  'dialog.unsaved.discard.label': { en: 'Discard', fr: 'Abandonner' },

  /* THE REST OF THE DIALOGS (2026-11-07, the owner's word "The dialogs are not done, do it"): the eight dialog
     components group C did NOT reach -- `AboutDialog`, `PropertiesDialog`, `NetworkErrorDialog`, `NotAuthorizedDialog`,
     `RestoreRefusalDialog`, `AttachmentDialog`, `HistoryDialog` and `HistoryDiffPane`. 35 rows. Three of them exist to
     be SHARED, and they are named here rather than written once per file: `common.button.close.label` is the button of
     SIX dialogs (`About`, `Properties`, `NetworkError`, `RestoreRefusal`, `Attachment`, `History`), `common.yes.label`
     and `common.no.label` are the `Attachment` table's chip, `common.history.label` is that table's own window heading.
     THREE SENTENCES this tranche moved were INVISIBLE to the scratch census `docs/P8-PLAN.md` section 21 names, because
     its text-node rule stops at 220 characters and at any `{{ }}`: `NotAuthorizedDialog`'s paragraph, `AboutDialog`'s
     `User:` line and the `HistoryDiffPane` header's fixed words. They are moved too, and the blind spot is named in
     the ledger rather than left to the next hand. `AboutDialog`'s sentence carried `<strong>NoteNode</strong>` inside
     it; a sentence cannot be half-translated, so the whole sentence is one row now and the bold on the app name is
     gone -- the name still heads the dialog in `dialog.about.title.label`. */

  // Shared by more than one dialog, so the word is asked once from here.
  'common.button.close.label': { en: 'Close', fr: 'Fermer' },
  'common.button.restore.label': { en: 'Restore', fr: 'Restaurer' },
  'common.button.diff.label': { en: 'Diff', fr: 'Différence' },
  'common.button.insert.label': { en: 'Insert', fr: 'Insérer' },
  'common.button.logout.label': { en: 'Log out', fr: 'Se déconnecter' },
  'common.history.label': { en: 'History', fr: 'Historique' },
  'common.name.label': { en: 'Name', fr: 'Nom' },
  'common.yes.label': { en: 'Yes', fr: 'Oui' },
  'common.no.label': { en: 'No', fr: 'Non' },
  'common.refusal.notAuthorized.copy': { en: 'Not authorized', fr: 'Non autorisé' },

  // The `Properties` dialog: its heading names the kind of row it was asked about, and its six lines are labelled.
  'dialog.properties.noteTitle.label': { en: 'Note properties', fr: 'Propriétés de la note' },
  'dialog.properties.folderTitle.label': { en: 'Folder properties', fr: 'Propriétés du dossier' },
  'dialog.properties.identifier.label': { en: 'Identifier', fr: 'Identifiant' },
  'dialog.properties.state.label': { en: 'State', fr: 'État' },
  'dialog.properties.created.label': { en: 'Created', fr: 'Créé' },
  'dialog.properties.revision.label': { en: 'Write counter', fr: "Compteur d'écriture" },
  'dialog.properties.lastChanged.label': { en: 'Last changed', fr: 'Dernière modification' },

  // The two frames `NetworkErrorDialog` draws: one for a request that got no answer, one for a refusal it did get.
  'dialog.networkError.title.label': { en: 'Network Error', fr: 'Erreur réseau' },
  'dialog.networkError.refused.label': { en: 'Refused', fr: 'Refusé' },
  'dialog.networkError.body.copy': { en: 'A network error occurred', fr: 'Une erreur réseau est survenue' },
  'dialog.networkError.messageLabel.label': { en: 'Error Message:', fr: "Message d'erreur :" },

  // The permission refusal: a heading, the paragraph that explains the two ways out, and the two buttons.
  'dialog.permission.body.copy': {
    en: 'You are signed in, but this application turns away every address for a signed-in caller whose login does not carry the role it gates on. Nothing you asked for was done. The two buttons below are the ways out of this screen: end the session, or sign in again.',
    fr: 'Vous êtes connecté, mais cette application écarte chaque adresse pour un appelant connecté dont la connexion ne porte pas le rôle exigé. Rien de ce que vous avez demandé a été fait. Les deux boutons ci-dessous sont les deux sorties de cet écran : terminer la session, ou se connecter de nouveau.',
  },
  'dialog.permission.loginAgain.label': { en: 'Log in again', fr: 'Se reconnecter' },

  'dialog.restore.refusal.copy': { en: 'Restore refused', fr: 'Restauration refusée' },

  // The attachments dialog: its heading, the two words its chip answers, and the button that changes WHAT is listed.
  'dialog.attachments.title.label': { en: 'Attachments and Uploads', fr: 'Pièces jointes et envois' },
  'dialog.attachments.scopeAll.label': { en: 'All attachments', fr: 'Toutes les pièces jointes' },
  'dialog.attachments.scopeNote.label': { en: 'This note', fr: 'Cette note' },

  // The `About` dialog. Four of these are data the application states about itself, and they are rows too: a French
  // reader reads `Version :` and `Créée par :` as easily as an English one reads the other spelling.
  'dialog.about.title.label': { en: 'About NoteNode', fr: 'À propos de NoteNode' },
  'dialog.about.user.label': { en: 'User:', fr: 'Utilisateur :' },
  'dialog.about.body.copy': {
    en: 'NoteNode is an advanced note-taking application.',
    fr: 'NoteNode est une application avancée de prise de notes.',
  },
  'dialog.about.version.label': { en: 'Version: 0.0.0', fr: 'Version : 0.0.0' },
  'dialog.about.author.label': { en: 'Created by: Julien BOUCARON', fr: 'Créée par : Julien BOUCARON' },

  // The diff pane inside the History dialog: its close button, and the fixed words around the two moments it names.
  'dialog.diff.close.label': { en: 'Close diff', fr: 'Fermer la comparaison' },
  'dialog.diff.header.copy': {
    en: 'History diff, older saved version first: saved',
    fr: "Comparaison des versions, la plus ancienne d'abord : enregistrée",
  },
  'dialog.diff.savedWord.label': { en: 'saved', fr: 'enregistrée' },
} satisfies Record<string, { en: string; fr: string }>;

/** Every string this dictionary answers, as a type. A caller cannot ask for a key that is not here (vue-tsc
 *  refuses it), and a row cannot be written in one language only (the `satisfies` above refuses it). */
export type MessageKey = keyof typeof MESSAGES;

/** The same list, at runtime, in the order the table writes it -- for a test that wants to ask EVERY key rather
 *  than the handful a reviewer would pick. */
export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

/** The string the application shows for this key, in the language the application is in. Read at CALL time for
 *  the same reason `src/flags.ts` and `./locale.ts` read at call time: a value a test cannot move is a value
 *  nobody verifies, and a read a Vue render can see is what re-draws a screen when the language changes.
 *  The `??` is a net, not a design: `MESSAGES` cannot answer `undefined` today -- `AppLocale` is `en` / `fr` and
 *  every row carries both -- and if a third locale is ever added, this line falls back to the named default
 *  instead of rendering `undefined` on a screen. */
export function msg(key: MessageKey): string {
  const row = MESSAGES[key];
  const locale: AppLocale = currentAppLocale();
  return row[locale] ?? row[APP_LOCALE_DEFAULT];
}
