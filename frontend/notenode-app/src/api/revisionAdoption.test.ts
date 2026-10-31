import { describe, expect, it, afterEach } from 'vitest';

import {
  carriedRevision,
  failureFrameFor,
  raiseFailureFrame,
  refusalSentence,
  resetFailureFrame,
  failureFrameKind,
} from './revisionAdoption';

/*
 * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5, "no silent overwrites") — the two rules this piece's browser
 * half stands on, pinned as data in the one file that owns them.
 *
 * WHY A FILE OF ITS OWN AND WHY THE PINS ARE HERE RATHER THAN AT EACH CALL SITE. Five places write (the editor's Save,
 * the note rename, the note move, the two folder writes, the two restores), and every one of them has to adopt the
 * counter the answer carries and show the sentence a refusal wrote. A rule pinned once, in the file that owns it, is a
 * rule that cannot be re-implemented five different ways; what the call-site files pin is that they CALL these two
 * (`src/features/editor/useMarkdownEditor.test.ts`, `src/features/note/useNoteRenameAndMoveDialogs.test.ts`,
 * `src/features/node/useNodeRenameAndDeleteDialogs.test.ts`).
 *
 * WHAT A TEST FILE CANNOT CARRY, said before any of it is read: nothing here proves that a real Postgres refuses the
 * write that raced. The guard this piece built lives in a SQL `WHERE ... AND revision = :expected`, and no mock can
 * run one. What is pinned here is the CLIENT's half: what number it keeps after a write, and what sentence it shows
 * when a write is refused.
 */

describe('carriedRevision — the counter this client keeps after a write succeeded', () => {
  it('takes the number the answer carries, which is the number the row now carries', () => {
    // A guarded write raises the row's counter by one, and the answer is the row read back AFTER that write: the note
    // saved from 4 comes back carrying 5, and 5 is the number the next save has to name.
    expect(carriedRevision({ id: 'n-1', revision: 5 }, 4)).toBe(5);
  });

  it('does not confuse the answer with the claim: a 0 answered is 0, not 1', () => {
    // A create answers the new row's first counter (your answer "start at zero"), and a client that assumed
    // "claim + 1" everywhere would hold 1 for a row that carries 0 - which its next save would then be refused for.
    expect(carriedRevision({ id: 'n-1', revision: 0 }, 0)).toBe(0);
  });

  it("falls back to the guarded write's own rule - one higher than the claim - when the answer names no counter", () => {
    /* An answer with no `revision` key is not an answer this application gives: every note body and every folder body
       it answers carries the key since this piece. So the fallback is the rule of the write, not a guess: a guarded
       write moves 4 to 5, and 5 keeps the client's next save working. It is named here rather than left as behaviour
       a reader has to discover. */
    expect(carriedRevision({}, 4)).toBe(5);
    expect(carriedRevision(null, 4)).toBe(5);
    expect(carriedRevision(undefined, 0)).toBe(1);
  });

  it('refuses to invent one from a value that is not a number', () => {
    // A string counter would be a number this client cannot hold (`Note.revision` is a `number`), and `NaN` is the
    // one value a comparison with it can never match - both fall back rather than reaching the next request.
    expect(carriedRevision({ revision: '5' }, 4)).toBe(5);
    expect(carriedRevision({ revision: Number.NaN }, 4)).toBe(5);
  });
});

describe('refusalSentence — the sentence the backend wrote, read off a failed answer', () => {
  it('reads `detail`, which is where this application puts what it means', () => {
    // The 409 of the second writer, spelled exactly as `backend/.../service/RevisionGuard.java` builds it.
    expect(
      refusalSentence({
        response: {
          status: 409,
          data: {
            detail: 'This note has been changed by someone else since it was last seen: the save was refused.',
            status: 409,
            title: 'Conflict',
            instance: '/notes/n-1',
          },
        },
      }),
    ).toBe('This note has been changed by someone else since it was last seen: the save was refused.');
  });

  it('reads the 400 twin the same way, because both refusals speak in one voice', () => {
    expect(
      refusalSentence({
        response: {
          data: { detail: 'A folder delete must name the revision it writes from: this request carries none.' },
        },
      }),
    ).toBe('A folder delete must name the revision it writes from: this request carries none.');
  });

  it('answers an empty string when there is no sentence to read, so the caller keeps its shipped copy', () => {
    // A request that got no answer at all (the network-error case), an answer with no `detail`, and a body that is not
    // an object are all the same non-sentence, and none of them changes what the call site says.
    expect(refusalSentence({ message: 'Network Error' })).toBe('');
    expect(refusalSentence({ response: { data: { status: 500 } } })).toBe('');
    expect(refusalSentence({ response: { data: 'Internal Server Error' } })).toBe('');
    expect(refusalSentence(null)).toBe('');
    expect(refusalSentence('a string')).toBe('');
  });
});

/*
 * 2026-10-31, item 26 (your word "Allowed to do variant B") - the frame a failure deserves.
 *
 * The failure this replaces was measured, not imagined: a ROOT folder move answered 409 with the root sentence in the
 * body and the screen drew `Network Error` / "A network error occurred" over it (docs/P5-ITEM26-STOP-2026-10-31-1105.md,
 * reading T1). So the question pinned here is the one that decides that screen: did an answer arrive and say why not?
 *
 * WHAT THESE ROWS DO NOT PIN: the WORDS each frame draws. That is `src/components/NetworkErrorDialog.vue`'s, and it is
 * pinned in `src/components/NetworkErrorDialog.test.ts`. What is pinned here is the decision, and that it is one
 * reading of `detail` - `failureFrameFor` calls `refusalSentence` above rather than walking the body a second way.
 */
describe('failureFrameFor / raiseFailureFrame - the two kinds, and no third (2026-10-31, item 26)', () => {
  afterEach(() => {
    resetFailureFrame();
  });

  it("answers refusal for item 26's own refusals, the ones that reached the screen under the wrong frame", () => {
    expect(
      failureFrameFor({
        response: {
          status: 409,
          data: {
            detail:
              'This folder is a root of the tree and cannot be moved: a root stays at the top level (folder ID c0b38e2c).',
            status: 409,
            title: 'Conflict',
            instance: '/notenodes/c0b38e2c/move/563c8cf1',
          },
        },
      }),
    ).toBe('refusal');

    expect(
      failureFrameFor({
        response: {
          status: 409,
          data: { detail: 'This note is deleted and cannot be moved: restore it first (note ID aaa7d0bf).' },
        },
      }),
    ).toBe('refusal');

    expect(
      failureFrameFor({
        response: {
          status: 409,
          data: {
            detail:
              'This note cannot be moved into a deleted folder (folder ID 547107a4): restore that folder first, or choose another one.',
          },
        },
      }),
    ).toBe('refusal');
  });

  it('answers refusal for the 400 twin as well, because a refusal that names no counter is still an answer', () => {
    expect(
      failureFrameFor({
        response: {
          status: 400,
          data: { detail: 'A note save must name the revision it writes from: this request carries none.' },
        },
      }),
    ).toBe('refusal');
  });

  it('answers noAnswer for the case the shipped wording was written for, and for every non-answer', () => {
    // A transport failure has no `response` at all; a 500 with no `detail` is an answer that says nothing; a body that
    // is a bare string or null is the same non-sentence. All of them keep the frame this dialog has always drawn.
    expect(failureFrameFor({ message: 'Network Error' })).toBe('noAnswer');
    expect(failureFrameFor({ response: { status: 500, data: { status: 500 } } })).toBe('noAnswer');
    expect(failureFrameFor({ response: { status: 500, data: 'Internal Server Error' } })).toBe('noAnswer');
    expect(failureFrameFor({ response: { status: 502, data: { detail: '' } } })).toBe('noAnswer');
    expect(failureFrameFor(null)).toBe('noAnswer');
    expect(failureFrameFor('a string')).toBe('noAnswer');
  });

  it('reads the kind through `refusalSentence`, so `detail` is walked in one place and not twice in two ways', () => {
    // The same body answers both questions, and a refusal with a sentence is a refusal whether or not its status is a
    // number this application has met before - the kind asks the sentence question, never the status question.
    const error = { response: { status: 418, data: { detail: 'Some refusal this app has never seen.' } } };

    expect(refusalSentence(error)).toBe('Some refusal this app has never seen.');
    expect(failureFrameFor(error)).toBe('refusal');
  });

  it('raises the kind, answers what it wrote, and the LAST failure wins - which is what the dialog reads', () => {
    expect(raiseFailureFrame({ response: { status: 409, data: { detail: 'restore it first' } } })).toBe('refusal');
    expect(failureFrameKind.value).toBe('refusal');

    // A genuine network failure right after a refusal re-writes the kind: the frame belongs to the failure that opened
    // the dialog, not to the last frame the screen drew.
    expect(raiseFailureFrame({ message: 'Network Error' })).toBe('noAnswer');
    expect(failureFrameKind.value).toBe('noAnswer');
  });

  it('resets to the shipped frame, the way `closePermissionRefusal` clears its two flags', () => {
    raiseFailureFrame({ response: { status: 409, data: { detail: 'a refusal' } } });
    resetFailureFrame();

    expect(failureFrameKind.value).toBe('noAnswer');
  });
});
