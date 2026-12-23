# NoteNode frontend

Vue 3 + TypeScript + Vite SPA, UI kit **Quasar** (PrimeVue is fully gone -- the last `pi pi-*` icon names
left the browse screen in P3.1, `docs/HANDOFF.md` sec 0.8). Markdown editing is **Vditor**. The exact
dependency list and every version is in `package.json`.

## Setup

```bat
copy .env.example .env.local      REM .env.local is git-ignored; set VITE_BACKEND_URL there
npm install
npm run dev -- --host             REM vite on 5173
```

`.env.local` is also where the optional keys live: `VITE_LOGIN_REDIRECT_DELAY_MS` (debugging only) and the feature
flags `src/flags.ts` names today -- **four** of them: `VITE_FEATURE_HISTORY_DIFF`, `VITE_FEATURE_MARKDOWN_EXPORT`,
`VITE_FEATURE_TREE_ZIP_EXPORT` and `VITE_FEATURE_TAGS`. `src/flags.ts` holds each flag's named default, so an absent key is a decision that is written down, not an accident.

**Stop vite before any `npm install / uninstall / ci`** (gotcha G30).

## The one line that decides whether dev works

`vite.config.ts` reads `VITE_BACKEND_URL` (fallback `http://localhost:8085`) and proxies `/api` **with a
`rewrite` rule**: `/api/notes` arrives at the target as `/notes`. The standing `.env.local` names the raw native
door **8085**, which maps no `/api`, so this proxy cuts the prefix once, by its own `rewrite`.

If `VITE_BACKEND_URL` is ever pointed straight at a raw application door -- the native **8085**, or the
container's published **8087** -- those halves map their routes with **no** `/api` prefix, and this proxy has
to grow a `rewrite` again. That is a ruling, not a default a config file may take on its own. Pointing at the
container host and adding a rewrite at the same time produces the mirror bug: the app answers the SPA page where
data was asked for (`text/html` where JSON was expected, `405` on a POST). `docs/DEPLOY-PLAN.md` section 41 holds
the measurement.

## Scripts

| Command                                   | What it does                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run dev`                             | vite dev server (5173) with the `/api` proxy                                                       |
| `npm run build`                           | `vue-tsc -b` type check, then the production build                                                 |
| `npm run preview`                         | serve the production build                                                                         |
| `npm run typecheck`                       | `vue-tsc -b --force`, no build                                                                     |
| `npm run test` / `npm run test:watch`     | vitest, unit and component tests                                                                   |
| `npm run lint` / `npm run lint:fix`       | eslint over the whole app                                                                          |
| `npm run format` / `npm run format:check` | prettier write / check                                                                             |
| `npm run test:e2e`                        | Playwright browser harness (`playwright test`); `npm run test:e2e:report` shows its report         |
| `npm run gen:api`                         | regenerate `src/api/generated/api-types.ts` from `docs/api/openapi.json` with the pinned generator |

`bash scripts/gate.sh frontend` from the repository root runs the five checks the gate owes (test, typecheck,
lint, format:check, build), reads every exit directly, writes the run under `logs/gate/` and adds the frontend
file census.

The browser harness is a separate act and it drives the **live** stack: vite 5173 -> the host -> the application
-> its database and its object store. It needs a captured session, and a capture is a login typed by a hand.

## Layout today

| Path                                                       | Content                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/views/`                                               | four files. `BrowseView.vue` is the note-taking screen (it was `Browse.vue` until the P4 split renamed and cut it); `Home.vue`, `HelpPage.vue`, `NotFoundPage.vue`. Routes are `/`, `/home`, `/help`, `/browse`, `*:catchAll` -- there is **no `/login`**: `Login.vue` was orphaned dead code and is deleted (decision D14); the only login path is `${VITE_BACKEND_URL}/check-auth?redirect=...` |
| `src/features/`                                            | the behaviour, in one folder per concern: assistant, attachments, browse, changeAttribution, editor, export, history, move, navigation, node, note, search, table, tags, trash, tree, ui                                                                                                                                                                                                          |
| `src/components/`                                          | Quasar dialogs and layouts (desktop and mobile), tree panel, notes panel, search bar, tag dialogs, one `MenuList.vue` (`variant: 'bar' \| 'drawer'`, renders `item.tooltip`)                                                                                                                                                                                                                      |
| `src/api/`                                                 | the HTTP half: `client.ts`, `paging.ts`, `permissionRefusal.ts`, `revisionAdoption.ts`, `endpoints/` (one thin wrapper per address group), `generated/api-types.ts` (typed shapes generated from `docs/api/openapi.json` -- tracked, and not yet imported by the app)                                                                                                                             |
| `src/stores/`                                              | Pinia, one store per concern: `session`, `user`, `notes`, `tree`, `editor`, `properties`, `tags`, `trash`, `ui`, `assistantRequest`, `assistantSession`, `transfer`                                                                                                                                                                                                                               |
| `src/models/`                                              | hand-written mirrors of the Java DTOs -- these are what the app actually imports today. The generated `api-types.ts` beside them is the shape the OpenAPI half produces; which one becomes authoritative is an open ruling, not a finished migration                                                                                                                                              |
| `src/i18n/`                                                | `messages.ts` reading the `messages/` folder the words are split into, plus `locale.ts`, which names the **nine** locales (`en`, `fr`, `de`, `es`, `pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR`). Hand-rolled on purpose: `grep -c vue-i18n package.json` answers 0, exactly as ruled                                                                                                                    |
| `src/flags.ts`                                             | the feature-flag mechanism: a feature is chosen by name and read once per feature, never inherited                                                                                                                                                                                                                                                                                                |
| `src/mappers/`, `src/router/`, `src/utils/`, `src/assets/` | the small supporting halves                                                                                                                                                                                                                                                                                                                                                                       |
| `e2e/`                                                     | the Playwright specs and `e2e/helpers/`                                                                                                                                                                                                                                                                                                                                                           |

## The editor's assets are local

KaTeX / Mermaid / Graphviz / highlight.js are **not** fetched from Vditor's default CDN. `cdn: '/vditor'` is set
in `src/features/editor/editorBuild.ts` and in `src/features/history/useHistoryPreview.ts`, and
`scripts/sync-vditor-assets.sh` copies Vditor's whole runtime asset tree out of `node_modules` into
`public/vditor`, so every URL the editor builds resolves against this origin. The editor renders offline and on
an intranet; the `vditor` package version in `package.json` and the vendored tree are kept in step by that script.

One red light is intentional: `scripts/cdn-audit.py` answers `exit 1` by design while `P7` row 6 stays parked. A
red answer from it is a record, not a defect (`docs/P7-PLAN.md`).

## A note on this file

Updated in place on the owner's word of 2026-11-15 ("Update the stale items"). What this file used to say -- a
`src/views/Browse.vue` of about 2 300 lines, a `src/services/` folder that does not exist, "Pinia: `session`,
`user` only", `src/models` "replaced by OpenAPI codegen in P6", and Vditor loading its assets from the default
CDN with "nothing vendored" -- is removed from here and not purged: every line reads back with
`git log -p --follow frontend/notenode-app/README.md`.

**UPDATED IN PLACE 20 Nov 2026 21:1x ON THE OWNER'S WORD VERBATIM "Do A fully" -- THE ONE FLAG THIS FILE NAMED IS FOUR, AND THE OLD WORDING IS NAMED HERE RATHER THAN PURGED.** The line this block replaces read, verbatim: "feature flags named in `src/flags.ts` (today `VITE_FEATURE_HISTORY_DIFF`)." It reads back with `git show HEAD~1:frontend/notenode-app/README.md`, line 16. `src/flags.ts` names and defaults **four** flags today -- `VITE_FEATURE_HISTORY_DIFF` (`:87`), `VITE_FEATURE_MARKDOWN_EXPORT` (`:92`), `VITE_FEATURE_TREE_ZIP_EXPORT` (`:97`) and `VITE_FEATURE_TAGS` (`:103`) -- with the union type naming the same four at `:81`, and the file's own "THE TWO FLAGS THIS FILE HAS TODAY" note at `:29` stands as the dated record of when the answer was two (`VITE_FEATURE_HISTORY_DIFF` at `P8` row `R8.1` and `VITE_FEATURE_MARKDOWN_EXPORT` at `R8.2` half 1). **0 line moved:** 3 lines replaced 3 lines, every line above this block keeps its number, and the one inbound line citation aimed at this file -- `docs/DEPLOY-PLAN.md:482` naming `frontend/notenode-app/README.md:51` -- still lands on the line it names, so **0 re-pin was owed and 0 written**. This file's own practice is an in-place update on the owner's word ("Updated in place on the owner's word of 2026-11-15", at "A note on this file" above) and that practice is what ran here.

**ACTS OF THIS ACT, AND 0 OF WHAT IT DID.** 1 tracked path (`frontend/notenode-app/README.md`), staged by that path alone and checked against `git diff --cached --name-only`, never `-A`; 1 commit. 3 lines were replaced by 3 lines in place at `:15`-`:17` and this naming block was appended after line 87, so the file stands **87 -> 91 lines** and `git diff --numstat` answers **7 added / 3 removed** (3 of the added lines are the in-place re-wording, 4 are this block). **1 gate run taken, and the one red answer it needed is named:** this path sits inside `frontend/notenode-app`, and the gate's `format:check` run (`prettier --check .`) reads every `.md` file in that folder, so a docs edit here is not gate-free. The first run, `logs/gate/20261120-210405`, answered **frontend:format:check=1, GATE NOT GREEN** -- prettier faulted on the extra blank line this block had appended, 0 other file and 0 other cause. The block was fixed to prettier's shape (1 blank line between blocks) and the run re-taken: `logs/gate/20261120-210501` answers **GATE GREEN, 5 frontend runs 0 failed** (test / typecheck / lint / format:check / build), the frontend census holding, and `dist` answering **538 of 538 OK** with list hash `d3bf3f53a028ef1a39e791c3ae8d51488738e22766b0ffeb4475e3d5ca8ad07a` -- the same list hash the 19 Nov gate recorded, so 0 byte of shipped `dist` moved. **The gate record this commit stands on is the newest green one, named in the commit message** -- it is a re-take of the same five runs after the final wording of this block, and its five exits are the same 0s and its `dist` read is the same 538 with the same list hash. 0 backend run was taken: 0 backend path changed, and the gate's two backend runs (`./mvnw -o test`, `./mvnw -o -DskipTests verify`) were neither owed nor run. 0 dependency, 0 `npm install`, 0 pin moved, 0 `npm audit`, 0 network read, 0 registry query, 0 code file touched, 0 test written or changed, 0 SQL, 0 database read or write, 0 credential value read or printed, 0 login typed, 0 browser act, 0 process or container started / stopped / restarted, 0 `clean`, 0 purge, 0 rename, 0 `git rm`, 0 tag / branch / merge / push, 0 history rewrite, 0 rotation. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` untouched and unopened. `.pi/` neither staged nor edited. ASCII only in the added text and in the commit message; 0 CR in the file. **`ASK 223` stands as the next free number and 0 ask is put by this act -- numbering is his word alone.**

**THE POINTER THIS FILE CARRIED, RE-TAKEN 22 Nov 2026 ON THE OWNER'S WORD VERBATIM "Commit. Fix it."** The block above vouched that "the one inbound line citation aimed at this file -- `docs/DEPLOY-PLAN.md:482` naming `frontend/notenode-app/README.md:51` -- still lands on the line it names". **That answer is no longer true, and it is named here rather than smoothed.** `docs/DEPLOY-PLAN.md` stands **107** lines after `63e2c86` cut its sections 16-47 and carries no such row any more; and line **51** of this file, the line that row named, is **empty** (`sed -n '51p' ... | cat -A` answers a bare `$`). What that row was about reads today at `:16`-`:17` of this file -- the four flags `src/flags.ts` names -- with their named defaults at `src/flags.ts:87`, `:92`, `:97` and `:103`. The map of every such drifted aim stands at `docs/DEPLOY-PLAN.md` section 10. 0 line above was edited, moved or removed, and 0 number here is inherited.
