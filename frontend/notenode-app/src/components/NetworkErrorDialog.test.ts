import { describe, expect, it } from 'vitest';

/*
 * 2026-10-31, item 26 (your word "Allowed to do variant B") - the two frames `NetworkErrorDialog.vue` now draws.
 *
 * WHY THIS FILE EXISTS AND WHY IT READS THE COMPONENT AS TEXT. This suite has no component renderer (no
 * `@vue/test-utils` in `package.json`, and `src/api/client.test.ts` names the reason: no `node:fs`, a DOM tsconfig),
 * so a dialog is pinned the way every other dialog in this folder is pinned - `RestoreRefusalDialog.test.ts` and
 * `PropertiesDialog.test.ts` read `?raw` and count markup. On top of that the DECISION is pinned where it is owned, in
 * `src/api/revisionAdoption.test.ts`, and where it is written, in `src/api/client.test.ts`: what is left for this file
 * to prove is the drawing, which is markup, which is what `?raw` measures.
 *
 * WHAT WAS MEASURED BEFORE THIS FILE WAS WRITTEN (docs/P5-ITEM26-STOP-2026-10-31-1105.md, reading T1): a ROOT folder
 * move, `PATCH /notenodes/c0b38e2c…/move/563c8cf1…`, answered 409 with the root sentence in the body, and the screen
 * drew `Network Error` / "A network error occurred" / "Error Message: This folder is a root of the tree…". The frame
 * asserted a transport failure that did not happen. The rows below pin that both frames exist, that the shipped one is
 * unchanged word for word, and that the new one adds no sentence of its own.
 *
 * WHAT NEEDLES ARE BUILT FROM PIECES (G36 / G50 / G54): the import-shaped ones. This file reads ONE source, so a plain
 * needle could only ever match that source - but the project's rule is that an import-shaped needle is spelled from
 * pieces everywhere, including in a file that cannot match itself, so the next reader gets the same count for the same
 * reason as in every other file of this suite.
 */
import dialogSource from './NetworkErrorDialog.vue?raw';

const count = (source: string, needle: string) => source.split(needle).length - 1;

const AXIOS_FROM = ['from', "'axios'"].join(' ');
const CLIENT_IMPORT = ["'", '../api/clien', 't'].join('');
const REVISED_ADOPTION_IMPORT = ["'", '../api/revisionAdoption', "'"].join('');

/** The `<template>` block only: a frame is markup, and prose about a frame is not a frame (G50). */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

const template = templateBlock(dialogSource);

/* `R8.3` (2026-11-07, the owner's word "The dialogs are not done, do it"): the Close button's WORD moved into
 * `src/i18n/messages.ts`, which is what `common.button.close.label` was created for -- the same button of SIX
 * dialogs. The markup fragment is otherwise this dialog's own, so it is spelled here in two pieces (G36) and the
 * two files that borrow this shape count the same fragment. */
const CLOSE_BUTTON_MARKUP = [
  `<q-btn dense size="md" flat :label="msg('common.button.close.label')" `,
  'v-close-popup />',
].join('');

describe('NetworkErrorDialog.vue - the frame a failure deserves (2026-10-31, item 26)', () => {
  it('draws TWO headlines, chosen from the kind the interceptor recorded, and one of them is the shipped word', () => {
    expect(count(template, '{{ headline }}')).toBe(1);
    // RE-POINTED 2026-11-07 (`R8.3`, the dialogs tranche): the two headline WORDS are no longer spelled in this
    // component -- they are asked, `msg('dialog.networkError.refused.label')` for a refusal and
    // `msg('dialog.networkError.title.label')` for a failure with no answer. The claim is unchanged: the file still
    // holds a choice between exactly two headlines, and the shipped one still exists. 1 became 1, on a new needle.
    expect(count(dialogSource, "msg('dialog.networkError.refused.label')")).toBe(1);
    expect(count(dialogSource, "msg('dialog.networkError.title.label')")).toBe(1);
    // One headline in the markup: the dialog does not carry two cards or two headings, it carries one heading and a
    // choice between two words for it.
    expect(count(template, 'text-h6')).toBe(1);
  });

  it("keeps the `noAnswer` frame's shipped wording word for word, because a real network failure must read as it always read", () => {
    // RE-POINTED 2026-11-07 (`R8.3`): the shipped wording is the same wording, held in the dictionary rows
    // `dialog.networkError.body.copy` ('A network error occurred' / 'Une erreur réseau est survenue') and
    // `dialog.networkError.messageLabel.label` ('Error Message:' / "Message d'erreur :"). The English side is pinned
    // AS TEXT in `src/i18n/messages.test.ts`, so "word for word" is still proved -- just not in this file.
    expect(count(template, "msg('dialog.networkError.body.copy')")).toBe(1);
    expect(count(template, "msg('dialog.networkError.messageLabel.label')")).toBe(1);
    // Both lines are drawn only for the frame they were written for - which is why a refusal cannot reach them.
    expect(count(template, 'v-if="!refusal"')).toBe(2);
  });

  it("draws the `refusal` frame as ONE paragraph: the answer's own words, and nothing added under them", () => {
    /* Your word of 2026-10-28 on `RestoreRefusalDialog.vue` ("what the fuck is this sentence in the dialog, remove this
       crap"), pinned there as one `<p>` and not two. The refusal frame obeys the same ruling: no invented explanation
       beside the sentence the service wrote. */
    expect(count(template, '<p v-if="refusal">{{ message }}</p>')).toBe(1);
    expect(count(template, '<p')).toBe(3); // two under the network frame, one under the refusal frame
  });

  it('prints the sentence in exactly the one spelling, in both frames, and holds no sentence of its own', () => {
    expect(count(template, '{{ message }}')).toBe(2);
    for (const sentence of [
      'restore it first',
      'cannot be moved into a deleted folder',
      'changed by someone else',
      'a root stays at the top level',
      'Not authorized',
    ]) {
      expect(count(dialogSource, sentence), sentence).toBe(0);
    }
  });

  it('READS the frame and decides nothing: no local flag, no request, no store, no second reading of the answer', () => {
    expect(count(dialogSource, REVISED_ADOPTION_IMPORT)).toBe(1);
    expect(count(dialogSource, 'failureFrameKind.value')).toBe(1);
    expect(count(dialogSource, 'computed(')).toBe(3); // refusal, headline and the v-model proxy - no fourth decision
    expect(count(dialogSource, 'ref(')).toBe(0);
    expect(count(dialogSource, 'watch(')).toBe(0);
    // The component is told which kind it is; it is not the file that asks the question. Call-shaped needles (G50):
    // this file's own header NAMES `refusalSentence` in prose, and prose is not a call.
    expect(count(dialogSource, ['refusalSentence', '('].join(''))).toBe(0);
    expect(count(dialogSource, ['failureFrameFor', '('].join(''))).toBe(0);
    for (const forbidden of [AXIOS_FROM, CLIENT_IMPORT, 'api/endpoints', 'defineStore', 'axios']) {
      expect(count(dialogSource, forbidden), forbidden).toBe(0);
    }
  });

  it('props are unchanged: the pair this dialog has always taken, and no third one', () => {
    expect(count(dialogSource, 'defineProps<')).toBe(1);
    expect(count(dialogSource, 'modelValue: boolean;')).toBe(1);
    expect(count(dialogSource, 'message: string;')).toBe(1);
    expect(count(dialogSource, 'defineEmits<')).toBe(1);
    expect(count(dialogSource, "'update:modelValue'")).toBe(2); // the proxy reads it and writes it
  });

  it('is still the shape `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` borrow, fragment for fragment', () => {
    expect(count(template, '<q-dialog')).toBe(1);
    expect(count(template, '</q-dialog>')).toBe(1);
    expect(count(template, '<q-card style="width: 600px; max-width: 95vw">')).toBe(1);
    expect(count(template, '<q-card-section class="text-h6">')).toBe(1);
    expect(count(template, '<q-card-actions align="right">')).toBe(1);
    expect(count(template, CLOSE_BUTTON_MARKUP)).toBe(1);
    expect(count(template, 'persistent')).toBe(0);
    expect(count(dialogSource, 'emit(')).toBe(1);
  });
});
