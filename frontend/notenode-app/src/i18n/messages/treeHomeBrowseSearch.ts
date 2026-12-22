/**
 * The seven keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under
 * `docs/P8-PLAN.md` ASK 124 answer "A": the keys are already namespaced, so the file divides along namespace
 * seams, not at an invented line. `messages.ts` remains the ONLY entry point -- `msg`, `MessageKey` and
 * `MESSAGE_KEYS` keep their addresses, so no caller moved. `MessageRow` (`./row`) is the nine-field shape every
 * row carries; the `satisfies` at the foot refuses a row that forgets a language. Rows are moved text, byte
 * for byte; the non-English words are this hand's choice, the owner's to re-word.
 */

import type { MessageRow } from './row';

export const treeHomeBrowseSearch = {
  /* 2026-11-07 (`R8.3`, census #3, the owner's word "Finish all the sentences remaining"): these two rows are the
     `NetworkErrorDialog` failures that census (`docs/P8-PLAN.md` section 21) never counted -- it read single-quoted
     strings only, and these were written as template literals. Shape: the row's value ends at the interpolation
     point (the prefix row stops at 'Failed to load notes for node '), the code supplies the value and the closing
     bracket -- the idiom `history.folder.noneIsRootStart.copy` and `history.diff.countNewer.copy` already use. */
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

  // 2026-11-07 (`R8.3` GROUP B, the owner's report "The buttons/checkboxes in the Tree node and list of notes are
  // not done", then "Do the whole thing"): 14 new rows across 6 files; these two are the tree panel's heading
  // (`.label`) and the deleted-folders tick's hover word (`.tip`). FOUR of the group's asks REUSE rows already in
  // the dictionary: `common.history.label`, `menu.node.history.tip`, `common.title.label`,
  // `common.state.deleted.label`.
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

  // 2026-11-07 (`R8.3` GROUP A, the owner's report "There is still a 'Search notes...' place holder that is not
  // translated for french", and his letter "B" naming the whole group): 11 new rows, 15 asks across 6 files; these
  // three are the home welcome title and body and the search box hint. Two of the group's words are asked TWICE
  // (both layouts print the same pair), which is why they are two rows and not four. TWO asks REUSE rows already
  // above (`help.button.login.label`, `menu.group.help.label`): `R3` -- one word, one row.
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
  // The search box hint; `R2`'s `.copy` suffix (a placeholder is neither label nor tooltip).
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
