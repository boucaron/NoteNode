import { describe, expect, it } from 'vitest';

import { carriedRevision, refusalSentence } from './revisionAdoption';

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
