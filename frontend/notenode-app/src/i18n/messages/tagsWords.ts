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

export const tagsWords = {
  // ---------------------------------------------------------------------------------------------
  // P8 LINE 899 STAGE 2 (2026-11-09, THE TAGS, the owner's word "start the job"): 5 NEW rows for the tag screen, asked by TWO
  // files (`components/TagPickerBar.vue` 4 of them, `features/tags/useTagPanel.ts` 2 -- `tags.attach.noSelection.copy` is asked
  // by BOTH, once as the attach control's hint and once as the `Notify` a pick-less attach prints). Every one is `.copy` per
  // `R2`, because a placeholder, an empty-list answer and a refusal are neither a label nor a tooltip. THE NUMBER IS SMALL ON
  // PURPOSE and it is the number docs/P8-PLAN.md section 40 priced ("4 to 6 keys, which is 36 to 54 filled language fields"): 5
  // rows x 9 locales is 45 filled fields. WHAT IS NOT HERE, said rather than left to be discovered: (1) A TAG NAME. A tag typed
  // `URGENT` is USER data and is never translated, in any locale -- section 40's ruling, and the picker's own option label prints
  // the stored word as the backend wrote it. (2) THE COLOUR. A swatch carries no word, so a day/night pair costs 0 rows, the same
  // section 40 says. (3) THE CAP AND CLASH SENTENCES. The 5-per-note cap, the 50-name cap and a name clash are refused by
  // `TagService` and by the applied `p8_31` guards, and `features/tags/useTagPanel.ts` prints the BACKEND's own `detail` verbatim
  // -- a refusal the screen rewords is a refusal the application disagrees with. `tags.refusal.copy` below is the FALLBACK for the
  // one case where an arrival carries no `detail` to read at all, and nothing else reads it. NINE locales, because `R8.3` landed
  // nine and a row cannot be written in eight of them (`messages.test.ts` reads every row in all nine and refuses one that does
  // not answer). The `de` / `es` / `pt` / `zh` / `ru` / `ja` / `ko` words here are this hand's choice, the same way the French,
  // German, Spanish and Portuguese of `R8.3` were: no fetch, no translator, no dependency, and every one of them the owner's to
  // re-word.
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
  // Asked TWICE on purpose, once by each file: the attach control's own hint ("this box is disabled, and here is why") and the
  // `Notify` an attach prints if it is reached with no row picked. The SAME words in both mouths, so the screen cannot say two
  // different things about one missing pick.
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
  // THE FALLBACK ONLY, and its honest half: a tag refusal this application understands arrives with the refusing site's own
  // sentence in `detail`, and that sentence is printed UNCHANGED in every locale -- it is not translated here and no locale
  // translates it (docs/P8-PLAN.md section 47). This row answers the one case where an arrival carries no `detail` to read.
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
  // ---------------------------------------------------------------------------------------------
  // THE TAG MANAGER (2026-11-09, `P8` working session 35, the owner's report "There is nothing to edit a tag, or set the
  // colors of tag" and his word on this hand's proposal, verbatim "ok implement it"): 8 NEW rows, all asked by ONE new file
  // (`components/TagManageDialog.vue`) except the one the opener asks too (`components/TagPickerBar.vue` asks
  // `tags.manage.open.copy` twice, once as the button's accessible name and once as its tooltip). 8 rows x 9 locales is 72
  // filled fields, and every one is `.copy` for the same reason the five above are: a title, an empty-list answer, a
  // placeholder and two control words are neither a menu label nor a tooltip, so `R2`'s mix keeps them out of `.label` and
  // `.tip` and `messages.test.ts`'s two suffix counts answer 130 and 45 UNCHANGED by this act.
  //
  // WHAT THIS GROUP DELIBERATELY DOES NOT CARRY, and each absence is a ruling and not an oversight. (1) THE EIGHT COLOUR
  // PAIRS CARRY NO WORD AT ALL, which is docs/P8-PLAN.md section 40's own sentence - "A swatch carries no word, so a
  // day/night pair costs 0 rows" - and this act honours it exactly: a swatch's accessible name is its two stored spellings
  // (`#B02A24 / #FF6B61`), which are DATA the backend wrote and not a sentence this application translates, the same way a
  // tag name is printed untranslated in all nine locales. The eighth control is the ABSENCE of a pair and it does carry a
  // word, because "no colour" is a state a reader has to be told. (2) THE CAP AND CLASH SENTENCES AGAIN: a rename refused
  // for a name another tag already holds, a rename over 64 characters, a half colour pair and a mark-inactive this caller
  // does not own are all refused by `TagService` or by the applied `p8_31` guards, and `features/tags/useTagPanel.ts`
  // prints the backend's own `detail` verbatim in every locale. Nothing in this group rewords one. (3) NO `Close` row: the
  // dialog's Close button asks `common.button.close.label`, the row SIX other dialogs of this app already ask instead of
  // spelling, which is what `R2`'s "the dialog buttons keep this app's own words" means in practice. (4) NO word for a
  // tag NAME here, and none for the pair names - there are no pair names.
  //
  // THE SEVEN NON-ENGLISH WORDS OF EACH ROW are this hand's choice, exactly as the tag group above and `R8.3`'s French,
  // German, Spanish and Portuguese were: no fetch, no translator, no dependency, and every one of them the owner's to
  // re-word. Two of them are worth naming because a reader will check: `zh` marks a tag inactive as 标记为停用 and `ja`
  // writes 名前を変更 / 無効にする, because "inactive" in this application means "marked, still in the table, hidden from the
  // picker" and not "deleted", and these two locales read a soft mark as 停用 / 無効 rather than as a removal.
  // THE SAME GROUP, RE-WORKED 2026-11-10 (`P8` STAGE C, docs/P8-PLAN.md section 63; the owner's words, verbatim: "I want to
  // see only the active tags and have a checkbox to hide/show the 'deleted' ones" and "Let's use the same terminology
  // 'inactive' is 'deleted' so we don't change it"). TWO changes, one key of them UNCHANGED. (1) `tags.manage.markInactive
  // .copy` keeps its key, its address (`DELETE /tags/{id}`) and the fact behind it (a MARK, and not a purge this application
  // cannot perform), and its NINE VALUES move to the word the notes table and the tree already use for the same act -- the
  // eight values of `menu.note.delete.label` / `menu.node.delete.label` (`Delete` / `Supprimer` / `Löschen` / `Eliminar` /
  // `Excluir` / 删除 / `Удалить` / 削除 / 삭제), which is what "we don't change it" means spelled out: the app has ONE word for
  // a soft delete on every screen, and a control that marks a tag is a soft delete. (2) ONE new row, `.tip`, the hover word
  // the hover word of the manager's own checkbox: `tags.manage.showDeleted.tip`, the THIRD of the three hover words of the app's
  // three ticks (`tree.panel.showDeleted.tip`, `notes.panel.showDeleted.tip` and this one) and the only dictionary row this act
  // writes. WHY IT IS `.tip` and not `.label`: it is a hover word under a control whose own label is a row this file already
  // holds, which is `R2`'s mix read the same way the two panels above it read it. THE COUNTS A RUN ANSWERS, and this comment
  // refuses to guess them: `.tip` and `MESSAGE_KEYS` move by the one new row, `.label` and `.copy` move NOT AT ALL (the re-word
  // changed VALUES and wrote no new sentence), and which per-language non-ASCII counts move is a reading of the run behind
  // this file, re-pointed in `messages.test.ts` beside each number it moved.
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
  // THE TICK'S OWN HOVER WORD, 2026-11-10 (`P8` STAGE C) -- the ONE new row this act writes, spelled on the shape of the two
  // hover words the other two ticks carry (`tree.panel.showDeleted.tip`, `notes.panel.showDeleted.tip`) and in the tag words
  // this group already uses (`étiquettes` / `Etiketten` / `etiquetas` / `标签` / `метки` / タグ / 태그). All nine are this hand's
  // choice, as every earlier non-English value was: no fetch, no translator, no dependency, and every one of them the owner's
  // to re-word.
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
