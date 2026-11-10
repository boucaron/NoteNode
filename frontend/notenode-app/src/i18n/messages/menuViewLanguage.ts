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

export const menuViewLanguage = {
  // THE SWITCH'S OWN WORDS (stage C). The label NAMES THE LANGUAGE THE SCREEN IS IN, and the tooltip names the one
  // a press takes you to -- so the entry that changes the language is itself legible in the language you are in.
  'menu.view.language.label': {
    en: 'Language: English',
    fr: 'Langue : français',
    de: 'Sprache: Englisch',
    es: 'Idioma: inglés',
    pt: 'Idioma: inglês',
    zh: '语言：中文',
    ru: 'Язык: русский',
    ja: '言語: 日本語',
    ko: '언어: 한국어',
  },
  'menu.view.language.tip': {
    en: 'Switch the interface to French',
    fr: "Basculer l'interface en anglais",
    de: 'Oberfläche auf Französisch umstellen',
    es: 'Cambiar la interfaz al francés',
    pt: 'Mudar a interface para o francês',
    zh: '将界面切换为法语',
    ru: 'Переключить интерфейс на французский',
    ja: 'インターフェースをフランス語に切り替え',
    ko: '인터페이스를 프랑스어로 전환',
  },
  // THE SUBMENU PARENT'S OWN WORD (2026-11-07, `R8.3`, the owner's word "Ok I want a submenu for the languages and you
  // move all inside"). ONE NEW ROW, and it is a `.tip` and nothing else: the parent's LABEL is the row above it,
  // 'menu.view.language.label', asked again by the parent rather than newly written -- that row already names the
  // language the screen is answering in, in all three languages, and it is the ONE committed row this ruling could
  // reuse. WHY THE ROW ABOVE CANNOT BE THE TOOLTIP: its sentence promises a SWITCH ('Switch the interface to French' /
  // 'Basculer l'interface en anglais'), and a parent that opens a list of three picks switches nothing -- a hint that
  // describes a press the entry does not make is a wrong word on the screen, not a saving. `menu.view.language.tip`
  // stays exactly as committed and is asked by NOTHING: the toggle entry it belonged to is gone and this act did not
  // re-attach it (left, not deleted -- soft delete only, no purge).
  'menu.view.languageSubmenu.tip': {
    en: 'Choose the language of the interface',
    fr: "Choisir la langue de l'interface",
    de: 'Sprache der Oberfläche auswählen',
    es: 'Elegir el idioma de la interfaz',
    pt: 'Escolher o idioma da interface',
    zh: '选择界面语言',
    ru: 'Выбрать язык интерфейса',
    ja: 'インターフェースの言語を選ぶ',
    ko: '인터페이스 언어 선택',
  },
  // THE THREE LANGUAGE ENTRIES (2026-11-07, `R8.3`, the owner's answer to this act's control question -- "I don't
  // want a cycle, I want to have each language selectable"). ONE ROW PER ENTRY, and every label is spelled the
  // SAME WAY in all three languages, because a language is named in itself: a reader who picks 'Deutsch' wants the
  // entry to read 'Deutsch' whichever language the screen is answering in. Only the tooltips follow the language of
  // the screen, because a tooltip describes what THIS entry does. The two rows above stay exactly as committed --
  // the toggle entry they belong to is gone, no file asks them any more, and nothing was deleted (house rule: soft
  // delete only, no purge, committed text never rewritten).
  'menu.view.langEnglish.label': {
    en: 'English',
    fr: 'English',
    de: 'English',
    es: 'English',
    pt: 'English',
    zh: 'English',
    ru: 'English',
    ja: 'English',
    ko: 'English',
  },
  'menu.view.langEnglish.tip': {
    en: 'Show the interface in English',
    fr: "Afficher l'interface en anglais",
    de: 'Oberfläche auf Englisch anzeigen',
    es: 'Mostrar la interfaz en inglés',
    pt: 'Mostrar a interface em inglês',
    zh: '以英语显示界面',
    ru: 'Показать интерфейс на английском',
    ja: 'インターフェースを英語で表示',
    ko: '인터페이스를 영어로 표시',
  },
  'menu.view.langFrench.label': {
    en: 'Français',
    fr: 'Français',
    de: 'Français',
    es: 'Français',
    pt: 'Français',
    zh: 'Français',
    ru: 'Français',
    ja: 'Français',
    ko: 'Français',
  },
  'menu.view.langFrench.tip': {
    en: 'Show the interface in French',
    fr: "Afficher l'interface en français",
    de: 'Oberfläche auf Französisch anzeigen',
    es: 'Mostrar la interfaz en francés',
    pt: 'Mostrar a interface em francês',
    zh: '以法语显示界面',
    ru: 'Показать интерфейс на французском',
    ja: 'インターフェースをフランス語で表示',
    ko: '인터페이스를 프랑스어로 표시',
  },
  'menu.view.langGerman.label': {
    en: 'Deutsch',
    fr: 'Deutsch',
    de: 'Deutsch',
    es: 'Deutsch',
    pt: 'Deutsch',
    zh: 'Deutsch',
    ru: 'Deutsch',
    ja: 'Deutsch',
    ko: 'Deutsch',
  },
  'menu.view.langGerman.tip': {
    en: 'Show the interface in German',
    fr: "Afficher l'interface en allemand",
    de: 'Oberfläche auf Deutsch anzeigen',
    es: 'Mostrar la interfaz en alemán',
    pt: 'Mostrar a interface em alemão',
    zh: '以德语显示界面',
    ru: 'Показать интерфейс на немецком',
    ja: 'インターフェースをドイツ語で表示',
    ko: '인터페이스를 독일어로 표시',
  },
} satisfies Record<string, MessageRow>;
