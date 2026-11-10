/**
 *  17 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const dialogNetworkError = {
  // The two frames `NetworkErrorDialog` draws: one for a request that got no answer, one for a refusal it did get.
  'dialog.networkError.title.label': {
    en: 'Network Error',
    fr: 'Erreur réseau',
    de: 'Netzwerkfehler',
    es: 'Error de red',
    pt: 'Erro de rede',
    zh: '网络错误',
    ru: 'Сетевая ошибка',
    ja: 'ネットワークエラー',
    ko: '네트워크 오류',
  },
  'dialog.networkError.refused.label': {
    en: 'Refused',
    fr: 'Refusé',
    de: 'Abgelehnt',
    es: 'Rechazado',
    pt: 'Recusado',
    zh: '被拒绝',
    ru: 'Отказано',
    ja: '拒否',
    ko: '거부됨',
  },
  'dialog.networkError.body.copy': {
    en: 'A network error occurred',
    fr: 'Une erreur réseau est survenue',
    de: 'Ein Netzwerkfehler ist aufgetreten',
    es: 'Se produjo un error de red',
    pt: 'Ocorreu um erro de rede',
    zh: '发生网络错误',
    ru: 'Произошла сетевая ошибка',
    ja: 'ネットワークエラーが発生しました',
    ko: '네트워크 오류가 발생했습니다',
  },
  'dialog.networkError.messageLabel.label': {
    en: 'Error Message:',
    fr: "Message d'erreur :",
    de: 'Fehlermeldung:',
    es: 'Mensaje de error:',
    pt: 'Mensagem de erro:',
    zh: '错误消息：',
    ru: 'Сообщение ошибки:',
    ja: 'エラーメッセージ:',
    ko: '오류 메시지:',
  },

  /* GROUP D's LEFTOVER SENTENCE, KEYED 2026-11-07 (the owner's word "Yes all of it", answering the ask this hand put).
     The sentence the header above names as group D's leftover becomes TWO rows, cut at the two values it interpolates --
     the same shape `history.folder.noneIsRootStart.copy` and `history.diff.countNewer.copy` already use. The cut is the
     point: a request address is not a word to translate and `error` is the text the request library wrote, so BOTH values
     stand unchanged in all three languages and only the words around them follow the locale. SIX call sites in FIVE files
     ask the pair: `features/editor/useMarkdownEditor.ts`, `features/history/useFolderHistoryPanel.ts`,
     `features/history/useHistoryPanel.ts`, `features/note/useNoteConfirmHandlers.ts` and
     `features/note/useNoteRenameAndMoveDialogs.ts` (twice). NAMED HERE AND NOT MOVED, because they are findings and not
     this row's job: `features/browse/useBrowseTreeWiring.ts` spells the same idea its own way (`URL = ..., error = ...`
     and `Failed to load notes for node ...`), and eleven further sentences a user is shown sit in files that write them
     with backticks -- the scratch census reads single-quoted strings only, so it never saw any of them. */
  'dialog.networkError.urlStart.copy': {
    en: 'URL was = ',
    fr: "L'URL était = ",
    de: 'URL war = ',
    es: 'La URL era = ',
    pt: 'URL era = ',
    zh: 'URL 为 = ',
    ru: 'URL был = ',
    ja: 'URL は = ',
    ko: 'URL은 = ',
  },
  'dialog.networkError.errorWord.copy': {
    en: ' error = ',
    fr: ' erreur = ',
    de: ' Fehler = ',
    es: ' error = ',
    pt: ' erro = ',
    zh: ' 错误 = ',
    ru: ' ошибка = ',
    ja: ' エラー = ',
    ko: ' 오류 = ',
  },
  'dialog.networkError.urlEqual.copy': {
    en: 'URL = ',
    fr: 'URL = ',
    de: 'URL = ',
    es: 'URL = ',
    pt: 'URL = ',
    zh: 'URL = ',
    ru: 'URL = ',
    ja: 'URL = ',
    ko: 'URL = ',
  },
  'dialog.networkError.errorComma.copy': {
    en: ', error = ',
    fr: ', erreur = ',
    de: ', Fehler = ',
    es: ', error = ',
    pt: ', erro = ',
    zh: '，错误 = ',
    ru: ', ошибка = ',
    ja: '、エラー = ',
    ko: ', 오류 = ',
  },
  'dialog.networkError.createNodeFailed.copy': {
    en: 'Failed to create node',
    fr: 'Échec de la création du nœud',
    de: 'Erstellen des Knotens fehlgeschlagen',
    es: 'No se pudo crear el nodo',
    pt: 'Falha ao criar o nó',
    zh: '创建节点失败',
    ru: 'Не удалось создать узел',
    ja: 'ノードを作成できませんでした',
    ko: '노드를 만들지 못했습니다',
  },
  'dialog.networkError.renameNodeFailedPrefix.copy': {
    en: 'Failed to rename node (id=',
    fr: 'Échec du renommage du nœud (id=',
    de: 'Umbenennen des Knotens fehlgeschlagen (id=',
    es: 'No se pudo renombrar el nodo (id=',
    pt: 'Falha ao renomear o nó (id=',
    zh: '重命名节点失败 (id=',
    ru: 'Не удалось переименовать узел (id=',
    ja: 'ノードの名前を変更できませんでした (id=',
    ko: '노드 이름 변경 실패 (id=',
  },
  'dialog.networkError.deleteNodeWord.copy': {
    en: 'Error deleting node: ',
    fr: 'Erreur lors de la suppression du nœud : ',
    de: 'Fehler beim Löschen des Knotens: ',
    es: 'Error al eliminar el nodo: ',
    pt: 'Erro ao excluir o nó: ',
    zh: '删除节点出错： ',
    ru: 'Ошибка удаления узла: ',
    ja: 'ノードの削除でエラー: ',
    ko: '노드 삭제 오류: ',
  },
  'dialog.networkError.deleteNoteFailedPrefix.copy': {
    en: 'Error deleting note (id=',
    fr: 'Erreur lors de la suppression de la note (id=',
    de: 'Fehler beim Löschen der Notiz (id=',
    es: 'Error al eliminar la nota (id=',
    pt: 'Erro ao excluir a nota (id=',
    zh: '删除笔记失败 (id=',
    ru: 'Ошибка удаления заметки (id=',
    ja: 'ノートの削除でエラー (id=',
    ko: '노트 삭제 오류 (id=',
  },
  'dialog.networkError.moveFolderFailedPrefix.copy': {
    en: 'Failed to move folder (id=',
    fr: 'Échec du déplacement du dossier (id=',
    de: 'Verschieben des Ordners fehlgeschlagen (id=',
    es: 'No se pudo mover la carpeta (id=',
    pt: 'Falha ao mover a pasta (id=',
    zh: '移动文件夹失败 (id=',
    ru: 'Не удалось переместить папку (id=',
    ja: 'フォルダを移動できませんでした (id=',
    ko: '폴더 이동 실패 (id=',
  },
  'dialog.networkError.versionRestoreFailedPrefix.copy': {
    en: 'Failed to restore a saved version (id=',
    fr: "Échec de la restauration d'une version enregistrée (id=",
    de: 'Wiederherstellung einer gespeicherten Version fehlgeschlagen (id=',
    es: 'No se pudo restaurar una versión guardada (id=',
    pt: 'Falha ao restaurar uma versão guardada (id=',
    zh: '还原已保存版本失败 (id=',
    ru: 'Не удалось восстановить сохранённую версию (id=',
    ja: '保存済みバージョンを復元できませんでした (id=',
    ko: '저장된 버전 복원 실패 (id=',
  },
  'dialog.networkError.restoreRecordReadFailedPrefix.copy': {
    en: 'Could not read who brought a saved version back (note id=',
    fr: 'Impossible de lire qui a ramené une version enregistrée (id de note=',
    de: 'Konnte nicht lesen, wer eine gespeicherte Version zurückgebracht hat (Notiz id=',
    es: 'No se pudo leer quién devolvió una versión guardada (id de nota=',
    pt: 'Não foi possível ler quem trouxe de volta uma versão guardada (id da nota=',
    zh: '无法读取是谁还原了已保存版本 (note id=',
    ru: 'Не удалось прочитать, кто вернул сохранённую версию (id заметки=',
    ja: '誰が保存済みバージョンを戻したか読めませんでした (note id=',
    ko: '저장된 버전을 누가 되돌렸는지 읽을 수 없습니다 (note id=',
  },
  'dialog.networkError.restoreFolderFailedPrefix.copy': {
    en: 'Failed to restore folder (id=',
    fr: 'Échec de la restauration du dossier (id=',
    de: 'Wiederherstellung des Ordners fehlgeschlagen (id=',
    es: 'No se pudo restaurar la carpeta (id=',
    pt: 'Falha ao restaurar a pasta (id=',
    zh: '还原文件夹失败 (id=',
    ru: 'Не удалось восстановить папку (id=',
    ja: 'フォルダを復元できませんでした (id=',
    ko: '폴더 복원 실패 (id=',
  },
  'dialog.networkError.restoreNoteFailedPrefix.copy': {
    en: 'Failed to restore note (id=',
    fr: 'Échec de la restauration de la note (id=',
    de: 'Wiederherstellung der Notiz fehlgeschlagen (id=',
    es: 'No se pudo restaurar la nota (id=',
    pt: 'Falha ao restaurar a nota (id=',
    zh: '还原笔记失败 (id=',
    ru: 'Не удалось восстановить заметку (id=',
    ja: 'ノートを復元できませんでした (id=',
    ko: '노트 복원 실패 (id=',
  },
} satisfies Record<string, MessageRow>;
