/**
 * 12 keys of the app's dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 (owner's ASK 124 answer "A":
 * split along namespaces -- the keys are already namespaced). Every row below is moved text, byte for byte; the
 * owner owns the wording. The `satisfies` at the foot: a row missing a language does not compile. `messages.ts`
 * remains the ONLY entry point (`msg`, `MessageKey`, `MESSAGE_KEYS` keep their addresses).
 */

import type { MessageRow } from './row';

export const menuViewLanguageAdded = {
  'menu.view.langSpanish.label': {
    en: 'Español',
    fr: 'Español',
    de: 'Español',
    es: 'Español',
    pt: 'Español',
    zh: 'Español',
    ru: 'Español',
    ja: 'Español',
    ko: 'Español',
  },
  'menu.view.langSpanish.tip': {
    en: 'Show the interface in Spanish',
    fr: "Afficher l'interface en espagnol",
    de: 'Oberfläche auf Spanisch anzeigen',
    es: 'Mostrar la interfaz en español',
    pt: 'Mostrar a interface em espanhol',
    zh: '以西班牙语显示界面',
    ru: 'Показать интерфейс на испанском',
    ja: 'インターフェースをスペイン語で表示',
    ko: '인터페이스를 스페인어로 표시',
  },
  'menu.view.langPortuguese.label': {
    en: 'Português',
    fr: 'Português',
    de: 'Português',
    es: 'Português',
    pt: 'Português',
    zh: 'Português',
    ru: 'Português',
    ja: 'Português',
    ko: 'Português',
  },
  'menu.view.langPortuguese.tip': {
    en: 'Show the interface in Portuguese',
    fr: "Afficher l'interface en portugais",
    de: 'Oberfläche auf Portugiesisch anzeigen',
    es: 'Mostrar la interfaz en portugués',
    pt: 'Mostrar a interface em português',
    zh: '以葡萄牙语显示界面',
    ru: 'Показать интерфейс на португальском',
    ja: 'インターフェースをポルトガル語で表示',
    ko: '인터페이스를 포르투갈어로 표시',
  },
  // NEW 2026-11-08 (`R8.3`, zh-CN; owner's order 2026-11-07 "one at a time in the given order"). Sixth language.
  // LABEL IS 中文 IN EVERY LOCALE, including English: a language names ITSELF here -- the decision
  // `langEnglish`..`langPortuguese` carry, and why `messages.test.ts` keeps them in its shared-word list. Only the
  // tooltip follows the screen language. Quasar `zh-CN.js` + mirror already on disk; nothing fetched.
  'menu.view.langChinese.label': {
    en: '中文',
    fr: '中文',
    de: '中文',
    es: '中文',
    pt: '中文',
    zh: '中文',
    ru: '中文',
    ja: '中文',
    ko: '中文',
  },
  'menu.view.langChinese.tip': {
    en: 'Show the interface in Chinese',
    fr: "Afficher l'interface en chinois",
    de: 'Oberfläche auf Chinesisch anzeigen',
    es: 'Mostrar la interfaz en chino',
    pt: 'Mostrar a interface em chinês',
    zh: '以中文显示界面',
    ru: 'Показать интерфейс на китайском',
    ja: 'インターフェースを中国語で表示',
    ko: '인터페이스를 중국어로 표시',
  },
  /* NEW 2026-11-08 (`R8.3`, ru; owner's order 2026-11-08: zh-CN, ru, ja, ko). Seventh language. LABEL IS Русский IN
  EVERY LOCALE, including English: a language names itself -- the decision those six carry, and a reader who does not
  speak the screen language picks the row they recognise. Only the tooltip follows the screen. Quasar `ru.js` +
  mirror already on disk; nothing fetched. */
  'menu.view.langRussian.label': {
    en: 'Русский',
    fr: 'Русский',
    de: 'Русский',
    es: 'Русский',
    pt: 'Русский',
    zh: 'Русский',
    ru: 'Русский',
    ja: 'Русский',
    ko: 'Русский',
  },
  'menu.view.langRussian.tip': {
    en: 'Show the interface in Russian',
    fr: "Afficher l'interface en russe",
    de: 'Oberfläche auf Russisch anzeigen',
    es: 'Mostrar la interfaz en ruso',
    pt: 'Mostrar a interface em russo',
    zh: '以俄语显示界面',
    ru: 'Показать интерфейс на русском',
    ja: 'インターフェースをロシア語で表示',
    ko: '인터페이스를 러시아어로 표시',
  },
  // NEW 2026-11-08 (`R8.3`, ja; owner's order 2026-11-08). Eighth language. LABEL IS 日本語 IN EVERY LOCALE,
  // including English: a language names ITSELF here -- the decision those seven carry. Only the tooltip follows the
  // screen. Quasar `ja.js` + mirror already on disk; nothing fetched.
  'menu.view.langJapanese.label': {
    en: '日本語',
    fr: '日本語',
    de: '日本語',
    es: '日本語',
    pt: '日本語',
    zh: '日本語',
    ru: '日本語',
    ja: '日本語',
    ko: '日本語',
  },
  'menu.view.langJapanese.tip': {
    en: 'Show the interface in Japanese',
    fr: "Afficher l'interface en japonais",
    de: 'Oberfläche auf Japanisch anzeigen',
    es: 'Mostrar la interfaz en japonés',
    pt: 'Mostrar a interface em japonês',
    zh: '以日语显示界面',
    ru: 'Показать интерфейс на японском',
    ja: 'インターフェースを日本語で表示',
    ko: '인터페이스를 일본어로 표시',
  },
  /* NEW 2026-11-08 (`R8.3`, ko; owner's order 2026-11-08). Ninth language. LABEL IS 한국어 IN EVERY LOCALE,
  including English: a language names ITSELF here -- the decision those eight carry. Only the tooltip follows the
  screen. Quasar `ko-KR.js` + mirror already on disk; nothing fetched. THE KEY SPELLS ko-KR BECAUSE QUASAR DOES:
  no plain `ko.js` among its 74 packs, so a bare 'ko' row would name a pack not on this disk -- the same reason
  `pt` and `zh` are refused. Third locale where BOTH halves carry a region, beside `pt-BR` and `zh-CN`. */
  'menu.view.langKorean.label': {
    en: '한국어',
    fr: '한국어',
    de: '한국어',
    es: '한국어',
    pt: '한국어',
    zh: '한국어',
    ru: '한국어',
    ja: '한국어',
    ko: '한국어',
  },
  'menu.view.langKorean.tip': {
    en: 'Show the interface in Korean',
    fr: "Afficher l'interface en coréen",
    de: 'Oberfläche auf Koreanisch anzeigen',
    es: 'Mostrar la interfaz en coreano',
    pt: 'Mostrar a interface em coreano',
    zh: '以韩语显示界面',
    ru: 'Показать интерфейс на корейском',
    ja: 'インターフェースを韓国語で表示',
    ko: '인터페이스를 한국어로 표시',
  },
} satisfies Record<string, MessageRow>;
