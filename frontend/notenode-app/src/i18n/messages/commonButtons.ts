/**
 *   7 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const commonButtons = {
  // The pair EVERY one of the eight dialogs offers, and the pair the unsaved-changes guard offers too.
  'common.button.cancel.label': {
    en: 'Cancel',
    fr: 'Annuler',
    de: 'Abbrechen',
    es: 'Cancelar',
    pt: 'Cancelar',
    zh: '取消',
    ru: 'Отмена',
    ja: 'キャンセル',
    ko: '취소',
  },
  'common.button.confirm.label': {
    en: 'Confirm',
    fr: 'Confirmer',
    de: 'Bestätigen',
    es: 'Confirmar',
    pt: 'Confirmar',
    zh: '确认',
    ru: 'Подтвердить',
    ja: '確定',
    ko: '확인',
  },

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
  'common.button.close.label': {
    en: 'Close',
    fr: 'Fermer',
    de: 'Schließen',
    es: 'Cerrar',
    pt: 'Fechar',
    zh: '关闭',
    ru: 'Закрыть',
    ja: '閉じる',
    ko: '닫기',
  },
  'common.button.restore.label': {
    en: 'Restore',
    fr: 'Restaurer',
    de: 'Wiederherstellen',
    es: 'Restaurar',
    pt: 'Restaurar',
    zh: '还原',
    ru: 'Восстановить',
    ja: '復元',
    ko: '복원',
  },
  'common.button.diff.label': {
    en: 'Diff',
    fr: 'Différence',
    de: 'Unterschied',
    es: 'Diferencia',
    pt: 'Diff',
    zh: '差异',
    ru: 'Различие',
    ja: '差分',
    ko: '차이',
  },
  'common.button.insert.label': {
    en: 'Insert',
    fr: 'Insérer',
    de: 'Einfügen',
    es: 'Insertar',
    pt: 'Inserir',
    zh: '插入',
    ru: 'Вставить',
    ja: '挿入',
    ko: '삽입',
  },
  'common.button.logout.label': {
    en: 'Log out',
    fr: 'Se déconnecter',
    de: 'Abmelden',
    es: 'Cerrar sesión',
    pt: 'Terminar sessão',
    zh: '退出登录',
    ru: 'Выйти',
    ja: 'ログアウト',
    ko: '로그아웃',
  },
} satisfies Record<string, MessageRow>;
