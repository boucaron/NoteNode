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

export const exportChromeAttachment = {
  // ---------------------------------------------------------------------------------------------
  // GROUP D: THE ATTACHMENT SURFACE, THE UPLOAD NOTICES AND THE EDITOR'S OWN WORDS (2026-11-07, the owner's word
  // "Run the group D" after his report "recheck the attachment dialogs too"). The dialog itself was translated in the
  // group C commit; what was still English sat BEHIND it -- the three headers of the table it shows, the sentence its
  // three failure paths speak, the two hover words this application writes on its OWN Vditor toolbar buttons, the two
  // notices an upload answers with, and the four sentences the editor answers when a write is refused. 12 NEW rows.
  // Two of the asks REUSE rows this file already holds: `history.table.createdDate.label` for the attachments table's
  // 'Created At' and `history.preview.loading.copy` for the editor's `# Loading` -- one word, one row, wherever a table
  // or an instance prints it. `attachment.table.type.label` is the one row where ENGLISH AND FRENCH spell the same word
  // ('Type'), and that is pinned as a fifth key in the "same word in both languages" list rather than hidden.
  'attachment.table.filename.label': {
    en: 'Filename',
    fr: 'Nom du fichier',
    de: 'Dateiname',
    es: 'Nombre del archivo',
    pt: 'Nome do arquivo',
    zh: '文件名',
    ru: 'Имя файла',
    ja: 'ファイル名',
    ko: '파일 이름',
  },
  'attachment.table.type.label': {
    en: 'Type',
    fr: 'Type',
    de: 'Typ',
    es: 'Tipo',
    pt: 'Tipo',
    zh: '类型',
    ru: 'Тип',
    ja: '種類',
    ko: '종류',
  },
  'attachment.load.failed.copy': {
    en: 'Failed to load attachments',
    fr: 'Échec de lecture des pièces jointes',
    de: 'Anhänge konnten nicht geladen werden',
    es: 'No se pudieron leer los adjuntos',
    pt: 'Falha ao ler os anexos',
    zh: '加载附件失败',
    ru: 'Не удалось загрузить вложения',
    ja: '添付を読み込みできませんでした',
    ko: '첨부를 불러오지 못했습니다',
  },
  // The top bar: this application's own name (the SEVENTH same-word key -- a brand, French spells it as English writes it)
  // and the two words its two toggle buttons answer to a pointer and to a screen reader.
  'chrome.brand.label': {
    en: 'NoteNode',
    fr: 'NoteNode',
    de: 'NoteNode',
    es: 'NoteNode',
    pt: 'NoteNode',
    zh: 'NoteNode',
    ru: 'NoteNode',
    ja: 'NoteNode',
    ko: 'NoteNode',
  },
  'chrome.toggleSidebar.label': {
    en: 'Toggle sidebar',
    fr: 'Basculer le panneau latéral',
    de: 'Seitenleiste umschalten',
    es: 'Alternar barra lateral',
    pt: 'Alternar barra lateral',
    zh: '切换侧边栏',
    ru: 'Показать или скрыть боковую панель',
    ja: 'サイドバーの表示切り替え',
    ko: '사이드바 표시 전환',
  },
  'chrome.toggleAssistant.label': {
    en: 'Toggle AI',
    fr: "Basculer l'IA",
    de: 'KI umschalten',
    es: 'Alternar IA',
    pt: 'Alternar IA',
    zh: '切换 AI',
    ru: 'Показать или скрыть AI',
    ja: 'AI の表示切り替え',
    ko: 'AI 표시 전환',
  },

  // ---------------------------------------------------------------------------------------------
  // GROUP E: THE EXPORT REFUSALS AND THE TRASH RE-READ FAILURES (2026-11-07, `R8.3`, the owner's word naming the last
  // whole group of this row's string job). 7 NEW rows asked by FOUR files: `features/export/markdownExport.ts` 1, the TWO
  // refusals of `features/export/treeZipExport.ts`, the two of `features/trash/useReReadAfterMarking.ts` and the two of
  // `features/trash/useTrashPanel.ts`. NONE of them reuses a row this dictionary already holds -- each names a different
  // state of the tree or of a write, which is why they are seven rows and not fewer. The eighth unit section 21's census
  // counted for this group, `api/permissionRefusal.ts`'s 'Not authorized', is NOT a row and the header above says why:
  // that constant is the value a 403 answer is COMPARED against, and the sentence the user reads is already
  // `common.refusal.notAuthorized.copy` above. Every sentence here is `.copy` per `R2`, because a refusal and a failed
  // re-read are neither a label nor a tooltip.
  'export.note.none.copy': {
    en: 'There is no note on screen - nothing was exported.',
    fr: "Aucune note n'est affichée - rien n'a été exporté.",
    de: 'Keine Note wird angezeigt - nichts wurde exportiert.',
    es: 'No hay ninguna nota en pantalla - no se exportó nada.',
    pt: 'Não há nenhuma nota na tela - nada foi exportado.',
    zh: '屏幕上没有笔记 - 没有导出任何内容。',
    ru: 'На экране нет заметки - ничего не экспортировано.',
    ja: '画面にノートがありません - 何も書き出されませんでした。',
    ko: '화면에 노트가 없습니다 - 내보낸 것이 없습니다.',
  },
  'export.folder.none.copy': {
    en: 'No folder is picked in the tree - nothing was exported.',
    fr: "Aucun dossier n'est sélectionné dans l'arborescence - rien n'a été exporté.",
    de: 'Kein Ordner ist im Baum ausgewählt - nichts wurde exportiert.',
    es: 'No se eligió ninguna carpeta en el árbol - no se exportó nada.',
    pt: 'Nenhuma pasta foi escolhida na árvore - nada foi exportado.',
    zh: '树中没有选择文件夹 - 没有导出任何内容。',
    ru: 'В дереве не выбрана папка - ничего не экспортировано.',
    ja: 'ツリーにフォルダが選ばれていません - 何も書き出されませんでした。',
    ko: '트리에서 선택된 폴더가 없습니다 - 내보낸 것이 없습니다.',
  },
  'export.folder.marked.copy': {
    en: 'The picked folder is one the delete marked - the export cannot reach it, and nothing was downloaded.',
    fr: "Le dossier choisi est marqué comme supprimé - l'export ne peut pas l'atteindre, et rien n'a été téléchargé.",
    de: 'Der gewählte Ordner ist als gelöscht markiert - der Export kann ihn nicht erreichen, und nichts wurde heruntergeladen.',
    es: 'La carpeta elegida está marcada como eliminada - la exportación no puede alcanzarla, y no se descargó nada.',
    pt: 'A pasta escolhida está marcada como excluída - a exportação não pode alcançá-la, e nada foi baixado.',
    zh: '所选的文件夹正是被标记删除的那个 - 导出无法到达它，也没有下载任何内容。',
    ru: 'Выбранная папка помечена удалением - экспорт до неё не доходит, и ничего не скачано.',
    ja: '選ばれたフォルダは削除マークがついています - 書き出しはそこに届かず、何もダウンロードされませんでした。',
    ko: '선택한 폴더는 삭제 표시된 폴더입니다 - 내보내기에 도달할 수 없고, 다운로드된 것이 없습니다.',
  },
} satisfies Record<string, MessageRow>;
