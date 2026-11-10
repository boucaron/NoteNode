/**
 *  11 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const helpMarkdown = {
  // The Markdown card: its title, its two column labels, the sentence that names the editor, the four cells describing
  // what a fence renders, and the sentence that says those renderers still need the network.
  'help.markdown.title.label': {
    en: 'Markdown blocks the editor renders',
    fr: "Blocs Markdown rendus par l'éditeur",
    de: 'Markdown-Blöcke, die der Editor rendert',
    es: 'Bloques Markdown que el editor renderiza',
    pt: 'Blocos de Markdown que o editor renderiza',
    zh: '编辑器渲染的 Markdown 块',
    ru: 'Блоки Markdown, которые редактор отображает',
    ja: 'エディターが描画する Markdown ブロック',
    ko: '편집기가 렌더링하는 Markdown 블록',
  },
  'help.markdown.introStart.copy': {
    en: 'The editor is',
    fr: "L'éditeur est",
    de: 'Der Editor ist',
    es: 'El editor es',
    pt: 'O editor é',
    zh: '编辑器是',
    ru: 'Редактор - это',
    ja: 'エディターは次です',
    ko: '편집기는 다음입니다',
  },
  'help.markdown.introEnd.copy': {
    en: 'Everything below is a fenced code block whose opening fence names the renderer, i.e. three backticks, the language word, the body, then three backticks.',
    fr: "Tout ce qui suit est un bloc de code délimité dont la ligne d'ouverture nomme le moteur de rendu : trois accents graves, le mot du langage, le corps, puis trois accents graves.",
    de: 'Alles Folgende ist ein Codeblock mit Einfassungszeichen, dessen erste Zeile den Renderer nennt, also drei Backticks, das Wort der Sprache, der Inhalt, dann drei Backticks.',
    es: 'Todo lo que sigue es un bloque de código delimitado cuya línea de apertura nombra el renderizador, es decir tres comillas invertidas, la palabra del lenguaje, el cuerpo, y luego tres comillas invertidas.',
    pt: 'Tudo abaixo é um bloco de código cercado cuja abertura nomeia o renderizador, isto é, três backticks, a palavra do idioma, o corpo e depois três backticks.',
    zh: '下面的每一个都是一个围栏代码块，其起始围栏命名渲染器，即三个反引号、语言词、正文，然后三个反引号。',
    ru: 'Всё ниже - это блок кода с ограничителями, начало которого называет отображатель, то есть три обратных кавычки, слово языка, тело, затем три обратных кавычки.',
    ja: '下にあるすべては、開始フェンスがレンダラーの名前を持つフェンス付きコードブロックです。つまり三つのバッククォート、言語の語、本文、そして三つのバッククォート。',
    ko: '아래 모든 것은 시작 펜스가 렌더러 이름을 적는 펜스 코드 블록입니다. 즉 백틱 셋, 언어 이름, 본문, 그리고 백틱 셋.',
  },
  'help.markdown.katexStart.copy': {
    en: 'KaTeX math, e.g.',
    fr: 'Mathématiques KaTeX, par ex.',
    de: 'KaTeX-Mathematik, z. B.',
    es: 'Matemáticas KaTeX, p. ej.',
    pt: 'Matemática KaTeX, por exemplo',
    zh: 'KaTeX 数学，例如',
    ru: 'Формулы KaTeX, например',
    ja: 'KaTeX 数式、例えば',
    ko: 'KaTeX 수식, 예를 들어',
  },
  'help.markdown.katexEnd.copy': {
    en: 'arrays, \\def macros',
    fr: 'tableaux, macros \\def',
    de: 'Arrays, \\def-Makros',
    es: 'matrices, macros \\def',
    pt: 'matrizes, macros \\def',
    zh: '数组、\\def 宏',
    ru: 'массивы, \\def макросы',
    ja: '配列、\\def マクロ',
    ko: '배열, \\def 매크로',
  },
  'help.markdown.mermaid.copy': {
    en: 'Mermaid diagrams: flowchart, sequence, erDiagram, mindmap, timeline, …',
    fr: 'Diagrammes Mermaid : flowchart, sequence, erDiagram, mindmap, timeline, …',
    de: 'Mermaid-Diagramme: flowchart, sequence, erDiagram, mindmap, timeline, …',
    es: 'Diagramas Mermaid: flowchart, sequence, erDiagram, mindmap, timeline, …',
    pt: 'Diagramas Mermaid: fluxograma, sequência, erDiagram, mapa mental, linha do tempo, …',
    zh: 'Mermaid 图表：flowchart, sequence, erDiagram, mindmap, timeline, …',
    ru: 'Диаграммы Mermaid: flowchart, sequence, erDiagram, mindmap, timeline, …',
    ja: 'Mermaid 図: flowchart, sequence, erDiagram, mindmap, timeline, …',
    ko: 'Mermaid 다이어그램: flowchart, sequence, erDiagram, mindmap, timeline, …',
  },
  'help.markdown.graphvizStart.copy': {
    en: 'Graphviz DOT graphs (Vditor 3.11.3 ships',
    fr: 'Graphes DOT Graphviz (Vditor 3.11.3 fournit',
    de: 'Graphviz-DOT-Graphen (Vditor 3.11.3 liefert',
    es: 'Grafos DOT de Graphviz (Vditor 3.11.3 incluye',
    pt: 'Grafos Graphviz DOT (Vditor 3.11.3 traz Graphviz 12.2.1',
    zh: 'Graphviz DOT 图（Vditor 3.11.3 提供',
    ru: 'Графы Graphviz DOT (Vditor 3.11.3 поставляет',
    ja: 'Graphviz DOT グラフ (Vditor 3.11.3 は次を出荷',
    ko: 'Graphviz DOT 그래프 (Vditor 3.11.3은 다음을 동봉',
  },
  'help.markdown.emoticonCell.copy': {
    en: 'then a word',
    fr: 'puis un mot',
    de: 'dann ein Wort',
    es: 'después una palabra',
    pt: 'depois uma palavra',
    zh: '然后是一个词',
    ru: 'затем слово',
    ja: 'それから語',
    ko: '그리고 단어 하나',
  },
  'help.markdown.emoticonStart.copy': {
    en: 'Emoticon completion — type',
    fr: "Complétion d'émoji — tapez",
    de: 'Emoticon-Vervollständigung — tippen Sie',
    es: 'Completar emoticones - escriba',
    pt: 'Conclusão de emoticons — digite',
    zh: '表情补全 —— 输入',
    ru: 'Дополнение эмодзи - наберите',
    ja: '絵文字補完 - 入力',
    ko: '이모티콘 자동 완성 - 다음을 입력',
  },
  'help.markdown.emoticonEnd.copy': {
    en: 'keep typing, press Enter',
    fr: 'continuez à taper, appuyez sur Entrée',
    de: 'weiter tippen, Eingabetaste drücken',
    es: 'siga escribiendo, pulse Enter',
    pt: 'continue digitando, pressione Enter',
    zh: '继续输入，按 Enter',
    ru: 'продолжайте набирать, нажмите Enter',
    ja: '入力を続け、Enter を押します',
    ko: '입력을 계속하고 Enter를 누릅니다',
  },
  'help.markdown.cdn.copy': {
    en: 'Those renderers are loaded by Vditor from its default CDN, so they need internet access today. Vendoring them (offline / intranet use) is phase P7.1 of',
    fr: "Ces moteurs de rendu sont chargés par Vditor depuis son CDN par défaut, ils ont donc besoin d'un accès internet aujourd'hui. Les intégrer localement (usage hors ligne / intranet) est la phase P7.1 de",
    de: 'Diese Renderer lädt Vditor von seinem Standard-CDN, sie brauchen heute also Internetzugang. Sie lokal einzubetten (Nutzung ohne Netz / Intranet) ist Phase P7.1 von',
    es: 'Esos renderizadores los carga Vditor desde su CDN predeterminado, así que hoy necesitan acceso a internet. Integrarlos localmente (uso sin red / intranet) es la fase P7.1 de',
    pt: 'Esses renderizadores são carregados pelo Vditor a partir do seu CDN padrão, por isso hoje precisam de acesso à internet. Tra-los para dentro do repositório (uso sem rede / intranet) é a fase P7.1 de',
    zh: '这些渲染器由 Vditor 从其默认 CDN 加载，因此目前需要网络访问。把它们内置（离线 / 内网使用）是阶段 P7.1 的',
    ru: 'Эти отображатели Vditor загружает со своего CDN по умолчанию, поэтому сегодня нужен доступ к интернету. Их локальная копия (офлайн / внутренняя сеть) - фаза P7.1 из',
    ja: 'これらのレンダラーは Vditor が既定の CDN から読み込むため、今日はインターネット接続が必要です。それらを同梱すること (オフライン / 内網での使用) はフェーズ P7.1 の',
    ko: '이 렌더러들은 Vditor가 기본 CDN에서 불러오므로 지금은 인터넷 접속이 필요합니다. 이들을 동봉하는 것 (오프라인 / 인트라넷 사용)은 단계 P7.1의',
  },
} satisfies Record<string, MessageRow>;
