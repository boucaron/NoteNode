/**
 *  14 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const historyFolder = {
  'history.folder.liveLine.copy': {
    en: 'yes - the folder was live when this row was saved',
    fr: 'oui - le dossier était en ligne quand cette ligne a été enregistrée',
    de: 'ja - der Ordner war live, als diese Zeile gespeichert wurde',
    es: 'sí - la carpeta estaba activa cuando se guardó esta fila',
    pt: 'sim - a pasta estava em linha quando esta linha foi guardada',
    zh: '是的 - 这一行保存时该文件夹在用',
    ru: 'да - папка была жива, когда эта строка сохранялась',
    ja: 'はい - この行が保存されたときフォルダは有効でした',
    ko: '예 - 이 줄이 저장될 때 폴더는 사용 중이었습니다',
  },
  'history.folder.deletedLine.copy': {
    en: 'no - the folder was deleted when this row was saved',
    fr: 'non - le dossier a été supprimé quand cette ligne a été enregistrée',
    de: 'nein - der Ordner wurde gelöscht, als diese Zeile gespeichert wurde',
    es: 'no - la carpeta estaba eliminada cuando se guardó esta fila',
    pt: 'não - a pasta estava excluída quando esta linha foi guardada',
    zh: '否 - 这一行保存时该文件夹已删除',
    ru: 'нет - папка была удалена, когда эта строка сохранялась',
    ja: 'いいえ - この行が保存されたときフォルダは削除されていました',
    ko: '아니오 - 이 줄이 저장될 때 폴더는 삭제된 상태였습니다',
  },

  // The folder pane's plain-text block (a `<pre>`, one value per line). THE PADDING TRAVELS INSIDE EACH ROW, in both
  // languages: the block is monospaced and its column is the label's own width, so padding the code added would have
  // to be a width PER LANGUAGE -- which is what these rows already are. English pads to 11 characters exactly as the
  // literals it replaces did; French pads to 15, the width its own longest label needs.
  'history.folder.rowName.copy': {
    en: 'Name:      ',
    fr: 'Nom :          ',
    de: 'Name:      ',
    es: 'Nombre:     ',
    pt: 'Nome:       ',
    zh: '名称： ',
    ru: 'Имя:       ',
    ja: '名前：  ',
    ko: '이름: ',
  },
  'history.folder.rowFolder.copy': {
    en: 'Folder:    ',
    fr: 'Dossier :      ',
    de: 'Ordner:    ',
    es: 'Carpeta:    ',
    pt: 'Pasta:      ',
    zh: '文件夹：',
    ru: 'Папка:     ',
    ja: 'フォルダ：',
    ko: '폴더: ',
  },
  'history.folder.rowParent.copy': {
    en: 'Parent:    ',
    fr: 'Parent :       ',
    de: 'Eltern:    ',
    es: 'Principal:  ',
    pt: 'Principal:  ',
    zh: '父级： ',
    ru: 'Родитель:  ',
    ja: '親：   ',
    ko: '부모: ',
  },
  'history.folder.rowActive.copy': {
    en: 'Active:    ',
    fr: 'Actif :        ',
    de: 'Aktiv:   ',
    es: 'Activo:     ',
    pt: 'Ativo:      ',
    zh: '活动： ',
    ru: 'Активно:   ',
    ja: '有効：  ',
    ko: '활성: ',
  },
  'history.folder.rowOperation.copy': {
    en: 'Operation: ',
    fr: 'Opération :    ',
    de: 'Vorgang:  ',
    es: 'Operación:  ',
    pt: 'Operação:   ',
    zh: '操作： ',
    ru: 'Операция:  ',
    ja: '操作：  ',
    ko: '동작: ',
  },
  'history.folder.rowCreated.copy': {
    en: 'Created:   ',
    fr: 'Créé :         ',
    de: 'Erstellt:',
    es: 'Creado:     ',
    pt: 'Criado:     ',
    zh: '创建： ',
    ru: 'Создано:   ',
    ja: '作成：  ',
    ko: '생성: ',
  },
  'history.folder.rowId.copy': {
    en: 'Row:       ',
    fr: 'Ligne :        ',
    de: 'Zeile:   ',
    es: 'Fila:       ',
    pt: 'Linha:      ',
    zh: '行：  ',
    ru: 'Строка:    ',
    ja: '行：   ',
    ko: '행:  ',
  },
  'history.folder.rowReplaced.copy': {
    en: 'Replaced:  ',
    fr: 'Remplacée :    ',
    de: 'Ersetzt:  ',
    es: 'Sustituido: ',
    pt: 'Substituído:',
    zh: '替换： ',
    ru: 'Заменено:  ',
    ja: '置換：  ',
    ko: '대체: ',
  },

  // What the two panels answer when there is nothing to read, and the two sentences a root folder's rows carry.
  // `noneIsRootStart` and `parentTop` are ONE sentence cut at the phrase the table's own cell shares with the detail
  // line, so the cell and the line ask the SAME row for the same words.
  'history.folder.none.copy': {
    en: 'This folder has no saved state to read.',
    fr: "Ce dossier n'a aucun état enregistré à lire.",
    de: 'Dieser Ordner hat keinen gespeicherten Zustand zum Lesen.',
    es: 'Esta carpeta no tiene ningún estado guardado que leer.',
    pt: 'Esta pasta não tem estado guardado para ler.',
    zh: '此文件夹没有可读取的已保存状态。',
    ru: 'У этой папки нет сохранённого состояния для чтения.',
    ja: 'このフォルダには読むべき保存状態がありません。',
    ko: '이 폴더에는 읽을 저장된 상태가 없습니다.',
  },
  'history.folder.parentTop.copy': {
    en: 'top of the tree',
    fr: "sommet de l'arborescence",
    de: 'Spitze des Baums',
    es: 'raíz del árbol',
    pt: 'raiz da árvore',
    zh: '树的顶端',
    ru: 'верх дерева',
    ja: 'ツリーの最上位',
    ko: '트리의 최상위',
  },
  'history.folder.noneIsRootStart.copy': {
    en: 'none: this folder is the ',
    fr: 'aucun : ce dossier est le ',
    de: 'keiner: dieser Ordner ist die ',
    es: 'ninguna: esta carpeta es la ',
    pt: 'nenhuma: esta pasta é a ',
    zh: '无：此文件夹是 ',
    ru: 'нет: эта папка и есть ',
    ja: 'なし: このフォルダはツリーの ',
    ko: '없음: 이 폴더는 트리의 ',
  },
  'history.folder.newestState.copy': {
    en: 'nothing yet (this is the newest saved state)',
    fr: "rien encore (c'est la version enregistrée la plus récente)",
    de: 'noch nichts (das ist der neueste gespeicherte Zustand)',
    es: 'nada todavía (este es el estado guardado más reciente)',
    pt: 'nada ainda (este é o estado guardado mais recente)',
    zh: '暂无（这是最新的已保存状态）',
    ru: 'пока ничего (это последнее сохранённое состояние)',
    ja: 'まだ何もありません (これが最新の保存状態です)',
    ko: '아직 없습니다 (이것이 최신 저장된 상태입니다)',
  },
} satisfies Record<string, MessageRow>;
