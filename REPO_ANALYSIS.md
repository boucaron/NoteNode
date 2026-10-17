# NoteNode — Repository Audit & Gap Analysis

> Auto-generated audit of `boucaron/NoteNode` (branch `master`, last commit `89560d5` — "Update deps for quasar", 2026-08-08).
> Everything below is derived from reading the actual source, SQL and config — not from the README alone.

---

## 0. Résumé (short summary)

**NoteNode** is a self-hosted, personal knowledge-base / hierarchical note-taking app: a Vue 3 + Quasar SPA with a Vditor Markdown editor (KaTeX, Mermaid, Graphviz) on the front, a Spring Boot 3.5 REST API with PostgreSQL (hierarchy + full-text search + trigger-based version history) and MinIO object storage (SHA-256 deduplicated attachments) on the back, and Keycloak for SSO/OAuth2 login.

**What it is good at today:** the core note CRUD, the tree of folders ("notenodes"), Markdown editing with rich blocks, deduplicated file attachments, automatic full version history at DB level, and a real SSO-backed login.

**What it is not yet:** a multi-user product. Data is **global** (no `user_id` on notes/nodes — every authenticated user sees and can edit/delete everything), history is **read-only** (you can view versions, never restore them), and node deletion is a **hard cascade delete** that silently wipes whole subtrees. On the engineering side it is a **single-developer prototype**: ~7k LOC, 333 commits, **zero tests, zero CI, no containers for the app, no API docs, no migrations tool**, secrets committed in plain text, and several half-migrated PrimeVue→Quasar leftovers that currently do not compile/run.

Verdict: **a solid, coherent v0.1 personal tool; not production-ready and not yet multi-tenant.**

---

## 1. Repository at a glance

| Item | Value |
|---|---|
| Type | Full-stack web app, self-hosted, personal/PKM note-taking |
| Layout | `backend/` (Spring Boot), `frontend/notenode-app/` (Vue 3 SPA), `setup/` (SQL + dumps + docker file), `NoteNode/` (empty stray dir) |
| Licence | MIT (`LICENSE.md`) — note: `LICENSE.md~` backup file is also committed |
| Age / activity | 2024-12-15 → 2026-08-08, **333 commits**, single author (Julien BOUCARON) |
| Backend size | 29 Java files, ~2 013 LOC, 22 mapped HTTP endpoints |
| Frontend size | 41 `.vue`/`.ts` files, ~4 906 LOC (`views/Browse.vue` alone = 2 295 LOC) |
| DB size | 5 `.SQL` files, ~700 LOC (dump of schema + grants + users) |
| Tests | **0** backend tests, **0** frontend tests (no `src/test`, no `*.spec.ts`) |
| CI/CD | **none** (no GitHub Actions/GitLab/Jenkins, no pipeline files) |
| Packaging | Spring Boot Maven plugin only; no Dockerfile for app, no `docker-compose` |
| Repo hygiene | No root `.gitignore`; `backend/target/`, `backend/output*`, `*.~` editor backups, `.vscode/` appear as untracked noise |

---

## 2. What the product actually does (feature inventory)

| # | Feature | Where it lives | Status | Notes |
|---|---|---|---|---|
| 1 | Hierarchical folder tree (`notenode`, self-referencing parent) | `NoteNodeRepository` (recursive CTE), `q-tree` in `DesktopLayout.vue` / `MobileLayout.vue` | ✅ working | Root = `parent_id IS NULL`; only `active = TRUE` nodes returned |
| 2 | Create / rename / delete nodes | `NoteNodeController`, `NodeService.ts`, 3 dialogs | ✅ working | Delete = hard delete + SQL `ON DELETE CASCADE` |
| 3 | Notes attached to a node | `NoteController` `/notes/parent/{id}`, `NoteService.getNotesByParent` | ✅ working | Loaded lazily when a tree node is clicked |
| 4 | Create note | `POST /notes`, `NewNoteDialog.vue` (Alt+N) | ✅ working | Requires a selected parent node |
| 5 | Edit + save note content | Vditor editor in `Browse.vue`, `handleSaveNote()` (Alt+W + toolbar button) | ✅ working | Save reuses `POST /notes` (JPA merge → UPDATE); no dedicated PUT/PATCH |
| 6 | Rename note | `PATCH /notes/{id}/rename` (Alt+R / F2) | ✅ working | Title-only update |
| 7 | Move note to another node | `PATCH /notes/{noteId}/move/{newParentUUID}` + second tree in `MoveNoteDialog.vue` | ✅ working | Guards against unsaved changes |
| 8 | Delete note | `DELETE /notes/{id}` (Alt+D) | ⚠️ risky | Physical delete; archive only via DB trigger |
| 9 | Markdown WYSIWYG + IR + preview editing | Vditor 3.11 toolbar (desktop + compact mobile toolbars) | ✅ working | Custom SVG toolbar entries for Save / Attachments |
| 10 | Math (KaTeX), diagrams (Mermaid), Graphviz, code highlighting | Vditor fenced blocks ```math / ```mermaid / ```graphviz | ⚠️ works, but CDN-dependent | No `cdn:` override in code → assets pulled from Vditor's default CDN (jsDelivr) at runtime; offline/intranet deploy breaks |
| 11 | Emoticons / tables / quotes / lists | Vditor built-in toolbar | ✅ working | |
| 12 | Attachments (images, PDF, Office, audio, video) | `NoteAttachmentController` + MinIO + `AttachmentDialog.vue` | ✅ working | SHA-256 dedup, drag/drop & toolbar upload, auto-insert Markdown link |
| 13 | Attachment deduplication | `AttachmentManagerService.uploadAndRegisterAttachment` (`isDuplicated` flag) | ✅ working | Content-addressed storage; MinIO rollback if the DB insert fails |
| 14 | Attachment list / soft-delete / restore | `GET /attachments/list`, `DELETE /attachments/softdelete/{sha}`, `POST /attachments/restore/{sha}` | ⚠️ partial | Soft delete exists, no purge/GC job, no note↔attachment link |
| 15 | Version history of a note (INSERT/UPDATE/DELETE) | PostgreSQL triggers → `note_history`, `GET /notesHistory/{noteId}`, `HistoryDialog.vue` | ⚠️ read-only | Versions browsable in a second Vditor instance; **no restore/diff** |
| 16 | Version history of a node | DB triggers → `notenode_history` | ❌ orphaned | Table is populated but has **no entity, repository or endpoint** |
| 17 | Search | Frontend: instant client-side filter of tree + current notes titles; Backend: `GET /notes/search` Postgres full-text | ⚠️ fragile | Backend uses `to_tsquery(lang, :query)` with raw user text → phrases/operators/special chars throw; should be `plainto_tsquery` + escaping |
| 18 | Global search bar with suggestions (tree + local notes + FTS results) | `SearchBar.vue` + `searchItems()` + `onAutocompleteSelect` | ✅ working | FTS hits reload the owning node first, then open the note |
| 19 | Breadcrumb of the current note path | `computeBreadcrumb()` | ✅ working | Legacy PrimeVue-style model name, rendered as Quasar breadcrumb |
| 20 | Dark / day mode, font size +/-/reset | `dayMode()`, `nightMode()`, `handleFont*` | ✅ working | Applies to Quasar theme **and** Vditor theme |
| 21 | Resizable sidebar | `startResize/onResize/stopResize` | ✅ working | Desktop only |
| 22 | Responsive layout (tree / editor / assistant panes on mobile) | `MobileLayout.vue`, `modeLabel` | ✅ working | Mobile switches one pane at a time |
| 23 | Menu bar (desktop dropdowns + mobile drawer) + keyboard shortcuts | `AppMenuBar.vue` (desktop), `MenuRenderer.vue` (drawer), `modelItems`, `handleKeyDown` | ⚠️ partial | Cut/Copy/Paste are `console.log()` stubs; "Help → Documentation" has no command; tooltips never rendered |
| 24 | SSO login via Keycloak (OAuth2 authorization code) | `SecurityConfig`, `AuthController /check-auth`, router guard | ✅ working | Server-side session; SPA never sees the JWT |
| 25 | Session-expiry UX (dialog with countdown / extend) | `SessionTimeoutDialog.vue`, `cookieTools.ts` | ❌ broken | Not routed/registered, depends on PrimeVue (not installed) and on store members that do not exist |
| 26 | About dialog with logged user | `AboutDialog.vue` | ⚠️ partial | `user` is never filled (`user = ref('')`), `useUserStore()` is called but never populated |
| 27 | Unsaved-changes guard when switching notes/moving | `hasContentChanged()` + `$q.dialog` | ✅ working | Only on row-click, search-select and move — **not** on tree-node change |
| 28 | AI assistant panel | `toggleAssistant`, `DesktopLayout`/`MobileLayout` assistant pane | ❌ placeholder | Renders literally `<p>I am your assistant!</p>`; no backend, no model list |

---

## 3. Backend REST API map

| Method | Path | Purpose | Auth | Return contract issues |
|---|---|---|---|---|
| `GET` | `/check-auth` | Session probe + OAuth2 login trigger + optional `redirect` | Public-ish (`/login/**` permitAll, else authenticated) | Large commented-out block (token cookies) left in code |
| `GET` | `/notenodes/active` | Full active node tree (recursive CTE) | Authenticated | No pagination/depth limit |
| `POST` | `/notenodes` | Create node | Authenticated | No validation of name/parent existence |
| `PATCH` | `/notenodes/{id}/rename` | Rename node | Authenticated | Returns plain `String` in error branches |
| `DELETE` | `/notenodes/{id}` | Delete node | Authenticated | **Hard delete, cascades to children + notes** |
| `GET` | `/notes/sorted` | All notes ordered by parent | Authenticated | Unused by the SPA today; unbounded |
| `GET` | `/notes/parent/{parentNoteNodeId}` | Notes of one node (active only) | Authenticated | No pagination |
| `POST` | `/notes` | Create **or** update note (merge) | Authenticated | Ambiguous verb; no `@Valid`; no optimistic lock |
| `PATCH` | `/notes/{noteId}/rename` | Rename note | Authenticated | — |
| `PATCH` | `/notes/{noteId}/move/{newParentUUID}` | Reparent note | Authenticated | No cycle/ownership checks needed, but none either |
| `DELETE` | `/notes/{noteId}` | Delete note | Authenticated | Physical delete |
| `GET` | `/notes/search?query=` | Postgres full-text search | Authenticated | Raw `to_tsquery` → 500 on odd input |
| `GET` | `/notesHistory/{noteId}` | Version list for one note | Authenticated | No node history equivalent |
| `POST` | `/attachments/upload` | Upload file → SHA-256 → MinIO + metadata | Authenticated | Opens the multipart stream twice (`sha256()` closes a stream) |
| `GET` | `/attachments/download/{sha256}` | Stream file with `Content-Disposition` | Authenticated | Used directly as `<img src>` → only works via the dev proxy |
| `GET` | `/attachments/list` | Active attachments | Authenticated | Global list, not per note/user |
| `DELETE` | `/attachments/softdelete/{sha256}` | Mark deleted | Authenticated | Object stays in MinIO forever |
| `POST` | `/attachments/restore/{sha256}` | Restore | Authenticated | — |
| `POST` | `/minio/upload` | Raw MinIO upload (filename-keyed) | Authenticated | ⚠️ dead/experimental, overwrites by filename |
| `GET` | `/minio/download/{fileName}` | Raw MinIO download | Authenticated | Returns `InputStream`/`null` → 200 empty on error |
| `GET` | `/minio/exists/{fileName}` | Existence probe (`strict` flag) | Authenticated | ⚠️ dev helper |
| `GET` | `/log` | Emits one log line per level | Authenticated | ⚠️ demo endpoint |
| — | `/unauthenticated` | Referenced in `SecurityConfig` permitAll | Public | Endpoint does not exist |

Roles from Keycloak (`realm_access` / `resource_access`) **are parsed** into `ROLE_*` authorities, but **no endpoint uses them** (`@PreAuthorize` appears nowhere) → effectively "all authenticated users are admins".

---

## 4. Data model (PostgreSQL)

| Table | Key columns | Purpose | Notes |
|---|---|---|---|
| `notenode` | `id uuid`, `name`, `parent_id → notenode(id) ON DELETE CASCADE`, `create_date`, `active bool` | Folder tree | Self-referencing; index on `parent_id` |
| `note` | `id uuid`, `title varchar(255)`, `content text`, `parent_notenode_id → notenode(id) ON DELETE CASCADE`, `create_date`, `active bool`, `search_vector tsvector`, `lang regconfig='english'` | The note itself | GIN index on `search_vector`; index on `parent_notenode_id` |
| `note_history` | `id uuid`, `note_id`, `title`, `content`, `parent_notenode_id`, `create_date`, `active`, `operation varchar(10)`, `version_id → note_history(id)` | Immutable audit/version chain | Filled by `AFTER INSERT/UPDATE/DELETE` triggers; `version_id` forms the chain |
| `notenode_history` | same idea for nodes (+ `parent_id → notenode`) | Node versioning | **Populated but never exposed by the API** |
| `notenode_attachments` | `sha256_signature varchar(64) PK`, `filename`, `size_bytes`, `mime_type`, `created_at timestamptz`, `is_deleted bool` | Content-addressed file metadata (object name = SHA-256 in MinIO) | Index on `is_deleted`; **no link to a note** |
| `users` (in `keycloakSchema.SQL`, keycloak DB) | `application_user_id`, `keycloak_user_id`, `username`, `email`, `roles jsonb`, `keycloak_groups jsonb`, `department` | Application↔Keycloak user mapping | ❌ Unused by the backend (no entity, no repository) |
| Extensions | `uuid-ossp`, `unaccent` | UUID generation, accent-insensitive search | `unaccent` installed but **not chained** into the text-search config → accents are not folded |

DB-side logic: 6 history triggers + 1 `update_search_vector()` trigger; grants scoped to a dedicated `notenode` role. **No Flyway/Liquibase** — schema is applied by hand from `setup/sql/createSchema.SQL`.

---

## 5. Core technology stack

| Layer | Technology | Version | Role | Comment |
|---|---|---|---|---|
| SPA framework | Vue 3 + TypeScript | vue 3.5.40, TS ^5.8 | UI | Composition API mixed with legacy `defineComponent` |
| Bundler | Vite | ^8.0 | Dev/build | Dev-only `/api` proxy to `http://192.168.178.x:8080` (now `VITE_BACKEND_URL`, default `http://localhost:8085`) |
| UI kit | Quasar (`q-tree`, `q-table`, `q-dialog`, `q-menu`, Dark/Notify/Dialog) | 2.24.0 | Layout & components | **Migration from PrimeVue is incomplete** |
| State | Pinia (`session`, `user` stores) | 3.0.4 | Only auth/session state | Notes/tree state lives in component refs, not stores |
| Routing | vue-router (`createWebHistory`) + global `beforeEach` auth guard | 5.2.0 | 3 real routes (`/`, `/home`, `/browse`) + catch-all | `/login` and `/help` are linked but **not declared** |
| HTTP | axios | 1.19.0 | All calls go to `/api/...` with `withCredentials` | No interceptor for 401/refresh |
| Editor | Vditor (+ KaTeX, Mermaid, Graphviz, highlight.js, emojione) | 3.11.2 | Markdown IR editor + preview | `patches/vditor/dist/index.css` exists but **no `patch-package` postinstall** → patch is never applied |
| Backend framework | Spring Boot | parent 3.5.16 (pom property says 3.5.15 — inconsistent) | REST API | Java 17 |
| Persistence | Spring Data JPA / Hibernate + PostgreSQL driver | Boot-managed / Postgres 16 | ORM + native queries | `ddl-auto: validate` — schema owned by SQL scripts |
| Security | Spring Security + `oauth2-client` + `spring-security-oauth2-resource-server` | Boot-managed | Keycloak OIDC login + JWT resource server | CSRF disabled globally |
| Identity | Keycloak (realm `notenode`, client `notenode_backend`) | external | SSO | Issuer default `http://192.168.178.x:8081/realms/notenode`; **no realm export in repo** |
| Object storage | MinIO Java client + OkHttp/OkIO | minio 8.6.0 | Attachment blobs | Bucket auto-created at startup |
| Search | PostgreSQL FTS (`tsvector` + GIN + `to_tsquery`) | — | Note search | No synonym/dictionary tuning |
| Logging | SLF4J + Logback (Boot default); `log4j2.version` property declared but unused | — | — | `spring.security` at DEBUG level in committed config |
| Supply chain | OWASP dependency-check-maven (CVSS ≥ 7 fails build) | 12.2.2 | SCA | Runs at `verify`; **NVD API key is hardcoded in `pom.xml`** |

Runtime topology (as described in `backend/README.md`): Postgres 5432 + MinIO 9000 + Keycloak 8081 (`kc.bat start-dev`) + backend 8080 + SPA 5173 — all Windows/`.bat`-oriented, LAN-IP hard-coded. *(P1 changed the backend port to **8085**: 8080 on this machine belongs to an unrelated OpenAI-compatible server.)*

---

## 6. Frontend component inventory

| File | Lines | Role | State |
|---|---|---|---|
| `views/Browse.vue` | 2 295 | The whole app: tree, notes table, editor, menus, dialogs, search, theme, resize, shortcuts | ⚠️ god-component, prime refactor target |
| `components/DesktopLayout.vue` | 188 | 3-pane layout (tree+notes / editor / assistant) | Assistant pane = placeholder text |
| `components/MobileLayout.vue` | 175 | Single-pane mobile switcher | Assistant pane = placeholder text |
| `components/HistoryDialog.vue` | 310 | Version list + second Vditor to view a version | View-only, no restore/diff |
| `components/AttachmentDialog.vue` | 122 | Browse/select existing attachments → insert Markdown link | Insert logic duplicated with upload callback |
| `components/MoveNoteDialog.vue` | 129 | Second tree to pick a new parent | OK |
| `RenameNote / NewNote / DeleteNote / RenameNode / NewNode / DeleteNode` dialogs | 86–108 each | CRUD prompts | OK |
| `AppMenuBar.vue` + `MenuRenderer.vue` | 70 / 100 | Menu model → Quasar dropdowns | `pi pi-*` icons from PrimeVue era → icons don't render |
| `SearchBar.vue` | 86 | Debounced autocomplete suggestions | Same PrimeVue-icon leftovers |
| `AboutDialog.vue`, `NetworkErrorDialog.vue`, `Footer.vue` | 40–64 | Misc | `Footer` imported but commented out in `App.vue` |
| `SessionTimeoutDialog.vue` | 67 | Session countdown | ❌ broken (PrimeVue import, missing store members), untracked file |
| `views/Home.vue` / `views/Login.vue` / `views/NotFoundPage.vue` | 34–60 | Landing + fake login | ❌ `/login` and `/help` routes are not declared; `Login.vue` calls `sessionStore.resetSession()` which does not exist |
| `services/*.ts` (note, node, nodeTree, tree, attachment, cookieTools) | 10–76 | Thin axios wrappers + tree building + client tree removal | `cookieTools` is dead code (commented out in the router) |
| `models/*.ts`, `mappers/nodeMapper.ts` | 6–11 each | TS mirrors of the Java DTOs | Manually duplicated (no OpenAPI-generated types) |

---

## 7. Ops / environment assets

| Asset | Path | Purpose | Status |
|---|---|---|---|
| Postgres Dockerfile | `setup/docker/postgresql.dockerfile` | Postgres 16 image, `COPY ./sql/*.sql /docker-entrypoint-initdb.d/` | ⚠️ build-context path mismatch (`./sql/...` relative to `setup/`, but the Dockerfile sits in `setup/docker/`); `POSTGRES_USER=notenodeadm` ≠ `notenode` used by the app; init scripts run as superuser so `user.SQL`/grants are partially redundant |
| Schema scripts | `setup/sql/createSchema.SQL`, `attachmentsSchema.SQL`, `user.SQL`, `keycloakSchema.SQL` | Manual bootstrap | No versioning, no migration path |
| Windows helpers | `setup/sql/script.bat`, `scriptKeycloak.bat`, `setup/dumps/backup.bat` | DB create + `pg_dump` backups | `.bat`-only; `scriptKeycloak.bat` is uncommitted |
| DB backups | `setup/dumps/*.tar` (+ `keycloak_backup`, `nodenode_backup` folders) | Binary DB dumps **committed to Git** | ❌ should not be in VCS (contains user data + credentials) |
| App containers | — | — | ❌ none (no Dockerfile for backend/frontend, no `docker-compose.yml`) |
| CI/CD | — | — | ❌ none |
| Environment config | `backend/src/main/resources/application.yaml`, `frontend/notenode-app/.env.local` | DB/Keycloak/MinIO endpoints and credentials | ❌ hardcoded LAN IPs and secrets |

---

## 8. Missing — functional / product gaps

| Gap | Detail | Impact | Suggested fix |
|---|---|---|---|
| **No ownership / tenancy** | `note` and `notenode` have no `owner_id`/`created_by`; `users` table exists but is unused | All authenticated users share one global workspace; any user can delete everything | Add `owner_id` (Keycloak `sub`), filter every query, enforce with a `Specification`/`@PreAuthorize` |
| **Roles parsed but never enforced** | Converter builds `ROLE_*`, no `@PreAuthorize` anywhere | No admin/editor/read-only distinction | Add method security + role mapping in Keycloak realm |
| **History is view-only** | `/notesHistory/{noteId}` only lists | Cannot recover a previous version | Add `POST /notes/{id}/restore/{historyId}` + unified diff view |
| **Node history orphaned** | `notenode_history` filled by triggers, no entity/API | Tree changes untraceable from the UI | Mirror `NoteHistory` as `NoteNodeHistory` + endpoint |
| **Hard delete with cascade** | `ON DELETE CASCADE` on notes **and** child nodes | Deleting a root node wipes the entire subtree instantly | Flip `active=false` (flag already exists, unused) → soft delete + trash view |
| **No node move/reorder endpoint** | Notes can move, nodes cannot | Tree can never be reorganised | `PATCH /notenodes/{id}/move/{newParentId}` + cycle detection |
| **No note content PATCH** | Update hidden inside `POST /notes` | Non-idiomatic API, easy to duplicate/conflict | `PUT /notes/{id}` / `PATCH /notes/{id}` |
| **No optimistic locking** | No `@Version` column on `Note` | Concurrent tabs silently overwrite each other | Add `@Version int version` + 409 handling |
| **No note↔attachment link** | Attachments are a flat global list | Orphan files, no per-note attachment view, no GC | Join table `note_attachment(note_id, sha256_signature)` + reference counting + purge job |
| **No export/import** | Home page promises "export markdown"; only Vditor's own client-side export exists | No backup/portability, no Obsidian compatibility | `GET /notes/{id}/export`, bulk ZIP export, Markdown import |
| **No tags / bookmarks / pinning / favorites** | — | Only tree navigation available | Add tags table + filter UI |
| **No pagination or limits** | `/notenodes/active`, `/notes/sorted`, `/notes/parent/{id}`, `/attachments/list` all unbounded | Slow/very large payloads on big datasets | Spring Data `Pageable` + `q-table` pagination |
| **Search quality** | raw `to_tsquery(lang, :query)`; `unaccent` not chained; no ranking/highlight | Errors on `& ! ( )` etc., no relevance order, no snippet | `plainto_tsquery`/`websearch_to_tsquery`, ts_headline, escape input |
| **No auto-save / drafts** | Manual save only (Alt+W) | Work loss on crash/tab close | Debounced autosave + local draft cache + conflict banner |
| **No unsaved-changes guard on tree switch** | Guard exists for note row-click/move, not for `onNodeSelect` | Silent discard when clicking another folder | Reuse `hasContentChanged()` in node selection |
| **No i18n** | Vditor `lang: 'en_US'`, UI strings hard-coded | FR/EN author, no localisation | vue-i18n |
| **AI assistant** | Placeholder panel only, menu/mobile mode wired to it | Advertised capability, not delivered | Implement `/assistant` backend (or remove the toggle) |
| **No audit of *who*** | History has no `changed_by` | No accountability in a multi-user setup | Add `changed_by` to both history tables |
| **No rate limiting / audit log / CSRF** | `csrf.disable()`, no filters | Weaker posture for an internet-facing deployment | Re-enable CSRF for cookie/session flows or move to pure Bearer; add rate limit |

---

## 9. Missing — engineering & delivery gaps

| Area | Current state | What's missing |
|---|---|---|
| Unit tests | none (`spring-boot-starter-test` declared, no `src/test`) | Controller/service tests, `@DataJpaTest`, trigger tests |
| Integration / E2E | none | Testcontainers (Postgres+MinIO+Keycloak), Playwright/Vitest for the SPA |
| CI/CD | none | Build + test + OWASP dependency-check + lint on every push |
| API documentation | none | springdoc-openapi → Swagger; generated TS clients (models are hand-mirrored today) |
| DB migrations | raw `.SQL` dumps, `ddl-auto: validate` | Flyway versioned migrations (V1__init, V2__…) |
| Containerisation | Postgres-only Dockerfile with a broken COPY path | Backend + frontend images, `docker-compose.yml` (postgres, minio, keycloak, backend, frontend), realm `import` JSON |
| Frontend tooling | no ESLint, no Prettier, no type-check in CI, `vue-tsc -b` in `build` only | Lint/format/typecheck gates |
| Error handling | No `@RestControllerAdvice`; services swallow exceptions and return `null`/`false`; mixed `String` vs JSON bodies | Global handler + problem-detail DTOs + correct status codes |
| Validation | no `@Valid`/`jakarta.validation` anywhere | Title length/blank rules, content limits, UUID validation |
| Configuration | Hardcoded IPs (`192.168.178.x`) in `application.yaml`, `vite.config.ts`, CORS list, `postLogoutRedirectUri`, `.env.local` | `.env.example` + profile-based configs (`dev`, `prod`) + all values env-driven |
| Secrets | DB `changeme`, Keycloak client secret, MinIO access/secret, NVD API key — all committed; DB dumps committed | Externalise (Vault/env), rotate what is in history, add `.gitignore` |
| Repo hygiene | no root `.gitignore`; untracked `LogController.java`, `MinioController.java`, `SessionTimeoutDialog.vue`, `cookieTools.ts`, `utils/`, `public/`; `*.~` backups; stray empty `NoteNode/`; `backend/output*`, `target/` | `.gitignore`, remove backups, commit or delete WIP |
| Architecture | `Browse.vue` = 2 295 LOC doing everything; stores only hold session/user | Split into composable-based feature modules + Pinia stores for tree/notes/attachments |
| Observability | `application.yaml` logging levels only | Actuator health/metrics, structured logging, correlation IDs |
| Docs | READMEs are aspirational/stale (README claims PrimeVue 4.x; the code is Quasar now) | Setup guide with versions, architecture diagram, screenshots, CHANGELOG |
| Versioning | backend `0.0.1-SNAPSHOT`, frontend `0.0.0`, About dialog "Version: 0.0.0", no tags | Semantic version + git tags + release notes |
| Editor patch | `patches/vditor/dist/index.css` present | `patch-package` + `postinstall` script, otherwise the patch is silently ignored |

---

## 10. Dead / broken / risky code inventory

| Location | Issue | Severity |
|---|---|---|
| `views/Home.vue` → `router.push('/login')`, `'/help'` | Routes never declared → lands on `NotFoundPage` | High (broken UX) |
| `views/Login.vue` → `sessionStore.resetSession()` | Method absent from the `session` store | High (runtime error) |
| `components/SessionTimeoutDialog.vue` | Imports `primevue/dialog` + `primevue/button` (PrimeVue is **not** in `package.json`) and uses `isSessionExpiringSoon`, `isSessionExpired`, `countdown`, `refreshToken`, `resetSession` — none exist; component is not registered anywhere | High (dead WIP) |
| `SearchBar.vue`, `Browse.vue getIcon()`, `AppMenuBar` icons | `pi pi-folder`, `pi pi-file`, `pi pi-question` are PrimeVue icon classes rendered through `q-icon` | Medium (invisible icons) |
| `Browse.vue handleCut/handleCopy/handlePaste` | `console.log()` stubs bound to Alt+X/C/V | Medium |
| `MenuRenderer.vue` vs `AppMenuBar.vue` | Two components implement the same menu rendering; `MenuRenderer`'s `mode="desktop"` branch is never used (desktop uses `AppMenuBar`), its `mode="mobile"` branch feeds the drawer. `item.tooltip` (all the shortcut hints) is defined in the menu model but rendered by **neither** component | Medium (duplication + lost UX) |
| `Footer.vue` | Imported in `App.vue`, usage commented out | Low |
| `services/cookieTools.ts` | Every caller commented out in `router/index.ts` | Low (dead) |
| `controller/LogController.java` | `/log` demo endpoint, untracked | Low |
| `controller/MinioController.java` | Raw `/minio/*` endpoints, filename-keyed uploads (overwrite), returns `null` on error, untracked | Medium |
| `exception/UnauthorizedException.java` | Declared, never thrown, no global handler | Low |
| `SecurityConfig` | `permitAll` on `/unauthenticated`, endpoint doesn't exist | Low |
| `AuthController` | ~40 lines of commented-out token-cookie code | Low |
| `NoteController.saveNote` used as both create and update | JPA merge semantics; ambiguous | Medium |
| `NoteAttachmentController.uploadAttachment` | `sha256(file.getInputStream())` opens a second stream and closes it inside the helper | Medium (fragile) |
| `MinioService.uploadFile` | `stream(inputStream, -1, 10485760)` — unknown size, 10 MiB part → 1 GiB ceiling per upload | Low |
| `note_history` chain triggers | `UPDATE ... WHERE version_id IS NULL` links *all* unchained rows, not just the latest | Medium (chain integrity) |
| Frontend rename flow | Local row gets `content: vditorContent.value` on rename "we can rename before saving" → UI shows content never persisted | Medium |
| Markdown attachment links `/api/attachments/download/...` | Relative path only works through the Vite dev proxy; no proxy in a production build | High |
| Vditor rich blocks | KaTeX/Mermaid/Graphviz/hljs assets come from the default CDN (no `cdn:` override, nothing vendored) | High for offline/intranet |
| `pom.xml` | Parent 3.5.16 vs `<spring.boot.version>3.5.15</spring.boot.version>`; `log4j2.version` unused; NVD API key committed | Low |

---

## 11. Security & configuration findings

| Finding | Where | Risk | Action |
|---|---|---|---|
| Keycloak client secret in plain text | `application.yaml` | Credential leak (repo history) | Externalise to env/secret store, **rotate** |
| DB password `changeme` | `application.yaml`, `setup/sql/user.SQL`, Dockerfile | Weak + committed | Env-driven, unique per env |
| MinIO `notenodeminio/notenodeminio` | `application.yaml` | Weak + committed | Rotate, restrict bucket policy |
| NVD API key | `pom.xml` | Quota leak | Move to CI secret |
| Full DB dumps in Git (`setup/dumps/*.tar`) | repo | Notes + Keycloak data exposed | Remove from history, back up out-of-band |
| CSRF globally disabled while using cookie/session auth | `SecurityConfig` | CSRF on state-changing `POST/PATCH/DELETE` | Enable CSRF, or switch the SPA to Bearer tokens + stateless resource server |
| Session/JWT cookies `secure: false` | `application.yaml`, commented cookie code | Cookie sent over plain HTTP | TLS + `secure: true` |
| CORS allows hardcoded LAN origins | `WebConfig` | Broad, unmaintainable | Configurable allow-list |
| Keycloak issuer defaults to a LAN IP | `application.yaml` | Deploy friction | Env-only, no default |
| `spring.security: DEBUG` logging | `application.yaml` | Token/PII in logs | INFO/WARN in prod |
| `minio/max-file-size: 1024MB` + `secure:false` | `application.yaml` | DoS / large payload | Lower limit, streaming, upload quota per user |
| No authorisation on data | all controllers | Any authenticated user edits/deletes all data | Ownership + role checks (see §8) |

---

## 12. Prioritised roadmap

| Priority | Action | Why it matters | Rough effort |
|---|---|---|---|
| **P0 – Security** | Remove secrets & DB dumps from the repo, rotate them, add root `.gitignore`, externalise all config to env/profiles | Currently any repo reader can access prod data | 0.5 day |
| **P0 – Data safety** | Make node/note delete soft (`active` flag already exists) and gate the SQL cascade | One click can wipe a whole subtree | 1–2 days |
| **P0 – Broken UX** | Declare `/login` & `/help` routes, implement or delete `resetSession()`/`refreshToken()`, drop or finish `SessionTimeoutDialog`, replace `pi pi-*` icons with Quasar icon names | The app currently dead-ends from Home | 1–2 days |
| **P1 – Multi-user** | Add `owner_id` on `note`/`notenode`, filter every query, `@PreAuthorize` on admin operations | The blocker for anything but single-user | 3–5 days |
| **P1 – Search robustness** | `websearch_to_tsquery` + escaping + ranking/highlight, chain `unaccent` | Fixes 500s and improves relevance | 1 day |
| **P1 – History restore** | `POST /notes/{id}/restore/{historyId}`, expose node history, add `changed_by` | Turns audit into a real feature | 2–3 days |
| **P1 – API hygiene** | Proper `PUT`/`PATCH` for content, `@Valid`, `@RestControllerAdvice`, `@Version` optimistic locking, pagination | Correctness + concurrency | 3–4 days |
| **P1 – Attachments** | Note↔attachment join table, reference counting, purge job for soft-deleted blobs, absolute download URL configurable | Orphans + production breakage | 2–3 days |
| **P2 – Testability** | Split `Browse.vue` into composables + Pinia stores; add Vitest + Testcontainers + Playwright; CI pipeline | Currently untestable/unsafe to refactor | 1–2 weeks |
| **P2 – Delivery** | Flyway migrations, Dockerfiles + `docker-compose` (postgres, minio, keycloak w/ realm export, backend, frontend), springdoc OpenAPI + generated TS types | Reproducible deploy | 1 week |
| **P2 – Offline editor** | Vendor Vditor assets (`cdn` override to a self-hosted path) + wire `patches/` with `patch-package` | Required for intranet/air-gapped use | 1–2 days |
| **P3 – Product** | Tags/favorites, export/import (Markdown + ZIP), auto-save/drafts, real diff view, i18n, then the AI assistant | Roadmap for the "PKM" ambition | ongoing |

---

## 13. Evidence map (where to look)

| Claim | Proof |
|---|---|
| Tree built in SQL | `NoteNodeRepository.findAllActiveNodesSortedByCreateDate()` — `WITH RECURSIVE tree ...` |
| Version history at DB level | `setup/sql/createSchema.SQL` — `insert_note_history_on_{insert,update,delete}()` + triggers |
| Cascade delete danger | `note_parent_notenode_id_fkey ... ON DELETE CASCADE`, `notenode_parent_id_fkey ... ON DELETE CASCADE` |
| Full-text search | `NoteRepository.searchNote()` + `search_idx` GIN + `update_search_vector()` trigger |
| SHA-256 dedup | `NoteAttachmentController.sha256()`, `AttachmentManagerService.uploadAndRegisterAttachment()` |
| MinIO rollback on DB failure | `AttachmentManagerService` catch → `minioClient.removeObject(...)` |
| Keycloak wiring | `SecurityConfig`, `KeycloakGrantedAuthoritiesConverter`, `application.yaml` oauth2 block |
| PrimeVue→Quasar leftovers | `src/main.ts~`, `pi pi-*` strings, `SessionTimeoutDialog.vue` imports |
| Missing ownership | `setup/sql/createSchema.SQL` (`note`, `notenode` columns), no `users` entity in Java |
| Zero tests / CI | `find` for `src/test`, `*Test*.java`, `*.spec.ts`, CI files → all empty |
