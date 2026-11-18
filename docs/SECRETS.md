# Secrets & credential handling

P0 (repo hygiene) moved every credential out of tracked files. This file records **what was
exposed**, **what to rotate**, and **what still sits in git history**.

## 1. Current state after P0

| Credential | Where it used to be | Where it is now |
|---|---|---|
| PostgreSQL app role `notenode` | `backend/src/main/resources/application.yaml`, `setup/sql/user.SQL` | `backend/src/main/resources/application-dev.yaml` (**git-ignored**) + `NOTENODE_DB_PASSWORD` env var for the bootstrap script |
| Keycloak client secret (`notenode_backend`) | `application.yaml` | `application-dev.yaml` (ignored) / `NOTENODE_KEYCLOAK_CLIENT_SECRET` |
| MinIO access + secret key | `application.yaml` | `application-dev.yaml` (ignored) / `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` |
| OWASP dependency-check NVD API key | `backend/pom.xml` | `NVD_API_KEY` env var (auto-activated Maven profile) or `-Denv.NVD_API_KEY=...` |
| Keycloak DB role | `setup/sql/userKeycloak.SQL` | `KEYCLOAK_DB_PASSWORD` env var consumed by `scriptKeycloak.bat` |
| Postgres container password | `setup/docker/postgresql.dockerfile` | `-e POSTGRES_PASSWORD=...` at run time (nothing baked into the image) |
| Keycloak admin password | documented as `set KEYCLOAK_ADMIN_PASSWORD=REDACTED-2026-11-15-see-docs-SECRETS-md-sec2` in `backend/README.md` | documented as "supply your own", no literal value in the repo |
| LAN hosts (`192.168.178.x` — the last octet is deliberately not written in a tracked file) in `application.yaml`, `WebConfig.java`, `vite.config.ts` | tracked source | `application-dev.yaml` (ignored) + `notenode.cors.allowed-origins` property + `VITE_BACKEND_URL` in `.env.local` (ignored) |

### Audit commands

Run both before pushing. They look at the **tracked** tree only (`git grep`), which is what a
remote would see.

```bash
# A) any credential-looking literal in a tracked file - only the *.example CHANGE_ME
#    placeholders may remain
#    (this is the replacement for the old grep that used to paste the real secret here)
git grep -nIE "(client-secret|secret-key|access-key|password)[ ]*:[ ]*[^$ ]" -- . | grep -v CHANGE_ME \
  | grep -v '^scripts/stack.sh:'   # harness that READS the ignored dev yaml: names keys, never values

# B) the burned values of section 2, matched by PREFIX only - never write them in full here
git grep -nE "5O3SEjDENd|d72e3ab0-|notenodeminio|REDACTED-2026-11-15-see-docs-SECRETS-md-sec2|192\.168\.178\." -- . \
  | grep -vE "docs/(SECRETS|MASTER_PLAN|HANDOFF)\.md|REPO_ANALYSIS\.md"
```

Expected: **A prints nothing**, **B prints nothing** (after the four docs that legitimately name
the burned prefixes). The full values exist only in the ignored `application-dev.yaml` /
`.env.local`. Rule 6 of §4: a prefix is allowed in a doc, the full value is not.

## 2. Rotation checklist (these values are **already public in git history**)

Even though they are now in ignored files, the old values remain in commits since 2024-12-15.
Treat them as burned.

| # | What to rotate | How |
|---|---|---|
| 1 | Postgres role `notenode` | `psql -U postgres -d postgres -c "ALTER ROLE notenode WITH PASSWORD '<new>'";` then update `application-dev.yaml` (or `NOTENODE_DB_PASSWORD`) |
| 2 | Keycloak client secret | **DONE 2026-10-17.** Keycloak's DB had held a different secret (`lZi3…`, `client.secret.creation.time` = 2025-04-01) while the ignored `application-dev.yaml` still carried the burned `5O3S…`, which broke the OIDC code-for-token exchange (`invalid_client`, gotcha G20). The user regenerated it in Keycloak Admin → Realm `notenode` → Clients → `notenode_backend` → Credentials → **Regenerate secret**, pasted it into `application-dev.yaml` (`client-secret`), the backend was restarted (Boot reads the secret at startup) and `client_credentials` now returns a token; browser login verified. **The burned `5O3S…` is still in git history** — only history rewriting changes that (§3) |
| 3 | MinIO root credentials | regenerate `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` used to start MinIO (`minio server MYDATADIR` with new env), update `application-dev.yaml`. Longer term: give the backend its own MinIO user limited to `notenodebucket` instead of root |
| 4 | NVD API key | revoke/reissue on the NVD portal, then export as `NVD_API_KEY` (CI secret in P6) |
| 5 | Keycloak admin + Keycloak DB role | `kc.bat` admin credentials + `ALTER ROLE keycloak WITH PASSWORD '<new>';` |
| 6 | Database dumps in history | see §3 |

⚠️ Nothing is exposed **publicly today**: this repository has **no git remote configured**
(`git remote -v` is empty). The urgency rises the moment a remote/public mirror is added.

## 3. Dumps that are already in history

```
setup/dumps/notenode_backup.tar   (old versions: 87 KB, 74 KB, 65 KB)  commits 3156282, dc605eb, b6335d6
setup/dumps/keycloak_backup.tar   (556 KB)                             commit b6335d6
```

They contain real notes and Keycloak user rows. Working-tree copies (41 MB) are now untracked.
Before publishing this repo (or when a remote is added), decide:

| Option | Command | Consequence |
|---|---|---|
| Rewrite history (recommended before going public) | `git filter-repo --path setup/dumps --invert-paths` (install: `pip install git-filter-repo`) | rewrites every commit SHA → force-push, everyone re-clones. **Do it before P1 so the phase tags stay meaningful** |
| Keep history private | do nothing, keep the repo private | the 2025 dumps stay readable to anyone with repo access |

## 4. Rules going forward

1. Credentials live in `application-dev.yaml`, `.env.local`, or environment variables — never in
   `application.yaml`, `pom.xml`, `*.SQL`, `*.bat`, or docs.
2. Templates are committed as `*.example` / `.env.example` with `CHANGE_ME` placeholders.
3. `git push` is preceded by **both** audit commands of §1 whenever a config file changed.
4. Any credential that appears in a diff is rotated, not just removed.
5. From P6 on, CI reads secrets from repository secrets — never from the working tree.
6. Docs and plans may name a burned credential **by prefix only** (≤ 10 characters, written with an
   ellipsis, e.g. `5O3SEjDENd…`); the full value appears only in the ignored
   `application-dev.yaml` / `.env.local`. That is what lets the §1 greps run without their own
   pattern re-publishing the secret.
7. Harness code (`scripts/stack.sh`) may **name** the keys it reads out of the ignored dev yaml, but it
   must never contain or print a **value**. That is why audit A excludes that one file — the exclusion
   is documented here rather than hidden inside the script.

---

## 5. ADDED FORWARD 2026-11-14 (A5) -- WHAT HAS MOVED SINCE 2026-10-17, AND WHAT sec 1 AND sec 2 NOW UNDER-REPORT. Sections 1 to 4 above stand exactly as committed, including sec 1's table, sec 2's six rotation rows and the audit recipes. Both audits were RUN at this stop; what they answered is written below, which is a correction of the sentence "Expected: A prints nothing, B prints nothing" and it is written forward rather than typed over that sentence.

### 5.1 A second credential home now exists, and it is not `application-dev.yaml`

sec 1 was written when the only credential files were the git-ignored `backend/src/main/resources/application-dev.yaml` and `frontend/notenode-app/.env.local`. Since the stack went onto containers, **`deploy/.env` (git-ignored at `.gitignore`, tracked by 0 commit) is a credential file too**, and it is the one the container half reads at its own start-up. A hand that audits only the two files sec 1 names misses it. Measured at this stop: `deploy/.env.example` is **252** lines: **20** uncommented `NAME=` lines, **212** lines beginning with `#`, **20** blank lines (20 + 212 + 20 = 252, each figure taken with `grep -c` at this stop; the first draft of this line said "50 comment lines", which was a narrower grep and is corrected here BEFORE this text was ever committed); the values themselves live only in `deploy/.env`, and **0 byte of it was opened, printed or hashed to write this section**.

| Name | Where the template stands today (line numbers re-taken at this stop) | What it is |
|---|---|---|
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | `deploy/.env.example:81` and `:82`, both **empty** | the container object-store service's own pair. It is **not** the pair the app container signs with today |
| `KC_DB_PASSWORD` | `deploy/.env.example:112`, **empty on purpose**; `deploy/compose.yaml` reads it in the refusal form `${KC_DB_PASSWORD:?...}` | the Keycloak database role's password, and sec 5.2 below says what is scheduled on it |
| `KC_PUBLIC_HOST` | `deploy/.env.example:218`, **COMMENTED OUT** | not a secret. It is the address this stack's Keycloak calls itself by, and it decides the `iss` string of every token -- measured live at `http://172.28.171.126:8081/realms/notenode` on 2026-11-14. It moves with a WSL restart, which is why the template names it and 0 value |
| `BACKEND_OBJECT_STORE_URL` | `deploy/.env.example:239`, **COMMENTED OUT** | which object store the app container talks to |
| `BACKEND_OBJECT_ACCESS_KEY` / `BACKEND_OBJECT_SECRET_KEY` | `deploy/.env.example:251` and `:252`, **COMMENTED OUT with 0 default in the tracked file** | the pair the APP CONTAINER signs into the object store with, ruled in at `b453576` on the owner's word. **sec 1 and sec 2 carry no row for these two names. This is the row that was owed and it is still owed** -- it is `ASK 214` row 6, and its pen is the owner's |
| `NOTENODE_SESSION_TIMEOUT` | **0 name** in `deploy/.env.example` and 0 name in `deploy/compose.yaml`, on purpose | `backend/src/main/resources/application.yaml:33` carries `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}` with the default written in the file. A compose line passing an EMPTY value would hand Spring an empty string where a duration is expected -- the reason is written at `docs/DEPLOY-PLAN.md` section 42 |

### 5.2 The audit recipes were run at this stop. Both print. The "prints nothing" sentence is history

- **Audit A** (`git grep -nIE "(client-secret|secret-key|access-key|password)[ ]*:[ ]*[^$ ]"`) answers **10** matches today. Read them: **six are the recipe itself quoted inside plan files** (`docs/P4-PLAN.md:875`, `docs/P5-PLAN.md:5474`, `docs/P5.1-PLAN.md:802`, `docs/P5.2-PLAN.md:92`, `docs/P6-PLAN.md:102`, `docs/RUNBOOK.md:65`), **one is the checker** `scripts/schema-freshness.py:250` (it reads a `password:` line out of the ignored dev yaml to name it, and prints 0 value), **one is a SQL comment** `setup/sql/appRole.SQL:62`. 0 of them is a credential value. The exclusion list in sec 1 names only `docs/(SECRETS|MASTER_PLAN|HANDOFF).md` and `REPO_ANALYSIS.md`, and today that list is too short -- **the plans and the checker that quote the recipe are not excluded by it**.
- **Audit A does not reach the `deploy/.env` shape at all.** Its pattern is a **colon** form (`key: value`), which is the YAML shape. The container template is the **equals** form: `git grep -nE "^(KC_DB_PASSWORD|MINIO_ROOT_USER|MINIO_ROOT_PASSWORD|BACKEND_OBJECT_ACCESS_KEY|BACKEND_OBJECT_SECRET_KEY)=" -- deploy` answers `deploy/.env.example:81`, `:82`, `:112` (all empty) and 0 match for the two `BACKEND_OBJECT_*` names because they stand commented. A push-gate that runs only sec 1's audit A would say "clean" while a filled-in equals-form line sat in a tracked file. **Naming that gap is a documentation act; widening the recipe is the owner's call.**
- **Audit B** (the burned-prefix match) answers **24** lines today, and every one of them is a **plan or record quoting its own history** -- `docs/DEPLOY-PLAN.md` section 20's record of the Keycloak DB password act, `docs/P6-PLAN.md`, `docs/P7-PLAN.md`, `docs/P8-PLAN.md`, `docs/RULING-LEDGER-2026-11-06.md`, plus `backend/src/test/.../WebConfigCorsMappingTest.java:89-90`. Again 0 value: sec 4 rule 6 (a burned credential may be named **by prefix only**) is what keeps that readable, and the exclusions that rule needs have grown past the three files sec 1 lists.

### 5.3 sec 2's rotation rows, re-read rather than re-ruled

**0 rotation was performed by this hand and none is claimed here** -- a rotation is the owner's hand (`psql`, Keycloak admin, MinIO). What the record says today, with its pointer instead of a copy: row 2 (the Keycloak client secret) stays DONE as written and the burned `5O3S...` stays in history as written. Row 5 has newer ground than sec 2 knows: the container Keycloak's own database password was set at `docs/DEPLOY-PLAN.md` **section 20** on the owner's word, and its rotation is **SCHEDULED, not done**, under `ASK 196` "Option 3" (the sheet is section 22); `KC_DB_PASSWORD` is read by `deploy/compose.yaml` in the refusal form, so an unset name stops a bring-up rather than defaulting. Row 3 (MinIO) has newer ground too: there are now **two** object stores on this box and the app container signs with the `BACKEND_OBJECT_*` pair, which is exactly the "give the backend its own user instead of root" shape sec 2 row 3 asks for -- arrived at, not yet ruled as a rotation. Rows 1, 4 and 6 stand as written: `ASK 214` row 9 still leaves Postgres 16-vs-17 open, `NVD_API_KEY` still gates the OWASP half (the substitute `scripts/osv-scan.py` stands, 160 lines), and `setup/dumps` still holds **9** entries with **0 object dump** in it.

### 5.4 The one thing that makes all of this urgent is still absent, and it is measured

`git remote -v` answers **0** names at this stop, so nothing has ever been pushed and sec 3's dumps decision (rewrite with `git filter-repo` before going public, or keep the history private) is still unforced. It becomes forced at the first remote, and the record for what to do first is already written in sec 3 and in `docs/HANDOFF.md` -- 23 tags stand, **0** of them at HEAD, and rewriting history moves every one of them, which is why sec 3 says to do it before the tags stop meaning what they say.

### 5.5 What this section does not do

It adds rows to the **credential inventory only**, and every row names a **name**, never a value: 0 byte of `deploy/.env`, `backend/src/main/resources/application-dev.yaml`, `frontend/notenode-app/.env.local` or `frontend/notenode-app/e2e/.auth/state.json` was opened, printed, hashed or asserted on; 0 credential value was read, minted, rotated or typed; 0 `psql`, 0 `setup/sql`, 0 SQL of any kind; 0 Keycloak, Postgres or object-store act; 0 audit command wrote anything -- both audits above are read-only `git grep` runs. **sec 1's table, sec 2's six rows and the two audit recipes stand exactly as committed**; the corrections above are new text beside them, and the row for the two `BACKEND_OBJECT_*` names stays the owner's pen to write if he wants its wording ruled rather than drafted. Docs path only, staged by that path and by that path alone, never `-A`. **0 gate run owed and 0 taken** (`scripts/gate.sh` reads no `docs/` path). No tag, branch, merge or push. ASCII only, 0 CR.

## 6. CROSS-REF RE-TAKE 2026-11-15 -- the dumps `setup/dumps/` actually holds today. 0 line above was edited, moved or removed, including the two lines at 60-61 and the commit numbers they carry; those names are named here rather than retyped there. Read as file names and byte counts only: **0 byte of any dump was opened and 0 credential value is printed here.**

| What sec 3 names | Whether it exists today | What `ls -l setup/dumps/` answers today |
|---|---|---|
| `notenode_backup.tar` ("old versions: 87 KB, 74 KB, 65 KB") | **0 such file** | `notenode_backup_14052026.tar` **318,308 B** (2026-10-17) and `notenode_live_20261112.dump` **91,997 B** (2026-11-12); plus `nodenode_backup` **42,254,336 B** -- the misspelled original of 2026-10-17 |
| `keycloak_backup.tar` (556 KB) | **0 such file under that name** | `keycloak_backup` **557,056 B** and `keycloak_backup_14052026.tar` **557,056 B** (the same 2026-10-17 backup, two names), plus `keycloak_live_20261112.dump` **210,270 B** (2026-11-12) |
| -- (unnamed there) | present today | `backup.bat` **144 B**, `README.md` **2,320 B**, and the directory `kc-export/`, which holds **0 entries** (`ls -A setup/dumps/kc-export \| wc -l` = **0**) -- the same 0-entry fact `docs/DEPLOY-PLAN.md` section 44 names under `ASK 214` row 5 |

**Why this matters to a hand, not to a file:** a restore recipe read off sec 3 today points at names that `setup/dumps/` does not answer. The dated rows stand as the 2026-10-17 record; the names above are the 2026-11-15 answer, taken by `ls -l setup/dumps/`. 0 dump was read, moved, renamed, copied or deleted by this act; 0 `psql`, 0 SQL, 0 credential read or printed. Docs path only, staged by that path alone, never `-A`; ASCII only, 0 CR. -- 2026-11-15

## REDACTION 2026-11-15 -- THIS FILE NO LONGER QUOTES THE LIVE VALUE (ASK 221 answered "1 then 2")

**THE OWNER'S WORD, VERBATIM: "1 then 2"** (15 Nov 2026), answering `ASK 221` in `docs/PUBLISH-PLAN.md`: option 1 = replace
the credential occurrences in the tracked tree, then build a fresh public start; option 2 = the rotation itself, which is
the owner's hand and follows.

What was replaced, and only that: **14 occurrences of one credential value across 5 tracked files** -- `REPO_ANALYSIS.md`
2, `docs/DEPLOY-PLAN.md` 8 (on 6 lines), `docs/MASTER_PLAN.md` 1, `docs/P8-PLAN.md` 1, and this file 2 (lines 16 and 32 as
they were committed). The replacement is the literal token `REDACTED-2026-11-15-see-docs-SECRETS-md-sec2`. 0 line was added
or removed by those replacements -- `git diff --numstat` answered 2/2, 6/6, 1/1, 1/1, 2/2 -- so every `:NNN` citation other
files carry into these ones still lands where it was written.

Why this file carries the note instead of a silent edit: it is the file the replacement points at. Anyone who opens it
after the edit must be able to see that the quoting happened, that it is gone from the working tree, and that it is **still
in git history** -- the value entered at `a4c096c` (18 Dec 2024) and every commit that quoted it since stands as committed.

**What this act does NOT do: 0 rotation.** Changing the credential in Keycloak, in the database roles and in the object
store is the owner's hand -- his logins, and `setup/sql` by his hand under the standing ASK 3 ruling. The rotation rows
above stand exactly as committed. Until he types new values, the token that replaced the quoting names a credential that
is still live, and that is written here rather than implied. -- 2026-11-15
## CITATION MAP UPDATE 2026-11-17 -- THE ONE `docs/P5-PLAN.md` LINE CITATION IN THIS FILE IS RE-POINTED BEFORE THAT FILE IS CUT. Sections 1-6 and the REDACTION block of 15 Nov 2026 above stand exactly as committed: 0 committed line of this file was edited, moved or removed, and the sentence carrying the citation is named here instead of being typed over.

**WHAT THIS FILE CITES, re-taken at this stop, 0 inherited (G40).** `git grep -nE 'P5-PLAN\.md:[0-9]+' -- docs/SECRETS.md` answers 1: line 107 of this file, inside section 5's audit A, names `docs/P5-PLAN.md:5474` as one of the six plan files that quote the recipe -- the line that reads a secret out of the git-ignored dev yaml so a shape snapshot can be taken. The quoted text is the RECIPE, as audit A already says, and 0 credential value is printed here or there.

**THE RE-PIN.** It now reads as **`docs/P5-PLAN.md` section 4** ("Commands (copy and paste)"), the command block that holds it. The line's own words are untouched: the condensation of `docs/P5-PLAN.md` touches only the region that file labels "KEPT AS HISTORY FROM HERE TO THE END OF THIS FILE BLOCK" (lines 2081-3133), and section 4 stands far below it. The line as written reads byte for byte at `git show 643c94e:docs/P5-PLAN.md` line 5474; in the condensed file it stands at **:5038**, inside section 4 whose heading stands at line 5012. Measured on the condensed text before this block was committed and re-taken after the cut landed: 5474 -> 5038.

**STATE AT THIS STOP (re-taken, 0 inherited, G40).** 17 Nov 2026 22:49 -- HEAD `643c94e`, 1,269 commits, 24 tags / 0 at HEAD / 0 remotes / 13 branches, 678 tracked files, `docs/` 189 tracked and 7,034,621 B, 48 top-level `docs/*.md`, 136 gate records newest `logs/gate/20261116-214925` GATE GREEN 7 of 7 exits 0. `docs/P5-PLAN.md` 6,693 lines / 714,809 B before the cut.

**ACTS OF THIS RECORD.** 1 path staged, `docs/SECRETS.md`, by its own path, never `-A`. 0 committed line edited, moved or removed anywhere -- new text at this file end only. 0 gate owed and 0 taken, re-measured not inherited (`grep -c 'docs' scripts/gate.sh` answers 0). 0 credential value read, printed or moved by this act, and no rotation taken: the rotation and every login stay the owner's hand. 0 code, 0 test, 0 build, 0 SQL, 0 database, 0 login typed, 0 browser act, 0 container or process touched, 0 run, 0 clean, 0 purge, 0 rename, 0 tag / branch / merge / push, 0 history rewrite. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` NOT touched, standing untouched until the object-store key is rotated. `.pi/` neither staged nor edited. ASCII only, 0 CR in the added lines. **ASK 223 is the next free number and 0 ask is put by this record.**

## CITATION MAP UPDATE 19 Nov 2026 -- THE ONE `docs/P4-PLAN.md` LINE CITATION IN THIS FILE IS RE-POINTED BEFORE THAT FILE IS CUT. Sections 1-6, the REDACTION block of 15 Nov 2026 and the CITATION MAP UPDATE of 17 Nov 2026 above stand exactly as committed: 0 committed line of this file was edited, moved or removed, and the sentence carrying the citation is named here instead of being typed over.

**WHAT THIS FILE CITES, re-taken at this stop, 0 inherited (G40).** `git grep -nE 'P4-PLAN\.md:[0-9]+' -- docs/SECRETS.md` answers **1**: line 107 of this file, inside section 5's audit A, names `docs/P4-PLAN.md:875` as one of the six plan files that quote the recipe -- the line that reads the client secret out of the git-ignored dev yaml so a shape snapshot can be taken. A first pass written `P4[.]PLAN[.]md:[0-9]+` answered **0** and was re-run with the name spelled plainly, because the name carries a hyphen (`docs/PUBLISH-PLAN.md` section 21 lesson (d)). The quoted text is the RECIPE, exactly as audit A already says, and 0 credential value is printed here or there.

**THE RE-PIN.** It now reads as **`docs/P4-PLAN.md` section F.3** ("Fresh Bearer token"), the command block that holds it: the block's bold lead names the secret as living in the git-ignored `backend/src/main/resources/application-dev.yaml`, never printed, `expires_in 300`. The line as written reads byte for byte at `git show f17c1fc:docs/P4-PLAN.md` line 875; in the condensed file it stands at **:869**, inside the same F.3 block, whose bold lead stands at line 866 and whose fence closes at 874. Measured on the condensed text before this block was committed and re-taken after the cut landed: **875 -> 869**. The move is 6 lines, and it is made of nothing but the three whole statements this stop cuts out of `docs/P4-PLAN.md` above that point -- 0 line inside the F.3 block is edited, moved or removed, and the recipe still runs as pasted.

**STATE AT THIS STOP (re-taken, 0 inherited, G40).** 19 Nov 2026 -- HEAD `f17c1fc`, 1,279 commits on `master`, 24 tags / 0 at HEAD / 0 remotes / 13 branches, 678 tracked files, `docs/` 189 tracked and 7,007,442 B re-taken by summing every tracked file under `docs/`, 48 top-level `docs/*.md`, `docs/baseline/` 140 files, 136 gate records on disk newest `logs/gate/20261116-214925`, `git status --porcelain` empty, 0 gate owed by a docs path and 0 taken (`grep -c 'docs' scripts/gate.sh` answers 0). `docs/P4-PLAN.md` 1,083 lines / 151,419 B before the cut; this file 161 lines before this block.

**ACTS OF THIS RECORD.** 2 docs paths staged, `docs/SECRETS.md` and `docs/PHASE_RECORDS.md`, each by its own path, never `-A`. New text at each file end only. 0 credential value read, printed or moved by this act, and no rotation taken: the rotation of the object-store key, the two weak database passwords and this client secret stays the owner's hand, and `setup/sql` stays his alone. 0 gate owed and 0 taken. 0 code, 0 test, 0 build, 0 SQL, 0 database read or write, 0 login typed, 0 browser act, 0 container or process touched, 0 run, 0 clean, 0 purge, 0 rename, 0 tag / branch / merge / push, 0 history rewrite. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` NOT touched, standing untouched until the object-store key is rotated. `.pi/` neither staged nor edited. ASCII only in the added lines, 0 CRLF and 0 lone CR. **ASK 223 is the next free number and 0 ask is put by this record.**
