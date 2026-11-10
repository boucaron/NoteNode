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

export const treeHomeBrowseSearch = {
  /* THE TWELVE SENTENCES CENSUS #3 COULD NOT READ (2026-11-07, the owner's word "Finish all the sentences remaining").
     Every one of them is a failure this application shows in THIS dialog -- the same `NetworkErrorDialog` whose heading
     and body rows sit above -- and every one was written as a template literal (or, the one exception below, as a
     `Notify` message), which is why the scratch census of `docs/P8-PLAN.md` section 21 never counted a single one: it
     read single-quoted strings only. MEASURED with `C:/msys64/tmp/p8_r810_census4.py`: 21 units / 11 files, 7 of them
     `HelpPage` ruled out, 1 the closed backend comparison constant `api/permissionRefusal.ts`, 1 the false
     `[attr:text]` hit in `features/editor/vditorConfig.ts` -- 12 real units in 8 files, needing 13 rows because the
     `URL = ..., error = ...` sentence interpolates TWO values and is cut in two. THE SHAPE: a row whose value ends at
     the interpolation point ('Failed to rename node (id=') and the code supplying the value and the closing bracket,
     the idiom `history.folder.noneIsRootStart.copy` and `history.diff.countNewer.copy` already use. ONE row is spelled
     the SAME in all three languages ('URL = ') because an address label is an address label -- it joins the
     same-word list `./messages.test.ts` pins, named rather than let pass. Every French and German word below is this
     hand's choice, the owner's to change, exactly as the 268 above were. */
  'browse.tree.loadFailed.copy': {
    en: 'Error loading tree',
    fr: "Erreur lors du chargement de l'arborescence",
    de: 'Fehler beim Laden des Baums',
    es: 'Error al cargar el árbol',
    pt: 'Erro ao carregar a árvore',
    zh: '加载树时出错',
    ru: 'Ошибка загрузки дерева',
    ja: 'ツリーの読み込みでエラー',
    ko: '트리를 불러오던 중 오류',
  },
  'browse.tree.notesLoadFailedPrefix.copy': {
    en: 'Failed to load notes for node ',
    fr: 'Échec du chargement des notes pour le nœud ',
    de: 'Laden der Notizen für den Knoten fehlgeschlagen ',
    es: 'No se pudieron cargar las notas del nodo ',
    pt: 'Falha ao carregar as notas do nó ',
    zh: '无法加载该节点的笔记 ',
    ru: 'Не удалось загрузить заметки узла ',
    ja: 'ノードのノートを読み込みできませんでした ',
    ko: '노드의 노트를 불러오지 못했습니다 ',
  },

  // ---------------------------------------------------------------------------------------------
  // GROUP B: THE TWO PANELS AND THE SCREEN COPY THEY DRAW (2026-11-07, the owner's report "The buttons/checkboxes in the
  // Tree node and list of notes are not done", then his word "Do the whole thing"). 14 NEW rows across 6 files. The two
  // panel headings and the tick's own label are `.label`; the hover words under the ticks and the Notes panel's History
  // tooltip are `.tip`; the four sentences these panels print in their caption line are `.copy`; the four words the mobile
  // mode chip prints are `.label` because a chip is a label of the mode the screen is in.
  // FOUR asks REUSE rows already above: `common.history.label` (the two panels' History buttons say what the six dialogs
  // already say), `menu.node.history.tip` (the tree panel's hover word is the `Node` group's own menu tooltip, word for
  // word), `common.title.label` (the notes table's column and the Properties dialog's first line are one word), and
  // `common.state.deleted.label` (the history tranche wrote the word a marked row prints; `trashLabels.ts` takes it
  // instead of spelling 'Deleted' a third time).
  'tree.panel.title.label': {
    en: 'Tree Nodes',
    fr: "Nœuds de l'arborescence",
    de: 'Baumknoten',
    es: 'Nodos del árbol',
    pt: 'Nós da árvore',
    zh: '树节点',
    ru: 'Узлы дерева',
    ja: 'ツリーのノード',
    ko: '트리 노드',
  },
  'tree.panel.showDeleted.tip': {
    en: 'Show the folders you deleted',
    fr: 'Afficher les dossiers que vous avez supprimés',
    de: 'Die gelöschten Ordner anzeigen',
    es: 'Mostrar las carpetas que eliminó',
    pt: 'Mostrar as pastas que você excluiu',
    zh: '显示你删除的文件夹',
    ru: 'Показать удалённые папки',
    ja: '削除したフォルダを表示',
    ko: '삭제한 폴더 표시',
  },

  // ---------------------------------------------------------------------------------------------
  // GROUP A: THE CHROME A USER SEES FIRST (2026-11-07, the owner's report "There is still a 'Search notes...' place
  // holder that is not translated for french" and his letter "B", naming the whole group and not the one placeholder).
  // 11 NEW rows, 15 asks across 6 files: `views/Home.vue` 4, `views/NotFoundPage.vue` 3 (one of them the `alt` the census
  // never counted), `components/BrowseChrome.vue` 3, `components/SearchBar.vue` 1, `components/DesktopLayout.vue` 2 and
  // `components/MobileLayout.vue` 2. The last TWO words are asked TWICE -- both layouts print the same pair in the same
  // panel, which is why they are two rows and not four. TWO asks REUSE rows already above (`help.button.login.label`,
  // `menu.group.help.label`): `R3`'s rule again, one word one row wherever this application prints it.
  'home.welcome.title.label': {
    en: 'Welcome to NoteNode',
    fr: 'Bienvenue dans NoteNode',
    de: 'Willkommen bei NoteNode',
    es: 'Bienvenido a NoteNode',
    pt: 'Bem-vindo ao NoteNode',
    zh: '欢迎使用 NoteNode',
    ru: 'Добро пожаловать в NoteNode',
    ja: 'NoteNode へようこそ',
    ko: 'NoteNode에 오신 것을 환영합니다',
  },
  'home.body.copy': {
    en: 'This is a simple app where you can edit, preview, and export markdown content.',
    fr: 'Ceci est une application simple où vous pouvez éditer, prévisualiser et exporter du contenu markdown.',
    de: 'Dies ist eine einfache Anwendung, in der Sie Markdown-Inhalt bearbeiten, ansehen und exportieren können.',
    es: 'Esta es una aplicación sencilla donde puede editar, previsualizar y exportar contenido markdown.',
    pt: 'Esta é uma aplicação simples onde você pode editar, pré-visualizar e exportar conteúdo markdown.',
    zh: '这是一个简单的应用，你可以在其中编辑、预览和导出 markdown 内容。',
    ru: 'Это простое приложение, где можно редактировать, просматривать и экспортировать содержимое markdown.',
    ja: 'これは markdown の内容を編集し、プレビューし、書き出せるシンプルなアプリです。',
    ko: '이것은 markdown 내용을 편집하고, 미리 보고, 내보낼 수 있는 간단한 앱입니다.',
  },
  // The search box's own hint -- `R2`'s `.copy` suffix, the suffix this whole row of work exists to allow.
  'search.bar.placeholder.copy': {
    en: 'Search notes...',
    fr: 'Rechercher des notes...',
    de: 'Notizen durchsuchen...',
    es: 'Buscar notas...',
    pt: 'Buscar notas...',
    zh: '搜索笔记...',
    ru: 'Поиск заметок...',
    ja: 'ノートを検索...',
    ko: '노트 검색...',
  },
} satisfies Record<string, MessageRow>;
