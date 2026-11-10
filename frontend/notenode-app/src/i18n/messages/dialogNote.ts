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

export const dialogNote = {
  'dialog.note.new.label': {
    en: 'New Note',
    fr: 'Nouvelle note',
    de: 'Neue Notiz',
    es: 'Nueva nota',
    pt: 'Nova nota',
    zh: '新建笔记',
    ru: 'Новая заметка',
    ja: '新しいノート',
    ko: '새 노트',
  },
  'dialog.note.rename.label': {
    en: 'Rename Note',
    fr: 'Renommer une note',
    de: 'Notiz umbenennen',
    es: 'Renombrar nota',
    pt: 'Renomear nota',
    zh: '重命名笔记',
    ru: 'Переименовать заметку',
    ja: 'ノートの名前を変更',
    ko: '노트 이름 변경',
  },
  'dialog.note.delete.label': {
    en: 'Delete Note',
    fr: 'Supprimer une note',
    de: 'Notiz löschen',
    es: 'Eliminar nota',
    pt: 'Excluir nota',
    zh: '删除笔记',
    ru: 'Удалить заметку',
    ja: 'ノートを削除',
    ko: '노트 삭제',
  },
  'dialog.note.move.label': {
    en: 'Move Note',
    fr: 'Déplacer une note',
    de: 'Notiz verschieben',
    es: 'Mover nota',
    pt: 'Mover nota',
    zh: '移动笔记',
    ru: 'Переместить заметку',
    ja: 'ノートを移動',
    ko: '노트 이동',
  },
  'dialog.note.newParent.copy': {
    en: 'Pick the folder this note should live in.',
    fr: 'Choisissez le dossier où doit se trouver cette note.',
    de: 'Wählen Sie den Ordner, in dem diese Notiz liegen soll.',
    es: 'Elija la carpeta donde debe vivir esta nota.',
    pt: 'Escolha a pasta onde esta nota deve ficar.',
    zh: '选择这个笔记所在的文件夹。',
    ru: 'Выберите папку, в которой будет жить эта заметка.',
    ja: 'このノートを置くフォルダを選んでください。',
    ko: '이 노트가 위치할 폴더를 선택하세요.',
  },
  'dialog.note.moveTarget.copy': {
    en: 'Please select the Node where you want to move this note.',
    fr: 'Veuillez choisir le nœud où vous voulez déplacer cette note.',
    de: 'Bitte wählen Sie den Knoten, wohin Sie diese Notiz verschieben möchten.',
    es: 'Seleccione el nodo donde quiere mover esta nota.',
    pt: 'Selecione o nó onde deseja mover esta nota.',
    zh: '请选择你要把此笔记移入的节点。',
    ru: 'Выберите узел, куда вы хотите переместить эту заметку.',
    ja: 'このノートを移動する先のノードを選択してください。',
    ko: '이 노트를 이동할 노드를 선택하세요.',
  },
  'dialog.note.deleteAsk.copy': {
    en: 'Are you sure you want to delete this note?',
    fr: 'Voulez-vous vraiment supprimer cette note ?',
    de: 'Möchten Sie diese Notiz wirklich löschen?',
    es: '¿Seguro que quiere eliminar esta nota?',
    pt: 'Tem certeza de que quer excluir esta nota?',
    zh: '确定要删除此笔记吗？',
    ru: 'Вы действительно хотите удалить эту заметку?',
    ja: 'このノートを削除してもよろしいですか?',
    ko: '이 노트를 삭제하시겠습니까?',
  },
} satisfies Record<string, MessageRow>;
