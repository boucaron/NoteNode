/**
 *  16 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const trashAlert = {
  // The refusals and empty-field sentences the dialog OPENERS raise through `alert(...)`. Shared rows are named here
  // rather than duplicated: `alert.titleEmpty.copy` is the sentence the New note, the Rename note and the Rename node
  // owners all three raise, and the two deleted-folder refusals are the same rule said about a note and about a folder.
  'alert.titleEmpty.copy': {
    en: 'The title cannot be empty!',
    fr: 'Le titre ne peut pas être vide !',
    de: 'Der Titel darf nicht leer sein!',
    es: '¡El título no puede estar vacío!',
    pt: 'O título não pode ficar vazio!',
    zh: '标题不能为空！',
    ru: 'Заголовок не может быть пустым!',
    ja: 'タイトルは空にできません!',
    ko: '제목은 비워 둘 수 없습니다!',
  },
  'alert.nameEmpty.copy': {
    en: 'The name cannot be empty!',
    fr: 'Le nom ne peut pas être vide !',
    de: 'Der Name darf nicht leer sein!',
    es: '¡El nombre no puede estar vacío!',
    pt: 'O nome não pode ficar vazio!',
    zh: '名称不能为空！',
    ru: 'Имя не может быть пустым!',
    ja: '名前は空にできません!',
    ko: '이름은 비워 둘 수 없습니다!',
  },
  'alert.noteParentMissing.copy': {
    en: 'Please select the folder this note should live in !',
    fr: 'Veuillez choisir le dossier où doit se trouver cette note !',
    de: 'Bitte wählen Sie den Ordner, in dem diese Notiz liegen soll !',
    es: '¡Seleccione la carpeta donde debe vivir esta nota!',
    pt: 'Selecione a pasta onde esta nota deve ficar !',
    zh: '请选择这个笔记所在的文件夹！',
    ru: 'Выберите папку, в которой должна жить эта заметка !',
    ja: 'このノートを置くフォルダを選択してください !',
    ko: '이 노트가 위치할 폴더를 선택하세요 !',
  },
  'alert.noteParentDeleted.copy': {
    en: 'This folder is deleted and cannot hold a new note: restore it, or choose another one.',
    fr: 'Ce dossier est supprimé et ne peut pas contenir de nouvelle note : restaurez-le, ou choisissez-en un autre.',
    de: 'Dieser Ordner ist gelöscht und kann keine neue Notiz enthalten: stellen Sie ihn wieder her, oder wählen Sie einen anderen.',
    es: 'Esta carpeta está eliminada y no puede contener una nota nueva: restaurarla, o elegir otra.',
    pt: 'Esta pasta foi excluída e não pode guardar uma nova nota: restaure-a ou escolha outra.',
    zh: '此文件夹已删除，不能保存新笔记：请还原它，或者选择另一个。',
    ru: 'Эта папка удалена и не может хранить новую заметку: восстановите её или выберите другую.',
    ja: 'このフォルダは削除されているため新しいノートを持てません: 復元するか、他を選んでください。',
    ko: '이 폴더는 삭제되어 새 노트를 보관할 수 없습니다: 복원하거나 다른 폴더를 선택하세요.',
  },
  'alert.folderParentDeleted.copy': {
    en: 'This folder is deleted and cannot hold a new folder: restore it, or choose another one.',
    fr: 'Ce dossier est supprimé et ne peut pas contenir de nouveau dossier : restaurez-le, ou choisissez-en un autre.',
    de: 'Dieser Ordner ist gelöscht und kann keinen neuen Ordner enthalten: stellen Sie ihn wieder her, oder wählen Sie einen anderen.',
    es: 'Esta carpeta está eliminada y no puede contener una carpeta nueva: restaurarla, o elegir otra.',
    pt: 'Esta pasta foi excluída e não pode guardar uma nova pasta: restaure-a ou escolha outra.',
    zh: '此文件夹已删除，不能保存新文件夹：请还原它，或者选择另一个。',
    ru: 'Эта папка удалена и не может хранить новую папку: восстановите её или выберите другую.',
    ja: 'このフォルダは削除されているため新しいフォルダを持てません: 復元するか、他を選んでください。',
    ko: '이 폴더는 삭제되어 새 폴더를 보관할 수 없습니다: 복원하거나 다른 폴더를 선택하세요.',
  },
  'alert.rootNodeUndeletable.copy': {
    en: 'The root node cannot be deleted: the tree needs a root.',
    fr: "Le nœud racine ne peut pas être supprimé : l'arborescence a besoin d'une racine.",
    de: 'Der Wurzelknoten kann nicht gelöscht werden: der Baum braucht eine Wurzel.',
    es: 'El nodo raíz no puede eliminarse: el árbol necesita una raíz.',
    pt: 'O nó raiz não pode ser excluído: a árvore precisa de uma raiz.',
    zh: '根节点不能删除：树需要一个根。',
    ru: 'Корневой узел нельзя удалить: дереву нужен корень.',
    ja: '最上位のノードは削除できません: ツリーには最上位が必要です。',
    ko: '최상위 노드는 삭제할 수 없습니다: 트리에는 최상위가 필요합니다.',
  },
  'alert.moveNoteTargetMissing.copy': {
    en: 'Please select a node on which to move !',
    fr: 'Veuillez choisir un nœud vers lequel déplacer !',
    de: 'Bitte wählen Sie einen Knoten, wohin verschoben werden soll !',
    es: '¡Seleccione un nodo sobre el que mover!',
    pt: 'Selecione um nó sobre o qual mover !',
    zh: '请选择要移入的节点！',
    ru: 'Выберите узел, на который переместить !',
    ja: '移動先のノードを選択してください !',
    ko: '이동할 노드를 선택하세요 !',
  },
  'alert.moveFolderTargetMissing.copy': {
    en: 'Please select a folder to move into !',
    fr: 'Veuillez choisir un dossier dans lequel déplacer !',
    de: 'Bitte wählen Sie einen Ordner, in den verschoben werden soll !',
    es: '¡Seleccione una carpeta a la que mover!',
    pt: 'Selecione uma pasta para onde mover !',
    zh: '请选择要移入的文件夹！',
    ru: 'Выберите папку, в которую переместить !',
    ja: '移動先のフォルダを選択してください !',
    ko: '이동할 폴더를 선택하세요 !',
  },
  // The four sentences these two panels print in their caption line when a pick stopped existing. They are ONE family:
  // which row left, which table it left, and whether it left or was simply never on show.
  'trash.cleared.noteGone.copy': {
    en: 'Selection cleared: the note you picked was deleted and left this table.',
    fr: 'Sélection effacée : la note choisie a été supprimée et a quitté ce tableau.',
    de: 'Auswahl gelöscht: die gewählte Notiz wurde gelöscht und hat diese Tabelle verlassen.',
    es: 'Selección borrada: la nota que eligió fue eliminada y salió de esta tabla.',
    pt: 'Seleção limpa: a nota que você escolheu foi excluída e saiu desta tabela.',
    zh: '选择已清除：你选择的笔记已删除并离开了此表。',
    ru: 'Выбор сброшен: выбранная заметка была удалена и покинула эту таблицу.',
    ja: '選択を解除しました: あなたが選んだノートは削除され、このテーブルから消えました。',
    ko: '선택이 해제되었습니다: 선택한 노트는 삭제되어 이 표에서 사라졌습니다.',
  },
  'trash.cleared.noteOffShow.copy': {
    en: 'Selection cleared: the note you picked is deleted and is not on show in this table.',
    fr: "Sélection effacée : la note choisie est supprimée et n'est pas affichée dans ce tableau.",
    de: 'Auswahl gelöscht: die gewählte Notiz ist gelöscht und wird in dieser Tabelle nicht angezeigt.',
    es: 'Selección borrada: la nota que eligió está eliminada y no se muestra en esta tabla.',
    pt: 'Seleção limpa: a nota que você escolheu está excluída e não aparece nesta tabela.',
    zh: '选择已清除：你选择的笔记已删除且不在此表中显示。',
    ru: 'Выбор сброшен: выбранная заметка удалена и не показана в этой таблице.',
    ja: '選択を解除しました: あなたが選んだノートは削除済みで、このテーブルに表示されていません。',
    ko: '선택이 해제되었습니다: 선택한 노트는 삭제되어 이 표에 표시되지 않습니다.',
  },
  'trash.cleared.folderGone.copy': {
    en: 'Selection cleared: the folder you picked was deleted and left this tree.',
    fr: 'Sélection effacée : le dossier choisi a été supprimé et a quitté cette arborescence.',
    de: 'Auswahl gelöscht: der gewählte Ordner wurde gelöscht und hat diesen Baum verlassen.',
    es: 'Selección borrada: la carpeta que eligió fue eliminada y salió de este árbol.',
    pt: 'Seleção limpa: a pasta que você escolheu foi excluída e saiu desta árvore.',
    zh: '选择已清除：你选择的文件夹已删除并离开了此树。',
    ru: 'Выбор сброшен: выбранная папка была удалена и покинула это дерево.',
    ja: '選択を解除しました: あなたが選んだフォルダは削除され、このツリーから消えました。',
    ko: '선택이 해제되었습니다: 선택한 폴더는 삭제되어 이 트리에서 사라졌습니다.',
  },
  'trash.cleared.folderOffShow.copy': {
    en: 'Selection cleared: the folder you picked is deleted and is not on show in this tree.',
    fr: "Sélection effacée : le dossier choisi est supprimé et n'est pas affiché dans cette arborescence.",
    de: 'Auswahl gelöscht: der gewählte Ordner ist gelöscht und wird in diesem Baum nicht angezeigt.',
    es: 'Selección borrada: la carpeta que eligió está eliminada y no se muestra en este árbol.',
    pt: 'Seleção limpa: a pasta que você escolheu está excluída e não aparece nesta árvore.',
    zh: '选择已清除：你选择的文件夹已删除且不在此树中显示。',
    ru: 'Выбор сброшен: выбранная папка удалена и не показана в этом дереве.',
    ja: '選択を解除しました: あなたが選んだフォルダは削除済みで、このツリーに表示されていません。',
    ko: '선택이 해제되었습니다: 선택한 폴더는 삭제되어 이 트리에 표시되지 않습니다.',
  },
  // The four sentences the trash answers when the WRITE worked and the re-read did not: which row was marked, which row
  // was brought back, and which table this application could not bring itself up to date on.
  'trash.reread.folderDelete.copy': {
    en: 'Failed to re-read after deleting a folder',
    fr: "Échec de la relecture après la suppression d'un dossier",
    de: 'Erneutes Lesen nach dem Löschen eines Ordners fehlgeschlagen',
    es: 'No se pudo releer después de eliminar una carpeta',
    pt: 'Falha ao reler depois de excluir uma pasta',
    zh: '删除文件夹后重新读取失败',
    ru: 'Не удалось перечитать после удаления папки',
    ja: 'フォルダを削除した後の再読み込みに失敗しました',
    ko: '폴더를 삭제한 후 다시 읽지 못했습니다',
  },
  'trash.reread.noteDelete.copy': {
    en: 'Failed to re-read after deleting a note',
    fr: "Échec de la relecture après la suppression d'une note",
    de: 'Erneutes Lesen nach dem Löschen einer Notiz fehlgeschlagen',
    es: 'No se pudo releer después de eliminar una nota',
    pt: 'Falha ao reler depois de excluir uma nota',
    zh: '删除笔记后重新读取失败',
    ru: 'Не удалось перечитать после удаления заметки',
    ja: 'ノートを削除した後の再読み込みに失敗しました',
    ko: '노트를 삭제한 후 다시 읽지 못했습니다',
  },
  'trash.reread.folderRestore.copy': {
    en: 'Failed to re-read after restoring a folder',
    fr: "Échec de la relecture après la restauration d'un dossier",
    de: 'Erneutes Lesen nach der Wiederherstellung eines Ordners fehlgeschlagen',
    es: 'No se pudo releer después de restaurar una carpeta',
    pt: 'Falha ao reler depois de restaurar uma pasta',
    zh: '还原文件夹后重新读取失败',
    ru: 'Не удалось перечитать после восстановления папки',
    ja: 'フォルダを復元した後の再読み込みに失敗しました',
    ko: '폴더를 복원한 후 다시 읽지 못했습니다',
  },
  'trash.reread.noteRestore.copy': {
    en: 'Failed to re-read after restoring a note',
    fr: "Échec de la relecture après la restauration d'une note",
    de: 'Erneutes Lesen nach der Wiederherstellung einer Notiz fehlgeschlagen',
    es: 'No se pudo releer después de restaurar una nota',
    pt: 'Falha ao reler depois de restaurar uma nota',
    zh: '还原笔记后重新读取失败',
    ru: 'Не удалось перечитать после восстановления заметки',
    ja: 'ノートを復元した後の再読み込みに失敗しました',
    ko: '노트를 복원한 후 다시 읽지 못했습니다',
  },
} satisfies Record<string, MessageRow>;
