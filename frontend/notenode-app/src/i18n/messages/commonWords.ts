/**
 * 12 keys of the application's own dictionary, moved out of `src/i18n/messages.ts` 2026-11-10 (ASK 124
 * answered "A", `docs/P8-PLAN.md`; the split divides along namespaces). EVERY ROW IS MOVED TEXT, BYTE FOR
 * BYTE -- the owner re-words the words, this file does not. The `satisfies` at the foot is the pin: a row
 * missing a language does not compile. `src/i18n/messages.ts` remains the ONLY entry point; no caller moved.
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
  /* THE HELP PAGE (2026-11-07, the owner's word "Add the translation for the Help/Documentation"): 46 rows,
     superseding section 21's "left in English" ruling for this surface. Sentences are keyed as FRAGMENTS
     between the code samples they carry (`<code>{{ backendUrl }}/check-auth…</code>` etc.); a fragment that
     ends a sentence carries its punctuation in the markup, not the row. NOT TRANSLATED, on purpose: key
     names (`Alt`, `Cmd`, `Ctrl`, `F2`), paths, URLs, fenced fences, the `E = mc^2` sample and the renderer
     keywords (`flowchart, sequence, erDiagram, mindmap, timeline`) -- the EDITOR reads those. Two sentences
     claim things no longer true ("parked in P8" while R8.1 is built and R8.2 half 1 landed): TRANSLATED AS
     WRITTEN; correcting them is a ruling for the owner, named here as a finding. */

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

  // `Live` / `Deleted` are the tree's and the notes table's words too (`../features/trash/trashLabels.ts`):
  // one row per word, wherever a table prints it, hence the `common.` prefix.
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

  // `../features/changeAttribution/changeLabels.ts` spells these for a row nobody has written, on four
  // surfaces (note list, tree hover, Properties dialog, restore line); the `common.` prefix from the start.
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
  // ONE row, asked by BOTH panels (the census counted 'Show deleted' as a shared word long before this file).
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
