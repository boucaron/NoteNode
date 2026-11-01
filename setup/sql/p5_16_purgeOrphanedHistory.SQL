-- ---------------------------------------------------------------------------
-- setup/sql/p5_16_purgeOrphanedHistory.SQL
--
-- STATUS: written 2026-10-27 23:5x local. WRITTEN, NOT APPLIED. It is applied, or not, on a separate word after
--   this file has been read - the habit of `p5_13` and `p5_15`: a written fix and its application are two separate
--   acts, and this work applies it only on an explicit word.
--
-- WHY IT EXISTS (docs/P5-PLAN.md item 22's ask list, ask 10; the owner's answers "(c)" then "c1", 2026-10-27).
--   ASK 10 was: purge the 17 `notenode_history` rows naming `p24%`, and/or the 4 + 2 rows of the 21:34-21:35 live
--   proof, watching the `version_id` chain. It was answered (c): the named `p24%` rows AND the two whole chains that
--   those proof rows sit inside - `deletedchild` and `to be delete` - and then (c1): only the 17 named rows from the
--   orphan sweep, not all 51 orphaned rows. So this file removes THREE WHOLE CHAINS on the folder side and ONE whole
--   chain on the note side - 36 rows - and it removes them as whole chains, because the chain is the reason a
--   partial purge is not merely unwise but impossible.
--
-- THE GUARD IS A FOREIGN KEY, NOT A HABIT. Measured from `pg_constraint` 2026-10-27, read-only:
--     note_history.fk_version            FOREIGN KEY (version_id) REFERENCES note_history(id)
--     notenode_history.fk_version        FOREIGN KEY (version_id) REFERENCES notenode_history(id)
--     notenode_history_parent_id_fkey    FOREIGN KEY (parent_id) REFERENCES notenode(id)
--   plus the two PRIMARY KEY (id). No ON DELETE clause on any of them, so NO ACTION: the database refuses to remove
--   a row that another row still points at. `version_id` points FORWARD - a row names the row that replaced it - and
--   the newest row of a chain carries NULL. There is NO foreign key on `note_id` / `notenode_id`, which is why the
--   history of a scratch subject outlives the scratch subject itself. This is also why sec 13 / sec 14's "purge the
--   4 + 2 proof rows" was never a runnable plan: `70c9a217…` (19:10:52) names `a6943354…` (21:34:57) and
--   `c57e8b6f…` (19:10:30) names `4bbfac64…` (21:35:26), so the tail of each chain is pinned by the row before it.
--   (c) is the answer that follows from that measurement: a chain goes whole, or it stays.
--
-- PRE-CONDITIONS, all measured 2026-10-27 read-only through `C:/msys64/tmp/p24_psql.sh`, and re-checked by the
--   pre-flight block below before a single row is touched. The instrument is a count, not an impression.
--   (1) THE TABLES. `notenode_history` 49 rows, `note_history` 68 rows, and 0 of the 117 read `active = false`
--       (Finding 4, still true because `p5_15` rewrites no stored row).
--   (2) CHAIN PURITY. Rows whose `version_id` points at a row of a DIFFERENT subject: folder side 0, note side 0.
--       So a chain is self-contained, and removing a whole chain removes its referrers and its targets together.
--       NO ACTION is checked at the end of a statement, which is why each chain is written as ONE statement here:
--       the same rows removed one per statement would be refused.
--   (3) THE 17 `p24%` ROWS ARE WHOLE CHAINS, not a slice. Per subject, total history rows = rows naming `p24%`:
--       `735eab26-6f33-422d-a1df-c0e02ab997ac` 4 / 4, `3fc054d6-38bb-4750-8ffc-ea14f40da50f` 4 / 4,
--       `4b4ad5bf-c8fd-4702-b471-0719deaa12a8` 4 / 4, `3605a29f-0814-4745-a436-19f5f2bb13ff` 3 / 3,
--       `4e4789a2-1024-41a3-89c3-ef7293fd8fd4` 2 / 2 - 17 rows, and the names are `p24-live-proof-scratch`,
--       `p24-ff-proof-scratch`, `p24-finding3-scratch`. Rows OUTSIDE that set pointing into it: 0 folder side,
--       0 note side.
--   (4) THOSE 17 ANSWER NOTHING TODAY, AND WILL ANSWER NOTHING AFTER. History is read only as
--       `GET /notenodesHistory/{nodeId}` (`NoteNodeHistoryController:59-60`) and `GET /notesHistory/{noteId}`
--       (`NoteHistoryController:23-24`), and the two repository reads filter on nothing but the subject's own
--       identifier (`NoteNodeHistoryRepository:49`, `NoteHistoryRepository:33`). All five subjects have
--       `notenode` home rows = 0 today - no live row, no marked row - so no selection can ever ask for them, not
--       even the trash list.
--   (5) THE TWO PROTECTED-BUT-SENTENCED CHAINS, counted whole.
--       `deletedchild` `547107a4-fa28-4491-b684-06fcb7700158` - 12 rows, `98162d10…` 2026-10-26 23:38:48 through
--       `4e299b34…` 2026-10-27 21:35:36, the newest carrying NULL. The four rows of the 21:34-21:35 proof
--       (`a6943354` 21:34:57, `d1b84f30` 21:35:07, `cae4f1f5` 21:35:22, `4e299b34` 21:35:36) are the TAIL.
--       `to be delete` `aaa7d0bf-f9e8-41e6-b30f-224d61e97e43` - 7 rows, `164c57cc…` 2026-10-26 23:38:58 through
--       `ebce2304…` 2026-10-27 21:35:31, the newest carrying NULL. The two rows of the proof
--       (`4bbfac64` 21:35:26, `ebce2304` 21:35:31) are the tail.
--   (6) WHO MAY RUN IT, measured: `notenode` holds SELECT / INSERT / UPDATE / DELETE on all four tables
--       (TRUNCATE = f), all tables owned by `postgres`. Unlike `p5_15`, this file needs NO `postgres` hand - the
--       role this work reads with can delete these rows. It still will not, without the word.
--
-- WHAT THIS FILE DOES NOT DO, said so none of it is mistaken for an oversight.
--   IT CHANGES NO SCHEMA. No table, column, constraint or index is touched; the four indexes over `active`
--   (`createSchema.SQL:420-487`) stay, pointing at a column that since `p5_15` says something about new rows.
--   IT CHANGES NO TRIGGER FUNCTION. The six history bodies - `p5_15`'s, applied 2026-10-27, verified byte for byte
--   against the live database - are not touched here, and this file is not a second pass at Finding 4.
--   IT TOUCHES NO LIVE ROW. `note` and `notenode` themselves are not written: 11 notes / 1 marked and 7 folders /
--   1 marked before and after, including `deletedchild` and `to be delete` staying exactly as they are - marked,
--   restorable by a request this work will not make, and here only their HISTORY is removed.
--   IT NEVER NAMES THE TWO ROWS THIS WORK MAY NOT SELECT. No statement reads, filters on or mentions node
--   `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`, and their history rows
--   (2 and 3) are not in any chain this file removes - which is checked from the other direction: the statement
--   sets are named by subject id, and neither id appears.
--   IT MOVES NO ANSWER OF THIS APPLICATION. Every row it removes belongs to a subject that either no longer exists
--   (the five `p24%` scratch folders) or is itself being kept (the two marked rows, whose history panels simply
--   answer fewer rows - see the cost below). No frontend file changes, no backend file changes, no test moves,
--   nothing shipped changes shape, no restart is needed for this file to take effect.
--   IT DELETES NOTHING ELSE. The other 34 rows of orphaned history (29 - 17 = 12 folder rows of `P5SCRATCH`,
--     `P5MEAS`, `P521SCRATCH` and 22 note rows) stay exactly as they are: (c1) chose the named 17, and the wider
--     sweep is not taken.
--
-- TWO THINGS (c1) COSTS, written down before it is run rather than after.
--   `deletedchild` is the only marked FOLDER a person can select, and all 12 of its history rows go. After this
--     file, opening History on the folder the sidebar calls *Deleted* answers nothing - and Finding 5 (ask 24, the
--     panel printing `Active:  true` for every row of a folder marked Deleted, pinned as the expected answer at
--     `src/features/history/useHistory.test.ts:1509`) loses its only live example and becomes a paper finding.
--   The database-side account of the owner's own 21:34-21:35 live proof (ask 3, closed "yes, mine") is erased: the
--     six rows written during it (`4bbfac64`, `ebce2304`, `a6943354`, `d1b84f30`, `cae4f1f5`, `4e299b34`) are inside
--     the two chains. `logs/backend.log` 808-816 and `logs/p25_record_20261027.md` sec 12.8 / 14 / 15 keep that
--     proof; the database stops carrying it. `ask 9`'s tail - the behaviour proof, still owed - is unaffected: it
--     needs a fresh mark and restore, and it may not use these two rows either way.
--
-- HOW IT IS APPLIED, on the word, in one transaction so no chain can be left half-cut:
--     psql -U postgres -h localhost -p 5432 -d notenode -v ON_ERROR_STOP=1 --single-transaction ^
--          -f setup\sql\p5_16_purgeOrphanedHistory.SQL
-- or through `C:/msys64/tmp/p28_apply_sql.sh`, the role this work reads the database with, which holds DELETE on
-- these tables. Either hand, only on the word. Expected counts, and the verification reads that follow, are written
-- into the file itself so a run that removes 34 or 38 rows fails loudly instead of quietly.
--
-- WHY THE GUARD AND THE DELETES SHARE ONE BODY. The guard and the three DELETEs are inside the SAME `DO` block, on
--   purpose: a `RAISE EXCEPTION` in a separate statement stops that statement, but `psql` without
--   `-v ON_ERROR_STOP=1` carries on to the next one, and the DELETEs would run after a failed check. Here a failed
--   check makes the DELETEs unreachable in the same body, whatever the runner's flags. Expected before-counts and
--   expected after-counts are both checked inside that body, so a wrong shape aborts before the first row goes and
--   aborts again after the last one.
-- ---------------------------------------------------------------------------

-- PRE-FLIGHT GUARD. If the database is not the one this file was written against, it refuses and changes nothing.
DO $p5_16_guard$
DECLARE
    n_p24     bigint;
    n_child   bigint;
    n_note    bigint;
    n_folder  bigint;
    n_hist    bigint;
BEGIN
    SELECT count(*) INTO n_folder FROM public.notenode_history;
    SELECT count(*) INTO n_hist  FROM public.note_history;
    IF n_folder <> 49 OR n_hist <> 68 THEN
        RAISE EXCEPTION 'p5_16 pre-flight: expected 49 folder / 68 note history rows, found % / %. Nothing run.',
            n_folder, n_hist;
    END IF;

    SELECT count(*) INTO n_p24 FROM public.notenode_history
     WHERE notenode_id IN (
        '735eab26-6f33-422d-a1df-c0e02ab997ac',
        '3fc054d6-38bb-4750-8ffc-ea14f40da50f',
        '4b4ad5bf-c8fd-4702-b471-0719deaa12a8',
        '3605a29f-0814-4745-a436-19f5f2bb13ff',
        '4e4789a2-1024-41a3-89c3-ef7293fd8fd4');
    IF n_p24 <> 17 THEN
        RAISE EXCEPTION 'p5_16 pre-flight: expected 17 rows for the five p24 scratch chains, found %. Nothing run.',
            n_p24;
    END IF;
    -- the five are whole chains: nothing outside them points into them (measured 0 / 0), and each of the five
    -- carries its own 17 rows in full
    IF EXISTS (
        SELECT 1 FROM public.notenode_history x
         WHERE x.version_id IN (SELECT id FROM public.notenode_history
                                 WHERE notenode_id IN (
                                    '735eab26-6f33-422d-a1df-c0e02ab997ac',
                                    '3fc054d6-38bb-4750-8ffc-ea14f40da50f',
                                    '4b4ad5bf-c8fd-4702-b471-0719deaa12a8',
                                    '3605a29f-0814-4745-a436-19f5f2bb13ff',
                                    '4e4789a2-1024-41a3-89c3-ef7293fd8fd4'))
           AND x.notenode_id NOT IN (
                                    '735eab26-6f33-422d-a1df-c0e02ab997ac',
                                    '3fc054d6-38bb-4750-8ffc-ea14f40da50f',
                                    '4b4ad5bf-c8fd-4702-b471-0719deaa12a8',
                                    '3605a29f-0814-4745-a436-19f5f2bb13ff',
                                    '4e4789a2-1024-41a3-89c3-ef7293fd8fd4')) THEN
        RAISE EXCEPTION 'p5_16 pre-flight: a row outside the p24 chains points into one. Nothing run.';
    END IF;

    SELECT count(*) INTO n_child  FROM public.notenode_history WHERE notenode_id = '547107a4-fa28-4491-b684-06fcb7700158';
    SELECT count(*) INTO n_note   FROM public.note_history     WHERE note_id     = 'aaa7d0bf-f9e8-41e6-b30f-224d61e97e43';
    IF n_child <> 12 OR n_note <> 7 THEN
        RAISE EXCEPTION 'p5_16 pre-flight: expected 12 history rows for deletedchild and 7 for to be delete, found % / %. Nothing run.',
            n_child, n_note;
    END IF;

    RAISE NOTICE 'p5_16 pre-flight passed: 49 + 68 rows, 17 p24 rows, 12 deletedchild rows, 7 to be delete rows.';

    -- 1. THE 17 ROWS OF THE FIVE `p24%` SCRATCH FOLDERS. `735eab26` 19:54:48-19:55:27 and `3fc054d6`
    --    19:55:43-19:56:27 were the live proof of 2026-10-27's earlier rounds; `3605a29f` 20:12:33-20:13:32,
    --    `4b4ad5bf` 20:14:26-20:16:57 and `4e4789a2` 20:17:38-20:17:53 are the follow-up pairs, `4e4789a2` naming
    --    Finding 3's scratch folder. All five subjects have no `notenode` home row today, so all five chains are
    --    unreachable through this application. Whole chains only - this is where the 17 of (3) go.
    DELETE FROM public.notenode_history
     WHERE notenode_id IN (
        '735eab26-6f33-422d-a1df-c0e02ab997ac',
        '3fc054d6-38bb-4750-8ffc-ea14f40da50f',
        '4b4ad5bf-c8fd-4702-b471-0719deaa12a8',
        '3605a29f-0814-4745-a436-19f5f2bb13ff',
        '4e4789a2-1024-41a3-89c3-ef7293fd8fd4');

    -- 2. THE WHOLE `deletedchild` CHAIN - 12 rows, `98162d10` 2026-10-26 23:38:48 through `4e299b34` 2026-10-27
    --    21:35:36. Whole because `70c9a217` (19:10:52) names `a6943354` (21:34:57): the tail is pinned by the row
    --    before it, so (c1) takes the chain or leaves it. THE FOLDER ITSELF IS NOT TOUCHED - it stays marked.
    DELETE FROM public.notenode_history
     WHERE notenode_id = '547107a4-fa28-4491-b684-06fcb7700158';

    -- 3. THE WHOLE `to be delete` CHAIN - 7 rows, `164c57cc` 2026-10-26 23:38:58 through `ebce2304` 2026-10-27
    --    21:35:31, for the same reason: `c57e8b6f` (19:10:30) names `4bbfac64` (21:35:26). THE NOTE ITSELF IS NOT
    --    TOUCHED - it stays marked.
    DELETE FROM public.note_history
     WHERE note_id = 'aaa7d0bf-f9e8-41e6-b30f-224d61e97e43';

    -- AFTER-COUNTS, checked in the same body: 49 - 29 = 20 folder rows, 68 - 7 = 61 note rows, and no `version_id`
    -- left naming a row that no longer exists. Anything else aborts the whole block, deletes included.
    SELECT count(*) INTO n_folder FROM public.notenode_history;
    SELECT count(*) INTO n_hist  FROM public.note_history;
    IF n_folder <> 20 OR n_hist <> 61 THEN
        RAISE EXCEPTION 'p5_16 after-check: expected 20 folder / 61 note history rows, got % / %. The block aborts.',
            n_folder, n_hist;
    END IF;
    IF EXISTS (SELECT 1 FROM public.notenode_history x WHERE x.version_id IS NOT NULL
                AND NOT EXISTS (SELECT 1 FROM public.notenode_history c WHERE c.id = x.version_id))
       OR EXISTS (SELECT 1 FROM public.note_history x WHERE x.version_id IS NOT NULL
                AND NOT EXISTS (SELECT 1 FROM public.note_history c WHERE c.id = x.version_id)) THEN
        RAISE EXCEPTION 'p5_16 after-check: a version_id now names a missing row. The block aborts.';
    END IF;

    RAISE NOTICE 'p5_16 done: 36 rows removed, folder history 49 -> 20, note history 68 -> 61, no link dangling.';
END
$p5_16_guard$;

-- POST-APPLY READING, read-only and safe to leave in: the shape expected, and the one check that matters - a
-- `version_id` naming a row that no longer exists. It can only be 0, because `fk_version` is what let these
-- statements run at all; it is written so the number is read rather than trusted.
SELECT (SELECT count(*) FROM public.notenode_history) AS folder_history_rows_expected_20,
       (SELECT count(*) FROM public.note_history)     AS note_history_rows_expected_61,
       (SELECT count(*) FROM public.notenode_history x
         WHERE x.version_id IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.notenode_history c WHERE c.id = x.version_id))
        AS folder_links_now_pointing_at_nothing_expected_0,
       (SELECT count(*) FROM public.note_history x
         WHERE x.version_id IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.note_history c WHERE c.id = x.version_id))
        AS note_links_now_pointing_at_nothing_expected_0,
       (SELECT count(*) FROM public.notenode_history WHERE name ILIKE 'p24%') AS p24_named_rows_left_expected_0,
       (SELECT count(*) FROM public.notenode_history WHERE notenode_id = '547107a4-fa28-4491-b684-06fcb7700158')
        AS deletedchild_history_rows_left_expected_0,
       (SELECT count(*) FROM public.note_history WHERE note_id = 'aaa7d0bf-f9e8-41e6-b30f-224d61e97e43')
        AS to_be_delete_history_rows_left_expected_0,
       (SELECT count(*) FROM public.note)     AS notes_expected_11,
       (SELECT count(*) FROM public.notenode) AS folders_expected_7,
       (SELECT count(*) FROM public.note     WHERE active = FALSE) AS notes_marked_expected_1,
       (SELECT count(*) FROM public.notenode WHERE active = FALSE) AS folders_marked_expected_1;
