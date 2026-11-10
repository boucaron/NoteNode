/**
 *  10 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const menuViewScreen = {
  'menu.view.fontIncrease.label': {
    en: 'Font Increase',
    fr: 'Agrandir le texte',
    de: 'Schrift vergrößern',
    es: 'Aumentar fuente',
    pt: 'Aumentar fonte',
    zh: '放大字号',
    ru: 'Увеличить шрифт',
    ja: '文字を大きく',
    ko: '글자 크게',
  },
  'menu.view.fontIncrease.tip': {
    en: 'Increase the font size',
    fr: 'Augmenter la taille du texte',
    de: 'Die Schriftgröße erhöhen',
    es: 'Aumentar el tamaño de la fuente',
    pt: 'Aumentar o tamanho da fonte',
    zh: '增大字号',
    ru: 'Увеличить размер шрифта',
    ja: '文字サイズを大きく',
    ko: '글자 크기 키우기',
  },
  'menu.view.fontDecrease.label': {
    en: 'Font Decrease',
    fr: 'Réduire le texte',
    de: 'Schrift verkleinern',
    es: 'Reducir fuente',
    pt: 'Diminuir fonte',
    zh: '缩小字号',
    ru: 'Уменьшить шрифт',
    ja: '文字を小さく',
    ko: '글자 작게',
  },
  'menu.view.fontDecrease.tip': {
    en: 'Decrease the font size',
    fr: 'Diminuer la taille du texte',
    de: 'Die Schriftgröße verringern',
    es: 'Reducir el tamaño de la fuente',
    pt: 'Diminuir o tamanho da fonte',
    zh: '减小字号',
    ru: 'Уменьшить размер шрифта',
    ja: '文字サイズを小さく',
    ko: '글자 크기 줄이기',
  },
  'menu.view.fontDefaults.label': {
    en: 'Font Defaults',
    fr: 'Taille par défaut',
    de: 'Standardschrift',
    es: 'Fuente predeterminada',
    pt: 'Fonte padrão',
    zh: '默认字号',
    ru: 'Шрифт по умолчанию',
    ja: '文字の初期設定',
    ko: '글자 기본값',
  },
  'menu.view.fontDefaults.tip': {
    en: 'Reset the font size',
    fr: 'Réinitialiser la taille du texte',
    de: 'Die Schriftgröße zurücksetzen',
    es: 'Restablecer el tamaño de la fuente',
    pt: 'Redefinir o tamanho da fonte',
    zh: '重置字号',
    ru: 'Вернуть размер шрифта',
    ja: '文字サイズを戻す',
    ko: '글자 크기 초기화',
  },
  'menu.view.dayMode.label': {
    en: 'Day Mode',
    fr: 'Mode jour',
    de: 'Tagmodus',
    es: 'Modo día',
    pt: 'Modo diurno',
    zh: '日间模式',
    ru: 'Дневной режим',
    ja: '昼モード',
    ko: '주간 모드',
  },
  'menu.view.dayMode.tip': {
    en: 'Day Mode Display',
    fr: 'Affichage en mode jour',
    de: 'Anzeige im Tagmodus',
    es: 'Pantalla en modo día',
    pt: 'Exibição em modo diurno',
    zh: '日间模式显示',
    ru: 'Дневной режим отображения',
    ja: '昼モードの表示',
    ko: '주간 모드 화면',
  },
  'menu.view.nightMode.label': {
    en: 'Night Mode',
    fr: 'Mode nuit',
    de: 'Nachtmodus',
    es: 'Modo noche',
    pt: 'Modo noturno',
    zh: '夜间模式',
    ru: 'Ночной режим',
    ja: '夜モード',
    ko: '야간 모드',
  },
  'menu.view.nightMode.tip': {
    en: 'Night Mode Display',
    fr: 'Affichage en mode nuit',
    de: 'Anzeige im Nachtmodus',
    es: 'Pantalla en modo noche',
    pt: 'Exibição em modo noturno',
    zh: '夜间模式显示',
    ru: 'Ночной режим отображения',
    ja: '夜モードの表示',
    ko: '야간 모드 화면',
  },
} satisfies Record<string, MessageRow>;
