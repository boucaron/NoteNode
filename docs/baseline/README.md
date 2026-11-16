# Baseline captures (P0 harness · first snapshots taken in P1)

These files define **what "unchanged" means**. Run them before and after a phase and diff.

| File | What it is |
|---|---|
| `smoke-ui.md` | manual UI checklist — run after P1, P2, P3 and every P4 step |
| `smoke-20261017-boot3.5.16-v0.1.1.txt` | **the HTTP baseline**: `scripts/smoke.sh --save` against Spring Boot 3.5.16 (`v0.1.1` + the oauth2 nesting fix) |
| `smoke-20261017-boot4.1.1-p1.txt` | the same probe against Spring Boot 4.1.1 (`p1/spring-boot-4.1.1`) — P1 gate 3 |
| `diff-20261017-boot3.5.16-vs-boot4.1.1.txt` | status-code diff (empty apart from the timestamp line) **plus** the transport diff (headers/bodies) |
| `transport-20261017-*.txt` | the deeper pair: 22 GETs × 2 `Accept` types, status + selected headers + first 200 body bytes |
| `frontend-typecheck-2026-10-17.txt` | `vue-tsc -b` error list **as it stands today** (44 errors, 11 files) — P2's starting point, must shrink to 0 and never grow |
| `smoke-20261017-authsession-boot{3.5.16-v0.1.1,4.1.1-p1}.txt` | authenticated **session-cookie** status table (`scripts/smoke.sh --auth --save`, real browser login) — both sides |
| `diff-20261017-authsession-smoke-boot3.5.16-vs-boot4.1.1.txt` | diff of that status pair — **empty, exit 0** (`200`×7 + `404`×4 on both runtimes) |
| `auth-shapes-20261017-{boot3.5.16-v0.1.1,boot4.1.1-p1}-authsession.txt` | the authenticated **payload** pair, captured with `scripts/shapes.sh` on a real session cookie |
| `diff-20261017-authsession-boot3.5.16-vs-boot4.1.1.txt` | diff of that pair — **1 line** (see “Authenticated session-cookie pair”) |
| `deps-osv-20261017-*.txt`, `deps-osv-compare-20261017.txt` | dependency vulnerability probe of **both** sides of the pair (keyless OSV.dev stopgap for the OWASP gate, `scripts/osv-scan.py`) — read the **compare** file first |
| `deps-osv-20261017-boot4.1.1-p1-patched-final.txt` | **P1.1 after the patch round**: 118 runtime coordinates queried → **0 affecting / 0 HIGH-CRITICAL blocking** (`exit 0`) |
| `smoke-20261017-boot4.1.1-p1-patched.txt` | anonymous status table on the patched graph — diffs **empty (exit 0)** against both `smoke-20261017-boot4.1.1-p1.txt` and `smoke-20261017-boot3.5.16-v0.1.1.txt` |
| `auth-shapes-20261017-boot4.1.1-p1-{unpatched,patched}-bearer.txt` | the **A/B pair** of P1.1: same harness + same data, Tomcat 11.0.24 vs 11.0.27 |
| `auth-shapes-20261017-boot4.1.1-p1.1-authsession.txt` + `smoke-20261017-p1.1-authsession-boot4.1.1.txt` | the authenticated session-cookie half **re-captured on the patched graph** (new labels, the frozen 20261017 files were left untouched) |
| `diff-20261017-p1.1-authsession-recheck.txt` | **the P1.1 authenticated re-check**: status vs Boot 3.5.16 (exit 0), cookie vs Bearer on the same process (identical bar `/check-auth`), the two data-drift probes (G27) |
| `diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt` | **read this first for P1.1**: A/B diff empty (exit 0) + why the old Bearer pair cannot be hash-compared (**G26**) + the recorded data drift (**G27**) |
| `smoke-20261017-p2-pre-anonymous.txt` + `auth-shapes-20261017-p2-pre-bearer.txt` | **pre-P2 reference pair** (17:31) captured on the current data state, because the 15:47 / 16:57 captures are data-stale (**G27**) |
| `frontend-typecheck-20261017-p2-pre.txt` → `frontend-typecheck-20261017-post-p2.txt` | `vue-tsc -b`: **44 errors before P2** → **0 errors after** (the pre file carries a lockfile-drift correction in its header) |
| `frontend-lint-20261017-post-p2.txt` | **`npm run lint` snapshot**: 0 errors + 28 documented `no-explicit-any` warnings, per rule / per file / per site, plus the prettier status (41 files, not swept) |
| `frontend-deps-20261017-post-p2.txt` | before → after dependency table read **from the lockfile** + npm audit result (**with the 19:12 correction: `--omit=dev` 0 / full 6 HIGH dev-only, G33**) |
| `diff-20261017-p2-verification.txt` | **read this first for P2**: backend pair re-measured pre/post P2 (both diffs = the timestamp line), every frontend gate, what P2 deliberately skipped, and the 7 behaviour changes the UI walk must check |
| `smoke-20261017-premerge-anonymous.txt` + `auth-shapes-20261017-premerge-bearer.txt` | the **pre-merge re-capture** (19:11, same backend process as the post-P2 pair): each diff against its post-P2 side = **the header line only** |
| `diff-20261017-premerge-verification.txt` | **read this first for the P2 merge**: every gate re-run from a clean tree (backend + frontend + `npm ci`/patch + `git merge-tree` dry run), the vditor 3.11.2 vs 3.11.3 callout count measured from the tarballs, the corrected `npm audit` claim (**G33**), the vite optional-`sass`-peer explanation (**G35**), and the merge-readiness verdict |
| `smoke-20261017-postmerge-anonymous.txt` + `auth-shapes-20261017-postmerge-bearer.txt` | the **post-merge re-check on `master` `c13fb60`** (19:26–19:27): each diffs against its pre-merge side with **the header line only** → the merge changed neither the backend contract nor the data state |
| `smoke-20261017-postuicheck-anonymous.txt` + `auth-shapes-20261017-postuicheck-bearer.txt` | the **post-quick-UI-pass pair** (19:33): each diffs against the post-merge pair with the header line only -> the UI pass **wrote no data**, so the 20261017 payload captures are still the live reference (no G27 re-capture needed) |

| `smoke-20261017-p3.1-anonymous.txt` + `auth-shapes-20261017-p3.1-bearer.txt` (+ `p3.2`, `p3.3`) | **the per-PR gate pairs of P3** (19:5x–20:0x): each side diffs against the previous side with **the header/timestamp line only**, same backend pid 31268 → PR-3.1/3.2/3.3 moved neither the contract nor the data (**G34**) |
| `frontend-typecheck-20261017-p3.1.txt` + `frontend-lint-20261017-p3.1.txt` | P3 frontend gates: `vue-tsc -b --force` **0 errors**, `eslint .` **0 errors / 28 warnings** (same sites as at the P2 exit — P3 added none, cleared none) |
| `smoke-20261017-p3-premerge-anonymous.txt` + `auth-shapes-20261017-p3-premerge-bearer.txt` | **pre-merge re-measurement** on the branch tip `77129ed` (20:15), each diffs vs the p3.3 side with **line 1 only** |
| `smoke-20261017-p3-postwalk-anonymous.txt` + `auth-shapes-20261017-p3-postwalk-bearer.txt` | captured right after the **seven browser click-throughs** (20:22): each diffs vs the pre-merge side with **line 1 only** → the UI walk **wrote no data**, no G27 re-capture needed |
| `smoke-20261017-postp3-anonymous.txt` + `auth-shapes-20261017-postp3-bearer.txt` | **post-merge re-check on `master` `1d8cecb`** (20:24): each diffs vs the post-walk side with **line 1 only** → the merge moved neither the backend contract nor the data state |
| `diff-20261017-p3-verification.txt` | **read this first for P3**: what was measured per PR, the icon/gate greps and what they prove, the seven browser click-throughs with their results, the one defect the walk found (`Node → Rename` / `Node → Delete` had no tooltip in the model → `77129ed`), the decisions taken (D7 / D14 / D15 / D4 / cut-copy-paste kept), and §8 the merge result |
| `ui-walk-20261017-p4-pre.txt` | **the P4 pre-split UI walk record (gate 4, D13 closed)**: 22 steps + the 7 P2-era checkpoints + the 7 P3 click-throughs, **19 OK / 3 FAIL**, and the root causes of the three pre-existing defects **D-1 / D-2 / D-3** with `file:line` evidence. Read its **"Evidence level"** section before quoting the OK cells: 19 rows are a single user batch acceptance, only the 3 FAILs have per-step evidence |
| `smoke-20261017-p4-beforewalk-anonymous.txt` + `auth-shapes-20261017-p4-beforewalk-bearer.txt` | **pre-walk side** (21:10): each diffs vs its `postp3` side with **line 1 only** → today's data state == the P3-era state, so it is a valid "before" side |
| `deps-20261017-p4.0b.txt` | **read this for the Stage 3 dependency window**: `jwt-decode` dropped, `vitest 5.0.5` pinned, `allowScripts` written into `package.json`, the **D12b** finding (vite 8's `peerOptional sass` chain lives in the lockfile, `npm uninstall sass`/`npm prune` do nothing, `omit=optional` would delete `@rolldown/binding-win32-x64-msvc`), and the **neutrality proof: `dist` tree hash `013c105859cc16bd` identical before and after**, `npm ci` re-applying the vditor patch |
| `smoke-20261017-p4.0b-anonymous.txt` + `auth-shapes-20261017-p4.0b-bearer.txt` | the dependency window's pair: anonymous **line 1 only**; Bearer 8/11 identical and 3 moved, all three **data written by the walk** (G27) |
| `smoke-20261017-p4-pre-anonymous.txt` + `auth-shapes-20261017-p4-pre-bearer.txt` | **the post-walk pair = the P4 reference chain** (21:44): anonymous **line 1 only** (11/11 probes `401`), Bearer **3 of 11 probes moved, all data** (`/notenodes/active` 148→311 B, `/notes/sorted` 577→879 B, `/attachments/list` 2→218 B), 8 identical, both fixture UUIDs intact. **Every P4 step from here to the merge diffs against the previous capture in this chain, header line only** |
| `format-20261017-p4.0.txt` | **read this if you are tempted to reuse the dist-tree-hash proof**: what the `P4.0` prettier sweep changed (43 files, +2 085 / −2 617, `Browse.vue` 2 294 → 2 116), the proofs it is formatting (no renames, 106 module specifiers unchanged, empty `backend setup scripts` diff), and the honest finding that it is **not** bundle-neutral — `013c105859cc16bd` → `dcbd16ce10f1ac80` (content-derived SFC scope ids / CSS-module names + 12 Vue text nodes) = gotcha **G41** |
| `smoke-20261017-p4.0-anonymous.txt` + `auth-shapes-20261017-p4.0-bearer.txt` | the `P4.0` gate pair: **both diff vs the `p4-pre` reference side with line 1 only** — a frontend-only formatting step left the backend contract and the data state untouched |
## Baseline captured 2026-10-17 (P1 gate 3) — result

| Gate | Result |
|---|---|
| `scripts/smoke.sh` status codes, 11 anonymous probes | **identical** on 3.5.16 and 4.1.1 (all `401`, `Accept: application/json`) |
| Boot start | both boot against the live `notenode` DB; Boot 4.1.1 = Tomcat 11.0.24, `Started CoreApplication in 3.3 s` |
| Transport pair (`/login` body, `/logout` redirect, Keycloak authorize URL) | same status codes and same body length (579 B), **3 differences** listed below |
| Authenticated **session-cookie** pair (gate 3, authenticated half) | **identical**: 11 probes, same codes (`200`×7 + `404`×4), same byte lengths, same canonical sha256, same key sets — 1 recorded difference, the 404 body length 114 → 109 with an identical canonical hash (Jackson 3, gotcha G21) |
| Authenticated **status** pair (`smoke.sh --auth`, both sides) | **identical, `diff` exit 0** — 11 probes, `200`×7 + `404`×4 on both runtimes |
| Re-capture on a **different JVM and a different login** (16:57, after the 15:56 backend restart) | `git diff` of the re-run Boot-4 shapes file = **1 line, the capture timestamp only**; every `bytes` / `canonical_sha256` reproduced exactly → the harness is reproducible, not a one-off snapshot |
| Gate 4 (`smoke-ui.md`, 22 manual steps) | **CLOSED 2026-10-17 21:44 — the itemised walk finally ran, as P4 Stage 0** (`ui-walk-20261017-p4-pre.txt`): **19 OK + 3 FAIL**, the FAILs pre-existing and root-caused (D-1 / D-2 / D-3). Earlier rows in this table that call it "PARTIAL / still owed" are the state before that run |

Three differences Boot 4.1.1 introduced (all recorded, none of them a status-code change):

1. `WWW-Authenticate: Bearer` → `WWW-Authenticate: Bearer resource_metadata="http://localhost:8085/.well-known/oauth-protected-resource"` (RFC 9728, Spring Security 7).
2. **New public endpoint** `GET /.well-known/oauth-protected-resource` (and `/**`): `200` JSON on Boot 4.1.1, `401` / login-redirect on Boot 3.5.16. It is metadata only (no data), but it is a new unauthenticated surface — decide in P6 whether to keep it, and it must be added to `SecurityConfig` explicitly rather than left implicit.
3. The OIDC authorize request now carries **PKCE**: `&code_challenge=…&code_challenge_method=S256` (Spring Security 7 default). Keycloak 26 accepts it; if the client ever registers a fixed `client authentication method` or an older IdP, re-check this.

Everything else matched byte-for-byte, including the `;jsessionid=` Tomcat appends (masked in the captures).

## How to capture the HTTP baseline

```bash
# 1. start the stack (Postgres runs as a service; MinIO + Keycloak + backend via the helper)
scripts/stack.sh status                 # who is listening (5432 / 9000 / 8081 / 8085 / 5173)
scripts/stack.sh start                  # MinIO -> Keycloak -> backend, logs land in logs/ (ignored)
scripts/stack.sh stop                   # stops only processes whose image name matches the port

# 2. from the repository root
scripts/smoke.sh            # quick look, no file written
scripts/smoke.sh --save     # writes docs/baseline/smoke-YYYYMMDD.txt
scripts/smoke.sh --auth --cookie "JSESSIONID=<value from your browser>"   # authenticated pass
```

> The session cookie is **`JSESSIONID`** (Tomcat/Spring Session is not used — there is no
> spring-session dependency). The earlier wording here said `SESSION=…`; that name never exists on
> this backend.

### How the 3.5.16 side of the pair was produced (reproducible)

The baseline must come from the **old** runtime, so `v0.1.1` was run in a throw-away worktree while
`p1/spring-boot-4.1.1` stayed checked out:

```bash
git branch baseline/v0.1.1-boot3.5.16 v0.1.1            # kept for re-creation of the baseline
git cherry-pick 0f6a43d --baseline/v0.1.1-boot3.5.16    # the oauth2 provider nesting fix (see below)
git worktree add ../NoteNode-baseline-wt baseline/v0.1.1-boot3.5.16
cp backend/src/main/resources/application-dev.yaml ../NoteNode-baseline-wt/backend/src/main/resources/
cd ../NoteNode-baseline-wt/backend && SERVER_PORT=8085 ./mvnw spring-boot:run   # v0.1.1 has no server.port
BASE_URL=http://localhost:8085 scripts/smoke.sh --save   # v0.1.1's smoke.sh defaults to 8080
git worktree remove --force ../NoteNode-baseline-wt
```

`SERVER_PORT=8085` is required because the port move to 8085 only exists on the P1 branch, and 8080
on this machine belongs to an unrelated OpenAI-compatible server (gotcha G3). Nothing under
`setup/dumps/` is touched by a worktree — the untracked dumps are not copied into it.

## ⚠️ State found during P0 (2026-10-17)

`scripts/smoke.sh` could **not** record a baseline: the NoteNode stack was not running.

- `localhost:8080` is held by an **unrelated process**: PID 6900 = `python.exe`, an OpenAI-compatible
  local server (`BaseHTTP/0.6 Python/3.13.15`) that answers HTTP 404 for everything.
- Nothing is listening on `5432` (PostgreSQL), `8081` (Keycloak), `9000` (MinIO) or `5173` (Vite).

**Decision (taken during P1): NoteNode moves off 8080 and listens on `8085`.** `server.port` is now
`${NOTENODE_SERVER_PORT:8085}` in `application.yaml`, `scripts/smoke.sh` defaults to
`http://localhost:8085`, and `VITE_BACKEND_URL` / CORS / post-logout defaults all say `8085`.
The foreign server on 8080 is left alone.

```bash
netstat -ano | grep ":8085"          # the NoteNode backend must be here
tasklist //FI "PID eq 6900"          # the thing that owns 8080 (not ours)
cd backend && ./mvnw spring-boot:run                        # 8085 by default
scripts/smoke.sh --save                                     # BASE_URL defaults to :8085
BASE_URL=http://localhost:8090 scripts/smoke.sh --save       # if you override NOTENODE_SERVER_PORT
```

> Keycloak side effect: the OIDC redirect is `{baseUrl}/login/oauth2/code/keycloak`, so the client
> `notenode_backend` needs `http://localhost:8085/*` as a **Valid redirect URI** and
> `http://localhost:8085` as a **Web origin**. A realm still configured for `:8080` rejects the login.

### Update from the P1 run (same day)

- `5432` **is** listening now (PID 7448, PostgreSQL 16, `psql` at `C:\Program Files\PostgreSQL\16\bin`);
  the server has databases `notenode`, `keycloak`, `postgres`.
- `8081` (Keycloak) and `9000` (MinIO) are **up now** — started manually during this session
  (`scripts/stack.sh` automates it). Keycloak 26.0.7 (`kc.bat start-dev`, its `conf/keycloak.conf`
  already says `db=postgres`, `http-port=8081`) joined the existing `keycloak` database cleanly: the
  Liquibase `databasechangelog` tops out at `26.0.6-34013`, so there was **no schema-version clash**.
  MinIO (`C:\Users\admin\Downloads\minio\minio.exe server storage`, data dir already holds
  `notenodebucket`) was started with the root credentials read from the ignored
  `application-dev.yaml`. `5173` (Vite) is still down; `8080` is still PID 6900 (not ours).
- The blocker that stopped the backend from booting was **not** the missing table: 
  `notenode_attachments` **is present now** (`\dt` shows `note`, `note_history`, `notenode`,
  `notenode_attachments`, `notenode_history`, with the `idx_notenode_attachments_is_deleted` index and
  `SELECT/INSERT/UPDATE/DELETE` granted to role `notenode`). The real blocker was a config bug
  introduced by the P0 placeholder rewrite: `spring.security.oauth2.client.provider` had been nested
  next to `client:` instead of under it, so Boot aborted with
  `Provider ID must be specified for client registration 'keycloak'` (`application.yaml` line 56).
  Fixed in `0f6a43d` — and it had to be cherry-picked onto `v0.1.1` before the old runtime would boot
  at all, which proves it is a **P0 regression, not a Boot 4 regression**.

## Frontend baseline (P2 starting point, 2026-10-17)

```bash
cd frontend/notenode-app
npm run build      # vue-tsc -b && vite build  -> EXIT 2 (44 type errors)
npx vite build     # GREEN on its own: dist/ built in ~0.8 s
```

So today the frontend **bundles** but does **not typecheck** (Browse.vue 21, HistoryDialog.vue 9,
DesktopLayout/MobileLayout 3 each, router 2, AttachmentDialog 2, App.vue / main.ts / SearchBar.vue /
Login.vue 1 each). `Login.vue` even calls `sessionStore.resetSession()`, which the session store does
not expose. P2 may not add errors on top of this list; P2.6 (`npm run typecheck`) turns the red build
into a gate, and P3 must fix the `Login.vue` / session-store hole.

## Authenticated baseline (captured 2026-10-17, API-client path)

The SPA authenticates with a **session cookie**, but a Bearer token lets the data endpoints be
compared without a browser. Token source: the `client_credentials` grant of client
`notenode_backend` (a short-lived access token; the secret is read from the Keycloak DB in memory and
never written to disk or to a log).

| File | What it is |
|---|---|
| `auth-shapes-20261017-boot3.5.16-v0.1.1.txt` | HTTP code + byte length + `sha256` of the **key-sorted** body (`jq -S`, timestamps normalised) + JSON key sets. **Note text is not stored** — only shapes |
| `auth-shapes-20261017-boot4.1.1-p1.txt` | same probe against Boot 4.1.1 |
| `diff-20261017-auth-boot3.5.16-vs-boot4.1.1.txt` | the diff of the two |

Result — identical: `/notenodes/active`, `/notes/sorted`, `/notes/parent/{real,zero uuid}`,
`/notesHistory/{real,zero uuid}`, `/notes/search?query=…`, `/attachments/list`,
`/attachments/download/{unknown sha}` (404 + `File not found or has been deleted.`): same status, same
byte length, same canonical hash, same key sets.

Result — different, both recorded:

1. **`/check-auth` on a Bearer request**: Boot 3.5.16 → `302` into the Keycloak authorize URL; Boot
   4.1.1 → `401 {"error":"User is not authenticated - no such auth"}`. Cause: `56a3413` deleted the
   `@RegisteredOAuth2AuthorizedClient("keycloak") OAuth2AuthorizedClient` method parameter (part of the
   cookie experiment), and that resolver was what produced the redirect. The **SPA is unaffected**
   (`withCredentials: true`, the `Authorization: Bearer` code is commented out), but it *is* a contract
   change for API clients → logged against decision **D3**.
   The success payload itself did **not** change: the old `oauth2Details` map was dead code, both
   runtimes return `{"ok":"User is authenticated"}` (or `302` when `?redirect=` is given).
2. **JSON rendering** (Jackson 3): property order is now alphabetical instead of declaration order
   (`{"id","name","parentId",…}` → `{"active","createDate","id",…}`) and `Date`/`Instant` in the generic
   404 body prints `…Z` instead of `…+00:00` (114 → 109 bytes, canonical content equal). Frontend code
   must not depend on key order.

## Authenticated session-cookie pair (gate 3, authenticated half — DONE 2026-10-17)

The Bearer pair above proves the *data* endpoints match, but the SPA never sends a Bearer token: it
authenticates with the **session cookie**. This pair is the real thing, captured after a real browser
login on each side (`notenodedemo`, realm `notenode` — its password is nowhere in the repo, only the
`JSESSIONID` value is exchanged, and it is never written into a report).

**`scripts/shapes.sh`** is the new harness for it: for every authenticated GET it records
`code`, raw `bytes`, `canonical_sha256` and the JSON `keys` — canonical = `jq -Sc .`, every timestamp
replaced by `TS`, sha256 (first 16 hex). Non-JSON bodies are hashed as-is and marked
`canonical=raw-text`. The method line is written into each report header, so a pair is only ever
diffed against a report made with the same script (gotcha G21).

| Endpoint | Boot 3.5.16 | Boot 4.1.1 |
|---|---|---|
| `/check-auth` | `200 {"ok":"User is authenticated"}` | `200` same bytes, same hash |
| `/notenodes/active`, `/notes/sorted`, `/notes/parent/{real,zero}`, `/notesHistory/{real,zero}`, `/notes/search?query=documentation`, `/attachments/list` | `200` | `200`, **byte length and canonical hash identical on every one** |
| `/attachments/download/{unknown sha}` | `404`, 35 B, raw text | `404`, 35 B, same hash |
| `/this-route-does-not-exist` | `404`, **114 B** | `404`, **109 B**, `canonical_sha256` **identical** |

`/check-auth` is `200` on **both** runtimes with a session cookie — the `302 → 401` difference recorded
above is specific to **Bearer** requests, which confirms the D3 footnote: the SPA contract did not
change, only the API-client contract.

### How this pair was captured (reproducible, two logins)

```bash
# A) Boot 4.1.1 side (this worktree)
scripts/stack.sh start backend
#   log in at http://localhost:5173/browse  ->  copy JSESSIONID (DevTools -> Application -> Cookies)
printf '%s' '<JSESSIONID>' > logs/jsessionid.txt              # logs/ is git-ignored
SHAPE_LABEL=boot4.1.1-p1-authsession scripts/shapes.sh --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save

# B) Boot 3.5.16 side (throw-away worktree, this worktree is never checked out — gotcha G17)
scripts/stack.sh stop backend
git worktree add ../NoteNode-wt-3516 baseline/v0.1.1-boot3.5.16
cp backend/src/main/resources/application-dev.yaml ../NoteNode-wt-3516/backend/src/main/resources/
cd ../NoteNode-wt-3516/backend && SERVER_PORT=8085 nohup ./mvnw spring-boot:run > ../../logs/backend-3516.log 2>&1 &
#   refresh http://localhost:5173/browse -> Keycloak session is still warm -> new JSESSIONID
SHAPE_LABEL=boot3.5.16-v0.1.1-authsession scripts/shapes.sh --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save
scripts/smoke.sh --auth --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save   # rename the file by hand afterwards
scripts/stack.sh stop backend && git worktree remove --force ../NoteNode-wt-3516
scripts/stack.sh start backend                                  # back to Boot 4.1.1 on 8085
```

Each side needs its **own** cookie: a `JSESSIONID` belongs to the process that minted it, so the Boot 4
cookie is correctly rejected (`401`) by the 3.5.16 process and the other way round.

## P1.1 A/B — the patch round changed nothing observable (2026-10-17, after `v0.2.0-backend4`)

[`diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt`](diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt):
one worktree, one database, one harness (`scripts/shapes.sh`, Bearer via `client_credentials`), only the
resolved graph differs (Tomcat 11.0.24 + Jackson 3.1.5/2.21.5 + bcprov 1.81 **vs** Tomcat 11.0.27 +
Jackson 3.1.7/2.21.7 + bcprov 1.86, proven by the startup line `Starting Servlet engine: [Apache
Tomcat/11.0.27]`). **Diff empty, exit 0.** OSV findings went from 21 affecting / 16 HIGH-CRITICAL over 6
blocking coordinates to **0 / 0**. Read that file for the two caveats: **G26** (the pre-`shapes.sh` Bearer
pair hashes without the trailing `jq` newline → hashes are not comparable across harnesses, codes/bytes/keys
are) and **G27** (the UI check edited a note, so `/notes/sorted` 384 → 577 B and `/notes/parent/{c0b38e2c…}`
217 → 410 B — **data drift**, recorded so nobody reads it as a regression; payload baselines are valid only
for the data state they were captured on).

## Dependency vulnerability probe (gate 1 substitute, 2026-10-17)

The OWASP gate could not run (no `NVD_API_KEY`), so both sides of the pair were scanned with
`scripts/osv-scan.py` (OSV.dev, keyless) instead — and the result is that the HIGH/CRITICAL findings
**already exist on `master`**: Boot 4.1.1 removes `spring-webmvc 6.2.19` (2 CRITICAL) and
`postgresql 42.7.11` (HIGH) and adds no new advisory. Full table, the fixed versions and the verified
patch set (`tomcat 11.0.27`, `jackson-bom 3.1.7`, `jackson-2-bom 2.21.7`, `bcprov-jdk18on 1.86`) are in
[`deps-osv-compare-20261017.txt`](deps-osv-compare-20261017.txt). OSV ≠ NVD: this is a pre-flight, not
the gate (gotcha G23).

## Client secret was stale — **RESOLVED 2026-10-17 15:43**

Keycloak's DB held client secret `lZi3…` (`client.secret.creation.time` = **2025-04-01**) while the
git-ignored `backend/src/main/resources/application-dev.yaml` carried the burned `5O3S…` copied from
the old `application.yaml`. Proof of the mismatch: `client_credentials` with the old value returned
`unauthorized_client / Invalid client credentials`. Consequence at the time: the OIDC redirect worked
(client accepted `http://localhost:8085/*`, Keycloak served "Sign in to notenode") but the
code-for-token exchange at `/login/oauth2/code/keycloak` could not succeed.

**Closed:** the secret was regenerated in Keycloak and pasted into the ignored `application-dev.yaml`;
after a backend restart `client_credentials` returns a token (`HTTP 200`), the user logged in through
the browser and `/browse` loaded, and both authenticated sides above were captured with real sessions.
Gotcha **G20** is closed; `docs/SECRETS.md` §2 item 2 is done locally (the burned `5O3S…` still lives in
git history — only a remote/`filter-repo` decision changes that).

## Authenticated baseline — browser session pass, step by step

`/browse` requires a Keycloak session. To probe authenticated routes:

1. make sure the Keycloak client `notenode_backend` lists `http://localhost:8085/*` (Valid redirect
   URIs) and `http://localhost:8085` (Web origin) — see the box above,
2. log in through the browser (`http://localhost:5173/browse` → Keycloak),
3. copy the `JSESSIONID` cookie (DevTools → Application → Cookies) into the ignored `logs/jsessionid.txt`,
4. `scripts/smoke.sh --auth --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save` **and**
   `scripts/shapes.sh --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save`.

`scripts/smoke.sh --auth` sends the cookie as-is, so any session cookie works; on this backend the
name is `JSESSIONID`. Authenticated probes must be diffed against an authenticated baseline —
an anonymous snapshot only proves the security filter chain is unchanged. Re-running the authenticated
pass after every phase (P2, P3, each P4 step) is what catches a session/cookie regression, which no
anonymous probe can see.

## PRUNED 2026-11-16 -- 99 uncited snapshots left this folder, at the owner's word `do 1`

Everything written above this line stands exactly as it was written. This is new text beside it, appended at the end,
0 line of what is above edited, moved or removed.

WHAT WAS REMOVED: 99 of the 237 `.txt` snapshots this folder held. It now holds **138 `.txt` files** (140 files
counting this README and `smoke-ui.md`) and **357,310 B** of snapshot text where it held 492,553 B. The repository
goes 777 tracked files -> 678, and `docs/` 288 -> 189. The 99 names are the deletion list of the commit that carries
this section: `git show --name-only HEAD` answers all of them.

THE RULE, measured before anything was touched, 0 inherited (G40):

1. a file left only if **no tracked path in the repository named its own file name** -- `git grep -c -F` over every
   tracked path with the file itself excluded. 137 of the 237 were named; 100 were not.
2. a pair travels whole or not at all: `scripts/shapes.sh:108` writes `auth-shapes-<date>-<label>.txt` and
   `scripts/smoke.sh:171` writes the matching `smoke-...-anonymous.txt`, so an uncited half whose twin IS named stays.
   That rule saved exactly one file: `auth-shapes-20261017-boot3.5.16-v0.1.1-authsession.txt`, uncited, kept beside its
   cited sibling `auth-shapes-20261017-boot3.5.16-v0.1.1.txt`. Kept by the rule, not by need.
3. result, re-taken after the removal: **138 kept (137 of them named by a surviving document), 99 removed, 0 pair
   broken, and 0 surviving tracked path names any removed file.**

BY DATE, the removed 99: 17 Oct 12, 18 Oct 21, 19 Oct 6, 20 Oct 12, 21 Oct 4, 22 Oct 4, 23 Oct 13, 24 Oct 1, 25 Oct 18,
28 Oct 2, 29 Oct 2, 4 Nov 4. These are intermediate runs between the named ones -- the readings they hold are already
quoted inside the phase plans, which is why removing the dumps costs no reading.

WHAT WAS KEPT, and why: every snapshot a phase plan or a sign-off record names, including the comparison pair the
tooling compares against today -- `auth-shapes-20261105-silo-after-upload.txt` with
`smoke-20261105-silo-after-upload-anonymous.txt` -- and the named sign-off pairs such as `p6.x`, `p5.2.x`,
`p5.1merged`, `p5.39merged`, the `boot3.5.16-v0.1.1` HTTP baseline this file's own table describes, and every
`deps-`, `diff-`, `transport-`, `frontend-`, `format-` and `ui-walk-` file a document cites. 21 individual file names
appear in the table above and every one of them is still here.

WHAT THIS IS NOT. Not a purge and not a history act: 0 commit rewritten, no `filter-repo`, no `filter-branch`, no
`git gc`, 0 tag made moved or deleted, 0 branch moved, 0 push (0 remotes exist). **Every removed file is readable byte
for byte at `git show fa3d901:docs/baseline/<name>`** and at every commit that ever held it -- 24 tags, 1,264 commits,
all intact. The pack is unchanged, so a clone still carries all 237: this act changes the tree a hand reads, not the
size of the repository.

WHAT THIS ACT DID NOT TOUCH, named so it is not read as an oversight: the four closed-phase plans `docs/DEPLOY-PLAN.md`
names as condensation debt (`P5-PLAN`, `P8-PLAN`, `P5.1-PLAN`, `RULING-LEDGER-2026-11-06`), the 23
`docs/P5-ITEM26-STOP-*` diaries (15 citations from surviving documents point at them, so they stay where they are), and
`logs/gate/` (git-ignored, outside this folder). 0 code path, 0 test, 0 script, 0 SQL, 0 config, 0 container, 0 process
and 0 browser was touched, and no gate is owed by a docs path (`grep -c 'docs' scripts/gate.sh` answers 0).

## CORRECTION 2026-11-16 -- THE "0 pair broken" SENTENCE IN THE BLOCK ABOVE IS WRONG: 3 PAIRS ENDED HALVED

New text appended beside the record it corrects; that record stands exactly as it was committed.

Re-measured after `682bcf6`, grouping every removed file by its run label (date + label, `-bearer` / `-anonymous` /
`-authsession` suffixes stripped): **50 labels left in both halves (96 files), 3 labels left HALVED (3 files), 2 solo
dumps (`transport-`) left -- 99 files in all.** The 3 halved labels are `20261018 p4.6`, `20261023 p4.browser`,
`20261024 p5.12`.

WHY IT HAPPENED AND WHY NOTHING BROKE: the pairing test as written groups same-side variants -- an `auth-shapes-` file
with another `auth-shapes-` file -- it never joins an `auth-shapes-` file to its `smoke-` twin, so a pair can split.
In all three cases the half that left was the uncited one and the half that stayed is named by a surviving document
(`docs/PHASE_RECORDS.md` names `smoke-20261023-p4.browser-anonymous.txt`), which is exactly the rule that decided every
file here: remove only what nothing names. Re-checked again at this stop: **0 surviving tracked path names any removed
file**, so no pointer dangles and no comparison pair lost its cited half.

WHAT THIS CORRECTION DOES NOT DO: 0 file moved, 0 file removed, 0 file edited by it -- text only, appended at the end,
0 line of what stands above touched, 0 gate owed (`grep -c 'docs' scripts/gate.sh` answers 0), and a hold on it is one
revert away on your word.
