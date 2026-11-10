/**
 *  12 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
 * owner's split posture -- his word, verbatim: "split question: we split when we can and when it makes sense," --
 * and his answer "A" to `docs/P8-PLAN.md` ASK 124, which named THIS seam: the keys are already namespaced, so the
 * file divides along namespaces instead of being cut at an invented line.
 *
 * EVERY ROW BELOW IS MOVED TEXT, BYTE FOR BYTE. Not re-worded, not re-indented, not re-ordered inside itself.
 * The words are the owner's to re-word and this file is not the place that decides them.
 *
 * `MessageRow` is the nine-field shape one row must carry. The `satisfies` at the foot of this file is the same
 * refusal the single table held before the split: a row that forgets a language does not compile, and `msg` can
 * therefore trust a row. `src/i18n/messages.ts` remains the ONLY entry point -- `msg`, `MessageKey` and
 * `MESSAGE_KEYS` keep their addresses, so no caller of this dictionary moved.
 */

import type { MessageRow } from './row';

export const commonWords = {
  'common.title.label': {
    en: 'Title',
    fr: 'Titre',
    de: 'Titel',
    es: 'Título',
    pt: 'Título',
    zh: '标题',
    ru: 'Заголовок',
    ja: 'タイトル',
    ko: '제목',
  },
  'common.history.label': {
    en: 'History',
    fr: 'Historique',
    de: 'Verlauf',
    es: 'Historial',
    pt: 'Histórico',
    zh: '历史',
    ru: 'История',
    ja: '履歴',
    ko: '기록',
  },
  'common.name.label': {
    en: 'Name',
    fr: 'Nom',
    de: 'Name',
    es: 'Nombre',
    pt: 'Nome',
    zh: '名称',
    ru: 'Имя',
    ja: '名前',
    ko: '이름',
  },
  'common.yes.label': { en: 'Yes', fr: 'Oui', de: 'Ja', es: 'Sí', pt: 'Sim', zh: '是', ru: 'Да', ja: 'はい', ko: '예' },
  'common.no.label': {
    en: 'No',
    fr: 'Non',
    de: 'Nein',
    es: 'No',
    pt: 'Não',
    zh: '否',
    ru: 'Нет',
    ja: 'いいえ',
    ko: '아니오',
  },
  'common.refusal.notAuthorized.copy': {
    en: 'Not authorized',
    fr: 'Non autorisé',
    de: 'Nicht berechtigt',
    es: 'No autorizado',
    pt: 'Não autorizado',
    zh: '未授权',
    ru: 'Не авторизовано',
    ja: '認証されていません',
    ko: '권한이 없습니다',
  },
  /* THE HELP PAGE (2026-11-07, the owner's word "Add the translation for the Help/Documentation"): `views/HelpPage.vue`
     moves in, and with it the census group section 21 named F "RULED OUT (documentation, the owner's ruling)". His word
     of this day supersedes his word of 2026-11-07 ("(b) documentation, left in English") for this one surface; the
     older ruling stands as written in `docs/P8-PLAN.md` section 21 and is corrected there only by him. 46 rows.
     WHAT THIS PAGE NEEDS THAT A DIALOG DID NOT: its sentences are BROKEN by the code samples they carry --
     `<code>{{ backendUrl }}/check-auth?redirect=…</code>`, `<code>302 -> /oauth2/…</code>`, `<code>Alt</code>`,
     `<code>dist/js/graphviz/viz.js</code>`, `<code>docs/MASTER_PLAN.md</code>`, `<code>E = mc^2</code>` -- so a sentence
     is keyed as the FRAGMENTS between those tokens, and a fragment that is a whole sentence's tail carries its own
     punctuation in the markup rather than in the row. This is the shape the scratch census names "concatenated across
     lines and counted once or missed"; here it is counted on purpose. WHAT STAYS UNASKED, on purpose: the key names
     (`Alt`, `Cmd`, `Ctrl`, `F2`), the paths, the URL, the fenced fences a reader types, the sample `E = mc^2` and the
     renderer keywords `flowchart, sequence, erDiagram, mindmap, timeline` -- those are words the EDITOR reads, and
     translating them would stop the examples working. Two sentences state things that are no longer true of this
     application ('history diff view -- parked in P8' while `R8.1` is built and 901 closed; 'Export / import ... parked
     in P8' while `R8.2` half 1 is landed). They are TRANSLATED AS WRITTEN, not silently restated: whether the page's
     product claims are corrected is a ruling for the owner, named here as a finding. */

  // One word used twice on this page, in the two caption sentences under the shortcuts table.
  'common.word.and.copy': {
    en: 'and',
    fr: 'et',
    de: 'und',
    es: 'y',
    pt: 'e',
    zh: '和',
    ru: 'и',
    ja: 'と',
    ko: '그리고',
  },

  // The two words a saved row's `active` flag prints, and the line that says which moment either word speaks about.
  // `Live` and `Deleted` are the tree's and the notes table's words too (`../features/trash/trashLabels.ts`), so they
  // carry the `common.` prefix: one row for one word, wherever a table prints it.
  'common.state.live.label': {
    en: 'Live',
    fr: 'En ligne',
    de: 'Live',
    es: 'En línea',
    pt: 'Em linha',
    zh: '在用',
    ru: 'Живое',
    ja: '有効',
    ko: '사용 중',
  },
  'common.state.deleted.label': {
    en: 'Deleted',
    fr: 'Supprimé',
    de: 'Gelöscht',
    es: 'Eliminado',
    pt: 'Excluído',
    zh: '已删除',
    ru: 'Удалено',
    ja: '削除済み',
    ko: '삭제됨',
  },

  // The two words `../features/changeAttribution/changeLabels.ts` spells for a row nobody has ever written. That file
  // is ONE spelling for four surfaces (the note list, the tree's hover text, the `Properties` dialog, this dialog's
  // restore line), so these two rows carry the `common.` prefix from the start.
  'common.change.noAuthor.label': {
    en: 'nobody',
    fr: 'personne',
    de: 'niemand',
    es: 'nadie',
    pt: 'ninguém',
    zh: '无人',
    ru: 'никто',
    ja: '誰も',
    ko: '아무도',
  },
  'common.change.noMoment.label': {
    en: 'never',
    fr: 'jamais',
    de: 'nie',
    es: 'nunca',
    pt: 'nunca',
    zh: '从未',
    ru: 'никогда',
    ja: '一度も',
    ko: '한 번도',
  },
  // ONE row, asked by BOTH panels -- the census counted 'Show deleted' as a word two files share long before this commit.
  'common.tick.showDeleted.label': {
    en: 'Show deleted',
    fr: 'Afficher les supprimés',
    de: 'Gelöschte anzeigen',
    es: 'Mostrar eliminados',
    pt: 'Mostrar excluídos',
    zh: '显示已删除',
    ru: 'Показать удалённые',
    ja: '削除済みを表示',
    ko: '삭제된 항목 표시',
  },
} satisfies Record<string, MessageRow>;
