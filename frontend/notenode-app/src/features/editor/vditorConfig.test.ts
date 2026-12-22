import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { EDITOR_CONTAINER_IDS, editorContainerId, editorTheme } from './vditorConfig';
import {
  desktopToolbar,
  desktopToolbarForWidth,
  mobileToolbar,
  narrowDesktopToolbar,
  TOOLBAR_FULL_MIN_CONTAINER_WIDTH,
  toolbarIsWide,
} from './editorToolbar';
import type { VditorToolbarHandlers } from './editorToolbarEntries';
import {
  isImageUpload,
  markdownLinkFor,
  parseUploadResponse,
  uploadFailure,
  uploadSuccess,
  UPLOAD_ACCEPT,
  UPLOAD_FIELD_NAME,
  UPLOAD_MAX_BYTES,
  UPLOAD_MULTIPLE,
  UPLOAD_URL,
  type UploadResult,
} from './editorUpload';
// Vite `?raw` imports (the `src/api/client.test.ts` pattern; no `node:fs` — no @types/node): "the two
// duplicated toolbar arrays became ONE file" is a claim about source text, so the text IS the evidence.
/* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): `vditorConfig.ts` split into the
   bars (`./editorToolbar.ts`), the pieces every bar is built from (`./editorToolbarEntries.ts`) and the upload
   hooks (`./editorUpload.ts`); the glyph needles below read the file that owns the glyphs now. 0 claim moved and
   0 count softened. */
import editorToolbarEntriesSource from './editorToolbarEntries?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now

/*
 * P4.6 — why this test exists.
 *
 * The defect (`MASTER_PLAN.md` §8.1): the two toolbar arrays existed TWICE in `Browse.vue`, ~120 lines of
 * inline SVG each, each carrying its own copy of the same two glyphs. `P4.6` put both lists here and made the
 * handlers PARAMETERS instead of closures over a view (docs/P4-PLAN.md §E.1 `P4.6` row; §B "tests" row: "each
 * PR adds a unit test for whatever became pure").
 *
 * No gate sees this move: typecheck, lint, build, format:check and the backend capture pair all stay green if
 * the `save` button loses its glyph, a `'|'` separator is dropped, the mobile groups are cut in the wrong
 * place, a `tip` changes wording or `click()` stops reaching the view — §C of the plan forbids exactly that
 * silent change. So both lists are pinned here AS DATA, in order, with their separators, their sub-toolbars
 * and their SVG strings measured.
 *
 * The rung (gotcha **G46**): this file proves what the two toolbars CONTAIN and that a `click()` reaches the
 * handler it was handed. It does not prove what Vditor RENDERS from them — that rung is the browser check, which
 * `docs/P4.6`'s ask to the user covers before this step is committed.
 */

/** `Notify.create` is NOT a function in the build `quasar` resolves to from a node test — the named export
 *  exists, its methods do not. `uploadSuccess` calls it, so the module is mocked and the two Notify calls
 *  become observable data. */
const notifyCreate = vi.hoisted(() => vi.fn());

vi.mock('quasar', () => ({ Notify: { create: notifyCreate } }));

interface ToolbarEntry {
  name: string;
  hotkey?: string;
  tip?: string;
  tipPosition?: string;
  className?: string;
  icon?: string;
  toolbar?: string[];
  click?: () => void;
}

/** The handlers the view hands in (the same set `useMarkdownEditor.ts` builds from its own refs). */
const makeHandlers = () => {
  const calls: string[] = [];

  const handlers: VditorToolbarHandlers = {
    onSave: () => calls.push('save'),
    onShowAttachments: () => calls.push('attachments'),
    // 2026-12-19 (the transfer toolbar-button act): the third handler the interface now carries.
    onTransferToAssistant: () => calls.push('transfer'),
  };

  return { calls, handlers };
};

const entries = (toolbar: unknown[]): ToolbarEntry[] =>
  toolbar.filter((item): item is ToolbarEntry => typeof item === 'object' && item !== null);

const entryNamed = (toolbar: unknown[], name: string): ToolbarEntry[] =>
  entries(toolbar).filter((entry) => entry.name === name);

const separators = (toolbar: unknown[]): string[] => toolbar.filter((item) => item === '|') as string[];

/** The toolbar as Vditor sees it: a `'|'`, or the `name` of an entry, in order. */
const shape = (toolbar: unknown[]): string[] =>
  toolbar.map((item) => (typeof item === 'string' ? item : (item as ToolbarEntry).name));

/** G48: `?raw` source text is counted with `split`, never with `new RegExp` — a literal carrying `$` `(` `)`
 *  matches nothing and every count then reads 0. */
const count = (source: string, needle: string) => source.split(needle).length - 1;

beforeEach(() => {
  notifyCreate.mockClear();
  // The upload callbacks log the way `Browse.vue` logged (that copy is pinned below, not deleted). Kept quiet.
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the desktop toolbar (Browse.vue built it inside onMounted, P4.6 moved it here)', () => {
  const { handlers } = makeHandlers();
  const toolbar: unknown[] = desktopToolbar(handlers);

  it('is the same list in the same order: three buttons, six separators, the inline groups, one `more` (RE-POINTED 2026-12-19 BY THE TRANSFER TOOLBAR-BUTTON ACT: the `transfer-to-assistant` entry joined after `sponsor`, 33 items -> 34)', () => {
    expect(shape(toolbar)).toEqual([
      'save',
      'upload',
      'sponsor',
      'transfer-to-assistant', // 2026-12-19: the third custom button, beside the two it shares `right` with
      '|',
      'emoji',
      'headings',
      'bold',
      'italic',
      'strike',
      'link',
      '|',
      'list',
      'ordered-list',
      'check',
      'outdent',
      'indent',
      '|',
      'quote',
      'line',
      'code',
      'inline-code',
      'insert-before',
      'insert-after',
      '|',
      'record',
      'table',
      '|',
      'undo',
      'redo',
      '|',
      'fullscreen',
      'edit-mode',
      'more',
    ]);
    expect(separators(toolbar)).toEqual(['|', '|', '|', '|', '|', '|']);
    expect(entryNamed(toolbar, 'more')).toHaveLength(1);
  });

  it('keeps the two shared entries verbatim: hotkey, name, tipPosition, tip, className', () => {
    const save = entryNamed(toolbar, 'save')[0]!;
    const attachments = entryNamed(toolbar, 'sponsor')[0]!;

    expect(save).toMatchObject({ hotkey: '', name: 'save', tipPosition: 's', tip: 'Save', className: 'right' });
    expect(attachments).toMatchObject({
      hotkey: '',
      name: 'sponsor',
      tipPosition: 's',
      tip: 'List Attachments',
      className: 'right',
    });
  });

  it('the `save` click calls the handler it was handed — it is no longer a closure over Browse.vue', () => {
    const { calls, handlers: h } = makeHandlers();

    entryNamed(desktopToolbar(h), 'save')[0]!.click!();

    expect(calls).toEqual(['save']);
  });

  /* 2026-12-19 (the transfer toolbar-button act): the THIRD custom entry, pinned as data on the same rung as
     `save` and `sponsor`. A name Vditor does not know goes to its `Custom` renderer
     (`ts/toolbar/index.ts:175-177`, which binds `click`); the CLICK goes to `handlers.onTransferToAssistant`,
     whose body — one function in `./useMarkdownEditor.ts`, shared with the `Ctrl+Shift+K` chord — is pinned in
     `./useMarkdownEditor.test.ts`. */
  it('the transfer entry is the third custom button: name, tip, `right`, plain-ASCII glyph, and a click that reaches the handler', () => {
    const transfer = entryNamed(toolbar, 'transfer-to-assistant');

    expect(transfer, 'exactly one transfer button on the desktop bar').toHaveLength(1);
    expect(transfer[0]).toMatchObject({
      hotkey: '',
      name: 'transfer-to-assistant',
      tipPosition: 's',
      tip: 'Send selection to assistant',
      className: 'right',
    });
    // the glyph: a small inline `AI` text glyph, not one of the four Browse.vue glyphs whose lengths are measured below
    expect(transfer[0]!.icon!.startsWith('<svg')).toBe(true);
    expect(transfer[0]!.icon!.endsWith('</svg>')).toBe(true);
    expect(transfer[0]!.icon!.includes('>AI</text>')).toBe(true);

    const { calls, handlers: h } = makeHandlers();

    entryNamed(desktopToolbar(h), 'transfer-to-assistant')[0]!.click!();

    expect(calls).toEqual(['transfer']);
  });

  it('the "List Attachments" click asks the view for the dialog (P4.7 owns that dialog, not this file)', () => {
    const { calls, handlers: h } = makeHandlers();

    entryNamed(desktopToolbar(h), 'sponsor')[0]!.click!();

    expect(calls).toEqual(['attachments']);
  });

  /* ASK 56 "(a)" (2026-11-05): `info` is dropped from BOTH note-editor bars in `vditorConfig.ts` (RE-POINTED
     2026-12-22 BY THE THIRD SPLIT: both bars live in `./editorToolbar.ts` now); ASK 57 "(a)",
     ruled the same day, dropped it from the third bar — the history panel's (`useHistoryPreview.ts`, named in
     docs/P7-PLAN.md section 28) — so today no bar carries it. The reason is measured, not assumed: Vditor's own
     Info dialog bakes `<img src="https://unpkg.com/vditor/dist/images/logo.png">`
     (`node_modules/vditor/src/ts/toolbar/Info.ts:15`) and that literal is NOT reachable through the `cdn` option,
     so it is the one vendored asset `scripts/cdn-audit.py` counts as still fetched from an outside host while
     this app serves the same 2,050 B file. Dropping the item removes every click path this app offers to it. */
  it('the `more` group holds the eight items it holds since `ASK 56` drops `info`, and no custom glyph of its own', () => {
    const more = entryNamed(toolbar, 'more')[0]!;

    expect(more.toolbar).toEqual([
      'both',
      'code-theme',
      'content-theme',
      'export',
      'outline',
      'preview',
      'devtools',
      'help',
    ]);
    expect(more.icon).toBeUndefined();
  });
});

describe('the mobile toolbar (the second array, now built from the same two entries)', () => {
  const { handlers } = makeHandlers();
  const toolbar: unknown[] = mobileToolbar(handlers);

  it('starts with the same three buttons and carries NO `|` separator (RE-POINTED 2026-12-19: the transfer button joins as the FOURTH button, so the mobile bar reaches it too -- the first three are UNMOVED)', () => {
    expect(shape(toolbar).slice(0, 3)).toEqual(['save', 'upload', 'sponsor']);
    expect(shape(toolbar)[3]).toBe('transfer-to-assistant');
    expect(separators(toolbar)).toEqual([]);
    expect(entryNamed(toolbar, 'save')[0]).toMatchObject({ tip: 'Save', className: 'right', hotkey: '' });
    expect(entryNamed(toolbar, 'sponsor')[0]).toMatchObject({ tip: 'List Attachments', className: 'right' });
  });

  it("is THREE `more` groups: two with their own glyphs, the last with Vditor's default one", () => {
    const groups = entryNamed(toolbar, 'more');

    expect(groups).toHaveLength(3);
    expect(groups[0]!.icon).toHaveLength(629);
    expect(groups[1]!.icon).toHaveLength(632);
    expect(groups[2]!.icon).toBeUndefined();
    expect(groups[0]!.toolbar).toHaveLength(9);
    expect(groups[1]!.toolbar).toHaveLength(12);
    expect(groups[2]!.toolbar).toHaveLength(10);
  });

  it('splits the desktop list without losing or duplicating one item', () => {
    const desktop: unknown[] = desktopToolbar(handlers);
    // Everything the desktop bar renders as a plain string except the shared `upload` button (the save and
    // attachments buttons are entries, not strings).
    const desktopItems = desktop
      .filter((item) => typeof item === 'string' && item !== 'upload' && item !== '|')
      .map((item) => item as string);
    const desktopMore = entryNamed(desktop, 'more')[0]!.toolbar!;
    const expected = [...desktopItems, ...desktopMore].sort();

    const mobileItems = entryNamed(toolbar, 'more').flatMap((group) => group.toolbar ?? []);

    expect(new Set(mobileItems).size).toBe(mobileItems.length);
    expect(mobileItems.filter((item) => item === 'upload')).toEqual([]);
    expect(mobileItems.slice().sort()).toEqual(expected);
    expect(expected).toHaveLength(31);
  });

  it('the third group repeats what the desktop bar renders inline plus its own `more` items, in that order', () => {
    expect(entryNamed(toolbar, 'more')[2]!.toolbar).toEqual([
      'fullscreen',
      'edit-mode',
      'both',
      'code-theme',
      'content-theme',
      'export',
      'outline',
      'preview',
      'devtools',
      'help',
    ]);
  });
});

describe('THE NARROW-COLUMN DESKTOP BAR (2026-12-20, the owner-ordered iPad fix, option 2)', () => {
  const { handlers } = makeHandlers();
  const narrow: unknown[] = narrowDesktopToolbar(handlers);
  const full: unknown[] = desktopToolbar(handlers);

  /* WHAT THIS BLOCK CAN PROVE IN A `node` RUN and what it cannot: the LISTS are data, so their shape, their order and
     their coverage are pinned here; the ROWS they draw are pixels, read live
     (`/c/msys64/Downloads/nn_ipadfix_20261220/`): a 25 px vendor icon and a 1 px separator under the vendor's own
     float rule (`node_modules/vditor/dist/index.css:388-390`), 8 items per line in a 260 px box, 15 in a 416 px
     box, 16 in 456, 17 in 516 -- which is where the 460 below comes from. */
  it('the threshold is one named number, and the decision is that number read once', () => {
    expect(TOOLBAR_FULL_MIN_CONTAINER_WIDTH).toBe(460);
    // 0 measured, a hidden container, a `node` run: the NARROW bar is the safe answer.
    expect(toolbarIsWide(0)).toBe(false);
    expect(toolbarIsWide(260)).toBe(false);
    expect(toolbarIsWide(416)).toBe(false); // measured: the full bar needs 3 lines here
    expect(toolbarIsWide(459)).toBe(false);
    expect(toolbarIsWide(460)).toBe(true); // measured: 456 already lands the full bar on 2 lines
    expect(toolbarIsWide(688)).toBe(true);
  });

  it('desktopToolbarForWidth hands the FULL list at the threshold and the NARROW one under it', () => {
    expect(shape(desktopToolbarForWidth(handlers, 706))).toEqual(shape(full));
    expect(shape(desktopToolbarForWidth(handlers, 460))).toEqual(shape(full));
    expect(shape(desktopToolbarForWidth(handlers, 278))).toEqual(shape(narrow));
    expect(shape(desktopToolbarForWidth(handlers, 0))).toEqual(shape(narrow));
  });

  it('the narrow bar is FOURTEEN items, in this order, and it carries NO `|` separator at all', () => {
    // 14 items measure 2 lines in a 260 px box (8 per line) and ONE line from 376 px up: the 4-line bar the owner
    // reported at 1024 with the assistant open is gone at that width.
    expect(shape(narrow)).toEqual([
      'save',
      'upload',
      'sponsor',
      'transfer-to-assistant',
      'bold',
      'italic',
      'link',
      'list',
      'code',
      'table',
      'undo',
      'redo',
      'more',
      'more',
    ]);
    expect(narrow).toHaveLength(14);
    expect(separators(narrow)).toEqual([]);
    // The three custom buttons keep their wiring on the same entries the full bar uses.
    expect(entryNamed(narrow, 'save')[0]).toMatchObject({ tip: 'Save', className: 'right', hotkey: '' });
    expect(entryNamed(narrow, 'sponsor')[0]).toMatchObject({ tip: 'List Attachments', className: 'right' });
    const clicks: string[] = [];
    const h = {
      ...makeHandlers().handlers,
      onSave: () => clicks.push('save'),
      onTransferToAssistant: () => clicks.push('transfer'),
    };
    const built = narrowDesktopToolbar(h);
    entryNamed(built, 'save')[0]!.click!();
    entryNamed(built, 'transfer-to-assistant')[0]!.click!();
    expect(clicks).toEqual(['save', 'transfer']);
  });

  it('it folds the rest into TWO `more` groups, on the idiom the mobile bar already uses', () => {
    const groups = entryNamed(narrow, 'more');
    expect(groups).toHaveLength(2);
    // 0 glyph of its own on either group: Vditor's default `more` icon stands, as it does on the desktop bar.
    expect(groups[0]!.icon).toBeUndefined();
    expect(groups[1]!.icon).toBeUndefined();
    expect(groups[0]!.toolbar).toHaveLength(13); // the folded text and block items
    expect(groups[1]!.toolbar).toHaveLength(10); // the folded view items + the eight the full bar already keeps here
    expect(groups[1]!.toolbar).toEqual([
      'fullscreen',
      'edit-mode',
      'both',
      'code-theme',
      'content-theme',
      'export',
      'outline',
      'preview',
      'devtools',
      'help',
    ]);
    // The `info` refusal of ASK 56 (2026-11-05) carries over: 0 `info` entry in either group.
    expect(groups.flatMap((g) => g.toolbar ?? []).filter((item) => item === 'info')).toEqual([]);
  });

  it("nothing is lost and nothing is invented: narrow inline + narrow folded is EXACTLY the full bar's item set", () => {
    const itemSet = (toolbar: unknown[]) =>
      new Set(
        toolbar
          .filter((item) => (typeof item === 'string' && item !== '|') || typeof item === 'object')
          .flatMap((item) =>
            typeof item === 'string'
              ? [item]
              : [(item as { name: string }).name, ...((item as { toolbar?: string[] }).toolbar ?? [])],
          ),
      );
    const narrowNames = [...itemSet(narrow)];
    const fullNames = [...itemSet(full)];
    expect(narrowNames.sort()).toEqual(fullNames.sort());
    // ...and the narrow bar holds 0 duplicate of its own: the full bar's 34 names, each counted once.
    expect(narrowNames.length).toBe(new Set(narrowNames).size);
  });

  it('the mobile bar is UNMOVED by this act: 0 width question is asked below 1024', () => {
    const mobile: unknown[] = mobileToolbar(handlers);
    expect(shape(mobile)).toEqual(['save', 'upload', 'sponsor', 'transfer-to-assistant', 'more', 'more', 'more']);
    expect(separators(mobile)).toEqual([]);
  });
});

describe('the inline SVG glyphs (§8.1: the two arrays each carried their own copy)', () => {
  const desktop: unknown[] = desktopToolbar(makeHandlers().handlers);
  const mobile: unknown[] = mobileToolbar(makeHandlers().handlers);

  it('desktop and mobile share the SAME save glyph and the SAME attachments glyph', () => {
    const saveDesktop = entryNamed(desktop, 'save')[0]!.icon!;
    const saveMobile = entryNamed(mobile, 'save')[0]!.icon!;
    const attachDesktop = entryNamed(desktop, 'sponsor')[0]!.icon!;
    const attachMobile = entryNamed(mobile, 'sponsor')[0]!.icon!;

    expect(saveMobile).toBe(saveDesktop);
    expect(attachMobile).toBe(attachDesktop);
  });

  it('measures the four glyphs at the lengths they had in Browse.vue (measured, never retyped)', () => {
    const glyphs = [
      entryNamed(desktop, 'save')[0]!.icon!,
      entryNamed(desktop, 'sponsor')[0]!.icon!,
      entryNamed(mobile, 'more')[0]!.icon!,
      entryNamed(mobile, 'more')[1]!.icon!,
    ];

    /* MEASURED, not typed in: the splice proof (logs/p46_verify_glyphs.mjs) compares these four strings
       byte-for-byte against `Browse.vue` as it was before the cut and finds each verbatim there — the save
       glyph twice, the attachments glyph twice (the duplication §8.1 counts), the two mobile glyphs once each.
       These are CONTENT lengths; the quoted source literals are 2 chars longer (368 / 2267 / 631 / 634). */
    expect(glyphs.map((glyph) => glyph.length)).toEqual([366, 2265, 629, 632]);
    for (const glyph of glyphs) {
      expect(glyph.startsWith('<svg')).toBe(true);
      expect(glyph.endsWith('</svg>')).toBe(true);
      // not a concatenation, not re-escaped: one string literal carrying its own xmlns
      expect(glyph.split('www.w3.org/2000/svg').length - 1).toBe(1);
    }
    expect(new Set(glyphs).size).toBe(4);
  });

  it('each glyph is declared ONCE in the file that now owns them, and Browse.vue owns none (RE-POINTED 2026-12-19 BY THE TRANSFER TOOLBAR-BUTTON ACT: `TRANSFER_ICON_SVG` joined the loop, and the `<svg>` count 4 -> 5)', () => {
    for (const name of [
      'SAVE_ICON_SVG',
      'ATTACHMENTS_ICON_SVG',
      'MOBILE_TEXT_ICON_SVG',
      'MOBILE_BLOCK_ICON_SVG',
      'TRANSFER_ICON_SVG',
    ]) {
      expect(count(editorToolbarEntriesSource, `const ${name} =`), name).toBe(1);
    }
    expect(count(editorToolbarEntriesSource, '<svg')).toBe(5);
    expect(count(browseSource, '<svg')).toBe(0);
  });
});

describe("which container and which theme a build uses (P4.fix-2's two containers, D-3)", () => {
  it('maps the active layout flag onto the id each layout renders', () => {
    expect(EDITOR_CONTAINER_IDS).toEqual({ desktop: 'vditor', mobile: 'vditorMobile' });
    expect(editorContainerId(false)).toBe('vditor');
    expect(editorContainerId(true)).toBe('vditorMobile');
  });

  it('maps the day/night flag onto a vditor theme', () => {
    expect(editorTheme(false)).toBe('classic');
    expect(editorTheme(true)).toBe('dark');
  });
});

describe('the upload hooks (the `success` callback §E.1 names)', () => {
  it('keeps the four upload option values exactly as Browse.vue wrote them', () => {
    // `/api` stays part of this literal: Vditor posts this upload ITSELF, not through src/api/client.ts
    // (gotcha G44 — the prefix is Vite proxy's, and `scripts/shapes.sh` never probes this path).
    expect(UPLOAD_URL).toBe('/api/attachments/upload');
    expect(UPLOAD_FIELD_NAME).toBe('file');
    expect(UPLOAD_MULTIPLE).toBe(false);
    expect(UPLOAD_MAX_BYTES).toBe(1000 * 1024 * 1024);
  });

  it('keeps the `accept` list verbatim', () => {
    expect(UPLOAD_ACCEPT).toBe(
      'image/*,application/pdf,application/msword,' +
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document,' +
        'application/vnd.ms-excel,' +
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,' +
        'audio/*,video/*',
    );
  });

  it('parseUploadResponse: a JSON string, an answer that is already an object, an answer that is neither', () => {
    const parsed = { filename: 'a.png', mimeType: 'image/png', sha256Signature: 'abc', isDuplicated: false };

    expect(parseUploadResponse(JSON.stringify(parsed))).toEqual(parsed);

    // the `Browse.vue` fallback, kept: an object answer is used without parsing
    expect(parseUploadResponse(parsed)).toBe(parsed);

    expect(() => parseUploadResponse('not a body')).toThrow();
  });

  it('isImageUpload decides image link vs plain link, including a missing mimeType', () => {
    expect(isImageUpload({ filename: 'a.png', mimeType: 'image/png' } as UploadResult)).toBe(true);
    expect(isImageUpload({ filename: 'a.pdf', mimeType: 'application/pdf' } as UploadResult)).toBe(false);
    expect(isImageUpload({ filename: 'a.bin' } as UploadResult)).toBe(false);
  });

  it('markdownLinkFor writes the Markdown the editor receives — an image with the `!` prefix, the rest without', () => {
    expect(
      markdownLinkFor({ filename: 'cat.png', mimeType: 'image/png', sha256Signature: 'sha-1' } as UploadResult),
    ).toBe('![cat.png](/api/attachments/download/sha-1)');
    expect(
      markdownLinkFor({ filename: 'doc.pdf', mimeType: 'application/pdf', sha256Signature: 'sha-2' } as UploadResult),
    ).toBe('[doc.pdf](/api/attachments/download/sha-2)');
  });

  it('uploadSuccess inserts the link and fires the positive Notify, duplicated copy or not', () => {
    const inserted: string[] = [];
    const success = uploadSuccess((markdown) => inserted.push(markdown));

    success(
      undefined as unknown as HTMLPreElement,
      JSON.stringify({ filename: 'cat.png', mimeType: 'image/png', sha256Signature: 'sha-1' }),
    );

    expect(inserted).toEqual(['![cat.png](/api/attachments/download/sha-1)']);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]![0]).toMatchObject({
      type: 'positive',
      message: 'Upload saved successfully!',
    });

    notifyCreate.mockClear();
    inserted.length = 0;
    success(
      undefined as unknown as HTMLPreElement,
      JSON.stringify({
        filename: 'doc.pdf',
        mimeType: 'application/pdf',
        sha256Signature: 'sha-2',
        isDuplicated: true,
      }),
    );

    expect(inserted).toEqual(['[doc.pdf](/api/attachments/download/sha-2)']);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]![0]).toMatchObject({
      type: 'positive',
      message: 'File already exists, using existing entry',
    });
  });

  it('uploadSuccess inserts the SAME way for an image and for a non-image (the original had two branches)', () => {
    const inserted: string[] = [];
    const success = uploadSuccess((markdown) => inserted.push(markdown));

    success(
      undefined as unknown as HTMLPreElement,
      JSON.stringify({ filename: 'a.png', mimeType: 'image/png', sha256Signature: 'x' }),
    );
    success(
      undefined as unknown as HTMLPreElement,
      JSON.stringify({ filename: 'b.txt', mimeType: 'text/plain', sha256Signature: 'y' }),
    );

    expect(inserted).toEqual(['![a.png](/api/attachments/download/x)', '[b.txt](/api/attachments/download/y)']);
  });

  it('a body it cannot parse is caught and logged, and nothing is inserted and no toast fires', () => {
    const inserted: string[] = [];
    const success = uploadSuccess((markdown) => inserted.push(markdown));

    expect(() => success(undefined as unknown as HTMLPreElement, 'not a body')).not.toThrow();

    expect(inserted).toEqual([]);
    expect(notifyCreate).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith('Invalid response from upload API:', 'not a body', expect.any(Error));
  });

  it('uploadFailure logs and stays a no-op for Vditor (verbatim)', () => {
    expect(() => uploadFailure('network down')).not.toThrow();
    expect(console.error).toHaveBeenCalledWith('Upload failed:', 'network down');
  });
});
