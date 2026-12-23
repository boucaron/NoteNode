# Secrets & credential handling

Written at P0 (repo hygiene moved every credential out of tracked files). Rewritten minimal 22 Nov 2026 23:0x at the owner's word, verbatim: "Ok do next item" -- this file, same treatment as `docs/VDITOR-FEATURES.md` got at `765d0e3`. The 171-line / 24,595 B version this replaces reads whole at `git show 765d0e3:docs/SECRETS.md` and returns with `git checkout 765d0e3 -- docs/SECRETS.md`.

**What this file is.** A name inventory and a rotation checklist. It names names, never values. 0 credential value was read, printed, hashed, minted, typed or rotated by this rewrite, and none is printed anywhere in it -- 0 byte of `deploy/.env`, `backend/src/main/resources/application-dev.yaml`, `frontend/notenode-app/.env.local` or `setup/dumps/*` was opened. Rule 6 below is why a burned credential may be named here at all.

**Every number below was taken by command at this stop (G40).** Re-take it before leaning on it.

---

## 1. WHERE EACH CREDENTIAL LIVES TODAY

**Three ignored files hold the live values**, and each is ignored by a named rule: `backend/src/main/resources/application-dev.yaml` (`.gitignore:26`), `frontend/notenode-app/.env.local` (`frontend/notenode-app/.gitignore:13`, `*.local`), `deploy/.env` (`.gitignore:22`) -- the container half's own credential file, read by `compose.yaml` at its start-up. Measured: `deploy/.env` exists, 13,339 B, stamped 21 Nov 2026 17:1x, and it carries 1 `KC_DB_PASSWORD=` line and 1 `NOTENODE_APP_DB_PASSWORD=` line and 0 empty `MINIO_ROOT_USER=` line (count-only greps, 0 value printed).

**Three tracked templates carry the names with placeholders:** `backend/src/main/resources/application-dev.yaml.example`, `deploy/.env.example` (**301** lines today: 20 uncommented `NAME=` lines, 260 `#` lines, 21 blank -- each counted with `grep -c`), `frontend/notenode-app/.env.example`.

| Name | Tracked template (line) | Live home, and who reads it |
|---|---|---|
| `NOTENODE_DB_PASSWORD` -- Postgres app role `notenode` | `application-dev.yaml.example:11` (`CHANGE_ME_DB_PASSWORD`) | the ignored dev yaml + the env var; `setup/sql/script.bat:11` exits 1 when it is empty and `:19` hands it to `psql` |
| `NOTENODE_APP_DB_PASSWORD` -- the app database's own role | `deploy/.env.example:177` | `setup/sql/script.bat:161` (same gate), `scripts/preflight.sh:203` checks both names. **The checklist below carries 0 row for this name** -- the gap `docs/STATE.md` section 5 names beside `docs/DB-SECURITY-PLAN.md` section 4 (left the tree 22 Dec 2026 at `eef38fb`; reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`) (the role itself: section 1 of that plan, `application-dev.yaml:8`) |
| `NOTENODE_KEYCLOAK_CLIENT_SECRET` | `application-dev.yaml.example:19`, `deploy/.env.example:151` (empty on purpose) | `application.yaml:105` `client-secret: ${NOTENODE_KEYCLOAK_CLIENT_SECRET:}` |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` (native half) | `application-dev.yaml.example:30`, `:31` | `application.yaml:121`, `:122` |
| `BACKEND_OBJECT_ACCESS_KEY` / `BACKEND_OBJECT_SECRET_KEY` (container half) | `deploy/.env.example:281`, `:282` -- **both stand commented, 0 default in the tracked file** | `compose.yaml:733`, `:734` map them onto `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` **with an empty default** (`${...:-}`); the store URL at `:721` defaults to `http://silo:9000`. **0 row in the checklist -- this pair is owed, `ASK 214` row 6, and its pen is the owner's** |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` (the container object store's own pair) | `deploy/.env.example:96`, `:97` (empty) | `compose.yaml:192`, `:193` -- refusal form, an unset name stops the bring-up |
| `KC_DB_PASSWORD` -- the container Keycloak's database role | `deploy/.env.example:127` (empty on purpose) | `compose.yaml:240` (`POSTGRES_PASSWORD` of `keycloak_db`) and `:279` (`KC_DB_PASSWORD` of `keycloak`), both refusal form; the identity port is published at `:246` `${KC_DB_PORT:-5434}:5432` |
| `KEYCLOAK_DB_PASSWORD` -- the native Keycloak role, a different database at 5432 | `setup/sql/scriptKeycloak.bat` | hands it to `psql` as `-v keycloak_db_password=...`, consumed at `setup/sql/userKeycloak.SQL:8` `CREATE USER keycloak WITH PASSWORD :'keycloak_db_password';` -- a second route, never the same command as the row above |
| `KEYCLOAK_ADMIN_PASSWORD` | no template line | `backend/README.md:95`: "set from your own secrets, not from a file". 0 literal value in the repo |
| Postgres container password | `setup/docker/postgresql.dockerfile:6` names `-e POSTGRES_PASSWORD=<strong>` in a run recipe and `:8` states "No password is baked into the image" | `-e POSTGRES_PASSWORD=...` at run time only |
| `NVD_API_KEY` | `backend/pom.xml:396-411` (a profile that activates itself when the env name exists, or `-Denv.NVD_API_KEY=...`) | measured at this stop: **absent** in this shell. The substitute `scripts/osv-scan.py` (160 lines) calls itself a "keyless STOPGAP" at its line 3 |
| LAN hosts (`192.168.178.x`) | `frontend/notenode-app/.env.example:6` `VITE_BACKEND_URL`; `application.yaml:127`, `:129` `allowed-origins: ${NOTENODE_CORS_ALLOWED_ORIGINS:http://localhost:5173}` | the ignored `application-dev.yaml:33` holds the 4 origins. **Correction to the old row:** the claim that the last octet is never written in a tracked file no longer holds -- `WebConfigCorsMappingTest.java:89`, `:90` pin two `192.168.178.x` origins (on `5173` and `8085`) in a **tracked test**, and `REPO_ANALYSIS.md` names that address 3 times (both counted this stop). Its own last octet is not typed here, per this file's rule.

**Not a secret, but it decides every token:** `KC_PUBLIC_HOST` -- the address this stack's Keycloak calls itself by, therefore the `iss` of every token issued. `deploy/.env.example:233` and `:301` carry it commented WITH the literal IP `172.28.171.126` (literal IPs also stand commented at `:204`, `:269`, `:293`, `:295`) -- commented literal IPs against the "0 literal IP" rule this paragraph names, a ruling for the owner; `compose.yaml:338` carries a `:?` refusal, not the literal machine-address default that `docs/DEPLOY-PLAN.md` section 8 names against its own "0 literal IP" rule. It moves with a WSL restart.

**Also absent on purpose:** `NOTENODE_SESSION_TIMEOUT` -- 0 name in `deploy/.env.example` and 0 name in `compose.yaml`, because a compose line passing an empty value would hand Spring an empty string where a duration is expected. `backend/src/main/resources/application.yaml:33` carries `${NOTENODE_SESSION_TIMEOUT:2h}` with the default in the file (`docs/DEPLOY-PLAN.md` section 6).

---

## 2. ROTATION CHECKLIST -- these values are burned in git history

The old values sit in commits since 2024-12-15. Treat them as burned even though they now live in ignored files. Row numbering is unchanged from the 15 Nov version, because `docs/RULING-LEDGER-2026-11-06.md`, `docs/baseline/README.md:280` and the root `README.md` all cite these row numbers.

| # | What to rotate | How, and its state today |
|---|---|---|
| 1 | Postgres role `notenode` | `psql -U postgres -d postgres -c "ALTER ROLE notenode WITH PASSWORD '<new>'";` then update the ignored dev yaml (or `NOTENODE_DB_PASSWORD`). **OPEN.** `docs/DB-SECURITY-PLAN.md` section 4 keeps the wider question open (the plan left the tree 22 Dec 2026 at `eef38fb`; section 4 reads with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`): `compose.yaml:660` defaults `NOTENODE_DB_USER` to `notenode_app` (the container flipped off `notenode`, the role that HOLDS DELETE, at `edeefd0`, 24 Nov 2026; re-measured at this stop) |
| 2 | Keycloak client secret | **DONE 2026-10-17**, as written: the DB held one secret while the ignored yaml carried the burned `5O3S...`, the OIDC exchange failed with `invalid_client` (gotcha G20, closed), the owner regenerated it in Keycloak Admin -> Realm `notenode` -> Clients -> `notenode_backend` -> Credentials -> Regenerate, pasted it into the yaml, restarted the backend, and `client_credentials` plus a browser login both work. **The burned `5O3S...` is still in git history** (measured today: the prefix appears 2 times, in this file only) |
| 3 | Object-store root credentials | regenerate the `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` pair the server starts with, then update the yaml. Row's own longer-term note -- "give the backend its own user limited to `notenodebucket` instead of root" -- has since arrived in shape: the container half has its own `BACKEND_OBJECT_*` pair. **OPEN as a rotation**, and the two native root keys stay open beside it |
| 4 | NVD API key | revoke / reissue on the NVD portal, then export as `NVD_API_KEY`. **OPEN** -- the name is absent in this shell today, so the OWASP half stays gated and `scripts/osv-scan.py` stands in for it |
| 5 | Keycloak admin + Keycloak DB role | `ALTER ROLE keycloak WITH PASSWORD '<new>';` plus the admin credentials. Two routes, two acts: the **container** half (`KC_DB_PASSWORD`, `compose.yaml:233` / `:269`) was set at the owner's own word on 13 Nov 2026 with a throwaway value and its **rotation is SCHEDULED, not done** -- tied to the next planned stack bring-down (`ASK 196` "Option 3"); the **native** half (`KEYCLOAK_DB_PASSWORD` -> `scriptKeycloak.bat` -> `userKeycloak.SQL`) was never touched. What a hand cannot tell from tracked text: which value sits in `deploy/.env` today -- a count-only check answers 1 line, and it is neither the redaction token below nor the burned `5O3S...` prefix. **OPEN** |
| 6 | Database dumps in history | see section 4. **OPEN** |
| 7 | `NOTENODE_APP_DB_PASSWORD` -- the role `notenode_app`, which BOTH runtime halves run as today | `psql -U postgres -d postgres -c "ALTER ROLE notenode_app WITH PASSWORD '<new>'";` -- **twice**, once on the native `5432` and once on the stack's own postgres, because the same role exists in both databases. The new value then goes to one home: the name `NOTENODE_APP_DB_PASSWORD` in `deploy/.env`. The native half reads it through `scripts/stack.sh:146`-`:161`, which puts it on the backend process as `SPRING_APPLICATION_JSON`; the container half reads it through `deploy/compose.yaml:655`, which maps that name onto the container's `NOTENODE_DB_PASSWORD`. **OPEN as a rotation -- 0 rotation of this name has ever happened**, and it is live on both databases today (measured 24 Nov: `psql` as `notenode_app` authenticates on `5432`, and the container backend's own log says `HikariPool-1 - Start completed` with 10 connections held by that role). 0 value of it has ever been printed, copied or written by any hand. |

**Two names have 0 row here and both are owed:** `NOTENODE_APP_DB_PASSWORD` (section 1) and the `BACKEND_OBJECT_*` pair (`ASK 214` row 6). 0 rotation of any kind was performed by this hand and none is claimed: every `ALTER ROLE`, every Keycloak admin click, every object-store key is the owner's typing.

---

## 3. THE TWO PUSH AUDITS -- run at this stop, and both PRINT

Run both before pushing, whenever a config file changed. They read the **tracked** tree only (`git grep`), which is what a remote would see.

```bash
# A) any credential-looking literal in a tracked file -- only the *.example CHANGE_ME
#    placeholders may remain
git grep -nIE "(client-secret|secret-key|access-key|password)[ ]*:[ ]*[^$ ]" -- . | grep -v CHANGE_ME \
  | grep -v '^scripts/stack.sh:'   # harness that READS the ignored dev yaml: names keys, never values

# B) the burned values of section 2, matched by PREFIX only -- never write them in full here
git grep -nE "5O3SEjDENd|d72e3ab0-|notenodeminio|REDACTED-2026-11-15-see-docs-SECRETS-md-sec2|192\.168\.178\." -- . \
  | grep -vE "docs/(SECRETS|MASTER_PLAN|HANDOFF)\.md|REPO_ANALYSIS\.md"

# C) the equals form A cannot see -- added 22 Nov 2026 at the owner's word "ok add it". Credential-shaped NAME=
#    at the start of a line, value non-empty, not a $VAR, not quoted. Its answer today and its blind spots are
#    written in the block below this one.
git grep -niE "^[A-Za-z0-9_]*(secret|password|access_key|user|token)[A-Za-z0-9_]*=[^$ \"']" -- .
```

**Both were run at this stop and neither prints nothing.** The old sentence "Expected: A prints nothing, B prints nothing" is history, not today's answer.

- **A:** 10 raw matches, **3** after its own two filters: `docs/DEPLOY-PLAN.md:73` (a sentence about what a loopback test proves), `scripts/schema-freshness.py:250` (reads a `password:` line out of the ignored yaml to name it, prints 0 value), `setup/sql/appRole.SQL:62` (a SQL comment). The other 7 raw hits are the 4 `CHANGE_ME` placeholders in `application-dev.yaml.example`, the 2 `scripts/stack.sh` lines the recipe excludes by design, and 1 line of this file. **0 of them is a credential value.** Named, not repaired: the recipe's own `grep -v CHANGE_ME` drops a doc line merely for *containing* the word `CHANGE_ME`, and this file's own summary line does that today.
- **B:** 19 raw matches over 4 files, **8** after its exclusion list: `WebConfigCorsMappingTest.java:89`, `:90` (the LAN origin a test pins) and 6 lines of `docs/RULING-LEDGER-2026-11-06.md` quoting its own history. Per pattern, counted this stop on the tree this rewrite lands into: the token 2 (`REPO_ANALYSIS.md`) + 2 (this file), `notenodeminio` 1 + 2 + 2, `192.168.178.` 3 + 2 + 5 + 2, and `5O3SEjDENd` 2 plus `d72e3ab0-` 2 (each one standing in this file only: the recipe line above, plus this file's own prose). **0 of them is a value** -- rule 6 is what keeps them readable.
- **The exclusion list is stale in both directions:** it names `docs/HANDOFF.md`, which left the tree on 22 Nov 2026, and it does not name the ledger above or the test file above. A run today prints them and a reader may read that as a finding.
- **Audit A cannot see the container shape at all.** Its pattern is the YAML colon form; `deploy/.env.example` is the equals form. The matching equals-form check today is `git grep -nE "^(KC_DB_PASSWORD|MINIO_ROOT_USER|MINIO_ROOT_PASSWORD|BACKEND_OBJECT_ACCESS_KEY|BACKEND_OBJECT_SECRET_KEY)=" -- deploy`, which answers `:96`, `:97`, `127` of `deploy/.env.example` (all empty) and 0 match for the `BACKEND_OBJECT_*` pair because they stand commented. A push gate running only audit A would say "clean" while a filled-in equals line sat in a tracked file. Naming that gap is documentation; **widening the recipe is the owner's call.**

**Audit C -- ADDED AT THE OWNER'S WORD, 22 Nov 2026 ("ok add it"), answer re-taken at this stop.** One line added to the block above; the gap named just above is now closed by a recipe instead of by prose. Audits A and B stand exactly as committed -- A still cannot see the equals form on its own, C is a second line beside it. Run today, C prints **1** line: `deploy/.env.example:70 POSTGRES_ADMIN_USER=postgres`, a user name that was in that tracked sample file before this line existed, 0 secret. What it catches was proved against a scratch probe outside the repository: `KC_DB_PASSWORD=dummy`, `MINIO_ROOT_PASSWORD=dummy`, `BACKEND_OBJECT_ACCESS_KEY=dummy`, `NOTENODE_APP_DB_PASSWORD=dummy` all print. What it does **not** catch, named rather than smoothed: an empty `NAME=` (the state every credential line in `deploy/.env.example` is in today -- `:74`, `:96`, `:97`, `:126`, `:127`, `:151`, `:176`, `:177`); a value beginning with `$` or a quote; a **commented** line (`#BACKEND_OBJECT_ACCESS_KEY=` / `#BACKEND_OBJECT_SECRET_KEY=` at `deploy/.env.example:281`, `:282` -- invisible to any line-anchored pattern, and section 1 already says that pair is owed); and a spaced `NAME = value`. It matches a **shape**, not a list, so unlike the named-key check above it does not go blind when a name is missing from a hand-written list. The option of widening A's own pattern to accept `:` or `=` was priced at the same stop and not chosen: it prints **22** raw / **15** after A's filters, 12 of them recipe text that names a key and 0 value -- `setup/sql/script.bat:19` and `:167`, `setup/sql/scriptKeycloak.bat:18`, `setup/sql/user.SQL:4`, `setup/sql/userKeycloak.SQL:5`, `setup/sql/appRole.SQL:72`, `setup/README.md:87`, `scripts/deploy.sh:337`, `deploy/compose.yaml:35`, this file's own `:26`, and `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest.java:166`. **Finding, 0 chased:** this section's own heading reads "THE TWO PUSH AUDITS" and stands as committed; the block now holds three.

---

## 4. WHAT SITS IN HISTORY, AND WHAT SITS ON DISK

**0 remote, so nothing has ever been pushed.** `git remote -v` answers **0** names at this stop (24 tags, 0 of them at HEAD, 13 branches). Nothing in section 2 is urgent yet; it becomes urgent at the first remote.

**Burned values are reachable through history, not through the working tree.** The values entered the tree at `a4c096c` (18 Dec 2024) and every commit since stands as committed. The 15 Nov 2026 act (ASK 221, answered "1 then 2") replaced **14 occurrences of one credential value across 5 tracked files** with the literal token `REDACTED-2026-11-15-see-docs-SECRETS-md-sec2`, and added or removed 0 line while doing it, so every `:NNN` citation other files carried into those ones still landed. Today the token reads 2 times in `REPO_ANALYSIS.md` and 2 in this file (counted at this stop). The token is not the value and the value is not gone: it is still in history, and **0 rotation happened** -- the token names a credential that is still live.

**Dumps.** `setup/dumps/` today: **5 files, 42,667,105 B** -- `nodenode_backup` 42,254,336 B (the misspelled 2026-10-17 original), `notenode_backup_14052026.tar` 318,308 B, `notenode_live_20261112.dump` 91,997 B, `README.md` 2,320 B, `backup.bat` 144 B -- plus the directory `kc-export/`, which holds **0 entries**, and an export would carry client-secret material. Only `README.md` and `backup.bat` are tracked (measured: `git ls-files setup/dumps`). This paragraph used to say `b6335d6` (family `3156282` / `dc605eb`) carries `notenode_backup.tar` and `keycloak_backup.tar` in history and that they hold real notes and Keycloak user rows; re-measured at this stop the claim does not hold: none of the three commits resolves in this repository (`git cat-file -e`), and no commit on any ref ever tracked a dump under `setup/dumps/` (`git log --all --name-only -- setup/dumps` touches only `README.md` and `backup.bat`). The dumps in `setup/dumps/` are git-ignored and sit on disk only -- they are NOT recoverable from this repository's history; the two `*_backup.tar` bundles named in the old claim are not on disk today either (`ls setup/dumps/`).

**Named, not repaired:** the 15 Nov re-take named `keycloak_backup` (557,056 B), `keycloak_backup_14052026.tar` (557,056 B) and `keycloak_live_20261112.dump` (210,270 B) in this directory. Today `ls -l setup/dumps/` answers **0** of the three. 0 hand here removed them; `docs/STATE.md` section 6 already records that the `softdelete-20261122` quarantine folder vanished the same day, also with 0 act by this hand.

**Before a remote exists, the decision is his** (it is unforced today):

| Option | Command | Consequence |
|---|---|---|
| Rewrite history | `git filter-repo --path setup/dumps --invert-paths` | every commit SHA moves, and with it all 24 tags; force-push, everyone re-clones. Do it before publishing, not after |
| Keep it private | do nothing | the dumps stay readable to anyone with repo access |

**One live exposure worth naming beside the checklist:** `compose.yaml:239` publishes the identity database as `${KC_DB_PORT:-5434}:5432`, and the password guarding it is row 5 -- a value chosen as a throwaway word on 13 Nov 2026. On localhost with no route to it, that is a convenience; the moment anything on the LAN may reach 5434, `pg_hba.conf`'s `scram-sha-256` line is the only thing between it and the identity database. A loopback test proves nothing about a database password (`docs/DEPLOY-PLAN.md` section 8).

---

## 5. RULES, AND WHOSE HAND

1. Credentials live in `application-dev.yaml`, `.env.local`, `deploy/.env` or environment variables -- never in `application.yaml`, `pom.xml`, `*.SQL`, `*.bat`, or docs.
2. Templates are committed as `*.example` with `CHANGE_ME` placeholders or with the name present and the value empty.
3. Both audits of section 3 run before `git push` whenever a config file changed.
4. Any credential that appears in a diff is **rotated**, not merely removed.
5. CI reads secrets from repository secrets, never from the working tree.
6. A doc may name a burned credential **by prefix only** (10 characters or fewer, three dots, e.g. `5O3S...`); the full value appears only in the ignored files. That is what lets section 3's greps run without their own pattern re-publishing the secret.
7. Harness code (`scripts/stack.sh`) may **name** the keys it reads out of the ignored dev yaml but may never hold or print a value -- which is why audit A excludes that one file, said here rather than hidden in the script.
8. **His hand alone:** every rotation, every login, `setup/sql`, any `psql`, both live databases, both object-store keys, the `KC_DB_PASSWORD` schedule, a realm export, tags / branches / merges / pushes. **Not this hand's:** 0 of the above. This file is the inventory and the checklist; `docs/DEPLOY-PLAN.md` section 9 defers to it rather than copying it.

---

## 6. WHAT IS NOT HERE

- 0 value, 0 line of any ignored file, 0 dump byte, 0 database, 0 container, 0 credential read or printed by this act. 0 rotation. 0 audit command wrote anything -- both are read-only `git grep` runs.
- The two `CITATION MAP UPDATE` blocks of 17 Nov and 19 Nov 2026 are not carried forward: they re-pointed this file's 2 citations into `docs/P4-PLAN.md` and `docs/P5-PLAN.md`, and both files left the tree (they read whole at `git show fd59e0d^:docs/P5-PLAN.md`, 6,273 lines, and `git show fd59e0d^:docs/P4-PLAN.md`, 1,074 lines -- both named in `docs/README.md` section 4). 0 fact of theirs is lost.
- **Findings named, 0 repaired, in chat at this stop:** `scripts/deploy.sh:346` still prints "docs/SECRETS.md (86 lines)" against this file's real length; `docs/DEPLOY-PLAN.md:87` pointed at "docs/SECRETS.md section 5.3", which is now section 2 and is re-pinned by this commit; the ledger's "section 2 row N (line 40 / 47-52 / 49)" line-number citations land on different lines of this rewritten file, and that shelf is his word alone (`docs/STATE.md` section 6).

---

## 7. THE OWED ROW OF SECTION 2 LANDS, AND TWO MEASUREMENTS BESIDE IT -- 24 Nov 2026. A new block; sections 1 to 6 stand exactly as written.

- **The owner's word, verbatim: "Ok do it, update the docs"**, answering the ASK that read out the app server's security status and named four loose ends. Row **7** above is the row this file's own section 2 says is owed, so **the count in that section's closing sentence is now stale**: of the two names it says have 0 row, one now has a row, and the `BACKEND_OBJECT_*` pair is still 0 row and still owed. That sentence stands exactly as committed; this block is the correction. 0 line of the table was rewritten -- row 7 was inserted after row 6, and rows 1 to 6 read word for word as before.
- **What row 7 is, and what it is not.** It is a rotation row for the name, written the way this file writes every other row: the role, the two `psql` verbs (one per database, because `notenode_app` exists in both), the one home the value lives in, the two routes by which the running halves pick it up (`scripts/stack.sh:146`-`:161` for the native process, `deploy/compose.yaml:655` for the container), and the state -- **OPEN, never rotated, live on both databases today**. 0 value is written here, in either database, or anywhere in this repository. `grep -c notenode_app docs/SECRETS.md` answered **0** at the stop before this block; the number it answers now is re-taken in chat, and `docs/DB-SECURITY-PLAN.md` section 4 item 5 is closed by this row (the plan left the tree 22 Dec 2026 at `eef38fb`; reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`).
- **A COMMENT THAT NO LONGER MATCHES ITS OWN FILE, named, 0 repaired.** `deploy/.env:4` reads "THIS FILE HOLDS NO SECRET. Every credential line below is deliberately EMPTY." Measured by name and value LENGTH only, 0 value printed and 0 value copied: four names in that file carry a **20-character** value each (`POSTGRES_ADMIN_PASSWORD`, `MINIO_ROOT_PASSWORD`, `NOTENODE_DB_PASSWORD`, `NOTENODE_APP_DB_PASSWORD`), and an equality test between the last two answers **they differ**. `deploy/.env` is git-ignored (`.gitignore:22` `.env`), so 0 hand edited it and 0 hand will read its values into a file or a chat line. The correction of that comment is the owner's call, not this hand's.
- **THE THREE DOORS THAT BIND EVERY INTERFACE, measured 24 Nov with status probes only** (0 credential, 0 login, 0 write): `5432` (the native database), `8085` (the native backend) and `9000` (the object store) listen on `0.0.0.0` -- every interface of this box -- while the six container doors listen on `127.0.0.1` only (`5433`, `5434`, `8081`, `8086`, `8087`, `9100`). From this box's own LAN address (`192.168.178.56`, the adapter that is not WSL): `8085/login` answers **200**, `5432` **opens a TCP connection**, `9000` **opens**, `8086` answers **000**. Whether a machine outside this box gets through those three is a Windows Firewall question and is **0 measured here**. It is written in `docs/DEPLOY-PLAN.md` section 11 beside the other named findings, and it is a ruling the owner has not taken.
