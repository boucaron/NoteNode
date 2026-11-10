/**
 *   9 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const helpNotBuiltTable = {
  'help.table.keys.label': {
    en: 'Keys',
    fr: 'Touches',
    de: 'Tasten',
    es: 'Teclas',
    pt: 'Teclas',
    zh: '按键',
    ru: 'Клавиши',
    ja: 'キー',
    ko: '키',
  },
  'help.table.action.label': {
    en: 'Action',
    fr: 'Action',
    de: 'Aktion',
    es: 'Acción',
    pt: 'Ação',
    zh: '操作',
    ru: 'Действие',
    ja: '操作',
    ko: '작업',
  },
  'help.table.block.label': {
    en: 'Block',
    fr: 'Bloc',
    de: 'Block',
    es: 'Bloque',
    pt: 'Bloco',
    zh: '块',
    ru: 'Блок',
    ja: 'ブロック',
    ko: '블록',
  },
  'help.table.renders.label': {
    en: 'Renders',
    fr: 'Rendu',
    de: 'Darstellung',
    es: 'Renderiza',
    pt: 'Renderiza',
    zh: '渲染方式',
    ru: 'Отображает',
    ja: '描画',
    ko: '렌더링 방식',
  },

  // The "not built yet" card. Its three sentences are translated AS WRITTEN -- two of them name work this application
  // has since built, and that is the owner's to restate, not this hand's.
  'help.notBuilt.title.label': {
    en: 'Not built yet',
    fr: 'Pas encore construit',
    de: 'Noch nicht gebaut',
    es: 'Todavía no construido',
    pt: 'Ainda não construído',
    zh: '尚未构建',
    ru: 'Ещё не построено',
    ja: 'まだ作られていません',
    ko: '아직 만들지 않음',
  },
  'help.notBuilt.assistant.copy': {
    en: 'The assistant panel (the lightbulb button) shows a placeholder — there is no AI behind it.',
    fr: "Le panneau assistant (le bouton ampoule) affiche un espace réservé — il n'y a pas d'IA derrière.",
    de: 'Das Assistant-Panel (die Glühbirnen-Schaltfläche) zeigt einen Platzhalter — dahinter ist keine KI.',
    es: 'El panel asistente (el botón de la bombilla) muestra un espacio reservado - no hay ninguna IA detrás.',
    pt: 'O painel do assistente (o botão da lâmpada) mostra um espaço reservado — não há nenhuma IA atrás dele.',
    zh: '助手面板（灯泡按钮）显示一个占位符 —— 背后没有 AI。',
    ru: 'Панель помощника (кнопка с лампочкой) показывает заглушку - за ней нет AI.',
    ja: 'アシスタントパネル (電球のボタン) はプレースホルダを表示します - その背後に AI はありません。',
    ko: '어시스턴트 패널 (전구 버튼)은 자리 표시자를 표시합니다 - 그 뒤에 AI는 없습니다.',
  },
  'help.notBuilt.cutStart.copy': {
    en: 'Cut / copy / paste of a note as an app feature (the menu entries and the',
    fr: "Couper / copier / coller une note comme fonction de l'application (les entrées de menu et les",
    de: 'Notiz ausschneiden / kopieren / einfügen als Anwendungsfunktion (die Menüeinträge und die',
    es: 'Cortar / copiar / pegar una nota como función de la aplicación (las entradas del menú y los',
    pt: 'Recortar / copiar / colar uma nota como função da aplicação (as entradas do menu e os',
    zh: '笔记的剪切 / 复制 / 粘贴作为应用功能（菜单条目和',
    ru: 'Вырезание / копирование / вставка заметки как возможность приложения (пункты меню и',
    ja: 'アプリの機能としてのノートの切り取り / コピー / 貼り付け (メニューの項目と',
    ko: '노트 잘라내기 / 복사 / 붙여넣기 앱 기능 (메뉴 항목과',
  },
  'help.notBuilt.cutEnd.copy': {
    en: 'shortcuts exist but only log; a real implementation needs clipboard + move semantics and belongs to P5 / P8).',
    fr: 'raccourcis existent mais se contentent de journaliser ; une vraie implémentation demande le presse-papiers et la sémantique de déplacement, et relève de P5 / P8).',
    de: 'Kürzel existieren, aber sie protokollieren nur; eine echte Implementierung braucht Zwischenablage und Verschiebesemantik und gehört zu P5 / P8).',
    es: 'atajos existen pero solo escriben en el registro; una implementación real necesita portapapeles y semántica de movimiento, y pertenece a P5 / P8).',
    pt: 'atalhos existem mas só escrevem no registro; uma implementação real precisa da área de transferência e de semântica de movimento, e pertence a P5 / P8).',
    zh: '快捷键存在但只写日志；真正的实现需要剪贴板加移动语义，属于 P5 / P8）。',
    ru: 'сокращения существуют, но лишь пишут в журнал; настоящая реализация требует буфера обмена и семантики перемещения и относится к P5 / P8).',
    ja: 'のショートカットは存在しますがログを書くだけです; 本実装にはクリップボードと移動のセマンティクスが必要で、P5 / P8 に属します)。',
    ko: '단축키들은 존재하지만 기록만 남깁니다; 실제 구현에는 클립보드와 이동 처리 방식이 필요하고 P5 / P8에 속합니다).',
  },
  'help.notBuilt.parked.copy': {
    en: 'Export / import, tags, autosave, history diff view — parked in P8.',
    fr: 'Export / import, étiquettes, enregistrement automatique, comparaison des versions — en attente dans P8.',
    de: 'Export / Import, Etiketten, automatisches Speichern, Versionsvergleich — in P8 wartend.',
    es: 'Exportar / importar, etiquetas, guardado automático, vista de diferencia del historial - aparcado en P8.',
    pt: 'Exportar / importar, etiquetas, salvamento automático, vista de diff do histórico — parado em P8.',
    zh: '导出 / 导入、标签、自动保存、历史差异视图 —— 停在 P8。',
    ru: 'Экспорт / импорт, метки, автосохранение, просмотр различий истории - отложены в P8.',
    ja: '書き出し / 取り込み、タグ、自動保存、履歴の差分表示 - P8 に保留されています。',
    ko: '내보내기 / 가져오기, 태그, 자동 저장, 기록 차이 보기 - P8에 보류됨.',
  },
} satisfies Record<string, MessageRow>;
