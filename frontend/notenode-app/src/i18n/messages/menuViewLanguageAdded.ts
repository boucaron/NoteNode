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
  // NEW 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense. Ok start
  // the job", on his ruling of 2026-11-07 "yes, one at a time in the given order", which named portuguese, spanish
  // and italian and which this hand resumed at zh-CN): THE SIXTH LANGUAGE'S OWN MENU ENTRY, two rows, the same shape
  // the `langPortuguese` pair above has. THE LABEL IS '中文' IN EVERY LOCALE, including the English one, because a
  // language names ITSELF here -- the decision `langEnglish` / `langFrench` / `langGerman` / `langSpanish` /
  // `langPortuguese` already carry and the reason `src/i18n/messages.test.ts` keeps the five of them in its
  // shared-word list. Only the tooltip follows the language of the screen, because a tooltip describes what THIS
  // entry does. Nothing was fetched for this language either: `node_modules/quasar/lang/zh-CN.js` (its `isoName:`
  // answers 'zh-CN', its `nativeName:` answers 中文（简体）) and the mirror's `zh_CN.js` were already on disk.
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
  /* NEW 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item", on his ruling
   "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko).
   THE SEVENTH LANGUAGE'S OWN MENU ENTRY, two rows, the same shape `langEnglish` / `langFrench` / `langGerman` /
   `langSpanish` / `langPortuguese` / `langChinese` carry: THE LABEL IS 'Русский' IN EVERY LOCALE, including the English
   one, because a reader who does not speak the language on the screen picks the row they recognise, and because a
   language names itself -- the decision those six carry. Only the tooltip follows the language of the screen, because a
   tooltip describes what THIS entry does. Nothing was fetched for this language either: `node_modules/quasar/lang/ru.js`
   (its `isoName:` answers 'ru', its `nativeName:` answers 'русский', `label.cancel` Отмена and `label.close` Закрыть are
   read below out of that pack) and the mirror's `ru_RU.js` were already on disk. */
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
  // NEW 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja", on his ruling "yes, one at a time in
  // the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko). THE SEVENTH
  // LANGUAGE'S OWN MENU ENTRY, two rows, the same shape the `langRussian` pair above has. THE LABEL IS 日本語 IN
  // EVERY LOCALE, including the English one, because a language names ITSELF here -- the decision `langEnglish` /
  // `langFrench` / `langGerman` / `langSpanish` / `langPortuguese` / `langChinese` / `langRussian` already carry and
  // the reason `src/i18n/messages.test.ts` keeps them in its shared-word list. Only the tooltip follows the language
  // of the screen, because a tooltip describes what THIS entry does. Nothing was fetched for this language either:
  // `node_modules/quasar/lang/ja.js` (its `isoName:` answers 'ja', its `nativeName:` answers 日本語 (にほんご)) and the
  // mirror's `ja_JP.js` were already on disk, both read at this stop and not inherited.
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
  /* NEW 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start next item", on his ruling
   "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja,
   then ko). THE NINTH LANGUAGE'S OWN MENU ENTRY, two rows, the same shape the `langJapanese` pair above
   has: THE LABEL IS 한국어 IN EVERY LOCALE, including the English one, because a language names ITSELF
   here -- the decision `langEnglish` / `langFrench` / `langGerman` / `langSpanish` / `langPortuguese` /
   `langChinese` / `langRussian` / `langJapanese` already carry. Only the tooltip follows the language of
   the screen, because a tooltip describes what THIS entry does. Nothing was fetched for this language
   either: `node_modules/quasar/lang/ko-KR.js` (its `isoName:` answers 'ko-KR', its `nativeName:` answers
   한국어) and the mirror's `ko_KR.js` were already on disk, both read at this stop and not inherited.
   THE KEY SPELLS ko-KR BECAUSE QUASAR DOES: this is the THIRD locale where BOTH halves carry a region,
   beside `pt-BR` and `zh-CN` -- Quasar ships NO plain `ko.js` among its 74 `.js` packs, so a bare 'ko' row would name a pack
   that is not on this disk, exactly the reason `pt` and `zh` are refused. */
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
