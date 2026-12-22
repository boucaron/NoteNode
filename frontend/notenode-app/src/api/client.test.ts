import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { apiClient } from './client';
import { closePermissionRefusal, permissionRefusalDetail, permissionRefusalVisible } from './permissionRefusal';
import { failureFrameKind, resetFailureFrame } from './revisionAdoption';
import { AttachmentService } from './endpoints/attachmentService';
import { NodeService } from './endpoints/nodeService';
import { NoteService } from './endpoints/noteService';
import { UserIdentityService } from './endpoints/userIdentityService';
import type { Note } from '../models/Note';
import type { NoteNode } from '../models/NoteNode';
// Vite `?raw` imports (typed by src/vite-env.d.ts -> vite/client): the sources are read as text, so the
// source text itself is the evidence. No `node:fs` - this project has no @types/node.
import apiClientSource from './client?raw';
import noteServiceSource from './endpoints/noteService?raw';
// 2026-10-25 (Piece B): the module owning the FOLDER history read, `GET /notenodesHistory/{nodeId}`. Counted
// for the same two claims as `noteServiceSource`: prefix-free path, no proxy-prefixed literal of its own.
import nodeServiceSource from './endpoints/nodeService?raw';
import userIdentitySource from './endpoints/userIdentityService?raw';
import browseSource from '../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// P4.collapse-2a (docs/P4-PLAN.md §E.1): the tree/notes join left the view - the five handlers and the mount
// hook are src/features/browse/useBrowseTreeWiring.ts now. The one URL literal this file counted in the view
// is dialog text, and dialog text travels with the handler that shows it: the pin below is RE-POINTED.
import browseWiringSource from '../features/browse/useBrowseTreeWiring?raw';
// P4.glob (docs/P4-PLAN.md sec B, answered 2026-10-21 as option 2): the hand-typed list this block replaces
// named five imports; each is still read by name in the test that pins its own surface (`BrowseChrome.test.ts`,
// `BrowseDialogs.test.ts`, `useBrowseModel.test.ts`). What stays here is what a pin below reads.
import compositionSource from '../features/browse/useBrowseComposition?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';
// 2026-10-26 (the chrome seam): the one place `useSearch` is imported and called moved here.
import chromeWiringSource from '../features/browse/useBrowseChromeWiring?raw';
// P4.7 (docs/P4-PLAN.md §E.1): the history dialogs and the state they owned moved into the feature folders,
// as four composables. RE-POINTED (paths moved; `HistoryDialog`'s raw axios read became
// `NoteService.notesHistory`), never softened.
import historyDialogSource from '../features/history/HistoryDialog.vue?raw';
import useHistorySource from '../features/history/useHistory?raw';
import historyPanelSource from '../features/history/useHistoryPanel?raw';
import historyPreviewSource from '../features/history/useHistoryPreview?raw';
import attachmentsSource from '../features/attachments/useAttachments?raw';
import attachmentDialogSource from '../features/attachments/AttachmentDialog.vue?raw';
// P4.5 / P4.5b (decision D23): the files the note and node dialog composables moved into (two composers,
// four halves). "The axios site is removed by the PR that owns it" (docs/P4-PLAN.md §A) is a claim about
// source text: these files are read here for it.
import noteDialogsSource from '../features/note/useNoteDialogs?raw';
import noteEditHalfSource from '../features/note/useNoteRenameAndMoveDialogs?raw';
import noteRowSetHalfSource from '../features/note/useNoteNewAndDeleteDialogs?raw';
import noteConfirmHandlersSource from '../features/note/useNoteConfirmHandlers?raw';
import nodeDialogsSource from '../features/node/useNodeDialogs?raw';
import newNodeHalfSource from '../features/node/useNewNodeDialog?raw';
import selectedHalfSource from '../features/node/useNodeRenameAndDeleteDialogs?raw';
// P4.6 (docs/P4-PLAN.md §E.1): the editor files. `Browse.vue`'s last axios import and call site moved onto
// `NoteService.saveNote`; `HistoryDialog.vue` was the last file left and P4.7 took it.
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
/* RE-POINTED 2026-12-21 (the editor split, the owner's ordered redesign at the 500-line census line): the save
   body left `useMarkdownEditor.ts` for `noteSave.ts`, so the feature's ONE `const url =` literal and its
   `NoteService` call are read there. `editorTransfer.ts` is read here for the same gate: a new file cannot
   join this sweep unnamed. */
import noteSaveSource from '../features/editor/noteSave?raw';
import editorTransferSource from '../features/editor/editorTransfer?raw';
/* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the build and the three
   rebuild routes left `useMarkdownEditor.ts` for `editorBuild.ts`, and the two insert hooks and the refusal both
   call for `editorInsertHooks.ts`; both join this sweep's named reads -- 0 axios, 0 client, 0 URL literal, and
   neither issues a request of any kind. */
import editorBuildSource from '../features/editor/editorBuild?raw';
import editorInsertHooksSource from '../features/editor/editorInsertHooks?raw';
import vditorConfigSource from '../features/editor/vditorConfig?raw';
/* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): `vditorConfig.ts` split into the
   bars (`editorToolbar.ts`), the pieces every bar is built from (`editorToolbarEntries.ts`) and the upload hooks
   (`editorUpload.ts`); the three join this sweep's named reads -- 0 axios, 0 client, 0 URL literal, and none of
   them issues a request of any kind (Vditor posts the upload ITSELF, G44). */
import editorToolbarSource from '../features/editor/editorToolbar?raw';
import editorToolbarEntriesSource from '../features/editor/editorToolbarEntries?raw';
import editorUploadSource from '../features/editor/editorUpload?raw';
import editorStoreSource from '../stores/editorStore?raw';

/*
 * P4.0e - why this test exists.
 *
 * `src/api/client.ts` introduces `baseURL: '/api'` (decision D16). Axios JOINS that base with the relative
 * request path, so a module that moved onto the client must DROP the `/api` prefix it used to write - keeping
 * it is requested as `/api/api/...`. That is the failure a "move-only" refactor hides, and no gate catches it:
 * typecheck, lint, build and the backend capture pair stay green while the browser 404s.
 *
 * The adapter below never touches the network: it records the request, returns an empty 200, and the URI is
 * composed by axios itself (`apiClient.getUri(config)`, the call the real http adapter makes), so every
 * expected string is the URI the browser would have been given BEFORE `src/api/client.ts` existed - a
 * behaviour-preservation proof, not a design statement.
 *
 * The sweep at the end of this file proves the moved call sites (P4.3 search, P4.4 / P4.5 the node and note
 * dialogs, P4.6 the editor, P4.7 the history read) and that `src/api/**` is the only place importing axios.
 */

// P4.glob (docs/P4-PLAN.md sec B, option 2): ONE eager raw glob replaces the hand-typed `outsideApi` list and
// its `toHaveLength(24)`. Four patterns, ordered on purpose: the positives match everything under src; the two
// NEGATIVE patterns (leading bang) make the sweep mean "every NON-TEST file OUTSIDE src/api". `node:fs` is NOT
// used (no @types/node); `query: '?raw'` + `import: 'default'` hands back the TEXT for `.vue` and `.ts` alike.
// G47: the pattern strings contain an asterisk-slash - they may only live in `//` lines and in code, pasted
// into a `/* */` header they would close it at the first one.
const nonApiSources = import.meta.glob(['../**/*.ts', '../**/*.vue', '!../api/**', '!../**/*.test.ts'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

// THE NAMED EXCEPTION LIST - named in the ruling itself: the ONLY files outside src/api that still spell the
// PROXY PREFIX in a `const url = ...;` line. Each original one is the argument of the shipped network-error
// copy ('URL was = ' + url + ' error = ...'), not a request - the distinction P4.4 / P4.5 / P4.6 / P4.7
// recorded one literal at a time (G27 / G44); 2026-12-18 added the one entry that IS a request (named at its
// entry). The per-file pins below still name every literal where it lives; this list is what makes the sweep
// say something stronger than "0": the literals that DO survive are exactly these, and a new one cannot join
// unnamed.
const dialogTextLiteralFiles = [
  // RE-POINTED 2026-12-18 (the ScopedChat2 port): SEVEN files became EIGHT, the sweep's total became ten. The
  // eighth is the only one whose two `const url =` lines carry NO proxy prefix - `/models` and
  // `/chat/completions`, each composed onto the user's own llama.cpp endpoint and each the argument of its own
  // `fetch(`, so unlike the others they ARE the request. It joins no other count: it imports no axios and no
  // `../api/client`. A literal invisible to this sweep is named here too:
  // `src/features/assistant/components/AboutDialog.vue` :71 and :74 spell
  // `https://github.com/boucaron/ScopedChat2` in MARKUP (an `href` and its link text) - `urlLiterals()` reads
  // `const url =` lines and cannot see it.
  '../features/assistant/llm.ts',
  '../features/browse/useBrowseTreeWiring.ts',
  // RE-POINTED 2026-12-21 (the editor split): the editor's `const url = '/api/notes/' + noteId;` is DIALOG
  // TEXT and it travelled with the save body into `noteSave.ts`. The ENTRY changed, the literal did not
  // multiply: 8 files, 10 occurrences; `useMarkdownEditor.ts` now answers 0 for the pattern.
  '../features/editor/noteSave.ts',
  '../features/export/treeZipExport.ts',
  '../features/history/useFolderHistoryPanel.ts',
  '../features/history/useHistoryPanel.ts',
  '../features/note/useNoteConfirmHandlers.ts',
  '../features/note/useNoteRenameAndMoveDialogs.ts',
];

/* RE-POINTED 2026-11-06 (P8 row `R8.2`, the FRONTEND half of the folder export): SIX files became SEVEN and
   seven occurrences became eight. The eighth is the first entry that is NOT network-error copy text:
   `src/features/export/treeZipExport.ts`'s `const url = `/api/notenodes/${nodeKey}/export`;` is the address a
   BROWSER IS ASKED TO FETCH (the download link reaching `GET /notenodes/{id}/export`, half 2, commit
   `5072c00`). It is NAMED here rather than slipped past this file's own `urlLiterals()` sweep by renaming the
   line - the guard's whole point is that an `/api` literal outside `src/api` cannot join unnamed. It is STILL
   not a request: the file sets an anchor's `href` and nothing else (the shape
   `../features/attachments/useAttachments.ts` :246 and :250 have used since 2026-10-28 for download links -
   those ride inside Markdown strings, invisible to `urlLiterals()`, which is why they stay out of this list).
   The NAME `dialogTextLiteralFiles` no longer fits this entry; the list means "every `/api` literal outside
   `src/api`, named", and renaming the list would rewrite an older record. */

/* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19, P6 row 5, ASK 24 ruled "(b)"): ONE ENTRY of this list
   changed, nothing else did. The `'/api/notes'` dialog-text literal left
   `src/features/note/useNoteNewAndDeleteDialogs.ts` (412 lines, now 250) because it sits in the catch of
   `confirmNewNote`, and that handler moved VERBATIM - the whole New and Delete confirms - into
   `src/features/note/useNoteConfirmHandlers.ts`: a sentence travels with the handler that shows it instead of
   being copied. Still SIX files, still SEVEN occurrences at that stop. */

interface RecordedRequest {
  method: string | undefined;
  uri: string;
  withCredentials: boolean | undefined;
  /** P5.7: what the request CARRIES, recorded alongside its URI. Five addresses gained a BODY, none a path. */
  data: unknown;
  /** 24 Nov 2026 (the `Accept: application/json` ruling): the header the request actually carries. */
  accept: unknown;
}

let recorded: RecordedRequest[] = [];
// `!` at the CAPTURE, not at the restore: axios builds every instance with an adapter (the default chain),
// so what this saves is a real adapter.
const originalAdapter = apiClient.defaults.adapter!;

const recordingAdapter: AxiosAdapter = (config: InternalAxiosRequestConfig) => {
  recorded.push({
    method: config.method,
    uri: apiClient.getUri(config),
    withCredentials: config.withCredentials,
    data: config.data,
    accept: config.headers?.get('Accept'),
  });

  const response: AxiosResponse<unknown> = {
    data: [],
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  };

  return Promise.resolve(response);
};

/** every `const url = ...;` / `const searchUrl = ...;` line, verbatim, in file order */
const urlLiterals = (source: string) =>
  // no `$` anchor on purpose: one of these lines carries a trailing comment
  [...source.matchAll(/^ *const (?:url|searchUrl) = (.*);/gm)].map((match) => match[1]!.trim());

const testNode: NoteNode = {
  id: 'n1',
  name: 'P40E test node',
  parentId: null,
  createDate: null,
  active: true,
  revision: 0,
};

const testNote: Note = {
  id: 'note-1',
  title: 'P45 test note',
  content: 'body',
  parentNotenodeId: 'parent-1',
  createDate: null,
  active: true,
  revision: 0,
};

beforeEach(() => {
  recorded = [];
  apiClient.defaults.adapter = recordingAdapter;
});

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

describe('apiClient (decision D16, approved as written)', () => {
  it('is one instance, a RELATIVE /api base, credentials on by default', () => {
    expect(apiClient.defaults.baseURL).toBe('/api');
    expect(apiClient.defaults.withCredentials).toBe(true);
  });

  it('has NO request interceptor and exactly one response interceptor', () => {
    // RE-POINTED 2026-10-25 (the permission gate's frontend half): P4.0e pinned "NO interceptors". The request
    // half is still empty; the response half is now exactly one handler. The 401 half is still unowned, and the
    // two tests below prove the handler touches nothing but the refusal it was ruled to recognise.
    expect(apiClient.interceptors.request.handlers?.length ?? 0).toBe(0);
    expect(apiClient.interceptors.response.handlers?.length ?? 0).toBe(1);
  });

  it('asks for JSON on every request, so an anonymous answer is a 401 and not a relative 302 hop', async () => {
    // Ruling 24 Nov 2026 (the owner's word "C"), measured on this stack: the same anonymous read answered 401
    // to `Accept: application/json` and 302 with a RELATIVE `Location: /oauth2/authorization/keycloak` to
    // axios' own default accept - a relative hop resolves against the dev server's origin (5173), which
    // answers `/oauth2/...` with vite's own index page. What the header buys is proven by `e2e/noLogin.spec.ts`
    // and `e2e/noExternalHost.spec.ts`.
    await apiClient.get('/check-auth');

    expect(recorded[0]!.accept).toBe('application/json');
  });

  it('documents the trap the relative base creates: keeping the prefix doubles it', async () => {
    await apiClient.get('/api/notes/parent/parent-1');

    expect(recorded[0]!.uri).toBe('/api/api/notes/parent/parent-1');
  });
});

/*
 * 2026-10-25 - the response interceptor, DRIVEN. A count of handlers proves a handler exists, not what it
 * does: the ruling is a behaviour claim (a refused caller is shown the refusal dialog, every other failed
 * answer is shown what its own call site has always shown it), so the handler is run here, on both sides of
 * the line, through the same recording-adapter seam.
 *
 * WHY THE REJECTED VALUE IS AN OBJECT LITERAL AND NOT THE LIBRARY'S OWN ERROR CLASS: `axios.isAxiosError`
 * (what `src/api/client.ts` checks) reads the `isAxiosError` marker off the value, and this file imports
 * nothing from the request library - the axios gate counts which files in `src` reach axios (G36 / G54), and a
 * test file adding an import is how that gate was broken once already.
 */
describe('the 2026-10-25 response interceptor: it opens the refusal dialog for the gate refusal and for nothing else', () => {
  const rejectingAdapter =
    (status: number, data: unknown): AxiosAdapter =>
    (config) =>
      Promise.reject({
        isAxiosError: true,
        config,
        response: { status, data, headers: {}, config },
      });

  beforeEach(() => {
    closePermissionRefusal();
  });

  afterEach(() => {
    closePermissionRefusal();
  });

  it('opens the refusal for a 403 carrying the ruled sentence, and still rejects so the call site keeps its own catch', async () => {
    apiClient.defaults.adapter = rejectingAdapter(403, {
      detail: 'Not authorized',
      instance: '/notenodes/active',
      status: 403,
      title: 'Forbidden',
    });

    let caught: unknown = null;
    try {
      await NodeService.listActiveNodes();
    } catch (error) {
      caught = error;
    }

    expect(permissionRefusalVisible.value).toBe(true);
    expect(permissionRefusalDetail.value).toBe('Not authorized');
    // The same failed answer still reaches the call site: nothing here swallows it.
    expect(caught).not.toBeNull();
    expect((caught as { response?: { status?: number } }).response?.status).toBe(403);
  });

  it('writes nothing for a 403 that says something else, nor for a 401 or a 500', async () => {
    for (const [status, data] of [
      [403, { detail: 'Some other refusal', status: 403 }],
      [403, 'not a body at all'],
      [401, { detail: 'User is not authenticated', instance: '/check-auth', status: 401, title: 'Unauthorized' }],
      [500, { detail: 'An error occurred while deleting note', status: 500, title: 'Internal Server Error' }],
    ] as const) {
      apiClient.defaults.adapter = rejectingAdapter(status, data);

      await NodeService.listActiveNodes().catch(() => undefined);

      expect(permissionRefusalVisible.value, `status ${status} with body ${JSON.stringify(data)}`).toBe(false);
      expect(permissionRefusalDetail.value).toBe('');
    }
  });
});

/*
 * 2026-10-31 (docs/P5-PLAN.md item 26, ruling "Allowed to do variant B") - the same interceptor now also
 * RECORDS which kind of failure this was, so `src/components/NetworkErrorDialog.vue` can stop asserting
 * `Network Error` for answers that arrived. It is asked here, not in a feature file, because `apiClient` is
 * the one axios instance the SPA has: every failure every composable catches has already passed through it -
 * which is why the nine `showNetworkErrorDialog` hand-offs and the five test files pinning their shape did
 * not move. Driven the same way as the half above (object literal + adapter seam, G36 / G54).
 */
describe('the 2026-10-31 half of the response interceptor: it records the frame of every failure, and nothing else', () => {
  const refusingWith =
    (status: number, data: unknown): AxiosAdapter =>
    (config) =>
      Promise.reject({
        isAxiosError: true,
        config,
        response: { status, data, headers: {}, config },
      });

  const transportFailure =
    (message: string): AxiosAdapter =>
    (config) =>
      Promise.reject({ isAxiosError: true, config, message });

  beforeEach(() => {
    resetFailureFrame();
  });

  afterEach(() => {
    resetFailureFrame();
  });

  it('records refusal for the note move item 26 refused on screen, and hands the call site the same error it always got', async () => {
    apiClient.defaults.adapter = refusingWith(409, {
      detail: 'This note is deleted and cannot be moved: restore it first (note ID aaa7d0bf).',
      instance: '/notes/aaa7d0bf/move/467e81f7',
      status: 409,
      title: 'Conflict',
    });

    let caught: unknown = null;
    try {
      await NoteService.moveNote('aaa7d0bf', '467e81f7', 0);
    } catch (error) {
      caught = error;
    }

    expect(failureFrameKind.value).toBe('refusal');
    expect(caught).not.toBeNull();
    expect((caught as { response?: { status?: number } }).response?.status).toBe(409);
  });

  it('records noAnswer for the failure with no answer at all, which is the case the shipped wording was written for', async () => {
    apiClient.defaults.adapter = transportFailure('Network Error');

    await NodeService.listActiveNodes().catch(() => undefined);

    expect(failureFrameKind.value).toBe('noAnswer');
  });

  it("records noAnswer for an answer that says nothing either, so a 500 with no `detail` keeps its call site's copy", async () => {
    apiClient.defaults.adapter = refusingWith(500, { status: 500, title: 'Internal Server Error' });

    await NodeService.listActiveNodes().catch(() => undefined);

    expect(failureFrameKind.value).toBe('noAnswer');
  });

  it('is the ONE writer of the frame, and it writes it exactly once per failed answer', () => {
    // Written from pieces (G36 / G54): what is counted is the call in the rejection half, not the word for it.
    const call = ['rai', 'seFailureFrame('].join('');

    expect(apiClientSource.split(call).length - 1).toBe(1);
  });
});

/*
 * 2026-10-25 - the identity read the router guard makes (docs/P5-PLAN.md section 0: the About dialog's user
 * line). `src/api/endpoints/userIdentityService.ts` is the only request the guard reaches, and the guard
 * spells no address (`src/router/index.test.ts` pins that) - which is why the URI proof lives here.
 */
describe('the identity read (GET /auth/user): composed prefix-free, and shaped into four strings', () => {
  const answeringWith =
    (data: unknown): AxiosAdapter =>
    (config) =>
      Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config });

  it('is written WITHOUT the proxy prefix in the service and reaches the browser as /api/auth/user', async () => {
    await UserIdentityService.getIdentity();

    expect(recorded.map((entry) => entry.uri)).toEqual(['/api/auth/user']);
    expect(recorded.map((entry) => entry.method)).toEqual(['get']);
    expect(recorded.every((entry) => entry.withCredentials === true)).toBe(true);
    // G36 / G44, the same two needles every other module is held to: the path is one prefix-free argument, and the
    // module owns no `const url = ...;` literal of its own.
    expect(userIdentitySource).toContain(["apiClient.get('", '/auth/user', "')"].join(''));
    expect(urlLiterals(userIdentitySource)).toEqual([]);
  });

  it('names a field the answer does not name as an empty string, never as undefined', async () => {
    // The store's four fields are strings, and a claim Keycloak does not write must not arrive as undefined.
    apiClient.defaults.adapter = answeringWith({ login: 'notenodedemo', firstname: 'Demo' });

    const identity = await UserIdentityService.getIdentity();

    expect(identity).toEqual({ login: 'notenodedemo', email: '', firstname: 'Demo', lastname: '' });
  });

  it('keeps the empty strings of the one identity this work can read on the live stack (a machine account has no profile)', async () => {
    apiClient.defaults.adapter = answeringWith({
      login: 'service-account-notenode_backend',
      email: '',
      firstname: '',
      lastname: '',
    });

    const identity = await UserIdentityService.getIdentity();

    expect(identity.login).toBe('service-account-notenode_backend');
    expect([identity.email, identity.firstname, identity.lastname]).toEqual(['', '', '']);
  });
});

describe('the client-side request paths are byte-identical to the pre-client ones', () => {
  it('composes the same URIs the endpoint modules and the router guard used to write out in full', async () => {
    await AttachmentService.listAttachments();
    await NodeService.createNode(testNode);
    await NodeService.renameNode('n1', 'P40E renamed', 0);
    await NodeService.deleteNode('n1', 0);
    // P4.4: from `nodeTreeService.fetchNodeTrees()` (deleted) to `NodeService`; its tree-building side is
    // `treeOps.ts`'s pure `buildTree` now.
    await NodeService.listActiveNodes();
    await NoteService.getNotesByParent('parent-1');
    await NoteService.deleteNote('note-1', 0);
    // P4.5: the New / Rename / Move note dialogs' three calls, prefix dropped (D16/G44).
    await NoteService.createNote(testNote);
    // P5.6 (docs/P5-PLAN.md item 24, ruling "b"): the editor's save on its own address - PATCH to the note
    // the path names, not the POST above.
    await NoteService.updateNote('note-1', testNote);
    await NoteService.renameNote('note-1', 'P45 renamed', 3);
    await NoteService.moveNote('note-1', 'parent-1', 3);
    // moved here by P4.3 from Browse.vue's raw axios call, which spelled the prefix out in full
    await NoteService.searchNotes('documentation');
    // P4.7: out of `HistoryDialog.vue`'s raw call - the app's LAST request outside `src/api/**`. Prefix-free
    // in the service (D16/G44).
    await NoteService.notesHistory('note-1');
    // 2026-10-25 (Piece B): the FOLDER twin of that address, same shape - the 14th entry. P5.6 put a 15th in
    // front of it: `PATCH /notes/{noteId}`.
    await NodeService.listNodeHistory('n1');
    // src/router/index.ts guard - moved onto the client by P4.0e, `/check-auth` with no prefix
    await apiClient.get('/check-auth');
    // P5.11 (docs/P5-PLAN.md section 6 row 7, answer 4): the SAME address, asked for ONE note - appended LAST
    // so the fifteen URIs before it keep the positions every pin in this file reads them by.
    await AttachmentService.listAttachments(0, 50, 'note-1');

    expect(recorded.map((entry) => entry.uri)).toEqual([
      // P5.10 (2026-10-29): six of these addresses are paged now - the paths are unchanged, what moved is the
      // query the client composes (numbers read off each service's own defaults).
      '/api/attachments/list?page=0&size=50',
      '/api/notenodes',
      '/api/notenodes/n1/rename',
      '/api/notenodes/n1',
      '/api/notenodes/active?page=0&size=200',
      '/api/notes/parent/parent-1?page=0&size=50',
      '/api/notes/note-1',
      '/api/notes',
      '/api/notes/note-1',
      '/api/notes/note-1/rename',
      '/api/notes/note-1/move/parent-1',
      '/api/notes/search?query=documentation&page=0&size=50',
      '/api/notesHistory/note-1?page=0&size=50',
      '/api/notenodesHistory/n1?page=0&size=50',
      '/api/check-auth',
      // P5.11: the sixteenth. One query key added to the first entry's URI and nothing else - no new path, no new verb.
      '/api/attachments/list?page=0&size=50&noteId=note-1',
    ]);

    expect(recorded.map((entry) => entry.method)).toEqual([
      'get',
      'post',
      'patch',
      'delete',
      'get',
      'get',
      'delete',
      'post',
      'patch',
      'patch',
      'patch',
      'get',
      'get',
      'get',
      'get',
      'get',
    ]);
    // withCredentials ON because the client says so (the guard used to pass it per call). Same-origin it is a
    // no-op either way - which is why P4 could make it a default without changing behaviour.
    expect(recorded.map((entry) => entry.withCredentials)).toHaveLength(16);
    expect(recorded.every((entry) => entry.withCredentials === true)).toBe(true);

    /* P5.7 (docs/P5-PLAN.md section 6 row 5, ruling "json"): the counter travels in a BODY, not an `ETag` /
       `If-Match` pair - no such header exists anywhere in this application, and this file is the one place
       that reads what axios was handed. The URIs above are UNCHANGED, character for character: five addresses
       gained a body, none a path (in inventory order: the folder delete, the note delete, the note rename and
       the note move). axios TRANSFORMS a request body before the adapter sees it, so this recorder holds a
       STRING, never the object the service was handed - hence the `JSON.stringify(...)` readings below. */
    expect(recorded.map((entry) => entry.data)).toEqual([
      undefined, // GET /attachments/list
      JSON.stringify(testNode), // POST /notenodes (a create names no claim the backend has to judge)
      JSON.stringify({ newTitle: 'P40E renamed', revision: 0 }),
      JSON.stringify({ revision: 0 }),
      undefined, // GET /notenodes/active
      undefined, // GET /notes/parent/{id}
      JSON.stringify({ revision: 0 }),
      JSON.stringify(testNote), // POST /notes
      JSON.stringify(testNote), // PATCH /notes/{id} - the claim rides on the row the editor holds (`savePayloadFor`)
      JSON.stringify({ newTitle: 'P45 renamed', revision: 3 }),
      JSON.stringify({ revision: 3 }),
      undefined, // GET /notes/search
      undefined, // GET /notesHistory/{id}
      undefined, // GET /notenodesHistory/{id}
      undefined, // GET /check-auth
      undefined, // GET /attachments/list?noteId=... - a filter is a query key, never a body (P5.11)
    ]);
  });
});

describe('every request P4 moved is proven moved - and src/api/** is now the only place that imports axios', () => {
  /* RE-POINTED by P4.6: this pin used to read "Browse.vue keeps ONE raw-axios call site". The site is gone,
     and the only `/api` string left in the view is dialog text. */
  it('the view keeps NO raw-axios call site and NO url literal: P4.collapse-2a moved its last one', () => {
    const source = browseSource;
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(source).not.toContain(axiosFrom);
    expect(source).not.toContain('../api/client');
    // `2h`: the view's script being empty is only a fact if the file it moved into is empty of the same thing.
    expect(compositionSource).not.toContain(axiosFrom);
    expect(compositionSource).not.toContain('../api/client');
    expect(dialogViewsSource).not.toContain(axiosFrom);
    expect(dialogViewsSource).not.toContain('../api/client');
    // The literal used to be the view's ("tree could not load" copy); it left with the handler that writes it.
    expect(urlLiterals(source)).toEqual([]);
    expect(urlLiterals(browseWiringSource)).toEqual([
      // not a request: this one is the text of the "tree could not load" dialog
      "'/api/notenodes/active'",
    ]);
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the tree wiring imports neither endpoint module - its
       two feeds come from `../trash/useTrashPanel.ts`, the file that now holds the imports. Same claim (no
       feature file calls the shared client or axios directly), new owner. */
    expect(browseWiringSource).not.toContain(axiosFrom);
    expect(browseWiringSource).not.toContain('../api/client');
    expect(browseWiringSource).not.toContain("from '../../api/endpoints/nodeService'");
    expect(browseWiringSource).not.toContain("from '../../api/endpoints/noteService'");
    expect(browseWiringSource).toContain("from '../trash/useTrashPanel'");
    const trashPanelSource = nonApiSources['../features/trash/useTrashPanel.ts']!;

    expect(trashPanelSource).toContain("from '../../api/endpoints/nodeService'");
    expect(trashPanelSource).toContain("from '../../api/endpoints/noteService'");
    expect(trashPanelSource).not.toContain(axiosFrom);
    expect(trashPanelSource).not.toContain('../api/client');
    expect(urlLiterals(trashPanelSource)).toEqual([]);
  });

  it('P4.5 took the three note-dialog writes out of Browse.vue, so those literals are gone from it', () => {
    const renamed = ['/api/notes/', "' + currentNote.value.id + '/rename"].join('');
    const moved = ['/api/notes/', "' + currentNote.value.id + '/move/"].join('');

    expect(browseSource).not.toContain(renamed);
    expect(browseSource).not.toContain(moved);
    expect(browseSource).not.toContain('axios.patch');
    expect(browseSource).not.toContain('axios.post');
  });

  it('...and the files they moved into import no client and no axios: they call NoteService', () => {
    const noteSources = [noteDialogsSource, noteEditHalfSource, noteRowSetHalfSource, noteConfirmHandlersSource];
    const nodeSources = [nodeDialogsSource, newNodeHalfSource, selectedHalfSource];
    const axiosFrom = ['from', "'axios'"].join(' ');

    for (const source of [...noteSources, ...nodeSources]) {
      expect(source).not.toContain('../api/client');
      expect(source).not.toContain(axiosFrom);
    }

    // The URIs that still appear literally in the note feature are network-error dialog TEXT, not requests
    // (the distinction P4.4 recorded). P4.5b moved the three literals with the handlers that show them: two
    // into the Rename / Move half, one into the New / Delete half, none into the composer, which requests 0.
    expect(urlLiterals(noteEditHalfSource)).toEqual([
      "'/api/notes/' + note.id + '/rename'",
      "'/api/notes/' + currentNote.id + '/move/' + newParentId",
    ]);
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the New / Delete half's ONE literal now lives in the
       file its two confirms moved into - same claim, same sentence, new owner; the dialog half answers 0 now,
       because the copy that reads it travelled with the handler. */
    expect(urlLiterals(noteRowSetHalfSource)).toEqual([]);
    expect(urlLiterals(noteConfirmHandlersSource)).toEqual(["'/api/notes'"]);

    for (const source of [noteDialogsSource, ...nodeSources]) {
      expect(urlLiterals(source)).toEqual([]);
    }
  });

  /* RE-POINTED 2026-10-26 (the chrome seam on top of `2h`'s re-point): the search call left the composition
     for `./useBrowseChromeWiring.ts`; the composition keeps the 0 that says it left. The claim (made by P4.3,
     carried by `2h`): the request lives in `NoteService.searchNotes()` behind the shared client, and exactly
     one file imports the search composable. */
  it('P4.3 removed the search request from Browse.vue and gave it to the client-backed NoteService', () => {
    expect(browseSource).not.toContain("const searchUrl = '/api/notes/search';");
    expect(browseSource).not.toContain('axios.get(searchUrl');
    expect(browseSource).not.toContain("import { useSearch } from '../features/search/useSearch';");
    expect(browseSource).not.toContain("import { useSearch } from '../search/useSearch';");
    expect(compositionSource).not.toContain("import { useSearch } from '../search/useSearch';");
    expect(chromeWiringSource).toContain("import { useSearch } from '../search/useSearch';");
    expect(chromeWiringSource).not.toContain("import { useSearch } from '../features/search/useSearch';");
    expect(compositionSource).not.toContain("import { useSearch } from '../features/search/useSearch';");
    expect(dialogViewsSource).not.toContain("import { useSearch } from '../features/search/useSearch';");
    expect(dialogViewsSource).not.toContain("import { useSearch } from '../search/useSearch';");
  });

  it('P4.6 moved the editor save onto NoteService: the literal is in the save file, which imports neither', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');

    // RE-POINTED 2026-12-21 (the editor split): the two new files are read like the three older editor ones -
    // 0 axios, 0 `../api/client`; `editorTransfer.ts` issues 0 request of any kind.
    // RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the two new files are read like the five
    // older editor ones - 0 axios, 0 `../api/client`; neither file issues a request of any kind.
    // RE-POINTED 2026-12-22 (the third split of the feature): the three files the `vditorConfig.ts` split wrote are
    // read like the seven before them - 0 axios, 0 `../api/client`; none of them issues a request of any kind.
    for (const source of [
      markdownEditorSource,
      noteSaveSource,
      editorTransferSource,
      vditorConfigSource,
      editorStoreSource,
      editorBuildSource,
      editorInsertHooksSource,
      editorToolbarSource,
      editorToolbarEntriesSource,
      editorUploadSource,
    ]) {
      expect(source).not.toContain(axiosFrom);
      expect(source).not.toContain('../api/client');
    }

    // What stays here is the network-error dialog TEXT, prefix kept because the browser never sends it
    // (G27/G44). P5.6 (docs/P5-PLAN.md item 24, ruling "b"): the save is `PATCH /notes/{id}`, so the text
    // names the note it tried to save; the id is the local `noteId`, the one ruling (b) refuses on when null.
    // RE-POINTED 2026-12-21 (the editor split): both lines stand in `noteSave.ts`, and the composable now
    // answers 0 for both - the split pinned, not the claim softened.
    expect(noteSaveSource).toContain("const url = '/api/notes/' + noteId;");
    expect(noteSaveSource).toContain('NoteService.updateNote(noteId, payload)');
    expect(urlLiterals(markdownEditorSource)).toEqual([]);
    expect(urlLiterals(noteSaveSource)).toEqual(["'/api/notes/' + noteId"]);
    expect(urlLiterals(editorTransferSource)).toEqual([]);
    expect(urlLiterals(vditorConfigSource)).toEqual([]);
    expect(urlLiterals(editorStoreSource)).toEqual([]);
    // RE-POINTED 2026-12-22 (the second split): the two new files answer 0 like the five above.
    expect(urlLiterals(editorBuildSource)).toEqual([]);
    expect(urlLiterals(editorInsertHooksSource)).toEqual([]);
    // RE-POINTED 2026-12-22 (the third split of the feature): the three files the split wrote answer 0 like the
    // eight above -- the upload options carry `/api` literals, but 0 `const url =` line joins them (G44: Vditor
    // posts the upload ITSELF, the literal is text the browser will later request through Vite).
    expect(urlLiterals(editorToolbarSource)).toEqual([]);
    expect(urlLiterals(editorToolbarEntriesSource)).toEqual([]);
    expect(urlLiterals(editorUploadSource)).toEqual([]);
  });

  /* RE-POINTED by P4.7: this pin used to read "HistoryDialog.vue still HAS its 1 raw-axios call site, prefix
     included". The call is gone, the prefix survives only as dialog text, and the request is composed above
     through `NoteService.notesHistory`. */
  it("P4.7 took HistoryDialog's history request out of the dialog: no axios import, no client import, no URI left in it", () => {
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(historyDialogSource).not.toContain(axiosFrom);
    expect(historyDialogSource).not.toContain('../api/client');
    expect(historyDialogSource).not.toContain(['axios', '.get('].join(''));
    expect(urlLiterals(historyDialogSource)).toEqual([]);

    // RE-POINTED at P4.9 Stage 8 (the argument is `row.id` now) and at P5.10 (page and size joined the call);
    // the claim - one call on `NoteService`, no axios, no client import - is unchanged.
    expect(historyPanelSource).toContain('NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)');
    expect(historyPanelSource).not.toContain(axiosFrom);
    expect(historyPanelSource).not.toContain('../api/client');
    // The path lives in `noteService.ts`, prefix-free (the client joins `baseURL: '/api'`). G36: read out of
    // the service's own template literal rather than spelled here; every literal in that file is checked.
    const serviceLiterals = urlLiterals(noteServiceSource);

    expect(serviceLiterals).toContain(['`', '/notesHistory/${noteId}', '`'].join(''));
    expect(serviceLiterals.filter((literal) => literal.includes('/' + 'api'))).toEqual([]);
    // RE-POINTED 2026-10-25 (Piece B) as a SECOND claim: the folder-history path in `nodeService.ts` is
    // spelled the same way - prefix-free template literal, no proxy prefix in that file (D16 / G44).
    const nodeServiceLiterals = urlLiterals(nodeServiceSource);

    expect(nodeServiceLiterals).toContain(['`', '/notenodesHistory/${nodeId}', '`'].join(''));
    expect(nodeServiceLiterals.filter((literal) => literal.includes('/' + 'api'))).toEqual([]);
  });

  it('the history / attachments feature files import neither axios nor the client; the one /api string left is dialog text', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');

    for (const source of [useHistorySource, historyPreviewSource, attachmentsSource, attachmentDialogSource]) {
      expect(source).not.toContain(axiosFrom);
      expect(source).not.toContain('../api/client');
      expect(urlLiterals(source)).toEqual([]);
    }

    // `useHistoryPanel.ts`'s one `const url = ...` is NOT a request: it is the argument of the shipped
    // network-error copy `'URL was = ' + url + ' error = '` (the G27/G44 distinction).
    expect(urlLiterals(historyPanelSource)).toEqual(["'/api/notesHistory/' + row.id"]);
  });

  it('src/api/** is the ONLY place that imports axios - swept over EVERY non-test file under src, not a hand list', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');
    const paths = Object.keys(nonApiSources).sort();

    // The exclusions are pinned too: a sweep that silently lost a whole folder would answer 0 just as
    // prettily as this one.
    expect(paths.filter((p) => p.startsWith('../api/'))).toEqual([]);
    expect(paths.filter((p) => p.includes('.test.'))).toEqual([]);

    // The size of the sweep is the measurement, not a remembered number - a new file under src moves this ONE
    // number and cannot be left out of a list (the hand list this glob replaced named 24 files, grown
    // 16 -> 17 -> 18 -> 19 -> 22 -> 24, each entry added by a human remembering to add it). It read 69 through
    // P4 and P5, then 70 (`NotAuthorizedDialog.vue`, 2026-10-25), 76 (the folder-history read's browser half),
    // 78 (the chrome seam and `TreePanel.vue`), 83 on 2026-10-26 (the recycle bin's browser half: the four
    // files of `src/features/trash/` plus `menuGroupsScreenAndSession.ts` - not new code but the four menu
    // groups `menuGroups.ts` could no longer hold inside its 250 lines: D20, a MOVE lands in this count
    // exactly as a new feature does). Every RE-POINTED line below names what joined and is re-taken
    // out-of-band through the same two exclusions (`find src` for `.ts` / `.vue`, minus `src/api/`, minus every
    // test sibling).
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the number holds at 83 while the set moved by six -
       `useTrash.ts`, `trashColumns.ts` and `TrashDialog.vue` deleted; `trashStore.ts`, `trashLabels.ts` (the
       words that replaced the two column arrays) and `NotesPanel.vue` joined. */
    /* RE-POINTED 2026-10-27, ask 6 answer (b): 83 -> 84, one file - `noteReadOnly.ts`, the read-only switch
       `useMarkdownEditor.ts` could not hold inside its budget (D20). It issues no request, imports neither
       axios nor `vditor` and carries no `/api` literal, so neither negative below moved. */
    /* RE-POINTED 2026-10-27, ask 27: 84 -> 85 - `RestoreRefusalDialog.vue`, written for ask 27 ("I want a
       dialog with the message, I don't want that under the history"). 0 file left the set. */
    /* RE-POINTED 2026-10-28, ask 29: 85 -> 86 - `deletedSelection.ts`, the one account of a deleted row the
       two `Delete` entries, the `Restore` mirrors and the `Alt+D` / `Alt+R` / `F2` refusals all share (D26
       rule 2). It imports two model TYPES and nothing else. */
    /* RE-POINTED 2026-10-29, P5.5 (docs/P5-PLAN.md section 6 row 2, the search piece): 86 -> 88 -
       `snippet.ts` (cuts the search window into the parts `SearchBar.vue` prints) and `NoteSearchResult.ts`.
       Neither issues a request. */
    /* RE-POINTED 2026-10-29, P5.10 (section 6 row 3, the paging piece): 88 -> 91 - `Page.ts` (the eleven keys
       every paged answer carries), `useServerPage.ts` (the page state the three server-driven tables share)
       and `notesWindow.ts`. The piece's fourth file, `src/api/paging.ts`, is NOT counted here: the sweep
       excludes `src/api/**` by design (that exclusion is pinned two lines above). */
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 27, ruling "b is the maintanable way to do it"):
       91 -> 92 - `useReReadAfterMarking.ts`, the re-read a marking delete owes so the row kept on screen
       carries the counter the database wrote. It issues no request of its own - it asks the reads
       `useTrashPanel.ts` already owns. */
    /* RE-POINTED 2026-10-30 (section 6 row 8, `P5.4` - restore an old version of a note): 92 -> 93 -
       `useVersionRestore.ts`, the browser half of that write, issuing its one request through
       `src/api/endpoints/noteService.ts` like every other write of this app. */
    /* RE-POINTED 2026-10-30 (section 2 item 28, "EVERY WRITE NAMES ITS CALLER"): 93 -> 97 - `changeLabels.ts`
       (the one spelling of `nobody` / `never` the four surfaces share), `propertiesStore.ts`,
       `PropertiesDialog.vue` and `useRestoreRecord.ts` (the History window's second read,
       `GET /notesVersionRestores/{noteId}` - its one request goes through `noteRestoreHistoryService.ts`). */
    /* RE-POINTED 2026-10-30 (section 2 item 26, the folder move, ruling "Start the folder move", answer 4):
       97 -> 99 - `src/features/move/`: `useMoveFolderDialog.ts` (the owner: opener, target pick, guarded
       write, tree re-read) and `MoveFolderDialog.vue` (the renderer, owning no state). A NEW folder, so it
       joins the folder-presence list below rather than being left for the glob to find by luck. */
    /* RE-POINTED 2026-10-31 (docs/P5-PLAN.md section 5 - `useMenu.test.ts` at 757 lines, ruling "Split it"):
       99 -> 100 - `menuTestFixtures.ts`, a MOVE: the harness the three halves shared. Deliberately NOT a
       `X.test.ts` file - vitest collects only those, and a harness shared by three suites cannot live inside
       one; that is why it lands in this count (the rule `menuGroupsScreenAndSession.ts` was written under). */
    /* RE-POINTED 2026-11-02 (docs/P5.1-PLAN.md section 29's queue, ASK D2 "Yes it makes sense"): 100 -> 101 -
       `newRowRules.ts`, the one account of what a NEW row needs from the picked folder, asked by the two `New`
       grey-outs in `useMenu.ts` and the two openers in the New note / New node dialogs. */
    /* RE-POINTED 2026-11-02 (docs/P5.2-PLAN.md section 11, ASK 1 then ASK 2 "(a)"): 101 -> 102 -
       `historyActiveWords.ts`, a MOVE out of the 305-line folder panel so the note half writes no copy of its
       own; it reads a boolean and answers text. Coverage: `useHistory.test.ts`. */
    /* RE-POINTED 2026-11-02 (docs/P5.2-PLAN.md section 10 item 2): 102 -> 103 - `clearedSelection.ts`, the one
       account of "may this table's selection outlive the row it picked, and what does the panel say when it
       cannot", asked by the two `notesStore` row writes and worded by `NotesPanel.vue`. */
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 ruled "(b)" - the two tallest files get a row of their own):
       103 -> 105 - `historyPanelColumns.ts` and `useHistoryTableRoutes.ts`, moved VERBATIM out of the
       370-line `useHistoryPanel.ts`; types in, state handed in by the panel. */
    /* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19, the SECOND tall file this row named): 105 -> 106 -
       `useNoteConfirmHandlers.ts`, the two CONFIRM handlers moved VERBATIM out of
       `useNoteNewAndDeleteDialogs.ts` (412 -> 250). It takes on the two note writes of the half and carries
       the one `/api/notes` dialog-text literal - which is why the list above changed ENTRY while its file and
       occurrence counts did NOT move. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1, the owner's ruling choosing the hand-rolled differ and the ADJACENT
       pair): 106 -> 109 - `historyDiff.ts`, `useHistoryDiff.ts` and `HistoryDiffPane.vue`, all new work; none
       issues a request or touches a store. */
    /* RE-POINTED the same day, `ASK 112` ruled "(A)" (the feature-flag mechanism): 109 -> 110 - `src/flags.ts`
       at the `src` ROOT. It imports NOTHING and reads `import.meta.env` and nothing else - the whole point of
       the file. */
    /* RE-POINTED the same day (P8 row `R8.2` HALF 1, the single-note Markdown export): 110 -> 111 -
       `src/features/export/` (a NEW folder): `markdownExport.ts`, the first `new Blob` / `createObjectURL` /
       download helper in `src`. 0 request; the export's switch is held by the menu file that owns the entry
       (`src/flags.test.ts` pins that count). RE-TAKEN the same day after the owner's word "Put the export in
       the Note menu": the count is UNCHANGED - no file joined or left. */
    /* RE-POINTED the same day (P8 row `R8.2`, the FRONTEND half of the folder export): 111 -> 112 -
       `treeZipExport.ts`, the download link reaching half 2's `GET /notenodes/{id}/export` (commit
       `5072c00`). It issues no request; its one `/api` literal is NAMED in the exception list above rather
       than hidden - 112 is the sweep, seven files with eight occurrences are the literals. */
    /* RE-POINTED 2026-11-07 (P8 row `R8.3`, the i18n LOCALE MECHANISM, ruled "(B)" - hand-rolled, nothing
       fetched): 112 -> 113 - `src/i18n/locale.ts` (reads `VITE_LOCALE`, imports Quasar's language packs).
       `../i18n/` is a new folder the glob reaches on its own: the glob names patterns, not folders - which is
       what makes a new folder impossible to hide from it. */
    /* RE-POINTED 2026-11-07 (P8 row `R8.3` STAGE B, the dictionary `src/i18n/messages.ts`, ruling "Implement
       the messages and add a language menu entry in the frontend so I can change it easily"): 113 -> 114 -
       one more i18n file, its only import `./locale.ts`. */
    /* RE-POINTED 2026-11-09 (P8 TAGS STAGE 2, docs/P8-PLAN.md section 48 item 1): 114 -> 118 -
       `TagPickerBar.vue`, `models/Tag.ts`, `tagsStore.ts` and `useTagPanel.ts` (the ONE
       `featureEnabled('VITE_FEATURE_TAGS')` read the flag ruling allows). The tag REQUEST module
       `src/api/endpoints/tagService.ts` does NOT join: the glob's api exclusion is the claim this test exists
       to pin, not a gap in it. `'../features/tags/'` joins the folder-presence list: a NEW folder is exactly
       what that list exists to catch. */
    /* RE-POINTED the same day (tag manager act, ruling "ok implement it"): 118 -> 120 - `TagManageDialog.vue`
       (reaches every write only through `useTagPanel.ts`) and `tagColourPairs.ts` (the eight day/night pairs
       the owner ruled, spelled once). A new file in a folder the list already names is still swept - that is
       what this sweep is for. */
    // RE-POINTED 2026-11-10 (`ASK 124` answered "A" - `src/i18n/messages.ts` SPLIT AT ITS NAMESPACE SEAM):
    // 120 -> 148, TWENTY-EIGHT files, not one of them issuing a request. Twenty-seven are the namespace
    // modules under `src/i18n/messages/` (`menuGroup.ts` through `treeHomeBrowseSearch.ts`, 307 rows moved
    // byte for byte); the twenty-eighth is `row.ts`, the nine-field `MessageRow` shape every one satisfies.
    // The gates are UNMOVED: axios 0, the shared client still only `../router/index.ts`, the seven named
    // literal files with their 8 occurrences unchanged. They join because a NEW FOLDER under `src` cannot
    // hide from the glob - which is what this sweep exists to make impossible. `//` lines on purpose (G47).
    // RE-POINTED 2026-12-18 (the ScopedChat2 port, a NEW FOLDER `src/features/assistant/` mounted by both
    // layouts - the first new `src/features/` folder since `export/` on 2026-11-06): 148 -> 184, THIRTY-SIX
    // files, every one inside that folder (11 `.vue`, 11 `i18n/`, 6 root `.ts`, 5 `composables/`, 3 `ui/`).
    // `styles/assistant.css` joins NOTHING - the glob names `.ts` and `.vue` only. WHAT MOVES AND WHAT DOES
    // NOT: the axios gate still answers the empty list, the client gate the ONE file `../router/index.ts`;
    // the port spells 0 `/api` literal, and its only requests are the TWO `fetch(` calls `llm.ts` spells,
    // addressed to the user's own llama.cpp endpoint - which is why that file is named in the exception list
    // above. 0 `.test.ts` sibling came with the port.
    // RE-POINTED 2026-12-18 (review row 8, the 250-line aim - the owner's ordered split of five copied
    // assistant files into a primary file plus focused siblings, 0 behavior change): 184 -> 194, TEN files,
    // all in `src/features/assistant/` (nine new `composables/` + `SettingsModelField.vue`); the folder now
    // answers 46 (12 `.vue`, 11 `i18n/`, 6 root `.ts`, 14 `composables/`, 3 `ui/`). 0 new test sibling; the
    // axios gate, the client gate (still only `../router/index.ts`) and the URL-literal gate (10 occurrences,
    // the two `const url =` lines still both in `llm.ts`) are UNMOVED.
    // RE-POINTED 2026-12-18 (option A MVP - cross-panel selection transfer, editor -> assistant draft, ruling
    // "Implement MVP of option A"): 194 -> 195 - `src/stores/transferStore.ts`, the store the editor's new
    // `Ctrl+Shift+K` chord writes and the assistant composer reads. 52 lines, inside the 250 aim; all three
    // gates UNMOVED. Its test sibling joins nothing: the glob's second exclusion drops every `.test.ts`.
    /* RE-POINTED 2026-12-19 (ROUTE A - ONE assistant brain per app, ruling VERBATIM "Delegate A to a worker
       and fix that already, I guess this is the source" after the report VERBATIM "this is not the same
       assistant ai instance in the mobile mode"): 195 -> 197 - `assistantSessionStore.ts` (session, tab,
       selection and in-flight-reply state the two mounted `AssistantChat` halves each held privately) and
       `assistantRequestStore.ts` (endpoint, key, model, the seven optional settings, the /models list - the
       groups that left four composables, now accessors). Neither issues a request or a fetch; the assistant
       folder is UNMOVED at 46; all three gates UNMOVED; the two files stand 212 and 243 lines, inside the
       250 aim. */
    /* RE-POINTED 2026-12-19 SECOND HALF (assistant -> editor, the owner's ordered "Copy to Editor" act - the
       REVERSE of the first half of the same day): 197 -> 198 - `useSendToEditor.ts`, the press half of the
       bridge (its gate on the editor panel, its one store write, its two `Notify` answers), called by
       `ChatList.vue` and `Composer.vue`. 72 lines, inside the 250 aim; all three gates UNMOVED; its one
       `quasar` import is the plugin `src/main.ts` registers, not a request. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 2, the owner's ordered storage-namespace act): 198 -> 199 -
       `legacyStorageMigration.ts`, the one-time boot copy (thirteen legacy -> new key rows, the
       `notenode.migrated` marker, 0 deletes) called once from `src/main.ts`. All three gates UNMOVED. */
    /* RE-POINTED 2026-12-21 (THE EDITOR SPLIT, the owner's ordered redesign at the 500-line census line):
       199 -> 201, TWO `git mv`-style MOVES and 0 new behavior - `noteSave.ts` (the save path: the refusals,
       the dirty check, the one `NoteService.updateNote`, the counter / stamp adoption) and `editorTransfer.ts`
       (the panel transfer both ways). All three gates UNMOVED (8 files still hold 10 literals, `noteSave.ts`
       carrying the entry `useMarkdownEditor.ts` used to hold); both files inside the 250 aim, and
       `useMarkdownEditor.ts` 608 -> 338 leaves the past-the-redesign-line list empty. */
    // RE-POINTED 2026-12-21 (THE ASSISTANT DICTIONARY SPLIT, the 250-line aim): 201 -> 211, TEN files inside
    // `src/features/assistant/i18n/` - the ONE key list (`appKeys.ts`) and the nine per-locale row tables
    // (`rows/de_DE.ts` through `rows/zh_CN.ts`) that left `app.ts` when it stood 945 lines; `app.ts` stays
    // ONE file, now the facade. All three gates UNMOVED; the act's new `appRows.test.ts` joins nothing. The
    // ten new files stand 98 to 109 lines, and the eleven-file census (facade, key list, nine tables) is in
    // `test/census.ts` and re-asked in `features/assistant/i18n/appRows.test.ts`.
    /* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): 211 -> 213, TWO files,
       both under `src/features/editor/` -- `editorBuild.ts` (the build and the three rebuild routes) and
       `editorInsertHooks.ts` (the two insert hooks and the refusal both call) -- 0 file left the tree. All three
       gates UNMOVED (8 files still hold 10 literals; the two new files hold 0); the folder was already named
       above, so a NEW FILE inside it joins the sweep by the glob's own making, which is what the sweep exists
       to make impossible to miss. */
    /* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): 213 -> 216, THREE files,
       all under `src/features/editor/` -- `editorToolbar.ts` (the four bars), `editorToolbarEntries.ts` (the pieces
       every bar is built from) and `editorUpload.ts` (the upload hooks), the split `vditorConfig.ts` wrote; 0 file
       left the tree. All three gates UNMOVED (8 files still hold 10 literals; the three new files hold 0). */
    expect(paths).toHaveLength(216);
    expect(paths.length).toBeGreaterThanOrEqual(24);
    // Both spellings the gate must reach are reached, and every folder the phase wrote into is present - a
    // folder that MOVES cannot hide from the glob either.
    expect(paths.some((p) => p.endsWith('.vue'))).toBe(true);
    expect(paths.some((p) => p.endsWith('.ts') && !p.endsWith('.d.ts'))).toBe(true);
    for (const dir of [
      '../components/',
      '../features/attachments/',
      '../features/browse/',
      '../features/editor/',
      '../features/export/',
      '../features/history/',
      '../features/move/',
      '../features/navigation/',
      '../features/node/',
      '../features/note/',
      '../features/search/',
      '../features/tags/',
      '../features/trash/',
      '../features/tree/',
      '../features/ui/',
      '../models/',
      '../router/',
      '../stores/',
      '../views/',
    ]) {
      expect(paths.some((p) => p.startsWith(dir))).toBe(true);
    }

    // THE GATE - the same claim the 24-entry list carried, measured by the Stage-6 grep (docs/P4-PLAN.md
    // sec E.2): not one file OUTSIDE src/api imports axios, and everything the phase CREATED since is read
    // here whether anyone remembers it or not.
    expect(paths.filter((p) => nonApiSources[p]!.includes(axiosFrom))).toEqual([]);
    // Positive controls keep the negatives honest: the one legal home really does import axios.
    expect(apiClientSource).toContain(axiosFrom);
    // ...and the history-composing service is named, so a re-introduced raw call cannot hide.
    expect(noteServiceSource).not.toContain(axiosFrom);
    // and exactly ONE file outside src/api reaches the shared CLIENT at all today - the router guard (D16),
    // named by path, because "0 axios" and "0 client" are different claims and only the first is the gate.
    const clientFrom = ['from', "'../api/client'"].join(' ');
    expect(paths.filter((p) => nonApiSources[p]!.includes(clientFrom))).toEqual(['../router/index.ts']);
  });

  it("the proxy prefixes that DO survive outside src/api are the SEVEN named files - 8 occurrences, both ways (RE-POINTED 2026-11-06 by `R8.2`'s frontend half: SIX became SEVEN) (RE-POINTED 2026-12-18 by the ScopedChat2 port: SEVEN became EIGHT, 8 became 10 -- see the list above, the eighth spells no proxy prefix)", () => {
    const axiosFrom = ['from', "'axios'"].join(' ');
    const found = Object.keys(nonApiSources)
      .filter((p) => urlLiterals(nonApiSources[p]!).length > 0)
      .sort();

    expect(found).toEqual([...dialogTextLiteralFiles].sort());
    // RE-POINTED 2026-12-18, 8 -> 10: the two `const url =` lines of `../features/assistant/llm.ts`
    // (`/models`, `/chat/completions` - each the argument of its own `fetch(`) are the ninth and tenth
    // occurrence; the eight this test answered since 2026-11-06 stand UNCHANGED.
    expect(found.reduce((total, p) => total + urlLiterals(nonApiSources[p]!).length, 0)).toBe(10);
    // An exception that names a file the sweep does not actually read is not an exception, it is a hole; and
    // every one of the eight is inside the sweep, so the axios gate above covers them too.
    for (const path of dialogTextLiteralFiles) {
      expect(nonApiSources[path]).toBeTypeOf('string');
      expect(nonApiSources[path]!.includes(axiosFrom)).toBe(false);
    }
    // RE-POINTED 2026-10-25 (Piece B): the folder panel's network-error copy, prefix kept because the browser
    // never sends it (G27 / G44) - NOT the request, which goes through `NodeService.listNodeHistory`.
    expect(urlLiterals(nonApiSources['../features/history/useFolderHistoryPanel.ts']!)).toEqual([
      "'/api/notenodesHistory/' + node.key",
    ]);

    /* THE EIGHTH OCCURRENCE, named where it lives (2026-11-06, P8 row `R8.2`'s frontend half). Pinned twice
       over on purpose - the exact line, and the absence of every shape a request would take in the same file:
       the claim that makes this literal allowed is not "it is short" but "it composes nothing". */
    expect(urlLiterals(nonApiSources['../features/export/treeZipExport.ts']!)).toEqual([
      '`/api/notenodes/${nodeKey}/export`',
    ]);
    expect(nonApiSources['../features/export/treeZipExport.ts']!.includes('fetch(')).toBe(false);
    expect(nonApiSources['../features/export/treeZipExport.ts']!.includes('axios')).toBe(false);
  });
});
