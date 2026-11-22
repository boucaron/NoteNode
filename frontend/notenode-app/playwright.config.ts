import { defineConfig, devices } from '@playwright/test';

/**
 * P6 row 6 option (c) -- stage A of `docs/P6-E2E-PLAN.md`, the harness the owner opened with his word
 * "Start the job" on 2026-11-10.
 *
 * WHAT THIS IS: the config of the browser-flow harness `MASTER_PLAN` sec 10's `P6.5` names ("Playwright for 3
 * golden paths") and sec 16's KPI row counts ("+ 3 Playwright flows"). Stage A carries the plumbing and TWO
 * no-login, no-write assertions only. It owns no login, no credential, no storage state and no database write:
 * those are stages B, C and D and each is the owner's word.
 *
 * WHY THERE IS NO `webServer` BLOCK, in the file rather than in a chat: starting vite is the owner's act. This
 * harness drives the dev server he already runs (`scripts/stack.sh status` names the vite pid at every stop) and
 * it does not start one. If vite is down the run FAILS and says so, which is the honest answer; a `webServer`
 * block would launch a second dev server behind his back.
 *
 * WHY `channel: 'chrome'`: this machine already owns Chrome
 * (`C:/Program Files/Google/Chrome/Application/chrome.exe`, measured at this stop) and `~/AppData/Local/ms-playwright`
 * holds 0 entries, so the channel form needs 0 browser download. Choosing Playwright's own Chromium instead is
 * `npx playwright install chromium`, and a download is its own fetch and its own ask.
 *
 * WHY A SECOND PROJECT NAMED `firefox-installed` (21 Nov 2026, the owner's words VERBATIM "Open a firefox if you
 * want, don't touch my chrome" then "Yes do it"): his own Chrome is out of this hand's reach, and
 * `~/AppData/Local/ms-playwright` still holds 0 browser build today, so the same branded-channel trick pointed at
 * his own Firefox 160 (`C:/Program Files/Mozilla Firefox/firefox.exe`, measured) is the one shape that runs this
 * harness with 0 Chrome process and 0 download. Playwright 1.65.1 spells that channel `moz-firefox`, and it
 * REFUSES `--browser` outright when the config defines projects ("Cannot use --browser option when configuration
 * file defines projects"), so the browser choice has to live in a project block rather than on a command line.
 * The `chrome-installed` block below stands exactly as committed and 0 line of it moved; one run picks one
 * project: `npm run test:e2e -- --project=firefox-installed` or `--project=chrome-installed`.
 *
 * WHY A THIRD PROJECT NAMED `chromium-bundled` (21 Nov 2026, after the Firefox run of the 26 answered 9 passed /
 * 11 failed / 6 not run in 7.9 m and two of its rows died as "worker process exited unexpectedly"): his word put his
 * own Chrome out of this hand's reach, and Playwright 1.65.1 answers a BRANDED Firefox through BiDi, which this
 * harness's own rows (its `waitForResponse` waits, its `blob NO-HOST` resource-set reading at
 * `e2e/richBlocks.spec.ts:182`) were never written against. `npx playwright install chromium` ran at his word "Fix
 * and rerun the end to end test" and landed `chromium-1255` plus `chromium_headless_shell-1255` in
 * `~/AppData/Local/ms-playwright`, so this project asks 0 channel and gets Playwright's OWN Chromium -- the same
 * engine family every baseline of this harness was measured on, in a copy of its own, and 0 byte of his Chrome is
 * read or launched by it.
 *
 * WHY `workers: 1` AND `retries: 0`: one writer against one live stack (postgres - silo - keycloak - backend -
 * vite). A parallel or retrying run against a real database turns a real defect into a flake that passed on the
 * second try, which is worse than a red run.
 *
 * WHY `trace: 'off'` AND `video: 'off'`: a trace or a video would carry the owner's session -- headers, cookies,
 * the cookies this repository never reads. A screenshot on failure is enough to read a red run.
 *
 * WHY NO `127.0.0.1:9224` ANYWHERE IN THIS FILE: that is the owner's Firefox debug door (pid named at every
 * stop), owned by nothing in this repository. This harness launches its own browser instance and never joins his.
 *
 * WHAT IS NOT HERE: no `webServer`, no storage state, no `E2E_USER` / `E2E_PASSWORD` read, no project for a
 * signed-in flow, no `globalSetup` that logs anything in. Stage B adds them on his word, not before it.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  timeout: 30_000,
  expect: {
    // The app answers its own XHR in milliseconds; 5 s is the honest ceiling for one assertion on a
    // local stack, and a longer number only hides a slow response instead of naming it.
    timeout: 5_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chrome-installed',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
      },
    },
    {
      name: 'firefox-installed',
      // WHY THIS PROJECT CARRIES ITS OWN `timeout` (added 22 Nov 2026 on the owner's word VERBATIM
      //   "Fix all the issues, it is odd"). Measured the same session, the same stack, the same 27 rows:
      //   `chromium-bundled` 27 passed / 0 failed in 55.4 s (`/c/msys64/tmp/p8_r1967_chromium_run.txt`) while
      //   `firefox-installed` answered 16 passed / 11 failed in 12.0 m (`/c/msys64/tmp/p8_r1966_firefox_run.txt`),
      //   7 of the 11 being `page.waitForResponse: Test timeout of 30000ms exceeded`. Two of those rows were then
      //   re-taken ALONE with `--timeout=90000` and both went GREEN: "the same session answers a second visit"
      //   1 passed in 42.0 s (`p8_r1970_ff_single_auth.txt`) and "a scratch folder is created, delete-marked"
      //   1 passed in 47.2 s (`p8_r1971_ff_single_treecrud.txt`). The rows are not broken and 0 assertion was
      //   weakened: the branded `moz-firefox` BiDi engine needs more wall-clock than this file's 30 s, so the
      //   wall moves for THIS project only and the two Chrome halves keep 30_000 untouched.
      //   The slowness itself stays a named finding: a row Chromium finishes in about 2 s needs 40-47 s here.
      timeout: 120_000,
      use: {
        ...devices['Desktop Firefox'],
        browserName: 'firefox',
        channel: 'moz-firefox',
      },
    },
    {
      name: 'chromium-bundled',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});
