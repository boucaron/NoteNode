import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { apiClient } from './client';
import { AttachmentService } from './endpoints/attachmentService';
import { NodeService } from './endpoints/nodeService';
import { NoteService } from './endpoints/noteService';
import type { Note } from '../models/Note';
import type { NoteNode } from '../models/NoteNode';
// Vite `?raw` imports (typed by src/vite-env.d.ts -> vite/client): the sources P4.0e was not allowed to
// touch are read as text, so the source text itself is the evidence. No `node:fs` on purpose - this
// project has no @types/node and tsconfig.app.json is a DOM config.
import apiClientSource from './client?raw';
import browseSource from '../views/Browse.vue?raw';
import historyDialogSource from '../components/HistoryDialog.vue?raw';
// P4.5: the files the note/node dialogs moved into. They are read here for the same reason Browse.vue is:
// "the axios site is removed by the PR that owns it" (docs/P4-PLAN.md §A) is a claim about source text, and
// the count of files that still import axios is what proves it. P4.5b (decision D23) split each composable in
// its own folder, so the claim now reads six files - two composers and four halves - and the count it must
// answer is still 2.
import noteDialogsSource from '../features/note/useNoteDialogs?raw';
import noteEditHalfSource from '../features/note/useNoteRenameAndMoveDialogs?raw';
import noteRowSetHalfSource from '../features/note/useNoteNewAndDeleteDialogs?raw';
import nodeDialogsSource from '../features/node/useNodeDialogs?raw';
import newNodeHalfSource from '../features/node/useNewNodeDialog?raw';
import selectedHalfSource from '../features/node/useNodeRenameAndDeleteDialogs?raw';
// P4.6 (docs/P4-PLAN.md §E.1): the editor files. `Browse.vue`'s last axios import + its last call site moved
// onto `NoteService.saveNote` here, so the count this test answers drops from 2 to 1 - `HistoryDialog.vue` is
// the only file left that still reaches axios directly, and `P4.7` owns it.
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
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
 * the URI test below composes it), `P4.4` / `P4.5` own the node-and-notes ones, `P4.6` the editor ones and
 * `P4.7` `HistoryDialog`'s. What this test asserts is the CURRENT count, with the moved one proven moved.
 */

interface RecordedRequest {
  method: string | undefined;
  uri: string;
  withCredentials: boolean | undefined;
}

let recorded: RecordedRequest[] = [];
const originalAdapter = apiClient.defaults.adapter;

const recordingAdapter: AxiosAdapter = (config: InternalAxiosRequestConfig) => {
  recorded.push({
    method: config.method,
    uri: apiClient.getUri(config),
    withCredentials: config.withCredentials,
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
};

const testNote: Note = {
  id: 'note-1',
  title: 'P45 test note',
  content: 'body',
  parentNotenodeId: 'parent-1',
  createDate: null,
  active: true,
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

  it('has NO interceptors - a 401 handler is P6/P7.6, not P4', () => {
    expect(apiClient.interceptors.request.handlers?.length ?? 0).toBe(0);
    expect(apiClient.interceptors.response.handlers?.length ?? 0).toBe(0);
  });

  it('documents the trap the relative base creates: keeping the prefix doubles it', async () => {
    await apiClient.get('/api/notes/parent/parent-1');

    expect(recorded[0]!.uri).toBe('/api/api/notes/parent/parent-1');
  });
});

describe('the client-side request paths are byte-identical to the pre-client ones', () => {
  it('composes the same URIs the endpoint modules and the router guard used to write out in full', async () => {
    await AttachmentService.listAttachments();
    await NodeService.createNode(testNode);
    await NodeService.renameNode('n1', 'P40E renamed');
    await NodeService.deleteNode('n1');
    // P4.4 moved this request from `nodeTreeService.fetchNodeTrees()` (deleted) to `NodeService` — the
    // module that owns every other node request. What it used to do on the side (build TWO trees out of the
    // answer) is `src/features/tree/treeOps.ts`'s `buildTree` now, and a pure function needs no adapter.
    await NodeService.listActiveNodes();
    await NoteService.getNotesByParent('parent-1');
    await NoteService.deleteNote('note-1');
    // P4.5 moved these three out of Browse.vue's raw axios calls (the New / Rename / Move note dialogs).
    // They are the same three requests, prefix dropped because the client supplies it (D16/G44).
    await NoteService.saveNote(testNote);
    await NoteService.renameNote('note-1', 'P45 renamed');
    await NoteService.moveNote('note-1', 'parent-1');
    // moved here by P4.3 from Browse.vue's raw axios call, which spelled the prefix out in full
    await NoteService.searchNotes('documentation');
    // src/router/index.ts guard - moved onto the client by P4.0e, `/check-auth` with no prefix
    await apiClient.get('/check-auth');

    expect(recorded.map((entry) => entry.uri)).toEqual([
      '/api/attachments/list',
      '/api/notenodes',
      '/api/notenodes/n1/rename',
      '/api/notenodes/n1',
      '/api/notenodes/active',
      '/api/notes/parent/parent-1',
      '/api/notes/note-1',
      '/api/notes',
      '/api/notes/note-1/rename',
      '/api/notes/note-1/move/parent-1',
      '/api/notes/search?query=documentation',
      '/api/check-auth',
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
      'get',
      'get',
    ]);
    // withCredentials must be ON because the client says so - the router guard used to pass it per call
    // and no longer does. (For a same-origin request it is a no-op either way; that is why P4 can make
    // it a default without changing behaviour.)
    expect(recorded.map((entry) => entry.withCredentials)).toHaveLength(12);
    expect(recorded.every((entry) => entry.withCredentials === true)).toBe(true);
  });
});

describe('what P4 has not moved yet is still raw axios - and what P4.3 / P4.5 moved is proven moved', () => {
  /* Re-pointed by P4.6 (not softened): the pin used to read "Browse.vue keeps ONE raw-axios call site (the
     editor save, P4.6s)". P4.6 is that PR, so the same pin now asserts the OPPOSITE side of the same fact -
     the site is gone, and the only `/api` string left in the view is dialog text. */
  it('Browse.vue keeps NO raw-axios call site (P4.6 took the editor save) and keeps its dialog text', () => {
    const source = browseSource;
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(source).not.toContain(axiosFrom);
    expect(source).not.toContain('../api/client');
    expect(urlLiterals(source)).toEqual([
      // not a request: this one is the text of the "tree could not load" dialog
      "'/api/notenodes/active'",
    ]);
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
    const noteSources = [noteDialogsSource, noteEditHalfSource, noteRowSetHalfSource];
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
    expect(urlLiterals(noteRowSetHalfSource)).toEqual(["'/api/notes'"]);

    for (const source of [noteDialogsSource, ...nodeSources]) {
      expect(urlLiterals(source)).toEqual([]);
    }
  });

  it('P4.3 removed the search request from Browse.vue and gave it to the client-backed NoteService', () => {
    expect(browseSource).not.toContain("const searchUrl = '/api/notes/search';");
    expect(browseSource).not.toContain('axios.get(searchUrl');
    expect(browseSource).toContain("import { useSearch } from '../features/search/useSearch';");
  });

  it('P4.6 moved the editor save onto NoteService: the literal is in the composable, which imports neither', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');

    for (const source of [markdownEditorSource, vditorConfigSource, editorStoreSource]) {
      expect(source).not.toContain(axiosFrom);
      expect(source).not.toContain('../api/client');
    }

    // The request itself is composed above (`POST /notes` on the shared client, D16/G44). What stays here is the
    // network-error dialog TEXT, which keeps the proxy prefix because the browser never sends it (G27/G44).
    expect(markdownEditorSource).toContain("const url = '/api/notes';");
    expect(markdownEditorSource).toContain('NoteService.saveNote(payload)');
    expect(urlLiterals(markdownEditorSource)).toEqual(["'/api/notes'"]);
    expect(urlLiterals(vditorConfigSource)).toEqual([]);
    expect(urlLiterals(editorStoreSource)).toEqual([]);
  });

  it('HistoryDialog.vue still has its 1 raw-axios call site, prefix included, and does not import the client', () => {
    const source = historyDialogSource;

    expect(source).toContain("import axios from 'axios';");
    expect(source).not.toContain('../api/client');
    expect(urlLiterals(source)).toEqual(["'/api/notesHistory/' + selectedNote.value[0].id"]);
  });

  it('src/api/** is the only place that imports axios, apart from the one file P4.7 still owns', () => {
    // The files OUTSIDE src/api P4 has not finished. `P4.5` removed the note dialogs' sites and `P4.6` removed
    // `Browse.vue`'s editor save, so what is left is `HistoryDialog`'s history request (`P4.7`) and nothing else.
    // The count is measured over everything the phase created, not over the files it replaced: `P4.5b` added
    // four feature files, `P4.6` adds three editor files (composable + config + store), and none of the seven
    // imports axios or the client.
    const outsideApi = [
      browseSource,
      historyDialogSource,
      noteDialogsSource,
      noteEditHalfSource,
      noteRowSetHalfSource,
      nodeDialogsSource,
      newNodeHalfSource,
      selectedHalfSource,
      markdownEditorSource,
      vditorConfigSource,
      editorStoreSource,
    ];
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(outsideApi).toHaveLength(11);
    expect(outsideApi.filter((source) => source.includes(axiosFrom))).toHaveLength(1);
    // ...and the one that is left is named, so the count cannot drift onto a different file unnoticed
    expect(historyDialogSource).toContain(axiosFrom);
    expect(browseSource).not.toContain(axiosFrom);
    // src/api/client.ts is the one legal home, and it is the only axios import inside src/api/**
    expect(apiClientSource).toContain(axiosFrom);
  });
});
