# NoteNode ARCHITECTURE -- the shape of the application as it is

Rewritten minimal on the owner's word of 22 Nov 2026 ("I want it to be concise, remove all the stale and the things that are not needed to understand it, make it minimal"). The long dated version stands in history at `docs/ARCHITECTURE.md` in commit `ac411d6` and returns by `git checkout ac411d6 -- docs/ARCHITECTURE.md`.

Every number below was taken by command on 22 Nov 2026. A number is only as true as the command beside it: re-take it, never inherit it. If your `find` / `grep` / `psql` disagrees, yours is right and this file is a record of that stop.

## 1. The shape

```
browser (the owner's tab, logged in by the owner's hand)
   |  http://localhost:5173   routes: /  /browse  /home  /help  /:catchAll(.*)
   v
SPA  Vue 3 + Pinia + Quasar + Vditor
   |  /api/** -> vite proxy -> VITE_BACKEND_URL (default http://localhost:8085)
   |  session: JSESSIONID cookie -- HttpOnly, SameSite=Lax, Secure = NOTENODE_COOKIE_SECURE (default false)
   |  login: OIDC -> Keycloak, realm `notenode`, client `notenode_backend`
   v
Spring Boot on java 17, port 8085 -- its own routes carry NO /api prefix
   |--> PostgreSQL            the notes, the tree, the saved versions, the history
   `--> S3 object store       the attachment bytes, bucket `notenodebucket`
```

Two stacks run on this box and share 0 port. Native half, from `netstat` at this stop: `5173` vite, `5432` postgres, `8085` backend, `9000` object store. Container half, the six published doors `wslrelay.exe` answers on Windows at this stop: `5433` its own notes database, `5434` the Keycloak database, `8081` Keycloak, `8086` static host, `8087` backend, `9100` object store -- `deploy/compose.yaml` declares them through the `*_PORT` names at `:156`, `:190`, `:239`, `:325`, `:381` and `:565`, and 0 value of `deploy/.env` was read to write this line. `8080` belongs to a foreign process and is not NoteNode's.

The mapping difference, probed at this stop with `curl` (status only, 0 body read, 0 credential sent): `5173/api/notes` **401**, `8085/notes` **401**, `8085/api/notes` **401**, `8086/notes` **200 `text/html`**, `8086/api/notes` **401**, `8087/api/notes` **401** -- the container half maps `/api`, the native half maps its routes with **no** `/api` prefix, and the security filter answers before the router, so a wrong prefix is a 401 and not a 404. `frontend/notenode-app/vite.config.ts` (**83** lines) carries **0 `rewrite` rule** -- `grep -n rewrite` answers 4 hits and all four are comments. If `VITE_BACKEND_URL` is ever pointed at a raw application door (`8085`, or the container's published `8087`), that proxy line has to grow a `rewrite` back, and changing a standing default is the owner's ruling, not a hand's.

## 2. The two halves, counted at this stop

| Half | Shape | Command |
|---|---|---|
| `backend/` | **93** main `.java` / **15,721** lines; **75** test `.java` / **31,423** lines; **11** `*Controller.java`; **14** `*Service.java` (tallest `NoteService` **1,049**, `TagService` **1,029**); Spring Boot parent **4.1.2** (`pom.xml:19`), `java.version` **17** (`:30`) | `find backend/src/main/java -name '*.java' \| wc -l` and the same shape for `backend/src/test` |
| `frontend/notenode-app/` | **225** `src` `.ts` + `.vue` / **61,849** lines, of which **66** are `*.test.ts`; `src/features` **16** areas; `src/stores` **9** stores; pins `vue 3.5.45`, `quasar 2.35.5`, `vditor 4.0.1`, `vite 8.3.8` | `find frontend/notenode-app/src -type f \( -name '*.ts' -o -name '*.vue' \) \| wc -l`, `grep -nE '"(vue\|quasar\|vditor\|vite)"' package.json` |
| Toolchain | node **v24.21.0**, npm **11.19.0**; `vitest` runs the unit tests, `@playwright/test` **1.65.1** runs the browser harness | `node -v`, `npm -v`, `grep -n playwright frontend/notenode-app/package.json` |
| Browser harness | **27** tests in **9** spec files per project, **3** projects: `chromium-bundled` (~1 min), `firefox-installed` (carries its own `timeout: 120_000`, `playwright.config.ts:96`; about 17 min wall clock against Chromium's about 1 min), `chrome-installed` (it opens the owner's own Chrome, so it runs on his word); `retries` **0**, `workers` **1** | `npx playwright test --list --project=chromium-bundled` |

## 3. The addresses, read off the controllers

| Controller (lines) | It answers |
|---|---|
| `AuthController` (181) | `GET /check-auth`, `GET /auth/user` |
| `NoteController` (491) | `GET /notes/parent/{parentNoteNodeId}`, `GET /notes/search`, `GET /notes/inactive`, `POST /notes`, `PATCH /notes/{noteId}`, `/rename`, `/restore`, `/move/{newParentUUID}`, `DELETE /notes/{noteId}` |
| `NoteNodeController` (292) | `POST /notenodes`, `GET /notenodes/active`, `GET /notenodes/inactive`, `PATCH /notenodes/{nodeId}/rename`, `/restore`, `DELETE /notenodes/{nodeId}` |
| `NoteNodeMoveController` (152) | `PATCH /notenodes/{nodeId}/move/{newParentId}` |
| `NoteAttachmentController` (663) | `POST /attachments`, `GET /attachments/list`, `GET /attachments/download/{sha256}`, `DELETE /attachments/softdelete/{sha256}`, `PATCH /attachments/restore/{sha256}` |
| `NoteExportController` (153) | `GET /notenodes/{nodeId}/export` |
| `TagController` (432) | `GET /tags`, `GET /tags/inactive`, `GET /tags/notes`, `GET /tags/ofNotes`, `POST /tags`, `PATCH /tags/{tagId}/name`, `/colour`, `/restore`, `DELETE /tags/{tagId}`, `POST /tags/notes/{noteId}`, `DELETE /tags/notes/{noteId}` |
| `NoteHistoryController` (73) | `GET /notesHistory/{noteId}` |
| `NoteNodeHistoryController` (90) | `GET /notenodesHistory/{nodeId}` |
| `NoteRestoreHistoryController` (83) | `GET /notesVersionRestores/{noteId}` |
| `NoteVersionRestoreController` (138) | `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` |

A new address, a new status code or a new response header is a pair-moving change: `scripts/shapes.sh` and `scripts/smoke.sh` carry the anonymous baseline probes that must be written beside it.

## 4. Where a request goes

```
SecurityFilterChain (SecurityConfig, 111 lines)
  -> controller (thin: status codes + ProblemDetail bodies + the caller read off the Authentication)
  -> guards: CallerLogin (192) -> OwnershipGuard (235) -> RevisionGuard (93) -> TitleGuard (85)
  -> service (14 *Service classes)
  -> repository (9 Spring Data interfaces; the tree is a WITH RECURSIVE CTE at NoteNodeRepository:74)
  -> PostgreSQL
```

Ownership is judged **before existence**: a foreign row answers **403** naming the action, an absent row answers **404**. `OwnershipGuard` sits before `RevisionGuard` -- a rename carrying a false counter on another account's note answers 403, not 409. Refusals all come back in one shape: `web/ApiProblemAdvice.java` (**700** lines) writes `ProblemDetail` (`status`, `title`, `detail`, `instance`) and `web/NotAuthorizedAccessDeniedHandler` (106) carries the access-denied half. Attachments take one step more: `AttachmentManagerService` -> `MinioService` -> the bucket, with the row in `notenode_attachments` and the link in `note_attachment`.

## 5. Identity and the session

* Keycloak, realm `notenode`, client `notenode_backend`; `issuer-uri` default `http://localhost:8081/realms/notenode` (`application.yaml:114` and `:117`, overridable by `NOTENODE_KEYCLOAK_ISSUER_URI`). Boot uses both `oauth2Login` (browser flow) and `oauth2ResourceServer` (bearer flow, used by the harness).
* What the SPA rides is a **session cookie**: `http-only: true`, `same-site: Lax`, `secure: ${NOTENODE_COOKIE_SECURE:false}` (`application.yaml:35-37`); `src/api/client.ts` sets a relative `baseURL: '/api'` with `withCredentials: true`.
* **CSRF is off, by ruling, not by oversight** -- `SecurityConfig.java:47`. This application is **not** stateless: the live caller in the browser is a `JSESSIONID` session.
* CORS is configured in code from a property: `WebConfig` reads `notenode.cors.allowed-origins`, default `http://localhost:5173` (`application.yaml:129`).
* **Scope, ruled:** personal and intranet use only. No TLS, one allowed browser origin, a `SameSite=Lax` cookie, every write judged by `OwnershipGuard`. Taking this application somewhere reachable from the public internet is a row of its own -- TLS plus a `Secure` cookie, CSRF re-evaluated, rate limiting on the upload address, and `docs/SECRETS.md` section 2's rotations closed first.

## 6. The data, read off `setup/sql/*.SQL` (0 database was read here)

* **9 application tables**: `notenode` (the tree), `note`, `notenode_attachments` (the file store), `note_attachment` (the link), `note_history`, `notenode_history`, `note_restore`, `tag`, `note_tag`. A `users` table is named in the SQL and still **unruled** -- ownership arrives through the OIDC claims instead, and `setup/sql/keycloakSchema.SQL` stays unapplied except by the owner's hand.
* **5 named `FOREIGN KEY` constraints** in those files; `grep -rhoiE 'CONSTRAINT [a-z_]+ FOREIGN KEY' setup/sql/*.SQL | wc -l`. The live schema is the owner's half to read, let alone write.
* **9 triggers** in the SQL files: `after_note_insert/update/delete`, `after_notenode_insert/update/delete`, `notes_search_update`, plus the two tag guards `refuse_sixth_tag_per_note` and `refuse_note_tag_across_accounts`. They write `note_history` / `notenode_history` / `notenode_history` -- the application never writes a history row by hand.
* **Marking, not removal.** A note or folder is marked inactive, a file row is marked deleted; there is **no purge path** in the application and none may be built (ruled 2026-10-25). `grep -rn 'DELETE FROM' backend/src/main/java` answers **0**.

## 7. Uploads, and which layer refuses first

Two caps sit on the same address, deliberately ordered: the **container's** (`max-file-size 1100MB`, `max-request-size 1105MB`, `application.yaml:74-75`) and **this application's** (`notenode.upload.max-file-size 1000MB`, `:138`), and the SPA holds the same byte (`vditorConfig.ts:186`, pinned by `vditorConfig.test.ts:328`). An oversize part is refused **by the container before any handler runs**; a part declaring an unacceptable or absent type is refused **by this application**, with its own body. The declared-type check runs before a byte is read -- before any temp file, hash, object-store call or row.

## 8. The SPA

`src/api/client.ts` is the **one axios instance** and it is relative: `/api`, proxied by vite to `VITE_BACKEND_URL`. That is why attachment download links work in development and **only** there -- a production build has no proxy. `src/features/` (16 areas) is where behaviour lives, `src/stores/` holds the Pinia stores, `src/api/endpoints/` holds the request modules (`noteService`, `nodeService`, `tagService`, `attachmentService`, `noteRestoreHistoryService`, `userIdentityService`) with `paging.ts`, `permissionRefusal.ts`, `revisionAdoption.ts` beside them, and `src/api/generated/api-types.ts` is generated from `docs/api/openapi.json` (51,378 B) by `scripts/api-contract.sh`.

## 9. What stands on the stack (the shape, not the recipe)

`scripts/stack.sh` starts and stops the native half, `scripts/deploy.sh` the container half (it carries `up-backend` / `recreate-backend` / `stop-backend` and **refuses `down-backend`**, because `down` on this box cascades through `depends_on`), `scripts/gate.sh` runs what an edit under `frontend/notenode-app` owes -- **5** frontend runs (`test`, `typecheck`, `lint`, `format:check`, build) plus **2** backend runs always with `-o` (`scripts/gate.sh:41-42`), one `logs/gate/<stamp>/` folder per pass, `scripts/preflight.sh` (**411** lines) the build-side checks. The recipes, the owners and what a green answer does not mean live in `docs/RUNBOOK.md` -- facts live once.

## 10. What this application does not have, so nobody designs around it twice

No CI runner (`ls -d .github` answers nothing), no migration tool (the only `flyway` hit in `backend/pom.xml` is a comment at `:174`), no actuator in the build (`grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**), no rate limiting (the only `rate` hit under `backend/src/main/java` is a sentence inside `web/CorrelationIdFilter.java:51` saying this filter is not one), no CSP (`grep -rn Content-Security-Policy backend/src/main/java` answers 0), no TLS (`grep -niE 'ssl|key-store' backend/src/main/resources/application.yaml` answers 0), no JSON log encoder (`ls backend/src/main/resources/` answers three `application*.yaml` files and no logback config), no purge path (`grep -rn 'DELETE FROM' backend/src/main/java` answers **0**), no `CHANGELOG.md` (removed 22 Nov 2026 at `ac411d6`; every tag still stands). What **does** exist now and once did not: springdoc-openapi **3.2.0** as a declared dependency (`backend/pom.xml:221-222`), `docs/api/openapi.json` and its generated client, Playwright, 2 `*UnderTestcontainersTest.java` files that boot a real `postgres`, and a **correlation-id filter** -- `web/CorrelationIdFilter.java` **102** lines, registered by `config/CorrelationIdFilterConfig.java` and used by `config/WebConfig.java`, tested by `web/CorrelationIdFilterTest` (**8** tests in `logs/gate/20261122-172031`). This line carried "no correlation id" until 22 Nov 2026; that item was measured false and moved, on the owner's word verbatim "ok fix it", and every other item on the line was re-taken at the same stop and stands.
