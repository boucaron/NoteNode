/* ------------------------------------------------------------------ *
 * P8 ROW `R8.2` HALF 1 (2026-11-06): the single-note Markdown export, pinned as data.
 *
 * WHAT THIS FILE IS FOR. `./markdownExport.ts` turns the note on screen into one downloaded `.md`, and three things
 * about it are invisible to typecheck, lint and build: WHICH TEXT it takes (the stored content, not the editor's
 * baseline - the ruling written in that file's header), WHAT IT REFUSES (no note on screen, and it says so), and
 * WHETHER THE BROWSER HALF RELEASES WHAT IT ALLOCATES (an object URL is held until the page is reloaded if nothing
 * revokes it). Each is pinned below as a number or an exact string.
 *
 * THE HARNESS, named as one. `vitest.config.ts` runs `environment: 'node'`: there is no `document` here, and Quasar's
 * `Notify.create` is undefined in the node build (gotcha G49) - the same reason `../features/browse/useBrowseTreeWiring.test.ts`
 * mocks `quasar`. So `document` is replaced by a hand-written stub object that RECORDS what it was asked for, `URL`'s
 * two object-URL methods are replaced by fakes that record their arguments, and both are put back after every test.
 * It is a stub, not a browser: nothing is downloaded here, no file lands on disk, no browser evidence is claimed, and
 * the visible result of pressing `Edit` / `Export Note` is the owner's browser reading, which has not been taken.
 * ------------------------------------------------------------------ */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { msg } from '../../i18n/messages';

import type { Note } from '../../models/Note';

import {
  EXPORT_TITLE_MAX_CHARS,
  MARKDOWN_BLOB_TYPE,
  UNTITLED_EXPORT_BASE,
  downloadMarkdownFile,
  exportFileNameFor,
  exportNoteToMarkdown,
  markdownBodyFor,
} from './markdownExport';

import markdownExportSource from './markdownExport?raw';

/** G48: `?raw` text is counted with `split`, never with `new RegExp`. */
const count = (source: string, needle: string): number => source.split(needle).length - 1;

// `vi.mock` is hoisted above the imports by vitest, so this reads in the order it is written and the mock is still in
// place when `./markdownExport` is first loaded (G49: `Notify.create` is undefined in the node build).
const notifyCreate = vi.hoisted(() => vi.fn());

vi.mock('quasar', () => ({ Notify: { create: notifyCreate } }));

const noteWith = (title: string, content: string): Note => ({
  id: 'note-1',
  title,
  content,
  createDate: null,
  active: true,
  revision: 0,
});

/* ------------------------------------------------------------------ *
 * THE STUB. A `document` whose `createElement` hands back a recorded anchor, and a `URL` pair that hands back a
 * made-up address and records every revoke. `events` is the ORDER, which is what makes "mounted before the click,
 * taken out after it, revoked whichever half throws" a pinned fact instead of a claim.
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

interface StubURLObject {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
}

interface DownloadHarness {
  events: string[];
  blobs: Blob[];
  names: string[];
  urls: string[];
  revoked: string[];
}

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

const installDownloadHarness = (opts: { clickThrows?: boolean } = {}): DownloadHarness => {
  const harness: DownloadHarness = { events: [], blobs: [], names: [], urls: [], revoked: [] };
  let next = 0;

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
        // The href and the name are read HERE rather than at the end, because this is the moment the browser half
        // has committed to a file name and an address, which is the pair the two download tests compare.
        harness.names.push(mounted.download);
        harness.urls.push(mounted.href);
      },
    },
  };

  const stubURL: StubURLObject = {
    createObjectURL: (blob: Blob) => {
      const url = `stub-object-url-${next++}`;
      harness.events.push('createObjectURL');
      harness.blobs.push(blob);
      return url;
    },
    revokeObjectURL: (url: string) => {
      harness.events.push('revokeObjectURL');
      harness.revoked.push(url);
    },
  };

  const docHolder = globalThis as unknown as { document: StubDocument };
  docHolder.document = stubDocument;
  // Patched on the real `URL` object, which is the one `./markdownExport.ts` reads - the two methods it calls, not
  // the class, so nothing else about `URL` is touched while a test is running.
  URL.createObjectURL = stubURL.createObjectURL;
  URL.revokeObjectURL = stubURL.revokeObjectURL;

  return harness;
};

const releaseDownloadHarness = (): void => {
  delete (globalThis as unknown as { document?: StubDocument }).document;
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
};

describe('the file name `Export Note` gives a note (P8 R8.2 half 1, 2026-11-06)', () => {
  beforeEach(() => {
    notifyCreate.mockReset();
  });

  afterEach(() => {
    releaseDownloadHarness();
  });

  it('an ordinary title becomes the name, `.md` added and nothing else changed', () => {
    expect(exportFileNameFor(noteWith('Quarterly report', 'body'))).toBe('Quarterly report.md');
  });

  it('the characters a file name may not carry become a single `-` each RUN, so `a//b` is one gap', () => {
    expect(exportFileNameFor(noteWith('Q1/Q2 \\ plan', 'body'))).toBe('Q1-Q2 - plan.md');
    expect(exportFileNameFor(noteWith('a*?<>|"b', 'body'))).toBe('a-b.md');
  });

  it('a title cannot escape the name it becomes: no separator survives, and a name never starts with a dot', () => {
    const name = exportFileNameFor(noteWith('../../etc/passwd', 'body'));

    expect(name).toBe('-..-etc-passwd.md');
    expect(name).not.toContain('/');
    expect(name).not.toContain('\\');
    expect(name.startsWith('.')).toBe(false);
    expect(name.endsWith('.md')).toBe(true);
  });

  it('a title that holds nothing a name can carry falls back to the NAMED base, not to an empty file name', () => {
    expect(UNTITLED_EXPORT_BASE).toBe('note');
    expect(exportFileNameFor(noteWith('', 'body'))).toBe('note.md');
    expect(exportFileNameFor(noteWith('   ', 'body'))).toBe('note.md');
    expect(exportFileNameFor(noteWith('...', 'body'))).toBe('note.md');
  });

  it('the cap is MEASURED against the column: a 250-character title gives 203 characters, 200 of name plus `.md`', () => {
    // `note.title` is `character varying(255)` (`setup/sql/createSchema.SQL:327`), a name cap is commonly 255 BYTES,
    // and a browser appends its own ` (1)` when the name is already taken - so the title is capped below the column.
    expect(EXPORT_TITLE_MAX_CHARS).toBe(200);
    expect(exportFileNameFor(noteWith('a'.repeat(250), 'body'))).toBe(`${'a'.repeat(200)}.md`);
    expect(exportFileNameFor(noteWith('a'.repeat(250), 'body')).length).toBe(EXPORT_TITLE_MAX_CHARS + 3);
  });

  it('a non-ASCII title keeps its characters: only the listed separators and control characters are touched', () => {
    expect(exportFileNameFor(noteWith('Note - cafe \u00e9 \u65e5\u672c\u8a9e', 'body'))).toBe(
      'Note - cafe \u00e9 \u65e5\u672c\u8a9e.md',
    );
  });
});

describe('what the exported body is (P8 R8.2 half 1: the ruling, not a side effect)', () => {
  afterEach(() => {
    releaseDownloadHarness();
  });

  it('VERBATIM: the same characters the row holds, no heading, no front matter, no added newline', () => {
    const body = '# Title\n\nline one\nline two\n\nlast line';

    expect(markdownBodyFor(noteWith('Title', body))).toBe(body);
    expect(markdownBodyFor(noteWith('Title', body)).length).toBe(body.length);
  });

  it('a note whose content is EMPTY exports an empty body - the title is in the NAME, and it is pinned rather than discovered', () => {
    // A note this app creates starts `content: ''` (`../note/useNoteConfirmHandlers.ts:107`) with its title in its own
    // column. Inventing a `# Title` line here would write bytes the row does not hold, and half 2's backend ZIP reads
    // the row - the two halves of one row must agree.
    expect(markdownBodyFor(noteWith('Fresh note', ''))).toBe('');
  });
});

describe('the browser half (new in this file: `src` held 0 Blob / 0 createObjectURL / 0 download helper before it)', () => {
  afterEach(() => {
    releaseDownloadHarness();
  });

  it('the file is built as a typed Blob, mounted before the click, taken out after it, and the URL is revoked', () => {
    const harness = installDownloadHarness();

    downloadMarkdownFile('Quarterly report.md', 'body text');

    expect(harness.events).toEqual([
      'createObjectURL',
      'createElement:a',
      'append',
      'click',
      'remove',
      'revokeObjectURL',
    ]);
    expect(harness.blobs).toHaveLength(1);
    expect(harness.blobs[0]!.type).toBe(MARKDOWN_BLOB_TYPE);
    expect(harness.names).toEqual(['Quarterly report.md']);
    expect(harness.urls).toEqual(['stub-object-url-0']);
    expect(harness.revoked).toEqual(['stub-object-url-0']);
    expect(harness.blobs[0]!.size).toBe('body text'.length);
  });

  it('the bytes handed to the browser are the body, read back off the Blob the stub was given', async () => {
    const harness = installDownloadHarness();
    const body = '# Title\n\ncafe \u00e9\n';

    downloadMarkdownFile('note.md', body);

    expect(await harness.blobs[0]!.text()).toBe(body);
  });

  it('the URL is revoked EVEN IF the click throws - an unreleased object URL lives until the page reloads', () => {
    const harness = installDownloadHarness({ clickThrows: true });

    expect(() => downloadMarkdownFile('note.md', 'body')).toThrow('stub click failure');

    expect(harness.events).toEqual(['createObjectURL', 'createElement:a', 'append', 'click', 'revokeObjectURL']);
    expect(harness.revoked).toEqual(['stub-object-url-0']);
  });
});

describe('the whole action, the way the menu entry calls it', () => {
  beforeEach(() => {
    notifyCreate.mockReset();
  });

  afterEach(() => {
    releaseDownloadHarness();
    notifyCreate.mockReset();
  });

  it('a note on screen downloads one file named for it, holding its own text', () => {
    const harness = installDownloadHarness();

    exportNoteToMarkdown(noteWith('Quarterly report', '# Quarterly report\n\nnumbers'));

    expect(harness.names).toEqual(['Quarterly report.md']);
    expect(harness.blobs).toHaveLength(1);
    expect(harness.blobs[0]!.size).toBe('# Quarterly report\n\nnumbers'.length);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('no note on screen exports NOTHING and says which case it refused - null and undefined are both refused', () => {
    const harness = installDownloadHarness();

    exportNoteToMarkdown(null);
    exportNoteToMarkdown(undefined);

    expect(harness.events).toEqual([]);
    expect(harness.blobs).toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(2);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ message: msg('export.note.none.copy') });
  });

  it('the refusal sentence is ONE sentence - a dictionary ROW asked at call time (D-26, `R8.3` GROUP E)', () => {
    /* RE-POINTED 2026-11-07 (`R8.3`, GROUP E -- the owner's word naming the last whole group of this row's string job,
       and the one recommendation he accepted). This row pinned an exported const; that const is GONE, because a const
       read at import time is a word no language press can move. Three facts survive the move and all three are pinned:
       the refusal is still spelled ONCE in this application (it is a row of `src/i18n/messages.ts`, `export.note.none.copy`,
       and this file asks it exactly once), the file now holds NO literal of its own copy, and the ENGLISH answer is
       word-for-word what `NO_NOTE_EXPORT_COPY` was -- pinned here as a VALUE, in the locale the suite runs in (`en`).
       The German and French values of the same row are pinned in `src/i18n/messages.test.ts`, not here: this file pins
       the refusal's behaviour, not the dictionary's contents. */
    expect(msg('export.note.none.copy')).toBe('There is no note on screen - nothing was exported.');
    expect(count(markdownExportSource, "msg('export.note.none.copy')"), 'the ONE ask').toBe(1);
    expect(count(markdownExportSource, "import { msg } from '../../i18n/messages';"), 'the ONE import').toBe(1);
    // The const and the sentence it spelled, counted GONE from the file that carried them.
    expect(count(markdownExportSource, 'NO_NOTE_EXPORT_COPY'), 'the dead const').toBe(0);
    expect(
      count(markdownExportSource, "'There is no note on screen - nothing was exported.'"),
      'the old spelling',
    ).toBe(0);
  });
});
