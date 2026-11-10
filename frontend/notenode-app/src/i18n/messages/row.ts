/**
 * THE SHAPE OF ONE ROW: the nine language fields every string of this dictionary carries, said ONCE so the
 * namespace modules and the composer that assembles them refuse the same fault -- a row missing a language does
 * not compile. Written at the 2026-11-10 split of `src/i18n/messages.ts` (the owner's answer "A" to ASK 124);
 * the field names are the ones the single 4,127-line table already spelled in its own `satisfies` block.
 */
export type MessageRow = {
  en: string;
  fr: string;
  de: string;
  es: string;
  pt: string;
  zh: string;
  ru: string;
  ja: string;
  ko: string;
};
