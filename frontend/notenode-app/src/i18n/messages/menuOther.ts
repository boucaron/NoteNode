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

export const menuOther = {
  'menu.edit.cutNote.label': {
    en: 'Cut Note',
    fr: 'Couper la note',
    de: 'Notiz ausschneiden',
    es: 'Cortar nota',
    pt: 'Recortar nota',
    zh: '剪切笔记',
    ru: 'Вырезать заметку',
    ja: 'ノートを切り取り',
    ko: '노트 잘라내기',
  },
  'menu.edit.cutNote.tip': {
    en: 'Cut a note (Alt+X) - not implemented yet',
    fr: 'Couper une note (Alt+X) - pas encore implémenté',
    de: 'Eine Notiz ausschneiden (Alt+X) - noch nicht implementiert',
    es: 'Cortar una nota (Alt+X) - todavía no implementado',
    pt: 'Recortar uma nota (Alt+X) - ainda não implementado',
    zh: '剪切一个笔记 (Alt+X) - 尚未实现',
    ru: 'Вырезать заметку (Alt+X) - пока не реализовано',
    ja: 'ノートを切り取り (Alt+X) - まだ未実装',
    ko: '노트 잘라내기 (Alt+X) - 아직 구현되지 않음',
  },
  'menu.edit.copyNote.label': {
    en: 'Copy Note',
    fr: 'Copier la note',
    de: 'Notiz kopieren',
    es: 'Copiar nota',
    pt: 'Copiar nota',
    zh: '复制笔记',
    ru: 'Копировать заметку',
    ja: 'ノートをコピー',
    ko: '노트 복사',
  },
  'menu.edit.copyNote.tip': {
    en: 'Copy a note (Alt+C) - not implemented yet',
    fr: 'Copier une note (Alt+C) - pas encore implémenté',
    de: 'Eine Notiz kopieren (Alt+C) - noch nicht implementiert',
    es: 'Copiar una nota (Alt+C) - todavía no implementado',
    pt: 'Copiar uma nota (Alt+C) - ainda não implementado',
    zh: '复制一个笔记 (Alt+C) - 尚未实现',
    ru: 'Копировать заметку (Alt+C) - пока не реализовано',
    ja: 'ノートをコピー (Alt+C) - まだ未実装',
    ko: '노트 복사 (Alt+C) - 아직 구현되지 않음',
  },
  'menu.edit.pasteNote.label': {
    en: 'Paste Note',
    fr: 'Coller la note',
    de: 'Notiz einfügen',
    es: 'Pegar nota',
    pt: 'Colar nota',
    zh: '粘贴笔记',
    ru: 'Вставить заметку',
    ja: 'ノートを貼り付け',
    ko: '노트 붙여넣기',
  },
  'menu.edit.pasteNote.tip': {
    en: 'Paste a note (Alt+V) - not implemented yet',
    fr: 'Coller une note (Alt+V) - pas encore implémenté',
    de: 'Eine Notiz einfügen (Alt+V) - noch nicht implementiert',
    es: 'Pegar una nota (Alt+V) - todavía no implementado',
    pt: 'Colar uma nota (Alt+V) - ainda não implementado',
    zh: '粘贴一个笔记 (Alt+V) - 尚未实现',
    ru: 'Вставить заметку (Alt+V) - пока не реализовано',
    ja: 'ノートを貼り付け (Alt+V) - まだ未実装',
    ko: '노트 붙여넣기 (Alt+V) - 아직 구현되지 않음',
  },
  'menu.help.documentation.label': {
    en: 'Documentation',
    fr: 'Documentation',
    de: 'Dokumentation',
    es: 'Documentación',
    pt: 'Documentação',
    zh: '文档',
    ru: 'Документация',
    ja: 'ドキュメント',
    ko: '문서',
  },
  'menu.help.documentation.tip': {
    en: 'Open Documentation',
    fr: 'Ouvrir la documentation',
    de: 'Dokumentation öffnen',
    es: 'Abrir la documentación',
    pt: 'Abrir a documentação',
    zh: '打开文档',
    ru: 'Открыть документацию',
    ja: 'ドキュメントを開く',
    ko: '문서 열기',
  },
  'menu.help.about.label': {
    en: 'About',
    fr: 'À propos',
    de: 'Über',
    es: 'Acerca de',
    pt: 'Sobre',
    zh: '关于',
    ru: 'О программе',
    ja: '概要',
    ko: '개요',
  },
  'menu.help.about.tip': {
    en: 'About the application',
    fr: "À propos de l'application",
    de: 'Über die Anwendung',
    es: 'Acerca de la aplicación',
    pt: 'Sobre a aplicação',
    zh: '关于本应用',
    ru: 'О приложении',
    ja: 'このアプリケーションについて',
    ko: '이 애플리케이션에 대해',
  },

  'menu.session.logout.label': {
    en: 'Log out',
    fr: 'Se déconnecter',
    de: 'Abmelden',
    es: 'Cerrar sesión',
    pt: 'Sair',
    zh: '退出登录',
    ru: 'Выйти',
    ja: 'ログアウト',
    ko: '로그아웃',
  },
  'menu.session.logout.tip': {
    en: 'Sign out of this session',
    fr: 'Terminer cette session',
    de: 'Diese Sitzung beenden',
    es: 'Cerrar esta sesión',
    pt: 'Sair desta sessão',
    zh: '结束此会话',
    ru: 'Выйти из этой сессии',
    ja: 'このセッションからサインアウト',
    ko: '이 세션에서 로그아웃',
  },
} satisfies Record<string, MessageRow>;
