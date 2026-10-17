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
