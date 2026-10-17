# NoteNode frontend

Vue 3 + TypeScript + Vite SPA, UI kit **Quasar** (PrimeVue was dropped; a few leftovers are
removed in P3 of [`../docs/MASTER_PLAN.md`](../docs/MASTER_PLAN.md)). Markdown editing is Vditor.

## Setup

```bat
copy .env.example .env.local      REM .env.local is git-ignored; set VITE_BACKEND_URL there
npm install
npm run dev -- --host
```

`vite.config.ts` reads `VITE_BACKEND_URL` and proxies `/api/*` to the backend
(`/api/notes` → `http://<backend>/notes`). Nothing is hardcoded any more.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server (5173) with the `/api` proxy |
| `npm run build` | `vue-tsc -b` type check, then production build |
| `npm run preview` | serve the production build |

## Layout today

| Path | Content |
|---|---|
| `src/views/Browse.vue` | the whole note-taking screen (2 295 lines — split in **P4**) |
| `src/views/Home.vue`, `NotFoundPage.vue` | landing + catch-all (`/login` and `/help` are referenced but **not declared** — fixed in **P3**) |
| `src/components/*` | Quasar dialogs, tree/notes layouts, search bar, menus |
| `src/services/*` | thin axios wrappers (`/api/...`) + client-side tree helpers |
| `src/stores/*` | Pinia: `session`, `user` only (notes/tree live in component state until **P4**) |
| `src/models/*` | hand-written mirrors of the Java DTOs (replaced by OpenAPI codegen in **P6**) |

## Runtime dependency worth knowing

KaTeX / Mermaid / Graphviz / highlight.js assets are loaded by Vditor from its **default CDN**
(no `cdn` option is set, nothing is vendored). Offline or intranet use breaks until **P7.1**.
