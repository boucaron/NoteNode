# DB SECURITY PLAN

**THE TARGET: the role the application connects as holds 0 DELETE on any table. The database refuses it; convention is not the guard.**

Rewritten minimal 22 Nov 2026, at the stop after `8186f46`. The 118-line version reads back at `git show 73d4504:docs/DB-SECURITY-PLAN.md`. Every number and citation below was read at this stop; inherit none of them.

## 1. THE RULING THIS RESTS ON

`T1` (his word, 11 Nov 2026): inactive rows on `public.note_attachment` are accepted forever. No purge is opened for that table and no reverse read -- "which files does no note link any more" -- is written. Tombstone growth is the design, not a defect. `T2` (re-open a purge) is not asked; its trigger is section 6.

## 2. THE THREE ROLES

| Role | DELETE | Who uses it |
|---|---|---|
| `postgres` | yes | `setup/sql` bootstraps, dumps, `p5_16_purgeOrphanedHistory.SQL` -- the owner's hand |
| `notenode` | yes, still | maintenance and seed (`setup/sql/user.SQL`) |
| `notenode_app` | **none** | the application (`backend/src/main/resources/application-dev.yaml:8`) |

`setup/sql/appRole.SQL` (213 lines) gives it CONNECT, schema USAGE, SELECT / INSERT / UPDATE on the nine tables one line per table (`:123-130`, `:139`), sequences (`:145`), and its `ALTER DEFAULT PRIVILEGES ... TO notenode_app` carries no DELETE (`:152`, `:154`) -- so a table created later does not re-widen it.

## 3. WHAT ALREADY LANDED, WITH ITS PROOF

- **The role, narrow.** `appRole.SQL` runs 22nd of `script.bat`'s 23 `psql` steps (`script.bat:167`).
- **The link table carries the flag.** `attachmentActiveFlag.SQL:74-75` adds `active boolean NOT NULL DEFAULT true`, and `:77-97` writes the `T1` reasoning into the column and table comments. Runs last (`script.bat:186`).
- **The last DELETE grant is removed by SQL.** `attachmentActiveFlag.SQL:220` `REVOKE DELETE ON TABLE public.note_attachment FROM notenode_app;` -- idempotent, so a database built before it loses the grant and one built after never held it.
- **0 DELETE statement survives in `src/main`** (`grep -rn 'DELETE FROM' backend/src/main/java` answers 0). The sync is three statements: mark all of the note's links (`NoteAttachmentLinkRepository.java:89-91`), revive the pairs its markdown still names (`:105-108`), insert only the remainder (`NoteAttachmentLinkService.java:255`, `saveAll` over a computed set). The flag is mapped at `model/NoteAttachmentLink.java:91-92`.
- **It is proven as a refusal, not a census.** `SET ROLE notenode_app` then a `DELETE` answers SQLState **42501** (`insufficient_privilege`) at `AttachmentPairAgainstARealPostgresUnderTestcontainersTest.java:270` and `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest.java:898`. The second builds its own database from this repository's `setup/sql` chain and boots `ddl-auto=validate` over it.
- **Count guards move on purpose, with the new number named** (`GuardedWriteClearingTest.java:131`).

**LONG-TERM 2 is true of a from-zero build of this repository.** What is not proven here is either live database -- section 4, item 1.

## 4. OPEN

1. **The live census.** `SELECT count(*) FROM information_schema.role_table_grants WHERE grantee = 'notenode_app' AND privilege_type = 'DELETE';` must answer 0 on the native database (`5432`) and on the stack's (its mapping at `deploy/compose.yaml:156`, `5433` on this box as named at `:474`). `psql` is his hand. Cost: 2 sessions, 0 code, 0 gate.
2. **A deployed container defaults to the wide role.** `deploy/compose.yaml:613` reads `NOTENODE_DB_USER: ${NOTENODE_DB_USER:-notenode}` -- `notenode` is the role that HOLDS DELETE. Unless `deploy/.env` overrides it, LONG-TERM 2 is not what runs. One line, his ruling.
3. **`setup/sql/user.SQL:21` re-widens `notenode` forward** (`ALTER DEFAULT PRIVILEGES ... DELETE ON TABLES TO notenode`). Narrowing it is a ruling, not a tidy-up: `p5_16_purgeOrphanedHistory.SQL` needs that DELETE, and it is his hand.
4. **One read of the link table ignores the flag.** `NoteAttachmentRepository.java:135-136` and `:141-142` (the page statement and its count query) select `FROM public.note_attachment l WHERE l.note_id = CAST(:noteId AS uuid)` with no `active` filter, so a marked pair still shows its file under that note. Never ruled. Fixing it is two SQL lines plus a backend gate run and the harness; leaving it means the flag decides nothing about what a note displays. `NoteAttachmentLinkRepository.java:71 findByNoteId` stays deliberately unfiltered -- it is how the sync learns which pairs the key `(note_id, sha256_signature)` has already taken.
5. **No secret row for the second role.** `grep -c notenode_app docs/SECRETS.md` answers 0. A second runtime identity is a second rotation. `docs/SECRETS.md` is his pen.
6. **Every schema change is still a hand-run file.** `L4` (Flyway) stays deferred; `backend/pom.xml` carries the word only as a comment (`:174`).

## 5. HOW TO PROVE ANY CHANGE HERE

`application.yaml:90` is `ddl-auto: validate`, which checks schema and **no privilege**: a missing grant never shows at boot, it shows as a 500 on the first write that needs it. So the proof is a **note save carrying an attachment link** -- `frontend/notenode-app/e2e/uploadInsert.spec.ts` (3 tests) -- and then the harness (**27 tests, 9 spec files**). The container suite is the second net, and it is the only one that reads a privilege rather than a behaviour.

The bug to write a test for is the revive half: **save the same note twice, the link count is the same both times.** A pair marked and not revived loses its link while the file row lives on.

## 6. T2'S RE-OPEN TRIGGER

Written so a later hand does not guess. On the live database:

    SELECT count(*) total, count(*) FILTER (WHERE NOT active) inactive FROM public.note_attachment;

plus the same pair of counts per note. If the inactive share ever dominates the read, `T2` is put as its own ask with those numbers, and the ruling stays his. Until that measurement exists, `T1` stands and no purge work is drafted.

## 7. SHAPES DECLINED AS MEANS

- **A `SECURITY DEFINER` function the application EXECUTEs** -- it would be this schema's first definer object; 0 exist today.
- **A `BEFORE DELETE` guard or event trigger** -- it sits against the schema's own `AFTER DELETE` history triggers (`createSchema.SQL:523, 547`) and reads badly two years later.

## 8. TWO RECORDS, KEPT SHORT

- **Carried numbers in commit messages this hand wrote, left unamended:** `aabac1e`'s message read "54 ADDED / 108 REMOVED"; its numstat answers 40 / 94. `7144084`'s read "+2 LINES / 0 REMOVED"; its numstat answers 4 / 2. 0 remote, 0 tag on any of them, 0 history rewrite.
- **Drifted pointers this file's cuts created** are mapped at `docs/STATE.md` section 6 and `docs/RUNBOOK.md` section 13, not here. The one fact those pointers carried -- PostgreSQL 16.8 -- reads at `setup/sql/p8_34_activeFlagOnTagLinks.SQL:47`.

## 9. SECTION 4 ITEM 2 RULED AND LANDED -- 24 Nov 2026, a new block (item 2 above stands exactly as written)

- **The owner's word, verbatim: "B, first do it in the container db, then on the native one".** Route **B** of the three put beside that row (A hold / B flip the tracked default / C a `deploy/.env` line only), and the order of the two database passes is his own: the stack's container database first, the native one second.
- **One tracked line moved.** `deploy/compose.yaml` **726 -> 747** lines: the row this file cites at `:613` now sits at **`:634`** and reads `NOTENODE_DB_USER: ${NOTENODE_DB_USER:-notenode_app}`, with 21 comment lines beside it carrying the ruling, the password consequence and the pass order (`:613`-`:633`), 0 committed line of that file rewritten. This container therefore connects as the role holding **0 DELETE** (`appRole.SQL`: SELECT / INSERT / UPDATE table by table, and `:152` / `:154` `ALTER DEFAULT PRIVILEGES ... TO notenode_app` carries no DELETE forward) instead of the role that HOLDS it. `deploy/.env` can still override the name, and `backend/src/main/resources/application.yaml:84` keeps its own default `notenode` -- a native run with 0 dev file still lands on the wide role, and that half is item 1's and his.
- **The password consequence, named before it can bite.** `compose.yaml:635` still hands the container the value of the name `NOTENODE_DB_PASSWORD`, so from here that name must carry the **app role's** password or the container cannot authenticate. Two ways close it, both the owner's typing: put the app role's value on that name in `deploy/.env`, or give the word and move the name itself to `NOTENODE_APP_DB_PASSWORD`. Measured at this stop with count-only greps (0 value read, 0 value printed): `deploy/.env` carries **1** `NOTENODE_APP_DB_PASSWORD=` line and **0** `NOTENODE_DB_USER=` line.
- **The two passes, in his order, 0 of them taken by this hand** (`psql`, `setup/sql`, both live databases, every container verb -- `podman` and `docker` stand on 0 PATH this shell reaches): first against the stack's container database, whose published port is `${NOTENODE_DB_PORT:-5432}` at `compose.yaml:156` and which the 22 Nov record measured at **5433** on this box -- `psql -U postgres -h localhost -p 5433 -d notenode -v notenode_app_password="%NOTENODE_APP_DB_PASSWORD%" -f setup/sql/appRole.SQL`; then the same against the native database at 5432, where the 11 Nov record (`logs/appRole_run_cmd_20261111.md:19`, `logs/wp_db_run_order_20261111.md:21`) shows it already ran once -- **a second run there is a password rotation**, in the file's own words. `appRole.SQL` stays LAST in its own chain (table-by-table grants; the nine tables must exist first). `scripts/deploy.sh seed` PRINTS all of it and runs 0 of it.
- **The risk the flip opens, said out loud:** with the tracked default naming `notenode_app`, a bring-up on a database where that role does not exist yet answers 0 backend on 8087 and turns every harness probe red. His order -- container first -- is what closes it before the next `up-backend` / `recreate-backend`. **Item 1's census is 0 taken** (this hand ran 0 `psql`): the two counts this file has been waiting on since 11 Nov are still untaken.
- **0 credential read, printed or rotated; 0 container verb; 0 gate owed and 0 taken** (`grep -c 'compose\|deploy' scripts/gate.sh` answers **0**); the last gate record `logs/gate/20261124-184423` stands against the same code paths. **Items 1, 3, 4, 5 and 6 of section 4 stand open exactly as written above.** A number this act made stale and 0 chased: `docs/DEPLOY-PLAN.md` section 1 and `docs/STATE.md` section 4 both say `deploy/compose.yaml` is 726 lines, and it is 747 -- while every service row they name (`postgres :140`, `silo :176`, `keycloak_db :221`, `keycloak :252`, `frontend_host :367`, `backend :478`) sits above the 21 inserted comment lines and still reads true.
