# NoteNode frontend

Vue 3 + TypeScript + Vite SPA, UI kit **Quasar** (PrimeVue is fully gone — the last
`pi pi-*` icon names left `src/views/Browse.vue` in P3.1, `docs/HANDOFF.md` §0.8). Markdown editing
is Vditor.

## Setup

```bat
copy .env.example .env.local      REM .env.local is git-ignored; set VITE_BACKEND_URL there
npm install
npm run dev -- --host
```

`vite.config.ts` reads `VITE_BACKEND_URL` and proxies `/api/*` to the backend
(`/api/notes` → `http://<backend>/notes`). Nothing is hardcoded any more.

## Scripts

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Vite dev server (5173) with the `/api` proxy   |
| `npm run build`   | `vue-tsc -b` type check, then production build |
| `npm run preview` | serve the production build                     |

## Layout today

| Path                                                     | Content                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/views/Browse.vue`                                   | the whole note-taking screen (≈2 300 lines — split in **P4**)                                                                                                                                                                                                                          |
| `src/views/Home.vue`, `HelpPage.vue`, `NotFoundPage.vue` | landing + the `/help` page (added in **P3.2**) + catch-all. Routes are `/`, `/home`, `/help`, `/browse`, `*:catchAll` — there is **no `/login`**: `Login.vue` was orphaned dead code and is deleted (decision D14); the only login path is `${VITE_BACKEND_URL}/check-auth?redirect=…` |
| `src/components/*`                                       | Quasar dialogs, tree/notes layouts, search bar, one `MenuList.vue` (`variant: 'bar' \| 'drawer'`, renders `item.tooltip` — since P3.3)                                                                                                                                                 |
| `src/services/*`                                         | thin axios wrappers (`/api/...`) + client-side tree helpers                                                                                                                                                                                                                            |
| `src/stores/*`                                           | Pinia: `session`, `user` only (notes/tree live in component state until **P4**)                                                                                                                                                                                                        |
| `src/models/*`                                           | hand-written mirrors of the Java DTOs (replaced by OpenAPI codegen in **P6**)                                                                                                                                                                                                          |

## Runtime dependency worth knowing

KaTeX / Mermaid / Graphviz / highlight.js assets are loaded by Vditor from its **default CDN**
(no `cdn` option is set, nothing is vendored). Offline or intranet use breaks until **P7.1**.

---

## Added forward 2026-11-14 (A8) -- the last paragraph above is no longer true, and three things are missing

Everything above stands exactly as committed, including the closing paragraph that says Vditor's KaTeX / Mermaid / Graphviz / highlight.js assets "are loaded by Vditor from its **default CDN** (no `cdn` option is set, nothing is vendored). Offline or intranet use breaks until **P7.1**." That sentence is named here rather than retyped there (house rule: committed text is never rewritten, a correction is written forward).

### The CDN sentence is closed by measured work, not by this paragraph

- **A `cdn` option IS set.** `src/features/editor/useMarkdownEditor.ts:157` reads `cdn: '/vditor'`, and `src/features/history/useHistoryPreview.ts:167` reads the same -- so the editor and the history preview both take their assets from **this origin**, not from `unpkg.com`.
- **The assets ARE vendored.** `scripts/sync-vditor-assets.sh` (77 lines, `P7` row 1, `ASK 45` ruled **"(c)"**) copies Vditor's whole runtime asset tree out of `node_modules` into this app's own public directory, so every URL Vditor builds resolves against this origin; the built `frontend/notenode-app/dist/vditor` then carries **531** files (counted at this stop) beside the `vditor` package at **4.0.1** in `package.json`.
- **`P7` landed and is tagged** (`v0.6.0-p7-signoff` on `a6f7ed4`), so the "until P7.1" future in that sentence has passed. Its **one parked row** is `ROW 6`, and its checker `scripts/cdn-audit.py` (294 lines) **answers `exit 1` by design** while that row stays parked -- a red answer from it is a record, not a defect (`docs/P7-PLAN.md`).
- **One reading this pass takes and does not judge:** `grep -rl unpkg frontend/notenode-app/dist` still matches **7** files -- the vendored Vditor bundle itself (`dist/vditor/dist/index.js`, `index.min.js`, `method.js`, `method.min.js`, `js/wavedrom/wavedrom.min.js`, `types/index.d.ts`) and the application chunk `dist/assets/index-CmNxVAm.js`. A string inside a vendored bundle is not the same thing as a request to that host, and **no claim is made here either way**: it is written so a later hand measures it instead of rediscovering it.

### The commands this file never carried

| What | The command | What it costs |
|---|---|---|
| Dev run | `npm run dev -- --host` (vite on **5173**) | vite is the owner's process; stop it before any `npm install / uninstall / ci` (gotcha G30) |
| The five frontend gates | `npm run test` / `typecheck` / `lint` / `format:check` / `build`, or `bash scripts/gate.sh frontend` from the repository root | each run writes its own folder under `logs/gate/` (**156** at this writing, newest `20261114-232127`) |
| The browser harness | `npm run test:e2e` (`playwright test`) -- **9 spec files, 26 tests** in `e2e/` | it drives the LIVE stack: vite 5173 -> the host at 8086 -> the container application -> its database and its object store. It needs a captured session, and a capture is a login at the owner's hand |
| The flag file | `src/flags.ts` (**124** lines, **11** lines naming a `VITE_FEATURE_*` name) | a feature is chosen by name and read once per feature, never inherited |
| The language half | `src/i18n/`: `messages.ts` (466 lines) reading the `messages` folder (**28** files the words are split into), plus `locale.ts` (**378**, pinned under 400 by `locale.test.ts:869`) | `locale.ts` names **nine** locales (`en`, `fr`, `de`, `es`, `pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR`), hand-rolled -- `grep -c vue-i18n package.json` answers **0**, exactly as ruled |

### The one line that quietly decides whether the app works in dev

`vite.config.ts` (**83** lines) proxies `/api` with **no `rewrite` rule** -- `grep -n rewrite` answers 4 hits and all four are comments. `/api` therefore travels intact and is cut once, by the half that carries a `location /api/`: today `VITE_BACKEND_URL` points at the **container host on 8086**. If it is ever pointed at a raw application door (the native **8085** or the container's published **8087**), those halves map their routes with **no** `/api` and this proxy line has to grow a `rewrite` again -- that is a ruling, not a default a file may take. Measured at this stop: `5173/api/notes` **401**, `8086/api/notes` **401**, `8086/notes` **200 `text/html`** (the SPA answering where an application was asked -- the shape the removed rewrite produced). `docs/DEPLOY-PLAN.md` section 41 holds the whole record and `ASK 215` "A" is the ruling.

### What this section does not do

An append at the end of this file: 0 line above it was edited, moved or removed, including the CDN paragraph it supersedes. It installs nothing and runs nothing: 0 `npm` run, 0 gate, 0 test, 0 build, 0 browser act, 0 dependency fetched, 0 container touched, 0 credential read or printed, 0 byte of `.env.local` or `e2e/.auth/state.json` opened. No tag, branch, merge or push (23 tags, 0 at HEAD, 0 remotes). Docs path only, staged by that path and by that path alone, never `-A`. ASCII only, 0 CR.

**CROSS-REF RE-TAKE 2026-11-15 (new text at the end of this file; 0 line above it edited, moved or removed).** The table row at `:30` names `src/views/Browse.vue` as "the whole note-taking screen (~2 300 lines -- split in P4)". **That path no longer exists**: `git mv` at `077c369` (`P4.collapse-1`) renamed it, and `ls frontend/notenode-app/src/views` today answers four files -- `BrowseView.vue`, `HelpPage.vue`, `Home.vue`, `NotFoundPage.vue`. The row at `:31` names three of those four and is silent about `BrowseView.vue`, which is the one that carries the screen today. Named here rather than retyped there. Same pass, same commands, for the row at `:63`: `src/i18n/messages.ts` **466 lines**, the `src/i18n/messages/` folder **28 files**, `src/i18n/locale.ts` **378 lines** -- **all three MATCH** (`wc -l < frontend/notenode-app/src/i18n/messages.ts`, `ls frontend/notenode-app/src/i18n/messages | wc -l`, `wc -l < frontend/notenode-app/src/i18n/locale.ts`), and the row at `:51` still matches too (`scripts/sync-vditor-assets.sh` **77 lines**, `dist/vditor` **531 files**, vditor **4.0.1**). Docs path only, staged by that path alone, never `-A`; 0 test run and 0 gate owed by a docs path; ASCII only, 0 CR. -- 2026-11-15
