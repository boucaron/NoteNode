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

export const helpShortcuts = {
  // The shortcuts card: its title, its two column labels, the four actions its rows name, and the two caption
  // sentences under it -- each broken around the key names the page prints as code.
  'help.shortcuts.title.label': {
    en: 'Keyboard shortcuts (inside Browse)',
    fr: 'Raccourcis clavier (dans Parcourir)',
    de: 'Tastaturkürzel (in Durchsuchen)',
    es: 'Atajos de teclado (dentro de Explorar)',
    pt: 'Atalhos de teclado (dentro do Explorar)',
    zh: '键盘快捷键（在浏览内）',
    ru: 'Клавиатурные сокращения (внутри Просмотра)',
    ja: 'キーボードショートカット (閲覧の中で)',
    ko: '키보드 단축키 (찾아보기 안에서)',
  },
  'help.shortcuts.newNote.label': {
    en: 'New note',
    fr: 'Nouvelle note',
    de: 'Neue Notiz',
    es: 'Nueva nota',
    pt: 'Nova nota',
    zh: '新建笔记',
    ru: 'Новая заметка',
    ja: '新しいノート',
    ko: '새 노트',
  },
  'help.shortcuts.renameNote.label': {
    en: 'Rename the selected note',
    fr: 'Renommer la note sélectionnée',
    de: 'Die ausgewählte Notiz umbenennen',
    es: 'Renombrar la nota seleccionada',
    pt: 'Renomear a nota selecionada',
    zh: '重命名所选笔记',
    ru: 'Переименовать выбранную заметку',
    ja: '選択したノートの名前を変更',
    ko: '선택한 노트 이름 변경',
  },
  'help.shortcuts.saveNote.label': {
    en: 'Save the note being edited',
    fr: 'Enregistrer la note en cours de modification',
    de: 'Die gerade bearbeitete Notiz speichern',
    es: 'Guardar la nota que se está editando',
    pt: 'Salvar a nota que está a ser editada',
    zh: '保存正在编辑的笔记',
    ru: 'Сохранить редактируемую заметку',
    ja: '編集中のノートを保存',
    ko: '편집 중인 노트 저장',
  },
  'help.shortcuts.deleteNote.label': {
    en: 'Delete the selected note',
    fr: 'Supprimer la note sélectionnée',
    de: 'Die ausgewählte Notiz löschen',
    es: 'Eliminar la nota seleccionada',
    pt: 'Excluir a nota selecionada',
    zh: '删除所选笔记',
    ru: 'Удалить выбранную заметку',
    ja: '選択したノートを削除',
    ko: '선택한 노트 삭제',
  },
  'help.shortcuts.altStart.copy': {
    en: 'The actions above respond to',
    fr: 'Les actions ci-dessus répondent à',
    de: 'Die Aktionen oben reagieren auf',
    es: 'Las acciones de arriba responden a',
    pt: 'As ações acima respondem a',
    zh: '上面的操作响应',
    ru: 'Действия выше отвечают на',
    ja: '上の操作は次に応答します',
    ko: '위의 작업들은 다음 키로 동작합니다',
  },
  'help.shortcuts.altMac.copy': {
    en: 'and on macOS to',
    fr: 'et sur macOS à',
    de: 'und auf macOS auf',
    es: 'y en macOS a',
    pt: 'e no macOS a',
    zh: '在 macOS 上则响应',
    ru: 'а на macOS на',
    ja: 'macOS では次に',
    ko: '그리고 macOS에서는 다음 키로',
  },
  'help.shortcuts.altAlso.copy': {
    en: 'as well — which also means',
    fr: 'également, ce qui signifie aussi que',
    de: 'ebenso — was auch bedeutet, dass',
    es: 'también - lo que además significa que',
    pt: 'também — o que também significa que',
    zh: '同样有效 —— 这也意味着',
    ru: ' - что также означает',
    ja: 'でも有効です - つまり次も',
    ko: '으로도 동작합니다 - 또한 이는 다음을 의미합니다:',
  },
  'help.shortcuts.altShadow.copy': {
    en: "shadow the browser's own close-tab / new-window keys (a known rough edge, untouched in P3).",
    fr: 'masquent les touches du navigateur pour fermer un onglet ou ouvrir une fenêtre (un défaut connu, non traité en P3).',
    de: 'die eigenen Tasten des Browsers zum Schließen eines Tabs oder Öffnens eines Fensters überdecken (eine bekannte Unebenheit, in P3 nicht behandelt).',
    es: 'las teclas propias del navegador para cerrar una pestaña o abrir una ventana (un defecto conocido, sin tratar en P3).',
    pt: 'se sobrepõem às teclas de fechar aba / nova janela do próprio navegador (um canto áspero conhecido, não tocado em P3).',
    zh: '它们遮蔽浏览器自身的关闭标签页 / 新建窗口按键（一个已知的粗糙之处，P3 未触及）。',
    ru: 'перекрывать собственные клавиши браузера для закрытия вкладки / нового окна (известная шероховатость, не тронутая в P3).',
    ja: 'ブラウザ自身のタブ閉じ / 新規ウィンドウのキーを覆います (既知の粗い部分で、P3 では手を付けていません)。',
    ko: '브라우저 자신의 탭 닫기 / 새 창 키를 가립니다 (알려진 거친 부분으로, P3에서 손대지 않았습니다).',
  },
  'help.shortcuts.cutBoundStart.copy': {
    en: 'The Edit menu\'s "Cut Note / Copy Note / Paste Note" entries are bound to',
    fr: 'Les entrées du menu Édition "Couper la note / Copier la note / Coller la note" sont liées à',
    de: 'Die Einträge des Menüs "Bearbeiten" mit "Notiz ausschneiden / Notiz kopieren / Notiz einfügen" sind gebunden an',
    es: 'Las entradas del menú Editar "Cortar nota / Copiar nota / Pegar nota" están ligadas a',
    pt: 'As entradas do menu Editar "Recortar nota / Copiar nota / Colar nota" estão ligadas a',
    zh: '编辑菜单\\',
    ru: 'Пункты меню правки "Вырезать заметку / Копировать заметку / Вставить заметку" привязаны к',
    ja: '編集メニューの "ノートを切り取り / ノートをコピー / ノートを貼り付け" の各項目は次に割り当てられています',
    ko: '편집 메뉴의 "노트 잘라내기 / 노트 복사 / 노트 붙여넣기" 항목은 다음에 할당됩니다',
  },
  'help.shortcuts.cutConsole.copy': {
    en: 'and they only write to the browser console: app-level note cut / copy / paste is not implemented.',
    fr: "et elles écrivent seulement dans la console du navigateur : couper / copier / coller une note au niveau de l'application n'est pas implémenté.",
    de: 'und sie schreiben nur in die Browser-Konsole: Notiz ausschneiden / kopieren / einfügen auf Anwendungsebene ist nicht implementiert.',
    es: 'y solo escriben en la consola del navegador: cortar / copiar / pegar una nota a nivel de aplicación no está implementado.',
    pt: 'e elas só escrevem no console do navegador: recortar / copiar / colar notas ao nível da aplicação não está implementado.',
    zh: '它们只写入浏览器控制台：应用级的笔记剪切 / 复制 / 粘贴尚未实现。',
    ru: 'и они лишь пишут в консоль браузера: вырезание / копирование / вставка заметки на уровне приложения не реализованы.',
    ja: 'それらはブラウザのコンソールに書き込むだけです: アプリレベルのノートの切り取り / コピー / 貼り付けは未実装です。',
    ko: '그리고 브라우저 콘솔에만 기록합니다: 앱 수준의 노트 잘라내기 / 복사 / 붙여넣기는 구현되지 않았습니다.',
  },
  'help.shortcuts.cutCtrlTail.copy': {
    en: 'the same letters are deliberately not intercepted by the app, so they cut, copy and paste text inside the editor as you would expect.',
    fr: "les mêmes lettres ne sont délibérément pas interceptées par l'application, donc elles coupent, copient et collent le texte dans l'éditeur comme on s'y attend.",
    de: 'die gleichen Buchstaben werden von der Anwendung bewusst nicht abgefangen, also schneiden, kopieren und einfügen sie Text im Editor, wie man es erwartet.',
    es: 'las mismas letras no son interceptadas deliberadamente por la aplicación, así que cortan, copian y pegan texto dentro del editor como se espera.',
    pt: 'as mesmas letras não são interceptadas deliberadamente pela aplicação, por isso cortam, copiam e colam texto dentro do editor como se espera.',
    zh: '本应用有意不拦截同样的字母，所以它们会在编辑器内按你的预期剪切、复制和粘贴文本。',
    ru: 'эти же буквы намеренно не перехватываются приложением, поэтому они вырезают, копируют и вставляют текст в редакторе, как вы ожидаете.',
    ja: '同じ文字列はこのアプリがあえて妨害しないため、エディターの中で期待どおりに切り取り、コピー、貼り付けができます。',
    ko: '같은 글자는 이 앱이 의도적으로 가로채지 않으므로 편집기 안에서 기대한 대로 잘라내기, 복사, 붙여넣기가 됩니다.',
  },
} satisfies Record<string, MessageRow>;
