# NoteNode — Repository Audit & Gap Analysis

**READ THIS TOGETHER WITH SECTION 14 (written 2026-11-15).** Sections 0-13 are the audit of **2026-08-08** (last commit `89560d5`) and stand exactly as committed; section 14 is the same ground re-measured against today's tree, and it is where the numbers a reader needs live. Three headlines from it: the app is **1,240 commits** old with **23 tags**, **957 backend `@Test` sites + 1,286 frontend test sites + 9 Playwright specs** where this audit said zero tests; Spring Boot is **4.1.2**, vditor **4.0.1** with its assets **vendored**, the object store is **Silo** (the Java client is still MinIO 9.0.4) and the stack runs in **6 containers**; and most of what sections 8-12 list as missing has been built, while CSRF, the `users` table, Flyway, CI, attachment purge and the assistant remain **open rulings, not oversights**.

> Auto-generated audit of `boucaron/NoteNode` (branch `master`, last commit `89560d5` — "Update deps for quasar", 2026-08-08).
> Everything below is derived from reading the actual source, SQL and config — not from the README alone.

---

## 0. Résumé (short summary)

**NoteNode** is a self-hosted, personal knowledge-base / hierarchical note-taking app: a Vue 3 + Quasar 2.37 SPA with a Vditor 4.0.1 Markdown editor (KaTeX, Mermaid, Graphviz; assets vendored, no CDN) on the front, a Spring Boot 4.2.1 (Java 21) REST API with PostgreSQL (hierarchy + `websearch_to_tsquery` full-text search + trigger-based version history with restore and side-by-side diff) and the Silo object store (MinIO Java client 9.0.4, SHA-256 deduplicated attachments) on the back, and Keycloak SSO behind a realm-role gate.

**What it is good at today:** note CRUD over an ownership-scoped tree (`owner_id` + guards — no longer a global workspace), soft delete with trash/restore everywhere, tags, export (single note as Markdown, whole folder as ZIP), a 9-locale UI, and real engineering hygiene: 1,634 commits, ~16k backend + ~70k frontend LOC, 78 backend + 79 frontend test files plus 9 Playwright specs, 6-service `deploy/compose.yaml`, springdoc OpenAPI with a generated frontend client.

**What it is not yet:** no CI, no Flyway (a 22-file SQL chain applied by hand), no per-endpoint role differentiation (every endpoint sits behind the same realm-role gate), the AI assistant has a frontend but no backend, and Markdown import is missing. Some gaps are rulings, not oversights: CSRF disabled (personal/intranet scope), attachment purge ruled out. Version strings still read 0.0.x despite git tags.

Verdict: **well past the v0.1 prototype — a feature-complete personal PKM with real engineering hygiene; still single-realm and self-hosted, not an internet-facing multi-tenant product.**

---

## 1. Repository at a glance

| Item | Value |
|---|---|
| Type | Full-stack web app, self-hosted, personal/PKM note-taking |
| Layout | `backend/` (Spring Boot), `frontend/notenode-app/` (Vue 3 SPA), `setup/` (SQL + dumps + docker file), `deploy/` (compose.yaml, 2 Containerfiles, nginx.conf), `docs/`, `scripts/`, `logs/`; the stray empty `NoteNode/` dir is gone |
| Licence | MIT (`LICENSE.md`) — no committed `~` backup files |
| Age / activity | 2024-12-15 → 2026-12-24, **1,634 commits**, single author (Julien BOUCARON) |
| Backend size | 93 main `.java` files, ~16,052 LOC, 11 controllers, 36 paths in `docs/api/openapi.json` |
| Frontend size | 306 `.ts`/`.vue` files under `src`, ~70,698 LOC (`views/BrowseView.vue` = 191 lines) |
| DB size | 29 `.SQL` files in `setup/sql`, ~5,155 lines |
| Tests | **78** backend test `.java` files / **980** `@Test` sites; **79** frontend `*.test.ts` files / **1,485** `it()`/`test()` sites; **9** Playwright specs in `e2e/` |
| CI/CD | **none** (no `.github/`, `.gitlab-ci.yml`, `Jenkinsfile`, `.circleci`); a remote origin now exists (`github.com/boucaron/NoteNode`) |
| Packaging | `deploy/Containerfile.backend`, `deploy/Containerfile.frontend`, `deploy/compose.yaml` (6 services: postgres, silo, keycloak_db, keycloak, frontend_host, backend), `deploy/nginx.conf`, `scripts/deploy.sh`, `setup/docker/postgresql.dockerfile` |
| Repo hygiene | Root `.gitignore` present; **0** tracked `backend/target` paths; **0** tracked `~` files; **707** tracked files; `git status -uall` clean |

---

## 2. What the product actually does (feature inventory)

| # | Feature | Where it lives | Status | Notes |
|---|---|---|---|---|
| 1 | Hierarchical folder tree (`notenode`, self-referencing parent) | `NoteNodeRepository` (recursive CTE), shared `components/TreePanel.vue` | ✅ working | Root = `parent_id IS NULL`; the tree query also filters `owner_id = :caller` and is paginated (`NoteNodeRepository` ~:77); only `active = TRUE` nodes returned |
| 2 | Create / rename / delete nodes | `NoteNodeController`, `api/endpoints/nodeService.ts`, dialogs under `features/node/` | ✅ working | Delete = soft delete (marks the row inactive, the SQL cascade no longer fires); root node protected (`RootNodeUndeletableException`); `PATCH /notenodes/{nodeId}/restore` brings one back |
| 3 | Notes attached to a node | `NoteController` `/notes/parent/{id}`, `NoteService.getNotesByParent` | ✅ working | Loaded lazily when a tree node is clicked; `noteService.getNotesByParent` is paginated now (`page` / `size` / `totalElements`) |
| 4 | Create note | `POST /notes`, `NewNoteDialog.vue` (Alt+N) | ✅ working | Requires a selected parent node |
| 5 | Edit + save note content | Vditor editor, `features/editor/noteSave.ts`, `handleSaveNote()` (Alt+W in `features/navigation/useShortcuts.ts` + toolbar button) | ✅ working | Save is `PATCH /notes/{noteId}` (`NoteController.java` ~:252) with an optimistic-lock revision body; `Browse.vue` is gone, the handlers live in `features/editor/` |
| 6 | Rename note | `PATCH /notes/{id}/rename` (Alt+R / F2) | ✅ working | Title-only update |
| 7 | Move note to another node | `PATCH /notes/{noteId}/move/{newParentUUID}` + second tree in `MoveNoteDialog.vue` | ✅ working | Guards against unsaved changes |
| 8 | Delete note | `DELETE /notes/{id}` (Alt+D), `NoteController.java` ~:355 | ✅ working | Soft delete: the row is marked inactive (`NoteService.deleteNoteById`); `PATCH /notes/{noteId}/restore` restores it, `GET /notes/inactive` is the trash list, UI in `features/trash/` |
| 9 | Markdown WYSIWYG + IR + preview editing | Vditor 4.0.1 toolbar (desktop + compact mobile toolbars) | ✅ working | Custom toolbar entries: save / sponsor / transfer (`features/editor/editorToolbarEntries.ts`) |
| 10 | Math (KaTeX), diagrams (Mermaid), Graphviz, code highlighting | Vditor fenced blocks ```math / ```mermaid / ```graphviz | ✅ working | CDN risk fixed: `cdn: '/vditor'` override in `features/editor/editorBuild.ts` (~:105), assets vendored under `frontend/notenode-app/public/vditor/` |
| 11 | Emoticons / tables / quotes / lists | Vditor built-in toolbar | ✅ working | |
| 12 | Attachments (images, PDF, Office, audio, video) | `NoteAttachmentController` + MinIO + `features/attachments/AttachmentDialog.vue` | ✅ working | SHA-256 dedup, drag/drop & toolbar upload, auto-insert Markdown link |
| 13 | Attachment deduplication | `AttachmentManagerService.uploadAndRegisterAttachment` (`isDuplicated` flag) | ✅ working | Content-addressed storage; MinIO rollback if the DB insert fails |
| 14 | Attachment list / soft-delete / restore | `GET /attachments/list`, `DELETE /attachments/softdelete/{sha}`, `PATCH /attachments/restore/{sha256}` | ⚠️ partial | A `note_attachment` link table + `NoteAttachmentLinkService` landed (`setup/sql/p5_18_attachmentLinksOnNotes.SQL`), so notes do link to attachments; still no purge/GC job |
| 15 | Version history of a note (INSERT/UPDATE/DELETE) | PostgreSQL triggers → `note_history`, `GET /notesHistory/{noteId}`, `HistoryDialog.vue` | ✅ working | Restore + side-by-side diff: `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` (`NoteVersionRestoreController`), `GET /notesVersionRestores/{noteId}` (`NoteRestoreHistoryController`), `HistoryDiffPane.vue`, `useVersionRestore.ts`, `historyDiff.ts`; no longer read-only |
| 16 | Version history of a node | DB triggers → `notenode_history`, `GET /notenodesHistory/{nodeId}` (`NoteNodeHistoryController` ~:77), `NoteNodeHistoryService`/`Repository` | ✅ working | No longer orphaned: UI in `features/history/FolderHistoryPane.vue`, `useFolderHistoryPanel.ts` |
| 17 | Search | Frontend: instant client-side filter of tree + current notes titles; Backend: `GET /notes/search` Postgres full-text | ✅ working | Backend now uses `websearch_to_tsquery` + `ts_headline` (`NoteRepository.java` ~:424, :476); the raw-`to_tsquery` throws-on-odd-input note is obsolete |
| 18 | Global search bar with suggestions (tree + local notes + FTS results) | `SearchBar.vue` + `searchItems()` + `onAutocompleteSelect` | ✅ working | FTS hits reload the owning node first, then open the note |
| 19 | Breadcrumb of the current note path | — | ❌ removed | Feature left the tree: no `computeBreadcrumb`, no `q-breadcrumb` anywhere in `src/`; row kept for numbering coherence |
| 20 | Dark / day mode, font size +/-/reset | `dayMode()`, `nightMode()`, `handleFont*` | ✅ working | Applies to Quasar theme **and** Vditor theme |
| 21 | Resizable sidebar | `startResize/onResize/stopResize` | ✅ working | Desktop only |
| 22 | Responsive layout (tree / editor / assistant panes on mobile) | `MobileLayout.vue`, `modeLabel` | ✅ working | Mobile switches one pane at a time |
| 23 | Menu bar (desktop dropdowns + mobile drawer) + keyboard shortcuts | `components/MenuList.vue`, `features/ui/useMenu.ts`, `menuGroups*.ts` | ⚠️ partial | `AppMenuBar.vue` / `MenuRenderer.vue` no longer exist; Cut/Copy/Paste remain stubs (silent no-ops since `7b985ac` stripped their `console.log`s, `useMenu.ts` ~:80); Help → Documentation opens `views/HelpPage.vue` |
| 24 | SSO login via Keycloak (OAuth2 authorization code) | `SecurityConfig`, `AuthController /check-auth`, router guard | ✅ working | Server-side session; SPA never sees the JWT |
| 25 | Session-expiry UX (dialog with countdown / extend) | router guard (`router/index.ts` ~:88-:96), `NetworkErrorDialog.vue`, Session-menu logout | 🔁 replaced | `SessionTimeoutDialog.vue` and `cookieTools.ts` deleted; session loss is handled by the router guard (a refusal bounces to `/`, an auth failure redirects to the backend login), request failures show `NetworkErrorDialog.vue` |
| 26 | About dialog with logged user | `AboutDialog.vue` (`user` a required prop), `api/endpoints/userIdentityService.ts` | ✅ working | Filled from `GET /auth/user` (`AuthController` ~:298) via `useUserStore().setUserMetadata` in `router/index.ts` ~:59 |
| 27 | Unsaved-changes guard when switching notes/moving | `hasContentChanged()` + `$q.dialog` | ✅ working | Only on row-click, search-select and move — **not** on tree-node change |
| 28 | AI assistant panel | `features/assistant/` (`AssistantChat.vue`, `llm.ts`, `store.ts`, `composables/useModelList.ts`, `useSession.ts`, `useStoredEndpoint.ts`, `components/Composer.vue` / `Markdown.vue` / `TabBar.vue`) | ⚠️ frontend working, no backend | Full chat frontend now: tabs, composer, markdown, 9-locale i18n, talking to a user-configured LLM endpoint (`VITE_ENDPOINT` > last-used > loopback default, `useStoredEndpoint.ts`); no backend assistant endpoint exists |
| 29 | Tags | `TagController` (CRUD + `/tags/inactive`), `features/tags/`, `components/TagPickerBar.vue`, `TagManageDialog.vue`, `stores/tagsStore.ts` | ✅ working | Up to five per note (`TagService.MAX_TAGS_PER_NOTE = 5`) |
| 30 | Export | `NoteExportController` `GET /notenodes/{nodeId}/export`, `features/export/markdownExport.ts`, `treeZipExport.ts` | ✅ working | Whole folder as a streamed ZIP including attachment bytes; single note as Markdown behind `VITE_FEATURE_MARKDOWN_EXPORT` |
| 31 | Trash / restore for notes, folders and tags | `GET /notes/inactive`, `/notenodes/inactive`, `/tags/inactive` + the restore endpoints; UI in `features/trash/` | ✅ working | Soft delete everywhere; no purge/GC job (forbidden without a ruling) |
| 32 | Folder move | `PATCH /notenodes/{nodeId}/move/{newParentId}` (`NoteNodeMoveController` ~:93), `features/move/MoveFolderDialog.vue` | ✅ working | Cycle-guarded by a depth-capped recursive walk (`NoteNodeRepository` ~:292) |
| 33 | Ownership + revision concurrency guards | `owner_id` / `revision` / `last_changed_by` / `last_changed_at` columns (`Note.java`), `OwnershipGuard` / `RevisionGuard` / `TitleGuard` services | ✅ working | 409 on stale writes (`WHERE ... AND revision = :expected`); every write names who/when (`RevisionRequest` bodies on rename/delete/restore/move) |
| 34 | Nine UI languages | hand-rolled i18n in `src/i18n/locale.ts` | ✅ working | `en`, `fr`, `de`, `es`, `pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR`; no `vue-i18n` dependency, Quasar + Vditor packs cover the chrome strings |
| 35 | Help page | `views/HelpPage.vue`, route `/help` | ✅ working | Markdown docs: shortcuts and sign-in; public route by design |

---

## 3. Backend REST API map

| Method | Path | Purpose | Auth | Return contract issues |
|---|---|---|---|---|
| `GET` | `/check-auth` | Session probe + OAuth2 login trigger + optional `redirect` | Role-gated | Commented-out token-cookie block removed (`AuthController.java:26-28` header comment); `?redirect=` gated to site-relative or allowed-origin absolute URIs (open-redirect fix, 18 Dec 2026); 401 via `UnauthorizedException` → ProblemDetail |
| `GET` | `/auth/user` | Current caller identity from OIDC claims | Role-gated | — (`AuthController.java:298`) |
| `GET` | `/notenodes/active` | Full active node tree (recursive CTE) | Role-gated | Now a `Page`, default size 50 (P5.10); still no depth limit |
| `POST` | `/notenodes` | Create node | Role-gated | `@Valid` `@NotBlank` `@Size(max=255)` on name (P5.8); marked/missing parent 409, foreign parent 403 via `OwnershipGuard` |
| `PATCH` | `/notenodes/{nodeId}/rename` | Rename node | Role-gated | Errors folded into RFC-9457 ProblemDetail by `web/ApiProblemAdvice` (P5.9 C2), no plain `String`; takes a `RevisionRequest` body |
| `DELETE` | `/notenodes/{nodeId}` | Delete node | Role-gated | **Not a hard cascade.** "Delete means MARK, not REMOVE" since 2026-10-25 (`NoteNodeService.deleteNodeById` ~:281-321): marks `active=false`, `ON DELETE CASCADE` never fires, subtree hidden; restore via `PATCH /notenodes/{nodeId}/restore`; last active root protected 409 `RootNodeUndeletableException` |
| `PATCH` | `/notenodes/{nodeId}/restore` | Un-mark a folder, subtree returns | Role-gated | — (`NoteNodeController.java:264`) |
| `PATCH` | `/notenodes/{nodeId}/move/{newParentId}` | Move folder | Role-gated | Loop guard + root/marked guards (`NoteNodeMoveController.java:93`, `NoteNodeMoveService`) |
| `GET` | `/notenodes/inactive` | Folder trash list | Role-gated | Paged (`NoteNodeController.java:134`) |
| `GET` | `/notenodes/{nodeId}/export` | Export folder subtree as streamed ZIP | Role-gated | Ordered notes; attachment entries + manifest built by `NoteExportAttachments` (`NoteExportController.java:102`) |
| `GET` | `/notenodesHistory/{nodeId}` | Folder version history | Role-gated | — (`NoteNodeHistoryController.java:77`) |
| `GET` | `/notes/parent/{parentNoteNodeId}` | Notes of one node (active only) | Role-gated | Paginated (`Page`, default 50, P5.10) |
| `GET` | `/notes/inactive` | Note trash list | Role-gated | Paged (`NoteController.java:155`) |
| `POST` | `/notes` | Create note | Role-gated | Create only; body naming an existing id refused 409 `NoteAlreadyExistsException`, unknown id 400 (`NoteService.createNote` ~:254-290); `@Valid` present; duplicate title in folder refused; missing/marked parent 409. Update moved to `PATCH /notes/{noteId}` |
| `PATCH` | `/notes/{noteId}` | Update a note | Role-gated | Split out of `POST` (`NoteController.java:252`) |
| `PATCH` | `/notes/{noteId}/rename` | Rename note | Role-gated | Revision body, ProblemDetail errors |
| `PATCH` | `/notes/{noteId}/move/{newParentUUID}` | Reparent note | Role-gated | `OwnershipGuard.requiredNote` + `requiredFolder(destination)` 403, marked-row/destination 409, revision guard, 204 no-op (`NoteService.moveNote` ~:940-1000). No loop guard here (a note sits under one folder); the folder-move controller has the loop guard (`NoteNodeMoveService`) |
| `DELETE` | `/notes/{noteId}` | Delete note | Role-gated | Soft delete: `noteRepository.markNoteInactive` (`NoteService.java:757`); restore via `PATCH /notes/{noteId}/restore` |
| `PATCH` | `/notes/{noteId}/restore` | Un-mark a deleted note | Role-gated | — (`NoteController.java:405`) |
| `GET` | `/notes/search?query=` | Postgres full-text search | Role-gated | `websearch_to_tsquery` ("never raises", `NoteRepository.java:476-483`) + `ts_headline` + paging; no 500s |
| `POST` | `/attachments/upload` | Upload file → SHA-256 → MinIO + metadata | Role-gated | Double-stream fixed P5.12 commit A (bytes read once into temp file, SHA-256 in the same loop, fresh stream to storage, comment ~:218-228); size cap 413, MIME allow-list 415, claimed-vs-counted mismatch 400 |
| `GET` | `/attachments/download/{sha256}` | Stream file with `Content-Disposition` | Role-gated | Ownership enforced 403 foreign / 404 absent (P5.1 ASK 10); storage failure no longer swallowed as 404. Used directly as `<img src>` → only works via the dev proxy |
| `GET` | `/attachments/list` | Active attachments | Role-gated | Caller-scoped by `owner_id` (fail-closed), optional `noteId` filter, paginated (P5.1 A6/A7) — not global |
| `DELETE` | `/attachments/softdelete/{sha256}` | Mark deleted | Role-gated | Object stays in MinIO forever; ownership enforced |
| `PATCH` | `/attachments/restore/{sha256}` | Restore | Role-gated | `NoteAttachmentController.java:629`, P5.6; POST on that path refused |
| `GET` | `/tags` | The caller's tags | Role-gated | Paged, default 50 (`TagController.java:120`) |
| `GET` | `/tags/inactive` | The caller's marked tags | Role-gated | Paged (`TagController.java:143`) |
| `GET` | `/tags/notes?tag=` | Notes carrying a tag | Role-gated | Paged (`TagController.java:165`) |
| `GET` | `/tags/ofNotes?notes=` | Tag chips for a list of notes | Role-gated | — (`TagController.java:238`) |
| `POST` | `/tags` | Create tag | Role-gated | — (`TagController.java:269`) |
| `PATCH` | `/tags/{tagId}/name` | Rename tag | Role-gated | — (`TagController.java:284`) |
| `PATCH` | `/tags/{tagId}/colour` | Recolour tag | Role-gated | — (`TagController.java:299`) |
| `DELETE` | `/tags/{tagId}` | Mark tag deleted | Role-gated | — (`TagController.java:320`) |
| `PATCH` | `/tags/{tagId}/restore` | Un-mark a tag | Role-gated | — (`TagController.java:363`) |
| `POST` | `/tags/notes/{noteId}` | Attach a tag to a note | Role-gated | — (`TagController.java:385`) |
| `DELETE` | `/tags/notes/{noteId}` | Detach a tag from a note | Role-gated | — (`TagController.java:410`) |
| `GET` | `/notesHistory/{noteId}` | Version list for one note | Role-gated | Node-history equivalent exists: `GET /notenodesHistory/{nodeId}` |
| `GET` | `/notesVersionRestores/{noteId}` | Version-restore history | Role-gated | — (`NoteRestoreHistoryController.java:71`) |
| `PATCH` | `/notes/{noteId}/restoreVersion/{savedVersionId}` | Restore a saved version | Role-gated | — (`NoteVersionRestoreController.java:86`) |

Every endpoint outside `/login/**` is role-gated: `SecurityConfig` refuses any caller without `hasAuthority("ROLE_DEFAULT-ROLES-NOTENODE")` on every address but the OIDC flow's `/login/**` (`SecurityConfig.java:78-79`; the constant lives at `NotAuthorizedAccessDeniedHandler.java:83`), with a dedicated 403 handler — that is what "Role-gated" in the table means, and callers without that realm role are refused everywhere. Roles from Keycloak (`realm_access` / `resource_access`) **are parsed** into `ROLE_*` authorities (`KeycloakGrantedAuthoritiesConverter.java:19-41`) and **are** used as that gate; what remains true of the old claim is narrower: among role holders there is no per-endpoint role differentiation (`@PreAuthorize` appears nowhere). Separately: attachment links have a service (`NoteAttachmentLinkService`) but no HTTP endpoint maps it.

---

## 4. Data model (PostgreSQL)

| Table | Key columns | Purpose | Notes |
|---|---|---|---|
| `notenode` | `id uuid`, `name varchar(255)`, `parent_id`, `owner_id varchar(255) NOT NULL`, `revision bigint NOT NULL DEFAULT 0`, `last_changed_by varchar(255)`, `last_changed_at timestamptz NOT NULL`, `create_date`, `active bool` | Folder tree | Self-referencing. The FK `notenode_parent_id_fkey` is now composite `(parent_id, owner_id) → notenode(id, owner_id) ON DELETE RESTRICT`, replacing the single-column CASCADE (`p5_28_perOwnerRoot.SQL:255-257`); a `UNIQUE (id, owner_id)` (`notenode_id_owner_id_key`, `p5_28:237`) is the target it points at. `owner_id` added (`p5_23_ownerIsTheLogin.SQL:101`) and made NOT NULL (`p5_24_ownerIdBecomesNotNull.SQL:102`); `revision` (`p5_17_revisionOnNoteAndNode.SQL:52`); `last_changed_by` (`p5_20_everyWriteNamesItsCaller.SQL:68`), `last_changed_at` NOT NULL (`p5_27_lastChangedAtBecomesNotNull.SQL:87`); `active`/`create_date` made NOT NULL (`p5_22_activeBecomesNotNull.SQL:92`, `p5_26_createDateBecomesNotNull.SQL:124`); index `idx_notenode_parent_id` (`createSchema.SQL:507`) |
| `note` | `id uuid`, `title varchar(255)`, `content text`, `parent_notenode_id NOT NULL`, `owner_id varchar(255) NOT NULL`, `revision bigint NOT NULL DEFAULT 0`, `last_changed_by varchar(255)`, `last_changed_at timestamptz NOT NULL`, `create_date`, `active bool`, `search_vector tsvector`, `lang regconfig='english'` | The note itself | FK now composite `(parent_notenode_id, owner_id) → notenode(id, owner_id) ON DELETE RESTRICT`, replacing the CASCADE (`p5_28:247-249`); `parent_notenode_id` made NOT NULL (`p5_28:262`). Same P5 columns as `notenode`: `owner_id` (`p5_23:100`, `p5_24:101`), `revision` (`p5_17:49`), `last_changed_by`/`last_changed_at` (`p5_19_restoreVersionWhoAndWhen.SQL:144,147`), `last_changed_at` NOT NULL (`p5_27:86`). GIN `search_idx` on `search_vector` (`createSchema.SQL:515`); index `idx_note_parent_notenode_id` (`:467`); `update_search_vector()` is `to_tsvector(NEW.lang, …)` with `lang='english'` (`:304-308`) |
| `note_history` | `id uuid`, `note_id`, `title`, `content`, `parent_notenode_id`, `create_date`, `active`, `operation varchar(10)`, `version_id → note_history(id)` (`createSchema.SQL:344-354`) | Immutable audit/version chain | Filled by the six `AFTER INSERT/UPDATE/DELETE` triggers; the `version_id` chain is wired by trigger bodies reworked 2026-10-25/27 and folded into `createSchema.SQL:98-289`. `active`/`create_date` later made NOT NULL (`p5_22:93`, `p5_26:125`); FK `note_history_parent_notenode_id_fkey → notenode(id)` added `NOT VALID`, applied owner-hand outside the chain (`p8_35_historyParentFolderKey.SQL:81-84`); indexes `idx_note_history_{active,created_at,id,id_active}` (`createSchema.SQL:435-459`) |
| `notenode_history` | same idea for nodes (+ `parent_id → notenode`, FK `createSchema.SQL:607`) | Node versioning | Exposed by `GET /notenodesHistory/{nodeId}` (`NoteNodeHistoryController.java:77`; §3); indexes `idx_notenode_history_{active,created_at,id,id_active}` (`createSchema.SQL:475-499`) |
| `notenode_attachments` | `sha256_signature varchar(64)`, `filename`, `size_bytes`, `mime_type`, `created_at timestamptz`, `is_deleted bool`, `owner_id varchar(255) NOT NULL` | Content-addressed file metadata (object name = SHA-256 in MinIO) | PK is now `(sha256_signature, owner_id)`, not `sha256_signature` alone (`p5_29_attachmentOwner.SQL:174-175`); `owner_id` added (`p5_29:119-120`), backfilled and made NOT NULL (`:154-155`); the single-column FK from `note_attachment` to it was dropped there (`:166-167`). Index on `is_deleted` (`attachmentsSchema.SQL:41-42`) |
| `note_attachment` | PK `(note_id, sha256_signature)`, `created_at timestamptz`, `active bool NOT NULL DEFAULT true` | Which uploaded file which note uses | FK `note_id → note(id) NO ACTION` (`p5_18_attachmentLinksOnNotes.SQL:93-95`); index `idx_note_attachment_signature` (`p5_18:120`); `active` (`attachmentActiveFlag.SQL:75-76`); DELETE revoked from the runtime role (`attachmentActiveFlag.SQL:222`); mapped by `model/NoteAttachmentLink.java` + `NoteAttachmentLinkRepository` |
| `note_restore` | `id`, `note_id → note(id)`, `note_history_id`, `restored_by varchar(255)`, `restored_at timestamptz` | One row per version-restore event | `p5_19_restoreVersionWhoAndWhen.SQL:86-96`; two indexes (`:129`, `:132`); entity `NoteRestore.java`; backs the version-restore endpoints of §3 |
| `tag` | `id`, `owner_id varchar(255)`, `name` (uppercase, unique per owner), `color_day`/`color_night`, `active`, `create_date`, `revision bigint NOT NULL DEFAULT 0` | The caller's tags | `p8_30_tagsAndTheirLinks.SQL:91-111`: `uq_tag_owner_name` plus CHECKs (name uppercase/trimmed/not-blank, colour pair whole, `#RRGGBB` spelling); `revision` (`p8_32_revisionOnTags.SQL:85`); entity `Tag.java` |
| `note_tag` | PK `(note_id, tag_id)`, `revision bigint NOT NULL DEFAULT 0`, `active bool NOT NULL DEFAULT true` | Tag↔note link | FKs `ON DELETE CASCADE` (`p8_30:152-165`); `revision` (`p8_33_revisionOnNoteTag.SQL:91`); `active` (`p8_34_activeFlagOnTagLinks.SQL:56-57`); index `idx_note_tag_tag_id` (`p8_30:184-185`) |
| `users` (in `keycloakSchema.SQL`, keycloak DB) | `id UUID PK`, `application_user_id`, `keycloak_user_id`, `username`, `email`, `roles jsonb`, `keycloak_groups jsonb`, `department`, `created_at`, `updated_at` | Application↔Keycloak user mapping | ❌ Unused by the backend (no entity, no repository; `application_user_id`/`keycloak_user_id` referenced nowhere in `backend/src`) (`keycloakSchema.SQL:1-13`); the file has no `IF NOT EXISTS` and no grants — the grants live in `userKeycloak.SQL` |
| Extensions | `uuid-ossp`, `unaccent` | UUID generation, accent-insensitive search | `unaccent` installed but **not chained** into the text-search config → accents are not folded: `update_search_vector()` is `to_tsvector(NEW.lang, …)` with `lang='english'` (`createSchema.SQL:304-308`); no custom text-search configuration anywhere in `setup/sql` |

DB-side logic: **nine triggers** — the 7 of `createSchema.SQL:523-571` (six history + one `notes_search_update`) plus the two `note_tag` refusal triggers `refuse_note_tag_across_accounts` and `refuse_sixth_tag_per_note` (`p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL:162,169`; the cap function body was replaced by `p8_34:74` but both triggers stand); the repo test pins it: `assertEquals(9, …)` (`SetupSqlChainAgainstARealPostgresUnderTestcontainersTest.java:364`, message at `:712`). Grants now cover **two roles**: `notenode` (maintenance: SELECT/INSERT/UPDATE/DELETE on all tables, `user.SQL:15,21`) and `notenode_app` (runtime: SELECT/INSERT/UPDATE only, no DELETE anywhere, `appRole.SQL:121-163`; DELETE on `note_attachment` explicitly revoked, `attachmentActiveFlag.SQL:222`). The backend connects as `notenode_app` by default (`application.yaml:100`, `${NOTENODE_DB_USER:notenode_app}`). **No Flyway/Liquibase** — `setup/README.md:3-11` has the SQL applied by hand, by the owner only; `deploy/compose.yaml:38` keeps "Flyway stays DEFERRED"; `application.yaml:123` sets `sql.init.mode: never`. Still hand-applied, but no longer from one file: `setup/sql/script.bat` chains 22 files in ruled order (createSchema → user → attachmentsSchema → p5_18/19/20/21/22/17/23/26/24/27/28/29 → p8_30-34 → appRole → attachmentActiveFlag); `p5_13`/`p5_15` are excluded because their bodies are folded into `createSchema.SQL`, `p5_14`/`p5_16` because they are data repairs, and `p8_35` is owner-hand only, outside the chain (`setup/README.md:23`, `:57`). A container path (`deploy/compose.yaml`) exists but deliberately seeds nothing.

---

## 5. Core technology stack

| Layer | Technology | Version | Role | Comment |
|---|---|---|---|---|
| SPA framework | Vue 3 + TypeScript | vue 3.5.48; TS aliased: `typescript` = `npm:@typescript/typescript6@6.0.2`, `@typescript/native` = `npm:typescript@7.1.2`; vue-tsc 3.4.4 (`frontend/notenode-app/package.json`) | UI | The Composition API mix stands but the direction moved: 8 files are `<script setup>`, the older 26 still `defineComponent` |
| Bundler | Vite | 8.4.5 | Dev/build | `/api` proxy → `VITE_BACKEND_URL` (default `http://localhost:8085`, no LAN IP) with a `rewrite` stripping `/api`; plus `/oauth2` + `/login` proxies for the OAuth sign-in (`changeOrigin: false` keeps the dev server's Host) (`vite.config.ts`) |
| UI kit | Quasar (`q-tree`, `q-table`, `q-dialog`, `q-menu`, Dark/Notify/Dialog) | 2.37.0 (+ `@quasar/extras` 2.1.0, `@quasar/vite-plugin` 2.0.2) | Layout & components | PrimeVue is **gone from deps entirely** (`vite.config.ts` optimizeDeps comment: "PrimeVue was removed") — the tree is Quasar-only |
| State | Pinia | 4.1.1 | All app state, not only auth | 12 stores under `src/stores/`: session, userStore, notesStore, treeStore, tagsStore, editorStore, uiStore, propertiesStore, transferStore, trashStore, assistantRequestStore, assistantSessionStore — notes/tree live in stores, not component refs |
| Routing | vue-router (`createWebHistory`) + global `beforeEach` auth guard | 5.7.6 | 4 real routes (`/`, `/home`, `/help`, `/browse`) + catch-all | Guard validates via backend `GET /check-auth`; a 403 permission refusal stays in-app instead of bouncing (`src/router/index.ts`); `/help` IS declared (`HelpPage.vue`); `/login` never was — `Login.vue` deleted in P3.1 (decision D14) |
| HTTP | axios | 1.22.0 | All calls go to `/api/...` with `withCredentials` | One response interceptor, recognising ONLY the permission gate's 403 refusal (`src/api/client.ts:41`); still no 401/refresh handler; generated endpoint layer `src/api/endpoints/` (6 service files) + `src/api/generated/api-types.ts`, via the `gen:api` script |
| Editor | Vditor | 4.0.1 | Markdown IR editor + preview | `patches/` and patch-package are gone (0 hits); assets vendored by `scripts/sync-vditor-assets.sh` into `public/vditor/` (531 files, stamp file), mounted `cdn: '/vditor'`; bundles KaTeX/Mermaid/Graphviz/highlight.js (no emojione in 4.x) |
| Backend framework | Spring Boot | parent 4.2.1 (`backend/pom.xml:36`) | REST API | Java 21 (`pom.xml:47`, moved 17 → 21 on 26 Nov 2026); Boot 4.x-era starters: `spring-boot-starter-webmvc` replaces `starter-web`, plus `spring-boot-starter-validation` (`pom.xml:100-113`) |
| Persistence | Spring Data JPA / Hibernate + PostgreSQL driver | Boot-managed / Postgres 16 (`deploy/compose.yaml:146`) | ORM + native queries | `ddl-auto: validate` (`application.yaml:106`) — schema owned by hand-run SQL; `spring.sql.init.mode: never` (`application.yaml:123`); paging defaults 50 / max 200 (`application.yaml:55,58`); Flyway ruled DEFERRED — 0 dependency |
| Security | Spring Security + `oauth2-client` + `spring-security-oauth2-resource-server` | Boot-managed | Keycloak OIDC login + JWT resource server | CSRF disabled globally (`SecurityConfig.java:47`); role gate now explicit: `anyRequest().hasAuthority("ROLE_DEFAULT-ROLES-NOTENODE")` (`SecurityConfig.java:79`; the constant at `NotAuthorizedAccessDeniedHandler.java:83`) |
| Identity | Keycloak (realm `notenode`, client `notenode_backend`) + its own database container `keycloak_db` on 5434 | 26.8.4 container (`deploy/compose.yaml:266`) | SSO | Issuer is `${NOTENODE_KEYCLOAK_ISSUER_URI:http://localhost:8081/realms/notenode}` (`application.yaml:140`) — no LAN IP baked in; 27 `${...}` placeholders in `application.yaml`; **no realm export in repo**: `setup/dumps/kc-export` holds 0 entries |
| Object storage | MinIO Java client + OkHttp/OkIO pins; the server is **Silo**, not MinIO | minio 9.0.4, okhttp 4.12.1, okio 3.18.2 (`pom.xml:166-200`); silo `pgsty/silo:RELEASE.2026-12-16T00-00-00Z` (`deploy/compose.yaml:187`) | Attachment blobs | Native silo.exe on 9000 (`scripts/stack.sh:12` references RELEASE.2026-10-26; `minio` kept as a CLI alias); bucket auto-created at startup (`MinioConfig.java:105-110`) |
| Search | PostgreSQL FTS (`tsvector` + GIN) | — | Note search | `websearch_to_tsquery` + `ts_headline` + `ts_rank` (`NoteRepository.java:476-483`); `unaccent` installed (`createSchema.SQL:64`) but not chained (§4); still no synonym/dictionary tuning |
| Logging | SLF4J + Logback (Boot default) | — | — | `log4j2.version` property gone from the pom (0 hits); log pattern now carries `correlationId` (`application.yaml:181`); `org.springframework.security` level is `${NOTENODE_LOG_LEVEL_SECURITY:INFO}` — not DEBUG (`application.yaml:183`) |
| Supply chain | OWASP dependency-check-maven (`failBuildOnCVSS` 7) | 13.1.0 (`pom.xml:442`) | SCA | Execution PARKED at `<phase>none</phase>` (`pom.xml:460`) — no build runs the scan; NVD API key no longer hardcoded: supplied via the `nvd-api-key` profile from `${env.NVD_API_KEY}` (`pom.xml:488-503`) |
| API description | springdoc-openapi | 3.3.0 (`pom.xml:293`) | OpenAPI 3 description | `docs/api/openapi.json`; TS types generated into `src/api/generated/api-types.ts` by the `gen:api` script (openapi-typescript 7.13.0) |
| i18n | Hand-rolled message packs (no vue-i18n dep) | — | 9 locales | `AppLocale`: en, fr, de, es, pt-BR, zh-CN, ru, ja, ko-KR (`src/i18n/locale.ts:59`); 28 topic message files under `src/i18n/messages/`; env key `VITE_LOCALE` (`locale.ts:85`) |
| Testing | Vitest + Playwright + JUnit/Testcontainers + JaCoCo | vitest 5.1.2 / Playwright 1.66.1 / jacoco 0.8.16 (`pom.xml:398`) | Frontend + e2e + backend | 79 frontend test files, 9 e2e specs, 76 backend `*Test.java`; Testcontainers Boot-managed (`pom.xml:330-343`), behind the surefire exclusion + the `container-tests` profile — the gate stays offline |
| Frontend tooling gates | ESLint + Prettier + vue-tsc | eslint 10.17.0, prettier 3.10.3 | `typecheck`/`lint`/`format` scripts | `scripts/gate.sh` runs them (`FE_RUNS`: test, typecheck, lint, format:check, build) |
| Static host | nginx | — | Serves the built SPA; strips `/api`, routes the OAuth names | `deploy/nginx.conf` (`location /api/`, `check-auth\|logout\|login\|error`, `/oauth2/`); `frontend_host` container on 8086, behind profile `host` (`deploy/compose.yaml:397-406`) |
| Assistant LLM proxy | Vite `/v1` mount + `VITE_ENDPOINT` | — | CORS-free loopback to the OpenAI-compatible server | Default `http://127.0.0.1:8080`; only the origin is kept, any trailing path dropped (`vite.config.ts`) |

Runtime topology (as measured at this HEAD): the compose defaults are Postgres 5432, Silo 9000, `keycloak_db` 5434, Keycloak 8081 (container→8080), `frontend_host` 8086 (nginx, profile `host`) and backend 8087 (→8085) (`deploy/README.md:32-39`); the dev box overrides 5433/9100 via the git-ignored `deploy/.env` (`deploy/README.md:150`). **8085 is the standing native backend default** (`NOTENODE_SERVER_PORT:8085`, `application.yaml:11`; `README.md:39`) — the old "backend 8080" is gone; 8080 on this box belongs to an unrelated OpenAI-compatible server, which is also what the LLM proxy defaults to. Native start is still the Quick start, but the native `kc.bat` answers 8082 on the dev box and is DOWN — the container owns 8081 (`README.md:84,113,116`; `scripts/stack.sh:29`). Script orientation is mixed: everything in `scripts/` is bash (`stack.sh`, `deploy.sh`, `gate.sh`); `.bat`/`cmd` survives only in the Quick start and `setup/sql/script.bat` (`README.md:64`). LAN-IP hard-coding is gone from config — `git grep 192.168` hits only this file, `docs/` and one CORS test fixture (`WebConfigCorsMappingTest.java:89-90`); the P1 port change to 8085 is now the committed default everywhere, not a local note; the container path publishes 8087 (browser host 8086) per root `README.md:38` and `deploy/README.md:38-39`.

---

## 6. Frontend component inventory

Re-taken 2026-12-24 against `frontend/notenode-app/src` (70 698 lines total, tests co-located as `*.test.ts`). The god-component is gone: `Browse.vue` (2 295) became a 191-line `views/BrowseView.vue` composed of `components/` panels and `features/` composables. `src/config/` does not exist; app config lives in `flags.ts` and `vite` env.

| File | Lines | Role | State |
|---|---|---|---|
| **Shell** | | | |
| `App.vue` | 152 | Root: router-view, dialogs, theme | OK |
| `main.ts` / `flags.ts` | 55 / 75 | Bootstrap / feature flags | OK |
| `router/index.ts` | 104 | Routes `/`, `/home`, `/help`, `/browse`, catch-all | OK (no `/login`; `Login.vue` is gone) |
| **Views** | | | |
| `views/BrowseView.vue` | 191 | Browse page: chrome + layouts + dialogs, all state via `features/browse` + `features/navigation` composables | ex-god-component, split |
| `views/HelpPage.vue` / `Home.vue` / `NotFoundPage.vue` | 198 / 71 / 47 | Static pages | OK |
| **`components/` (shared)** | | | |
| `NotesPanel.vue` | 392 | Notes table + pagination | OK |
| `DesktopLayout.vue` / `MobileLayout.vue` | 361 / 335 | 3-pane / single-pane layouts, resizable panels | Assistant pane wired (`features/assistant`) |
| `TagManageDialog.vue` / `TagPickerBar.vue` | 340 / 276 | Tag CRUD / inline tag picker | OK |
| `SearchBar.vue` | 227 | Debounced search suggestions | OK (no PrimeVue-icon leftovers) |
| `MenuList.vue` | 221 | Menu model → menu UI | OK (model in `features/ui`) |
| `BrowseOtherDialogs.vue` / `BrowseChrome.vue` | 195 / 163 | Misc browse dialogs / top bar, one reactive model prop each | OK |
| `PropertiesDialog.vue` | 158 | Node/note properties | OK |
| `BrowseNodeDialogs.vue` / `BrowseNoteDialogs.vue` | 100 / 95 | Node/note CRUD dialog hosts (prompts in `features/node`, `features/note`) | OK |
| `NetworkErrorDialog.vue` / `RestoreRefusalDialog.vue` / `NotAuthorizedDialog.vue` / `AboutDialog.vue` | 89 / 83 / 72 / 60 | Misc dialogs | OK (old `SessionTimeoutDialog`, `Footer.vue`, `HistoryDialog` no longer in `components/`) |
| **`features/` (per-feature logic, non-test lines)** | | | |
| `assistant/` | 7 347 (58 files) | Assistant chat: tabs, composer, Vditor, menus, 10 locales, `assistant.css` 1 687 | Largest feature; own i18n tree |
| `history/` | 2 479 (15 files) | Version list, diff, restore (`HistoryDialog.vue` 427, restore composable) | Restore/diff exist (old "view-only" claim superseded) |
| `note/` | 1 495 (11 files) | Note CRUD dialogs, row selection, unsaved guard | OK |
| `browse/` | 1 484 (8 files) | Browse model, tree/dialog/row wiring | OK |
| `ui/` | 1 342 (4 files) | Menu model, greyouts, screen/session menu groups | OK |
| `editor/` | 1 327 (10 files) | Vditor build/toolbar/upload/save, read-only | OK |
| `navigation/` | 972 (2 files) | Panel resize (`useLayoutPanels` 854), shortcuts | OK |
| `node/`, `trash/`, `tags/`, `attachments/`, `tree/`, `search/`, `move/`, `export/`, `table/`, `changeAttribution/` | 60–797 each | Per-feature composables and dialogs | OK |
| **`stores/` (Pinia)** | | | |
| `assistantRequestStore.ts` / `tagsStore.ts` / `treeStore.ts` / `assistantSessionStore.ts` | 282 / 250 / 238 / 234 | Assistant req/session, tags, tree | OK |
| `notesStore.ts` / `transferStore.ts` / `legacyStorageMigration.ts` | 180 / 172 / 99 | Notes, cross-pane transfers, localStorage migration | OK |
| `propertiesStore.ts` / `trashStore.ts` / `session.ts` / `uiStore.ts` / `editorStore.ts` / `userStore.ts` | 45–79 | Misc state | OK |
| **`api/`** | | | |
| `api/generated/api-types.ts` | 1 880 | Generated API types | Generated, not hand-mirrored (old claim superseded) |
| `endpoints/`: `noteService` 261, `tagService` 150, `nodeService` 149, `userIdentityService` 61, `noteRestoreHistoryService` 46, `attachmentService` 36 | 36–261 | Thin service wrappers (old `services/*.ts` replaced) | OK |
| `client.ts` / `revisionAdoption.ts` / `permissionRefusal.ts` / `paging.ts` | 50 / 173 / 94 / 65 | Axios client, revision/permission handling, paging | OK |
| **i18n / models** | | | |
| `i18n/locale.ts` / `i18n/messages.ts` + `messages/*.ts` (28 files) | 280 / 283 + 4 178 | Locale state (9 Quasar packs) / message rows | OK |
| `models/*.ts` (10 files), `mappers/nodeMapper.ts` | 8–95 | TS mirrors of Java DTOs | Small hand-written models remain alongside generated types |
| `utils/dateUtils.ts` | 29 | Date formatting | OK |

---

## 7. Ops / environment assets

### 7.1 `scripts/` — the toolbelt (11 scripts, all tracked)

| Script | Purpose |
|---|---|
| `api-contract.sh` | API contract workbench: re-checks `docs/api/openapi.json` against the generated `api-types.ts` |
| `cdn-audit.py` | Lists every absolute http(s) URL inside the built frontend |
| `deploy.sh` | Deploy runner for `deploy/compose.yaml` (podman via WSL), the pure-script half of DEPLOY-PLAN B1 |
| `gate.sh` | Runs the seven gate runs a commit owes (backend/frontend) in one place |
| `osv-scan.py` | Keyless dependency vulnerability probe (stopgap for OWASP dependency-check) |
| `preflight.sh` | Reads the machine and `deploy/.env`, refuses with a named reason for anything it cannot answer |
| `schema-freshness.py` | Checks the DB schema against the SQL files (Flyway parked by the owner) |
| `shapes.sh` | Authenticated shape probe: payload-level checks per authenticated GET (smoke.sh covers status codes) |
| `smoke.sh` | Read-only backend smoke probe, safe against a real database |
| `stack.sh` | Local dev helper: starts/stops the non-Windows-service parts (Silo 9000, Keycloak 8081, backend 8085, …) |
| `sync-vditor-assets.sh` | Copies Vditor's runtime assets from `node_modules` into the app's public dir |

(`scripts/__pycache__/` is build residue, not a script.)

### 7.2 `setup/` — manual database bootstrap (Windows/.bat based)

| Asset | Path | Purpose | Status |
|---|---|---|---|
| Postgres Dockerfile | `setup/docker/postgresql.dockerfile` | Postgres 16 image, `COPY ./sql/*.sql /docker-entrypoint-initdb.d/` | ✅ old build-context mismatch fixed: header documents building with `setup/` as context; `POSTGRES_USER` now `postgres` (matches `createSchema.SQL`'s `OWNER TO postgres`), no `notenodeadm` |
| Schema scripts | `setup/sql/createSchema.SQL`, `attachmentsSchema.SQL`, `attachmentActiveFlag.SQL`, `appRole.SQL`, `user.SQL`, `userKeycloak.SQL`, `keycloakSchema.SQL` | Manual bootstrap: full schema, attachments table + active flag, two runtime roles (`notenode`, `notenode_app`), Keycloak role | No migration tooling; applied by hand, owner only |
| Applied chain | `setup/sql/p5_13…p5_29.SQL`, `p8_30…p8_35.SQL` | Ordered change chain (order per each file's header, not numeric; `p5_14`/`p5_16` are row repairs kept out of the bootstrap; `p8_35` applied by hand outside the runner) | ⚠️ chain is hand-maintained, no versioning |
| Windows helpers | `setup/sql/script.bat`, `scriptKeycloak.bat` | Bootstrap runners for the app DB and Keycloak DB | ✅ both committed; refuse to run without `NOTENODE_DB_PASSWORD` / `KEYCLOAK_DB_PASSWORD` (old "uncommitted" claim stale) |
| DB backups | `setup/dumps/backup.bat` + dumps on disk (`nodenode_backup/`, `notenode_backup_14052026.tar`, `notenode_live_20261112.dump`, `kc-export/`) | `pg_dump` of `keycloak` and `notenode` | ✅ old "committed to Git" claim fixed: `setup/dumps/*` is git-ignored except `backup.bat` and its README (which inventories each dump); ⚠️ `backup.bat` still hardcodes `-U postgres` |

### 7.3 `deploy/` — the container half

| Asset | Path | Purpose | Status |
|---|---|---|---|
| Compose stack | `deploy/compose.yaml` (794 lines) | 6 services — `postgres`, `silo` (pgsty/silo), `keycloak_db`, `keycloak`, `frontend_host`, `backend` — plus 4 named volumes; podman/WSL on this box | ✅ replaces the old "no app containers, no compose" finding |
| Containerfiles | `deploy/Containerfile.backend`, `deploy/Containerfile.frontend` | Backend: jar-first build, layers split (ASK 176). Frontend: build outside, copy artifact in; nginx host | ✅ both present (old "no Dockerfile" finding stale) |
| nginx config | `deploy/nginx.conf` | One `server` block: serves the SPA `dist` and proxies `/api` to the backend; copied into `Containerfile.frontend` | ✅ |
| Environment config | `deploy/.env.example` (26 keys: DB, Silo, MinIO, Keycloak, ports, images); `deploy/.env` | Credential/endpoint contract for the stack; refuses empty passwords | ✅ `.env` is git-ignored (`.gitignore:22`), not in the repo |

### 7.4 `.bat` files and the `docs/` shelf

- `.bat` files live only under `setup/`: `setup/sql/script.bat`, `setup/sql/scriptKeycloak.bat`, `setup/dumps/backup.bat`. None at the repository root.
- `docs/` shelf: `MASTER_PLAN.md`, `DEPLOY-PLAN.md` (the container-half rulings), `RUNBOOK.md`, `RUN-EVERYTHING.md`, `SECRETS.md` (credentials moved out of tracked files), `STATE.md`, `ARCHITECTURE.md`, `VDITOR-FEATURES.md`, `VDITOR-TABLES.md`, `RULING-LEDGER-2026-11-06.md`, plus `api/` (openapi), `baseline/`, `assets/`.

### 7.5 Remaining gaps

| Asset | Status |
|---|---|
| CI/CD | ❌ none (no `.github/`, no CI config of any kind) |
| Environment config | ✅ old "hardcoded LAN IPs and secrets" finding stale: `application.yaml` reads env placeholders (`NOTENODE_DB_URL`, `NOTENODE_DB_USER:notenode_app`, `NOTENODE_DB_PASSWORD`, `NOTENODE_KEYCLOAK_ISSUER_URI`), no secrets; `frontend/notenode-app/.env.local` is git-ignored, `VITE_BACKEND_URL` points at localhost |

---

## 8. Missing — functional / product gaps

Re-taken in place 2026-12-24, row by row, against the tree as it stands; sections 2-5 of this file are the evidence base. Of the 19 rows of 2026-08-08: **12 CLOSED, 3 PARTIAL, 2 OPEN, 2 RULED** (the two ruled rows are owner words recorded in sections 17 and 20, not gaps).

| Gap | Status | Detail (as measured today) | Impact | Suggested fix |
|---|---|---|---|---|
| **No ownership / tenancy** | CLOSED | `owner_id varchar NOT NULL` on `note` and `notennode` (`p5_23_ownerIsTheLogin.SQL:100-101`, `p5_24_ownerIdBecomesNotNull.SQL:101-102`); `OwnershipGuard` refuses foreign rows 403; the tree query filters `owner_id = :caller`, attachment list is caller-scoped fail-closed (§2 rows 1, 33). The `users` table is still unused, but tenancy no longer needs it | — (gap closed) | — |
| **Roles parsed but never enforced** | PARTIAL | A gate exists and is enforced: `SecurityConfig` refuses any caller without `hasAuthority("ROLE_DEFAULT-ROLES-NOTENODE")` on every address but the OIDC flow's `/login/**` (`SecurityConfig.java:78-79`, constant at `NotAuthorizedAccessDeniedHandler.java:83`); realm roles are parsed into `ROLE_*` authorities (`KeycloakGrantedAuthoritiesConverter.java:19-41`). What remains: `@PreAuthorize` appears nowhere (0 hits in `backend/src/main/java`) -- no admin/editor/read-only differentiation among role holders | One shared gate for every endpoint | Method security / per-endpoint roles if a multi-role realm is ever wanted |
| **History is view-only** | CLOSED | Restore landed: `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` (`NoteVersionRestoreController.java:86`), restore history `GET /notesVersionRestores/{noteId}` (`NoteRestoreHistoryController.java:71`), `note_restore` table (`p5_19_restoreVersionWhoAndWhen.SQL:86-96`); side-by-side diff in the SPA: `features/history/HistoryDiffPane.vue`, `useVersionRestore.ts`, `historyDiff.ts` (§2 row 15) | — (gap closed) | — |
| **Node history orphaned** | CLOSED | `GET /notenodesHistory/{nodeId}` (`NoteNodeHistoryController.java:77`), `NoteNodeHistoryService`/`Repository`, and UI: `features/history/FolderHistoryPane.vue`, `useFolderHistoryPanel.ts` (§2 row 16) | — (gap closed) | — |
| **Hard delete with cascade** | CLOSED | "Delete means MARK, not REMOVE" since 2026-10-25: `NoteNodeService.deleteNodeById` marks `active=false`, cascade never fires, restore via `PATCH /notenodes/{nodeId}/restore`, last active root protected 409 (`RootNodeUndeletableException`); notes likewise (`NoteService.markNoteInactive`); trash UI in `features/trash/`; composite FKs are `ON DELETE RESTRICT` (`p5_28_perOwnerRoot.SQL:255-262`) (§2 rows 2, 8, 31) | — (gap closed) | — |
| **No node move/reorder endpoint** | CLOSED | `PATCH /notenodes/{nodeId}/move/{newParentId}` (`NoteNodeMoveController.java`, `NoteNodeMoveService`) with a cycle-guarding recursive walk (`NoteNodeRepository` ~:292) plus root/marked guards; SPA dialog `features/move/MoveFolderDialog.vue` (§2 row 32, §3) | — (gap closed) | — |
| **No note content PATCH** | CLOSED | Update split out of `POST /notes` into `PATCH /notes/{noteId}` (`NoteController.java:252`) with an optimistic-lock revision body (§2 row 5, §3) | — (gap closed) | — |
| **No optimistic locking** | CLOSED | `revision bigint NOT NULL DEFAULT 0` on `note`/`notenode`/`tag`/`note_tag` (`p5_17_revisionOnNoteAndNode.SQL:49-52`, `p8_32`, `p8_33`); writes carry the expected revision (`RevisionRequest`/`RevisionGuard`) and the DB refuses a raced write (`WHERE ... AND revision = :expected` -> 409 `StaleRevisionException`). Deliberately not JPA `@Version`: `Note.java:62-69` records the decision -- same protection, one voice | — (gap closed) | — |
| **No note↔attachment link** | PARTIAL | The join table landed: `note_attachment(note_id, sha256_signature)` with `NoteAttachmentLinkService`/`Repository`/`model/NoteAttachmentLink.java` (`p5_18_attachmentLinksOnNotes.SQL:93-120`), so notes do link to attachments (§2 row 14). What remains: no HTTP endpoint maps the links, no reference counting, and the purge job is ruled out -- owner ruling 2026-10-25, "nothing is physically removed" (`NoteAttachmentLinkRepository.java:32-34`, `NoteAttachment.java:23-24`; §14 records purge as forbidden without a ruling) | Orphan files still accumulate in MinIO by design | None owed unless the owner opens a purge ruling |
| **No export/import** | PARTIAL | Export half closed: `GET /notenodes/{nodeId}/export` streams the whole folder subtree as ZIP including attachment bytes (`NoteExportController.java:102`, `NoteExportAttachments`); single-note Markdown behind `VITE_FEATURE_MARKDOWN_EXPORT` (`features/export/markdownExport.ts`, `treeZipExport.ts`) (§2 row 30). What remains: Markdown import exists nowhere in `src/` or the backend | No way back in from Obsidian-style folders | `POST` import or a picker, if the owner wants it |
| **No tags / bookmarks / pinning / favorites** | CLOSED | Tags landed: `TagController` (CRUD + `/tags/inactive`, `/tags/notes`, `/tags/ofNotes`), `tag` + `note_tag` tables with owner-match and five-tag-cap triggers (`p8_30`-`p8_34`), `TagService.MAX_TAGS_PER_NOTE = 5`, SPA in `features/tags/` + `TagPickerBar.vue` (§2 row 29, §3, §4). Bookmarks/pinning/favorites were never asked for again | — (gap closed for tags) | — |
| **No pagination or limits** | CLOSED | `Pageable` everywhere it counts (24 backend files): `/notenodes/active` and `/notes/parent/{id}` return `Page` default size 50, max 200 (`application.yaml:55,58`); trash lists, tags and attachments all page (§2 rows 1-3, §3) | — (gap closed) | — |
| **Search quality** | CLOSED | `websearch_to_tsquery` ("never raises", so `& ! ( )` no longer 500) + `ts_headline` snippet + `ts_rank` relevance order (`NoteRepository.java:476-483`), with paging (§2 row 17, §3, §5). One named remainder: `unaccent` is installed but still not chained into the search config (§4), so accents are not folded -- a tuning ask, not the error-on-odd-input this row reported | — (gap closed) | Chain `unaccent` if accent-folding is wanted |
| **No auto-save / drafts** | RULED | Not a gap. Owner word 2026-11-15, verbatim: **"For 11 no autosave, no draft, you responsability."** -- section 20 records the ruling and the three things that carry typed-text safety instead (unsaved-changes guard on the doors that replace text, the session line, the four pins) | — (ruled out) | None; do not build one (§20's duty) |
| **No unsaved-changes guard on tree switch** | RULED | Not a gap. Owner word 2026-11-15, verbatim: **"no"** -- section 17 records that a folder click is not to warn: nothing on the tree-select path can replace the editor's text, so the 2026-08-08 suggestion ("reuse `hasContentChanged()` in node select") is not taken | — (ruled out) | None (§17) |
| **No i18n** | CLOSED | Nine locales, hand-rolled (no `vue-i18n` dep): `en`, `fr`, `de`, `es`, `pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR` in `src/i18n/locale.ts` (`AppLocale`), 28 topic message packs under `src/i18n/messages/`, `VITE_LOCALE` env key; Quasar + Vditor packs cover the chrome strings (§2 row 34, §5) | — (gap closed) | — |
| **AI assistant** | OPEN | Still frontend-only: full chat UI in `features/assistant/` (`AssistantChat.vue`, `llm.ts`, `store.ts`, composables, 9-locale i18n) talking to a user-configured OpenAI-compatible endpoint (`VITE_ENDPOINT` > last-used > loopback default), but 0 backend code names an assistant (§2 row 28). Section 20 explicitly does not rule it; it stays an open item | Advertised capability, not delivered | Decide: build the backend, or drop the panel |
| **No audit of *who*** | CLOSED | Every write names who and when: `last_changed_by` (`p5_20_everyWriteNamesItsCaller.SQL:68`, `p5_19_restoreVersionWhoAndWhen.SQL:144`) and `last_changed_at NOT NULL` (`p5_27_lastChangedAtBecomesNotNull.SQL:86-87`) on `note` and `notenode`; `RevisionRequest` bodies on rename/delete/restore/move (§2 row 33, §4). History rows still carry no per-row actor, but the live row does | — (gap closed) | — |
| **No rate limiting / audit log / CSRF** | OPEN | Still true: `csrf.disable()` (`SecurityConfig.java:47`) on a non-stateless session app, and no rate-limit filter anywhere in `backend/src/main/java`. The code itself records the debt: "A public deployment owes its own row - TLS plus a Secure cookie, CSRF re-evaluated, rate limiting on" (`SecurityConfig.java:57`) | Weaker posture for an internet-facing deployment | Before any public deploy: TLS + Secure cookie, CSRF re-evaluated or pure Bearer, rate limit |

---

## 9. Missing — engineering & delivery gaps

Re-taken in place 2026-12-24, row by row, against the tree as it stands; sections 1-8 of this file are the evidence base. Of the 17 rows of 2026-08-08: **11 CLOSED, 4 PARTIAL, 1 OPEN, 1 RULED** (the ruled row is an owner ruling recorded at `deploy/compose.yaml:38`, not a gap).

| Area | Status | Current state (as measured today) | What's missing |
|---|---|---|---|
| Unit tests | CLOSED | 78 test `.java` files under `backend/src/test` (980 `@Test` sites, §1); 79 `*.test.ts` co-located under `frontend/notenode-app/src` (1 485 `it()`/`test()` sites); vitest 5.1.2 is the runner (`package.json`: `"test": "vitest run"`) (§1, §5) | — (gap closed) |
| Integration / E2E | CLOSED | Testcontainers Boot-managed (`pom.xml:330-343`), behind the surefire exclusion + the `container-tests` profile (`pom.xml:425-523`) so the gate stays offline; `*UnderTestcontainersTest.java` files run a real Postgres (e.g. `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest.java`); Playwright 1.66.1: 9 specs under `e2e/` (auth, exportZip, noExternalHost, noLogin, noteSave, richBlocks, treeCrud, uiRead, uploadInsert); vitest for the SPA (§1, §5) | — (gap closed) |
| CI/CD | OPEN | Still none: 0 `.github/`, 0 `.gitlab-ci.yml`, 0 `Jenkinsfile`, 0 `.circleci` (§1); the OWASP dependency-check stays parked at `<phase>none</phase>` (`pom.xml:460`) and `scripts/osv-scan.py` is a keyless stopgap (§7.1); the seven gate runs a commit owes live in `scripts/gate.sh` and are run by hand (§7.1) | Build + test + dependency-check + lint on every push — the 2026-08-08 ask, unchanged |
| API documentation | CLOSED | springdoc-openapi-starter-webmvc-ui 3.3.0 (`pom.xml:290-294`, Swagger UI included); `docs/api/openapi.json` with 36 paths; TS types generated into `src/api/generated/api-types.ts` (1 880 lines) by the `gen:api` script (openapi-typescript 7.13.0, `package.json:19`); `scripts/api-contract.sh` re-checks the contract against the generated types (§5, §7.1). Residue: 10 small hand-written model mirrors remain alongside the generated types (§6) | — (gap closed) |
| DB migrations | RULED | Flyway ruled DEFERRED by the owner: `deploy/compose.yaml:38` "Flyway stays DEFERRED", 0 flyway dependency in the pom; `application.yaml:123` `sql.init.mode: never` (the comment above it cites `docs/DB-SECURITY-PLAN.md` section 17); the schema is a hand-applied chain — `setup/sql/script.bat` chains 22 files in ruled order (§4, §7.2) and `scripts/schema-freshness.py` checks the live DB against the SQL files (§7.1) | Nothing owed — the tooling is ruled out, not missing; re-open only by a new owner ruling |
| Containerisation | CLOSED | `deploy/compose.yaml` (794 lines) declares 6 services — postgres, silo, keycloak_db, keycloak, frontend_host, backend — plus 4 named volumes; `deploy/Containerfile.backend` (jar-first, split layers) + `Containerfile.frontend` (build outside, copy artifact, nginx host); `deploy/nginx.conf`; `deploy/.env.example` (26 keys) + the git-ignored `.env`; `scripts/deploy.sh` + `scripts/preflight.sh` (§7.3). The realm `import` JSON was never taken up: `setup/dumps/kc-export` holds 0 entries (§5); the realm is configured by hand in the console (README Quick start step 2) | — (gap closed; the realm export was not taken up, the realm is hand-configured) |
| Frontend tooling | CLOSED | eslint 10.17.0 + prettier 3.10.3 + vue-tsc 3.4.4 (§5); `package.json` scripts: `typecheck` (`vue-tsc -b --force`), `lint` (`eslint .`), `format`, `test` (`vitest run`); `scripts/gate.sh` runs the seven gate runs a commit owes (backend 2, frontend 5), reading every exit directly, never a pipe tail (§7.1) | — (gap closed) |
| Error handling | CLOSED | `web/ApiProblemAdvice.java` (`@RestControllerAdvice`) folds refusals into RFC-9457 `ProblemDetail` — `MethodArgumentNotValid`, `ResponseStatusException`, the named exceptions (StaleRevision, ForeignRow, StorageFailure, …); 13 files reference `ProblemDetail`; the services' `null` results are thrown as `ResponseStatusException` at the controller (`NoteNodeController.java:153-167`, P5.9 C2) and answered by the advice; no plain `String` bodies (§3). The 16 `return null` left in `*Service.java` are the "not found" vocabulary, each folded at its call site | — (gap closed) |
| Validation | CLOSED | `spring-boot-starter-validation` (`pom.xml:113`, jakarta.validation-api 3.1.1); `@Valid` on the `NoteController` + `NoteNodeController` request bodies, `@NotBlank`/`@Size(max=255)` on names (§3, P5.8); DB-side CHECKs and triggers carry the rest (§4) | — (gap closed) |
| Configuration | CLOSED | 27 `${...}` env placeholders in `application.yaml` (`NOTENODE_DB_URL`/`NOTENODE_DB_USER`/`NOTENODE_DB_PASSWORD`, `NOTENODE_KEYCLOAK_ISSUER_URI`, `NOTENODE_CORS_ALLOWED_ORIGINS`, `NOTENODE_LOG_LEVEL_*`); `vite.config.ts` takes `VITE_BACKEND_URL`, default `http://localhost:8085`, no LAN IP; `git grep 192.168` hits only this file, `docs/` and one CORS test fixture (§5); `.env.example` on both halves + `application-dev.yaml.example`; `.env.local` git-ignored (§7.5) | — (gap closed) |
| Secrets | PARTIAL | Every credential is out of tracked files: `application.yaml` reads `${NOTENODE_DB_PASSWORD:}` (:101), `${NOTENODE_KEYCLOAK_CLIENT_SECRET:}` (:131), `${MINIO_ACCESS_KEY:}`/`${MINIO_SECRET_KEY:}` (:147-148); the live values sit in three git-ignored files (`application-dev.yaml`, `.env.local`, `deploy/.env`); the NVD API key moved to the `nvd-api-key` profile reading `${env.NVD_API_KEY}` (`pom.xml:477-508`, §5); 0 dump byte ever committed (`docs/SECRETS.md` section 2 row 6, re-measured); `docs/SECRETS.md` is the name inventory + rotation checklist (§7.4) | The rotation checklist's OPEN rows — `docs/SECRETS.md` section 2 rows 3, 5, 7 (object-store root pair; Keycloak admin + DB role; `notenode_app` password, "0 rotation of this name has ever happened"). Owner acts, not repo acts |
| Repo hygiene | CLOSED | Root `.gitignore` (target/, node_modules/, dist/, `.env*`, `application-dev.yaml`, `*.p12`/`*.jks`/`*.pem`, `setup/dumps/*`); `git status -uall` clean; 707 tracked files; 0 tracked `backend/target` paths; 0 tracked `~` backups (§1); the stray empty `NoteNode/` dir is gone; `LogController.java` and `MinioController.java` are deleted (0 hits under `backend/src`), `SessionTimeoutDialog.vue` and `cookieTools.ts` deleted (§2 rows 23, 25) | — (gap closed) |
| Architecture | CLOSED | The god-component is gone: `Browse.vue` (2 295 LOC) became `views/BrowseView.vue` (191 lines) composed of `components/` panels + `features/` composables (§6); 12 Pinia stores under `src/stores/` (session, userStore, notesStore, treeStore, tagsStore, editorStore, uiStore, propertiesStore, transferStore, trashStore, assistantRequestStore, assistantSessionStore) — notes/tree live in stores, not component refs (§5); `features/` split per feature (assistant 58 files, history 15, note 11, browse 8, …) (§6) | — (gap closed) |
| Observability | PARTIAL | The log pattern carries the correlation id: `logging.pattern.level` `"%5p [correlationId=%X{correlationId}]"` (`application.yaml:180-181`); levels env-driven (`NOTENODE_LOG_LEVEL_SECURITY:INFO`, `NOTENODE_LOG_LEVEL_APP`, `application.yaml:183-184`); JaCoCo 0.8.16 wired into the build (`pom.xml:395-402`, prepare-agent + report) (§5) | Actuator — 0 actuator in the build and the shipped jar, said so in writing (`pom.xml:267-269`, `application.yaml:29`); no health/metrics endpoint, no structured (JSON) logging |
| Docs | PARTIAL | READMEs rewritten: the root README carries the app screenshot (`docs/assets/screenshot.png`, added 2026-12-24, `e6b70da`, tagged `v0.7.5`) and a Quick start with versions (JDK 21, Keycloak 26.8.4, `README.md:62-70`); `docs/` shelf: `ARCHITECTURE.md` (ASCII shape diagram + the two halves counted), `RUNBOOK.md`, `RUN-EVERYTHING.md`, `MASTER_PLAN.md`, `DEPLOY-PLAN.md`, `SECRETS.md`, `STATE.md`, `README-APPENDIX.md`, `api/openapi.json` (§7.4); the stale PrimeVue claim is gone (§5) | CHANGELOG — 0 files anywhere in the repo; release notes live only in git tag messages |
| Versioning | PARTIAL | Git tags now exist and read semantic: `v0.1.0`, `v0.1.0-baseline`, `v0.2.0-backend4` … `v0.7.4`, `v0.7.5` (21 version tags among 27, annotated — e.g. `v0.7.4` "doc cleanup", `v0.7.5` "docs: add app screenshot…") | The manifests never moved: backend `pom.xml:43` still `0.0.1-SNAPSHOT`, frontend `package.json:4` still `0.0.0`, and the About dialog still renders "Version: 0.0.0" in all 9 locales (`src/i18n/messages/dialogPropertiesAbout.ts:133-143`); no release-notes file |
| Editor patch | CLOSED | Obsolete: `patches/` is gone and patch-package has 0 hits in `package.json`; the vditor assets are vendored instead — `scripts/sync-vditor-assets.sh` copies them from `node_modules` into `public/vditor/dist` (531 files, stamp file), mounted with `cdn: '/vditor'` (`features/editor/editorBuild.ts` ~:105; §2 row 10, §5) — the offline/intranet CDN risk is fixed | — (the patch mechanism the row asked for is obsolete; vendoring replaced it) |

---

## 10. Dead / broken / risky code inventory

Re-verified row by row against the current tree. Verdicts: FIXED (what happened, with evidence), GONE (the file/code no longer exists), STILL PRESENT (severity may have moved).

| Location | Issue | Severity |
|---|---|---|
| `views/Home.vue` → `router.push('/login')`, `'/help'` | FIXED. `/help` is now a declared route (`HelpPage.vue`, registered at `router/index.ts:31`) and `Home.vue` pushes only there (`Home.vue:26`). The `/login` route never existed; `Login.vue` was deleted in P3.1 (decision D14, comment at `Home.vue:10-12`) and the only real login entry is the backend `/check-auth` redirect | Fixed |
| `views/Login.vue` → `sessionStore.resetSession()` | GONE. `Login.vue` deleted in P3.1 as orphaned dead code (decision D14; `router/index.ts:24-25`, `Home.vue:10-12`) | Gone |
| `components/SessionTimeoutDialog.vue` | GONE. No such file; no `SessionTimeoutDialog`, `isSessionExpiringSoon` or `countdown` reference anywhere in `src/`; PrimeVue was never in `package.json` and the app runs on Quasar instead | Gone |
| `SearchBar.vue`, `Browse.vue getIcon()`, `AppMenuBar` icons | FIXED. PrimeVue is gone (not in `package.json`); icons are Quasar material icons via `q-icon` — `SearchBar.vue:20` (`name="search"`), `TagPickerBar.vue:75`, `MenuList.vue` renders `item.icon` (`quasar` 2.37.0 + `@quasar/extras` 2.1.0 in `package.json`) | Fixed |
| `Browse.vue handleCut/handleCopy/handlePaste` | FIXED (downgraded to intentional). The `console.log()` stubs live in `features/navigation/useShortcuts.ts` (not `useMenu.ts`); their console lines were removed 2026-12-19 and the handlers are shipped silent no-ops, pinned by `useShortcuts.test.ts`, until P5/P8 owns a real clipboard (`useShortcuts.ts:38-50`) | Fixed (deliberate no-op) |
| `MenuRenderer.vue` vs `AppMenuBar.vue` | GONE. Neither file exists; `MenuList.vue` is the single menu component and it renders `item.tooltip` in a `q-tooltip` (`MenuList.vue:41,75,94`), closing the lost-UX half | Gone |
| `Footer.vue` | GONE. Deleted in P3.1 (decision D7); `App.vue:21-22` records it as unreferenced dead code, recoverable from git | Gone |
| `services/cookieTools.ts` | GONE. No such file; 0 references to `cookieTools` in `src/` | Gone |
| `controller/LogController.java` | GONE. No such file; no `/log` mapping in any controller | Gone |
| `controller/MinioController.java` | GONE. No such file; no `"/minio` mapping anywhere in `src/main/java` (controller mappings: `/attachments`, `/notenodes`, `/tags`, notes/history/auth addresses) | Gone |
| `exception/UnauthorizedException.java` | FIXED. Now thrown (`AuthController.java:78,101,302`, `CallerLogin.java:124`, and ownership paths) and mapped by `ApiProblemAdvice.handleUnauthorizedRequest` to a 401 `ProblemDetail` (advice header, `ApiProblemAdvice.java:89-95,229`) | Fixed |
| `SecurityConfig` | FIXED. The `permitAll` on `/unauthenticated` was removed in P1 (comment at `SecurityConfig.java:76-78`); only `/login/**` stays public and every other request requires the realm-role authority | Fixed |
| `AuthController` | FIXED. The commented-out token-cookie block was removed in P1 and preserved in git history (`AuthController.java:26-28`) | Fixed |
| `NoteController.saveNote` used as both create and update | FIXED. Split into `createNote` (`@PostMapping("/notes")`, `NoteController.java:192`) and `updateNote` (`@PatchMapping("/notes/{noteId}")`, `:252`); `NoteService` carries both (`NoteService.java:236` records the old single-method shape) | Fixed |
| `NoteAttachmentController.uploadAttachment` | FIXED. P5.12 commit A: the upload is read once into a temp file with the SHA-256 computed in the same loop, and storage gets a fresh stream over that file; plus a declared-type gate (415), an early size gate and a mid-stream count (413) before the storage call (`NoteAttachmentController.java:215-290`) | Fixed |
| `MinioService.uploadFile` | STILL PRESENT. `stream(inputStream, -1L, 10485760L)` — the values never moved (the change to boxed `Long` is the minio 9.0.4 signature, `MinioService.java:50-62`); unknown size + 10 MiB part still applies, though uploads are now size-capped by the controller's 413 gate (`notenode.upload.max-file-size`, 1000 MB default) | Low |
| `note_history` chain triggers | FIXED. Reworked 2026-10-25/27 and folded into `setup/sql/createSchema.SQL`: each trigger links exactly ONE latest unchained row — `ORDER BY candidate.create_date DESC, candidate.id DESC LIMIT 1` inside the `WHERE version_id IS NULL` subselect (e.g. `createSchema.SQL:110-117`; same shape at `:150,186,220,254,288`; history in `setup/sql/p5_13_historyChainOneTarget.SQL`) | Fixed |
| Frontend rename flow | STILL PRESENT (pinned quirk). `useNoteRenameAndMoveDialogs.ts:111` still patches the local row with `content: editor.contentBaseline.value` ("we can rename before saving"), so the table can show content the backend never received. Documented as a P4 behaviour-preserving quirk the tests assert, not fixed (`useNoteRenameAndMoveDialogs.ts:26-27`) | Medium |
| Markdown attachment links `/api/attachments/download/...` | FIXED. `deploy/nginx.conf` proxies `/api/` to the backend and strips the prefix (`proxy_pass http://notenode_backend:8085/;`, `nginx.conf:59-61`) — its header comment names this exact bug as fixed; `src/api/client.ts:9-13` records `/api` as the same-origin production path | Fixed |
| Vditor rich blocks | FIXED. `cdn: '/vditor'` set at both mount sites (`features/editor/editorBuild.ts:105`, `features/assistant/components/VEditor.vue:73`) and Vditor is vendored under `public/vditor/`; `scripts/cdn-audit.py` counts the one remaining unpkg image (`editorToolbar.ts:60-61`) | Fixed |
| `pom.xml` | FIXED. Parent is spring-boot-starter-parent 4.2.1 (`pom.xml:36`, milestone ruled out by decision D2); `log4j2.version` is gone; the NVD API key is no longer committed — it comes from the `nvd-api-key` profile reading the `NVD_API_KEY` environment variable (`pom.xml:477-494`) | Fixed |

---

## 11. Security & configuration findings

Re-taken in place 2026-12-24, row by row, against the tree as it stands; `docs/SECRETS.md` is cross-checked as the credential inventory, and §8-§9 were re-taken the same day. Of the 12 rows of 2026-08-08: **6 FIXED, 4 PARTIAL, 1 OPEN, 1 RULED** (the ruled row's premise is false: 0 dump byte was ever committed on any ref).

| Finding | Status | Where | Risk | Action |
|---|---|---|---|---|
| Keycloak client secret in plain text | **FIXED** | `application.yaml:131` now reads `${NOTENODE_KEYCLOAK_CLIENT_SECRET:}`; the live value sits in the git-ignored dev yaml | Credential leak (repo history) -- the full secret was never committed (`docs/SECRETS.md` §2) | Done: externalised and **rotated** the same day, 2026-10-17 (SECRETS.md §2 row 2, DONE) |
| DB password committed (the 2026-11-15 redaction token stood for the placeholder `changeme`; inventory: `docs/SECRETS.md` §2) | **FIXED** | `application.yaml:101` `${NOTENODE_DB_PASSWORD:}`; `setup/sql/user.SQL:3-6` takes it as a psql variable from `NOTENODE_DB_PASSWORD`; `setup/docker/postgresql.dockerfile:6-8` bakes no password, run-time only | Weak + committed -- 0 live credential value sits in any commit on any ref (SECRETS.md §2) | Done: env-driven. The rotation of the live `notenode_app` password is owed and tracked: SECRETS.md §2 row 7, OPEN |
| MinIO `notenodeminio/notenodeminio` | **PARTIAL** | the tracked `application.yaml:145-148` now reads `${MINIO_ACCESS_KEY:}` / `${MINIO_SECRET_KEY:}`; the store is Silo now (`deploy/compose.yaml:176-193`: the MINIO_* names are kept per its compatibility contract, the root pair in refusal form from `deploy/.env`) | Weak + committed -- the tracked half is clean, but the live git-ignored `application-dev.yaml:27-28` still carries the weak pair | Rotate the pair: SECRETS.md §2 row 3, OPEN; the container half's dedicated `BACKEND_OBJECT_*` pair has arrived (that row's own note) |
| NVD API key | **FIXED** | `backend/pom.xml:488-508`: the `nvd-api-key` profile activates itself from the environment and reads `${env.NVD_API_KEY}` (`:503`); 0 key in the repo | Quota leak -- closed for the repo; the name is absent in this shell today (SECRETS.md §1) | Done: moved off the pom to the env-driven profile. The portal revoke/reissue is owed: SECRETS.md §2 row 4, OPEN |
| Full DB dumps in Git (`setup/dumps/*.tar`) | **RULED** | premise false: `git log --all --name-only -- setup/dumps/` shows only `README.md` and `backup.bat` ever tracked on any ref; the dumps are git-ignored (`.gitignore:31-34`) and sit on disk only | Notes + Keycloak data exposed -- 0 dump byte was ever committed; the false "in history" claim was retracted at `23e64ee` / `868ba39` | Nothing owed for history. Whether a pre-public scrub removes the older placeholder blobs is the owner's call (SECRETS.md §2 row 6) |
| CSRF globally disabled while using cookie/session auth | **OPEN** | `SecurityConfig.java:47` `csrf.disable()` stands | CSRF on state-changing `POST/PATCH/DELETE` -- bounded by the ruled scope: ASK 22 option 1 (2026-11-03) keeps it OFF for personal/intranet use (`SecurityConfig.java:53-57`); §8 carries the row OPEN | Before any public deploy: TLS + Secure cookie, CSRF re-evaluated or pure Bearer, rate limit -- the code's own row (`SecurityConfig.java:57-59`) |
| Session/JWT cookies `secure: false` | **PARTIAL** | `application.yaml:36` now `secure: ${NOTENODE_COOKIE_SECURE:false}` -- the switch exists, the default is still false ("MUST be true behind TLS"); the ignored dev yaml pins `secure: false` (`application-dev.yaml:41`) | Cookie sent over plain HTTP -- unchanged while the stack has no TLS (the `SecurityConfig` comment says so, `:49`) | TLS first, then `NOTENODE_COOKIE_SECURE=true`; a public deploy owes this row |
| CORS allows hardcoded LAN origins | **FIXED** | `WebConfig.java:25-26` reads `notenode.cors.allowed-origins`; `application.yaml:155` defaults to `http://localhost:5173` only; the LAN origins live in the ignored `application-dev.yaml:33`; `WebConfigCorsMappingTest.java:89-90` pins two of them as a test fixture, not a default | Broad, unmaintainable -- closed: ASK 31 ruled "move CORS to configuration" NOT NEEDED, the origins are already configuration | Done |
| Keycloak issuer defaults to a LAN IP | **FIXED** | `application.yaml:140,143` `${NOTENODE_KEYCLOAK_ISSUER_URI:http://localhost:8081/realms/notenode}` -- a localhost default with an env override, 0 LAN IP in the tracked config | Deploy friction -- closed for the tracked default | Done; the host this stack's Keycloak calls itself by (`KC_PUBLIC_HOST`) stays an env / `deploy/.env` matter (SECRETS.md §1) |
| `spring.security: DEBUG` logging | **FIXED** | `application.yaml:183` `org.springframework.security: ${NOTENODE_LOG_LEVEL_SECURITY:INFO}` | Token/PII in logs -- closed: INFO default, env-driven | Done |
| `minio/max-file-size: 1024MB` + `secure:false` | **PARTIAL** | the tracked `minio:` block (`application.yaml:145-149`) carries no `secure` key any more; the caps landed on attachments (P5.12): container guards `1100MB`/`1105MB` (`:74-75`, env-driven) over the app cap `notenode.upload.max-file-size: 1000MB` (`:164`, env-driven), enforced by `NoteAttachmentController` mid-stream with the ruled 413 | DoS / large payload -- the cap is not lowered (1000MB ≈ the old 1024MB) and 0 per-user upload quota exists in `backend/src` | Lower the cap and add a per-user quota if the ruled personal/intranet scope ever widens (ASK 22); rate limiting was ruled not-needed in that scope (`WebConfig.java` comment) |
| No authorisation on data | **PARTIAL** | ownership landed (§8 row 1, CLOSED): `owner_id varchar NOT NULL` on `note`/`notenode` (`p5_23`/`p5_24`), `OwnershipGuard` refuses foreign rows 403 (`OwnershipGuard.java:117-139`), tree and list queries filter `owner_id = :caller` fail-closed; the ROLE gate exists: `SecurityConfig.java:75-79` refuses any caller without `ROLE_DEFAULT-ROLES-NOTENODE` (constant `NotAuthorizedAccessDeniedHandler.java:83`) | Any authenticated user edits/deletes all data -- closed for ownership; what remains is role differentiation: `@PreAuthorize` appears nowhere (0 hits in `backend/src/main/java`), one shared gate for every endpoint (§8 row 2, PARTIAL) | Method security / per-endpoint roles if a multi-role realm is ever wanted (§8) |

---

## 12. Prioritised roadmap

Re-taken in place against the tree as it stands; sections 8–11 are the evidence base, each row measured there row by row. The table below is the 2026-08-08 plan with a Status column added and the stale "rough effort" estimates replaced by "Next" (what remains, if anything): **6 DONE, 4 PARTIAL, 2 OPEN-in-parts (the P2 rows whose remainder is one named item), 0 dropped without a ruling** — every non-DONE remainder is either an owner act (rotation), a ruled scope (purge, Flyway, auto-save), or the single standing gap the file still carries: CI.

| Priority | Action | Why it matters | Status | Next |
|---|---|---|---|---|
| **P0 – Security** | Remove secrets & DB dumps from the repo, rotate them, add root `.gitignore`, externalise all config to env/profiles | Currently any repo reader can access prod data | DONE (repo side) — config externalised to env/profiles (`application.yaml` `${NOTENODE_DB_PASSWORD:}` etc., §9 Secrets, §11), root `.gitignore` carries `setup/dumps/*`; the "dumps in Git" premise was false: 0 dump byte ever committed on any ref (§11 row 5, RULED) | Rotation of the live names is owed and tracked as owner acts: `docs/SECRETS.md` §2 rows 3, 5, 7 (§9 Secrets PARTIAL) |
| **P0 – Data safety** | Make node/note delete soft (`active` flag already exists) and gate the SQL cascade | One click can wipe a whole subtree | DONE — "Delete means MARK, not REMOVE" since 2026-10-25: `NoteNodeService.deleteNodeById` marks `active=false`, restore via `PATCH /notenodes/{nodeId}/restore`, last active root protected 409, composite FKs `ON DELETE RESTRICT` (§8 row 5) | — |
| **P0 – Broken UX** | Declare `/login` & `/help` routes, implement or delete `resetSession()`/`refreshToken()`, drop or finish `SessionTimeoutDialog`, replace `pi pi-*` icons with Quasar icon names | The app currently dead-ends from Home | DONE — every §10 row FIXED or GONE: `/help` declared (`router/index.ts:31`), `Login.vue`/`SessionTimeoutDialog.vue`/`cookieTools.ts` deleted, Quasar `q-icon` throughout, PrimeVue gone | — |
| **P1 – Multi-user** | Add `owner_id` on `note`/`notenode`, filter every query, `@PreAuthorize` on admin operations | The blocker for anything but single-user | PARTIAL — tenancy landed: `owner_id varchar NOT NULL`, `OwnershipGuard` 403, queries filter `owner_id = :caller` fail-closed (§8 row 1, §11 row 12); the ROLE gate exists (`SecurityConfig.java:78-79`). What remains: `@PreAuthorize` appears nowhere (0 hits in `backend/src/main/java`) (§8 row 2) | Method security / per-endpoint roles, only if a multi-role realm is ever wanted (§8 row 2) |
| **P1 – Search robustness** | `websearch_to_tsquery` + escaping + ranking/highlight, chain `unaccent` | Fixes 500s and improves relevance | PARTIAL — core landed: `websearch_to_tsquery` ("never raises"), `ts_headline` snippet, `ts_rank` order, paging (`NoteRepository.java:476-483`, §8 row 13); `unaccent` is installed (`setup/sql/createSchema.SQL`) but still not chained into the search config (§4) | Chain `unaccent` if accent-folding is wanted — a tuning ask, not a correctness gap (§8 row 13) |
| **P1 – History restore** | `POST /notes/{id}/restore/{historyId}`, expose node history, add `changed_by` | Turns audit into a real feature | DONE — restore `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` + `note_restore` table + SPA diff (`features/history/HistoryDiffPane.vue`, §8 row 3); node history exposed (`NoteNodeHistoryController.java:77`, `FolderHistoryPane.vue`, §8 row 4); `last_changed_by`/`last_changed_at NOT NULL` on every write (§8 row 18). Landed as `PATCH`, not `POST` | — |
| **P1 – API hygiene** | Proper `PUT`/`PATCH` for content, `@Valid`, `@RestControllerAdvice`, `@Version` optimistic locking, pagination | Correctness + concurrency | DONE — `PATCH /notes/{noteId}` split out of `POST` (§8 row 7); `@Valid` + jakarta validation (§9 Validation); `ApiProblemAdvice` RFC-9457 (§9 Error handling); optimistic locking landed as `revision` + `RevisionGuard` -> 409 `StaleRevisionException`, deliberately not JPA `@Version` (`Note.java:62-69` records the decision, §8 row 8); `Pageable` everywhere it counts (§8 row 12) | — |
| **P1 – Attachments** | Note↔attachment join table, reference counting, purge job for soft-deleted blobs, absolute download URL configurable | Orphans + production breakage | PARTIAL — join table landed: `note_attachment(note_id, sha256_signature)` + `NoteAttachmentLinkService` (§8 row 9); download URL fixed: nginx proxies `/api/` and strips the prefix (`deploy/nginx.conf:59-61`, §10 row 14); reference counting never built; the purge job is RULED — owner ruling 2026-10-25, "nothing is physically removed" (§8 row 9) | None owed: orphans accumulate in MinIO by design unless the owner opens a purge ruling (§8 row 9) |
| **P2 – Testability** | Split `Browse.vue` into composables + Pinia stores; add Vitest + Testcontainers + Playwright; CI pipeline | Currently untestable/unsafe to refactor | PARTIAL — `Browse.vue` (2 295 LOC) became `views/BrowseView.vue` (191 lines) + `features/`/stores (§9 Architecture); 78 backend test files + 79 frontend test files, Testcontainers, Playwright 9 specs (§9 Unit/Integration-E2E). What remains: CI — 0 `.github/`, no pipeline; the seven gate runs live in `scripts/gate.sh`, run by hand (§9 CI/CD OPEN) | Build + test + dependency-check + lint on every push — the 2026-08-08 ask, unchanged (§9 CI/CD) |
| **P2 – Delivery** | Flyway migrations, Dockerfiles + `docker-compose` (postgres, minio, keycloak w/ realm export, backend, frontend), springdoc OpenAPI + generated TS types | Reproducible deploy | PARTIAL — `deploy/compose.yaml` 6 services + Containerfiles + nginx host (§9 Containerisation CLOSED); springdoc + `docs/api/openapi.json` (36 paths) + generated TS types via `gen:api` (§9 API documentation CLOSED). What remains: Flyway ruled DEFERRED (`deploy/compose.yaml:38`, §9 DB migrations RULED); the Keycloak realm export was never taken up — the realm is hand-configured (§9 Containerisation) | Nothing owed; Flyway re-opens only by a new owner ruling. Realm export optional (§9) |
| **P2 – Offline editor** | Vendor Vditor assets (`cdn` override to a self-hosted path) + wire `patches/` with `patch-package` | Required for intranet/air-gapped use | DONE — vendored: `scripts/sync-vditor-assets.sh` copies 531 files into `public/vditor/dist`, mounted with `cdn: '/vditor'` (`features/editor/editorBuild.ts:105`); the `patches/`/`patch-package` mechanism is obsolete and gone (§9 Editor patch CLOSED) | — |
| **P3 – Product** | Tags/favorites, export/import (Markdown + ZIP), auto-save/drafts, real diff view, i18n, then the AI assistant | Roadmap for the "PKM" ambition | PARTIAL — tags DONE (`TagController`, `note_tag` + triggers, 5-cap, SPA `features/tags/`, §8 row 11); export DONE (`GET /notenodes/{nodeId}/export` ZIP incl. attachment bytes, §8 row 10); diff view DONE (§8 row 3); i18n DONE (9 hand-rolled locales, `src/i18n/`, §8 row 16); auto-save/drafts RULED — owner word 2026-11-15, "no autosave, no draft" (§20); favorites never asked for again (§8 row 11) | Two open items: Markdown import exists nowhere (§8 row 10) — a `POST` or picker if the owner wants it; the AI assistant is frontend-only with 0 backend code (§8 row 17) — build the backend or drop the panel |

---

## 13. Evidence map (where to look)

*Re-taken 2026-12-24 against the tree as it stands today; every proof below was re-grepped at this stop. Two claims of the 2026-08-08 audit are now false and are rewritten rather than kept.*

| Claim | Proof |
|---|---|
| Tree built in SQL | `NoteNodeRepository.findAllActiveNodesSortedByCreateDate(Pageable, caller)` — `WITH RECURSIVE tree ...`, now paginated (P5.10) and owner-filtered: `owner_id = :caller` sits in both the anchor and the recursive leg |
| Version history at DB level | `setup/sql/createSchema.SQL` — `insert_note_history_on_{insert,update,delete}()` + 7 `CREATE TRIGGER` lines; this file is the folded-in baseline after the 2026-10-25/27 rework |
| Delete is mark-not-remove (was: cascade delete danger — FALSE) | `setup/sql/p5_28_perOwnerRoot.SQL:249,257` rebuilds both folder keys as `(parent, owner_id) ... ON DELETE RESTRICT`; `NoteNodeService.deleteNodeById()` (`:321`) and `NoteRepository.markNoteInactive()` (`:376`, via `NoteService`) set `active = false` instead of removing |
| Full-text search | `NoteRepository.searchNote()` (`:486`) — `websearch_to_tsquery` + `ts_headline` + `ts_rank`, paged and owner-filtered; `search_idx` GIN + `update_search_vector()` trigger still in `setup/sql/createSchema.SQL` |
| SHA-256 dedup | `NoteAttachmentController.uploadAttachment()` — reads into a temp file (`Files.createTempFile`, `:267`, P5.12) and digests it there; `AttachmentManagerService.uploadAndRegisterAttachment()` dedups per owner via `findOwnedBySignature()` |
| MinIO rollback on DB failure | still true: `AttachmentManagerService.uploadAndRegisterAttachment()` catch (`:161`) → `minioService.getMinioClient().removeObject(...)` (`:163`) |
| Keycloak wiring | still true: `SecurityConfig` (`:78-92`, `hasAuthority` gate + `RoleCarryingOidcUserService`), `KeycloakGrantedAuthoritiesConverter`, `application.yaml` oauth2 block |
| Quasar migration complete (was: PrimeVue→Quasar leftovers — GONE) | no `src/main.ts~`, no `primevue` in `package.json`, no `SessionTimeoutDialog.vue`; `quasar 2.37.0` at `frontend/notenode-app/package.json:25`, icon names are Material-Icons ligatures (see `src/features/search/useSearch.test.ts:384`) |
| Ownership enforced (was: missing ownership — FALSE) | `owner_id` on `note`/`notenode` via `setup/sql/p5_23_ownerIsTheLogin.SQL:100-101`, `SET NOT NULL` in `p5_24_ownerIdBecomesNotNull.SQL:101-102`; `OwnershipGuard` (`backend/.../service/OwnershipGuard.java:101`) answers 403-before-404; tree/search queries filter `owner_id = :caller` |
| Tests exist, CI still absent (was: zero tests / CI — tests FALSE) | backend: 78 `.java` files under `backend/src/test`; frontend: 79 `*.test.ts` under `frontend/notenode-app/src`; 9 Playwright specs in `frontend/notenode-app/e2e`; CI half still true: no `.github/`, no `.gitlab-ci.yml`, no `Jenkinsfile` |

---

## 14. FULL RE-TAKE 2026-11-15 -- every section of this audit re-measured against the tree as it stands today. 0 line above this section was edited, moved or removed.

**Note added 2026-12-24.** This re-take's baseline commit `0f493e4` no longer exists in the tree -- history was rewritten/re-based (section 24 records it among the cites that do not resolve) -- so every number below is a historical snapshot of 2026-11-15, not a pointer to the tree. Section 1 carries the current values as of 2026-12-24.

**How to read this.** The text at sections 0-13 is the audit of **2026-08-08** (`> Auto-generated audit ... last commit 89560d5`), and its last commit is `63a3c14` (P0 era). Nine phases and the deploy stretch have run since it was written, so a large part of what it lists as missing now exists and a large part of what it lists as broken no longer does. Per this repository's rule, the old text is kept as the record of that date and the correction lives here, forward. Every number below was taken by command at this stop, none inherited. Commands are written beside the numbers so a later hand can re-take them.

### 14.1 Section 1 "Repository at a glance", re-taken

| Item | Audit said (2026-08-08) | Answer today | Command |
|---|---|---|---|
| Commits / span | 333, 2024-12-15 -> 2026-08-08 | **1,240**, 2024-12-15 (`5e1cdfd`) -> 2026-11-15 (`0f493e4`), **1 author** (`git shortlog -sn HEAD`) | `git rev-list --count HEAD`; `git log --reverse --format='%ad %h' --date=short \| head -1` |
| Tags | "no tags" | **23 tags**, newest `v0.7.2-p8-hardening`, **0 at HEAD**, **0 remotes**, **12 local branches** | `git tag \| wc -l`; `git tag --points-at HEAD`; `git remote -v`; `git branch \| wc -l` |
| Layout | `backend/`, `frontend/notenode-app/`, `setup/`, stray empty `NoteNode/` | `NoteNode/` **0** such directory; `deploy/` now exists (`compose.yaml`, 2 `Containerfile.*`, `nginx.conf`); `.pi/` is the only untracked path | `ls -d NoteNode` (no such file); `ls deploy/`; `git status --porcelain -uall` |
| Hygiene | no root `.gitignore`, `backend/target/` noise, `*.~` backups | `.gitignore` **present**, **0** tracked `backend/target` path, **0** tracked path ending in `~`, **772** tracked files | `test -f .gitignore && echo yes`; `git ls-files \| grep -c '~$'`; `git ls-files \| wc -l` |
| Backend size | 29 Java files, ~2,013 LOC, 22 endpoints | **93** main `.java` / **15,721** LOC, **75** test `.java` / **31,423** LOC, **11** controllers, **36** paths / **39** operations in `docs/api/openapi.json` | `find backend/src/main/java -name '*.java' \| wc -l`; `find backend/src/main/java -name '*Controller.java' \| sed 's\|.*/\|\|'`; `node -p "Object.keys(require('./docs/api/openapi.json').paths).length"` |
| Frontend size | 41 `.vue`/`.ts`, ~4,906 LOC, `Browse.vue` 2,295 LOC | **224** `.ts`/`.vue` / **61,568** LOC; **`BrowseView.vue` is 185 lines** (the god component is split into **16** `src/features` areas + **9** stores + **17** `.vue` components -- `src/stores` holds **14** files counting 5 `*.test.ts`, `src/components` holds **27** counting 10; re-counted 2026-11-15 at the owner's word, section 18) | `find frontend/notenode-app/src -type f \( -name '*.ts' -o -name '*.vue' \) \| wc -l`; `wc -l < frontend/notenode-app/src/views/BrowseView.vue` |
| Tests | **0** backend, **0** frontend | **75** backend test files / **957** `@Test` sites; **65** `*.test.ts` files / **1,286** `it()`-`test()` sites; **9** Playwright specs in `frontend/notenode-app/e2e` | `grep -rh '@Test' backend/src/test --include='*.java' \| wc -l`; `grep -rhoE "\b(it\|test)\(" frontend/notenode-app/src --include='*.test.ts' \| wc -l` |
| SQL | 5 `.SQL` files, ~700 LOC | **28** `.SQL` files / **5,020** lines | `ls setup/sql/*.SQL \| wc -l`; `cat setup/sql/*.SQL \| wc -l` |
| CI/CD | none | **still none, and by ruling** -- 0 remote, `L11b` DEFERRED by the owner's word | `git remote -v` |
| Packaging | Spring Boot plugin only, no Dockerfile, no compose | `deploy/Containerfile.backend` (167 lines), `deploy/Containerfile.frontend` (58), `deploy/compose.yaml` (726, 6 services), `scripts/deploy.sh` (373) -- plus `setup/docker/postgresql.dockerfile` (21) | `wc -l < deploy/Containerfile.backend`; `wc -l < deploy/compose.yaml` |

### 14.2 Section 5 "Core technology stack", re-taken (the full register with its commands lives in `docs/DEPLOY-PLAN.md` sec 45.1 -- facts never live twice, so only the deltas are listed here)

| Row | Audit said | Today |
|---|---|---|
| Spring Boot | parent **3.5.16**, pom property says 3.5.15 (inconsistent) | **4.1.2** at `backend/pom.xml:19`, 0 conflicting property; `java.version 17` at `:30` |
| Vue / Quasar / Vite / Pinia / axios / vue-router | 3.5.40 / 2.24.0 / ^8.0 / 3.0.4 / 1.19.0 / 5.2.0 | **3.5.45 / 2.35.2 / 8.3.6 / 4.1.0 / 1.21.0 / 5.4.0** (`frontend/notenode-app/package.json`) |
| Vditor | 3.11.2, CDN-dependent, `patches/vditor/dist/index.css` never applied | **4.0.1**, and its whole runtime asset tree is **vendored** by `scripts/sync-vditor-assets.sh` into `public/` (531 files under `dist/vditor`, stamp "vditor 4.0.1 synced by scripts/sync-vditor-assets.sh") |
| Object storage | MinIO server + client 8.6.0 | **Silo** holds the bytes (`pgsty/silo:RELEASE.2026-10-26T00-00-00Z` container, native `silo.exe` on 9000); the **client** is still `io.minio:minio` **9.0.4** with the deliberate pins okhttp **4.12.0** / okio **3.9.0** (`ASK 106` ruled "(b)") |
| Identity | Keycloak, issuer a LAN IP, "no realm export in repo" | Keycloak **26.0.7** as a container; the issuer is `KC_PUBLIC_HOST`-driven, no IP baked in the tracked files; the export half is still unresolved (`setup/dumps/kc-export` holds **0 entries**, `ASK 214` row 5) |
| Search | raw `to_tsquery`, `unaccent` not chained | **`websearch_to_tsquery`** is in the code (`grep -rl websearch_to_tsquery backend/src/main` answers 1 file) and `unaccent` appears in **4** `setup/sql` lines |
| SCA | dependency-check 12.2.2, **NVD API key committed** | dependency-check **13.0.0** (`pom.xml:357`); `grep -c NVD_API_KEY backend/pom.xml` answers **6** mentions and 0 value was read or printed by this hand -- `docs/SECRETS.md` is the credential authority |
| Observability | "Actuator missing" | **0 actuator by ruling** (`ASK 214` row 2 landed a compose-level health probe with 0 actuator and 0 dependency); `springdoc-openapi 3.2.0` now describes the API (`pom.xml:221-222`) |
| Ports | backend 8080, LAN IPs baked in `application.yaml` / `vite.config.ts` | backend **8085** native, **8087** container, **8086** browser host, Keycloak **8081**, store **9000** native / **9100** container; `application.yaml` carries **25** `${...}` placeholders, 0 baked LAN IP (`git grep -l '192\.168\.'` answers 8 files and all of them are docs narrative plus one CORS test fixture) |

### 14.3 Gaps sections 8-9 and the section 12 roadmap that are CLOSED, with the evidence

| Gap as written in 2026-08-08 | Answer today | Where it was closed |
|---|---|---|
| No ownership / tenancy; any user edits everything | **Closed in the code**: `OwnershipGuard` is referenced by **14** main files and answers **403 before 404** on a foreign row | `P5.1` (`v0.4.0-p5.1-signoff`); `docs/ARCHITECTURE.md` sec 7 |
| Hard delete with cascade | **Closed**: `active = false` marking, a `trash` feature area in the SPA, and 0 purge path in the application | `docs/ARCHITECTURE.md` "Marking, not removal"; `src/features/trash` |
| History is view-only, no restore | **Closed**: `NoteVersionRestoreController` + `NoteRestoreHistoryController`, and the openapi carries `/notes/{noteId}/restore`, `/notes/{noteId}/restoreVersion/{savedVersionId}`, `/notenodes/{nodeId}/restore`, `/tags/{tagId}/restore` | `P5` item 26 and `P8`; `docs/api/openapi.json` |
| Node history orphaned | **Closed**: `NoteNodeHistoryController` serves `/notenodesHistory/{nodeId}` | `P5` era |
| No node move/reorder endpoint | **Closed**: `NoteNodeMoveController`, `/notenodes/{nodeId}/move/{newParentId}` | `P5` era |
| No note content PATCH | **Closed**: `/notes/{noteId}` is its own path in the openapi document | `P5` |
| No optimistic locking | **Closed**: `@Version` in 4 main files and `RevisionGuard` in **29**, answering **409** on a stale counter | `P5.1` / `P8` |
| No note<->attachment link | **Closed**: the `note_attachment` link table exists (`NoteAttachmentLinkRepository`) and `/notenodes/{nodeId}/export` ships | `P5.2` / `P8`; `setup/sql` |
| No export / import | **Closed** on the export half: `NoteExportController`, `/notenodes/{nodeId}/export`, `exportZip.spec.ts` in the harness | `P8` |
| No tags | **Closed**: `TagController`, 6 `/tags...` paths, `setup/sql/p8_30` - `p8_34` | `P8` |
| No pagination or limits | **Closed**: `Pageable` appears in **23** main files; `src/api/paging.ts` carries the three numbers and the ruling behind each | `P5.1` / `P6` |
| Search quality (`to_tsquery` 500s) | **Closed** as written above (`websearch_to_tsquery`) | `P5` |
| No unsaved-changes guard on tree switch | **Closed**: the guard row is `ASK 216`'s 2 h session line, live in the container and on native 8085 | `docs/DEPLOY-PLAN.md` sections 42-43 |
| No i18n | **Closed**: 9 locales (`AppLocale` at `src/i18n/locale.ts:111`), 28 files under `src/i18n/messages`, menu rows `menuGroup` / `menuViewLanguage` | `P6` / `P7` era work |
| No audit of *who* | **Closed on the data half**: `changed_by` appears in **18** files across `backend/src/main` and `setup/sql`; `changeAttribution` is a SPA feature area | `P8` |
| Unit tests / E2E / Testcontainers / lint / format gates | **Closed**: 75 backend test files, 65 frontend test files, 9 Playwright specs, Testcontainers declared (Boot-managed version), `scripts/gate.sh` runs typecheck / lint / format / build / test (**156** gate records, newest `20261114-232127`) | `P4`-`P8`; `docs/RUNBOOK.md` sec 3 |
| API documentation / generated TS types | **Closed**: springdoc 3.2.0, `docs/api/openapi.json` (36 paths), `src/api/generated/api-types.ts` (1,880 lines, 36 paths / 39 operations / 27 schemas), `gen:api` script | `L3` closed (`a8d7339`) |
| Containerisation | **Closed**: 2 Containerfiles + compose + `scripts/deploy.sh`, 6 containers all `(healthy)`; `setup/docker/postgresql.dockerfile` re-read today: 21 lines, **0 `COPY` line**, **0 `notenodeadm`**, `POSTGRES_USER=postgres`, so the broken COPY and the user mismatch it named are gone | `L11a` / `P6.3`; `docs/DEPLOY-PLAN.md` sections 16-43 |
| Repo hygiene / `.gitignore` / WIP files | **Closed**: `.gitignore` present, 0 `*.~` tracked, the `LogController` / `MinioController` / `SessionTimeoutDialog` / `cookieTools` WIP sits on the branch `wip/auth-session` **unmerged on purpose (D4)** and 0 of those files is in the tree today | `L1` / `L2`; `docs/HANDOFF.md` sec 0.1 |
| Frontend tooling (lint / prettier / typecheck) | **Closed**: `typecheck`, `lint`, `format`, `format:check` scripts exist and the gate runs them | `P2`, `P4` |
| Editor patch (`patches/` never applied) | **Closed by deletion**: `git ls-files \| grep -c '\.patch$'` answers **0**, `grep -c patch-package frontend/notenode-app/package.json` answers **0** -- the patch and the tooling are gone (0 `patches/` directory, 0 `.patch` path tracked, 0 `postinstall` script) -- whatever that patch changed is no longer applied, and the vendored **4.0.1** tree is what runs | `P7` |

### 14.4 What is STILL open from sections 8, 9, 11 and 12 (named, not closed by this hand -- closing any of them is the owner's ruling)

| Gap | Answer today | Why it stays open |
|---|---|---|
| Roles parsed, no `@PreAuthorize` | `grep -rl "@PreAuthorize" backend/src/main` answers **0** files | Ownership is guarded, role-based method security was never asked for; `ASK 22`'s scope ruling (personal / intranet use) is what the design rests on |
| CSRF, `Secure` cookie, rate limiting, CSP | CSRF still `disable()`d, cookie `secure` still default false, 2 rate-limit mentions and 0 limiter | **Ruled**, not forgotten: `ASK 22` option 1 -- personal and intranet use only, no TLS; the debt is named for any future public deployment |
| `users` table | 0 `User` entity in `backend/src/main` | `ASK 214` row 8 still open, and `setup/sql` is applied by the owner's hand only (`ASK 3`) |
| DB migrations (Flyway) | `grep -c -i flyway backend/pom.xml` answers **1** line (a comment saying it is planned), 0 flyway dependency | `L4` stays DEFERRED by the standing ruling on `setup/sql` |
| CI / CD | 0 remote, 0 pipeline file | `L11b` DEFERRED by the owner's word "I am not interested in CI at the moment" |
| Actuator | 0 actuator dependency | `ASK 214` row 2 answered the need with a compose health probe |
| Attachment purge / GC | 25 `purge` mentions across `backend/src/main` and none is a purge path | Purging is **forbidden** without a ruling (soft delete only) |
| Auto-save / drafts | 27 `autosave` / `draft` mentions and no autosave feature | Never ruled in; the 2 h session timeout (`ASK 216`) is what protects a long-open editor today |
| AI assistant | Still a placeholder: `App.vue:117` names it **D-4**, `.assistant-panel` is CSS only | Product decision, parked |
| Realm export in repo | `setup/dumps/kc-export` holds **0 entries** | `ASK 214` row 5 |
| Live Postgres version | 0 measurement taken | A server version is a database read, the owner's hand (`docs/DB-SECURITY-PLAN.md` -- left the tree 22 Dec 2026 at `eef38fb`, reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md` -- names 16.8; the container half answers `postgres:16`) |

### 14.5 Section 10 "Dead / broken / risky code inventory", re-taken line by line

| Item as written in 2026-08-08 | Today |
|---|---|
| `Home.vue` pushes `/login` and `/help`, routes never declared | **Closed**: `/help` is declared (`src/router/index.ts:40`, `HelpPage.vue`); `Login.vue` was deleted as dead code (decision **D14**) and `ls src/views` answers `BrowseView.vue`, `HelpPage.vue`, `Home.vue`, `NotFoundPage.vue` |
| `Login.vue` calls a store method that does not exist | **Closed by that deletion** |
| `SessionTimeoutDialog.vue` imports PrimeVue and missing store members | **Not in the tree** -- that file, `cookieTools.ts`, `LogController.java` and `MinioController.java` stand on `wip/auth-session` unmerged **on purpose (D4)** |
| `pi pi-*` PrimeVue icon classes render nothing | **Closed**: `grep -rn 'pi pi-' frontend/notenode-app/src` answers **0** hits; the 4 remaining `PrimeVue` strings in `src` are comments naming the removal |
| `Browse.vue` god component (2,295 LOC) | **Closed**: `BrowseView.vue` is **185** lines; behaviour lives in **16** `features` areas (re-counted 2026-11-15, section 18) |
| Cut / Copy / Paste are `console.log()` stubs | **Closed**: keyboard behaviour moved to `features/navigation/useShortcuts.ts` (`P4.8`, `cc7e0b6`), Alt-only keys held on a browser pass (G37) |
| `MenuRenderer.vue` vs `AppMenuBar.vue` duplication, tooltips never rendered | **Closed on the duplication half**: `src/components/MenuList.vue` exists and carries **13** `tooltip` mentions today (`grep -c tooltip frontend/notenode-app/src/components/MenuList.vue`); the "one `MenuList` renders **all 19 tooltips**" figure is `docs/HANDOFF.md`'s P3 record and was **not** re-taken here |
| `Footer.vue` imported then commented out | **Closed**: `Footer.vue` deleted in `P3` |
| `UnauthorizedException` declared, never thrown | **Closed**: `RestControllerAdvice` appears in **5** main files |
| `SecurityConfig` permitAll on a non-existent `/unauthenticated` | 0 re-check needed at this stop: `SecurityConfig` was rewritten in `P5`/`P6` and its comment half was corrected in source on the owner's word (2026-11-03); the CSRF half is section 14.4's ruled row |
| `AuthController` ~40 commented-out token-cookie lines | 0 re-check owed: `AuthController` is 181 lines and the session-cookie flow is documented in `docs/ARCHITECTURE.md` sec 5 |
| `POST /notes` used as create **and** update | **Closed** (see 14.3) |
| `sha256(file.getInputStream())` double-stream | 0 re-check taken at this stop (a code reading of one method is not a version or inventory claim); the upload path is exercised by `uploadInsert.spec.ts` |
| `note_history` chain trigger links all unchained rows | 0 re-check taken; the history half is exercised by the harness and the restore endpoints exist today |
| Markdown attachment links work only through the Vite proxy | **Closed on the container half**: `http://localhost:8086/` serves the built `dist` and `/api` reaches the app container, with `deploy/nginx.conf` doing the mapping and `vite.config.ts` carrying **0 `rewrite` rule**; the ruling that `/api` is the permanent path contract stands |
| Vditor assets from the default CDN | **Closed**: `scripts/sync-vditor-assets.sh` + the vendored `dist/vditor` (531 files); `scripts/cdn-audit.py` still answers `exit 1` by design while `P7`'s `ROW 6` stays parked |
| `pom.xml` version inconsistency + unused `log4j2.version` | **Closed**: one Boot version line at `:19` and **10** `<version>` elements in the whole file; `grep -c 'log4j2' backend/pom.xml` answers **0** and `grep -c 'spring.boot.version' backend/pom.xml` answers **0** |

### 14.6 Section 11 "Security & configuration findings", re-taken -- **0 credential value was read or printed by this act**; `docs/SECRETS.md` is the credential authority and this table only reports where a name lives

| Finding as written in 2026-08-08 | Answer today |
|---|---|
| Keycloak client secret, DB password, MinIO access/secret in plain text in `application.yaml` | The tracked file is env-driven: `grep -c '\${' backend/src/main/resources/application.yaml` answers **25** placeholders. The second credential home is the git-ignored `deploy/.env`, inventoried (names only, template lines only) at `docs/SECRETS.md` sec 5, and its `KC_DB_PASSWORD` rotation sheet is `docs/DEPLOY-PLAN.md` section 22 -- 0 of it was opened here |
| NVD API key committed in `pom.xml` | `grep -c NVD_API_KEY backend/pom.xml` answers **6** name mentions; whether each is a placeholder or a value is a credential question this hand does not answer -- `docs/SECRETS.md` row `R1` keeps it open |
| **Full DB dumps in Git** | **Closed in the working tree**: `git ls-files setup/dumps` answers **2** files (`README.md`, `backup.bat`) and `git check-ignore -v` shows `.gitignore:32 setup/dumps/*` swallowing the dumps. **Not closed in history**: `git log --all --oneline -- setup/dumps/ \| wc -l` answers **8** commits that touched that path, which is exactly `docs/SECRETS.md` sec 3's rewrite-or-keep decision (`R6`), still the owner's |
| CSRF disabled with cookie/session auth | **Ruled, not open**: `ASK 22` option 1 -- personal and intranet use only. `docs/ARCHITECTURE.md` sec 10 carries the row and the debt for any future public exposure |
| `Secure` cookie false / no TLS | Same ruling; the flag is `NOTENODE_COOKIE_SECURE`, default false |
| CORS hardcoded LAN origins | **Closed**: origins come from `notenode.cors.allowed-origins` (default one origin, `http://localhost:5173`) read in `WebConfig.java`; `git grep -l '192\.168\.'` answers 8 files, all of them docs narrative plus `WebConfigCorsMappingTest.java` |
| Keycloak issuer a LAN IP | **Closed in the tracked files**; the live issuer is `KC_PUBLIC_HOST`-driven and today it is a WSL address that moves with a WSL restart (`docs/ARCHITECTURE.md` sec 9.3) |
| `spring.security: DEBUG` logging | `grep -c DEBUG backend/src/main/resources/application.yaml` answers **0** |
| 1 GB upload ceiling | Bounded today on both sides: the container caps `NOTENODE_MAX_FILE_SIZE:1100MB` / `...1105MB` and the application caps `NOTENODE_UPLOAD_MAX_FILE_SIZE:1000MB`, and the declared-type check runs before a byte is read (`docs/ARCHITECTURE.md` sec 7) |
| No authorisation on data | **Closed by `OwnershipGuard`** (403 before 404); role-based method security stays open, see 14.4 |

### 14.7 Section 12's prioritised roadmap, scored against the nine phases and the deploy stretch that ran since

| Its priority | Score today |
|---|---|
| **P0 security** (secrets out, dumps out, `.gitignore`, env config) | Done in the working tree, **open in git history** (`R1`, `R6`) and open on the rotation sheet |
| **P0 data safety** (soft delete, gated cascade) | Done |
| **P0 broken UX** (`/help`, dead dialogs, `pi pi-*`) | Done |
| **P1 multi-user** (`owner_id`, `@PreAuthorize`) | Ownership **done** via OIDC claims and `OwnershipGuard`; a `users` table and method security are **still open rulings** |
| **P1 search robustness** | Done |
| **P1 history restore** | Done, plus the `changed_by` / attribution half |
| **P1 API hygiene** | Largely done (`@Valid` 4 files, advice 5 files, `@Version` 4 files, `Pageable` 23 files); 0 fresh API-shape ruling was taken here |
| **P1 attachments** | Link table and absolute-URL host done; **purge stays forbidden** by ruling |
| **P2 testability** | Done (tests, Playwright, gate runner, Testcontainers declared) |
| **P2 delivery** (Flyway, containers, OpenAPI) | Containers and OpenAPI **done**; Flyway **deferred by ruling**; CI **deferred by ruling** |
| **P2 offline editor** | Done (vendored assets); `P7`'s `ROW 6` stays parked and `scripts/cdn-audit.py` answers `exit 1` by design |
| **P3 product** (tags, export, diff, i18n, autosave, assistant) | Tags / export / diff / i18n **done**; autosave-drafts and the assistant **not ruled in** |

### 14.8 What this re-take could not measure at 0 act, and what it touched

Could not measure: the live Postgres server version (a database read, the owner's hand); anything that needs a Maven or npm run (dependency trees, resolved Boot-managed versions, test pass counts); the content of any credential or of the git-ignored config files; whether the credential-shaped strings in `pom.xml` are placeholders or values; three code-quality items in section 14.5 marked "0 re-check taken"; the SPA's runtime behaviour (0 browser act was taken, so every frontend verdict above is a file reading, not a UI test).

State at this append, all re-read by command: `date` 15 Nov 2026 09:51, HEAD `0f493e4`, `git rev-list --count HEAD` **1,240** (**1,241** after this record lands), tags **23**, 0 at HEAD, remotes **0**, branches **12**, gate records **156** newest `20261114-232127`, containers **6** all `(healthy)` and 0 touched, `git status --porcelain -uall` = this file plus `?? .pi/APPEND_SYSTEM.md`. **Acts:** 1 file written (`REPO_ANALYSIS.md`), staged by that path and by that path alone, never `-A`, **0 committed line edited, moved or removed** (sections 0-13 stand byte for byte); 0 build, 0 test, 0 gate run (a root `*.md` path is read by none of them), 0 `mvnw`, 0 npm install, 0 SQL, 0 database read or write, 0 dump opened, 0 credential read or printed, 0 byte of `deploy/.env` / `application-dev.yaml` / `.env.local` / `e2e/.auth/state.json` opened, 0 process or container touched, 0 browser act, 0 `clean`, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. ASCII only in the lines this section added; 0 CR. **0 ASK PUT -- `ASK 217` stays the next free number and numbering is the owner's word alone.** -- 2026-11-15

---

## 15. FINDING 2026-11-15 (second pass) -- ONE ROW OF SECTION 14.3 IS NOT A CLOSURE. New text only: 0 line of sections 0-14 was edited, moved or removed.

**The row.** `:364` reads: "No unsaved-changes guard on tree switch | **Closed**: the guard row is `ASK 216`'s 2 h session line, live in the container and on native 8085 | `docs/DEPLOY-PLAN.md` sections 42-43". The evidence it names does not close the gap it names.

**What the cited evidence actually is.** `docs/DEPLOY-PLAN.md` section 43 (`:427`) is `ASK 216`: **the 2-hour session timeout**, gated, built, deployed and measured. It decides how long a login survives quiet. It asks a user nothing about a half-typed note. Measured: `grep -in 'unsaved|hasContentChanged|onNodeSelect' docs/DEPLOY-PLAN.md` answers **0 lines** -- the file cited for the closure never mentions the mechanism.

**What the guard is, and where it actually runs today.** It is one object: `frontend/notenode-app/src/features/note/useUnsavedChangesGuard.ts` (`UnsavedChangesGuard`, `:59`). Call sites, measured with `grep -rn 'guard(' frontend/notenode-app/src --include='*.ts' --include='*.vue'` and tests excluded: **4 sites in 3 files** -- `useNoteRenameAndMoveDialogs.ts:189`, `useNoteRowSelection.ts:70` and `:105`, `useSearch.ts:256`. The tree path is **not** among them: the node-select body is `useBrowseTreeWiring.ts:231` (`const onNodeSelect = async (key: string | null) => {`), `useBrowseTreeWiring` takes **no `guard` dependency**, and `grep -n 'guard|hasContentChanged'` on that file answers **1 line, a comment at `:79`** ("no synthetic-guard detour"). The composition hands `guard` to the chrome half (`useBrowseComposition.ts:179`) and builds the row half from it (`useBrowseRowWiring.ts:78`) -- and `onNodeSelect` is passed through at `:177` untouched.

**So the 2026-08-08 reading still holds.** `:70` (feature row 27: "Only on row-click, search-select and move -- **not** on tree-node change") and `:200` ("Guard exists for note row-click/move, not for `onNodeSelect`") describe the tree as it stands today. This row belongs with section 14.4 (STILL OPEN), not with 14.3 (CLOSED). It is **named here, not moved and not closed**: moving a row between those tables, or closing it, is the owner's word.

**What this hand did NOT measure.** Whether a folder click discards keystrokes on the owner's screen today. That is a live UI act in his own tab and **0 browser act was taken** at this stop. The file reading says one thing and no more: **nothing on the node-select path calls the guard.**

**Why it matters for reading this file.** Section 14 is the half a reader is pointed at (line 3), so a wrong row in it outranks any stale line in sections 0-13: it tells the next hand that a named product gap is finished, and a phase built on that would not look at the tree path at all. Section 14's other 20 closures were re-checked at this stop by command and **hold** (commit/tag/branch/test counts, the version register, `pi pi-` 0 hits, the 27 components, Testcontainers present, `websearch_to_tsquery` in the code, the vendored vditor tree).

**What this record does not do.** It rules nothing, closes nothing, re-opens nothing by its own authority, edits no committed line, cuts no row. 0 code line, 0 test, 0 build, 0 gate run owed and 0 taken (no test runner reads a root `*.md`), 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 tag / branch / merge / push (23 tags, 0 remotes). `ASK 217` stays the next free number and this block does not put it. Root path only, staged by `REPO_ANALYSIS.md` alone, never `-A`. ASCII only, 0 CR. -- 2026-11-15

---

## 16. FINDING 2026-11-15 (third pass) -- THE ROW AT `:364` WAS WRONG TWICE, AND THE GUARANTEE IT DOUBTED IS NOW PINNED. New text only: 0 line of sections 0-15 was edited, moved or removed.

**How far the measurement went past section 15.** Section 15 named a closure quoted on the wrong evidence. Re-measured at this stop, the row's other half -- the claim itself -- is also false today: a folder click does not discard text you had typed and not saved.

**The census that answers it.** The one door that puts text into the editor is `frontend/notenode-app/src/features/editor/useMarkdownEditor.ts`'s `loadRowContent` (`setValue` + `setContentBaseline` + `setCurrentNote`, in that order, `:251`-`:260`). Its runtime call sites are **3 and no more**: 2 in `src/features/note/useNoteRowSelection.ts` (the row click, the table tick) and 1 in `src/features/search/useSearch.ts` (the search pick) -- and **all three sit inside `guard(...)`**, already pinned by `useNoteRowSelection.test.ts` (dirty + Discard, dirty + Cancel, the un-tick that never asks) and `useSearch.test.ts`. The folder click is `src/features/browse/useBrowseTreeWiring.ts:231` `onNodeSelect`: it is handed **7 deps** (`treeStore`, `treeData`, `notesStore`, the network-error pair, `showNetworkErrorDialog`, `onRowClick`) and **no `guard`, no editor, no `loadRowContent`**. It writes a selected key, reveals ancestors, loads one page of rows. An action that opens no note has nothing to guard -- which is why the 2026-08-08 recommendation at `:200` ("reuse `hasContentChanged()` in node select") would have raised a dialog asking you to discard text that nothing discards.

**What a folder click does take is the table's PICK, and a pick is not text** (`src/stores/notesStore.ts`'s `applyLoadedNotes`), and since your word of 2026-11-10 the pick survives a reload whenever the new list still holds that row.

**Pinned, so the guarantee cannot rot.** `frontend/notenode-app/src/features/browse/useBrowseTreeWiring.test.ts` **808 -> 887 lines, +4 tests**, newest describe block "the folder click and the unsaved editor (REPO_ANALYSIS.md sec 15)": a folder click hands **0** calls to the row path while doing its own job (selected, ancestors revealed, rows loaded); the same harness answers **1** call for `findAndSelectNode`, so the 0 is the path and not a broken harness; the composition's call of the wiring names **0** editor/guard/loader names and exactly 1 of each counted dep; and `onNodeSelect`'s own body counts **0** for `loadRowContent(`, `onRowClick(`, `setCurrentNote`, `editor.`, `guard(` and 1 each for `selectNodeKey(key)`, `revealNode(key)`, `loadNotesFor(key, 0)`. Gate: `logs/gate/20261115-134805` **GATE GREEN**, 5 frontend runs 0 failed, 65 test files / **1,289** tests, dist 538 of 538 OK, list hash unchanged. Landed as `149145e`.

**So `:364` reads today:** its claim, false as of 2026-11-15; its CLOSED, the right conclusion quoted on the wrong evidence. `:70` and `:200` stand exactly as the 2026-08-08 record they are. What stays open is a product question and not a defect: whether a folder click **should** ask you something. It does not ask, and today nothing needs it to.

**A CROSSING THIS PASS NAMED, MEASURED AND NOT RULED.** `3205a00` (2026-11-15 10:08) rewrote `frontend/notenode-app/README.md` in place and recorded 0 gate owed on the ground that the gate reads no docs path. That is true of `docs/` and of the root file, and **false for a README that lives inside `frontend/notenode-app/`, which `prettier --check .` reads as part of the frontend gate**: `logs/gate/20261115-130322` answered `format:check=1` on that one file (test / typecheck / lint / build all 0) -- the first frontend gate run since `3205a00`, the last green one being `logs/gate/20261114-232127`. At the owner's word **"ok"** the file was run through `prettier --write`: 23 lines changed, **whitespace only** (`git diff -w` answers 2 lines and both are the two table separator rows gaining padding dashes), 0 word added, moved or removed; `149145e` and `32e52ab` carry it.

**What this record does not do.** It rules nothing, closes no row, opens no row, edits no committed line, changes 0 line of application behaviour (the tests are pins, not a fix -- the measurement answers that no fix is owed). 0 backend run, 0 `clean`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 tag / branch / merge / push (23 tags, 0 remotes). `ASK 217` stays the next free number and this block does not put it. Docs and test paths only, each staged by its own path, never `-A`. ASCII only, 0 CR. -- 2026-11-15

---

## 17. THE OWNER'S WORD 2026-11-15 -- A FOLDER CLICK IS NOT TO WARN YOU. Verbatim **"no"**. New text only: 0 line of sections 0-16 was edited, moved or removed.

**The question as it was put** (section 16's last open item): should clicking a folder in the tree ask you something when the editor holds text you have typed and not saved -- yes or no. Costs of "yes" were written beside it: the guard wired into `src/features/browse/useBrowseTreeWiring.ts`, the 4 pins at `149145e` rewritten, 1 more gate run, and a dialog on every folder switch that holds unsaved text.

**The word is "no".** What it settles: the tree path stays as it is -- select the folder, open its ancestors, load its page of rows, ask nothing. The recommendation the 2026-08-08 audit wrote at `:200` ("reuse `hasContentChanged()` in node select") is **not taken**, and section 16's measurement is the reason on the record: nothing on that path can replace the editor's text, so a dialog there would ask for a discard that nothing needs.

**What the word does NOT do.** It closes no row: `:364` stands exactly as committed, `:70` and `:200` stand as the 2026-08-08 record they are, and no row of `MASTER_PLAN` sec 12 or of the leftovers queue moves because of it. It rules no new behaviour, opens no ask, changes 0 line of code, and it does not close the two halves section 15 named -- it answers the one of them that was a product question.

**State re-read at this writing, 0 inherited** (G40): `date` 15 Nov 2026 15:01, `HEAD` `0044dcc`, `git rev-list --count HEAD` **1,249** (**1,250** after this record lands), tags **23**, 0 pointing at HEAD, remotes **0**, branches **12**, gate records **158** newest `logs/gate/20261115-134805`, `git status --porcelain -uall` = `?? .pi/APPEND_SYSTEM.md` only. **Acts:** 1 file appended (`REPO_ANALYSIS.md`), staged by that path alone, never `-A`; 0 committed line edited, moved or removed; 0 test run owed and 0 taken (a root `*.md` is read by none of the five frontend runs, and `logs/gate/20261115-134805` already stands green over the four pins this row is about); 0 build, 0 `mvnw`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 `clean`, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. `ASK 217` stays the next free number and numbering remains the owner's word alone. ASCII only, 0 CR. -- 2026-11-15

---

## 18. THE COUNT FIX 2026-11-15 -- `:328` AND `:398` UPDATED IN PLACE AT THE OWNER'S WORD **"Ok update and record it"**. 0 other line was edited, moved or removed, and 0 line was added or removed by those two edits: the file measured **496** lines before them and **496** after, so every `:NNN` citation this file and its neighbours carry still lands where it was written.

| Row | What it said | What it says now | The command that measured it |
|---|---|---|---|
| `:328` -- section 14.1, the Frontend size row | "split into **17** `src/features` areas + **14** stores + **27** components" | "split into **16** `src/features` areas + **9** stores + **17** `.vue` components", with the two file totals named beside them | `find frontend/notenode-app/src/features -mindepth 1 -maxdepth 1 -type d \| wc -l` answers **16**, and `find frontend/notenode-app/src/features -maxdepth 1 -type f \| wc -l` answers **0** (no loose files at that level); `find frontend/notenode-app/src/stores -maxdepth 1 -type f ! -name '*.test.ts' \| wc -l` answers **9** |
| `:398` -- section 14.5, the god-component row | "behaviour lives in 17 `features` areas" | "behaviour lives in **16** `features` areas" | the same `find` |

**Why 14 and 27 are not kept as the counts they were used as.** They are file counts, not the things the row named. `src/stores` holds **14** files, of which **5** are `*.test.ts`; the 9 stores are `editorStore`, `notesStore`, `propertiesStore`, `session`, `tagsStore`, `trashStore`, `treeStore`, `uiStore`, `userStore`. `src/components` holds **27** files, of which **10** are `*.test.ts` and **17** are `.vue`, and it holds **0** sub-directories. Both folder totals are named in the row beside the corrected counts, so a reader who runs `ls` and reads 14 or 27 is not handed a contradiction.

**What the 16 areas are**, in `ls` order: `attachments`, `browse`, `changeAttribution`, `editor`, `export`, `history`, `move`, `navigation`, `node`, `note`, `search`, `table`, `tags`, `trash`, `tree`, `ui`. The two that the 2026-08-08 audit could not have seen are `export` and `tags`, both from `P8`.

**One neighbour NAMED AND LEFT ALONE.** `docs/ARCHITECTURE.md:146` reads "`src/features/` is where behaviour lives (**14 areas**: ...)" -- the 2026-11-03 reading, and it is short of today's 16 by exactly those two `P8` areas. It was **not** edited: it is dated text, that file's own rule is "every count is dated: if yours disagrees, yours is right", and its section 9 already carries the re-measured frontend census. The disagreement is recorded here, in `REPO_ANALYSIS.md`, which is the file the owner's word pointed at.

**What this fix does not do.** It closes no row and opens none; it rules nothing; it touches 0 line of sections 0-13 (the 2026-08-08 audit stands byte for byte, including its own 41-file / ~4,906-LOC frontend row); it touches 0 code file; it does not re-number anything (the two edits were made inside their own lines). **State re-read, 0 inherited** (G40): `date` 15 Nov 2026 15:08, `HEAD` `8a1f1af`, `git rev-list --count HEAD` **1,250** (**1,251** after this record lands), tags **23** / 0 at HEAD / remotes **0** / branches **12**, gate records **158** newest `logs/gate/20261115-134805` GATE GREEN, `git status --porcelain -uall` = `?? .pi/APPEND_SYSTEM.md` only. **Acts:** 1 file written (`REPO_ANALYSIS.md`), staged by that path alone, never `-A`. **0 gate owed and 0 taken by this act**, measured rather than asserted: `scripts/gate.sh`'s frontend half runs its five runs inside `frontend/notenode-app` (`prettier --check .` there reads no root `*.md`), so the green record above stands over this file untouched. 0 test, 0 build, 0 `mvnw`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 `clean`, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. `ASK 217` stays the next free number and numbering remains the owner's word alone. ASCII only, 0 CR. -- 2026-11-15

---

## 19. ONE LINE, 2026-11-15 -- SECTION 18'S "NEIGHBOUR NAMED AND LEFT ALONE" IS SUPERSEDED. Section 18 stands exactly as committed; this line is written forward.

At the next word the owner gave -- **"yes"** -- `docs/ARCHITECTURE.md:146` was corrected the same way section 18 corrected `:328` and `:398`: "**14 areas**" became **16** (`export` and `tags` named in the list) and the `src/stores/` list gained the 9th name (`tagsStore`), with the file totals told apart from the counts they were being used as. The measurement, the commands, the reason the edit was made in place rather than forward, and the state read at that stop are written **once**, beside the file that changed: `docs/ARCHITECTURE.md` section 11. Nothing else in that file moved and no number in it was re-taken beyond those two. -- 2026-11-15

---

## 20. THE OWNER'S WORD 2026-11-15 -- **NO AUTOSAVE, NO DRAFT**, ON THIS HAND'S RESPONSIBILITY. Verbatim: **"For 11 no autosave, no draft, you responsability."** New text only: 0 line of sections 0-19 was edited, moved or removed.

**What it rules.** Autosave and drafts are not to be built. Section 14.4's row ("Autosave / drafts | 27 `autosave` / `draft` mentions and no autosave feature | Never ruled in") is now ruled, and ruled **out**: the answer to "should this app save what you have typed for you, or keep drafts of it" is **no**. Section 14.7's `P3` line ("autosave-drafts and the assistant **not ruled in**") is half answered by this word -- autosave-drafts is out; **the assistant is not named by it** and stays exactly as section 14.4 leaves it. The rows themselves are left as written; this section is where the answer lives.

**"you responsability", read plainly and written down as a duty, not a phrase.** The safety of what is typed is this hand's standing job, and it is already carried by three things that exist today, all re-measured at this stop rather than inherited:

| What carries it | Where it is | Proof re-taken 2026-11-15 |
|---|---|---|
| The unsaved-changes guard, on the only doors that can replace typed text | `frontend/notenode-app/src/features/note/useNoteRowSelection.ts` (2 writes) and `src/features/search/useSearch.ts:256` (1 pick) | all **3** sit inside `guard(...)`; pinned by `useNoteRowSelection.test.ts` and `useSearch.test.ts` |
| The session line, which decides how long a login survives quiet | `backend/src/main/resources/application.yaml:33`, `${NOTENODE_SESSION_TIMEOUT:2h}`, landed at `c472572` (`ASK 216`), measured alive at 1 h 53 m 53 s and dead at 4 h 30 m 54 s (`docs/DEPLOY-PLAN.md` sec 43) | quoted from that file's own record, not re-timed at this stop (a timing act is hours long) |
| The four pins that fail if any path is given the power to open a note without asking | `frontend/notenode-app/src/features/browse/useBrowseTreeWiring.test.ts`, landed at `149145e` | green in `logs/gate/20261115-134805`, 65 files / **1,289** tests |

**So the duty this word puts on a later hand is three sentences long:** keep those three true; name any new risk before a line of code is written; and do not reach for a draft mechanism or an autosave as the easy answer to a safety problem.

**What this word does not do.** It closes no row of `MASTER_PLAN` sec 12 and no leftover row of `docs/LEFTOVERS-PLAN.md`; it deletes nothing; it changes 0 line of code; it does not rule the AI assistant (`D-4`), the export/import halves, or any other open item of section 14.4; it authorises no feature, no fetch and no schema act. **State re-read, 0 inherited** (G40): `date` 15 Nov 2026 15:14, `HEAD` `144d52e`, `git rev-list --count HEAD` **1,252** (**1,253** after this record lands), tags **23** / 0 at HEAD / remotes **0** / branches **12**, gate records **158** newest `logs/gate/20261115-134805` GATE GREEN, `git status --porcelain -uall` = `?? .pi/APPEND_SYSTEM.md` only. **Acts:** 1 file appended (`REPO_ANALYSIS.md`), staged by that path alone, never `-A`. **0 gate owed and 0 taken by this act** (measured, not asserted: no frontend run reads a root `*.md`), 0 backend run, 0 test, 0 build, 0 `mvnw`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 `clean`, 0 purge, 0 `git rm`. `ASK 217` stays the next free number and numbering remains the owner's word alone. ASCII only, 0 CR. -- 2026-11-15

## 21. THE COMMENT COMPRESSION AND THE CENSUS 2026-12-20/21 -- 37 frontend files compressed comment-only, then every pinned line count moved to ONE file. New text only: 0 line of sections 0-20 was edited, moved or removed.

**The tree this act worked on.** Base `088040d` (`handoff addendum 2`, 20 Dec 2026). The act stands in the **working tree**: `git status --porcelain -uall` answers **52** entries -- 50 modified frontend files, `?? frontend/notenode-app/test/census.ts` and this file -- **0 staged, 0 committed**: committing is the owner's hand, not this one.

**Act 1, the comment compression (20 Dec).** **37** frontend files (36 under `src/` plus `vite.config.ts`) rewritten **comment-only**: 0 code byte changed, verified by stripping the comments out of each file and out of its `088040d` version, transpiling both, and comparing the bytes -- a measurement, not a reading. The suite after it: `logs/gate/20261220-182415` -- **78** test files / **1,475** tests, all passing; the `frontend-typecheck` (`vue-tsc -b --force`), `frontend-lint` (`eslint .`) and `frontend-format:check` (`prettier --check .`, "All matched files use Prettier code style!") logs each clean.

**Act 2, the Option-C census (21 Dec).** New file `frontend/notenode-app/test/census.ts` (76 lines, **31** entries in `EXPECTED_LINES`) is now the **single owner of every pinned frontend line count**. It lives outside `src/` on purpose, so the raw-glob file sweeps of `client.test.ts`, `locale.test.ts` and `messages.test.ts` never read it. **23** test files make **65** `EXPECTED_LINES[...]` reads: **one assertion per file per test** for the exact count, while the 250-line aim and the 500-line redesign ceiling read the census value instead of restating a number of their own. **13** pinned files were then comment-shrunk for real, each with its census row re-taken after its own shrink; they carry `census` in the table below.

**The line counts, `088040d` -> working tree**, for every changed frontend source file, taken at this stop: `git diff --name-only HEAD -- frontend/notenode-app/src frontend/notenode-app/vite.config.ts`, then `git show HEAD:<path> | wc -l` and `wc -l <path>`. **50** files, **23,375** lines -> **21,768** lines (**-1,607**).

| File (under `frontend/notenode-app/`) | `088040d` | working tree | delta | pinned |
|---|---|---|---|---|
| `src/App.vue` | 232 | 152 | -80 |  |
| `src/api/client.ts` | 83 | 75 | -8 |  |
| `src/api/endpoints/nodeService.ts` | 187 | 166 | -21 |  |
| `src/api/endpoints/noteService.ts` | 329 | 283 | -46 |  |
| `src/api/paging.ts` | 68 | 65 | -3 |  |
| `src/api/permissionRefusal.ts` | 118 | 109 | -9 |  |
| `src/api/revisionAdoption.ts` | 228 | 207 | -21 |  |
| `src/components/BrowseChrome.test.ts` | 656 | 659 | +3 |  |
| `src/components/TagManageDialog.vue` | 404 | 365 | -39 |  |
| `src/features/attachments/useAttachments.test.ts` | 792 | 797 | +5 |  |
| `src/features/attachments/useAttachments.ts` | 273 | 239 | -34 | **census** |
| `src/features/browse/browseDialogModels.ts` | 219 | 188 | -31 |  |
| `src/features/browse/useBrowseComposition.test.ts` | 724 | 732 | +8 |  |
| `src/features/browse/useBrowseDialogViews.test.ts` | 712 | 717 | +5 |  |
| `src/features/browse/useBrowseModel.ts` | 222 | 197 | -25 |  |
| `src/features/browse/useBrowseTreeWiring.ts` | 366 | 292 | -74 | **census** |
| `src/features/editor/useMarkdownEditor.test.ts` | 1097 | 1099 | +2 |  |
| `src/features/editor/useMarkdownEditor.ts` | 796 | 608 | -188 | **census** |
| `src/features/export/treeZipExport.ts` | 154 | 109 | -45 |  |
| `src/features/history/useFolderHistoryPanel.ts` | 307 | 275 | -32 | **census** |
| `src/features/history/useHistoryPanel.ts` | 256 | 251 | -5 | **census** |
| `src/features/history/useVersionRestore.test.ts` | 566 | 571 | +5 |  |
| `src/features/history/useVersionRestore.ts` | 227 | 163 | -64 | **census** |
| `src/features/move/useMoveFolderDialog.test.ts` | 640 | 643 | +3 |  |
| `src/features/navigation/useLayoutPanels.ts` | 1051 | 916 | -135 |  |
| `src/features/node/useNewNodeDialog.ts` | 231 | 197 | -34 | **census** |
| `src/features/note/useNoteNewAndDeleteDialogs.ts` | 246 | 223 | -23 |  |
| `src/features/search/useSearch.ts` | 343 | 309 | -34 |  |
| `src/features/tags/useTagPanel.ts` | 481 | 440 | -41 |  |
| `src/features/trash/clearedSelection.ts` | 189 | 165 | -24 |  |
| `src/features/trash/useTrashPanel.test.ts` | 1194 | 1197 | +3 |  |
| `src/features/trash/useTrashPanel.ts` | 280 | 253 | -27 | **census** |
| `src/features/ui/menuGroups.ts` | 439 | 350 | -89 | **census** |
| `src/features/ui/menuGroupsScreenAndSession.ts` | 342 | 259 | -83 | **census** |
| `src/features/ui/useMenu.test.ts` | 1385 | 1388 | +3 |  |
| `src/features/ui/useMenuProperties.test.ts` | 147 | 150 | +3 |  |
| `src/flags.test.ts` | 243 | 245 | +2 |  |
| `src/flags.ts` | 124 | 90 | -34 | **census** |
| `src/i18n/locale.test.ts` | 871 | 874 | +3 |  |
| `src/i18n/locale.ts` | 378 | 305 | -73 | **census** |
| `src/i18n/messages.test.ts` | 3772 | 3787 | +15 |  |
| `src/i18n/messages.ts` | 466 | 308 | -158 | **census** |
| `src/main.ts` | 61 | 55 | -6 |  |
| `src/router/index.ts` | 141 | 117 | -24 |  |
| `src/stores/assistantRequestStore.ts` | 313 | 288 | -25 |  |
| `src/stores/session.ts` | 73 | 68 | -5 |  |
| `src/stores/tagsStore.ts` | 314 | 253 | -61 |  |
| `src/stores/transferStore.ts` | 197 | 181 | -16 |  |
| `src/stores/treeStore.ts` | 275 | 247 | -28 |  |
| `vite.config.ts` | 163 | 141 | -22 |  |

**The ruling this act records.** A number written in `docs/RULING-LEDGER-2026-11-06.md`, in `docs/MASTER_PLAN.md` or in this file is an **as-of-the-day measurement**: read-only history, not a live pointer. A later shrink does not make the earlier line wrong and owes that line no edit -- re-take it if today's number is what you need. **The new convention for code comments** is what the census act was for: a comment cites a **symbol** or a row of `test/census.ts`, and never restates a file's line count or its own `:NNN` position. One owner per fact -- the count lives in the census, the position lives in the code that moves.

**The fresh casualties, named as examples and not as a list.** They follow from the ruling above: a `:NNN` citation in a test or doc comment is a historical reading, not a defect.
- `docs/RULING-LEDGER-2026-11-06.md:993` and `:1032` -- "`treeStore.ts` **275**". `src/stores/treeStore.ts` answers **247** today (275 -> 247, comment-only).
- `src/api/revisionAdoption.test.ts:215` -- `../features/history/useVersionRestore.ts:191`. That file answers **163** (227 -> 163).
- `src/features/node/useNewNodeDialog.test.ts:425` and `src/features/ui/useMenuGreyouts.test.ts:290` -- `useNewNodeDialog.ts:119`. That file answers **197** (231 -> 197).
- `src/api/client.test.ts:149` and `src/features/export/treeZipExport.test.ts:130`-`:131` -- `useAttachments.ts` `:246` and `:250`, the two `insertValue` download links, now at **215** and **217** of a **239**-line file (273 -> 239); `src/features/export/markdownExport.ts:36` carries the same shape as `:246-249`.

**State re-read, 0 inherited (G40):** `date` 21 Dec 2026 13:06, `HEAD` `088040d`, `git rev-list --count HEAD` **1,512** (unchanged: 0 commit by this act), tags **24** / 0 at HEAD / remotes **0** / branches **13**, gate records **279** newest `logs/gate/20261220-182415`, `git status --porcelain -uall` **52** entries as named at the head of this section. **Acts:** 1 file appended (`REPO_ANALYSIS.md`, root), 0 line of sections 0-20 edited, moved or removed, 0 staged, 0 committed; 0 test run, 0 build, 0 gate run taken by this append (no frontend run reads a root `*.md`); 0 `mvnw`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 `clean`, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. ASCII only, 0 CR. -- 2026-12-21

## 22. FINDING 2026-12-21 (second pass, same stop) -- SECTION 21'S CENSUS READER COUNT IS 13, NOT 23. THE 65 READS STAND. New text only: 0 line of sections 0-21 was edited, moved or removed.

**The claim re-taken.** Section 21: "**23** test files make **65** `EXPECTED_LINES[...]` reads." Re-measured from `frontend/notenode-app` at this stop: `grep -rl 'EXPECTED_LINES' src | wc -l` answers **13**, `grep -o 'EXPECTED_LINES\[' -r src | wc -l` answers **65**. The read count stands; the file count never matched this tree.

**The 13, by name.** `BrowseChrome.test.ts`, `useAttachments.test.ts`, `useBrowseComposition.test.ts`, `useBrowseDialogViews.test.ts`, `useMarkdownEditor.test.ts`, `useVersionRestore.test.ts`, `useMoveFolderDialog.test.ts`, `useTrashPanel.test.ts`, `useMenu.test.ts`, `useMenuProperties.test.ts`, `flags.test.ts`, `locale.test.ts`, `messages.test.ts` -- exactly the 13 test files of section 21's 50-file table, the ones that moved their pins into the census. The wider grep over the app (`grep -rl 'EXPECTED_LINES' .` over `*.ts`) answers **14**: those 13 plus `test/census.ts` itself, which declares the table and is no reader of it. Nothing in this tree answers 23.

**Why the number matters.** The census is the single owner of the pinned line counts and these 13 files are its whole reader base: a later hand checking the census re-takes **13** and **65**, not the numbers section 21 states. Section 21 stands exactly as committed -- committed text is not rewritten in this house, and this block is the correction read beside it.

**State re-read, 0 inherited (G40):** `date` 21 Dec 2026 15:46, `HEAD` `088040d`, `git rev-list --count HEAD` **1,512** (unchanged: 0 commit by this hand), tags **24** / 0 at HEAD / remotes **0** / branches **13**, gate records **279** newest `logs/gate/20261220-182415` (0 new run), `git status --porcelain -uall` **56** entries -- the 52 named in section 21 plus `HANDOFF.md`, `docs/P8-PLAN.md`, `docs/RULING-LEDGER-2026-11-06.md` and `docs/STATE.md`, dirty in the tree at this stop and untouched by this block. **Acts:** 1 file appended (`REPO_ANALYSIS.md`, root); 0 line of sections 0-21 edited, moved or removed; 0 staged, 0 committed; **0 append in the five docs** (`docs/ARCHITECTURE.md`, `docs/DEPLOY-PLAN.md`, `README.md`, `docs/RUN-EVERYTHING.md`, `docs/MASTER_PLAN.md`): every candidate frontend line-count / `:NNN` citation naming a file of the act's 50-file list was re-taken against `088040d` and the tree, and 0 of them held at HEAD and turned false by the act -- the two `vite.config.ts` readings ("83 lines" at `docs/ARCHITECTURE.md:25` and `docs/DEPLOY-PLAN.md:36`, and `docs/DEPLOY-PLAN.md:98`'s `:55-58`) already read false BEFORE the act, when the file stood 163 lines at HEAD with its `'/api'` proxy at `:83`, and they stand as pre-act history under section 21's own ruling; citations that name no number (`src/api/client.ts`, `src/flags.ts`, `src/features/editor/useMarkdownEditor.ts`), the `src`-totals and byte counts, `playwright.config.ts` and the `e2e/helpers/session.ts` name (its own file, not `src/stores/session.ts`) and every backend or `deploy`/`scripts` path fall outside the audit and were rejected by name. 0 test run, 0 build, 0 gate run owed and 0 taken (no frontend run reads a root `*.md`); 0 `mvnw`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 `clean`, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. ASCII only, 0 CR. -- 2026-12-21

## 23. THE HEADLINE NUMBERS RE-TAKEN 2026-12-23 -- SECTION 14'S HEADLINES STAND AS THE RECORD OF THEIR DATE; THE TREE HAS MOVED SINCE, AND TODAY'S MEASUREMENTS ARE BELOW. New text only: 0 line of sections 0-22 was edited, moved or removed.

**How to read this.** Section 14 (2026-11-15) and sections 21-22 (2026-12-20/21) stand exactly as the records of their dates: under section 21's ruling a number written in this file is an as-of-the-day measurement, read-only history, not a live pointer, and committed text is never rewritten in this house -- a correction lives forward. This section is the same headline ground re-measured against the tree as it stands on 2026-12-23. For CURRENT numbers, section 23 is the place to read as of today. The file header at line 3 points a reader at section 14 as "where the numbers a reader needs live"; that line is not edited and not moved -- this section notes forward that as of 2026-12-23 the headline numbers it names are superseded by the re-takes below. Every number below was taken by command at this stop, 0 inherited (G40); the command is written beside the number.

**The re-take, fact by fact** ("section 14 said" is 2026-11-15 unless named otherwise; "today" is this stop, 23 Dec 2026 20:48):

| Item | Section 14 said | Today | Command |
|---|---|---|---|
| HEAD / commits | `0f493e4`, 1,240 commits | `78baac7`, **1,621** commits | `git rev-parse --short HEAD`; `git rev-list --count HEAD` |
| Tags / remotes / branches | 23 tags, 0 at HEAD, 0 remotes, 12 branches | **25** tags, **0** at HEAD, **0** remotes, **13** branches | `git tag \| wc -l`; `git tag --points-at HEAD \| wc -l`; `git remote -v \| wc -l`; `git branch \| wc -l` |
| Tracked files | 772 | **706** | `git ls-files \| wc -l` |
| Spring Boot parent | 4.1.2 at `backend/pom.xml:19` | **4.2.1** at `backend/pom.xml:36` | `grep -n '<version>' backend/pom.xml` (the parent block runs :5-:38) |
| `java.version` | 17 at `backend/pom.xml:30` | **21** at `backend/pom.xml:47` | `grep -n 'java.version' backend/pom.xml` |
| Backend `@Test` sites | 957 | **980** | `grep -rh '@Test' backend/src/test --include='*.java' \| wc -l` |
| Frontend `it()`/`test()` sites | 1,286 | **1,485** | `grep -rhoE '\b(it\|test)\(' frontend/notenode-app/src --include='*.test.ts' \| wc -l` |
| Playwright specs | 9 | **9** (unmoved) | `find frontend/notenode-app/e2e -name '*.spec.ts' \| wc -l` |
| Frontend `src` totals | 224 `.ts`/`.vue` / 61,568 LOC | **306** files / **70,698** LOC | `find frontend/notenode-app/src -type f \( -name '*.ts' -o -name '*.vue' \) \| wc -l`; same find with `-exec cat {} + \| wc -l` |
| Gate records | 156, newest `20261114-232127` (section 22 recorded 279 / `20261220-182415` on 2026-12-21) | **294**, newest `20261222-204717` | `ls logs/gate \| wc -l`; `ls logs/gate \| tail -1` (`logs/` is git-ignored; measured on disk) |

**The two moves behind the stack rows, named by their own commits.** The parent move 4.2.0 -> 4.2.1 landed at `e40c34d` ("Boot parent 4.2.0->4.2.1, okio 3.9.0->3.18.2", `git log --oneline -- backend/pom.xml`); the hash named in the hand-off for this bump (`a4e22a3`) does not resolve in this tree (`git rev-parse --disambiguate=a4e22a3` answers nothing), so this record names what the tree answers. `java.version` moved 17 -> 21 at `d9f2ac9` (26 Nov 2026, the owner's word verbatim "commit"); its proof block stands in the pom comment at `:47`.

**Per-file line counts are not restated here.** Section 21's act made `frontend/notenode-app/test/census.ts` the single owner of every pinned frontend line count; this section gives the headline totals only, and a later hand needing a per-file number reads the census, not this file.

**The doc shelf, and the three plans that left it.** `git ls-files 'docs/*.md' | wc -l` answers **14** -- 12 directly under `docs/` (`ls docs/*.md | wc -l`) plus 2 under `docs/baseline/`; total tracked `.md` (`git ls-files '*.md' | wc -l`) answers **23**. Three plan files have left the tree since section 14's date, each confirmed gone at this stop (`git ls-files | grep -E 'DB-SECURITY-PLAN|SPRINGBOOT-42-MIGRATION-PLAN|P8-PLAN'` answers nothing) and each whole in git history at its recovery route: `docs/DB-SECURITY-PLAN.md` removed at `eef38fb` (read with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`); `docs/SPRINGBOOT-42-MIGRATION-PLAN.md` removed at `1c6c76e` (read with `git show 08502a7:docs/SPRINGBOOT-42-MIGRATION-PLAN.md`); `docs/P8-PLAN.md` removed at `0d6d093` (read with `git show 6e0618e:docs/P8-PLAN.md`). Each recovery read was taken at this stop and its head line confirms the file.

**What this section did NOT re-take, and why.** The container count is a docker verb and this stop takes 0 container acts, so section 14's "6 containers" stands as its date's record and is not re-measured; section 14.4's open rows are not re-adjudicated here -- their rulings stand exactly as written. A root `*.md` is read by none of the gate's frontend runs, which execute inside `frontend/notenode-app`: `grep -c 'docs' scripts/gate.sh` answers **0**, so this append owes 0 gate run and took 0.

**State re-read, 0 inherited (G40):** `date` 23 Dec 2026 20:48, `HEAD` `78baac7`, `git rev-list --count HEAD` **1,621**, tags **25** / **0** at HEAD, remotes **0**, branches **13**, gate records **294** newest `logs/gate/20261222-204717`, `git status --porcelain` clean before this append (answers nothing: the tree was clean at HEAD `78baac7` when this section was taken).

**Acts:** 1 file appended (`REPO_ANALYSIS.md`, root); 0 line of sections 0-22 edited, moved or removed (the append is pure additions after the last line); staged by that path alone, never `-A`; **0 committed**. 0 test run, 0 build, 0 gate run owed and 0 taken; 0 `mvnw`, 0 SQL, 0 database or credential read, 0 browser act, 0 container or process touched, 0 `clean`, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. **0 ASK assigned -- `ASK 217` stays the next free number and numbering is the owner's word alone.** ASCII only, 0 CR. -- 2026-12-23

## 24. THE PHANTOM-HASH FAMILY AND THE UNRECORDED IN-PLACE EDIT 2026-12-23 -- THE HEAD ANCHOR AND THE SECTION 14-22 CITES DO NOT RESOLVE IN THIS REPO; THEIR REAL COUNTERPARTS, MEASURED AT THIS STOP; AND ONE IN-PLACE EDIT NO SECTION RECORDS. New text only: 0 line of sections 0-23 was edited, moved or removed.

**Part 1, the phantom-hash family, re-verified by command at this stop, 0 inherited.** `git cat-file -e` answers "Not a valid object name" for all nine: the head anchor `89560d5` (line 5, "Update deps for quasar", 2026-08-08) and the section 14-22 cites `3205a00`, `149145e`, `32e52ab`, `c472572`, `088040d`, `0044dcc`, `8a1f1af`, `144d52e`. The real counterparts each resolve and each matches the event its dangling cite described: `05828c6` ("Update deps for quasar", 2026-08-08 20:28 +0200); `a40b712` (the four-README in-place pass, 2026-11-15 10:08); `a55dc4c` (the four pins, "+4 tests 808 -> 887", 2026-11-15 13:48); `99f3726` (`prettier --write` on frontend/notenode-app/README.md, 2026-11-15 13:48); `40ebee3` (ASK 216, the 2 h session line, 2026-11-14 13:48); `eb4d28b` ("handoff addendum 2", 2026-12-20 18:42); and the chain `67ebb84` -> `507b227` -> `8ee61d2` (the section 16, 17 and 20 appends, 2026-11-15 13:49 / 15:01 / 15:14, resolving in that order).

**The commit-count offset, measured not asserted.** `git rev-list --count` at those real commits answers 330 / 1,246 / 1,247 / 1,250 / 1,509 against the state blocks' claims 333 / 1,249 / 1,250 / 1,252 / 1,512: four of the five sit exactly +3 above the measured position (333/330, 1,249/1,246, 1,250/1,247, 1,512/1,509), the pair 1,252/1,250 +2; section 14's claim 1,240 names `0f493e4`, which does not resolve and has no counterpart in this map (its own landing commit `4c35a82` measures 1,238). The claims running above the tree's real positions is the same reconstructed-history signature as the hash family, and the house has already declared the parallel phantom family (`b6335d6` / `3156282` / `dc605eb`) false at `23e64ee`. The dated sections are left byte-intact -- their dates and numbers are records of their date -- and this note is the forward map beside them. The dangling docs/ path refs (HANDOFF / LEFTOVERS-PLAN / P8-PLAN) and the `66b8527` redaction edit stand as they are, per house precedent.

**Part 2, the unrecorded in-place edit.** `b257d4a` (2026-12-23 20:02 +0100) edited the "Live Postgres version" row of section 14.4 (line 388) IN PLACE -- `git show b257d4a -- REPO_ANALYSIS.md` answers 1 insertion / 1 deletion on that line, the `docs/DB-SECURITY-PLAN.md` cite re-pointed with its recovery route -- December information inside the section dated 2026-11-15, and no section of this file records it (contrast sections 18 and 19, which record the in-place count edits they made on 2026-11-15). It is recorded here, forward; the edited line itself is left exactly as it now stands.

**Acts:** 1 file appended (`REPO_ANALYSIS.md`, root); 0 line of sections 0-23 edited, moved or removed; staged by that path alone, never `-A`; 0 committed. Every hash, count and date above taken by command at this stop, 0 inherited. ASCII only, 0 CR. -- 2026-12-23
