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

export const helpSignInDocs = {
  // The page's own heading and the first card: its title, the login paragraph broken around the three route tokens it
  // shows as code, and its three buttons.
  'help.page.title.label': {
    en: 'NoteNode — help',
    fr: 'NoteNode — aide',
    de: 'NoteNode — Hilfe',
    es: 'NoteNode - ayuda',
    pt: 'NoteNode — ajuda',
    zh: 'NoteNode — 帮助',
    ru: 'NoteNode - справка',
    ja: 'NoteNode - ヘルプ',
    ko: 'NoteNode — 도움말',
  },
  'help.signin.title.label': {
    en: 'Signing in',
    fr: 'Connexion',
    de: 'Anmelden',
    es: 'Inicio de sesión',
    pt: 'Início de sessão',
    zh: '登录',
    ru: 'Вход',
    ja: 'サインイン',
    ko: '로그인',
  },
  'help.signin.body.copy': {
    en: 'NoteNode has no login page and no login form. The SPA asks the backend whether the browser session is valid, and the backend hands the browser to Keycloak when it is not. Clicking',
    fr: "NoteNode n'a pas de page de connexion ni de formulaire. Le SPA demande au backend si la session du navigateur est valide, et le backend confie le navigateur à Keycloak quand elle ne l'est pas. Cliquez sur",
    de: 'NoteNode hat keine Anmeldeseite und kein Anmeldeformular. Das SPA fragt das Backend, ob die Browsersitzung gültig ist, und das Backend übergibt den Browser an Keycloak, wenn sie es nicht ist. Klicken auf',
    es: 'NoteNode no tiene página de inicio de sesión ni formulario de inicio de sesión. La SPA pregunta al backend si la sesión del navegador es válida, y el backend entrega el navegador a Keycloak cuando no lo es. Al hacer clic en',
    pt: 'O NoteNode não tem página de início de sessão nem formulário de início de sessão. A SPA pergunta ao backend se a sessão do navegador é válida, e o backend entrega o navegador ao Keycloak quando não é. Ao clicar em',
    zh: 'NoteNode 没有登录页面，也没有登录表单。SPA 询问后端浏览器会话是否有效，无效时后端把浏览器交给 Keycloak。点击',
    ru: 'У NoteNode нет страницы входа и нет формы входа. SPA спрашивает у backend, действительна ли сессия браузера, и backend передаёт браузер Keycloak, если нет. Нажатие',
    ja: 'NoteNode にはログインページもログインフォームもありません。SPA はブラウザのセッションが有効かどうかをバックエンドに尋ね、バックエンドはそうでないならブラウザを Keycloak に引き渡します。次のボタンを',
    ko: 'NoteNode에는 로그인 페이지도 로그인 양식도 없습니다. SPA는 브라우저 세션이 유효한지 백엔드에 묻고, 유효하지 않으면 백엔드가 브라우저를 Keycloak에 넘깁니다. 다음 버튼을',
  },
  'help.button.login.label': {
    en: 'Login',
    fr: 'Se connecter',
    de: 'Anmelden',
    es: 'Iniciar sesión',
    pt: 'Iniciar sessão',
    zh: '登录',
    ru: 'Войти',
    ja: 'ログイン',
    ko: '로그인',
  },
  'help.signin.goesTo.copy': {
    en: 'goes to',
    fr: 'mène à',
    de: 'führt zu',
    es: 'lleva a',
    pt: 'vai para',
    zh: '会前往',
    ru: 'переходит на',
    ja: 'を押すと進む先は',
    ko: '를 누르면 이동하는 곳은',
  },
  'help.signin.answersWord.copy': {
    en: 'that answers',
    fr: 'qui répond',
    de: 'das antwortet',
    es: 'que responde',
    pt: 'que responde',
    zh: '的应答',
    ru: 'отвечает',
    ja: 'が応答する',
    ko: '이 응답하는',
  },
  'help.signin.land.copy': {
    en: 'Keycloak authenticates you, and you land back in',
    fr: 'Keycloak vous authentifie, et vous revenez dans',
    de: 'Keycloak meldet Sie an, und Sie landen wieder in',
    es: 'Keycloak le autentica, y vuelve a',
    pt: 'O Keycloak autentica você, e você volta para',
    zh: 'Keycloak 验证你，然后你回到',
    ru: 'Keycloak проверяет вас, и вы возвращаетесь в',
    ja: 'Keycloak があなたを認証し、あなたは次の場所に戻ります',
    ko: 'Keycloak가 당신을 인증하면 당신은 다음 위치로 돌아갑니다',
  },
  'help.signin.cookie.copy': {
    en: 'with a session cookie. The session cookie is the only credential the app reads; nothing is stored in localStorage.',
    fr: "avec un cookie de session. Le cookie de session est le seul identifiant que cette application lit ; rien n'est stocké dans localStorage.",
    de: 'mit einem Sitzungs-Cookie. Das Sitzungs-Cookie ist das einzige Anmeldemerkmal, das diese Anwendung liest; in localStorage wird nichts gespeichert.',
    es: 'con una cookie de sesión. La cookie de sesión es la única credencial que lee la aplicación; nada se guarda en localStorage.',
    pt: 'com um cookie de sessão. O cookie de sessão é a única credencial que a aplicação lê; nada é guardado em localStorage.',
    zh: ' 并带着一个会话 cookie。会话 cookie 是本应用读取的唯一凭据；localStorage 中不存放任何内容。',
    ru: 'с cookie сессии. Cookie сессии - единственные полномочия, которые читает приложение; в localStorage ничего не хранится.',
    ja: 'セッション cookie を携えて。セッション cookie はこのアプリが読む唯一の資格情報です; localStorage には何も保存されません。',
    ko: '세션 cookie와 함께입니다. 세션 cookie는 이 앱이 읽는 유일한 자격 정보입니다; localStorage에는 아무것도 저장되지 않습니다.',
  },
  'help.button.browse.label': {
    en: 'Browse',
    fr: 'Parcourir',
    de: 'Durchsuchen',
    es: 'Explorar',
    pt: 'Explorar',
    zh: '浏览',
    ru: 'Просмотр',
    ja: '閲覧',
    ko: '찾아보기',
  },
  'help.button.back.label': {
    en: 'Back',
    fr: 'Retour',
    de: 'Zurück',
    es: 'Atrás',
    pt: 'Voltar',
    zh: '返回',
    ru: 'Назад',
    ja: '戻る',
    ko: '뒤로',
  },

  // The last card: where the long documentation lives.
  'help.docs.title.label': {
    en: 'More documentation',
    fr: 'Documentation supplémentaire',
    de: 'Weitere Dokumentation',
    es: 'Más documentación',
    pt: 'Mais documentação',
    zh: '更多文档',
    ru: 'Другая документация',
    ja: 'その他のドキュメント',
    ko: '추가 문서',
  },
  'help.docs.readme.copy': {
    en: 'The repository README carries the long Markdown tour (KaTeX, Mermaid, Graphviz examples) and',
    fr: 'Le README du dépôt porte la longue visite Markdown (exemples KaTeX, Mermaid, Graphviz) et',
    de: 'Die README des Repos enthält den langen Markdown-Rundgang (KaTeX, Mermaid, Graphviz Beispiele) und',
    es: 'El README del repositorio lleva la visita Markdown larga (ejemplos de KaTeX, Mermaid y Graphviz) y',
    pt: 'O README do repositório traz o passeio Markdown longo (exemplos de KaTeX, Mermaid e Graphviz) e',
    zh: '仓库 README 承载长篇 Markdown 导览（KaTeX、Mermaid、Graphviz 示例），而',
    ru: 'README репозитория несёт длинный Markdown-обзор (примеры KaTeX, Mermaid, Graphviz) и',
    ja: 'リポジトリの README は長い Markdown の案内 (KaTeX, Mermaid, Graphviz の例) を運び、',
    ko: '저장소의 README는 긴 Markdown 안내문 (KaTeX, Mermaid, Graphviz 예시)을 담고 있으며',
  },
  'help.docs.holds.copy': {
    en: 'holds the setup notes, the baseline smoke checklists and the phased plan:',
    fr: "contient les notes d'installation, les listes de contrôle de fumée de référence et le plan par phases :",
    de: 'enthält die Hinweise zur Einrichtung, die Smoke-Kontrolllisten der Grundlage und den Phasenplan:',
    es: 'contiene las notas de configuración, las listas de comprobación de humo de referencia y el plan por fases:',
    pt: 'traz as notas de configuração, as listas de verificação de teste de fumaça da linha de base e o plano por fases:',
    zh: '承载安装说明、基线冒烟清单和分阶段计划：',
    ru: 'несёт заметки по установке, базовые списки smoke-проверок и поэтапный план:',
    ja: '次のものも保持します: インストールのメモ、ベースラインの smoke チェックリスト、段階別の計画:',
    ko: '다음도 보관합니다: 설치 메모, baseline smoke 체크리스트, 단계별 계획:',
  },
} satisfies Record<string, MessageRow>;
