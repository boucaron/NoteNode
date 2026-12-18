import { defineConfig } from 'vitest/config';

// P4.0c - the Vitest harness, proven with a test for an existing pure util before any
// split code exists.
//
// This is a SEPARATE config on purpose: `vite.config.ts` carries the Quasar plugin with
// `sassVariables` (gotcha G28), which is load-bearing for the app build and is not needed -
// and not wanted - for unit tests of pure functions. Vitest picks this file when both exist.
// The tests target `src/**` only; nothing here starts the dev server, touches the backend or
// reads `application-dev.yaml`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    /* RE-POINTED 2026-12-18 (night-editor hljs row, option A): `useHistory.test.ts:2172-2175` measured (2026-11-06)
       that this harness reads 0 stylesheet -- Vitest's `css: false` stub answers 0 for `?raw`, `?inline`, plain
       import and glob alike. Re-taken at this stop: `?raw` now fails to resolve at all. The owner's ordered hljs
       pins need the shipped bytes of ONE file, so ONE scoped door opens here: `style.css` is the only module
       inlined and the only stylesheet css handling is switched on for. 0 other stylesheet is touched, every other
       read of 0 a stylesheet stands, and the 66-file census is untouched (0 test file added or removed). */
    /* RE-POINTED 2026-12-18 (the FOOTER SCROLLER act, the owner's ordered word "add a vertical scroller in the
       assistant panel when the footer is too long"): the door gains its SECOND file, `assistant.css`, on the same
       scoped terms -- the footer bars are CSS facts and this harness pins CSS facts as `?raw` source text (the
       `BrowseChrome.test.ts` door), with 0 mount (0 jsdom, 0 @vue/test-utils in this project, `client.test.ts`
       names why). 0 other stylesheet is inlined or read; the pins land in
       `src/features/assistant/styles/composerScroller.test.ts`; the 66-file census moves 66 -> 67, one file, by
       that act -- and `client.test.ts`'s 194-count glob excludes every `.test.ts` sibling, so it answers 194
       still, re-taken by the run itself. */
    css: { include: [/style\.css/, /assistant\.css/] },
    server: { deps: { inline: [/style\.css/, /assistant\.css/] } },
  },
});
