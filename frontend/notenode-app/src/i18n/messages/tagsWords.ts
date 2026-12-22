/**
 * Tag-dictionary rows, moved out of `src/i18n/messages.ts` on 2026-11-10 under `docs/P8-PLAN.md` ASK 124
 * answer "A": the dictionary splits along namespace seams, not at an invented line. `messages.ts` remains
 * the ONLY entry point -- `msg`, `MessageKey` and `MESSAGE_KEYS` keep their addresses, so no caller moved.
 * `MessageRow` (`./row`) is the nine-field shape every row carries; the `satisfies` at the foot refuses a
 * row that forgets a language. Rows are moved text, byte for byte; the words are the owner's to re-word.
 */

import type { MessageRow } from './row';

export const tagsWords = {
  // 2026-11-09 tag screen (`docs/P8-PLAN.md` section 40): 5 new rows -- 4 asked by `components/TagPickerBar.vue`,
  // 2 by `features/tags/useTagPanel.ts` (`tags.attach.noSelection.copy` by BOTH). Each is `.copy` per `R2`: a
  // placeholder, an empty-list answer and a refusal are neither label nor tooltip. 5 rows x 9 locales = 45
  // filled fields, inside the plan's priced 36 to 54. NOT here: tag names (user data, never translated in any
  // locale, section 40), the colour (a swatch carries no word, so a day/night pair costs 0 rows), and the
  // cap/clash sentences (the 5-per-note cap, the 50-name cap and a name clash are refused by `TagService` and
  // the `p8_31` guards, and `useTagPanel.ts` prints the backend's `detail` verbatim; the `tags.refusal.copy`
  // row below is the fallback for the one case where an arrival carries no `detail`). Nine locales because
  // `R8.3` landed nine and `messages.test.ts` reads every row in all nine. The non-English words are this
  // hand's choice, as `R8.3`'s were: no fetch, no translator, the owner's to re-word.
  'tags.picker.placeholder.copy': {
    en: 'Filter notes by tag',
    fr: 'Filtrer les notes par étiquette',
    de: 'Noten nach Etikett filtern',
    es: 'Filtrar notas por etiqueta',
    pt: 'Filtrar notas por etiqueta',
    zh: '按标签筛选笔记',
    ru: 'Фильтровать заметки по метке',
    ja: 'タグでノートを絞り込む',
    ko: '태그로 노트 필터링',
  },
  'tags.picker.noOptions.copy': {
    en: 'This account has no tag yet',
    fr: 'Aucune étiquette pour ce compte',
    de: 'Dieses Konto hat noch kein Etikett',
    es: 'Esta cuenta todavía no tiene etiquetas',
    pt: 'Esta conta ainda não tem etiquetas',
    zh: '此账户还没有标签',
    ru: 'В этом аккаунте пока нет меток',
    ja: 'このアカウントにはまだタグがありません',
    ko: '이 계정에는 아직 태그가 없습니다',
  },
  'tags.attach.placeholder.copy': {
    en: 'Attach a tag to the picked note',
    fr: 'Attacher une étiquette à la note choisie',
    de: 'Etikett an die gewählte Notiz anhängen',
    es: 'Adjuntar una etiqueta a la nota elegida',
    pt: 'Anexar uma etiqueta à nota escolhida',
    zh: '把标签附到选中的笔记',
    ru: 'Прикрепить метку к выбранной заметке',
    ja: '選ばれたノートにタグを付ける',
    ko: '선택한 노트에 태그 붙이기',
  },
  // Asked TWICE on purpose, once by each file: the attach control's own hint ("this box is disabled, and here
  // is why") and the `Notify` an attach prints if it is reached with no row picked. The SAME words in both
  // mouths, so the screen cannot say two different things about one missing pick.
  'tags.attach.noSelection.copy': {
    en: 'Pick a note row first - a tag needs the note it goes on',
    fr: "Choisissez d'abord une note - une étiquette a besoin de la note où elle va",
    de: 'Erst eine Notiz auswählen - ein Etikett braucht die Notiz, wohin es gehört',
    es: 'Elija primero una nota - una etiqueta necesita la nota a la que va',
    pt: 'Escolha primeiro uma nota - uma etiqueta precisa da nota onde vai',
    zh: '先选择一条笔记 - 标签需要它所附的笔记',
    ru: 'Сначала выберите заметку - метке нужна заметка, к которой она крепится',
    ja: 'まずノートを選んでください - タグは付けるノートが必要です',
    ko: '먼저 노트를 선택하세요 - 태그는 붙일 노트가 필요합니다',
  },
  // THE FALLBACK ONLY: a tag refusal this application understands arrives with the refusing site's own
  // sentence in `detail`, and that sentence is printed UNCHANGED in every locale -- it is not translated here
  // and no locale translates it (`docs/P8-PLAN.md` section 47). This row answers the one case where an
  // arrival carries no `detail` to read.
  'tags.refusal.copy': {
    en: 'The tag was refused - nothing was changed',
    fr: "L'étiquette a été refusée - rien n'a été changé",
    de: 'Das Etikett wurde abgelehnt - nichts wurde geändert',
    es: 'La etiqueta fue rechazada - no se cambió nada',
    pt: 'A etiqueta foi recusada - nada foi alterado',
    zh: '标签被拒绝 - 没有做任何更改',
    ru: 'Метку отклонили - ничего не изменено',
    ja: 'タグは拒否されました - 何も変更されていません',
    ko: '태그가 거부되었습니다 - 변경된 것이 없습니다',
  },
  // 2026-11-09 tag manager (`P8` working session 35; owner report "There is nothing to edit a tag, or set the
  // colors of tag", answered "ok implement it"): 8 new rows, all asked by `components/TagManageDialog.vue`
  // except `tags.manage.open.copy`, which `components/TagPickerBar.vue` also asks twice (the button's
  // accessible name and its tooltip). 8 rows x 9 locales = 72 filled fields; all `.copy` per `R2`, so the two
  // suffix counts 130 and 45 stand UNCHANGED by this act.
  //
  // WHAT THIS GROUP DELIBERATELY DOES NOT CARRY, each absence a ruling: (1) the eight colour pairs carry no
  // word -- a swatch's accessible name is its two stored spellings (`#B02A24 / #FF6B61`), backend DATA the
  // application does not translate, per `docs/P8-PLAN.md` section 40 ("A swatch carries no word"); the eighth
  // control, the ABSENCE of a pair, does carry a word, because "no colour" is a state a reader has to be told.
  // (2) The cap and clash refusals again (a rename a name another tag already holds, over 64 characters, a
  // half colour pair, a mark-inactive the caller does not own) are `TagService`'s or the `p8_31` guards', and
  // `useTagPanel.ts` prints the backend's `detail` verbatim in every locale; nothing here rewords one. (3) No
  // `Close` row: the dialog asks `common.button.close.label`, as six other dialogs of the app do (`R2`: the
  // dialog buttons keep this app's own words). (4) No word for a tag NAME here, and none for pair names --
  // there are no pair names. The seven non-English words of each row are this hand's choice: no fetch, no
  // translator, the owner's to re-word. `zh` marks a tag inactive as 标记为停用 and `ja` writes 名前を変更 /
  // 無効にする, because "inactive" here means marked, still in the table, hidden from the picker -- a soft
  // mark, not a removal.
  //
  // RE-WORKED 2026-11-10 (`P8` STAGE C, `docs/P8-PLAN.md` section 63): the owner wants to see only the active
  // tags with a checkbox to hide/show the "deleted" ones, and rules that "inactive" and "deleted" keep ONE
  // terminology. TWO changes, one key UNCHANGED. (1) `tags.manage.markInactive.copy` keeps its key and its
  // address (`DELETE /tags/{id}`) -- the act is a MARK, not a purge this application cannot perform -- but its
  // nine values move to the soft-delete word the notes table and the tree already use (`menu.note.delete.label`
  // / `menu.node.delete.label`: Delete / Supprimer / Löschen / Eliminar / Excluir / 删除 / Удалить / 削除 /
  // 삭제), so the app has ONE word for a soft delete on every screen. (2) ONE new row, `.tip`:
  // `tags.manage.showDeleted.tip`, the THIRD of the app's three ticks' hover words (`tree.panel.showDeleted.tip`,
  // `notes.panel.showDeleted.tip`); `.tip` per `R2`, the control's own label being a row this file already
  // holds. Counts: `.tip` and `MESSAGE_KEYS` move by the one new row; `.label` and `.copy` move NOT AT ALL
  // (the re-word changed VALUES and wrote no new sentence).
  'tags.manage.open.copy': {
    en: 'Manage tags',
    fr: 'Gérer les étiquettes',
    de: 'Etiketten verwalten',
    es: 'Gestionar etiquetas',
    pt: 'Gerenciar etiquetas',
    zh: '管理标签',
    ru: 'Управление метками',
    ja: 'タグを管理',
    ko: '태그 관리',
  },
  'tags.manage.title.copy': {
    en: 'Your tags',
    fr: 'Vos étiquettes',
    de: 'Ihre Etiketten',
    es: 'Sus etiquetas',
    pt: 'Suas etiquetas',
    zh: '您的标签',
    ru: 'Ваши метки',
    ja: 'あなたのタグ',
    ko: '내 태그',
  },
  'tags.manage.empty.copy': {
    en: 'No tags yet',
    fr: 'Aucune étiquette pour le moment',
    de: 'Noch keine Etiketten',
    es: 'Aún no hay etiquetas',
    pt: 'Nenhuma etiqueta ainda',
    zh: '尚无标签',
    ru: 'Меток пока нет',
    ja: 'タグはまだありません',
    ko: '아직 태그가 없습니다',
  },
  'tags.manage.newName.copy': {
    en: 'New name',
    fr: 'Nouveau nom',
    de: 'Neuer Name',
    es: 'Nuevo nombre',
    pt: 'Novo nome',
    zh: '新名称',
    ru: 'Новое имя',
    ja: '新しい名前',
    ko: '새 이름',
  },
  'tags.manage.rename.copy': {
    en: 'Rename',
    fr: 'Renommer',
    de: 'Umbenennen',
    es: 'Renombrar',
    pt: 'Renomear',
    zh: '重命名',
    ru: 'Переименовать',
    ja: '名前を変更',
    ko: '이름 변경',
  },
  'tags.manage.colour.copy': {
    en: 'Colour',
    fr: 'Couleur',
    de: 'Farbe',
    es: 'Color',
    pt: 'Cor',
    zh: '颜色',
    ru: 'Цвет',
    ja: '色',
    ko: '색상',
  },
  'tags.manage.colourNone.copy': {
    en: 'No colour',
    fr: 'Aucune couleur',
    de: 'Keine Farbe',
    es: 'Sin color',
    pt: 'Sem cor',
    zh: '无颜色',
    ru: 'Без цвета',
    ja: '色なし',
    ko: '색상 없음',
  },
  'tags.manage.markInactive.copy': {
    en: 'Delete',
    fr: 'Supprimer',
    de: 'Löschen',
    es: 'Eliminar',
    pt: 'Excluir',
    zh: '删除',
    ru: 'Удалить',
    ja: '削除',
    ko: '삭제',
  },
  // The one new row of the 2026-11-10 STAGE C act, spelled on the shape of the other two ticks' hover words
  // (`tree.panel.showDeleted.tip`, `notes.panel.showDeleted.tip`). The non-English values are this hand's
  // choice, as every earlier one was: no fetch, no translator, the owner's to re-word.
  'tags.manage.showDeleted.tip': {
    en: 'Show the tags you deleted',
    fr: 'Afficher les étiquettes que vous avez supprimées',
    de: 'Die gelöschten Etiketten anzeigen',
    es: 'Mostrar las etiquetas que eliminó',
    pt: 'Mostrar as etiquetas que você excluiu',
    zh: '显示你删除的标签',
    ru: 'Показать удалённые метки',
    ja: '削除したタグを表示',
    ko: '삭제한 태그 표시',
  },
} satisfies Record<string, MessageRow>;
