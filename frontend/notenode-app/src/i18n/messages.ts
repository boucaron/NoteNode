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
