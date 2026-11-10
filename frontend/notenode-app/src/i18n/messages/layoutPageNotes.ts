/**
 *  12 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const layoutPageNotes = {
  'notes.panel.title.label': {
    en: 'Notes',
    fr: 'Notes',
    de: 'Notizen',
    es: 'Notas',
    pt: 'Notas',
    zh: '笔记',
    ru: 'Заметки',
    ja: 'ノート',
    ko: '노트',
  }, // the SIXTH same-word key: French writes 'Notes' as English does
  'notes.panel.showDeleted.tip': {
    en: 'Show the notes you deleted',
    fr: 'Afficher les notes que vous avez supprimées',
    de: 'Die gelöschten Notizen anzeigen',
    es: 'Mostrar las notas que eliminó',
    pt: 'Mostrar as notas que você excluiu',
    zh: '显示你删除的笔记',
    ru: 'Показать удалённые заметки',
    ja: '削除したノートを表示',
    ko: '노트',
  },
  'notes.panel.history.tip': {
    en: 'History of the note',
    fr: 'Historique de la note',
    de: 'Verlauf der Notiz',
    es: 'Historial de la nota',
    pt: 'Histórico da nota',
    zh: '笔记的历史',
    ru: 'История заметки',
    ja: 'ノートの履歴',
    ko: '노트의 기록',
  },
  // The mobile mode chip: the wide screen says which LAYOUT it is in, a narrow screen says which PANEL is open. Four
  // words, four rows -- `AI` is the honest placeholder the ruling of 2026-11-01 kept, and its French is 'IA'.
  'layout.mode.desktop.label': {
    en: 'Desktop',
    fr: 'Bureau',
    de: 'Desktop',
    es: 'Escritorio',
    pt: 'Área de trabalho',
    zh: '桌面',
    ru: 'Рабочий стол',
    ja: 'デスクトップ',
    ko: '데스크톱',
  },
  'layout.mode.tree.label': {
    en: 'Tree',
    fr: 'Arborescence',
    de: 'Baum',
    es: 'Árbol',
    pt: 'Árvore',
    zh: '树',
    ru: 'Дерево',
    ja: 'ツリー',
    ko: '트리',
  },
  'layout.mode.editor.label': {
    en: 'Editor',
    fr: 'Éditeur',
    de: 'Editor',
    es: 'Editor',
    pt: 'Editor',
    zh: '编辑器',
    ru: 'Редактор',
    ja: 'エディター',
    ko: '편집기',
  },
  'layout.mode.assistant.label': {
    en: 'AI',
    fr: 'IA',
    de: 'KI',
    es: 'IA',
    pt: 'IA',
    zh: 'AI',
    ru: 'AI',
    ja: 'AI',
    ko: 'AI',
  },
  // The catch-all page: what its card says, the line under the picture, and the alternative text that picture carries.
  'page.notFound.title.label': {
    en: 'Nothing to see here',
    fr: 'Rien à voir ici',
    de: 'Hier gibt es nichts zu sehen',
    es: 'Nada que ver aquí',
    pt: 'Nada para ver aqui',
    zh: '这里没有可看的内容',
    ru: 'Здесь ничего нет',
    ja: '見るものはありません',
    ko: '볼 것이 없습니다',
  },
  'page.notFound.body.copy': {
    en: 'NoteNode: Sorry, unknown page.',
    fr: 'NoteNode : Désolé, page inconnue.',
    de: 'NoteNode: Leider unbekannte Seite.',
    es: 'NoteNode: Lo siento, página desconocida.',
    pt: 'NoteNode: Desculpe, página desconhecida.',
    zh: 'NoteNode: 抱歉，未知页面。',
    ru: 'NoteNode: Извините, неизвестная страница.',
    ja: 'NoteNode: 申し訳ありません、不明なページです。',
    ko: 'NoteNode: 죄송합니다, 알 수 없는 페이지입니다.',
  },
  // THE CENSUS MISS, named and not smoothed over: the scratch census's attribute rule has no `alt`, so it never counted
  // these words -- and an `alt` is the copy a screen reader reads. It is a `.label` row because that is what it is.
  'page.notFound.image.label': {
    en: 'Not found',
    fr: 'Introuvable',
    de: 'Nicht gefunden',
    es: 'No encontrada',
    pt: 'Não encontrada',
    zh: '未找到',
    ru: 'Не найдено',
    ja: '見つかりません',
    ko: '찾을 수 없음',
  },
  // The assistant panel, asked TWICE by the two layouts: its heading (the EIGHTH same-word key -- French writes
  // 'Assistant' as English writes it) and the honest sentence that says there is no model behind the panel.
  'layout.assistant.title.label': {
    en: 'Assistant',
    fr: 'Assistant',
    de: 'Assistant',
    es: 'Asistente',
    pt: 'Assistente',
    zh: '助手',
    ru: 'Помощник',
    ja: 'アシスタント',
    ko: '어시스턴트',
  },
  'layout.assistant.placeholder.copy': {
    en: 'Not implemented yet. This panel is an empty placeholder - nothing here talks to a model, and no note content is sent anywhere.',
    fr: "Pas encore implémenté. Ce panneau est un espace vide - rien ici ne parle à un modèle, et aucun contenu de note n'est envoyé.",
    de: 'Noch nicht implementiert. Dieses Panel ist ein leerer Platzhalter - hier spricht nichts mit einem Modell, und kein Notizinhalt wird irgendwohin gesendet.',
    es: 'Todavía no implementado. Este panel es un espacio reservado vacío - nada de aquí habla con un modelo, y ningún contenido de nota se envía a ninguna parte.',
    pt: 'Ainda não implementado. Este painel é um espaço reservado vazio - nada aqui fala com um modelo, e nenhum conteúdo de nota é enviado para lugar nenhum.',
    zh: '尚未实现。此面板是一个空占位符 - 这里没有任何东西与模型对话，笔记内容不会被发送到任何地方。',
    ru: 'Пока не реализовано. Эта панель - пустая заглушка: ничего здесь не обращается к модели, и содержимое заметок никуда не отправляется.',
    ja: 'まだ未実装です。このパネルは空のプレースホルダです - ここでは何もモデルと対話せず、ノートの内容はどこにも送信されません。',
    ko: '아직 구현되지 않았습니다. 이 패널은 빈 자리 표시자입니다 - 여기서 아무것도 모델과 대화하지 않고, 노트 내용은 어디에도 전송되지 않습니다.',
  },
} satisfies Record<string, MessageRow>;
