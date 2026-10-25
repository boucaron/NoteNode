import { beforeEach, describe, expect, it } from 'vitest';

import {
  PERMISSION_REFUSAL_DETAIL,
  closePermissionRefusal,
  isPermissionRefusal,
  isPermissionRefusalError,
  openPermissionRefusalFor,
  permissionRefusalDetail,
  permissionRefusalVisible,
} from './permissionRefusal';

/*
 * 2026-10-25 - the recognition half of the permission gate, on its own.
 *
 * This file drives a pure function and two flags, which is exactly what the module is: no request library, no
 * component, no network. The value it pins is the one decision the frontend ruling turns on - which failed answer is
 * THE refusal and which is just another failure - because the same status number is going to mean more than one thing
 * in this app later ("no role" today, a finer permission split later), and a dialog that opens on a number alone
 * would tell the second story with the first dialog's words.
 *
 * The bodies below are the real bodies the backend answers. The 403 one is the byte order the gate was measured
 * answering (`NotAuthorizedAccessDeniedHandlerTest` in the backend prints it off its own response object); the 401 and
 * 500 ones are the shapes `ApiProblemAdvice` was measured answering for `/check-auth` and for a storage failure. They
 * are written as plain objects, which is what the module reads, and it is why the module can be tested at all.
 */

describe('isPermissionRefusal - the one question, both halves required', () => {
  it('says yes to 403 carrying the ruled sentence', () => {
    expect(
      isPermissionRefusal(403, {
        detail: PERMISSION_REFUSAL_DETAIL,
        instance: '/notenodes/active',
        status: 403,
        title: 'Forbidden',
      }),
    ).toBe(true);
  });

  it('says no to the same status carrying any other sentence - the finer permission split of later must not borrow this dialog', () => {
    expect(isPermissionRefusal(403, { detail: 'Not allowed to delete that node', status: 403 })).toBe(false);
    expect(isPermissionRefusal(403, { status: 403 })).toBe(false);
    expect(isPermissionRefusal(403, undefined)).toBe(false);
    expect(isPermissionRefusal(403, 'plain text body')).toBe(false);
    expect(isPermissionRefusal(403, null)).toBe(false);
  });

  it('says no to the ruled sentence arriving under any other status', () => {
    // The sentence is the gate's, but a 401 /check-auth answer carries the sentence "User is not authenticated" and a
    // 500 carries a storage sentence; neither is this refusal, and neither may open this dialog.
    expect(isPermissionRefusal(401, { detail: PERMISSION_REFUSAL_DETAIL, status: 401 })).toBe(false);
    expect(isPermissionRefusal(500, { detail: PERMISSION_REFUSAL_DETAIL, status: 500 })).toBe(false);
    expect(isPermissionRefusal(200, { detail: PERMISSION_REFUSAL_DETAIL, status: 200 })).toBe(false);
  });

  it('says no to shapes that are not an answer body at all, and throws nothing', () => {
    for (const shape of [undefined, null, 'a string', 403, [], {}, new Error('no connection')]) {
      expect(isPermissionRefusal(403, shape)).toBe(false);
    }
    expect(isPermissionRefusal(undefined, { detail: PERMISSION_REFUSAL_DETAIL })).toBe(false);
  });

  it('does not accept a detail that is not text', () => {
    expect(isPermissionRefusal(403, { detail: 403, status: 403 })).toBe(false);
    expect(isPermissionRefusal(403, { detail: null, status: 403 })).toBe(false);
    expect(isPermissionRefusal(403, { detail: ['Not authorized'], status: 403 })).toBe(false);
  });
});

describe('openPermissionRefusalFor - writes the two flags, or writes nothing', () => {
  beforeEach(() => {
    closePermissionRefusal();
  });

  it('opens the refusal and carries the backend sentence as it was written', () => {
    const opened = openPermissionRefusalFor(403, {
      detail: 'Not authorized',
      instance: '/notes/sorted',
      status: 403,
      title: 'Forbidden',
    });

    expect(opened).toBe(true);
    expect(permissionRefusalVisible.value).toBe(true);
    expect(permissionRefusalDetail.value).toBe('Not authorized');
  });

  it('writes nothing at all when the answer is not the refusal, and answers false', () => {
    for (const [status, data] of [
      [403, { detail: 'Some other refusal', status: 403 }],
      [401, { detail: 'User is not authenticated', instance: '/check-auth', status: 401, title: 'Unauthorized' }],
      [500, { detail: 'An error occurred while deleting note', status: 500, title: 'Internal Server Error' }],
    ] as const) {
      expect(openPermissionRefusalFor(status, data), `status ${status}`).toBe(false);
      expect(permissionRefusalVisible.value).toBe(false);
      expect(permissionRefusalDetail.value).toBe('');
    }
  });

  it('closes the refusal and clears the sentence with it', () => {
    openPermissionRefusalFor(403, { detail: 'Not authorized', status: 403 });

    closePermissionRefusal();

    expect(permissionRefusalVisible.value).toBe(false);
    expect(permissionRefusalDetail.value).toBe('');
  });
});

describe('isPermissionRefusalError - the same question, asked of a caught error', () => {
  /* The guard in src/router/index.ts is what calls this, and it calls it on whatever its own call threw. The shapes
   * below are the ones an axios rejection actually carries (an error with a `response` holding `status` and `data`) and
   * the ones it does not (a plain Error from a failed connection, an object with no response, an error whose response
   * is a 401 or a 403 saying something else). Written as plain objects: this module reads structure, not the request
   * library's class, and the axios gate (G36 / G54) is why. */
  const shaped = (status: number, data: unknown) => ({
    isAxiosError: true,
    response: { status, data, headers: {}, config: {} },
  });

  it('says yes to a caught refusal, the body the gate was measured answering', () => {
    expect(
      isPermissionRefusalError(
        shaped(403, { detail: 'Not authorized', instance: '/check-auth', status: 403, title: 'Forbidden' }),
      ),
    ).toBe(true);
  });

  it('says no to every other failed answer', () => {
    expect(isPermissionRefusalError(shaped(403, { detail: 'Some other refusal', status: 403 }))).toBe(false);
    expect(
      isPermissionRefusalError(
        shaped(401, {
          detail: 'User is not authenticated',
          instance: '/check-auth',
          status: 401,
          title: 'Unauthorized',
        }),
      ),
    ).toBe(false);
    expect(isPermissionRefusalError(shaped(500, { detail: 'A storage failure', status: 500 }))).toBe(false);
  });

  it('says no to shapes that carry no answer at all, and throws nothing', () => {
    for (const shape of [undefined, null, 'a string', new Error('no connection'), {}, { response: null }]) {
      expect(isPermissionRefusalError(shape), JSON.stringify(shape) ?? String(shape)).toBe(false);
    }
    expect(isPermissionRefusalError({ response: { status: 403 } })).toBe(false);
  });
});

describe('the ruled sentence is one value, not two copies', () => {
  it('the constant is the backend sentence, spelled once', () => {
    // The backend spells it in `NotAuthorizedAccessDeniedHandler.NOT_AUTHORIZED_DETAIL`; this file cannot read a Java
    // source, so the pin here is the string itself, written once and named in both places. If either side moves, one
    // of the two tests above stops matching and the refusal stops being recognised - which is the loud failure this
    // pin is for, not a quiet one.
    expect(PERMISSION_REFUSAL_DETAIL).toBe('Not authorized');
  });
});
