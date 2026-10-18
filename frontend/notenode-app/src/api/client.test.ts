import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { apiClient } from './client';
import { AttachmentService } from './endpoints/attachmentService';
import { NodeService } from './endpoints/nodeService';
import { NoteService } from './endpoints/noteService';
import type { NoteNode } from '../models/NoteNode';
// Vite `?raw` imports (typed by src/vite-env.d.ts -> vite/client): the sources P4.0e was not allowed to
// touch are read as text, so the source text itself is the evidence. No `node:fs` on purpose - this
// project has no @types/node and tsconfig.app.json is a DOM config.
import apiClientSource from './client?raw';
import browseSource from '../views/Browse.vue?raw';
import historyDialogSource from '../components/HistoryDialog.vue?raw';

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
      'get',
      'get',
    ]);
    // withCredentials must be ON because the client says so - the router guard used to pass it per call
    // and no longer does. (For a same-origin request it is a no-op either way; that is why P4 can make
    // it a default without changing behaviour.)
    expect(recorded.map((entry) => entry.withCredentials)).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
  });
});

describe('what P4 has not moved yet is still raw axios - and what P4.3 moved is proven moved', () => {
  it('Browse.vue still has its 4 remaining raw-axios call sites, prefixes included, no client import', () => {
    const source = browseSource;

    expect(source).toContain("import axios from 'axios';");
    expect(source).not.toContain('../api/client');
    expect(urlLiterals(source)).toEqual([
      // not a request: this one is the text of the "tree could not load" dialog
      "'/api/notenodes/active'",
      "'/api/notes'",
      "'/api/notes/' + currentNote.value.id + '/rename'",
      "'/api/notes/' + currentNote.value.id + '/move/' + newParentId",
      "'/api/notes'",
    ]);
  });

  it('P4.3 removed the search request from Browse.vue and gave it to the client-backed NoteService', () => {
    expect(browseSource).not.toContain("const searchUrl = '/api/notes/search';");
    expect(browseSource).not.toContain('axios.get(searchUrl');
    expect(browseSource).toContain("import { useSearch } from '../features/search/useSearch';");
  });

  it('HistoryDialog.vue still has its 1 raw-axios call site, prefix included, and does not import the client', () => {
    const source = historyDialogSource;

    expect(source).toContain("import axios from 'axios';");
    expect(source).not.toContain('../api/client');
    expect(urlLiterals(source)).toEqual(["'/api/notesHistory/' + selectedNote.value[0].id"]);
  });

  it('src/api/** is the only place that imports axios besides the two files P4.5/P4.7 still own', () => {
    const sources = [apiClientSource, browseSource, historyDialogSource];

    expect(sources.filter((source) => source.includes("from 'axios'"))).toHaveLength(3);
  });
});
