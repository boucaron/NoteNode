# NoteNode ARCHITECTURE -- the shape of the application as it is, measured, not as it was planned

Written **2026-11-03 ~22:3x** on the same owner's word **"(a)"** to **ASK 21** of `docs/P6-PLAN.md` that brought `docs/RUNBOOK.md` (that file's commit is `1a5fa31`; this document lands in its own commit). Every count, name, port, path, line number and object name below was **read from the tree or from the running database at that stop** (`p6_r479` / `p6_r480`, `p6_r481` / `p6_r482`, tree `1a5fa31`, `master`). Nothing here is inherited from `docs/MASTER_PLAN.md` or from a phase plan.

**Read this file with the rule it was written under:** a diagram is only as good as the stop that measured it. If a number here disagrees with your `find`, your `grep` or your `psql`, **yours is right and this file is a record of 2026-11-03**.

---

## 1. The picture

```
  browser (the owner's tab, logged in by the owner's hand)
        |
        |  http://localhost:5173   routes: /  /browse  /home  /help  /:catchAll(.*)
        v
  +--------------------+   /api/** proxied by vite to            +----------------------+
  |  SPA  Vue 3 + Pinia| --------------------------------------> |  Spring Boot 4.1.1   |
  |  Quasar 2.35 +     |   target = VITE_BACKEND_URL              |  java 17, port 8085  |
  |  Vditor 3.11.3     |   (default http://localhost:8085)        |  73 main .java files |
  |  162 src files     |                                          +----------------------+
  +--------------------+                                             |            |
        ^                                                            |            |
        |  JSESSIONID session cookie (HttpOnly, SameSite=Lax,        v            v
        |  Secure from NOTENODE_COOKIE_SECURE, default false)   +----------+  +----------+
        |                                                       | Postgres | |  MinIO   |
        |  OIDC login redirect flow                             |  :5432   | |  :9000   |
        +----------------------------------> Keycloak 26.0.7   | 7 tables | | notenode-|
                                         :8081  realm "notenode"| 7 triggers| | bucket   |
                                          client notenode_backend +----------+  +----------+
```

There is **no container in this picture**: PostgreSQL is a Windows service, MinIO and Keycloak are `Downloads` executables, the backend is `./mvnw -o spring-boot:run`, the SPA is `npm run dev`. (`docker` is not on this machine's PATH.) The port **8080 belongs to a foreign process** (gotcha G3) and is not NoteNode's.

---

## 2. The two halves, counted

| Half | Measured shape |
|---|---|
| **Backend** `backend/` | **73** main `.java` files / 10,714 lines, **34** test files / 16,525 lines, **535 tests** at the standing gate. Packages: root 1, `config` 5, `controller` 9, `dto` 7, `exception` 15, `model` 9, `repository` 7, `service` 17, `web` 3. Parent `spring-boot-starter-parent` **4.1.1**, `java.version` **17**. 10 main files over the 250-line aim, tallest `NoteService.java` **1049** |
| **Frontend** `frontend/notenode-app/` | **162** `src` `.ts`/`.vue` files / 38,589 lines: **103** sweep (non-api, non-test) + **50** test + **9** `src/api` non-test. Top level: `api` 9, `components` 15, `features` 61, `models` 9, `stores` 8, `views` 4, `mappers` 1, `router` 1, `utils` 1, `assets` 0. Build: **357 modules**, `dist` **7 files** |
| **Node/npm/toolchain** | node **v24.21.0**, npm **11.19.0**; `vitest` is the test runner (`vitest run`); no Playwright, no `openapi-typescript` |

---

## 3. The address map, read off the controllers themselves

| Address (verb + path) | Controller (lines) |
|---|---|
| `GET /check-auth`, `GET /auth/user` | `AuthController` (181) |
| `POST /attachments`, `GET /attachments/list`, `GET /attachments/download/{sha256}`, `DELETE /attachments/softdelete/{sha256}`, `PATCH /attachments/restore/{sha256}` | `NoteAttachmentController` (663) |
| `GET /notes/parent/{id}`, `GET /notes/search`, `GET /notes/inactive`, `POST /notes`, `PATCH /notes/{id}`, `PATCH /notes/{id}/rename`, `PATCH /notes/{id}/restore`, `PATCH /notes/{id}/move/{newParent}`, `DELETE /notes/{id}` | `NoteController` (491) |
| `GET /notesHistory/{noteId}` | `NoteHistoryController` (73) |
| `POST /notenodes`, `GET /notenodes/active`, `GET /notenodes/inactive`, `PATCH /notenodes/{id}/rename`, `PATCH /notenodes/{id}/restore`, `DELETE /notenodes/{id}` | `NoteNodeController` (292) |
| `PATCH /notenodes/{nodeId}/move/{newParentId}` | `NoteNodeMoveController` (152) |
| `GET /notenodesHistory/{nodeId}` | `NoteNodeHistoryController` (90) |
| `GET /notesVersionRestores/{noteId}` | `NoteRestoreHistoryController` (83) |
| `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` | `NoteVersionRestoreController` (138) |

The anonymous baseline harness probes **16** of these (`scripts/shapes.sh`), and the anonymous half probes **13** (`scripts/smoke.sh`). A new address, a new status code or a new response header is a **pair-moving change** and is named as one.

---

## 4. Where a request goes

```
HTTP -> SecurityFilterChain (SecurityConfig, 100 lines)
     -> controller (thin: status codes, ProblemDetail bodies, CallerLogin from the Authentication)
     -> guard   CallerLogin (192) -> OwnershipGuard (189) -> RevisionGuard (93) -> TitleGuard
     -> service (12 *Service classes; NoteService 1049, NoteNodeService 501, NoteNodeMoveService 285)
     -> repository (7 Spring Data interfaces; the tree is a WITH RECURSIVE CTE at NoteNodeRepository:74)
     -> PostgreSQL
```

The guard order is load-bearing and it is **measured, not assumed**: `OwnershipGuard` sits **before** `RevisionGuard`, proven live when a rename carrying counter `999999` on another account's note answered **403** and not **409**. Ownership is judged **before existence is answered**: a foreign row answers 403 with the sentence naming the action, an absent row answers 404. That asymmetry is a ruled design, not an accident (it is measured in `docs/P5.1-PLAN.md`'s row 6 and file readings).

Attachments take a fourth step: `AttachmentManagerService` -> `MinioService` -> the **MinIO** bucket `notenodebucket` (`application.yaml:99-103`), with the row in `notenode_attachments` and the link in `note_attachment`.

---

## 5. Identity, and the one sentence that is known-stale

* Keycloak 26.0.7 on **8081**, realm **notenode**, client **notenode_backend**, `issuer-uri: http://localhost:8081/realms/notenode` (`application.yaml:84-94`). Boot uses **both** `oauth2Login` (the browser flow, with `RoleCarryingOidcUserService`) and `oauth2ResourceServer` (the bearer-token flow used by the harness), and `KeycloakGrantedAuthoritiesConverter` turns the realm roles into authorities.
* The transport the SPA actually rides is a **session cookie**: `server.servlet.session.cookie` = `http-only: true`, `same-site: Lax`, `secure: ${NOTENODE_COOKIE_SECURE:false}` (`application.yaml:15-17`), and `src/api/client.ts:34-35` sets `baseURL: '/api'` with `withCredentials: true`.
* `SecurityConfig.java:47` disables CSRF, with the comment "Disable CSRF for stateless REST APIs". **The measurement disagrees with the comment**: the live caller in the owner's tab is a `JSESSIONID` session, not a stateless bearer. `docs/MASTER_PLAN.md` P6.7 already flags this ("cookie/session flow!") and `docs/P6-PLAN.md` row 3 / **ASK 22** is the open ask about it. Until that ask is answered this document records the fact and does not fix it.
* CORS is configured **in code from a property**: `WebConfig.java:28 addCorsMappings`, origins from `notenode.cors.allowed-origins` (default `http://localhost:5173`), methods GET/POST/PUT/DELETE/PATCH, credentials allowed.
* Refusals come back in one shape: `web/ApiProblemAdvice.java` (**574** lines) writes `ProblemDetail` (`status`, `title`, `detail`, `instance`), and `web/NotAuthorizedAccessDeniedHandler` carries the access-denied half.

**ADDED FORWARD 2026-11-03 ~23:0x -- THE BULLETS ABOVE ARE LEFT EXACTLY AS THEY WERE WRITTEN, INCLUDING THE ONE THAT SAYS THE SENTENCE IS KNOWN-STALE.** It is no longer stale: on the owner's word **"it is not stateless at all"** the wrong comment at `SecurityConfig.java:47` was **corrected in the source itself** (comment only, no behaviour touched, no test pins the old sentence -- `grep -rn 'Disable CSRF' backend/src/test` answers nothing). The corrected comment states the flow (JSESSIONID, HttpOnly, SameSite Lax, `Secure` default false, `withCredentials`) and **claims no ruling about it**, because the design half is still open: whether CSRF **stays off as a decision** or **is turned on for the SPA** is `ASK 22`'s remaining question.

---

## 6. The data, read from the live schema (SELECT-only, 2026-11-03)

**Seven tables** in `public`: `notenode` (the tree, **9** columns), `note` (**12**), `notenode_attachments` (the file store, **7**), `note_attachment` (the link, **3**), `note_history`, `notenode_history`, `note_restore`. **23 indexes**, **0 sequences**, and **`public.users` is absent** (0 rows in `information_schema.tables`): `setup/sql/keycloakSchema.SQL` is committed and **never applied, by ruling** -- ownership arrives through the OIDC claims instead.

**Eight foreign keys**, with their delete rules as stored:

| Key | From -> to | On delete |
|---|---|---|
| `note_parent_notenode_id_fkey` | `note.(parent_notenode_id, owner_id)` -> `notenode(id, owner_id)` | **RESTRICT** |
| `notenode_parent_id_fkey` | `notenode.(parent_id, owner_id)` -> `notenode(id, owner_id)` | **RESTRICT** |
| `notenode_history_parent_id_fkey` | `notenode_history.parent_id` -> `notenode(id)` | **NO ACTION** -- the one key that carries **no owner** (ruled "leave it, named") |
| `fk_version` (twice) | each history table self-chains its row chain | NO ACTION |
| `note_restore`'s two | -> `note_history`, -> `note` | NO ACTION |
| `fk_note_attachment_note` | `note_attachment.note_id` -> `note` | NO ACTION |

`fk_note_attachment_signature` is **absent**, and `note_attachment` has **no `owner_id` column** -- so the stronger link guard cannot be written on that table today. Keys: `notenode_attachments_pkey` is `(sha256_signature, owner_id)`, `pk_note_attachment` is `(note_id, sha256_signature)`. `note_history.parent_notenode_id` carries **no foreign key at all**.

**Seven triggers**, by name: `after_note_insert`, `after_note_update`, `after_note_delete`, `after_notenode_insert`, `after_notenode_update`, `after_notenode_delete`, `notes_search_update` (all on `note`). They are what writes `note_history` / `notenode_history`; the application does not write history rows by hand.

**Marking, not removal.** A deleted note or folder is `active = false`; a deleted file row is `is_deleted = true`. There is **no purge path** in the application and none may be built (ruled 2026-10-25). The only delete statement in `backend/src/main` is `NoteAttachmentLinkRepository:60` (`DELETE FROM NoteAttachmentLink l WHERE l.noteId = :noteId`, called from `NoteAttachmentLinkService:179`): it clears a note's **link rows** when its attachment set is rewritten, and it never removes a file row.

---

## 7. Uploads, and which layer refuses first

Two caps sit on the same address and are deliberately ordered: the **container** (`spring.servlet.multipart.max-file-size ${NOTENODE_MAX_FILE_SIZE:1100MB}`, `max-request-size ...1105MB`, `application.yaml:54-55`) and **this application** (`notenode.upload.max-file-size ${NOTENODE_UPLOAD_MAX_FILE_SIZE:1000MB}`, `:118`), with the frontend holding the same byte in `vditorConfig.ts`. Read live in P5.2: an oversize part is refused **by the container before any handler runs**, and the answer carries Spring's own sentence at 115 bytes; a part declaring an unacceptable or absent type is refused **by this application** with its own sentence (413 at 118 bytes / 415 at 126 bytes as written by this app). The declared-type check runs **before a byte is read**, before any temp file, hash, MinIO call or row.

---

## 8. The SPA, and the one thing it cannot do outside a dev server

`src/api/client.ts` sets a **relative** `baseURL: '/api'`, and vite proxies `/api` to `VITE_BACKEND_URL` (default `http://localhost:8085`). That is why attachment download links work in development and **only** there: a production build has no proxy. `docs/MASTER_PLAN.md` P6.3 and P7.6 both name it; `docs/P6-PLAN.md` row 9 carries it as an open ask, and the fact that it can be fixed **without a container** is written there.

`src/features/` is where behaviour lives (14 areas: `attachments`, `browse`, `changeAttribution`, `editor`, `history`, `move`, `navigation`, `node`, `note`, `search`, `table`, `trash`, `tree`, `ui`); `src/stores/` holds the Pinia stores (`treeStore`, `notesStore`, `editorStore`, `propertiesStore`, `trashStore`, `uiStore`, `userStore`, `session`); `src/models/` holds the hand-written wire types (**9 files, 344 lines**, read through 196 import sites) -- `src/api/models/` does not exist, which is worth stating because `MASTER_PLAN` P6.2 says otherwise; `src/api/endpoints/` holds the request modules (`noteService.ts` 329, `nodeService.ts` 187, `attachmentService.ts` 36, `userIdentityService.ts` 61, `noteRestoreHistoryService.ts` 46) with `revisionAdoption.ts` (228), `permissionRefusal.ts` (106), `paging.ts` (68) and `client.ts` (61) beside them. The **one axios instance** decision (D16) is why every call carries the session.

---

## 9. The load-bearing rulings (what a change must not quietly undo)

| Ruling | What it forbids or requires | Where it is recorded |
|---|---|---|
| Soft delete only, **no purge path** | no hard delete of a file row, no purge tool | `docs/P6-PLAN.md` section 5; `docs/P5.2-PLAN.md` row 5 (re-ruled twice) |
| Ownership via **OIDC claims** | building a `public.users` table without a ruling; applying `keycloakSchema.SQL` by anything but the owner's hand | `docs/P5.2-PLAN.md` section 24; `setup/README.md` |
| `setup/sql` is applied **by the owner's hand only** | any automatic schema applier (which is why `P6.1` Flyway is an ASK and not a task) | `docs/P5-PLAN.md` ASK 3; `docs/P6-PLAN.md` row 7 |
| **403 before 404** on a foreign row | uniform 404s without a ruling; naming the stored owner back | `docs/P5.1-PLAN.md` row 6 readings; `OwnershipGuard` |
| The **250-line aim is not a limit**; 500 is the redesign line | treating a 329-line file as a defect | `docs/P5.2-PLAN.md` ASK 7; `docs/P6-PLAN.md` row 5 |
| A tag is **asked for, never made in advance, never moved** | pre-tagging a phase; moving one of the 18 | every phase plan section 5 |
| **ASCII only** in new text; committed text never rewritten | non-ASCII additions; editing a committed line "for cosmetics" | the owner's word of 2026-11-02/03; `docs/P6-PLAN.md` section 10 |
| **Personal and intranet use only** (ruled 2026-11-03) | taking this application somewhere reachable from the public internet without a new row: TLS plus a `Secure` cookie, CSRF re-evaluated, rate limiting on `/attachments/upload`, and `docs/SECRETS.md` section 2's rotations closed first | `docs/P6-PLAN.md` section 13 (ASK 22 option 1); `SecurityConfig.java:44-56` |
| **CSRF off, as a ruling, not an oversight** | reading `csrf.disable()` as an unfinished job; enabling it for the SPA without a ruling | `docs/P6-PLAN.md` section 13; `SecurityConfig.java:47` |

**ADDED FORWARD 2026-11-03 ~23:2x -- THE TWO ROWS JUST ADDED ABOVE, AND THE SENTENCE THAT MAKES THEM COHERENT. Everything above this line is left exactly as written, including section 5's ADDED FORWARD.** The owner's word on `ASK 22` was **option 1**, with the scope stated out loud: **this application is for personal and intranet use only** -- localhost or a private network, no TLS, one allowed browser origin (`notenode.cors.allowed-origins`, default `http://localhost:5173`, credentials allowed), a `SameSite=Lax` session cookie, and every write judged by `OwnershipGuard` before it is answered. That scope is the reason CSRF is **ruled off rather than left off**, and the reason no rate limiter, no `Secure` cookie and no CSP is missing today: they are absent **because the scope does not ask for them**, not because nobody thought of them. It is not a licence to publish the thing. If this ever faces the public internet, the debt is named in section 10's list and it is a row of its own, not a config tweak.

---

## 10. What this application does not have, so nobody designs around it twice

No CI runner, no container, no migration tool, no `CHANGELOG.md`, no actuator, no OpenAPI document, no typed client, no Testcontainers, no browser-test runner, no realm export in the repo, no rate limiting, no correlation id, no JSON log encoder, no purge path. Each of those is **measured, with its measurement written down**, in `docs/RUNBOOK.md` section 8 -- and `docs/MASTER_PLAN.md` sec 10 is the list of which of them `P6` is asked to change. That table lives once, here and there, not in three places.
