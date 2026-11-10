/**
 *   6 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const menuGroup = {
  'menu.group.node.label': {
    en: 'Node',
    fr: 'Noeud',
    de: 'Knoten',
    es: 'Nodo',
    pt: 'Nodo',
    zh: '节点',
    ru: 'Узел',
    ja: 'ノード',
    ko: '노드',
  },
  'menu.group.note.label': {
    en: 'Note',
    fr: 'Note',
    de: 'Notiz',
    es: 'Nota',
    pt: 'Nota',
    zh: '笔记',
    ru: 'Заметка',
    ja: 'ノート',
    ko: '노트',
  },
  'menu.group.edit.label': {
    en: 'Edit',
    fr: 'Édition',
    de: 'Bearbeiten',
    es: 'Editar',
    pt: 'Editar',
    zh: '编辑',
    ru: 'Правка',
    ja: '編集',
    ko: '편집',
  },
  'menu.group.view.label': {
    en: 'View',
    fr: 'Affichage',
    de: 'Ansicht',
    es: 'Vista',
    pt: 'Exibir',
    zh: '视图',
    ru: 'Вид',
    ja: '表示',
    ko: '보기',
  },
  'menu.group.help.label': {
    en: 'Help',
    fr: 'Aide',
    de: 'Hilfe',
    es: 'Ayuda',
    pt: 'Ajuda',
    zh: '帮助',
    ru: 'Справка',
    ja: 'ヘルプ',
    ko: '도움말',
  },
  'menu.group.session.label': {
    en: 'Session',
    fr: 'Session',
    de: 'Sitzung',
    es: 'Sesión',
    pt: 'Sessão',
    zh: '会话',
    ru: 'Сессия',
    ja: 'セッション',
    ko: '세션',
  },
} satisfies Record<string, MessageRow>;
