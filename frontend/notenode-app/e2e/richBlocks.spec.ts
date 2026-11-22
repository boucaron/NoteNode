import { expect, test, type Page } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import { openSignedIn } from './helpers/scratch';

/**
 * P6 row 6 option (c) -- STEP 21 OF THE 22-STEP MANUAL WALK (`docs/baseline/smoke-ui.md` row 21: "Rich blocks |
 * ```math (KaTeX), ```mermaid, ```graphviz, ```java all render in preview mode"), opened by `ASK 137` and the owner's
 * word verbatim **"yes"** (2026-11-11). It is the last row of the walk that this harness can walk while writing **0 row**
 * to the owner's database: the four blocks are put into the editor's UNSAVED text, 0 `Save` is pressed, and the census at
 * the end of this test says so in code.
 *
 * WHAT WAS MEASURED BEFORE ANY LINE OF THIS FILE WAS WRITTEN -- three measure-only probes in scratch
 * (`C:/msys64/tmp/p8_r1110_richblocks_probe.cjs`, `..._probe2.cjs`, `..._probe3.cjs`; outputs
 * `p8_r1110_probe_type.txt`, `p8_r1110_probe_insert.txt`, `p8_r1110_probe_out2.txt`, `p8_r1110_probe_out3.txt`).
 *
 * 1. HOW THE BLOCKS GET IN MATTERS, AND ONE ROUTE DOES NOT WORK. Pressing the characters one at a time
 *    (`page.keyboard.type`, 15 ms apart) leaves the fences **mangled**: the editor answers `'' 'mermaidgraphTD;A-->B;'' '`
 *    -- three backticks become typographic quotes -- and the Preview then paints **0** mermaid block, **0** graphviz block,
 *    **0** highlighted block and 0 `<pre>` (`p8_r1110_probe_type.txt`); only the math rendered (`katex 1`). One
 *    `page.keyboard.insertText` of the same text -- the shape a paste takes -- lands whole, and the Preview then answers
 *    `katex 1`, `katex-display 1`, `language-mermaid` 1 holding **1 `<svg>`**, `language-graphviz` 1 holding **1 `<svg>`**,
 *    `pre > code.hljs` 1 with **9** token spans, panel `936 x 649`. **This file uses the route that works and 0 conclusion
 *    is drawn about what a human typing at human speed gets** -- that is a question for the owner's own eye, not for this
 *    harness to guess at.
 * 2. THE RENDER IS ASKED FROM THE APP'S OWN ORIGIN. The census names every scheme + host the page asked for:
 *    **`http localhost:5173` x203 and `blob` (no host) x1** -- 0 host outside this machine -- re-measured word for word
 *    by `C:/msys64/tmp/p8_r1111_blob_read_probe.cjs`, whose one odd URL is `blob:http://localhost:5173/<uuid>`; and the lazy assets all
 *    answer 200 from `/vditor/dist/js/`: `i18n`, `lute`, `icons`, `highlight.js`, `katex`, **`graphviz`**, **`mermaid`**,
 *    which is what the `cdn: '/vditor'` line in `src/features/editor/useMarkdownEditor.ts` buys. 0 request was blocked,
 *    redirected or faked here, and 0 response came back 4xx or 5xx.
 * 3. THE RENDER ITSELF, read as markup: the panel's own children are `div.vditor-preview__action` (its
 *    Desktop / Tablet / Mobile-Wechat control) and `div.vditor-reset` (the rendered Markdown), and inside that reset the
 *    app paints `div.language-mermaid` with an `<svg>` inside it, `div.language-graphviz` with an `<svg>` inside it, and a
 *    `pre > code.hljs` whose tokens are `<span>`s.
 *
 * WHAT THIS FILE DOES NOT CLAIM. 0 claim that the four blocks are usable, correct or safe -- only that the app renders
 * them. 0 `<img>` is asserted (row 15's render is asserted in `e2e/uploadInsert.spec.ts`, and IR mode keeps source text).
 * 0 claim about the editor's inline rendering of these blocks, which is a different question from "preview mode".
 */

test.use(SIGNED_IN_USE);

/** The three backticks a fence is made of, spelled once. A quoted string and not a template literal: a template literal
 *  inside a file whose whole subject is backticks is how a test gets written wrong. */
const FENCE = '```';

/** The four blocks `docs/baseline/smoke-ui.md` row 21 names, as the Markdown the app is asked to render. */
const SAMPLE = [
  '',
  '$$E = mc^2$$',
  '',
  FENCE + 'mermaid',
  'graph TD; A-->B;',
  FENCE,
  '',
  FENCE + 'graphviz',
  'digraph G { A -> B }',
  FENCE,
  '',
  FENCE + 'java',
  'public class Hello { public static void main(String[] args) { System.out.println("hi"); } }',
  FENCE,
  '',
].join('\n');

/** THE WRITE CENSUS, same shape as `./uiRead.spec.ts`'s: method and PATH only -- 0 query, 0 body, 0 header, 0 cookie. */
function writeCensus(page: Page): string[] {
  const writes: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      writes.push(`${request.method()} ${(request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '')}`);
    }
  });

  return writes;
}

/** THE HOST CENSUS, asked the way this file has to ask it: a regex over the request URL, because the e2e project
 *  (`tsconfig.node.json`, `lib: ["ES2023"]`) types **0 DOM and 0 Node global** -- no `URL`, no `document` -- the same
 *  wall that refused `URL` at the step-16 commit and `HTMLImageElement` at the step-15 commit. Returns the scheme + host
 *  of every request that is NOT the app's own origin.
 *
 *  THE SCHEME AND THE HOST ARE ASKED IN TWO STEPS, AND WHY IS MEASURED, NOT INFERRED (`C:/msys64/tmp/p8_r1111_blob_read_
 *  probe.cjs`, output `p8_r1111_blob_out.txt`): the one request in this walk that is not an `http` request to the app's
 *  own origin is a **`blob:` URL** -- `blob:http://localhost:5173/<uuid>` -- and a `blob:` URL carries **`://` nowhere
 *  near its scheme**, so a single match of `/^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)/` never fires on it and calls it
 *  `no-scheme`. A scheme is read first from `/^([a-z][a-z0-9+.-]*):/` (a `:` is enough) and the host is read only from
 *  the `://` form, which is the way `new URL()` itself reads it -- that probe reports protocol `blob:` with 0 host, and
 *  this helper now answers the same two numbers: `blob` and 0 host.
 *
 *  WHAT IT ANSWERS SINCE 22 Nov 2026, and it is the Firefox half of this row, said in the file rather than in a run:
 *  the census counts its OWN origin beside the off-machine words, because the two engines answer this walk 0 the same
 *  way about the one off-machine entry. Measured on this exact walk in both engines
 *  (`C:/msys64/tmp/p8_r1992_richblocks_census_probe.cjs`, output `p8_r1992_richblocks_census_out.txt`, 2 iteration each):
 *  Playwright's own Chromium answers **202 own-origin requests and 1 off-machine entry `blob NO-HOST`**; the branded
 *  Firefox channel answers **205 own-origin requests and 0 off-machine entry**, because it reports 0 network request for
 *  an in-page `blob:` object address at all. An empty off-machine list therefore means nothing on its own -- the count
 *  beside it is what says the census saw the walk happen, and it is the same guard `e2e/noExternalHost.spec.ts:151`
 *  already puts on its own census. */
interface HostCensus {
  ownOriginRequests: number;
  offMachine: string[];
}

function offMachineRequests(page: Page): HostCensus {
  // The census object itself is what the listener writes into, and it is the object the test reads: a number handed
  // back as a value is the count of 0 requests taken at the moment the listener was ATTACHED, which is 0 always.
  const census: HostCensus = { ownOriginRequests: 0, offMachine: [] };

  page.on('request', (request) => {
    const url = request.url();
    const schemeMatch = /^([a-z][a-z0-9+.-]*):/.exec(url);
    const hostMatch = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)/.exec(url);
    const scheme = schemeMatch ? (schemeMatch[1] ?? 'no-scheme') : 'no-scheme';
    const host = hostMatch ? (hostMatch[2] ?? '') : '';

    if (host === 'localhost:5173') {
      census.ownOriginRequests += 1;

      return;
    }

    census.offMachine.push(scheme + ' ' + (host === '' ? 'NO-HOST' : host));
  });

  return census;
}

test('the app renders math, mermaid, graphviz and java in its own Preview, asks 0 host outside this machine for it, and writes nothing', async ({
  page,
}) => {
  const writes = writeCensus(page);
  const census = offMachineRequests(page);

  await openSignedIn(page);

  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();
  await expect(editor).toContainText('Loading');

  // THE ASSET READS THE RENDER NEEDS, waited for BEFORE the text is even put in -- measured: `mermaid` (3.5 MB) and
  // `graphviz` (2.0 MB) are fetched lazily from `/vditor/dist/js/`, and the exact moment they are asked for is not
  // pinned here, so both waits are open before either route could cause them.
  const mermaidAsset = page.waitForResponse((response) => response.url().includes('/vditor/dist/js/mermaid/'));
  const graphvizAsset = page.waitForResponse((response) => response.url().includes('/vditor/dist/js/graphviz/'));

  // THE FOUR BLOCKS, put into the editor's UNSAVED text the way a paste puts text in. 0 `Save` is pressed anywhere in
  // this file, and 0 note is open, so 0 row of the owner's database is in reach.
  await editor.click();
  await page.keyboard.insertText(SAMPLE);
  await expect(editor).toContainText('graph TD');

  // THE APP'S OWN PREVIEW CONTROL -- `preview`, an item of the `more` group of `vditorConfig.ts`'s `desktopToolbar`,
  // measured 0-visible until that group is opened and 1-visible after it, with 0 word of its own to match on.
  const moreButton = page.locator('#vditor .vditor-toolbar button[data-type="more"]').first();
  const previewButton = page.locator('#vditor .vditor-toolbar button[data-type="preview"]');

  await expect(previewButton).toBeHidden();

  await moreButton.click();

  await expect(previewButton).toBeVisible();

  await previewButton.click();

  await expect((await mermaidAsset).status()).toBe(200);
  await expect((await graphvizAsset).status()).toBe(200);

  const panel = page.locator('#vditor .vditor-preview');

  await expect(panel).toBeVisible();

  // MATH (KaTeX), asserted as the markup KaTeX paints -- measured `katex 1` and `katex-display 1`.
  await expect(panel.locator('.katex')).toHaveCount(1, { timeout: 10_000 });
  await expect(panel.locator('.katex-display')).toHaveCount(1);

  // MERMAID and GRAPHVIZ, asserted as a block that holds a REAL `<svg>`, not a code sample left as text. The measured
  // markup is `div.language-mermaid` and `div.language-graphviz`, each with 1 `<svg>` inside it. The 10 s allowance is
  // for the lazy asset read named above and is not a retry: `retries: 0` stands.
  await expect(panel.locator('.language-mermaid')).toHaveCount(1, { timeout: 10_000 });
  await expect(panel.locator('.language-mermaid svg')).toHaveCount(1, { timeout: 10_000 });
  await expect(panel.locator('.language-graphviz')).toHaveCount(1, { timeout: 10_000 });
  await expect(panel.locator('.language-graphviz svg')).toHaveCount(1, { timeout: 10_000 });

  // JAVA, asserted as a highlighted code block: `code.hljs` is the class `highlight.js` puts on a block it processed,
  // and the token spans inside it are its work. Measured: 1 `pre > code.hljs` and **9** `<span>` tokens; the assertion
  // asks for MORE THAN ZERO rather than pinning 9, because a token count is the library's detail and the claim this row
  // makes is "it was highlighted".
  const javaBlock = panel.locator('pre code.hljs');

  await expect(javaBlock).toHaveCount(1, { timeout: 10_000 });

  const javaTokens = await javaBlock.locator('span').count();

  expect(javaTokens).toBeGreaterThan(0);

  // THE HOST RULE, asserted for this walk and not inherited from `e2e/noExternalHost.spec.ts`, and asserted in the one
  // shape BOTH engines answer the same way. The old shape of this line pinned the off-machine set to
  // `['blob NO-HOST']` -- measured `http localhost:5173` x203 and `blob` (no host) x1 -- and that ONE entry is a
  // Chromium witness, not a property of the walk: a `blob:` URL is an in-page object address that asks nothing of any
  // machine, but only Chromium reports it as a request (measured 22 Nov 2026 above and beside `offMachineRequests`:
  // Chromium 202 own-origin + `blob NO-HOST` x1, branded Firefox 205 own-origin + 0 off-machine entry). What 0 engine
  // may differ on is the claim this row exists to make: 0 request of this walk carries a host that is not its own
  // origin. The census count is the guard that keeps an empty off-machine list from standing for a census that saw
  // nothing -- the same guard `e2e/noExternalHost.spec.ts:151` puts on its own census, at the same number.
  const hostCarrying = census.offMachine.filter((entry) => !entry.endsWith(' NO-HOST')).sort();

  expect(
    census.ownOriginRequests,
    `this walk asked ${census.ownOriginRequests} request of its own origin`,
  ).toBeGreaterThan(50);
  expect(hostCarrying, `an off-machine request carried a host: ${hostCarrying.join(' , ')}`).toEqual([]);

  // AND 0 WRITE: 0 `Save`, 0 note open, 0 upload, 0 request that changes anything.
  expect(writes).toEqual([]);
});
