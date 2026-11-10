/**
 *  13 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const historyOther = {
  // ---------------------------------------------------------------------------------------------
  // THE HISTORY DIALOG (2026-11-07). The owner's report, verbatim: "History dialog is not fully translated", and his
  // word naming the act: "Yeah do the remaining stuff". BOTH halves of that dialog ask these rows: the note table
  // (`./historyPanelColumns.ts`) and the folder table (`./useFolderHistoryPanel.ts`), the word each saved row's cell
  // prints for its flag and the line that names WHICH MOMENT that word speaks about (`./historyActiveWords.ts`), the
  // sentences the two panels answer when there is nothing to read (`./useHistoryPanel.ts`, `./useFolderHistoryPanel.ts`),
  // the four lines the diff pane names (`./useHistoryDiff.ts`), the sentences the dialog's OWN markup prints beside its
  // heading (`HistoryDialog.vue`), the placeholder text the read-only preview holds while a row is on its way
  // (`./useHistoryPreview.ts`), and the two words the restore line borrows from the one file that spells them for four
  // surfaces (`../features/changeAttribution/changeLabels.ts`). 37 NEW rows, and THREE of the asks below REUSE rows this
  // file already held -- `common.name.label`, `common.button.restore.label`, `common.button.diff.label` -- instead of
  // writing a fourth copy of those words, because one spelling of one word is the ruling `R3` made and not a coincidence.

  // The two history tables' column headers. `Restore` and `Diff` are the rows the dialog's own buttons already ask.
  'history.table.createdDate.label': {
    en: 'Created At',
    fr: 'Date de création',
    de: 'Erstellt am',
    es: 'Creado el',
    pt: 'Criado em',
    zh: '创建于',
    ru: 'Создано',
    ja: '作成日時',
    ko: '생성 시각',
  },
  'history.table.active.label': {
    en: 'Active',
    fr: 'Actif',
    de: 'Aktiv',
    es: 'Activo',
    pt: 'Ativo',
    zh: '活动',
    ru: 'Активно',
    ja: '有効',
    ko: '활성',
  },
  'history.table.operation.label': {
    en: 'Operation',
    fr: 'Opération',
    de: 'Vorgang',
    es: 'Operación',
    pt: 'Operação',
    zh: '操作',
    ru: 'Операция',
    ja: '操作',
    ko: '동작',
  },
  'history.table.parent.label': {
    en: 'Parent',
    fr: 'Dossier parent',
    de: 'Elternordner',
    es: 'Carpeta principal',
    pt: 'Pasta principal',
    zh: '父级',
    ru: 'Родитель',
    ja: '親',
    ko: '부모',
  },
  'history.note.liveLine.copy': {
    en: 'yes - the note was live when this row was saved',
    fr: 'oui - la note était en ligne quand cette ligne a été enregistrée',
    de: 'ja - die Notiz war live, als diese Zeile gespeichert wurde',
    es: 'sí - la nota estaba activa cuando se guardó esta fila',
    pt: 'sim - a nota estava em linha quando esta linha foi guardada',
    zh: '是的 - 这一行保存时该笔记在用',
    ru: 'да - заметка была жива, когда эта строка сохранялась',
    ja: 'はい - この行が保存されたときノートは有効でした',
    ko: '예 - 이 줄이 저장될 때 노트는 사용 중이었습니다',
  },
  'history.note.deletedLine.copy': {
    en: 'no - the note was deleted when this row was saved',
    fr: 'non - la note a été supprimée quand cette ligne a été enregistrée',
    de: 'nein - die Notiz wurde gelöscht, als diese Zeile gespeichert wurde',
    es: 'no - la nota estaba eliminada cuando se guardó esta fila',
    pt: 'não - a nota estava excluída quando esta linha foi guardada',
    zh: '否 - 这一行保存时该笔记已删除',
    ru: 'нет - заметка была удалена, когда эта строка сохранялась',
    ja: 'いいえ - この行が保存されたときノートは削除されていました',
    ko: '아니오 - 이 줄이 저장될 때 노트는 삭제된 상태였습니다',
  },
  'history.note.none.copy': {
    en: 'nothing on show - this note has no saved version to read',
    fr: "rien à afficher - cette note n'a aucune version enregistrée à lire",
    de: 'nichts angezeigt - diese Notiz hat keine gespeicherte Version zum Lesen',
    es: 'nada mostrado - esta nota no tiene ninguna versión guardada que leer',
    pt: 'nada mostrado - esta nota não tem versão guardada para ler',
    zh: '无可显示内容 - 此笔记没有已保存版本可读取',
    ru: 'ничего не показано - у этой заметки нет сохранённой версии для чтения',
    ja: '表示されるものはありません - このノートには読むべき保存済みバージョンがありません',
    ko: '표시할 것이 없습니다 - 이 노트에는 읽을 저장된 버전이 없습니다',
  },

  // The dialog's OWN markup: the two lines it prints beside its heading, and the word beside its event count. Each is
  // a fragment around a `{{ }}` value, which is why it is a fragment in both languages.
  'history.restore.recordedStart.copy': {
    en: 'Brought back from an old saved version: ',
    fr: "Ramenée d'une version enregistrée : ",
    de: 'Zurückgeholt aus einer alten gespeicherten Version: ',
    es: 'Devuelta de una versión guardada antigua: ',
    pt: 'Trazida de volta de uma versão guardada antiga: ',
    zh: '从较早的已保存版本还原： ',
    ru: 'Возвращено из старой сохранённой версии: ',
    ja: '古い保存済みバージョンから戻しました: ',
    ko: '오래된 저장된 버전에서 되돌렸습니다: ',
  },
  'history.restore.count.copy': {
    en: 'recorded',
    fr: 'enregistrée(s)',
    de: 'erfasst',
    es: 'registrada(s)',
    pt: 'registrada',
    zh: '条记录',
    ru: 'записано',
    ja: '件の記録',
    ko: '건 기록',
  },
  'history.rowOnShow.copy': {
    en: 'The row on show, as it was when it was saved: ',
    fr: "La ligne affichée, telle qu'elle était au moment de son enregistrement : ",
    de: 'Die angezeigte Zeile, so wie sie beim Speichern war: ',
    es: 'La fila mostrada, como estaba cuando se guardó: ',
    pt: 'A linha mostrada, como estava quando foi guardada: ',
    zh: '正在显示的行，按其保存时的样子： ',
    ru: 'Строка на экране, такой, какой она была при сохранении: ',
    ja: '表示中の行、保存されたときのまま: ',
    ko: '화면에 표시된 줄, 저장 당시 그대로: ',
  },

  // The read-only preview's own placeholder text -- Markdown headings, drawn AS headings while the row arrives.
  'history.preview.loading.copy': {
    en: '# Loading',
    fr: '# Chargement',
    de: '# Laden',
    es: '# Cargando',
    pt: '# Carregando',
    zh: '# 载入中',
    ru: '# Загрузка',
    ja: '# 読み込み中',
    ko: '# 불러오는 중',
  },
  'history.preview.empty.copy': {
    en: '# Empty',
    fr: '# Vide',
    de: '# Leer',
    es: '# Vacío',
    pt: '# Vazio',
    zh: '# 空',
    ru: '# Пусто',
    ja: '# 空',
    ko: '# 비어 있음',
  },
  'history.preview.noValue.copy': {
    en: 'No value',
    fr: 'Aucune valeur',
    de: 'Kein Wert',
    es: 'Sin valor',
    pt: 'Sem valor',
    zh: '无值',
    ru: 'Нет значения',
    ja: '値なし',
    ko: '값 없음',
  },
} satisfies Record<string, MessageRow>;
