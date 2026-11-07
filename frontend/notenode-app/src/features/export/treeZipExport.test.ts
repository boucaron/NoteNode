/* ------------------------------------------------------------------ *
 * P8 ROW `R8.2`, THE BROWSER HALF OF THE FOLDER EXPORT (2026-11-06): `./treeZipExport.ts`, pinned as data.
 *
 * WHAT THIS FILE IS FOR. The file under test is four things and nothing else: an ADDRESS half 2 committed
 * (`/api/notenodes/{id}/export`), an anchor the browser is asked to download it with, and TWO named refusals. Each of
 * those is invisible to typecheck, lint and build - an address can be mistyped, a `download` attribute can be given a
 * name the server already owns, a refusal can quietly become a download of the server's error body - so each one is
 * pinned below as a string, a count or an order.
 *
 * THE HARNESS, named as one, and it is half of `./markdownExport.test.ts` rather than a copy of it.
 * `vitest.config.ts` runs `environment: 'node'`: there is no `document` here and Quasar's `Notify.create` is undefined
 * in the node build (gotcha G49), so `document` is replaced by a hand-written stub that RECORDS the anchor it was
 * handed - its `href`, its `download`, the ORDER of mount / click / remove - and `Notify` is replaced by a recorder.
 * What is deliberately NOT stubbed is `URL.createObjectURL` / `URL.revokeObjectURL`, because this file never calls them:
 * it builds no Blob and holds no object URL, which is the whole difference between a link and a `fetch` (that claim is
 * counted off this file's own text in the second row below). It is a stub, not a browser: nothing is downloaded here, no
 * file lands on disk, and no browser evidence is claimed. What pressing `Node` / `Export Folder` actually does - the
 * save dialog, the name the browser writes, the ZIP arriving with no `Content-Length` - is the owner's browser reading,
 * and none has been taken for this row.
 * ------------------------------------------------------------------ */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { msg } from '../../i18n/messages';

import { downloadTreeZip, exportFolderToZip, treeZipExportUrl } from './treeZipExport';

import treeZipExportSource from './treeZipExport?raw';

import { toTreeNode } from '../../mappers/nodeMapper';

import type { NoteNode } from '../../models/NoteNode';
import type { AppTreeNode } from '../../models/TreeNode';

// `vi.mock` is hoisted above the imports by vitest, so the mock is in place when `./treeZipExport` is first loaded (G49).
const notifyCreate = vi.hoisted(() => vi.fn());

vi.mock('quasar', () => ({ Notify: { create: notifyCreate } }));

const count = (source: string, needle: string) => source.split(needle).length - 1;

const folderRow = (id: string | null, name: string, active: boolean): NoteNode => ({
  id,
  name,
  parentId: null,
  createDate: null,
  active,
  revision: 0,
});

/** The two states of the tree this entry can be pressed over, built the way the tree builds every node - through
 *  `src/mappers/nodeMapper.ts`'s `toTreeNode`, so the node under test carries its row in `data` exactly as a node read
 *  out of `treeStore.index` does. */
const liveFolder = (): AppTreeNode =>
  toTreeNode(folderRow('2f6a1c9e-1111-4b0a-9a1a-000000000001', 'Documentation', true), null);

const markedFolder = (): AppTreeNode =>
  toTreeNode(folderRow('2f6a1c9e-1111-4b0a-9a1a-000000000002', 'Old documentation', false), null);

/* ------------------------------------------------------------------ *
 * THE STUB. A `document` whose `createElement` hands back a recorded anchor and whose `appendChild` READS the pair the
 * browser was given at the moment it was mounted - because that moment, not the end of the call, is the one that proves
 * the address was set before the click and the name was left to the server.
 * ------------------------------------------------------------------ */

interface StubAnchor {
  href: string;
  download: string;
  click: () => void;
  remove: () => void;
}

interface StubDocument {
  createElement: (tag: string) => StubAnchor;
  body: { appendChild: (anchor: StubAnchor) => void };
}

interface AnchorHarness {
  events: string[];
  hrefs: string[];
  names: string[];
}

const installAnchorHarness = (opts: { clickThrows?: boolean } = {}): AnchorHarness => {
  const harness: AnchorHarness = { events: [], hrefs: [], names: [] };

  const anchor: StubAnchor = {
    href: '',
    download: '',
    click: () => {
      harness.events.push('click');
      if (opts.clickThrows === true) {
        throw new Error('stub click failure');
      }
    },
    remove: () => {
      harness.events.push('remove');
    },
  };

  const stubDocument: StubDocument = {
    createElement: (tag: string) => {
      harness.events.push(`createElement:${tag}`);
      return anchor;
    },
    body: {
      appendChild: (mounted: StubAnchor) => {
        harness.events.push('append');
        harness.hrefs.push(mounted.href);
        harness.names.push(mounted.download);
      },
    },
  };

  const docHolder = globalThis as unknown as { document: StubDocument };
  docHolder.document = stubDocument;

  return harness;
};

const releaseAnchorHarness = (): void => {
  delete (globalThis as unknown as { document?: StubDocument }).document;
};

describe('the address the folder export reaches (P8 R8.2, half 2 committed it at `5072c00`)', () => {
  it('the address is the committed one, with the folder id IN the path - not a query and not a body', () => {
    expect(treeZipExportUrl('2f6a1c9e-1111-4b0a-9a1a-000000000001')).toBe(
      '/api/notenodes/2f6a1c9e-1111-4b0a-9a1a-000000000001/export',
    );
    // The `/api` prefix is the dev proxy's (`vite.config.ts`) and the same one `../attachments/useAttachments.ts` :246
    // and :250 put into its download links: a relative address, resolved by the page that draws the link.
    expect(treeZipExportUrl('x').startsWith('/api/')).toBe(true);
  });

  it('this file composes NO request: no `fetch`, no `Blob`, no object URL, no `axios`, no shared client - counted off its own text', () => {
    // The header's claim, asked where the claim can be checked. A `fetch` would hold the whole ZIP in the tab; a client
    // import would put a second caller on an address this file only needs to NAME for the browser.
    expect(count(treeZipExportSource, 'fetch(')).toBe(0);
    expect(count(treeZipExportSource, 'new Blob')).toBe(0);
    expect(count(treeZipExportSource, 'createObjectURL')).toBe(0);
    expect(count(treeZipExportSource, 'axios')).toBe(0);
    // The import form asked for, not the words: this file's own header names the client guard it joins, so the needle has
    // to be the shape an import of that client would actually take.
    expect(count(treeZipExportSource, "from '../../api")).toBe(0);
    expect(count(treeZipExportSource, 'XMLHttpRequest')).toBe(0);
    // ...and what it DOES hold: one anchor, mounted once, with one address and one attribute.
    expect(count(treeZipExportSource, 'document.createElement')).toBe(1);
    expect(count(treeZipExportSource, 'appendChild')).toBe(1);
    expect(count(treeZipExportSource, 'anchor.click()')).toBe(1);
  });

  it('it reads no feature flag, so the switch stays in the one file that owns the entry (D-26)', () => {
    expect(count(treeZipExportSource, 'featureEnabled')).toBe(0);
    expect(count(treeZipExportSource, 'import.meta.env')).toBe(0);
  });
});

describe('the link the browser is asked to download (the shape `../attachments/useAttachments.ts` already uses)', () => {
  afterEach(() => {
    releaseAnchorHarness();
  });

  it('mounted before the click, taken out after it, in that order, and the address is set BEFORE the mount', () => {
    const harness = installAnchorHarness();

    downloadTreeZip('/api/notenodes/2f6a1c9e-1111-4b0a-9a1a-000000000001/export');

    expect(harness.events).toEqual(['createElement:a', 'append', 'click', 'remove']);
    expect(harness.hrefs).toEqual(['/api/notenodes/2f6a1c9e-1111-4b0a-9a1a-000000000001/export']);
  });

  it('the anchor is taken out EVEN IF the click throws - a mounted anchor nobody removes is a leak this DOM can see', () => {
    const harness = installAnchorHarness({ clickThrows: true });

    expect(() => downloadTreeZip('/api/notenodes/x/export')).toThrow('stub click failure');

    expect(harness.events).toEqual(['createElement:a', 'append', 'click', 'remove']);
  });

  it("the client names NOTHING: `download` is present (download, not navigate) and EMPTY (the name stays the server's)", () => {
    const harness = installAnchorHarness();

    downloadTreeZip('/api/notenodes/x/export');

    // Half 2 owns the name: `NoteExportController.contentDispositionFor` carries `NoteExportService.zipFileNameFor`, and
    // a client-side name would be a second owner of one fact (D-26) that could only disagree with the one that read the row.
    expect(harness.names).toEqual(['']);
  });
});

describe('the whole action, the way the `Node` / `Export Folder` entry calls it', () => {
  beforeEach(() => {
    notifyCreate.mockReset();
  });

  afterEach(() => {
    releaseAnchorHarness();
    notifyCreate.mockReset();
  });

  it('a live picked folder asks for one file at its own address - the id comes from the NODE, whose row rides inside it', () => {
    const harness = installAnchorHarness();

    exportFolderToZip(liveFolder());

    expect(harness.hrefs).toEqual(['/api/notenodes/2f6a1c9e-1111-4b0a-9a1a-000000000001/export']);
    expect(harness.events).toEqual(['createElement:a', 'append', 'click', 'remove']);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('nothing picked downloads NOTHING and names which case it refused - null and undefined are both refused', () => {
    const harness = installAnchorHarness();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    exportFolderToZip(null);
    exportFolderToZip(undefined);

    expect(harness.events).toEqual([]);
    expect(harness.hrefs).toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(2);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ message: msg('export.folder.none.copy') });
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('a folder the delete marked is refused with its OWN copy - half 2 answers it 404, and a link would save that as a .zip', () => {
    // `NoteExportService.everyPageOfCallersTree` walks the ACTIVE tree only, so a marked folder is not a folder the
    // export can reach. The refusal is written on this side because the status answer cannot be seen by a link.
    const harness = installAnchorHarness();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    exportFolderToZip(markedFolder());

    expect(harness.events, 'no anchor is even built for a folder the export cannot reach').toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ message: msg('export.folder.marked.copy') });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('the two refusal sentences are TWO dictionary ROWS asked at call time, and they name two DIFFERENT states of the tree (D-26, `R8.3` GROUP E)', () => {
    /* RE-POINTED 2026-11-07 (`R8.3`, GROUP E -- the owner's word naming the last whole group of this row's string job,
       and the one recommendation he accepted). This row pinned TWO exported consts; both are GONE, because a const read
       at import time is a word no language press can move. What survives is pinned the house way -- as a COUNT over
       source text (`msg('` is the ask) and as a VALUE: the two sentences are still TWO and still different (`R8.2`'s
       point, unchanged), each is spelled ONCE in the whole application (a row of `src/i18n/messages.ts`), and the ENGLISH
       answers are word-for-word what the two consts were, read in the locale the suite runs in (`en`). Their French and
       German values are pinned in `src/i18n/messages.test.ts`. The committed header of `./treeZipExport.ts` still NAMES
       `NO_NOTE_EXPORT_COPY` in the paragraph that compares this half with half 1 -- committed text, left standing, which
       is why the needles below are declaration-shaped and count only the names this file carried. */
    expect(msg('export.folder.none.copy')).toBe('No folder is picked in the tree - nothing was exported.');
    expect(msg('export.folder.marked.copy')).toBe(
      'The picked folder is one the delete marked - the export cannot reach it, and nothing was downloaded.',
    );
    expect(msg('export.folder.none.copy')).not.toBe(msg('export.folder.marked.copy'));
    expect(count(treeZipExportSource, "msg('export.folder.none.copy')"), 'the first ask').toBe(1);
    expect(count(treeZipExportSource, "msg('export.folder.marked.copy')"), 'the second ask').toBe(1);
    expect(count(treeZipExportSource, "import { msg } from '../../i18n/messages';"), 'the ONE import').toBe(1);
    for (const old of [
      'NO_FOLDER_EXPORT_COPY',
      'MARKED_FOLDER_EXPORT_COPY',
      "'No folder is picked in the tree - nothing was exported.'",
      "'The picked folder is one the delete marked - the export cannot reach it, and nothing was downloaded.'",
    ]) {
      expect(count(treeZipExportSource, old), old).toBe(0);
    }
  });

  it('the marked check is reached through `folderRowIsDeleted` - no second spelling of the flag lives here (D26 rule 2)', () => {
    expect(count(treeZipExportSource, 'folderRowIsDeleted(')).toBe(1);
    expect(count(treeZipExportSource, '.active ===')).toBe(0);
  });

  it('a folder with no identifier never reaches this file: the tree mapper refuses it first, so no third guard is written here', () => {
    // `src/mappers/nodeMapper.ts`'s `toTreeNode` throws on a null id, which is the reason `AppTreeNode.key` is a string
    // and the reason this file names TWO refusals rather than three. The refusal belongs to the mapper that owns the handle.
    expect(() => toTreeNode(folderRow(null, 'No id', true), null)).toThrow('a tree node needs an id');
  });
});
