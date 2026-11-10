/**
 *   6 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const historyDiff = {
  // The diff pane's lines, keyed as the FRAGMENTS around the two numbers it names -- the same shape the help page
  // needed for the `<code>` tokens inside its sentences. The numbers stay in the code, because they are not words.
  'history.diff.same.copy': {
    en: 'Nothing differs: these two saved versions hold the same text.',
    fr: 'Aucune différence : ces deux versions enregistrées contiennent le même texte.',
    de: 'Kein Unterschied: diese beiden gespeicherten Versionen enthalten denselben Text.',
    es: 'No difiere nada: estas dos versiones guardadas contienen el mismo texto.',
    pt: 'Nada difere: estas duas versões guardadas contêm o mesmo texto.',
    zh: '没有差异：这两个已保存版本持有相同的文本。',
    ru: 'Различий нет: эти две сохранённые версии содержат один и тот же текст.',
    ja: '違いはありません: この二つの保存済みバージョンは同じテキストを持っています。',
    ko: '차이가 없습니다: 이 두 저장된 버전은 같은 텍스트를 담고 있습니다.',
  },
  'history.diff.tooManyStart.copy': {
    en: 'Too many changed lines to compare one by one: ',
    fr: 'Trop de lignes modifiées pour les comparer une à une : ',
    de: 'Zu viele geänderte Zeilen, um sie einzeln zu vergleichen: ',
    es: 'Demasiadas líneas cambiadas para compararlas una por una: ',
    pt: 'Linhas alteradas demais para compará-las uma a uma: ',
    zh: '更改行数太多，无法逐行比较： ',
    ru: 'Слишком много изменённых строк для пошагового сравнения: ',
    ja: '変更行が多すぎて一行ずつ比較できません: ',
    ko: '한 줄씩 비교하기에 변경된 줄이 너무 많습니다: ',
  },
  'history.diff.tooManyOlder.copy': {
    en: ' line(s) only in the older version and ',
    fr: ' ligne(s) seulement dans la version plus ancienne et ',
    de: ' Zeile(n) nur in der älteren Version und ',
    es: ' línea(s) solo en la versión más antigua y ',
    pt: ' linha(s) só na versão mais antiga e ',
    zh: ' 行仅存在于较早版本，',
    ru: ' строк только в старой версии и ',
    ja: ' 行は古いバージョンにのみ存在し、',
    ko: ' 줄은 오래된 버전에만 있고 ',
  },
  'history.diff.tooManyNewer.copy': {
    en: ' line(s) only in the newer, listed whole.',
    fr: ' ligne(s) seulement dans la plus récente, listées entières.',
    de: ' Zeile(n) nur in der neueren, vollständig aufgelistet.',
    es: ' línea(s) solo en la más reciente, listadas enteras.',
    pt: ' linha(s) só na mais recente, listadas inteiras.',
    zh: ' 行仅存在于较新版本，整体列出。',
    ru: ' строк только в новой, приведены целиком.',
    ja: ' 行は新しいバージョンにのみ存在し、すべて一覧しました。',
    ko: ' 줄은 최신 버전에만 있으며 전체로 나열했습니다.',
  },
  'history.diff.countNewer.copy': {
    en: ' line(s) only in the newer version, ',
    fr: ' ligne(s) seulement dans la version plus récente, ',
    de: ' Zeile(n) nur in der neueren Version, ',
    es: ' línea(s) solo en la versión más reciente, ',
    pt: ' linha(s) só na versão mais recente, ',
    zh: ' 行仅存在于较新版本，',
    ru: ' строк только в новой версии, ',
    ja: ' 行は新しいバージョンにのみ存在し、',
    ko: ' 줄은 최신 버전에만 있으며, ',
  },
  'history.diff.countOlder.copy': {
    en: ' line(s) only in the older.',
    fr: ' ligne(s) seulement dans la plus ancienne.',
    de: ' Zeile(n) nur in der älteren.',
    es: ' línea(s) solo en la más antigua.',
    pt: ' linha(s) só na mais antiga.',
    zh: ' 行仅存在于较早版本。',
    ru: ' строк только в старой.',
    ja: ' 行は古いバージョンにのみ存在します。',
    ko: ' 줄은 오래된 버전에만 있습니다.',
  },
} satisfies Record<string, MessageRow>;
