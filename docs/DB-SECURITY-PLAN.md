# DB SECURITY PLAN

**THE TARGET: the role the application connects as holds no DELETE on any table. The database refuses it; convention is not the guard.**

Rewritten 2026-11-22, at `35bc840`. Numbers below were re-taken at that stop -- re-take them again before acting, and inherit none.

## 1. THE RULING THIS PLAN RESTS ON

`T1` (the owner's word, 2026-11-11): inactive rows on `public.note_attachment` are accepted, forever. No purge is opened for that table, and no reverse read ("which files does no note link any more") is written. Tombstone growth is the design, not a defect. `T2` (re-open a purge) is not asked; its trigger is section 6.

## 2. THE THREE ROLES

| Role | DELETE | Who uses it |
|---|---|---|
| `postgres` | yes | `setup/sql` bootstraps, dumps, `p5_16_purgeOrphanedHistory.SQL` -- the owner's hand |
| `notenode` | yes, still | maintenance and seed (`setup/sql/user.SQL`) |
| `notenode_app` | **none** | the application (`backend/src/main/resources/application-dev.yaml:8`) |

`setup/sql/appRole.SQL` (213 lines) gives `notenode_app` CONNECT, schema USAGE, and SELECT / INSERT / UPDATE on the nine tables, one table per line (`:123-130`, `:139`), plus sequences (`:145`). Its `ALTER DEFAULT PRIVILEGES ... TO notenode_app` carries no DELETE (`:152-155`), so a table created later does not re-widen this role.

## 3. WHAT IS ALREADY DONE, WITH ITS PROOF

- **The role exists and is narrow.** `appRole.SQL` runs 21st of `script.bat`'s 22 steps (`script.bat:167`).
- **The link table carries the flag.** `attachmentActiveFlag.SQL:74-75` adds `active boolean NOT NULL DEFAULT true`, and `:77-97` writes the `T1` reasoning into the column and table comments. Runs 22nd (`script.bat:186`).
- **The last DELETE grant is removed by SQL, not by note.** `attachmentActiveFlag.SQL:220` `REVOKE DELETE ON TABLE public.note_attachment FROM notenode_app;` -- idempotent, so a database built before it loses the grant and one built after it never held it.
- **The code no longer deletes.** The bulk `deleteAllForNote` is gone (`6f34304`). The sync is three statements: mark all of the note's links (`NoteAttachmentLinkRepository.java:89-91`), revive the pairs its markdown still names (`:105-108`), insert only the remainder (`NoteAttachmentLinkService.java:255`, `saveAll` over a computed set, no new `@Modifying`). The flag is mapped at `model/NoteAttachmentLink.java:91-92` (`76d6ccf`).
- **The count guards moved on purpose, with the new number named.** 11 -> 12, written down in `repository/GuardedWriteClearingTest.java:131` and `repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest.java:298`.
- **The refusal is proven against a real PostgreSQL, not inferred from a grant list.** `SET ROLE notenode_app` then a `DELETE` answers SQLState **42501**: `AttachmentPairAgainstARealPostgresUnderTestcontainersTest.java:270` and `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest.java:898`. The second suite builds its own database from this repository's `setup/sql` chain and boots `ddl-auto=validate` over it.

**LONG-TERM 2 is true of a from-zero build of this repository.** What is not proven here is either live database (section 4, item 1).

## 4. WHAT IS STILL OPEN

1. **The live census.** `SELECT count(*) FROM information_schema.role_table_grants WHERE grantee = 'notenode_app' AND privilege_type = 'DELETE';` must answer 0 on the native database (5432) and on the stack's (its port mapping at `deploy/compose.yaml:156`, `5433` on this box as named at `:474`). `psql` is the owner's hand. Cost: 2 sessions, 0 code, 0 gate.
2. **A deployed container still defaults to the wide role.** `deploy/compose.yaml:613` reads `NOTENODE_DB_USER: ${NOTENODE_DB_USER:-notenode}` -- `notenode` is the role that HOLDS DELETE. Unless `deploy/.env` overrides it, LONG-TERM 2 is not what runs. One line, the owner's ruling.
3. **`setup/sql/user.SQL:21` re-widens `notenode` forward** (`ALTER DEFAULT PRIVILEGES ... DELETE ON TABLES TO notenode`). Narrowing it is a ruling, not a tidy-up: `p5_16_purgeOrphanedHistory.SQL` needs that DELETE, and it is the owner's hand.
4. **One read of the link table ignores the flag.** `repository/NoteAttachmentRepository.java:135-136` and `:141-142` (the page statement and its count query) select `FROM public.note_attachment l WHERE l.note_id = CAST(:noteId AS uuid)` with no `active` filter, so a marked pair still shows its file under that note. Never ruled. Fixing it is 2 native-SQL lines plus a backend gate run and the harness; leaving it means the flag decides nothing about what a note displays. `NoteAttachmentLinkRepository.java:71 findByNoteId` stays deliberately unfiltered -- it is how the sync learns which pairs the key `(note_id, sha256_signature)` has already taken.
5. **No secret row for the second role.** `grep -c notenode_app docs/SECRETS.md` answers 0. A second runtime identity is a second rotation. `docs/SECRETS.md` is the owner's pen.
6. **Every schema change is still a hand-run file.** `L4` (Flyway) stays deferred. It stops being deferrable when the changes keep coming -- this plan alone needed two files.

## 5. HOW TO PROVE ANY CHANGE HERE

`application.yaml:90` is `ddl-auto: validate`, which checks schema and **no privilege**: a missing grant never shows at boot, it shows as a 500 on the first write that needs it. So the verification is a **note save carrying an attachment link** -- `frontend/notenode-app/e2e/uploadInsert.spec.ts` (3 tests) -- and then the harness (**27 tests, 9 spec files**). The container suite is the second net, and it is the only one that reads a privilege rather than a behaviour.

The bug to write a test for is the revive half: **save the same note twice, the link count is the same both times.** A pair marked and not revived loses its link while the file row lives on.

## 6. T2'S RE-OPEN TRIGGER

Written so a later hand does not guess. On the live database:

    SELECT count(*) total, count(*) FILTER (WHERE NOT active) inactive FROM public.note_attachment;

plus the same pair of counts per note. If the inactive share ever dominates the read, `T2` is put as its own ask with those numbers, and the ruling stays the owner's. Until that measurement exists, `T1` stands and no purge work is drafted.

## 7. SHAPES DECLINED AS MEANS

- **A `SECURITY DEFINER` function the application EXECUTEs.** It would be this schema's first definer object; 0 exist today.
- **A `BEFORE DELETE` guard or event trigger.** It sits against the schema's own `AFTER DELETE` history triggers (`createSchema.SQL:523, 547`) and reads badly two years later.

## 8. THIS REWRITE

Sections 0-14 (118 lines) were replaced in one write. The old text is not deleted from history: `git show 73d4504:docs/DB-SECURITY-PLAN.md` reads it back, and every dated claim it carried (the `2c54582` measurements, the DOOR A correction, the `ASK 205` / `ef724bd` record, the `createSchema.SQL:677` finding) stands there as the record of the day it was written. Nothing outside what is written above is claimed here.

**Two pointers now point at a line that no longer exists:** `docs/RUNBOOK.md:167` and `docs/RUNBOOK.md:229` both cite `docs/DB-SECURITY-PLAN.md:92` (the old measurements block, the one naming PostgreSQL 16.8). 0 re-pin was written by this act. The fact they aim at still lives at `setup/sql/p8_34_activeFlagOnTagLinks.SQL:47`. 0 re-pin written, 0 other path touched.

**ONE NUMBER IN `aabac1e`'S OWN COMMIT MESSAGE WAS WRONG, CORRECTED HERE AND NOWHERE ELSE (2026-11-22, on the owner's word "Commit, do it").** It read "54 ADDED / 108 REMOVED BY numstat"; `git show --numstat --format= -- docs/DB-SECURITY-PLAN.md` answers **40 added / 94 removed**, 1 file, 134 changed lines. The file itself carries no wrong number. `aabac1e` stands unamended -- 0 history rewrite, 0 tag at it, 0 remote.
