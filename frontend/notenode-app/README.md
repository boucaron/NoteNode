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

`.env.local` is also where the optional keys live: `VITE_LOGIN_REDIRECT_DELAY_MS` (debugging only) and the
feature flags named in `src/flags.ts` (today `VITE_FEATURE_HISTORY_DIFF`). `src/flags.ts` holds each flag's
named default, so an absent key is a decision that is written down, not an accident.

**Stop vite before any `npm install / uninstall / ci`** (gotcha G30).

## The one line that decides whether dev works

`vite.config.ts` reads `VITE_BACKEND_URL` (fallback `http://localhost:8085`) and proxies `/api` **with no
`rewrite` rule**: `/api/notes` arrives as `/api/notes`. The `/api` prefix is therefore cut once, by whichever
half carries a `location /api/` -- today that is the container host on **8086**.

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
| `src/features/`                                            | the behaviour, in one folder per concern: attachments, browse, changeAttribution, editor, export, history, move, navigation, node, note, search, table, tags, trash, tree, ui                                                                                                                                                                                                                     |
| `src/components/`                                          | Quasar dialogs and layouts (desktop and mobile), tree panel, notes panel, search bar, tag dialogs, one `MenuList.vue` (`variant: 'bar' \| 'drawer'`, renders `item.tooltip`)                                                                                                                                                                                                                      |
| `src/api/`                                                 | the HTTP half: `client.ts`, `paging.ts`, `permissionRefusal.ts`, `revisionAdoption.ts`, `endpoints/` (one thin wrapper per address group), `generated/api-types.ts` (typed shapes generated from `docs/api/openapi.json` -- tracked, and not yet imported by the app)                                                                                                                             |
| `src/stores/`                                              | Pinia, one store per concern: `session`, `user`, `notes`, `tree`, `editor`, `properties`, `tags`, `trash`, `ui`                                                                                                                                                                                                                                                                                   |
| `src/models/`                                              | hand-written mirrors of the Java DTOs -- these are what the app actually imports today. The generated `api-types.ts` beside them is the shape the OpenAPI half produces; which one becomes authoritative is an open ruling, not a finished migration                                                                                                                                              |
| `src/i18n/`                                                | `messages.ts` reading the `messages/` folder the words are split into, plus `locale.ts`, which names the **nine** locales (`en`, `fr`, `de`, `es`, `pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR`). Hand-rolled on purpose: `grep -c vue-i18n package.json` answers 0, exactly as ruled                                                                                                                    |
| `src/flags.ts`                                             | the feature-flag mechanism: a feature is chosen by name and read once per feature, never inherited                                                                                                                                                                                                                                                                                                |
| `src/mappers/`, `src/router/`, `src/utils/`, `src/assets/` | the small supporting halves                                                                                                                                                                                                                                                                                                                                                                       |
| `e2e/`                                                     | the Playwright specs and `e2e/helpers/`                                                                                                                                                                                                                                                                                                                                                           |

## The editor's assets are local

KaTeX / Mermaid / Graphviz / highlight.js are **not** fetched from Vditor's default CDN. `cdn: '/vditor'` is set
in `src/features/editor/useMarkdownEditor.ts` and in `src/features/history/useHistoryPreview.ts`, and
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
