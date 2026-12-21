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
// Vite `?raw` imports (typed by src/vite-env.d.ts -> vite/client): the sources P4.0e was not allowed to
// touch are read as text, so the source text itself is the evidence. No `node:fs` on purpose - this
// project has no @types/node and tsconfig.app.json is a DOM config.
import apiClientSource from './client?raw';
import noteServiceSource from './endpoints/noteService?raw';
// Added 2026-10-25 (Piece B): the module that owns the FOLDER history read, `GET /notenodesHistory/{nodeId}`. It is
// counted here for the same two claims `noteServiceSource` is counted for: the path is spelled prefix-free, and the
// module keeps no proxy-prefixed literal of its own.
import nodeServiceSource from './endpoints/nodeService?raw';
import userIdentitySource from './endpoints/userIdentityService?raw';
import browseSource from '../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+"): the tree/notes join left the view - the five handlers
// AND the mount hook that started them are src/features/browse/useBrowseTreeWiring.ts now. The one URL literal
// this file counted in the view is dialog text, and dialog text travels with the handler that shows it, so the
// pin below is RE-POINTED to the new file (never dropped, never softened).
import browseWiringSource from '../features/browse/useBrowseTreeWiring?raw';
// P4.glob (docs/P4-PLAN.md sec B, "`client.test.ts` counting", ANSWERED 2026-10-21 as option 2 and executed here as
// its OWN commit per D18): FIVE imports used to exist ONLY to join the hand list that this block replaces -
// `useBrowseModel`, `BrowseChrome.vue` and the three dialog components (`BrowseNoteDialogs` / `BrowseNodeDialogs` /
// `BrowseOtherDialogs`). They are deleted HERE, in the commit that stops using them, and the deletion is NOT a
// softening: the glob below reads every one of them, and each is still read by name in the test that pins its own
// surface (`BrowseChrome.test.ts`, `BrowseDialogs.test.ts`, `useBrowseModel.test.ts`). What stays in this file is
// what some OTHER pin below reads - `2h`'s two files included, read here for the two negatives in the first pin.
import compositionSource from '../features/browse/useBrowseComposition?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';
// 2026-10-26 (the chrome seam): the one place `useSearch` is imported and called moved here.
import chromeWiringSource from '../features/browse/useBrowseChromeWiring?raw';
// P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row): both dialogs are `git mv`-ed into the feature folders they now
// belong to, and the state / request / preview `HistoryDialog.vue` and `Browse.vue` owned became four
// composables. Re-pointed (never softened): the path changed because the FILES moved, and the axios pin below
// flipped because `HistoryDialog`'s raw `axios.get` moved onto `NoteService.notesHistory`.
import historyDialogSource from '../features/history/HistoryDialog.vue?raw';
import useHistorySource from '../features/history/useHistory?raw';
import historyPanelSource from '../features/history/useHistoryPanel?raw';
import historyPreviewSource from '../features/history/useHistoryPreview?raw';
import attachmentsSource from '../features/attachments/useAttachments?raw';
import attachmentDialogSource from '../features/attachments/AttachmentDialog.vue?raw';
// P4.5: the files the note/node dialogs moved into. They are read here for the same reason Browse.vue is:
// "the axios site is removed by the PR that owns it" (docs/P4-PLAN.md §A) is a claim about source text, and
// the count of files that still import axios is what proves it. P4.5b (decision D23) split each composable in
// its own folder, so the claim now reads six files - two composers and four halves - and the count it must
// answer is still 2.
import noteDialogsSource from '../features/note/useNoteDialogs?raw';
import noteEditHalfSource from '../features/note/useNoteRenameAndMoveDialogs?raw';
import noteRowSetHalfSource from '../features/note/useNoteNewAndDeleteDialogs?raw';
import noteConfirmHandlersSource from '../features/note/useNoteConfirmHandlers?raw';
import nodeDialogsSource from '../features/node/useNodeDialogs?raw';
import newNodeHalfSource from '../features/node/useNewNodeDialog?raw';
import selectedHalfSource from '../features/node/useNodeRenameAndDeleteDialogs?raw';
// P4.6 (docs/P4-PLAN.md §E.1): the editor files. `Browse.vue`'s last axios import + its last call site moved
// onto `NoteService.saveNote` here, so the count this test answers dropped from 2 to 1 - `HistoryDialog.vue`
// was the only file left that still reached axios directly, and `P4.7` (this commit) took that one.
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
/* RE-POINTED 2026-12-21 (the editor split, the owner's ordered redesign at the 500-line census line): the save body left
   `useMarkdownEditor.ts` for `noteSave.ts`, so the ONE `const url =` literal of this feature and its `NoteService` call
   are read there; `editorTransfer.ts` is the other file the split wrote and is read here for the same gate -- a new file
   under `src/features/editor/` cannot join this sweep unnamed. */
import noteSaveSource from '../features/editor/noteSave?raw';
import editorTransferSource from '../features/editor/editorTransfer?raw';
import vditorConfigSource from '../features/editor/vditorConfig?raw';
import editorStoreSource from '../stores/editorStore?raw';

/*
 * P4.0e - why this test exists.
 *
 * `src/api/client.ts` introduces `baseURL: '/api'` (decision D16). Axios JOINS that base with the
 * relative request path, so a module that moved onto the client must DROP the `/api` prefix it used to
 * write - and a module that kept it would be requested as `/api/api/...`. That is exactly the failure a
 * "move-only" refactor is most likely to hide, and no gate catches it: typecheck, lint, build and the
 * backend capture pair all stay green while the browser 404s.
 *
 * The adapter below never touches the network. It records the request and returns an empty 200, and the
 * URI is composed by axios itself (`apiClient.getUri(config)` - the same call the real http adapter
 * makes), so every expected string below is the URI the browser would have been given BEFORE
 * `src/api/client.ts` existed. This is a behaviour-preservation proof, not a design statement.
 *
 * The second block proves the call sites P4.0e was NOT allowed to touch. It is kept honest as P4 moves
 * them one by one: P4.3 took the `/api/notes/search` site (it lives in `NoteService.searchNotes` now, and
 * the URI test below composes it), `P4.4` / `P4.5` owned the node-and-notes ones, `P4.6` the editor ones and
 * `P4.7` `HistoryDialog`'s history read - which was the LAST one, so the count this test answers is now 0 and
 * `src/api/**` is the only place that imports axios.
 */

// P4.glob - the ruling this file recorded for itself, now executed (docs/P4-PLAN.md sec B, option 2). ONE eager raw
// glob replaces the hand-typed `outsideApi` list and its `toHaveLength(24)`. Four patterns, ordered on purpose: the
// two positives match everything under src INCLUDING src/api/** and every *.test.ts sibling, and the two NEGATIVE
// patterns - written with a leading bang - are what make the sweep mean "every NON-TEST file OUTSIDE src/api".
// `node:fs` is NOT used (this project has no @types/node, tsconfig.app.json is a DOM config); Vitest 5 runs this
// file on the Vite pipeline, which is what resolves `import.meta.glob`, and `query: '?raw'` + `import: 'default'`
// hands back the TEXT, for `.vue` and `.ts` alike (measured: the values are `string`, 70 of them on this tree, 69
// before src/features/tree/rootRules.ts landed at P5.14 commit 5).
// G47, kept in mind while writing this comment: those pattern strings CONTAIN an asterisk-slash, so they may only
// live in `//` lines and in code - pasted into a `/* */` header they would close that header at the first one.
const nonApiSources = import.meta.glob(['../**/*.ts', '../**/*.vue', '!../api/**', '!../**/*.test.ts'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

// THE NAMED EXCEPTION LIST - named in the ruling itself, so it is re-taken here rather than remembered: the ONLY
// files outside src/api that still spell the PROXY PREFIX in a `const url = ...;` line. RE-POINTED 2026-10-25 by
// Piece B (the folder-history read side): SIX files, seven occurrences re-measured on THIS tree - the seventh is
// `src/features/history/useFolderHistoryPanel.ts`, whose `const url = '/api/notenodesHistory/' + node.key` is the
// argument of its own network-error copy, the same kind of literal its note twin `useHistoryPanel.ts` carries. Not
// one of them is a request: each is the argument of the shipped network-error copy
// ('URL was = ' + url + ' error = ...'), the distinction P4.4 / P4.5 / P4.6 / P4.7 recorded one literal at a time
// (G27 / G44). The per-file pins below still name every literal where it lives; this list is what makes the sweep
// say something stronger than "0": the literals that DO survive are exactly these, and an eighth cannot join
// unnamed.
const dialogTextLiteralFiles = [
  // RE-POINTED 2026-12-18 (the ScopedChat2 port, `src/features/assistant/llm.ts`): SEVEN files became EIGHT and the
  // sweep's total below became ten. The eighth entry is the only one of the eight whose two `const url =` lines carry NO
  // proxy prefix -- they are `/models` and `/chat/completions` composed onto the user's own llama.cpp endpoint, and they
  // are the arguments of their own `fetch(`, so unlike the other eight they ARE the request. Two things are stated
  // rather than glossed: (1) it is NAMED here for exactly the reason the seventh was named on 2026-11-06 -- a `const
  // url =` line outside `src/api` cannot join this sweep unnamed, whatever it holds; (2) it joins NO other count, because
  // it imports no `axios` and no `../api/client`, and the axios gate and the client gate above both still answer what
  // they answered. The literal invisible to this sweep is named too, so the list is not mistaken for the whole story:
  // `src/features/assistant/components/AboutDialog.vue` :71 and :74 spell `https://github.com/boucaron/ScopedChat2` in
  // MARKUP, in an `href` and its link text -- `urlLiterals()` reads `const url =` lines and cannot see it, the same way it
  // never saw the attachments' Markdown links.
  '../features/assistant/llm.ts',
  '../features/browse/useBrowseTreeWiring.ts',
  // RE-POINTED 2026-12-21 (the editor split): the editor's `const url = '/api/notes/' + noteId;` is DIALOG TEXT and it
  // travelled with the save body into `noteSave.ts`. The ENTRY changed, the literal did not multiply: this list still
  // holds 8 files and the sweep below still counts 10 occurrences, and `useMarkdownEditor.ts` answers 0 for the pattern
  // because the address left it -- which is exactly what the sweep is for.
  '../features/editor/noteSave.ts',
  '../features/export/treeZipExport.ts',
  '../features/history/useFolderHistoryPanel.ts',
  '../features/history/useHistoryPanel.ts',
  '../features/note/useNoteConfirmHandlers.ts',
  '../features/note/useNoteRenameAndMoveDialogs.ts',
];

/* RE-POINTED 2026-11-06 (P8 row `R8.2`, the FRONTEND half of the folder export): SIX files became SEVEN and seven
   occurrences became eight, and the eighth is the first entry of this list that is NOT the text of a network-error copy.
   It is `src/features/export/treeZipExport.ts`'s `const url = `/api/notenodes/${nodeKey}/export`;`, which is the address a
   BROWSER IS ASKED TO FETCH - the download link that reaches `GET /notenodes/{id}/export` (half 2, commit `5072c00`).
   Three things are stated rather than glossed:
   1. it is NAMED here rather than slipped past this file's own `urlLiterals()` sweep by renaming the line (`const
      exportUrl = ...` would answer this guard 0 and say nothing true). The guard's whole point is that an `/api` literal
      outside `src/api` cannot join unnamed, and an address this application sends a user's browser to is the most
      important kind of literal to name.
   2. it is STILL not a request. The file issues none: it imports no `axios` and no `../api/client`, composes nothing and
      holds no response - it sets an anchor's `href` and asks for a download, the shape
      `../features/attachments/useAttachments.ts` :246 and :250 have used since 2026-10-28 for `/api/attachments/download/`
      links (whose prefix lives inside a Markdown string, so `urlLiterals()` cannot see those at all - which is why they
      stayed out of this list and this one is in it).
   3. the list's NAME says `dialogTextLiteralFiles` and the seventh entry does not fit that name. It stays in the list
      because the list is this sweep's exception list - the thing it means is "the files outside `src/api` that spell the
      proxy prefix, every one of them named" - and renaming a list this file's own comment carries since P4.glob is a
      rewrite of an older record, not a correction of this stop. The name above stands as what it was written for; this
      paragraph is what it means today. */

/* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19, P6 row 5, ASK 24 ruled "(b)", the SECOND of the two tall frontend
   files this row named): ONE ENTRY of this list changed and nothing else in it did. The `'/api/notes'` dialog-text
   literal left `src/features/note/useNoteNewAndDeleteDialogs.ts` (412 lines, now 250) because it sits in the catch of
   `confirmNewNote`, and that handler moved VERBATIM - with the whole 124-line New note confirm and the 50-line Delete
   note confirm - into `src/features/note/useNoteConfirmHandlers.ts`. The list is still SIX files and still SEVEN
   occurrences: one file left it, one joined, and the literal count is untouched, because a sentence travels with the
   handler that shows it instead of being copied. The paragraph above this list, which names six files and seven
   occurrences, stands exactly as written; this paragraph is the re-point. */

interface RecordedRequest {
  method: string | undefined;
  uri: string;
  withCredentials: boolean | undefined;
  /** P5.7 (2026-10-29/30): what the request CARRIES, recorded alongside which URI it went to. The URI inventory below is
   *  this file's old claim and it is unchanged by this piece - five addresses gained a BODY and none gained a path. */
  data: unknown;
  /** Added 24 Nov 2026 beside the `Accept: application/json` ruling: the header the request actually carries, read
   *  off the same config the adapter sees. 0 test in this file asserted a header before it. */
  accept: unknown;
}

let recorded: RecordedRequest[] = [];
// `!` at the CAPTURE, not at the restore: axios builds every instance with an adapter (the default chain), so what
// this saves is a real adapter. Under exactOptionalPropertyTypes the optional member `adapter?: AxiosAdapterConfig |
// AxiosAdapterConfig[]` cannot be re-assigned an explicit `undefined`, and it is not being reassigned one here.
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
    // P4.0e pinned this as "has NO interceptors - a 401 handler is P6/P7.6, not P4". That pin was re-pointed on
    // 2026-10-25, in the commit that added the permission gate's frontend half, because the behaviour it pinned is the
    // behaviour that ruling changed. It is re-pointed, not dropped: the request half is still empty, and the response
    // half is now counted exactly - one handler, no more. The 401 half is still unowned, and the two tests below this
    // describe block are what prove the new handler touches nothing but the refusal it was ruled to recognise.
    expect(apiClient.interceptors.request.handlers?.length ?? 0).toBe(0);
    expect(apiClient.interceptors.response.handlers?.length ?? 0).toBe(1);
  });

  it('asks for JSON on every request, so an anonymous answer is a 401 and not a relative 302 hop', async () => {
    // The 24 Nov 2026 ruling (the owner's word "C"). Measured on this stack: the same anonymous read answered 401 to
    // `Accept: application/json` and 302 with a RELATIVE `Location: /oauth2/authorization/keycloak` to axios' own
    // default `application/json, text/plain, */*`. A relative hop resolves against the caller's origin, and on the dev
    // server that origin is 5173, which answers `/oauth2/...` with vite's own index page - a 200. The pin below is
    // the header; the proof of what the header buys is `e2e/noLogin.spec.ts` and `e2e/noExternalHost.spec.ts`.
    await apiClient.get('/check-auth');

    expect(recorded[0]!.accept).toBe('application/json');
  });

  it('documents the trap the relative base creates: keeping the prefix doubles it', async () => {
    await apiClient.get('/api/notes/parent/parent-1');

    expect(recorded[0]!.uri).toBe('/api/api/notes/parent/parent-1');
  });
});

/*
 * 2026-10-25 - the response interceptor, driven.
 *
 * These two tests exist because the ruling this commit carries is a behaviour claim: a refused caller is shown the
 * refusal dialog, and every other failed answer is shown what its own call site has always shown it. A count of
 * handlers proves a handler exists; it does not prove what it does. So the handler is run here, through the same
 * recording-adapter seam the rest of this file uses, on both sides of the line.
 *
 * WHY THE REJECTED VALUE IS AN OBJECT LITERAL AND NOT THE LIBRARY'S OWN ERROR CLASS. `axios.isAxiosError` (the check
 * `src/api/client.ts` uses) reads the `isAxiosError` marker off the value, and this file deliberately does not import
 * anything from the request library: the phase's axios gate counts which files in `src` reach axios (gotcha G36 /
 * G54), and a test file adding a sixth import is exactly how that gate was broken once already. The literal below
 * carries the marker and the answer the interceptor reads - nothing else.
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
 * 2026-10-31 - the same interceptor, the second thing it now does (item 26, your word "Allowed to do variant B").
 *
 * The rejection half already read one answer well enough to open one dialog. What it now also does is RECORD which kind
 * of failure this was, so `src/components/NetworkErrorDialog.vue` can stop asserting `Network Error` for answers that
 * arrived. The reason it is asked here and not in a feature file is this file's own subject: `apiClient` is the one
 * axios instance the SPA has, so every failure every composable catches has already passed through these four lines -
 * which is why nine `showNetworkErrorDialog` hand-offs and the five test files that pin their shape did not move.
 *
 * Driven the same way as the 2026-10-25 half above: an object literal carrying the `isAxiosError` marker (this file
 * imports nothing from the request library beyond the types it already imports, G36 / G54), through the adapter seam,
 * and the claim measured is what the dialog reads afterwards plus what the call site still catches.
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
 * 2026-10-25 - the identity read the router guard makes (docs/P5-PLAN.md section 0: the About dialog's user line).
 *
 * The same adapter seam the rest of this file uses: the request is composed by axios on the shared client, so what is
 * measured below is the URI the browser would be handed. `src/api/endpoints/userIdentityService.ts` is the fourth
 * module under `src/api/endpoints/` and the only request the guard reaches; the guard itself spells no address
 * (`src/router/index.test.ts` pins that, 2026-10-25), which is exactly why the URI proof lives here.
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
    // P4.4 moved this request from `nodeTreeService.fetchNodeTrees()` (deleted) to `NodeService` — the
    // module that owns every other node request. What it used to do on the side (build TWO trees out of the
    // answer) is `src/features/tree/treeOps.ts`'s `buildTree` now, and a pure function needs no adapter.
    await NodeService.listActiveNodes();
    await NoteService.getNotesByParent('parent-1');
    await NoteService.deleteNote('note-1', 0);
    // P4.5 moved these three out of Browse.vue's raw axios calls (the New / Rename / Move note dialogs).
    // They are the same three requests, prefix dropped because the client supplies it (D16/G44).
    await NoteService.createNote(testNote);
    // P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "b"): the editor's save, on its own address now. Until this
    // line existed the save was the POST above - one address, creating or overwriting - and it is PATCH to the note the
    // path names.
    await NoteService.updateNote('note-1', testNote);
    await NoteService.renameNote('note-1', 'P45 renamed', 3);
    await NoteService.moveNote('note-1', 'parent-1', 3);
    // moved here by P4.3 from Browse.vue's raw axios call, which spelled the prefix out in full
    await NoteService.searchNotes('documentation');
    // P4.7 moved this one out of `HistoryDialog.vue`'s raw `axios.get('/api/notesHistory/' + …)` - the app's
    // LAST request outside `src/api/**`. The path is prefix-free in the service (D16/G44) and the envelope is
    // unwrapped there, so the URI the browser is handed is the one `HistoryDialog` used to write out in full.
    await NoteService.notesHistory('note-1');
    // 2026-10-25, Piece B (the folder-history read side): the FOLDER twin of that address, added to the inventory in
    // the same shape - prefix-free in `NodeService.listNodeHistory`, unwrapped there, composed on this same client.
    // It is the 14th entry; nothing was removed to make room for it, and the 13 measured before it are unchanged.
    // P5.6 (2026-10-29) put a 15th in front of it: `PATCH /notes/{noteId}`, the editor's save split off the create.
    await NodeService.listNodeHistory('n1');
    // src/router/index.ts guard - moved onto the client by P4.0e, `/check-auth` with no prefix
    await apiClient.get('/check-auth');
    // P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the SAME address, asked for ONE note. It is
    // appended last - not put beside the unfiltered call above it - so the fifteen URIs measured before this piece keep
    // the positions every pin in this file reads them by, and only a sixteenth entry is added. Entry 1 above stays
    // `/api/attachments/list?page=0&size=50`, character for character: no key, no note, the whole list.
    await AttachmentService.listAttachments(0, 50, 'note-1');

    expect(recorded.map((entry) => entry.uri)).toEqual([
      // P5.10 (2026-10-29): six of these fifteen addresses are paged now, and a page request says which page and how
      // big it is. The paths themselves are unchanged - what moved is the query the client composes for them - so this
      // inventory still answers the question it was written for (which URI does axios build out of `baseURL` + the
      // module's prefix-free path) with the paging numbers read off each service's own defaults.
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
    // withCredentials must be ON because the client says so - the router guard used to pass it per call
    // and no longer does. (For a same-origin request it is a no-op either way; that is why P4 can make
    // it a default without changing behaviour.)
    expect(recorded.map((entry) => entry.withCredentials)).toHaveLength(16);
    expect(recorded.every((entry) => entry.withCredentials === true)).toBe(true);

    /* P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5, your word "json"): the counter travels in a BODY, not in an
       `ETag` / `If-Match` pair - no such header exists anywhere in this application, and this file is the one place that
       reads what axios was actually handed. The URIs above are UNCHANGED, character for character, by this piece: five
       addresses gained a body and none gained a path. Read in the order of the inventory above, entries 4, 7, 10 and 11
       are the folder delete, the note delete, the note rename and the note move; the rename bodies carry their title
       alongside the claim, because the claim rode in a body that already existed.

       MEASURED 2026-10-29/30 off the vitest diff, and the reason three of these entries are wrapped: axios TRANSFORMS
       a request body before the adapter sees it, so what this recorder holds is a STRING, never the object the service
       was handed. The two bodies this piece added no claim to (the folder create, the note create and the note save)
       are read the same way as the eleven that were already strings - `JSON.stringify(fixture)` is what axios built out
       of the fixture, key for key in the order the fixture spells it. */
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
  /* Re-pointed by P4.6 (not softened): the pin used to read "Browse.vue keeps ONE raw-axios call site (the
     editor save, P4.6s)". P4.6 is that PR, so the same pin now asserts the OPPOSITE side of the same fact -
     the site is gone, and the only `/api` string left in the view is dialog text. */
  it('the view keeps NO raw-axios call site and NO url literal: P4.collapse-2a moved its last one', () => {
    const source = browseSource;
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(source).not.toContain(axiosFrom);
    expect(source).not.toContain('../api/client');
    // `P4.collapse-2h`: the same two pins on the file the view's script moved into, and on the dialog half - the
    // view's script being empty is only a fact if the file it moved into is empty of the same thing.
    expect(compositionSource).not.toContain(axiosFrom);
    expect(compositionSource).not.toContain('../api/client');
    expect(dialogViewsSource).not.toContain(axiosFrom);
    expect(dialogViewsSource).not.toContain('../api/client');
    // The literal used to be the view's (the "tree could not load" copy inside `loadNodeNodes`). It is gone from
    // the view because the handler that writes that copy is gone from the view.
    expect(urlLiterals(source)).toEqual([]);
    expect(urlLiterals(browseWiringSource)).toEqual([
      // not a request: this one is the text of the "tree could not load" dialog
      "'/api/notenodes/active'",
    ]);
    /* ...and the file that reaches those requests RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the tree wiring no
       longer imports either endpoint module, because the two feeds it uses are `../trash/useTrashPanel.ts`'s (both
       walks of the tree, both lists of notes) and the panel is the file that holds the two imports. The claim this pin
       carries is unchanged - no feature file calls the shared client or axios directly, every request goes through the
       two endpoint modules - and it now lands on the file that really holds them. `src/api/client.test.ts` reads that
       file through the same sweep it uses for everything else below. */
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

    // The URIs that still appear literally in the note feature are the text of the network-error dialog, not
    // requests - the same distinction P4.4 recorded for the one that stayed in Browse.vue. The requests those
    // handlers make are composed above, through NoteService. P4.5b moved the three dialog-text literals with
    // the handlers that show them: two into the Rename / Move half, one into the New / Delete half, and none
    // into the composer, which makes no request at all.
    expect(urlLiterals(noteEditHalfSource)).toEqual([
      "'/api/notes/' + note.id + '/rename'",
      "'/api/notes/' + currentNote.id + '/move/' + newParentId",
    ]);
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the ONE literal of the New / Delete half now lives in the file its
       two confirms moved into - same claim, same sentence, new owner; and the dialog half answers 0 for a literal now,
       because the copy that reads it travelled with the handler. Re-taken on this tree, not inherited. */
    expect(urlLiterals(noteRowSetHalfSource)).toEqual([]);
    expect(urlLiterals(noteConfirmHandlersSource)).toEqual(["'/api/notes'"]);

    for (const source of [noteDialogsSource, ...nodeSources]) {
      expect(urlLiterals(source)).toEqual([]);
    }
  });

  /* RE-POINTED 2026-10-26 by the chrome seam on top of `2h`'s re-point, not softened: the search call left the
     composition for `./useBrowseChromeWiring.ts`, so the positive import count moves with it and the composition now
     keeps one more 0. The claim is the one P4.3 made and `2h` carried: the request itself lives in
     `NoteService.searchNotes()` behind the shared client, and exactly one file imports the search composable. */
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

    // RE-POINTED 2026-12-21 (the editor split): the two files that split wrote are read the same way the three older
    // editor files are -- 0 axios, 0 `../api/client`. `editorTransfer.ts` issues 0 request of any kind.
    for (const source of [
      markdownEditorSource,
      noteSaveSource,
      editorTransferSource,
      vditorConfigSource,
      editorStoreSource,
    ]) {
      expect(source).not.toContain(axiosFrom);
      expect(source).not.toContain('../api/client');
    }

    // The request itself is composed above (`POST /notes` on the shared client, D16/G44). What stays here is the
    // network-error dialog TEXT, which keeps the proxy prefix because the browser never sends it (G27/G44).
    // P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "b"): the editor's save is `PATCH /notes/{id}` now, so the
    // dialog text names the note it tried to save - the same spelling the Rename and Move dialogs already used. The id
    // in that text is the local `noteId`, the one ruling (b) of the same day refuses on when it is `null`.
    // RE-POINTED 2026-12-21 (the editor split): both lines stand in `noteSave.ts`, the file the save body moved into
    // whole -- the composable now answers 0 for both, which is the split pinned rather than the claim softened.
    expect(noteSaveSource).toContain("const url = '/api/notes/' + noteId;");
    expect(noteSaveSource).toContain('NoteService.updateNote(noteId, payload)');
    expect(urlLiterals(markdownEditorSource)).toEqual([]);
    expect(urlLiterals(noteSaveSource)).toEqual(["'/api/notes/' + noteId"]);
    expect(urlLiterals(editorTransferSource)).toEqual([]);
    expect(urlLiterals(vditorConfigSource)).toEqual([]);
    expect(urlLiterals(editorStoreSource)).toEqual([]);
  });

  /* Flipped by P4.7 (not softened): this pin used to read "HistoryDialog.vue still HAS its 1 raw-axios call
     site, prefix included". P4.7 is the PR that owns that dialog, so the same pin now asserts the opposite side
     of the same fact - the call is gone, the prefix survives only as dialog text, and the request itself is
     composed above through `NoteService.notesHistory`. */
  it("P4.7 took HistoryDialog's history request out of the dialog: no axios import, no client import, no URI left in it", () => {
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(historyDialogSource).not.toContain(axiosFrom);
    expect(historyDialogSource).not.toContain('../api/client');
    expect(historyDialogSource).not.toContain(['axios', '.get('].join(''));
    expect(urlLiterals(historyDialogSource)).toEqual([]);

    // The request travelled to the service that already owns every other note request. RE-POINTED at P4.9 Stage 8
    // (cluster 6): the panel reads the selection into `const row` first, so the argument is `row.id` - the claim
    // (the call is `NoteService.notesHistory(...)`, no axios, no client import) is the same one this made before.
    // RE-POINTED AGAIN at P5.10 (2026-10-29): the call grew its page and size, which is what a paged answer costs a
    // call site; the claim (one call, on the service, no axios, no client import) is unchanged.
    expect(historyPanelSource).toContain('NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)');
    expect(historyPanelSource).not.toContain(axiosFrom);
    expect(historyPanelSource).not.toContain('../api/client');
    // `src/api/endpoints/noteService.ts` is where the path now lives - prefix-free, because the client joins
    // `baseURL: '/api'` (the composed URI is in the test above). G36: the path is read out of the service's own
    // template literal rather than spelled out here, and every literal in that file is checked for the prefix.
    const serviceLiterals = urlLiterals(noteServiceSource);

    expect(serviceLiterals).toContain(['`', '/notesHistory/${noteId}', '`'].join(''));
    expect(serviceLiterals.filter((literal) => literal.includes('/' + 'api'))).toEqual([]);
    // RE-POINTED 2026-10-25 as a SECOND claim on the sibling module (Piece B): the folder-history path lives in
    // `src/api/endpoints/nodeService.ts`, spelled the same way - a prefix-free template literal, no proxy prefix
    // anywhere in that file - because the client joins `baseURL: '/api'` (D16 / G44).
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

    // `useHistoryPanel.ts`'s single `const url = …` is NOT a request: it is the argument of the shipped network
    // error copy `'URL was = ' + url + ' error = '`, the same distinction P4.4 / P4.5 / P4.6 recorded for every
    // other literal that kept the proxy prefix (G27/G44).
    expect(urlLiterals(historyPanelSource)).toEqual(["'/api/notesHistory/' + row.id"]);
  });

  it('src/api/** is the ONLY place that imports axios - swept over EVERY non-test file under src, not a hand list', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');
    const paths = Object.keys(nonApiSources).sort();

    // What the two negatives actually exclude, stated so a reader can CHECK it instead of trusting it: a sweep that
    // silently lost a whole folder would answer 0 just as prettily as this one, so the exclusions are pinned too.
    expect(paths.filter((p) => p.startsWith('../api/'))).toEqual([]);
    expect(paths.filter((p) => p.includes('.test.'))).toEqual([]);

    // The size of the sweep is the measurement, not a remembered number: 83 files on THIS tree (it read 69 through
    // P4 and P5 until src/features/tree/rootRules.ts arrived at P5.14 commit 5, 70 until
    // src/components/NotAuthorizedDialog.vue arrived on 2026-10-25 with the permission gate's frontend half, 76 after
    // the folder-history read side's browser half was written the same day - five files joined:
    // src/features/history/FolderHistoryPane.vue, useFolderHistoryPanel.ts and formatHistoryDate.ts,
    // src/features/browse/useBrowseRowWiring.ts and src/features/ui/menuGroups.ts - 78 after the chrome seam and the
    // tree panel (src/features/browse/useBrowseChromeWiring.ts and src/components/TreePanel.vue), and 83 here, five
    // more, all of them the recycle bin's browser half of 2026-10-26 (docs/P5-PLAN.md item 21): the four files of
    // src/features/trash/ - useTrash.ts, useTrashPanel.ts, trashColumns.ts and TrashDialog.vue - and
    // src/features/ui/menuGroupsScreenAndSession.ts, which is not new code at all but the four menu groups
    // menuGroups.ts could no longer hold inside its 250 lines (D20: the answer to a full file is a smaller file, and
    // a MOVE lands in this count exactly as a new feature does). Read out-of-band with
    // `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions), re-taken
    // out-of-band against the same file set (`logs/g2h_i_globset.txt`, `logs/p5_f188_c5_globset_recount.txt`, and
    // `find src -name '*.ts' -o -name '*.vue'` piped through the same two exclusions on 2026-10-25, and python
    // `os.walk` with the same two exclusions before that). The hand list it replaces named 24 files, grown
    // 16 -> 17 -> 18 -> 19 -> 22 -> 24 through the collapse, each entry added by a human remembering to add it.
    // A new file under src now moves this ONE number; it cannot be left out of a list, which was the old failure mode.
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the number holds at 83 while the set behind it moved by six
       files. `src/features/trash/useTrash.ts`, `src/features/trash/trashColumns.ts` and
       `src/features/trash/TrashDialog.vue` are deleted and `src/features/trash/useTrashPanel.ts` stayed; three joined
       in their place - `src/stores/trashStore.ts` (the two ticks and the two sentences a refused restore answers),
       `src/features/trash/trashLabels.ts` (the words that replaced the two column arrays) and
       `src/components/NotesPanel.vue` (the notes table that left both layouts). Re-taken out-of-band the same way,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-10-27: 83. */
    /* RE-POINTED 2026-10-27 again, ask 6 answer (b) of docs/P5-PLAN.md item 22's ask list: 83 -> 84, one file, and it
       is a MOVE as much as a new feature - `src/features/editor/noteReadOnly.ts` holds the read-only switch that
       `useMarkdownEditor.ts` could not hold inside its own budget (D20 again, and the same file's `249 -> 266` is
       measured in `useMarkdownEditor.test.ts`). It issues no request, imports neither `axios` nor `vditor`, and
       carries no `/api` literal, so neither negative below moved. Re-taken out-of-band the same way as the paragraph
       above does it, `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions: 84. */
    /* RE-POINTED 2026-10-27 a THIRD time, ask 27: 84 -> 85, one file, and it is the refusal dialog -
       `src/components/RestoreRefusalDialog.vue`, which asks 27 wrote to answer "I want a dialog with the message, I
       don't want that under the history". Nothing left the set in this ask; the two caption lines that went were markup
       inside two files that stay counted. Re-taken out-of-band the same way as every re-point above did it:
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions. */
    /* RE-POINTED 2026-10-28, ask 29: 85 -> 86, one file, and it is the one account of a deleted row -
       `src/features/trash/deletedSelection.ts`, written so the two `Delete` menu entries, the other note and node
       entries ask 29d darkened, the two `Restore` mirrors and the `Alt+D` / `Alt+R` / `F2` refusal all answer the SAME
       question rather than each spelling the flag again (D26 rule 2). It imports two model TYPES and nothing else: no
       `axios`, no client, no request, no `/api` literal, no store - so neither negative pattern below moved and the six
       `dialogTextLiteralFiles` below are unchanged. Re-taken out-of-band the same way every re-point above did it:
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions. */
    /* RE-POINTED 2026-10-29, P5.5 (docs/P5-PLAN.md section 6 row 2, the search piece): 86 -> 88, two files, and
       neither one issues a request. `src/features/search/snippet.ts` cuts the search window the backend now answers
       into the plain parts `SearchBar.vue` prints, and `src/models/NoteSearchResult.ts` is the model of one such row
       (a note plus the window). No `axios`, no client import, no request, no `/api` literal, no store in either - so
       neither negative pattern below moved and the `dialogTextLiteralFiles` below are unchanged. Re-taken out-of-band
       the same way every re-point above did it, `find src -name '*.ts' -o -name '*.vue'` through the same two
       exclusions, on 2026-10-29: 88. */
    /* RE-POINTED 2026-10-29, P5.10 (docs/P5-PLAN.md section 6 row 3, the paging piece): 88 -> 91, three files, and
       none of them issues a request. `src/models/Page.ts` is the shape every paged list answer carries (the eleven
       keys, read off the running backend the same day), `src/features/table/useServerPage.ts` is the page state the
       three server-driven tables share, and `src/features/trash/notesWindow.ts` is the arithmetic that cuts one page
       out of the notes table's two answers. A fourth file of this piece - `src/api/paging.ts`, the three sizes and the
       page loop - is NOT counted here at all: this sweep excludes `src/api/**` by design, which is the first
       exclusion two lines above pins. No `axios`, no client import, no request, no `/api` literal, no store in any of
       the three - so neither negative pattern below moved and the `dialogTextLiteralFiles` below are unchanged.
       Re-taken out-of-band the same way every re-point above did it, `find src -name '*.ts' -o -name '*.vue'` through
       the same two exclusions, on 2026-10-29: 91. */
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 27, your word "b is the maintanable way to do it"): 91 -> 92,
       one file, `src/features/trash/useReReadAfterMarking.ts`, the re-read a marking delete owes so that the row kept on
       the screen carries the counter the database wrote instead of the one its own delete made old. IT ISSUES NO REQUEST
       OF ITS OWN - it asks the two reads `src/features/trash/useTrashPanel.ts` already owns - so it imports no `axios`,
       no client, no endpoint module and no `/api` literal: neither negative pattern below moved, and
       `dialogTextLiteralFiles` is unchanged. Re-taken out-of-band the same way every re-point above did it,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-10-30: 92. */
    /* RE-POINTED 2026-10-30 again (docs/P5-PLAN.md section 6 row 8, `P5.4` - restore an old version of a note): 92 -> 93,
       one file, `src/features/history/useVersionRestore.ts`, the browser half of that write - the button's three dark
       rules, the one request it makes, and what the answer is adopted into. It issues its request through
       `src/api/endpoints/noteService.ts` like every other write of this app, so it imports no `axios`, no client and no
       `/api` literal; its import specifiers are not `const url = …` lines either, so the 7-occurrence sweep below and
       `dialogTextLiteralFiles` are both UNCHANGED by it. Re-taken out-of-band the same way every re-point above did it,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-10-30: 93. */
    /* RE-POINTED 2026-10-30 a THIRD time (docs/P5-PLAN.md section 2 item 28, "EVERY WRITE NAMES ITS CALLER"): 93 -> 97,
       FOUR files, and they are the four this piece wrote outside `src/api`:
       `src/features/changeAttribution/changeLabels.ts` (the one spelling of `nobody` / `never` the four surfaces share),
       `src/stores/propertiesStore.ts` (the one subject the `Properties` dialog shows),
       `src/components/PropertiesDialog.vue` (the dialog, mounted once by `src/components/BrowseOtherDialogs.vue`) and
       `src/features/history/useRestoreRecord.ts` (the History window's second read, `GET /notesVersionRestores/{noteId}`).
       THREE of the four issue no request at all. The fourth issues ONE, and it issues it through
       `src/api/endpoints/noteRestoreHistoryService.ts` like every other request of this app, so it imports no `axios`,
       no client and no `/api` literal - which is why neither negative pattern below moved, why the six
       `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and why the axios gate itself still answers 0 for
       every file outside `src/api`. Its test sibling (`changeLabels.test.ts`) is excluded by the second negative, the
       same one that excludes every other `*.test.ts`. Re-taken out-of-band the same way every re-point above did it,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-10-30: 97. */
    /* RE-POINTED 2026-10-30 a FOURTH time (docs/P5-PLAN.md section 2 item 26, the folder move, opened on your word
       "Start the folder move"; your answer 4 chose exactly this shape): 97 -> 99, TWO files, and they are the browser
       half of that move - `src/features/move/useMoveFolderDialog.ts` (the owner: the opener, the dialog's own target
       pick, the one guarded write and the tree re-read it awaits) and `src/features/move/MoveFolderDialog.vue` (the
       renderer, the folder twin of `MoveNoteDialog.vue`, which owns no state at all). ONE of the two issues a request,
       and it issues it through `src/api/endpoints/nodeService.ts` like every other write of this app: neither file
       imports `axios`, neither imports the shared client, and neither carries a `/api` literal or any other URL string,
       so neither negative pattern below moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED,
       and the axios gate itself still answers 0 for every file outside `src/api`. `src/features/move/` is a NEW folder
       of this phase, so it joins the folder-presence list below rather than being left for the glob to find by luck.
       Re-taken out-of-band the same way every re-point above did it,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-10-30: 99. */
    /* RE-POINTED 2026-10-31 (docs/P5-PLAN.md section 5 - `useMenu.test.ts` at 757 lines, your word "Split it"): 99 ->
       100, ONE file, and it is a MOVE rather than a feature. `src/features/ui/menuTestFixtures.ts` holds the harness the
       three halves of that one file shared: the pinned entry list, the single reader that calls `useMenu()` the way
       `src/features/browse/useBrowseComposition.ts` calls it, the window stub the `Session` entry needs, the seeded
       stores the grey-out census reads, and the nine greyed names it counts. It issues no request, imports neither
       `axios` nor the shared client, and carries no `/api` literal or any other URL string, so neither negative
       pattern below moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the axios gate
       itself still answers 0 for every file outside `src/api`. It is deliberately NOT a `X.test.ts` file - vitest
       collects only those, and a harness shared by three suites cannot live inside one of them - which is precisely why
       it lands in this count: the same rule `menuGroupsScreenAndSession.ts` was written under on 2026-10-26, a MOVE
       lands here exactly as a new feature does. Re-taken out-of-band the same way every re-point above did it,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-10-31: 100. */
    /* RE-POINTED 2026-11-02 (docs/P5.1-PLAN.md section 29's queue, ASK D2, your word "Yes it makes sense"): 100 -> 101,
       ONE file, `src/features/tree/newRowRules.ts` — the one account of what a NEW row needs from the folder the tree
       has picked, asked by the two `New` grey-outs in `src/features/ui/useMenu.ts` and by the two openers in
       `src/features/note/useNoteNewAndDeleteDialogs.ts` and `src/features/node/useNewNodeDialog.ts`. It issues NO
       request, imports neither `axios` nor the shared client, carries no `/api` literal and no URL string, and its only
       import of another feature is `../trash/deletedSelection.ts`'s existing one account of a marked folder — so neither
       negative pattern below moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the axios
       gate itself still answers 0 for every file outside `src/api`. Its test sibling (`newRowRules.test.ts`) is excluded
       by the second negative, and `../features/tree/` was already in the folder-presence list below. Re-taken out-of-band
       the same way every re-point above did it, `find src -name '*.ts' -o -name '*.vue'` through the same two
       exclusions, on 2026-11-02: 101. */
    /* RE-POINTED 2026-11-02 (docs/P5.2-PLAN.md section 11, P5.2 row 1 pin 1 commit 1, ASK 1 ruled then ASK 2 ruled
       (a)): 101 -> 102, ONE file, `src/features/history/historyActiveWords.ts`, and it is a MOVE and not a feature -
       the two word-functions the folder half owned inside `useFolderHistoryPanel.ts` (305 lines) moved out so the note
       half does not have to write its own copy into `useHistoryPanel.ts` (333) or its dialog (315), three files that
       already stand over the 250-line aim. It issues NO request, imports neither `axios` nor the shared client, carries
       no `/api` literal and no URL string, and reads no store - it reads a boolean and answers text - so neither
       negative pattern below moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the
       axios gate itself still answers 0 for every file outside `src/api`. Its coverage is `useHistory.test.ts`, which
       reads the moved file as text and adds it to the two loops it already runs over this feature's files. Re-taken
       out-of-band the same way every re-point above did it, `find src -name '*.ts' -o -name '*.vue'` through the same
       two exclusions, on 2026-11-02: 102. */
    /* RE-POINTED 2026-11-02 (docs/P5.2-PLAN.md section 10 item 2, P5.2 row 1 pin 2, ASK 1's ruling closed the same day):
       102 -> 103, ONE file, `src/features/trash/clearedSelection.ts`, the one account of "may this table's selection
       outlive the row it picked, and what does the panel say when it cannot" - the two questions the two row writes of
       `src/stores/notesStore.ts` ask it, and the one wording `src/components/NotesPanel.vue` prints. It issues NO
       request, imports neither `axios` nor the shared client, carries no `/api` literal and no URL string and reads no
       store; its only import of another feature is `../trash/deletedSelection.ts`'s existing one account of a marked
       row, the same import `../tree/newRowRules.ts` was named for on the block above - so neither negative pattern
       below moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the axios gate itself
       still answers 0 for every file outside `src/api`. Its test sibling (`clearedSelection.test.ts`) is excluded by the
       second negative, and `../features/trash/` was already in the folder-presence list below. Re-taken out-of-band the
       same way every re-point above did it, `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions,
       on 2026-11-02: 103. */
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 ruled "(b)" - the tallest two frontend files get a row of their own, and
       `src/features/history/useHistoryPanel.ts` at 370 lines was the first one cut): 103 -> 105, TWO files, both inside the
       folder the sweep already walks - `src/features/history/historyPanelColumns.ts` (the note history table's three
       columns, moved VERBATIM out of that panel) and `src/features/history/useHistoryTableRoutes.ts` (its row-click,
       checkbox-selection and pagination routes, moved VERBATIM too). Neither issues a request, neither imports `axios` nor
       the shared client, neither carries an `/api` literal or a URL string, and neither reads a store - the first imports
       a Quasar column type and a model type, the second imports four types (`vue`, the two history models' types and the
       pagination payload type) and takes its state as deps handed in by the panel. So neither negative pattern below
       moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the axios gate itself still
       answers 0 for every file outside `src/api`. Re-taken out-of-band the same way every re-point above did it,
       `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-11-03: 105. */
    /* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19, P6 row 5, ASK 24 "(b)", the SECOND tall file this row named):
       105 -> 106, ONE file, `src/features/note/useNoteConfirmHandlers.ts` - the two CONFIRM handlers of
       `src/features/note/useNoteNewAndDeleteDialogs.ts` (412 lines, now 250) moved out of it VERBATIM, 174 lines sliced
       by line range and checked byte for byte against `git show HEAD`. It is a MOVE and not a feature. What it takes on
       is the two note writes this half makes, which makes it the file of this half that imports
       `../../api/endpoints/noteService`, and it carries the one `/api/notes` dialog-text literal - which is why the
       `dialogTextLiteralFiles` list above changed ENTRY while its six files and seven occurrences did NOT move. Neither
       negative pattern below moved: the new file imports no `axios` and no `../api/client` (the only file outside
       `src/api` reaching the shared client is still `../router/index.ts`), and the axios gate itself still answers 0 for
       every file outside `src/api`. Re-taken out-of-band the same way every re-point above did it, on 2026-11-03: 106. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1, docs/P8-PLAN.md sections 2, 10 and 11, the owner's ruling choosing the
       hand-rolled differ and the ADJACENT pair): 106 -> 109, THREE files, all three inside `src/features/history/`, the
       folder this sweep already walks - `historyDiff.ts` (the line diff itself), `useHistoryDiff.ts` (which pair is being
       diffed, and the one line naming the change) and `HistoryDiffPane.vue` (the pane the dialog mounts beside its
       preview). All three are NEW work, not moves. None of them issues a request: the first is pure functions over two
       strings, the second imports `vue`, the `NoteHistory` type and the file above it, the third imports `vue`, the
       feature's existing date formatter, the marker function and two types - so none imports `axios`, none imports the
       shared client, none carries an `/api` literal or any other URL string, and none reads a store. Neither negative
       pattern below moved, the six `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the axios gate
       itself still answers 0 for every file outside `src/api`. Their three test siblings (`historyDiff.test.ts`,
       `useHistoryDiff.test.ts`, and the pins added to `useHistory.test.ts` and this file's own list) are excluded by the
       second negative. Re-taken out-of-band the same way every re-point above did it, `find src -name '*.ts' -o -name
       '*.vue'` through the same two exclusions, on 2026-11-06: 109. */
    /* RE-POINTED A THIRD TIME the same day (P8, `ASK 112` ruled "(A)" - the feature-flag mechanism `docs/P8-PLAN.md`
       section 7 requires): 109 -> 110, ONE file, `src/flags.ts`, at the `src` ROOT rather than in a feature folder.
       It is the flag reader `ASK 112` chose: it imports NOTHING, issues no request, carries no `axios`, no
       `../api/client`, no `/api` literal and no URL string of any kind - it reads `import.meta.env` and nothing
       else, which is the whole point of the file. Its test sibling `src/flags.test.ts` is excluded by the second
       negative below, exactly as every other test file is. The two negative patterns below are UNCHANGED, the six
       `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED, and the axios gate still answers 0 for every
       file outside `src/api`. Re-taken out-of-band the same way every re-point above did it, on 2026-11-06: 110. */
    /* RE-POINTED 2026-11-06 a FOURTH TIME the same day (P8 row `R8.2` HALF 1, the single-note Markdown export): 110 ->
       111, ONE file and a NEW FOLDER - `src/features/export/markdownExport.ts`, the export itself (the note's stored text,
       a file name built from its title, and the Blob / object URL / anchor half that `src` had never held: 0 `new Blob`,
       0 `createObjectURL`, 0 download helper before it). It issues NO request and imports neither `axios` nor
       `../api/client` nor `../../api/client` - the one file outside `src/api` reaching the shared client is still
       `../router/index.ts`, pinned below - and it carries no `/api` literal or URL string of any kind, so the six
       `dialogTextLiteralFiles` and their 7 occurrences are UNCHANGED and neither negative pattern moved. It reads no
       feature flag either: the switch is held by `../features/ui/menuGroupsScreenAndSession.ts`, the file that owns the
       entry it is reached from (`src/flags.test.ts` pins that count). Its test sibling
       `src/features/export/markdownExport.test.ts` is excluded by the second negative like every other test file, and
       `'../features/export/'` joined the folder-presence list below so a folder cannot hide from the glob. Re-taken
       out-of-band the same way every re-point above did it, `find src -name '*.ts' -o -name '*.vue'` through the same
       two exclusions, on 2026-11-06: 111.
       RE-TAKEN the same day after the owner's word "Put the export in the Note menu" moved the entry and its switch into
       `../features/ui/menuGroups.ts`: the count is UNCHANGED by that move - no file joined the set and none left it, the
       two exclusions still answer 111, and the flag sentence above now names the file one step earlier in the chain. */
    /* RE-POINTED 2026-11-06 a FIFTH TIME the same day (P8 row `R8.2`, the FRONTEND half of the folder export): 111 ->
       112, ONE file, in the folder half 1 created - `src/features/export/treeZipExport.ts`, the download link that reaches
       half 2's `GET /notenodes/{id}/export` (commit `5072c00`). It issues NO request and imports neither `axios` nor
       `../api/client` nor `../../api/client` - the one file outside `src/api` reaching the shared client is still
       `../router/index.ts`, pinned below - so the axios gate and the client gate both still answer what they answered.
       What it DOES carry is one `/api` literal, and it is NAMED in the exception list above rather than hidden: 112 is
       the sweep, seven files and eight occurrences are the literals, and the paragraph there says why this one is the
       first entry of that list a browser is actually sent to. Its test sibling
       `src/features/export/treeZipExport.test.ts` is excluded by the second negative like every other test file, and
       `'../features/export/'` was already in the folder-presence list below. Re-taken out-of-band the same way every re-point
       above did it, `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions: 112. */
    /* RE-POINTED 2026-11-07 (P8 row `R8.3`, the i18n LOCALE MECHANISM, ruled "(B)" -- hand-rolled, nothing fetched):
       112 -> 113, ONE file, and it is `src/i18n/locale.ts` -- the file that reads `VITE_LOCALE` and imports Quasar's
       own language packs. It issues NO request and imports neither `axios` nor `../api/client` nor `../../api/client`,
       so the axios gate and the client gate below both still answer what they answered; and it carries no `/api`
       literal, so the exception list above stands UNCHANGED at seven files and eight occurrences and the count of
       literal occurrences pinned further below is still eight. Its test sibling `src/i18n/locale.test.ts` is excluded
       by the second negative like every other test file, and `../i18n/` is a new folder the glob reaches on its own --
       the glob names patterns, not folders, which is what makes a new folder impossible to hide from it. Re-taken
       out-of-band the same way every re-point above did it, through the same two exclusions: 113. */
    /* RE-POINTED 2026-11-07 (P8 row `R8.3` STAGE B, the dictionary `src/i18n/messages.ts` -- the owner's word
       "Implement the messages and add a language menu entry in the frontend so I can change it easily"): 113 -> 114,
       ONE file again, and again it is an i18n file. `src/i18n/messages.ts` issues NO request and imports neither
       `axios` nor `../api/client` nor `../../api/client` -- its only import is `./locale.ts`, which imports Quasar's
       language packs -- so the axios gate and the client gate below both answer what they answered. It carries no
       `/api` literal, so the exception list above still stands at seven files and eight occurrences, and the count of
       literal occurrences pinned further below is still eight. Its test sibling `src/i18n/messages.test.ts` is excluded
       by the second negative like every other test file. Re-taken out-of-band the same way every re-point above did
       it, through the same two exclusions: 114. */
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1, the tag screen's own half):
       114 -> 118, FOUR files, and none of them issues a request. `src/components/TagPickerBar.vue` (the picker row
       `BrowseChrome.vue` mounts beside the search), `src/models/Tag.ts` (the `TagDTO` / `TagNoteLink` shapes),
       `src/stores/tagsStore.ts` (the one owner of `tags`, `tagTotal`, `chipsByNoteId` and `filterTag`) and
       `src/features/tags/useTagPanel.ts` (the asking, and the ONE `featureEnabled('VITE_FEATURE_TAGS')` read the flag
       ruling allows). The tag REQUEST module is `src/api/endpoints/tagService.ts` and it does NOT join this count, because
       the glob's `'!../api/**'` pattern excludes `src/api/**` by design -- that exclusion is the claim this test exists to
       pin, not a gap in it, and the file sits beside `noteService.ts` and `nodeService.ts` in the one legal home.
       None of the four imports `axios` or the shared client, none carries an `/api` literal or a URL string, so the axios
       gate and the client gate below both still answer what they answered, and the six `dialogTextLiteralFiles` and their
       7 occurrences are UNCHANGED. `src/features/browse/useBrowseTreeWiring.ts` grew in this act (the tag branch, the chip
       tail, the `filterTag` watch) and it was already counted, so it moves no number here. Their four test siblings
       (`tagService.test.ts`, `tagsStore.test.ts`, `useTagPanel.test.ts`, `TagPickerBar.test.ts`) are excluded by the second
       negative like every other test file. `'../features/tags/'` joins the folder-presence list below, because a NEW folder
       is exactly what that list exists to make impossible to hide. Re-taken out-of-band the same way every re-point above
       did it, `find src -name '*.ts' -o -name '*.vue'` through the same two exclusions, on 2026-11-09: 118. */
    /* RE-POINTED THE SAME DAY BY THE TAG MANAGER ACT (`P8` working session 35, the owner's word "ok implement it"): 118 ->
       120, TWO files, and NEITHER issues a request. `src/components/TagManageDialog.vue` (the surface that renames a tag,
       chooses its colour pair from the eight and marks it inactive, and reaches the writes only through
       `src/features/tags/useTagPanel.ts`) and `src/features/tags/tagColourPairs.ts` (the eight day/night pairs the owner
       ruled on this stop, spelled once). Neither imports axios or the shared client, neither carries an `/api` literal or a
       URL string, so the axios gate and the client gate below answer what they answered and the six
       `dialogTextLiteralFiles` with their 7 occurrences are UNCHANGED. `'../features/tags/'` was already in the
       folder-presence list, which is why the second of the two files hides from nothing: a new file in a folder the list
       already names is still swept, and that is what this sweep is for. Their test siblings (`tagColourPairs.test.ts`,
       `TagManageDialog.test.ts`) are excluded by the second negative like every other test file. Re-taken out-of-band the
       same way every re-point above did it, through the same two exclusions: 120. */
    // RE-POINTED 2026-11-10 (`ASK 124` ANSWERED "A" -- `src/i18n/messages.ts` SPLIT AT ITS NAMESPACE SEAM, the act this plan
    // priced as MOVING `src` CONTENT): 120 -> 148, TWENTY-EIGHT files, and NOT ONE of them issues a request. Twenty-seven are
    // the namespace modules the split wrote under `src/i18n/messages/` (`menuGroup.ts` through `treeHomeBrowseSearch.ts`, 307
    // rows moved out of the dictionary byte for byte) and the twenty-eighth is `src/i18n/messages/row.ts`, the nine-field
    // `MessageRow` shape every one of them satisfies. NOT ONE of the 28 imports `axios` or the shared client, not one carries
    // an `/api` literal or a URL string, so the axios gate below still answers the empty list, the ONE file still reaching the
    // shared client is still `../router/index.ts`, and the SEVEN named literal files with their 8 occurrences are UNCHANGED.
    // They join this count because the glob reads every `.ts` and `.vue` under `src` with only its two exclusions (the `api`
    // folder and every test sibling) and a NEW FOLDER under `src` cannot hide from it -- which is what this sweep exists to
    // make impossible. Written in `//` lines on purpose (G47, the note beside the glob above): the exclusion patterns contain
    // an asterisk-slash and would close a `/* */` header at the first one. Re-taken out-of-band the same way every re-point
    // above did it, through the same two exclusions: `find src` for `.ts` and `.vue`, minus the `src/api/` folder, minus every
    // test sibling, answers 148 on 2026-11-10.
    // RE-POINTED 2026-12-18 (the ScopedChat2 port, landed as a NEW FOLDER `src/features/assistant/` and mounted by both
    // layouts on the owner's ordered word, verbatim: "Then do Implementation B" -- the first new folder under
    // `src/features/` since `export/` joined on 2026-11-06): 148 -> 184, THIRTY-SIX files, every one of them inside that
    // one folder -- 11 `.vue` (`AssistantChat.vue` and the ten under its own `components/`), 11 `i18n/` (the locale picker
    // `app.ts`, ten dictionaries and `vditor.ts`), 6 root `.ts` (`darkMode`, `llm`, `memory`, `session`, `store`,
    // `types`), 5 `composables/` and 3 `ui/`. `styles/assistant.css` joins NOTHING: this glob names `.ts` and `.vue`
    // only, so the module's own stylesheet is invisible here and the import line added beside `AssistantChat.vue`'s other
    // imports the same day moves 0 count. They join this count because the glob reads every `.ts` and `.vue` under `src`
    // with only its two exclusions and a NEW FOLDER under `src` cannot hide from it -- which is what this sweep exists to
    // make impossible. WHAT MOVES AND WHAT DOES NOT, named rather than left to be discovered: the axios gate above still
    // answers the empty list (0 `axios` import anywhere in the 36, re-taken by grep at this stop) and the client gate
    // still answers the ONE file `../router/index.ts` (the module imports neither `../api/client` nor
    // `../../api/client`); it carries no `/api` literal of any kind; and its requests are the TWO `fetch(` calls
    // `llm.ts` spells (2 in the whole module), addressed to the user's own llama.cpp endpoint and never to this
    // application's backend -- which is why that file joins the exception list below and is named there. The port brings
    // 0 `.test.ts` sibling of its own, so the second negative pattern excluded 0 of the 36. Re-taken out-of-band the same
    // way every re-point above did it, through the same two exclusions: `find src` for `.ts` and `.vue`, minus the
    // `src/api/` folder, minus every test sibling, answers 184 on 2026-12-18.
    // RE-POINTED 2026-12-18 (review row 8, the 250-line aim -- the owner's ordered split of five copied
    // assistant files into a primary file plus focused siblings, 0 behavior change): 184 -> 194, TEN files, and
    // every one of them joins `src/features/assistant/` -- NINE `.ts` under its own `composables/`
    // (`useStoredEndpoint`, `useStoredKeyModel`, `useModelList`, `useCheckRange`, `useChatClipboard`,
    // `useReasoningPanel`, `useMenuSurface`, `useAssistantDialogs`, `useWindowDropGuard`) and ONE `.vue` under its
    // own `components/` (`SettingsModelField.vue`). 0 file left the folder and 0 file was deleted, so the folder
    // now answers 46 where the paragraph above counted 36: 12 `.vue` (was 11), 11 `i18n/`, 6 root `.ts`, 14
    // `composables/` (was 5) and 3 `ui/`; `styles/assistant.css` still joins NOTHING here, the glob naming only
    // `.ts` and `.vue`. WHAT MOVES AND WHAT DOES NOT, named rather than left to be discovered: 0 new `.test.ts`
    // sibling joined this tree, so the second exclusion pattern excluded 0 of the ten; the axios gate below still
    // answers the empty list (re-taken at this stop: `grep -rn "from 'axios'" src/features/assistant` answers 0);
    // the shared-CLIENT gate still answers the ONE file `../router/index.ts` (`grep -rn "api/client"
    // src/features/assistant` answers 0); and the URL-literal gate below is UNMOVED at its 10 occurrences --
    // `grep -rc "const url = " src/features/assistant` answers 2, both still in `llm.ts`, which this act did not
    // touch. Re-taken out-of-band through the same two exclusions: `find src` for `.ts` and `.vue`, minus the
    // `src/api/` folder, minus every test sibling, answers 194 on 2026-12-18.
    // RE-POINTED 2026-12-18 (option A MVP -- cross-panel selection transfer, editor -> assistant draft, the owner's
    // ordered word "Implement MVP of option A"): 194 -> 195, ONE file -- `src/stores/transferStore.ts`, the store the
    // editor's new `Ctrl+Shift+K` chord writes and the assistant composer reads. It joins `src/stores/` and no feature
    // folder, so it moves 0 count of the assistant sweep this file owns elsewhere. WHAT MOVES AND WHAT DOES NOT, named
    // rather than left to be discovered: the axios gate below still answers the empty list (re-taken at this stop:
    // `grep -c "from 'axios'" src/stores/transferStore.ts` answers 0); the shared-CLIENT gate still answers the ONE
    // file `../router/index.ts` (`grep -c "api/client" src/stores/transferStore.ts` answers 0); the URL-literal gate
    // below is UNMOVED at its 10 occurrences (`grep -c "const url = " src/stores/transferStore.ts` answers 0). The new
    // file stands 52 lines -- inside the 250 aim, so it joins no over-aim row. The new test sibling
    // `src/stores/transferStore.test.ts` joins NOTHING here: this glob's second exclusion drops every `.test.ts`, and
    // the file count of test siblings is not what this row owns. Re-taken out-of-band through the same two exclusions:
    // `find src` for `.ts` and `.vue`, minus the `src/api/` folder, minus every test sibling, answers 195 on 2026-12-18.
    /* RE-POINTED 2026-12-19 (ROUTE A -- ONE assistant brain per app, the owner's ordered word VERBATIM "Delegate A to
       a worker and fix that already, I guess this is the source", after his report VERBATIM "this is not the same
       assistant ai instance in the mobile mode"): 195 -> 197, TWO files, and NEITHER issues a request.
       `src/stores/assistantSessionStore.ts` (the session, tab, selection and in-flight-reply state the TWO mounted
       `AssistantChat` halves used to each hold a private copy of) and `src/stores/assistantRequestStore.ts` (the
       endpoint, the API key, the model, the seven optional request settings and the /models list -- the same groups
       that left `useStoredEndpoint.ts`, `useStoredKeyModel.ts`, `useRequestSettings.ts` and `useModelList.ts`, all
       four now accessors). They join `src/stores/` and no feature folder, so the assistant sweep this file owns
       elsewhere is UNMOVED: `src/features/assistant/` still answers 46 files and its `composables/` still 14
       (re-taken at this stop by `find`). WHAT MOVES AND WHAT DOES NOT, named rather than left to be discovered: the
       axios gate below still answers the empty list (`grep -c "from 'axios'"` answers 0 and 0 on the two files); the
       shared-CLIENT gate still answers the ONE file `../router/index.ts` (`grep -c "api/client"` answers 0 and 0);
       the URL-literal gate below is UNMOVED at its 10 occurrences (`grep -c "const url = "` answers 0 and 0 -- a
       store hands the endpoint to `features/assistant/llm.ts`, which this act did not touch, and issues 0 fetch of
       its own: `grep -c "fetch("` answers 0 and 0). The two files stand 212 and 243 lines -- inside the 250 aim, so
       0 of them joins an over-aim row. The new test sibling `src/stores/assistantSessionStore.test.ts` joins NOTHING
       here, the second exclusion dropping every `.test.ts`. Re-taken out-of-band through the same two exclusions:
       `find src` for `.ts` and `.vue`, minus the `src/api/` folder, minus every test sibling, answers 197 on
       2026-12-19. */
    /* RE-POINTED 2026-12-19 SECOND HALF (assistant -> editor, the owner's ordered "Copy to Editor" act -- the REVERSE
       of the transfer of the first half of the same day): 197 -> 198, ONE file -- `src/features/assistant/composables/
       useSendToEditor.ts`, the press half of the bridge (its gate on the editor panel, its one store write, its two
       `Notify` answers) called by `ChatList.vue` and `Composer.vue`. It joins the assistant folder, so that folder
       answers 48 where the paragraph above counted 46 and its `composables/` 15 where they counted 14; 0 file left the
       folder and 0 file was deleted. WHAT MOVES AND WHAT DOES NOT, named rather than left to be discovered: the axios
       gate below still answers the empty list (re-taken at this stop: `grep -c "from 'axios'"
       src/features/assistant/composables/useSendToEditor.ts` answers 0); the shared-CLIENT gate still answers the ONE
       file `../router/index.ts` (`grep -c "api/client"` on that file answers 0); the URL-literal gate below is UNMOVED at
       its 10 occurrences (`grep -c "const url = "` answers 0) and that file spells 0 `fetch(` (`grep -c "fetch("` answers
       0) -- its only imports are `quasar`'s `Notify`, `src/stores/transferStore.ts` and the assistant module's own
       `../i18n/app`. Its ONE new `quasar` import is 0 request: `src/features/assistant/` has always drawn Quasar
       components from its templates and `Notify` is the plugin `src/main.ts` registers. The file stands 72 lines --
       inside the 250 aim, so it joins no over-aim row. Re-taken out-of-band through the same two exclusions: `find src`
       for `.ts` and `.vue`, minus the `src/api/` folder, minus every test sibling, answers 198 on 2026-12-19. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 2, the owner's ordered storage-namespace act): 198 -> 199, ONE file
       -- `src/stores/legacyStorageMigration.ts`, the one-time boot copy (thirteen legacy -> new key rows, the
       `notenode.migrated` marker, 0 deletes) called once from `src/main.ts`. WHAT DID NOT MOVE, named: the axios
       gate below still answers the empty list (re-taken at this stop: `grep -c "from 'axios'"
       src/stores/legacyStorageMigration.ts` answers 0), the shared-CLIENT gate is UNMOVED and the URL-literal gate
       is UNMOVED at its 10 occurrences -- the new file spells 0 import beyond its own maps. Re-taken out-of-band
       through the same two exclusions: `find src` for `.ts` and `.vue`, minus the `src/api/` folder, minus every
       test sibling, answers 199 on 2026-12-19. */
    /* RE-POINTED 2026-12-21 (THE EDITOR SPLIT, the owner's ordered redesign at the 500-line census line): 199 -> 201, TWO
       files, both `git mv`-style MOVES and 0 new behavior -- `src/features/editor/noteSave.ts` (the editor save path: the
       refusals, the dirty check, the one `NoteService.updateNote`, the counter / stamp adoption) and
       `src/features/editor/editorTransfer.ts` (the panel transfer both ways). WHAT MOVES AND WHAT DOES NOT, named: the
       axios gate below still answers the empty list (`grep -c "from 'axios'"` answers 0 on both new files), the
       shared-CLIENT gate still answers the ONE file `../router/index.ts` (`grep -c "api/client"` answers 0 and 0), and the
       URL-literal gate below is UNMOVED at its 10 occurrences while its LIST changed entry -- `noteSave.ts` carries the
       editor's `const url = '/api/notes/' + noteId;` that `useMarkdownEditor.ts` used to carry, so 8 files still hold 10
       literals and 0 new literal joined the tree. `noteSave.ts` stands 163 lines and `editorTransfer.ts` 217 -- inside the
       250 aim, so 0 of them joins an over-aim row -- and `useMarkdownEditor.ts` 608 -> 338 leaves the past-the-redesign-line
       list empty. Re-taken out-of-band through the same two exclusions: `find src` for `.ts` and `.vue`, minus the
       `src/api/` folder, minus every test sibling, answers 201 on 2026-12-21. */
    expect(paths).toHaveLength(201);
    expect(paths.length).toBeGreaterThanOrEqual(24);
    // ...both spellings the gate must reach are reached (`?raw` on a `.vue` and on a `.ts`), and every folder the
    // phase wrote into is present, so a folder that MOVES cannot hide from the glob either.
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

    // THE GATE itself - the same claim the 24-entry list carried, and the one the Stage-6 grep
    // (`docs/P4-PLAN.md` sec E.2) measures: not one file OUTSIDE src/api imports axios. `P4.5` removed the note
    // dialogs' sites, `P4.6` removed `Browse.vue`'s editor save, `P4.7` removed `HistoryDialog`'s history read, and
    // everything the phase CREATED since is read here whether anyone remembers it or not.
    expect(paths.filter((p) => nonApiSources[p]!.includes(axiosFrom))).toEqual([]);
    // The positive controls that keep those negatives honest: the one legal home really does import it...
    expect(apiClientSource).toContain(axiosFrom);
    // ...the file that composes the history request is named, so a re-introduced raw call cannot hide...
    expect(noteServiceSource).not.toContain(axiosFrom);
    // ...and exactly ONE file outside src/api reaches the shared CLIENT at all today - the router guard, D16 - named
    // by path rather than left implicit, because "0 axios" and "0 client" are different claims and only the first
    // one is the gate.
    const clientFrom = ['from', "'../api/client'"].join(' ');
    expect(paths.filter((p) => nonApiSources[p]!.includes(clientFrom))).toEqual(['../router/index.ts']);
  });

  it("the proxy prefixes that DO survive outside src/api are the SEVEN named files - 8 occurrences, both ways (RE-POINTED 2026-11-06 by `R8.2`'s frontend half: SIX became SEVEN) (RE-POINTED 2026-12-18 by the ScopedChat2 port: SEVEN became EIGHT, 8 became 10 -- see the list above, the eighth spells no proxy prefix)", () => {
    const axiosFrom = ['from', "'axios'"].join(' ');
    const found = Object.keys(nonApiSources)
      .filter((p) => urlLiterals(nonApiSources[p]!).length > 0)
      .sort();

    expect(found).toEqual([...dialogTextLiteralFiles].sort());
    // RE-POINTED 2026-12-18, 8 -> 10: the two `const url =` lines of `../features/assistant/llm.ts` (`/models` and
    // `/chat/completions`, each composed onto the user's own llama.cpp endpoint and each the argument of its own `fetch(`)
    // are the ninth and tenth occurrence. The eight this test answered since 2026-11-06 stand UNCHANGED, per-file pins below
    // included. Re-taken out-of-band at this stop: `grep -c "const url = " src/features/assistant/llm.ts` answers 2.
    expect(found.reduce((total, p) => total + urlLiterals(nonApiSources[p]!).length, 0)).toBe(10);
    // An exception that names a file the sweep does not actually read is not an exception, it is a hole; and every
    // one of the six is inside the sweep, so the axios gate above covers them too.
    for (const path of dialogTextLiteralFiles) {
      expect(nonApiSources[path]).toBeTypeOf('string');
      expect(nonApiSources[path]!.includes(axiosFrom)).toBe(false);
    }
    // RE-POINTED 2026-10-25 (Piece B), with the new file's own literal named where it lives: it is the folder panel's
    // network-error copy, prefix kept because the browser never sends it (G27 / G44), and it is NOT the request -
    // the request is composed above, through `NodeService.listNodeHistory`.
    expect(urlLiterals(nonApiSources['../features/history/useFolderHistoryPanel.ts']!)).toEqual([
      "'/api/notenodesHistory/' + node.key",
    ]);

    /* THE EIGHTH OCCURRENCE, named where it lives (2026-11-06, P8 row `R8.2`'s frontend half). Pinned twice over on
       purpose: the exact line, and the ABSENCE of every shape a request would take in the same file - because the claim
       that makes this literal allowed is not "it is short" but "it composes nothing". */
    expect(urlLiterals(nonApiSources['../features/export/treeZipExport.ts']!)).toEqual([
      '`/api/notenodes/${nodeKey}/export`',
    ]);
    expect(nonApiSources['../features/export/treeZipExport.ts']!.includes('fetch(')).toBe(false);
    expect(nonApiSources['../features/export/treeZipExport.ts']!.includes('axios')).toBe(false);
  });
});
