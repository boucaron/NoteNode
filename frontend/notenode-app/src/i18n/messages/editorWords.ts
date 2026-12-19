/**
 *   9 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const editorWords = {
  // The two words this application writes on its own toolbar buttons. A `tip` is Vditor's hover word, and Vditor fixes
  // the language of an instance when it is BUILT -- so these two rows change when the instance is rebuilt, not when a
  // language is pressed. That is the wall `R4` names, and it is named here rather than pretended away.
  'editor.toolbar.save.tip': {
    en: 'Save',
    fr: 'Enregistrer',
    de: 'Speichern',
    es: 'Guardar',
    pt: 'Salvar',
    zh: '保存',
    ru: 'Сохранить',
    ja: '保存',
    ko: '저장',
  },
  'editor.toolbar.attachments.tip': {
    en: 'List Attachments',
    fr: 'Lister les pièces jointes',
    de: 'Anhänge auflisten',
    es: 'Listar adjuntos',
    pt: 'Listar anexos',
    zh: '列出附件',
    ru: 'Список вложений',
    ja: '添付の一覧',
    ko: '첨부 목록',
  },

  // What an upload answers with, in a Quasar `Notify`.
  'editor.upload.duplicate.copy': {
    en: 'File already exists, using existing entry',
    fr: "Le fichier existe déjà, l'entrée existante est utilisée",
    de: 'Die Datei existiert bereits, der vorhandene Eintrag wird verwendet',
    es: 'El archivo ya existe, se usa la entrada existente',
    pt: 'O arquivo já existe, usando a entrada existente',
    zh: '文件已存在，使用已有条目',
    ru: 'Файл уже существует, используется существующая запись',
    ja: 'ファイルは既に存在します、既存のレコードを使います',
    ko: '파일이 이미 존재합니다, 기존 항목을 사용합니다',
  },
  'editor.upload.saved.copy': {
    en: 'Upload saved successfully!',
    fr: 'Envoi enregistré avec succès !',
    de: 'Upload erfolgreich gespeichert!',
    es: '¡Envío guardado correctamente!',
    pt: 'Envio salvo com sucesso!',
    zh: '上传已成功保存！',
    ru: 'Загрузка успешно сохранена!',
    ja: 'アップロードは正常に保存されました!',
    ko: '업로드가 저장되었습니다!',
  },

  // The editor's own four sentences: the two a save answers with, and the two refusals -- a row with no identifier, and
  // a row the delete marked. The refusal pair used to be exported consts of `./noteReadOnly.ts`, frozen at import time;
  // they are asked at the two places that show them, and `./noteReadOnly.ts` keeps the RULE while this file keeps the
  // WORDS, which is named in that file's own new paragraph.
  'editor.note.saved.copy': {
    en: 'Note saved successfully!',
    fr: 'Note enregistrée avec succès !',
    de: 'Notiz erfolgreich gespeichert!',
    es: '¡Nota guardada correctamente!',
    pt: 'Nota salva com sucesso!',
    zh: '笔记已成功保存！',
    ru: 'Заметка успешно сохранена!',
    ja: 'ノートは正常に保存されました!',
    ko: '노트가 저장되었습니다!',
  },
  'editor.save.failed.copy': {
    en: 'An error occurred while saving.',
    fr: "Une erreur est survenue pendant l'enregistrement.",
    de: 'Beim Speichern ist ein Fehler aufgetreten.',
    es: 'Se produjo un error al guardar.',
    pt: 'Ocorreu um erro ao salvar.',
    zh: '保存时发生错误。',
    ru: 'При сохранении произошла ошибка.',
    ja: '保存中にエラーが発生しました。',
    ko: '저장 중에 오류가 발생했습니다.',
  },
  'editor.noIdentifier.copy': {
    en: 'This note has no identifier - there is no note to edit, and nothing was saved.',
    fr: "Cette note n'a pas d'identifiant - il n'y a aucune note à éditer, et rien n'a été enregistré.",
    de: 'Diese Notiz hat keine Kennung - es gibt keine Notiz zu bearbeiten, und nichts wurde gespeichert.',
    es: 'Esta nota no tiene identificador - no hay nota que editar, y no se guardó nada.',
    pt: 'Esta nota não tem identificador - não há nota para editar, e nada foi salvo.',
    zh: '此笔记没有标识符 - 没有可编辑的笔记，也没有保存任何内容。',
    ru: 'У этой заметки нет идентификатора - заметки для правки нет, и ничего не сохранено.',
    ja: 'このノートには識別子がありません - 編集するノートがなく、何も保存されませんでした。',
    ko: '이 노트에는 식별자가 없습니다 - 편집할 노트가 없고, 아무것도 저장되지 않았습니다.',
  },
  'editor.markedNote.save.copy': {
    en: 'This note is deleted - it opens read-only, and nothing typed here can be saved.',
    fr: "Cette note est supprimée - elle s'ouvre en lecture seule, et rien de ce qui y est tapé ne peut être enregistré.",
    de: 'Diese Notiz ist gelöscht - sie wird schreibgeschützt geöffnet, und nichts hier Getipptes kann gespeichert werden.',
    es: 'Esta nota está eliminada - se abre solo en lectura, y nada de lo que se escriba aquí puede guardarse.',
    pt: 'Esta nota está excluída - ela abre somente para leitura, e nada do que for escrito aqui pode ser salvo.',
    zh: '此笔记已删除 - 它以只读方式打开，此处输入的任何内容都无法保存。',
    ru: 'Эта заметка удалена - она открывается только для чтения, и ничего набранного здесь сохранить нельзя.',
    ja: 'このノートは削除されています - 読み取り専用で開き、ここで入力したものは保存できません。',
    ko: '이 노트는 삭제되었습니다 - 읽기 전용으로 열리며 여기에 입력한 것은 저장할 수 없습니다.',
  },
  'editor.markedNote.insert.copy': {
    en: 'This note is deleted - it opens read-only, and nothing can be inserted into it.',
    fr: "Cette note est supprimée - elle s'ouvre en lecture seule, et rien ne peut y être inséré.",
    de: 'Diese Notiz ist gelöscht - sie wird schreibgeschützt geöffnet, und in sie kann nichts eingefügt werden.',
    es: 'Esta nota está eliminada - se abre solo en lectura, y no se puede insertar nada en ella.',
    pt: 'Esta nota está excluída - ela abre somente para leitura, e nada pode ser inserido nela.',
    zh: '此笔记已删除 - 它以只读方式打开，任何内容都无法插入其中。',
    ru: 'Эта заметка удалена - она открывается только для чтения, и в неё ничего нельзя вставить.',
    ja: 'このノートは削除されています - 読み取り専用で開き、何も挿入できません。',
    ko: '이 노트는 삭제되었습니다 - 읽기 전용으로 열리며 아무것도 삽입할 수 없습니다.',
  },

  // THE TRANSFER BUTTON (2026-12-19, the toolbar-button act -- the owner ordered a small editor-toolbar button for
  // the editor -> assistant draft transfer, so it can be checked visibly). THREE rows: the Vditor hover word of the
  // button (the same `.tip` wall the two rows at the top of this file carry -- fixed when the instance is built),
  // and the two `Notify` answers `useMarkdownEditor.ts` fires. The success row is a PREFIX row -- the
  // `browse.tree.notesLoadFailedPrefix.copy` idiom: the toast appends the character count after the colon, so the
  // word stays in the dictionary and the number stays a number.
  'editor.toolbar.transfer.tip': {
    en: 'Send selection to assistant',
    fr: "Envoyer la sélection à l'assistant",
    de: 'Auswahl an Assistent senden',
    es: 'Enviar la selección al asistente',
    pt: 'Enviar a seleção ao assistente',
    zh: '发送选区到助手',
    ru: 'Отправить выделение ассистенту',
    ja: '選択をアシスタントに送信',
    ko: '선택을 어시스턴트에게 보내기',
  },
  'editor.transfer.sent.copy': {
    en: 'Selection sent to assistant: ',
    fr: "Sélection envoyée à l'assistant : ",
    de: 'Auswahl an Assistent gesendet: ',
    es: 'Selección enviada al asistente: ',
    pt: 'Seleção enviada ao assistente: ',
    zh: '选区已发送到助手: ',
    ru: 'Выделение отправлено ассистенту: ',
    ja: '選択をアシスタントに送信しました: ',
    ko: '어시스턴트에게 선택을 보냈습니다: ',
  },
  'editor.transfer.empty.copy': {
    en: 'Nothing selected',
    fr: 'Aucune sélection',
    de: 'Nichts ausgewählt',
    es: 'Nada seleccionado',
    pt: 'Nada selecionado',
    zh: '未选择任何内容',
    ru: 'Ничего не выделено',
    ja: '選択されていません',
    ko: '선택된 항목이 없습니다',
  },
} satisfies Record<string, MessageRow>;
