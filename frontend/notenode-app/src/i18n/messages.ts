/**
 * P8 ROW `R8.3` (`MASTER_PLAN` line 902, i18n) STAGE B: THE APP'S OWN STRINGS, IN A DICTIONARY (2026-11-07).
 *
 * WHY A KEY AND NOT THE SENTENCE. The owner's ruling on `docs/P8-PLAN.md` section 20's first question is "(b) --
 * key by identifier": a dictionary keyed by the English source text makes a reword a SILENT key change, and 111 of
 * this app's 276 user-visible strings are quoted VERBATIM inside test files. A key like `menu.node.rename.tip`
 * survives a reword; the sentence does not. So every string below has an identifier, both languages sit side by
 * side under it, and `msg(key)` answers the one for the locale the app is running in right now.
 *
 * WHAT THIS FILE IS NOT. It is not a translation service and it owns no locale: the locale, its storage and its
 * setter are `./locale.ts`'s, and this file only reads the answer through `currentAppLocale()`. Because that read
 * happens INSIDE the function, a caller that reads it from inside a Vue render (or from inside a `computed`) is
 * re-run when the language changes -- which is what makes a menu label follow the switch without a reload. It
 * fetches nothing and adds no dependency: `vue-i18n` is still 0 in `package.json`, the owner's ruling "(B)" from
 * the day before.
 *
 * WHICH STRINGS ARE HERE, and which are not yet. This stage carries the drawer and the toolbar: the six group
 * labels, every entry label and every entry tooltip -- 35 labels and 29 tooltips, plus this row's own `Language`
 * entry. It is tranche 3 of `docs/P8-PLAN.md` section 20's table, chosen first because it is the surface the
 * switch itself lives on and the one a press is supposed to change. The tranches NOT here, named rather than left
 * to be discovered: the confirm and refusal sentences (tranche 2, 42 units / 14 of them pinned), the attachments,
 * tree wiring, Vditor toolbar names and the search bar (tranche 4, 36 / 15), the `About` dialog and `Home`
 * (tranche 1, 7 / 1), and `HelpPage.vue` -- whose 41 units the owner ruled DOCUMENTATION and left in English.
 * Every string still outside this file is an English literal in the file that draws it, and the census of what
 * that costs sits in `./locale.ts`.
 *
 * ACCENTS, and the ruling that allows them. `fr_FR` text below carries é, è, ê, à and ç. That is allowed by
 * `docs/P8-PLAN.md` section 19, the owner's word "Update the ruling we use UTF-8", and it was re-measured the
 * same day rather than assumed: `index.html` declares UTF-8, 87 tracked source files already carried non-ASCII
 * bytes, and git answers its default encoding. The French here is plain punctuation apart from those accents --
 * straight apostrophes, no curly quotes, no non-breaking spaces -- because a diff and a commit message stay
 * readable when the decoration stays out.
 *
 * ADDED 2026-11-07, GROUP C OF THIS ROW's STRING TRANCHES (a NEW paragraph, because every line above it stands as
 * committed). The paragraph that named what was NOT here is now half stale, and it is left exactly as it was written
 * rather than rewritten. What it called tranche 2 -- the eight dialog headings, the three labels their inputs carry,
 * the sentences those dialogs show, the eight `alert(...)` refusals their openers raise, and the unsaved-changes
 * guard -- IS in this file now: 31 rows, 97 in all, landed as `docs/P8-PLAN.md` section 21's group C together with
 * this row's `R2` ruling (`.copy` is a legal suffix) and `R3` ruling (the app's own `Cancel` / `Confirm`, not
 * Quasar's pack). What is STILL outside this file, re-measured at this commit by the scratch census section 21 names
 * -- 92 units and 75 distinct rows, in four groups: **A**, 17 rows across `views/Home.vue`,
 * `components/AboutDialog.vue`, `views/NotFoundPage.vue`, the search placeholder, the two toolbar toggles and the
 * assistant placeholder; **B**, 33 rows across the panels, the tables, the two show-deleted ticks,
 * `PropertiesDialog.vue` and the history panels; **D**, 15 rows of attachments, upload notices and the editor's own
 * messages; **E**, 14 rows of export refusals, trash re-reads and the network and permission dialogs. `Close` is
 * outside still, and it is owed to whichever of those four moves it first. `HelpPage.vue`'s 52 units stay outside BY
 * RULING, not by omission.
 *
 * ADDED 2026-11-07, THE REST OF THE DIALOGS (a NEW paragraph; every line above it stands exactly as committed). The
 * "97 in all" above is the previous stop's number and it is left as written: this commit adds 35 rows, so the file
 * answers 132, in the suffix mix `R2` ruled -- 80 `.label`, 30 `.tip`, 22 `.copy` -- and 69 of the 132 French rows
 * carry an accent. What is STILL outside this file, re-measured at this commit by the same scratch census section 21
 * names: 64 units across 25 files, needing 57 distinct rows. **A** 12 rows / 14 units in 6 files (`views/Home.vue`,
 * `views/NotFoundPage.vue`, the search placeholder, the two toolbar toggles, the two assistant placeholders --
 * `components/AboutDialog.vue` now answers 0 units). **B** 26 rows / 30 units in 10 files (the panels, the tables,
 * the two show-deleted ticks, the history panels and what their openers speak -- `PropertiesDialog.vue`,
 * `HistoryDialog.vue` and `HistoryDiffPane.vue` each now answer 0 units). **D** 12 rows / 12 units in 4 files (the
 * upload notices and the editor's own messages -- `AttachmentDialog.vue` now answers 0 units). **E** 8 rows / 8 units
 * in 5 files (the export refusals, the trash re-reads and `api/permissionRefusal.ts` -- `NetworkErrorDialog.vue`,
 * `NotAuthorizedDialog.vue` and `RestoreRefusalDialog.vue` each now answer 0 units). Three of the sentences this act
 * moved were INVISIBLE to that census, and saying so is part of why this paragraph exists: its text-node rule stops
 * at 220 characters and at any `{{ }}`, so `NotAuthorizedDialog`'s paragraph, `AboutDialog`'s `User:` line and
 * `HistoryDiffPane`'s header words read as nothing and are named here as MOVED, not as new rows discovered later.
 * And the sentence above that says `Close` "is owed to whichever of those four moves it first" is now out of date in
 * the good way: `Close` landed in this commit as one row SIX dialogs ask instead of spelling --
 * `common.button.close.label` -- so no group owes it any more.
 *
 * ADDED 2026-11-07, THE HELP PAGE (a NEW paragraph; every line above it stands exactly as committed). The sentence
 * above that says `HelpPage.vue`'s 52 units "stay outside BY RULING" no longer states the ruling: the owner's word of
 * this day, "Add the translation for the Help/Documentation", moves `views/HelpPage.vue` in, and his answer of
 * 2026-11-07 ("(b) documentation, left in English") is superseded FOR THIS ONE SURFACE by his later word. The older
 * ruling stands exactly as written in `docs/P8-PLAN.md` section 21, and only he corrects it there. 46 rows, so this
 * file answers 178: 97 `.label`, 30 `.tip`, 51 `.copy`, and 98 of the 178 French rows carry an accent. The page needed
 * something no dialog needed: its sentences are BROKEN by the `<code>` tokens they carry -- the route it prints,
 * `Alt` / `Cmd` / `Ctrl`, `docs/MASTER_PLAN.md`, `dist/js/graphviz/viz.js`, `E = mc^2`, the fenced fences, the URL --
 * so a sentence is keyed as the FRAGMENTS between the tokens and the punctuation that joins the fragments stays in
 * the markup, where it is the same mark in either language. The census, re-run at this commit: `views/HelpPage.vue`
 * answers 7 units instead of 52, and all seven are TOKENS left as markup on purpose (`Alt`, `Cmd`, `Ctrl`, `Vditor`,
 * `E = mc^2`, `docs/MASTER_PLAN.md`, `github.com/boucaron/NoteNode`); the renderer keywords `flowchart, sequence,
 * erDiagram, mindmap, timeline` are words the EDITOR reads, so they sit in a dictionary row and not in the page. The
 * JOB is UNCHANGED by this act: still 64 units across 25 files needing 57 distinct rows -- **A** 12, **B** 26,
 * **D** 12, **E** 8. Two of the page's sentences claim work this application has since built ('history diff view --
 * parked in P8', 'Export / import, tags, autosave ... parked in P8'): they are TRANSLATED AS WRITTEN and the staleness
 * is named here, because restating what the product does is the owner's ruling and not this hand's.
 *
 * ADDED 2026-11-07, THE HISTORY DIALOG (a NEW paragraph; every line above it stands exactly as committed). The owner's
 * own reading of his screen -- "History dialog is not fully translated" -- was measured before anything was written, and
 * it is TRUE: both halves of that dialog still spelled 37 strings, in eight files, and NONE of them was in the
 * `docs/P8-PLAN.md` section 21 census, because that census's text-node rule stops at any `{{ }}`, its `return` rule
 * misses a two-line ternary, and its reject rule throws away a lowercase word like `nobody` or `never` as "an
 * identifier". `HistoryDialog.vue` answered 0 units in that census while printing three English sentences on the
 * screen. 37 NEW rows, so this file answers 215: 105 `.label`, 30 `.tip`, 80 `.copy`. The move also REUSES three rows
 * this file already held (`common.name.label`, `common.button.restore.label`, `common.button.diff.label`) instead of
 * writing a fourth copy of those words; two of the new ones (`common.state.live.label`, `common.state.deleted.label`)
 * are named for the
 * tree and the notes table as much as for this dialog, which is the point of the `common.` prefix -- `Live` and
 * `Deleted` are one fact and `./features/trash/trashLabels.ts` still spells its own copy of `Deleted`, which group E
 * or B may now take over from this row. What the act moved, and what it did NOT: the network-error copy the two
 * history panels build (`'URL was = ' + url + ' error = ' + error`) is still English and still belongs to group E's
 * move, and so is every sentence the BACKEND writes -- a refused restore prints `api/revisionAdoption.ts`'s reading of
 * the answer's own `detail`, which no dictionary row of this file can translate. Vditor's own preview chrome is the
 * same story from the other side: `./features/history/useHistoryPreview.ts` still carries no `cdn` option, so its
 * language file still comes from `https://unpkg.com/vditor@4.0.1` and Vditor fixes that language when an instance is
 * BUILT -- `R4`'s one line is still unwritten and it belongs to STAGE D's commit.
 *
 * ADDED 2026-11-07, GROUP D (a NEW paragraph; every line above it stands exactly as committed). The owner's report
 * "recheck the attachment dialogs too", measured before writing: `AttachmentDialog.vue` answers 0 units and asks 7 times
 * -- the DIALOG is translated; what was still English is the surface behind it. 12 NEW rows, so this file answers 227:
 * 107 `.label`, 32 `.tip`, 88 `.copy`. The three attachment-table headers, the sentence its three failure paths speak,
 * the two hover words this application writes on its OWN Vditor toolbar buttons (`tip:`), the two upload notices, the
 * editor's two save answers and its two refusals. Two asks REUSE rows already here (`history.table.createdDate.label`
 * for 'Created At', `history.preview.loading.copy` for the editor's `# Loading`) rather than writing a second copy of a
 * word, and `attachment.table.type.label` is the one row this commit adds where French spells the English word -- 'Type'
 * -- so the "same word in both languages" list is FIVE keys now, pinned rather than hidden. What this commit does NOT
 * translate, named: the `'URL was = ' + url + ' error = ' + error` line `./features/editor/useMarkdownEditor.ts` and the
 * two history panels build (group E's, and it is ONE sentence three hosts share), everything the BACKEND writes, and
 * Vditor's own toolbar and preview chrome -- which fixes its language when an instance is BUILT, so even these two new
 * `tip` rows only move on a rebuild. `R4`'s line is still unwritten.
 *
 * ADDED 2026-11-07, GROUP B (a NEW paragraph; every line above it stands exactly as committed). The owner's word was
 * "The buttons/checkboxes in the Tree node and list of notes are not done", then "Do the whole thing": SIX files, the two
 * panels and the four pieces of screen copy they draw. 14 NEW rows, so this file answers 241: 114 `.label`, 35 `.tip`,
 * 92 `.copy`. The two panel headings (`Tree Nodes`, `Notes`), the show-deleted tick's own label (ONE row asked by BOTH
 * panels -- the census counted it as one shared word long before this commit did), the two tooltips under those ticks, the
 * Notes panel's `History` tooltip, the four `Selection cleared: ...` sentences these two panels print in their caption
 * line, and the four words the mobile mode chip prints (`Desktop`, `Tree`, `Editor`, `AI`). FOUR asks REUSE rows already
 * here rather than writing a second copy of a word: `common.history.label` for the two panels' `History` buttons,
 * `menu.node.history.tip` for the tree panel's `Read the saved versions of a folder`, `common.title.label` for the notes
 * table's `Title` column, `common.state.deleted.label` for the word a marked row prints in both tables. `notes.panel.title.label`
 * is the SECOND row this dictionary answers with the same word in both languages out of a panel heading -- French writes
 * 'Notes' as English does -- so the "same word in both languages" list is SIX keys now, pinned rather than hidden.
 *
 * ADDED 2026-11-07, GROUP A (a NEW paragraph; every line above it stands exactly as committed). The owner's report was
 * "There is still a 'Search notes...' place holder that is not translated for french" and his letter naming the act was
 * "B" -- the whole of group A, not the one placeholder: SIX files, 14 census units, 15 asks. 11 NEW rows, so this file
 * answers 252: 121 `.label`, 35 `.tip`, 96 `.copy`. The Welcome page's heading and its one-line description, the 404 page's
 * two lines, the chrome's brand word and its two toggle words (`aria-label="Toggle sidebar"`, `title="Toggle AI"`), the
 * search box's own hint, and the two words BOTH layouts print in the assistant panel ('Assistant', 'Not implemented yet.
 * ...' -- ONE row each, asked twice). TWO asks REUSE rows already here rather than writing a second copy of a word:
 * `help.button.login.label` ('Login', the word the Help page's own button already asks) and `menu.group.help.label` ('Help'
 * / 'Aide', the `Help` menu group's own heading). ONE unit is a CENSUS MISS this act found and names without correcting the
 * script: the `alt` attribute of the picture in `views/NotFoundPage.vue` -- the scratch census's attribute rule carries no
 * `alt`, so it never counted the words a screen reader reads; it is keyed as `page.notFound.image.label`. TWO more same-word
 * keys land: the brand 'NoteNode' and 'Assistant' (French spells both as English writes them), so that list is EIGHT keys.
 * `views/Home.vue` carries NO `alt` on its picture at all -- named as a finding, and inventing those words is the owner's
 * call and not this file's.
 *
 * ADDED 2026-11-07, GERMAN (`R8.3`, the owner's word "Ok now I want you to add the German language"). Every one of the
 * 252 rows this file already answered gains a THIRD value, and the `satisfies` line at the bottom of the table is the one
 * committed line this act had to rewrite: it now reads `{ en: string; fr: string; de: string }`, because that line is what
 * makes `vue-tsc` refuse a half-written row, and a language cannot be landed in pieces while it reads as it does. The
 * 252 German values are THIS HAND'S WORDS, written the way it wrote the French, and every one of them is the owner's to
 * change -- no German was fetched, no translator was called: `node_modules/quasar/lang/de.js` (75 packs ship there, this
 * hand counted 74 `.js` files today) and the git-ignored mirror `public/vditor/dist/js/i18n/de_DE.js` (12 files) were
 * already installed. Six NEW rows land for the control the owner ruled -- "I don't want a cycle, I want to have each
 * language selectable" -- one entry per language, each label spelled in its own language. THE TWO ROWS OF THE TOGGLE
 * ENTRY THAT ENTRY REPLACED STAND EXACTLY AS COMMITTED and gained only their German value: no file asks them any more,
 * and nothing was deleted. WHAT MOVED VISIBLY, said plainly: prettier re-wrapped 37 of the 174 one-line rows, because a
 * third value pushes them past its 120-column printWidth -- the words of those rows are byte-for-byte what they were, the
 * LINE BREAKS moved, and this file is no longer the file `git diff --numstat` could call a pure append. WHAT IS STILL NOT
 * GERMAN: group E's 8 rows in 5 files and group D's 2 rows in 2 files (the strings the switch still does not reach), the
 * `'URL was = ' ... ' error = '` sentence five files build, every sentence the BACKEND writes, and Vditor's own chrome,
 * which fixes its language when an instance is BUILT.
 *
 * ADDED 2026-11-07, GROUP E (`R8.3`, the owner naming the LAST WHOLE GROUP of this row's string job, on the one
 * recommendation put in chat at that stop). 7 NEW rows, so this file answers 265: 124 `.label`, 38 `.tip`, 103 `.copy`.
 * The two export refusals, the refusal of a picked folder the delete marked, and the four sentences the trash re-reads
 * speak when the marking or the restore SUCCEEDED and the re-read after it did not. ONE of the eight census units that
 * group carried is NOT a row, and the reason is measured rather than chosen: `api/permissionRefusal.ts`'s
 * `PERMISSION_REFUSAL_DETAIL` is the value this application COMPARES the backend's own `detail` against
 * (`isPermissionRefusal`), so putting a locale into that constant would make the 403 gate answer `false` in French and
 * in German -- and the sentence the user actually READS on that dialog already comes from
 * `common.refusal.notAuthorized.copy`, 15 rows above. So the constant stands as the backend's English and that unit
 * closes as STAGE E -- the sentences the backend writes -- with its number written down, which is the honest reading of
 * the census line that counted it. THREE of the seven German values carry no umlaut at all (`export.note.none.copy`,
 * `trash.reread.folderRestore.copy`, `trash.reread.noteRestore.copy`) and are counted in the 265 rather than in the
 * German count -- read off the list, not derived. WHAT THIS ACT STILL DOES NOT TRANSLATE, unchanged from the paragraph
 * above it: the `'URL was = ' ... ' error = '` sentence SIX call sites in FIVE files build (group D's leftover, which
 * needs its own ruling because it interpolates two values and cannot be one plain row), every sentence the BACKEND
 * writes, and Vditor's own chrome, which fixes its language when an instance is BUILT.
 *
 * ADDED 2026-11-08, PORTUGUESE (`R8.3`, the owner's word "ok now let's do the Portuguese", landing on his earlier "yes,
 * one at a time in the given order", which named portuguese, spanish and italian). Every one of the 283 rows this file
 * already answered gains a FIFTH value, and the `satisfies` line at the bottom of the table is rewritten AGAIN -- it now
 * reads `{ en: string; fr: string; de: string; es: string; pt: string }`, and it remains the one committed line an act of
 * this kind cannot leave alone, because it is exactly what makes `vue-tsc` refuse a half-written row. 2 NEW rows land for
 * the fifth language's own menu entry: `menu.view.langPortuguese.label` ('Português', spelled in its own language in all
 * five locales, the same decision `langEnglish` / `langFrench` / `langGerman` / `langSpanish` carry) and
 * `menu.view.langPortuguese.tip`. THE PORTUGUESE HERE IS pt-BR, and the reason is a disk reading and not a preference:
 * Quasar's own pack is `node_modules/quasar/lang/pt-BR.js` (`isoName: 'pt-BR'`, `nativeName: 'Português (BR)'`) and the
 * git-ignored mirror `public/vditor/dist/js/i18n/` holds 12 files of which the only Portuguese one is `pt_BR.js` -- there
 * is no `pt_PT.js` there, which is the measured reason the recommendation this row took said 'pt-BR' and not 'pt'. THE
 * 283 PORTUGUESE VALUES AND THE 2 NEW ROWS ARE THIS HAND'S WORDS, written the way this hand wrote the French, the German
 * and the Spanish, and every one of them is the owner's to change: no Portuguese was fetched, no translator was called,
 * nothing was installed. Where this hand had to choose a word it took the FRAMEWORK'S OWN where the framework owns one --
 * 'Cancelar', 'Fechar', 'Sem valor', 'Buscar', 'Atualizar' are read off `quasar/lang/pt-BR.js` and Vditor's `pt_BR.js`
 * rather than remembered -- and it padded the eight monospaced labels of the folder-history block to that block's own
 * longest Portuguese word: 'Substituído:' is 12 characters, so every one of those eight carries its padding to 12.
 * WHAT MOVED VISIBLY, said plainly as the German paragraph above it said it: prettier re-wrapped rows of this table,
 * because a fifth value pushes them past its 120-column printWidth. The words of the rows this act did not write are
 * byte-for-byte what they were -- measured at this stop, 283 rows read for their `en`, `fr`, `de` and `es` values, 0 of
 * them moved -- and only the LINE BREAKS moved. WHAT IS STILL NOT TRANSLATED, unchanged from the paragraph above it: the
 * `'URL was = ' ... ' error = '` sentence SIX call sites in FIVE files build, every sentence the BACKEND writes, and
 * Vditor's own chrome, which fixes its language when an instance is BUILT.
 *
 * ADDED 2026-11-08, SIMPLIFIED CHINESE (`R8.3`, the owner's word "Yes for languages the limit does not make sense. Ok start
 * the job", on his ruling "yes, one at a time in the given order" and on the order named at this stop: zh-CN, then ru, then
 * ja, then ko). Every one of the 285 rows this file already answered gains a SIXTH value, and the `satisfies` line at the
 * bottom of the table is rewritten AGAIN -- it now reads `{ en: string; fr: string; de: string; es: string; pt: string; zh:
 * string }`, and it remains the one committed line an act of this kind cannot leave alone, because it is exactly what makes
 * `vue-tsc` refuse a half-written row. 2 NEW rows land for the sixth language's own menu entry: `menu.view.langChinese.label`
 * (中文, spelled in its own language in all six locales, the same decision `langEnglish` / `langFrench` / `langGerman` /
 * `langSpanish` / `langPortuguese` carry) and `menu.view.langChinese.tip`. THE CHINESE HERE IS zh-CN, and the reason is a
 * disk reading and not a preference: Quasar's own pack is `node_modules/quasar/lang/zh-CN.js` (`isoName: 'zh-CN'`,
 * `nativeName: 中文（简体）`) and the git-ignored mirror `public/vditor/dist/js/i18n/` holds 12 files, of which the Simplified
 * Chinese one is `zh_CN.js`; Quasar ships `zh-CN.js` and `zh-TW.js` and NO plain `zh.js`, so a bare 'zh' row would name a
 * pack that is not on this disk, and `zh-TW` is a locale this application does not open in this act. THE 285 CHINESE VALUES
 * AND THE 2 NEW ROWS ARE THIS HAND'S WORDS, written the way this hand wrote the French, the German, the Spanish and the
 * Portuguese, and every one of them is the owner's to change: no Chinese was fetched, no translator was called, nothing was
 * installed. Where this hand had to choose between the framework's word and its own it took the FRAMEWORK'S OWN where the
 * framework owns one -- '取消' and '关闭' are read off `quasar/lang/zh-CN.js` (`label.cancel`, `label.close`) rather than
 * remembered, the same way 'Cancelar' and 'Fechar' were read off the Portuguese pack. And it padded the eight monospaced
 * labels of the folder-history block to that block's own longest Chinese label: 文件夹： is 4 characters, so every one of
 * those eight carries its padding to 4 -- a width PER LANGUAGE, which is what those rows already were. WHAT MOVED VISIBLY,
 * said plainly as the paragraph above it said it: prettier re-wrapped rows of this table, because a sixth value pushes them
 * past its 120-column printWidth. MEASURED at this stop, row by row, before and after: 33 of the 285 old rows were on ONE
 * line and are still on one line, 30 were on ONE line and are EIGHT now (the key line, six language lines, the closing line),
 * and 222 were already across several lines and gained exactly one. The WORDS of those rows are byte-for-byte what they were -- every one of the 285 old rows read for its `en`,
 * `fr`, `de`, `es` and `pt` value and compared with the file as it stands after the act, 0 of them moved -- and only the LINE
 * BREAKS moved. WHAT IS STILL NOT TRANSLATED, unchanged from the paragraph above it: the `'URL was = ' ... ' error = '`
 * sentence SIX call sites in FIVE files build, every sentence the BACKEND writes, and Vditor's own chrome, which fixes its
 * language when an instance is BUILT.
 *
 * ADDED 2026-11-08, RUSSIAN (`R8.3`, the owner's word "Ok zh-CN done, now start the next item", on his ruling "yes, one at a
 * time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko). Every one of the 287 rows
 * this file already answered gains a SEVENTH value, and the `satisfies` line at the bottom of the table is rewritten AGAIN -- it
 * now reads across eight lines as `{ en: string; fr: string; de: string; es: string; pt: string; zh: string; ru: string }`, and it
 * remains the one committed line an act of this kind cannot leave alone, because it is exactly what makes `vue-tsc` refuse a
 * half-written row. 2 NEW rows land for the seventh language's own menu entry: `menu.view.langRussian.label` ('Русский', spelled in
 * its own language in all seven locales, the same decision `langEnglish` / `langFrench` / `langGerman` / `langSpanish` /
 * `langPortuguese` / `langChinese` carry) and `menu.view.langRussian.tip`. THE RUSSIAN HERE IS plain `ru`, and the reason is a disk
 * reading and not a preference: Quasar's own pack is `node_modules/quasar/lang/ru.js` (`isoName: 'ru'`, `nativeName: 'русский'`) and
 * Quasar ships NO `ru-RU.js` among the 74 `.js` packs in that folder, while the git-ignored mirror `public/vditor/dist/js/i18n/`
 * holds 12 files of which the only Russian one is `ru_RU.js` -- so the app-side spelling is the Quasar one and the name Vditor
 * loads is its own, and `ru` is the only locale of the seven whose two halves spell the language differently in OPPOSITE directions
 * from `pt-BR`, where both halves carry a region. THE 287 RUSSIAN VALUES AND THE 2 NEW ROWS ARE THIS HAND'S WORDS, written the way
 * this hand wrote the French, the German, the Spanish, the Portuguese and the Chinese, and every one of them is the owner's to
 * change: no Russian was fetched, no translator was called, nothing was installed. Where this hand had to choose a word it took the
 * FRAMEWORK'S OWN where the framework owns one -- 'Отмена', 'Закрыть' and 'Нет значения' are read off `quasar/lang/ru.js`
 * (`label.cancel`, `label.close`, `label.noValue`) rather than remembered, the same way '取消' and '关闭' were read off the Chinese
 * pack -- and it padded the eight monospaced labels of the folder-history block to that block's own longest Russian label:
 * 'Родитель:' is 9 characters, so every one of those eight carries its padding to 11 columns, which is what the English block of
 * that group already was. One choice is named rather than slipped through: `menu.view.language.label` in Russian reads 'Язык:
 * русский', naming the language the screen IS answering the way `fr` ('Langue : français') and `zh` ('语言：中文') do, while the
 * `de` / `es` / `pt` rows of that key name English -- those three rows stand exactly as committed and this act did not touch them.
 * WHAT MOVED VISIBLY, said plainly as the two paragraphs above it said it: prettier re-wrapped rows of this table, because a seventh
 * value pushes them past its 120-column printWidth. MEASURED at this stop, row by row, before and after: every one of the 287 old
 * rows was read for its `en`, `fr`, `de`, `es`, `pt` and `zh` value and compared with the file as it stands after the act -- 0 of
 * them moved, byte for byte -- and only the LINE BREAKS moved. WHAT IS STILL NOT TRANSLATED, unchanged from the paragraph above it:
 * the `'URL was = ' ... ' error = '` sentence SIX call sites in FIVE files build, every sentence the BACKEND writes, and Vditor's own
 * chrome, which fixes its language when an instance is BUILT -- the half a live browser reading measured for Chinese on
 * 2026-11-08 and has NOT measured for Russian.
 *
 * ADDED 2026-11-08, JAPANESE (`R8.3`, the owner's word "ru done, start ja", on his ruling "yes, one at a time in the given
 * order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko). Every one of the 289 rows this file already
 * answered gains an EIGHTH value, and the `satisfies` line at the bottom of the table is rewritten AGAIN -- it names EIGHT
 * locales now, across the ten lines of its own block, and it remains the one committed line an act of this kind cannot leave
 * alone, because it is exactly what makes `vue-tsc` refuse a half-written row. 2 NEW rows land for the eighth language's own menu
 * entry: `menu.view.langJapanese.label` (日本語, spelled in its own language in all eight locales, the same decision `langEnglish`
 * / `langFrench` / `langGerman` / `langSpanish` / `langPortuguese` / `langChinese` / `langRussian` carry) and
 * `menu.view.langJapanese.tip`. THE JAPANESE HERE IS plain `ja`, and the reason is a disk reading and not a preference: Quasar's
 * own pack is `node_modules/quasar/lang/ja.js` (`isoName: 'ja'`, `nativeName: 日本語 (にほんご)`) and Quasar ships NO `ja-JP.js`
 * among the 74 `.js` packs in that folder, while the git-ignored mirror `public/vditor/dist/js/i18n/` holds 12 files of which the
 * only Japanese one is `ja_JP.js` -- so `ja` is the SECOND locale whose two halves spell the language their own way, after plain
 * `ru`, and the opposite of `pt-BR` and `zh-CN`, where both halves carry a region. THE 291 JAPANESE VALUES AND THE 2 NEW ROWS ARE
 * THIS HAND'S WORDS, written the way this hand wrote the French, the German, the Spanish, the Portuguese, the Chinese and the
 * Russian, and every one of them is the owner's to change: no Japanese was fetched, no translator was called, nothing was
 * installed. Where this hand had to choose a word it took the FRAMEWORK'S OWN where the framework owns one -- 'キャンセル',
 * '閉じる' and '値なし' are `label.cancel`, `label.close` and `label.noValue` read off `quasar/lang/ja.js` rather than
 * remembered, the same borrowing 'Отмена' / 'Закрыть' / 'Нет значения' took from the Russian pack and 取消 / 关闭 took from the
 * Chinese one. And it padded the eight monospaced labels of the folder-history block to that block's own longest Japanese label:
 * フォルダ： is 5 characters, so every one of those eight carries its padding to 5 columns -- a width PER LANGUAGE, which is what
 * `zh` (4) and `ru` (11) already were. WHAT MOVED VISIBLY, said plainly as the three paragraphs above it said it: prettier
 * re-wrapped rows of this table, because an eighth value pushes them past its 120-column printWidth. MEASURED at this stop, row
 * by row, before and after: every one of the 289 old rows was read for its `en`, `fr`, `de`, `es`, `pt`, `zh` and `ru` value and
 * compared with the file as it stands after the act -- 0 of them moved, byte for byte -- and only the LINE BREAKS moved. 12 of
 * the 289 old rows stood on ONE line before this act: 4 of them still do, 8 became many, and the 277 rows that were already
 * across several lines gained exactly one. The VALUE census re-taken the same way reads 2,023 filled language fields before this
 * act and 2,328 after, counting one pair per row per language and nothing else -- `src/i18n/messages.test.ts` names the method,
 * because a scan of raw lines over this file answers a different number and the difference is said out loud there rather than
 * hidden. WHAT IS STILL NOT TRANSLATED, unchanged from the paragraph above it: the `'URL was = ' ... ' error = '` sentence SIX
 * call sites in FIVE files build, every sentence the BACKEND writes, and Vditor's own chrome, which fixes its language when an
 * instance is BUILT -- the half a live browser reading measured for Chinese and for Russian on 2026-11-08 and has NOT measured
 * for Japanese.
 *
 * ADDED 2026-11-08, KOREAN (`R8.3`, the owner's word "close ja, start next item", on his ruling "yes, one at a time in the given
 * order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko -- ko is the FOURTH and LAST of the four). Every
 * one of the 291 rows this file already answered gains a NINTH value, and the `satisfies` block at the bottom of the table is
 * opened AGAIN -- it names NINE locales now, across the fourteen lines of its own block (`} satisfies Record<` through `>;`, read
 * at this stop), and what this act did to it was ADD ONE LINE `ko: string;` with ZERO lines removed, which is said here because
 * the paragraph above this one called it a rewrite and the diff answers it as an append. It remains the thing that makes vue-tsc
 * refuse a half-written row. 2 NEW rows land for the
 * ninth language's own menu entry: `menu.view.langKorean.label` (한국어, spelled in its own language in all nine locales, the same
 * decision `langEnglish` / `langFrench` / `langGerman` / `langSpanish` / `langPortuguese` / `langChinese` / `langRussian` /
 * `langJapanese` carry) and `menu.view.langKorean.tip`. THE KOREAN HERE IS ko-KR, and the reason is a disk reading and not a
 * preference: Quasar's own pack is `node_modules/quasar/lang/ko-KR.js` (`isoName: 'ko-KR'`, `nativeName: '한국어'`) and Quasar ships
 * NO plain `ko.js` among the 74 `.js` packs in that folder, while the git-ignored mirror `public/vditor/dist/js/i18n/` holds 12
 * files of which the only Korean one is `ko_KR.js` -- so `ko-KR` is the THIRD locale whose BOTH halves carry a region, beside
 * `pt-BR` and `zh-CN`, and a bare 'ko' would name a Quasar pack that is not on this disk, which is the same measured reason 'pt'
 * and 'zh' are refused. THE 291 KOREAN VALUES AND THE 2 NEW ROWS ARE THIS HAND'S WORDS, written the way this hand wrote the
 * French, the German, the Spanish, the Portuguese, the Chinese, the Russian and the Japanese, and every one of them is the owner's
 * to change: no Korean was fetched, no translator was called, nothing was installed. Where this hand had to choose a word it took
 * the FRAMEWORK'S OWN where the framework owns one -- '취소', '닫기' and '값 없음' are `label.cancel`, `label.close` and
 * `label.noValue` read off `quasar/lang/ko-KR.js` rather than remembered, the same borrowing 'キャンセル' / '閉じる' / '値なし'
 * took from the Japanese pack. And it padded the eight monospaced labels of the folder-history block to that block's own longest
 * Korean label plus one spare column: 이름: is 3 characters, so every one of those eight carries its padding to 4 columns -- a
 * width PER LANGUAGE, which is what `zh` (4) and `ja` (5) already were. WHAT MOVED VISIBLY, said plainly as the three paragraphs
 * above it said it: prettier re-wrapped rows of this table, because a ninth value pushes them past its 120-column printWidth.
 * MEASURED at this stop, row by row, before and after: every one of the 291 old rows was read for its `en`, `fr`, `de`, `es`, `pt`,
 * `zh`, `ru` and `ja` value and compared with the file as it stands after the act -- 0 of them moved, byte for byte -- and only the
 * LINE BREAKS moved. 4 of the 291 old rows stood on ONE line before this act: 1 of them still does (`common.yes.label`), 3 became
 * many. The VALUE census re-taken the same way reads 2,328 filled language fields before this act and 2,637 after, counting one
 * pair per row per language and nothing else. WHAT IS STILL NOT TRANSLATED, unchanged from the paragraph above it: the
 * `'URL was = ' ... ' error = '` sentence SIX call sites in FIVE files build, every sentence the BACKEND writes, and Vditor's own
 * chrome, which fixes its language when an instance is BUILT -- the half a live browser reading measured for Chinese and for
 * Russian on 2026-11-08, has NOT measured for Japanese, and has NOT measured for Korean.
 */

import { APP_LOCALE_DEFAULT, currentAppLocale } from './locale';
import type { AppLocale } from './locale';

/** One row per string: the identifier, then the two languages. The `satisfies` below is not decoration -- it is
 *  what makes vue-tsc refuse a row that forgot one language, and the reason `msg` can trust a row. Adding a
 *  locale to `AppLocale` is refused here too, which is the point: a new language means new rows, on purpose.
 *  ADDED 2026-11-07 (GERMAN, `R8.3`): "the two languages" above is the fact as the stop that wrote it named it, and it
 *  stands. The table now answers THREE, and every one of its rows carries all three. */
/**
 * SPLIT 2026-11-10 (a NEW comment block, placed AFTER the header block above, which stands exactly as committed).
 * The owner ruled his split posture the day before -- "split question: we split when we can and when it makes
 * sense," -- and his answer "A" to `docs/P8-PLAN.md` ASK 124 named THIS file as the first cut, at the seam this
 * header already described: the keys carry their own namespaces. So the ONE `const MESSAGES` statement this file
 * used to hold -- `:337` to `:4073`, 3,737 lines, its body `:338`-`:4059` at 3,722 -- is now 27 modules under
 * `./messages/` (plus `./messages/row.ts`), every row moved BYTE FOR BYTE with the comment that preceded it.
 * Two of those modules are a SECOND cut, made because the plan ordered any module standing over about 260
 * lines to be re-grouped at its own second-level seam: `menu.view`'s language rows stood 307 lines in one
 * module and divide at the seam their OWN comments draw -- the submenu's words and the three entries it was
 * built with (2026-11-07, `R8.3`), against the six locales that arrived after them (2026-11-08, `R8.3`), each
 * carrying its own `NEW` note -- and `common.button.*` came out of `common` for the same reason, the file
 * standing 262. This file is the composer: it still exports `MessageKey`, `MESSAGE_KEYS`, `MESSAGE_LOCALE_FIELDS`
 * and `msg`, no caller of this dictionary moved, and the nine-field shape every row carries now sits in
 * `./messages/row.ts`, so the same refusal -- a row that forgets a language -- holds in every module. What this
 * file keeps is its own history above, the assembly below and the helpers below that, which is why it stands
 * over the gate's 250-line aim on purpose: the history of these strings belongs where the strings are composed.
 */
import type { MessageRow } from './messages/row';
import { menuGroup } from './messages/menuGroup';
import { menuViewLanguage } from './messages/menuViewLanguage';
import { menuViewLanguageAdded } from './messages/menuViewLanguageAdded';
import { menuViewScreen } from './messages/menuViewScreen';
import { menuNote } from './messages/menuNote';
import { menuNode } from './messages/menuNode';
import { menuOther } from './messages/menuOther';
import { dialogNetworkError } from './messages/dialogNetworkError';
import { dialogNote } from './messages/dialogNote';
import { dialogNode } from './messages/dialogNode';
import { dialogPropertiesAbout } from './messages/dialogPropertiesAbout';
import { dialogOther } from './messages/dialogOther';
import { helpShortcuts } from './messages/helpShortcuts';
import { helpMarkdown } from './messages/helpMarkdown';
import { helpSignInDocs } from './messages/helpSignInDocs';
import { helpNotBuiltTable } from './messages/helpNotBuiltTable';
import { historyFolder } from './messages/historyFolder';
import { historyDiff } from './messages/historyDiff';
import { historyOther } from './messages/historyOther';
import { commonButtons } from './messages/commonButtons';
import { commonWords } from './messages/commonWords';
import { tagsWords } from './messages/tagsWords';
import { editorWords } from './messages/editorWords';
import { trashAlert } from './messages/trashAlert';
import { layoutPageNotes } from './messages/layoutPageNotes';
import { exportChromeAttachment } from './messages/exportChromeAttachment';
import { treeHomeBrowseSearch } from './messages/treeHomeBrowseSearch';

const MESSAGES = {
  ...menuGroup,
  ...menuViewLanguage,
  ...menuViewLanguageAdded,
  ...menuViewScreen,
  ...menuNote,
  ...menuNode,
  ...menuOther,
  ...dialogNetworkError,
  ...dialogNote,
  ...dialogNode,
  ...dialogPropertiesAbout,
  ...dialogOther,
  ...helpShortcuts,
  ...helpMarkdown,
  ...helpSignInDocs,
  ...helpNotBuiltTable,
  ...historyFolder,
  ...historyDiff,
  ...historyOther,
  ...commonButtons,
  ...commonWords,
  ...tagsWords,
  ...editorWords,
  ...trashAlert,
  ...layoutPageNotes,
  ...exportChromeAttachment,
  ...treeHomeBrowseSearch,
} satisfies Record<string, MessageRow>;

/** Every string this dictionary answers, as a type. A caller cannot ask for a key that is not here (vue-tsc
 *  refuses it), and a row cannot be written in one language only (the `satisfies` above refuses it). */
export type MessageKey = keyof typeof MESSAGES;

/** The same list, at runtime, in the order the table writes it -- for a test that wants to ask EVERY key rather
 *  than the handful a reviewer would pick. */
export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

/** Which field of a row THIS LOCALE reads. ADDED 2026-11-08 (`R8.3`, PORTUGUESE): `AppLocale` spells the fifth locale
 *  `pt-BR`, because that is the spelling both frameworks this app leans on actually ship (`node_modules/quasar/lang/pt-BR.js`
 *  answers `isoName: 'pt-BR'`, and the mirror file Vditor loads is `pt_BR.js`), while the rows of `MESSAGES` above spell their
 *  five values `en` / `fr` / `de` / `es` / `pt` -- the short language code the first four already use. Both spellings are true
 *  and they are not the same string, so the mapping gets ONE owner here instead of a `===` inside `msg` below and a second
 *  guess in every caller (D-26). Four of the five entries answer themselves; `pt-BR` is the one name that has to be said.
 *  The keys of this table are `AppLocale`'s own, so adding a locale to `./locale.ts` without saying which field it reads is a
 *  type error here and not a runtime surprise on a screen.
 *  RE-POINTED 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): the NINTH locale arrived, spelled
 *  `ko-KR` in `AppLocale` because Quasar ships `ko-KR.js` (`isoName: 'ko-KR'`) and no plain `ko.js`, and spelled `ko` in the rows
 *  because every field name above is a short code -- the same two-spelling shape `pt-BR` -> `pt` and `zh-CN` -> `zh` already carry,
 *  and the eighth mapping of this table. */
const MESSAGE_LOCALE_FIELDS: Record<AppLocale, 'en' | 'fr' | 'de' | 'es' | 'pt' | 'zh' | 'ru' | 'ja' | 'ko'> = {
  en: 'en',
  fr: 'fr',
  de: 'de',
  es: 'es',
  'pt-BR': 'pt',
  'zh-CN': 'zh',
  ru: 'ru',
  ja: 'ja',
  'ko-KR': 'ko',
};

/** The string the application shows for this key, in the language the application is in. Read at CALL time for
 *  the same reason `src/flags.ts` and `./locale.ts` read at call time: a value a test cannot move is a value
 *  nobody verifies, and a read a Vue render can see is what re-draws a screen when the language changes.
 *  The `??` is a net, not a design: `MESSAGES` cannot answer `undefined` today -- `AppLocale` is `en` / `fr` and
 *  every row carries both -- and if a third locale is ever added, this line falls back to the named default
 *  instead of rendering `undefined` on a screen.
 *  ADDED 2026-11-07 (GERMAN, `R8.3`): that third locale arrived, so the net was tested rather than left a prediction --
 *  `AppLocale` answers `en` / `fr` / `de` now, every row carries all three, and the `??` still answers nothing on a
 *  screen.
 *  RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the fifth locale arrived and the net was tested again -- and this time IT
 *  CAUGHT SOMETHING. With `locale === 'pt-BR'`, `row[locale]` answers `undefined`, because no field of a row is spelled
 *  `pt-BR`: the row spells `pt`. Left exactly as written, every Portuguese press would have rendered ENGLISH on a screen
 *  through a net that had never fired in the German or Spanish acts -- and `src/i18n/messages.test.ts`'s own "every key
 *  answers a non-empty string in all five languages" loop would have passed anyway, because an English word is not empty.
 *  What this line reads now is `MESSAGE_LOCALE_FIELDS` above. The net is still a net, and it is still un-fired: every one of
 *  the 285 rows answers all five locales. */
export function msg(key: MessageKey): string {
  const row = MESSAGES[key];
  const locale: AppLocale = currentAppLocale();
  return row[MESSAGE_LOCALE_FIELDS[locale]] ?? row[MESSAGE_LOCALE_FIELDS[APP_LOCALE_DEFAULT]];
}
