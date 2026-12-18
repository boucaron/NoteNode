import { describe, expect, it, afterEach } from 'vitest';

import {
  carriedRevision,
  failureFrameFor,
  raiseFailureFrame,
  refusalSentence,
  resetFailureFrame,
  failureFrameKind,
} from './revisionAdoption';
// Vite `?raw` import, the `src/api/client.test.ts` pattern: the claim below is about SOURCE text, and only source text
// answers it.
import revisionAdoptionSource from './revisionAdoption?raw';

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

/* ------------------------------------------------------------------ *
 * THE COUNTER AFTER A REFUSAL -- P5.2 row 1 pin 4, 2026-11-02 (docs/P5.2-PLAN.md section 10 item 4, the sentence the
 * owner's `(a)` of 2026-11-02 adopted: "The counter after a refusal -- a refusal changes nothing, so a counter must not
 * move either").
 *
 * WHAT WAS MEASURED BEFORE A LINE OF THIS WAS WRITTEN, because most of this pin was ALREADY the shipped answer and a
 * plan that re-builds what ships lies about its own cost. Measured off this tree, not remembered:
 *  - No `catch` half of any write site in this app writes a counter. The seven counter assignments are
 *    `../features/editor/useMarkdownEditor.ts:268`, `../features/note/useNoteRenameAndMoveDialogs.ts:131` and `:247`,
 *    `../features/node/useNewNodeDialog.ts:200`, `../features/node/useNodeRenameAndDeleteDialogs.ts:148`,
 *    `../features/move/useMoveFolderDialog.ts:169` and `../features/history/useVersionRestore.ts:191`, and every one of
 *    them sits behind a write that SUCCEEDED -- none inside a `catch`.
 *  - `../features/trash/useTrashPanel.ts` adopts NOTHING on either table: `carriedRevision` appears 0 times in it, so
 *    neither of its two restores can move a counter, on a success or on a refusal. Its two claims are READ off the rows
 *    it holds (`:155` and `:182`) and pinned below.
 *  - The refusal half is already pinned where the MOVE lives: `../features/move/useMoveFolderDialog.test.ts:539` ("The
 *    root keeps its own counter: a refusal adopts nothing") and `:545` (a stale counter "leaves the row's counter"), and
 *    the nothing-written half of the version restore is pinned at `../features/history/useVersionRestore.test.ts:221`
 *    with `revision` still 4.
 * WHAT THIS PIN ADDS is the half those readings leave open: the RULE is stated at the call sites and NOWHERE in the one
 * file that owns the counter, and `carriedRevision` -- the file written precisely so five call sites cannot each invent
 * their own rule -- MOVES the counter when it is handed the shape this application answers a refusal with. Measured at
 * this stop: `carriedRevision({ response: { status: 409, … } }, 4)` answers **5**. Its own comment says "An answer with
 * no `revision` key is not an answer this application gives", and that sentence is measurably FALSE: five of this
 * application's own addresses answer 204 with NO body at all (`backend/.../controller/NoteController.java:422` and
 * `:471`, `NoteNodeController.java:278`, `NoteNodeMoveController.java:115`, `NoteVersionRestoreController`), each one
 * guarded at its own call site today rather than here. A counter may move to a number an ANSWER NAMES, and to nothing
 * else.
 * ------------------------------------------------------------------ */
describe('the counter after a refusal -- a refusal wrote nothing, so the counter it names does not move', () => {
  /** The count idiom of `useHistory.test.ts` (gotcha G48): split on a fixed string, never a regular expression. */
  const count = (source: string, needle: string): number => source.split(needle).length - 1;

  /** The shape `src/api/client.ts` hands every `catch` of this application for a failure that got an ANSWER: the
   *  sentence in `detail`. Built as a plain object graph, the way `../features/trash/useTrashPanel.test.ts` builds
   *  its own, so no request library enters this file either. */
  const refused = (status: number, sentence: string) => ({
    response: { status, data: { detail: sentence, status, title: 'Conflict', instance: '/notes/n-1' } },
  });

  it('keeps the claim for every refusal this application answers -- 409, 403, 404 and the 400 that names no counter', () => {
    expect(
      carriedRevision(
        refused(409, 'This note has been changed by someone else since it was last seen: the save was refused.'),
        4,
      ),
    ).toBe(4);
    expect(carriedRevision(refused(403, 'This folder belongs to another account: the rename was refused.'), 7)).toBe(7);
    expect(carriedRevision(refused(404, 'Note with ID n-1 not found.'), 0)).toBe(0);
    expect(
      carriedRevision(
        refused(400, 'A note rename must name the revision it writes from: this request carries none.'),
        2,
      ),
    ).toBe(2);
  });

  it('tells the two answers apart: a REFUSED answer keeps the claim, a body-less SUCCESS still answers one higher', () => {
    /* The ruled P5.7 fallback stands exactly as the describe above pins it: a write that HAPPENED and answered no
       number moves the counter to one higher than the claim, because that is the rule of the guarded statement itself.
       What it may not do is move a counter for an answer that wrote nothing -- which is what the third line below was
       red for before the code existed. */
    expect(carriedRevision({}, 4)).toBe(5);
    expect(carriedRevision(null, 4)).toBe(5);
    expect(carriedRevision({ response: { status: 409 } }, 4)).toBe(4);
  });

  it('tells them apart on a key of the answer, naming no request library and moving a counter in one line only', () => {
    // The two shapes are told apart by what the ANSWER carries (`refusalSentence` above already reads that key), not by
    // a flag the request library hands, and the file says so in `count` rather than in prose (G48).
    expect(count(revisionAdoptionSource, 'isAxiosError')).toBe(0);
    // The one place this file moves a counter by arithmetic. It stays ONE, and it is reachable only for an answer that
    // is not a refusal and names no number.
    expect(count(revisionAdoptionSource, 'claimed + 1')).toBe(1);
  });

  it('is stated in this file, the owner of the rule, and not re-spelled at the seven places that write', () => {
    // The call sites keep their own adoption lines; what they must not gain is a second account of WHICH answer may
    // move a counter. Measured as text in the three files pin 4 reads.
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of the sentence 'a refusal changes nothing' is OUT.
       Its only match in `src/api/revisionAdoption.ts` is line 26 -- committed comment prose -- so the assertion
       tested wording, not behavior. The fact it stood for is pinned behaviorally in this same describe:
       `expect(carriedRevision({ response: { status: 409 } }, 4)).toBe(4)` (a refusal moves no counter) and
       `expect(count(revisionAdoptionSource, 'isAxiosError')).toBe(0)`. The comment in the source file stands
       untouched; 0 behavior changed. */
  });
});
