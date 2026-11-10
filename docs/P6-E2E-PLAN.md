# P6 row 6, option (c) -- the Playwright plan (browser flows)

Opened by the owner's word, verbatim: **"Ok write the plan in a file and start to work on it."**
Written 2026-11-10. This file is a PLAN, not work: nothing here has been installed, fetched, run or coded.

---

## 0. What this file is, and what it is not

- It is the opening plan of **one row of an already signed-off and tagged phase**: `docs/MASTER_PLAN.md` sec 10's **P6.5 Tests**, which reads "frontend: Vitest for stores/`treeOps`/`vditorConfig`; **Playwright for 3 golden paths** (login->browse->save, tree CRUD, upload+insert)", and whose KPI twin is sec 16's row **"Frontend tests | 0 | Vitest ... + 3 Playwright flows"**.
- Its history is on the record: `docs/P6-PLAN.md` section 2 **row 6** was put as `ASK 25` with four options, the owner answered **"(a)"** -- the offline half -- and **option (c) Playwright was named and NOT opened**. Row 6 stands **open**, ruled "(a)", with its one landing at that plan's section 23. This file opens that unopened half. No committed line of `docs/P6-PLAN.md` is edited here.
- **`P8` is DONE AND FINISHED** on the owner's word "ok done finished" (`docs/P8-PLAN.md` sections 90 and 94) and `v0.7.1-p8-close-out` stands annotated pointing at `e62acfe`. This row opens no new phase, closes no phase and signs off nothing.
- **The tags feature stays CLOSED**: no tag path, no tag control, no tag chip, no tag address, no tag SQL. A browser flow that happens to see a chip is a reading, not a re-opening, and this plan's first stage touches no tag surface at all.

## 1. The rules this row runs under (unchanged, carried)

Re-read before acting (G40); never inherit a number, pid, hash, sha or gate count. Stage by path, never `-A`. `.pi/` never staged and never edited. Committed text is never rewritten -- a correction is NEW text or a NEW block. No `clean`, no purge, no `git rm`, soft delete only. **A dependency fetch or an `npm i` is its own ask** -- this row cannot start without that word. No browser act, no cookie read, no login typed, without the owner's word. No `psql`, no `setup/sql`, no SQL. Nothing launched, killed or restarted -- vite is the owner's. No tag, branch, merge or push (0 remotes). ASCII only. One ask at a time. Only the owner rules, closes a row or signs anything off.

## 2. The ground, measured at this stop (every number off a command)

| Fact | Measured answer | Command |
|---|---|---|
| Playwright in the app | 0 in `package.json`, 0 in `node_modules`; the only Playwright string in the tree is the optional peer entry `@vitest/browser-playwright` at `package-lock.json:5012` and `:5032` | `grep -n playwright package.json package-lock.json` |
| Playwright browsers on disk | none -- `~/AppData/Local/ms-playwright` answers 0 entries | `ls ~/AppData/Local/ms-playwright \| wc -l` |
| Browsers the machine already owns | Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`, Edge at `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe` | `ls` on both paths |
| Global npm packages | 1: `@earendil-works/pi-coding-agent@1.5.2`. No playwright | `npm ls -g --depth=0` |
| Toolchain | node **v24.21.0**, npm **11.19.0**; free space on C: **685 G** | `node -v`, `npm -v`, `df -h /c` |
| Test harness today | `vitest.config.ts`: `environment: 'node'`, `include: ['src/**/*.test.ts']`. 65 files / 1,283 tests, no browser anywhere | `cat vitest.config.ts`, gate record |
| What tsconfig reads | `tsconfig.app.json` include: `src/**/*.ts`, `*.tsx`, `*.vue` only | `cat tsconfig.app.json` |
| Lint scope | `eslint .`, ignores `dist/**`, `node_modules/**`, `public/vditor/**`, `*.d.ts` | `eslint.config.mjs:15-20` |
| Format scope | `prettier --check .` **run inside `frontend/notenode-app`** -- repo-root `docs/` is outside it. `.prettierignore` carries `src/api/generated/**` | `package.json` scripts, `scripts/gate.sh` `run_frontend` |
| Dev server | vite pid **27952** (the owner's). `server.proxy '/api' -> VITE_BACKEND_URL` default `http://localhost:8085`, rewrite strips `/api`. **0 `preview` keys** | `vite.config.ts`, `scripts/stack.sh status` |
| Login route | Home -> Login -> backend `/check-auth?redirect=...` -> Keycloak on `:8081` -> session cookie. `src/stores/session.ts` owns the redirect; `src/router/index.ts` is the one caller of the identity read | `grep -rn check-auth` (non-test), `.env.example` |
| A realm user exists | `notenodeallowed` answers the **password grant** on the confidential client `notenode_backend` with HTTP 200 (`docs/P5.1-PLAN.md:395`). A grant token is a Bearer, **not** the session cookie this SPA uses | quoted from the plan, not re-run |
| Stack today | postgres **7480** - silo **34240** - keycloak **11784** - backend **35036** - vite **27952** - `:8080` pid **26560** foreign (G3) | `bash scripts/stack.sh status` |
| Gate today | 124 folders / 123 non-empty, newest `logs/gate/20261110-182555` GREEN, 7 exits 0: backend **907**, frontend **65 / 1,283**, census **120 + 65 + 11 = 196 OK**, dist **538**, list hash `47f928b8cd592843473774510f4ef16c0e6f7d4c791d2f7de3fe88e76e159dbb` | read inside the record |
| The manual walk this could replace | `docs/baseline/smoke-ui.md` -- 22 steps, **never walked per-step on Boot 4.1.1** (gate 4 accepted as a quick basic pass, `MASTER_PLAN:265`) | `docs/baseline/smoke-ui.md` |
| A committed risk already asking for this tool | sec 14 row **R8**: "a 'no external request' assertion in Playwright" | `MASTER_PLAN:973` |
| The browser reading Playwright would make repeatable | P7's one-page reading: **138 distinct HOST+PATH, 0 CDN host, 0 external host**; `ROW 6` stays parked with its five triggers | `MASTER_PLAN` P7 landing block |

## 2b. One number corrected by this stop's own re-read

`MASTER_PLAN`'s P7 handover says "**18** frontend non-test files over the 250-line aim" and `docs/P8-PLAN.md` section 94 says "**25**". Both are re-read here: **30 non-test files under `frontend/notenode-app/src` stand over 250 lines today**, and the gate prints only the top 25 because `scripts/gate.sh:95` pipes the list through `head -25`. The committed sentences stand as written; this row needs the number only to say that adding an e2e harness **outside** `src` does not move it.

## 3. The shape decision (the owner's, priced)

| Shape | What it is | New devDependencies | What it actually tests | Reading |
|---|---|---|---|---|
| **A** | `@playwright/test` + specs driving the running app | 1 (`@playwright/test`) | real user flows against vite + backend + keycloak | **RECOMMENDED** -- it is the exact wording of P6.5 and of sec 16 |
| **B** | Vitest browser mode with the playwright provider | 2 (`@vitest/browser`, provider) | components rendered in a real browser, inside the existing vitest harness | a good second step; it is component testing, not the three named flows |
| **C** | neither, named | 0 | -- | honest alternative if the fetch is not wanted; leaves the sec 16 KPI unmet in words |

## 4. File layout (outside `src`, on purpose)

```text
frontend/notenode-app/playwright.config.ts
frontend/notenode-app/e2e/tsconfig.e2e.json
frontend/notenode-app/e2e/auth.spec.ts              flow 1: login -> browse -> save
frontend/notenode-app/e2e/treeCrud.spec.ts          flow 2: node create / rename / move, note create / rename
frontend/notenode-app/e2e/uploadInsert.spec.ts      flow 3: upload -> markdown insert -> image renders
frontend/notenode-app/e2e/noExternalHost.spec.ts    R8's assertion: every host the page asks for
frontend/notenode-app/e2e/helpers/session.ts        the one place that touches storage state
frontend/notenode-app/package.json                  2 new scripts: test:e2e, test:e2e:report
frontend/notenode-app/tsconfig.json                 +1 reference line, e2e joins typecheck
.gitignore                                          4 ignore lines, appended (already landed at this stop)
docs/P6-E2E-PLAN.md                                 this file
```

Why outside `src`, said plainly: `vitest`'s include is `src/**/*.test.ts`, so `.spec.ts` files outside `src` cannot be picked up by the unit run; the census (`120 + 65 + 11 = 196`) reads `find src ...` and stays unmoved; `vite build` imports no e2e file, so the dist list and its hash should stand -- **and that is read from a record, not predicted**.

## 5. Config rules this harness must carry (each one has a reason)

1. `baseURL: 'http://localhost:5173'` and **no `webServer` block** -- starting vite is the owner's act. If vite is down the run fails and says so.
2. `channel: 'chrome'` against the Chrome this machine already has -- **0 browser download**. The alternative is `npx playwright install chromium`, an estimate of 100-180 MB (an estimate, not a measurement) and its own fetch.
3. `workers: 1`, `retries: 0` -- one writer against one live stack; a parallel run against a real database is how you get a flake that looks like a defect.
4. `reporter: [['list'], ['html']]` into git-ignored folders; `trace: 'off'`, `video: 'off'`, `screenshot: 'only-on-failure'` -- a trace or a video would carry the owner's session.
5. **Never `127.0.0.1:9224`** -- that is the owner's Firefox door (pid **21804**), owned by nothing in this repository.
6. Selectors by role and by this app's own dictionary (`msg('...')` keys in `src/i18n/messages.ts`), not by Quasar class chains -- 9 locales and Quasar markup make class chains brittle.
7. `testMatch: '**/*.spec.ts'`, and no `.test.ts` name anywhere under `e2e/`, so the two harnesses cannot see each other.
8. The Playwright version is **read at the door** (`npm view @playwright/test version`) and pinned exactly, the way every other dependency of this app is pinned. Never inherited from memory.

## 6. The login door (the thing this row cannot open by itself)

| Option | How it works | Cost and consequence | Reading |
|---|---|---|---|
| **1. No login (stage A)** | assert Home renders; assert an unauthenticated `/browse` leaves the SPA for `/check-auth` | 0 credential, 0 cookie, 0 write, runs today | **START HERE** |
| **2. The owner logs in once, Playwright keeps the state** | run headful, he types into Keycloak, storage state lands in git-ignored `frontend/notenode-app/e2e/.auth/`; later runs reuse it with no typed password | one interactive run in front of him; one ignored file holding his session -- **its making is his hand, its content is never read or printed by this hand** | **RECOMMENDED for the three flows** |
| **3. The test types the credentials** | a git-ignored env file **he writes** (`E2E_USER`, `E2E_PASSWORD`), the spec fills Keycloak's form | a login typed by this hand, a password sitting in a file on disk, and Keycloak's own PatternFly markup as a third-party surface to drive | possible only on his explicit word; nothing printed |
| **4. A backend profile that fakes a session** | new security code + a run profile that marks a request authenticated | new code in a security path, 2 backend runs + 1 gate run, and a fake-login door living in the repository | **NOT recommended** |

## 7. Data safety (three of the four specs write)

- One scratch subtree, **named by the owner**, suggested `ZZ E2E`, created by the harness on its first authenticated run and reused by every later run. Every node and note the harness makes lives under it.
- Cleanup is the app's own soft delete (the P5.3 shape), never a purge, never a `DELETE FROM`, never `git rm`, never a disk delete. A crashed run leaves its scratch behind and the next run finds it by name.
- Flow 3 (upload -> insert) is the only flow that reaches attachment-side data. Cheaper first cut, recommended: assert the insert and the markdown link against a file the app already owns, and add a real upload only on his word.
- **Every write flow needs his word before its first run**, the same warning `smoke-ui.md` step 12 carries (that walk left a real note row behind, on purpose, and says so).

## 8. Runs, gate, census

| Act | Runs owed | Why |
|---|---|---|
| `npm i -D @playwright/test` | none owed by the install itself, but `package.json` + `package-lock.json` move | a fetch is its own ask, taken separately |
| config + specs + tsconfig + scripts | **4 frontend runs + 1 gate run** at the first landing that carries them | `test` / `typecheck` / `lint` / `format:check` / `build` are owed by anything under `frontend/notenode-app` |
| The e2e run itself | **not in the gate at first** | it needs postgres + silo + keycloak + backend + vite all standing; that is not a compile gate. Making it an 8th gate exit is his ruling, not this hand's |
| docs paths and `.gitignore` | **0 owed** -- measured, not assumed: `scripts/gate.sh` runs the five frontend scripts with cwd `frontend/notenode-app`, so `prettier --check .` never reads repo-root `docs/`, and 0 test reads a docs path (`docs/P8-PLAN.md` section 89 measured it) | |
| Expectation to be read, not claimed | census stays **196**, dist stays **538**, list hash stays `47f928b8...` -- each re-read from the new record after the first landing | |

## 9. Stages, each ending in a stop

| Stage | Work | Paths | Gate |
|---|---|---|---|
| **A. Plumbing, no login** | `playwright.config.ts`, `e2e/tsconfig.e2e.json`, 2 npm scripts, 1 spec: Home renders, and an unauthenticated `/browse` leaves for `/check-auth` | 5 paths + 2 manifest lines | 4 frontend runs + 1 gate run |
| **B. The login state** | `e2e/helpers/session.ts`, the `.auth` path, **his one headful login** | 2 paths | 1 gate run + the live run |
| **C. The three golden flows** | `auth.spec.ts`, `treeCrud.spec.ts`, `uploadInsert.spec.ts` -- P6.5's wording, one file each | 3 paths | 1 gate run + 3 live runs |
| **D. R8's assertion** | `noExternalHost.spec.ts`: intercept every request, name every host, refuse any host that is not `localhost` -- the machine form of P7's 138-host reading | 1 path | 1 gate run |
| **E. Evidence** | the run's exit codes read from the record, the honest KPI sentence for sec 16's row, and whether the `smoke-ui.md` 22 steps become a repeatable run | docs paths (his act if it is `MASTER_PLAN`) | 0 owed |

Stage A needs no login and no database write, and it is the stage that proves the harness, the tsconfig wiring, the lint and format fit, and the Windows path friction -- all before anything touches his data or his login.

## 10. Risks, named before the work

1. A live-stack test is only as stable as the stack: postgres 7480 - silo 34240 - keycloak 11784 - backend 35036 - vite 27952 must all stand; `:8080` pid 26560 is foreign (G3) and is left alone.
2. Keycloak's login page is third-party markup -- option 3 drives it.
3. Windows and MSYS paths, plus a possible firewall prompt on the first browser launch, are the classic first-run friction: first run is one spec, `--reporter=list`, headful off.
4. Data left behind by a crashed run -- handled by the scratch node rule, section 7.
5. 0 remotes and no `.github` mean there is no CI to hang these on: they land as local runs, and the CI row of sec 16 stays open whatever this row does.
6. A browser test that asserts on words asserts on 9 languages: the spec sets the locale deliberately (`VITE_LOCALE` or the stored `notenode.locale`) rather than hoping.

## 11. What this row closes, and what it does not

- **Closes or answers**: sec 16's "Frontend tests ... + 3 Playwright flows"; `docs/P6-PLAN.md` row 6's option (c) half; sec 14's R8 "no external request" assertion; and it turns `docs/baseline/smoke-ui.md`'s 22 steps from a manual walk that has never been walked per-step on Boot 4.1.1 into a repeatable run.
- **Does not close, touch or re-open**: `P8` (done and finished), the tags feature (closed), saved filters (not saved, period), `MASTER_PLAN` rows 903 / 904 / 905 (DEFERRED), the NOT DOING halves (898's import half, italian), coverage arming (jacoco measures, nothing armed), Flyway (blocked by `ASK 3`'s standing ruling), containers (docker not on PATH), hosted CI (0 remotes, no `.github`), running `setup/sql/script.bat` (DEFERED by "9 defered"), the doubled table row, `/notenodes/{nodeId}/export` with no frontend half of `R8.2`, the `note_history.parent_notenode_id` FK finding, `p5_29_attachmentOwner.SQL`'s apply status, `MASTER_PLAN` line 98's wording.

## 12. The doors -- the exact words needed, in order

1. **`ASK 124` stands unanswered and first in line** (which file first under the split posture). Answer it or retire it. This plan puts no new number.
2. **The install door**: `cd frontend/notenode-app && npm i -D @playwright/test@<the version `npm view @playwright/test version` answers at that moment>` -- and, only if Playwright's own Chromium is chosen over the installed Chrome, `npx playwright install chromium`.
3. **The shape**: A, B or C (section 3).
4. **The login option**: 1, 2, 3 or 4 (section 6).
5. **The scratch node name** for the write flows (section 7), and the word that a write flow may run at all.

## 13. State to re-read at the next hand, not inherit

`git log --oneline -1`; `git status --porcelain -uall` (expect `?? .pi/APPEND_SYSTEM.md` only, 0 staged); `git diff --numstat` (expect empty); `git tag | wc -l` (**22**, `v0.7.1-p8-close-out` annotated pointing at `e62acfe`, HEAD untagged); `git remote -v` (**0**); `ls logs/gate | wc -l` (**124 folders, 123 non-empty**, newest `20261110-182555` GREEN, read inside its folder); `bash scripts/stack.sh status` (re-read every pid, the vite pid moves); `netstat` for `127.0.0.1:9224` (**pid 21804**) plus a read-only `session.status` with `C:/msys64/tmp/p8_r852_bidi_door.mjs` **RUN AND NOT EDITED**. Ledger last block `p6_r870` (written after this file's commit). Scratch slots used at this stop: `p8_r1073` (the commit message), `p8_r1074` (ledger block `p6_r870`) -- **`p8_r1075` NEXT FREE: read `ls /c/msys64/tmp/p8_r*`, never inherit it.**

## 14. What this stop did

Reads and writes, complete list: the command reads of section 2 (including `npm ls -g`, the npm cache and the on-disk browser probes, the tsconfig / eslint / prettier scope reads, `vite.config.ts`, `vitest.config.ts`, `scripts/gate.sh`, `scripts/smoke.sh`, `docs/baseline/smoke-ui.md`, the three `docs` plans' Playwright rows, the over-250 re-count); **two writes**: this file (`docs/P6-E2E-PLAN.md`, new path) and `.gitignore` (**4 ignore lines appended**, nothing above them touched). **NOT TAKEN at this stop**: 0 `npm install`, 0 fetch, 0 network run, 0 dependency added, 0 manifest line moved, 0 CODE PATH written, 0 spec written, 0 test / typecheck / lint / format:check / build / maven run, 0 gate run owed and 0 run, 0 browser act, 0 tab, 0 click, 0 typing, 0 login, 0 cookie read, 0 `psql`, 0 SQL, nothing written to his database, 0 launch, 0 kill, 0 restart, 0 `clean`, 0 purge, nothing deleted, no `git rm`, no `git add -A`, no tag / branch / merge / push, `.pi/` nowhere staged and nowhere edited, `docs/MASTER_PLAN.md` and `docs/CHANGELOG.md` nowhere written, committed text nowhere rewritten. **`ASK 124` PUT AND UNANSWERED; `ASK 125` NOT PUT UNTIL 124 IS ANSWERED OR RETIRED.**

---

## 15. STAGE A IS LANDED (2026-11-10, the owner's word, verbatim: **"Start the job"**)

- **THE WORD AND WHAT IT OPENED.** His two words answer **door 2 (the install)** and **stage A** of section 9. They do not open door 1 (`ASK 124`, still unanswered), door 3 (the shape choice -- stage A is the half shapes A and B share), door 4 (the login option) or door 5 (the scratch node name), and stage A needs none of them: **no login, no credential, no storage state, no database write**.
- **THE DEPENDENCY, READ AND NOT REMEMBERED.** `npm view @playwright/test version` answered **1.65.0** with `engines.node >= 20` against this machine's node **v24.21.0**. `npm i -D @playwright/test@1.65.0` answered **exit 0, 3 packages added**; npm wrote the range `^1.65.0`, and `package.json` was corrected to the **exact pin `1.65.0`** the rest of this manifest uses, with `npm install --package-lock-only` re-syncing the lock (the lock's own line now reads `"@playwright/test": "1.65.0"`). `playwright-core` stands at **1.65.0**. **0 browser download**: `~/AppData/Local/ms-playwright` answers **0 entries** before and after, because the config drives the Chrome this machine already owns.
- **WHAT LANDED (6 paths, staged BY path).** `playwright.config.ts` **64** lines (no `webServer` block, `channel: 'chrome'`, `workers: 1`, `retries: 0`, `trace: 'off'`, `video: 'off'`, `screenshot: only-on-failure`, `baseURL: http://localhost:5173`, reporter `list` + `html` into `playwright-report`); `e2e/noLogin.spec.ts` **53** lines, **2 tests**; `tsconfig.node.json` **1 / 1** -- its `include` now carries `playwright.config.ts` and `e2e/**/*.ts`, so `npm run typecheck` (a gate run) reads the harness; `package.json` **4 / 1** -- the exact pin plus `test:e2e` and `test:e2e:report`; `package-lock.json` **46 / 0**; `.prettierignore` **6 / 0** appended (see the fault below).
- **THE TWO ASSERTIONS, AND THE READING EACH ONE RESTS ON.** (1) Home paints its Welcome card and its Login control -- the words are `home.welcome.title.label` ('Welcome to NoteNode') and `help.button.login.label` ('Login'), and a fresh Playwright context stores nothing, so `src/i18n/locale.ts`'s named default `en` is what answers. (2) An anonymous `/browse` **leaves the SPA for the login path the backend answers**. Measured with `curl` before the assertion was written, same addresses the browser took: `GET http://localhost:8085/check-auth` anonymous with a wildcard Accept answers **401 with 0 redirects**, while the same address with `Accept: text/html` -- what a top-level navigation sends -- answers **302 -> `/oauth2/authorization/keycloak`**, and following it answers **2 redirects** landing **200 on `http://localhost:8081/realms/notenode/protocol/openid-connect/auth?...`**. The test asserts the landing host `localhost:8081`, that exact path, and that `localhost:5173` is gone. **`state`, `nonce` and `code_challenge` are deliberately not asserted on** -- they change every hop of every flow. **No login was typed, no cookie read, no control pressed, no Keycloak form touched**: reading the URL a login page was handed to is not logging in.
- **THE RUNS, AND ONE RED RECORD KEPT ON THE RECORD.** `npm run test` **65 files / 1,283 tests / 0 failed** unmoved. `npm run test:e2e` -> **2 passed (1.7 s)**, exit 0, one worker, installed Chrome, headless. **The first gate run of this act came back NOT GREEN**: `logs/gate/20261110-192847`, `frontend:format:check = 1`, naming **`playwright-report/index.html`** and **`test-results/.last-run.json`**. Cause, read and not guessed: **prettier does not read `.gitignore`** -- it reads `.prettierignore`, and that file did not yet name the harness's own generated output. The fix is the 6 appended lines, not a `prettier --write` on a report this project does not edit and does not own. The second run is green.
- **THE GATE THAT STANDS UNDER IT, read INSIDE its folder.** `logs/gate/20261110-192956`, **GATE GREEN, 7 exits 0**: `backend-test.log` **Tests run: 907, Failures: 0, Errors: 0, Skipped: 0** and `backend-verify.log` BUILD SUCCESS (**UNMOVED** -- 0 backend path touched, never a `clean`); `frontend-test.log` **65 files / 1,283 tests / 0 failed** (**UNMOVED** -- 0 file joined, the e2e specs sit outside `src` and outside vitest's include); typecheck / lint / format:check / build all exit 0; census **120 + 65 + 11 = 196 == 196 OK**; dist **538** files, `sha256sum -c` **538 OK**, list hash **`47f928b8cd592843473774510f4ef16c0e6f7d4c791d2f7de3fe88e76e159dbb` -- UNMOVED**, which is what section 4 predicted and is now read from a record rather than claimed: no e2e file is in the module graph. Gate folders **124 -> 126** (the 125th run red, the 126th green).
- **WHAT STAGE A DID NOT DO.** 0 login, 0 typed credential, 0 cookie / header / token read, 0 storage state written, 0 browser act against the owner's Firefox door (`127.0.0.1:9224`, pid **21804**, untouched and named in the config's own header as forbidden), 0 press of any control of his app beyond a page load, **0 write of any kind reached his database** (every request this act issued was a GET, and the only app pages opened were `/` and an anonymous `/browse`), 0 backend restart (backend **35036** unmoved), 0 launch or kill of any process, 0 `clean`, 0 `psql`, 0 SQL, 0 `setup/sql` file read or run, **no tag / branch / merge / push (22 tags stand, HEAD untagged, 0 remotes)**, `.pi/` nowhere staged and nowhere edited, `docs/MASTER_PLAN.md` and `docs/CHANGELOG.md` nowhere written, **no committed line of any file rewritten** -- `tsconfig.node.json` and `package.json` each moved one line and added the rest, `package-lock.json` and `.prettierignore` and this file are appends or a resolver's own rewrite.
- **WHAT IS NEXT, and it is still his word, in the order of section 12.** `ASK 124` stands unanswered and first in line. Then door 3 (shape A or B), door 4 (the login option -- stage B needs it before any signed-in flow exists), door 5 (the scratch node name, needed only when a flow writes). Stage B's first file would be `e2e/helpers/session.ts` plus his one headful login into the git-ignored `e2e/.auth/`; stage C's three files are `auth.spec.ts`, `treeCrud.spec.ts`, `uploadInsert.spec.ts`; stage D is `noExternalHost.spec.ts`, the machine form of sec 14's R8 and of P7's 138-host reading.

---

## 16. STAGE B IS LANDED -- ITS HARNESS HALF (2026-11-10, the owner's word, verbatim: **"Go for 2"** = section 6 **option 2**)

- **THE WORD AND WHAT IT OPENED.** "Go for 2" answers **door 4** (the login option) with **option 2**: the owner logs in once headful, Playwright keeps the state. It does NOT open **door 5** (the scratch node name, needed when a flow writes) and it puts no new ASK number. **Option 3 (a typed credential in a file he writes) and option 4 (a backend profile that fakes a session) were NOT chosen**, so 0 password file exists in this repository and 0 new security code was written for a test.
- **WHAT LANDED -- 1 path, staged by path, `a01e713` (PARENT `828a9c3`), 91 / 0.** `frontend/notenode-app/e2e/helpers/session.ts`, new, 91 lines, sha256 `6a5aa21f5a43010f141f8c66417b25670b5b989c8728d982828cf01d109db4e2`. It owns exactly four things and nothing else:
  - **`AUTH_STATE_PATH = 'e2e/.auth/state.json'`** -- the git-ignored path of `.gitignore` line 83. It is spelled ONCE so a helper and three future specs cannot spell it three ways. It is relative to `frontend/notenode-app`, which is the folder `npm run test:e2e` runs from and the folder Playwright already resolves this harness's own relative paths from (`testDir: './e2e'`, `outputDir: './test-results'`), which is why one string serves both the CLI flag and `test.use`.
  - **`CAPTURE_COMMAND = 'npx playwright open --channel=chrome --save-storage=e2e/.auth/state.json http://localhost:5173/'`** and **`RELOAD_COMMAND`** -- the same state read back with `--load-storage` against `http://localhost:5173/#/browse`. **Both are the OWNER's hand; this harness never runs them and never will.**
  - **`SIGNED_IN_USE = { storageState: AUTH_STATE_PATH }`** -- what a stage-C spec passes to `test.use(...)` to be handed his session.
  - **`requireSignedIn(page)`** -- the guard a signed-in spec runs after it navigates and before it asserts anything about the app. It waits for `domcontentloaded`, reads ONLY `page.url()`, and throws one sentence naming the command that fixes it when the browser was handed to Keycloak's authorize address (`localhost:8081` with `/realms/notenode/protocol/openid-connect/auth`, the address section 15 measured with `curl` and asserts on) or landed off `localhost:5173`. **Why a guard at all:** without it a missing or expired state answers a confusing red -- the spec asks for a tree, a folder or a note the app never painted, because the browser was handed to Keycloak instead. It reads 0 cookie, 0 header, 0 token and 0 storage-state content.
- **WHY `open` AND NOT `codegen`, MEASURED OFF THE INSTALLED CLI** (Playwright **1.65.0**; `npx playwright open --help` and `npx playwright codegen --help` were both read, and both carry `--channel` and `--save-storage`): **`codegen` PRINTS the actions it watched**, and a login typed in front of a recorder would put his password on his own screen. `open` shows a plain window, records nothing and saves the state when HE closes it. `--channel=chrome` is what keeps this at **0 browser download** -- `~/AppData/Local/ms-playwright` answers **0 entries**.
- **WHY `playwright.config.ts` (64 lines) AND `e2e/noLogin.spec.ts` (53 lines) STAND UNTOUCHED, 0 line moved** (re-read at this stop: `git log --oneline -1` on each path still answers `7b9e50a`): wiring a **not-yet-existing** storage state into the shared `use` block would fault the two stage-A specs that need no session at all, and stage A stands green today. The signed-in `use` belongs to stage C's specs, on his word, and it joins there as `test.use(SIGNED_IN_USE)` and nowhere else. `tsconfig.node.json` already carries `playwright.config.ts` and the `e2e` TypeScript glob in its `include` (stage A's one-line change), so the new helper is read by `npm run typecheck` -- a gate run -- with **0 config move**. **0 `globalSetup`, 0 fixture, 0 project were added.**
- **WHY NO `node:fs`, NO `node:path` AND NO `process` APPEAR IN THE HELPER.** This project has **no `@types/node`** (measured: `node_modules/@types` answers `chai`, `deep-eql`, `esrecurse`, `estree`, `json-schema` -- no `node` entry), and `tsconfig.node.json` -- the config whose `include` covers the TypeScript files under `e2e` -- is bundler mode with `lib: ES2023` and `noEmit`. A node built-in import would be a type error in a file whose whole job is to NAME a path and to read a URL. That is also why this harness does not check "does the state file exist": **Playwright's own `storageState` loading is what fails, loudly, when the file is absent**, and `requireSignedIn` is what explains the failure in words.
- **THE RUNS, AND THE ONE DIST-HASH READING THAT MATTERS AT THIS STAGE.** `npx prettier --check` named the new file and `--write` ran **by path** on it (2 wraps after the `=`); `npm run typecheck` 0; `npm run lint` 0; `npm run format:check` 0; `npm run test` **65 files / 1,284 tests UNMOVED** (0 test file joined -- `e2e` sits outside `src` and outside vitest's `include: ['src/**/*.test.ts']`); `npm run test:e2e` re-taken as the stage-A regression proof after the helper joined -> **2 passed (1.6 s)**, one worker, headless installed Chrome, **0 download**. **1 gate run owed and taken: the 128th `logs/gate/20261110-201920`, GATE GREEN, 7 exits 0** (read INSIDE its folder: backend **Tests run: 907, Failures: 0, Errors: 0, Skipped: 0** + verify BUILD SUCCESS, frontend **65 files / 1,284 tests**, typecheck / lint / format:check / build all 0, census **148 + 65 + 11 = 224 == 224 OK**, dist **538** files / `sha256sum -c` **538 OK**). **THE DIST LIST HASH STOOD AT THIS STAGE**: `sha256sum` on the 127th (`20261110-200851`) and the 128th `dist-list.txt` answers the **SAME** hash `ac8250ddc5e741b810e8ea83192c99c7660ad4396001bdcb1704e40a4499ff60`. Hold that beside the split two commits ago, where the hash **MOVED** `47f928b8... -> ac8250dd...`: `src/i18n/messages.ts` is bundled and an `e2e/` helper is not -- which is section 4's prediction read from records, twice, in both directions. A stage-C spec that changes code under `src` will move it again; a spec alone will not.
- **ONE FAULT OF THE WRITING HAND, KEPT IN THE OPEN.** The helper's first header comment carried the string `e2e/**/*.ts`, whose asterisk-slash **CLOSED its own block comment** -- the exact trap `src/api/client.test.ts`'s own `G47` note names. `prettier --check` answered a syntax error at it; the sentence is rewritten in new text and the file is prettier-clean. 0 other fault, 0 red run at this stop.
- **THE HALF THAT IS HIS HAND AND NOT THIS HAND'S, AND IT IS STILL OPEN.** In `frontend/notenode-app`, with vite and the backend already up (`bash scripts/stack.sh status` names every pid at every stop -- this harness starts nothing): **`npx playwright open --channel=chrome --save-storage=e2e/.auth/state.json http://localhost:5173/`**. He logs into Keycloak in THAT window -- not his own browser profile, not his `127.0.0.1:9224` door (pid **21804**) -- and he CLOSES it; the state lands in the git-ignored path. To see that the kept session is the session he made: the same command with `--load-storage` against `http://localhost:5173/#/browse`. Measured at this stop, `frontend/notenode-app/e2e/.auth` **does not exist** (`ls` answers "No such file or directory"), so option 2 stands **half-made**: the harness half is landed and committed, the session half is his act, and **stage C cannot run signed-in until he makes that file**. **This hand never opens, prints, hashes, logs or asserts on that file's content -- it holds his session.**
- **STAGE B'S PRICING, RE-READ AGAINST WHAT HAPPENED.** Section 9 priced stage B as "2 paths + 1 gate run + the live run". What landed is **1 repository path** (the helper, `a01e713`) and **1 gate run** (the 128th, GREEN); the second "path" is his storage-state file, which is git-ignored by rule and **never becomes a committed path**, and the live run is his login and not this harness's. The new number this stage costs: **0 further gate run owed to commit the helper as it stands**, because the 128th record ran AFTER the file was written -- and that was re-confirmed here by `npx prettier --check e2e/helpers/session.ts` answering "All matched files use Prettier code style!" before the commit.
- **SECTIONS 0-15 STAND AS WRITTEN.** This is an append with 0 deletions. Section 13's "state to re-read" numbers (gate 124 folders, ledger last block `p6_r870`, next scratch slot `p8_r1075`) were true when written and are now stale by design; the live numbers live in the ledger blocks `p6_r871` - `p6_r875` and in `docs/P8-PLAN.md` sections 95 / 96, not in a rewrite of that committed text.
- **WHAT IS NEXT, IN ORDER, ALL ON HIS WORD.** (1) **His login run** (above). (2) **`ASK 126` = door 5**: the scratch node name the write flows will live under (section 7 suggests `ZZ E2E`), plus the word that a write flow may run at all -- **it is put only after his state file exists**. (3) **Stage C**: `e2e/auth.spec.ts`, `e2e/treeCrud.spec.ts`, `e2e/uploadInsert.spec.ts` -- `MASTER_PLAN` sec 10 `P6.5`'s three golden paths -- each taking `test.use(SIGNED_IN_USE)` + `requireSignedIn`: 3 paths, 1 gate run, 3 live runs. (4) **Stage D**: `e2e/noExternalHost.spec.ts`, the machine form of sec 14's R8 and of P7's 138-host reading, 1 path + 1 gate run. (5) **Stage E**: evidence and the honest sec 16 KPI sentence -- a docs act, `MASTER_PLAN` being his. Of section 12's five doors: door 1 (`ASK 124`) is CLOSED by his "A" (`4650274`), door 2 (the install) by "Start the job" (`7b9e50a`), door 4 (the login option) by "Go for 2" (this stage). **Door 3 (the shape A / B / C) STANDS UNOPENED** -- stages A and B are the half that shapes A and B share, so nothing has been decided by landing them -- and **door 5 (the scratch node name) STANDS UNOPENED and is next in line, `ASK 126`.**
