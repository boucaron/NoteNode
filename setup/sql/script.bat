@echo off
REM Bootstrap the NoteNode PostgreSQL database.
REM
REM Required environment variable (never hardcode passwords in this file):
REM     set NOTENODE_DB_PASSWORD=your-strong-password
REM
REM Usage:
REM     set NOTENODE_DB_PASSWORD=...
REM     script.bat

if "%NOTENODE_DB_PASSWORD%"=="" (
    echo ERROR: NOTENODE_DB_PASSWORD is not set.
    echo        set NOTENODE_DB_PASSWORD=your-strong-password   and run this script again.
    exit /b 1
)

psql -U postgres -h localhost -p 5432 -c "create database notenode;"
psql -U postgres -h localhost -p 5432 -d notenode -f createSchema.SQL
psql -U postgres -h localhost -p 5432 -d notenode -v notenode_password="%NOTENODE_DB_PASSWORD%" -f user.SQL

REM notenode_attachments is part of the app schema: without it the backend fails Hibernate validation
REM (Schema validation: missing table [notenode_attachments]), so apply it here too.
psql -U postgres -h localhost -p 5432 -d notenode -f attachmentsSchema.SQL

REM P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): public.note_attachment - which file which note uses - is part
REM of the app schema for the same reason: model/NoteAttachmentLink.java maps it and ddl-auto: validate refuses a boot
REM over a missing table. Apply it here so a database built from zero has it. It must come AFTER attachmentsSchema.SQL
REM (its foreign key points at notenode_attachments) and after createSchema.SQL (the other points at note), and it also
REM writes the pairs the stored note text already carries - read that file's own header before running it.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_18_attachmentLinksOnNotes.SQL

REM P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8): public.note_restore - WHO brought an old saved version of
REM a note back, and when - is part of the app schema for the same reason model/NoteRestore.java maps it and
REM ddl-auto: validate refuses a boot over a missing table. It also adds the two columns model/Note.java maps
REM (note.last_changed_by, note.last_changed_at). Order matters: it ALTERs public.note and its two foreign keys point at
REM public.note and public.note_history, so it comes after createSchema.SQL, and it GRANTs to notenode, so it comes
REM after user.SQL. Read its own header before running it.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_19_restoreVersionWhoAndWhen.SQL

REM P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, ruled "C"): public.notenode gains the two columns
REM public.note already has (notenode.last_changed_by, notenode.last_changed_at) so "who last changed this row, and when"
REM means the same thing on both tables of the tree - model/NoteNode.java maps both, and ddl-auto: validate refuses a
REM boot over mapped columns the database does not have. It ALTERs public.notenode, so it comes after createSchema.SQL;
REM it touches no note column, no note_restore row and no trigger. Read its own header before running it.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_20_everyWriteNamesItsCaller.SQL

REM P5 ask 5 of 2026-11-01 (docs/P5-PLAN.md section 2 item 10 REVERSED by your word `b`): a DATA backfill, not a schema
REM change - it stamps 'notenodedemo' and the database's own clock onto the 9 note rows and 5 folder rows no signed write
REM ever stamped, guarded so running it twice changes nothing the second time. It ALTERs nothing, adds no column, grants
REM nothing; the row writes need only UPDATE on the two tables, which the notenode role already holds (measured,
REM C:/msys64/tmp/p5_r276_ask5_privileges_out.txt), so unlike p5_15 to p5_20 it is not blocked behind the schema owner -
REM but it fires the p5_13 / p5_15 UPDATE history triggers on every row it stamps, and its own measurements read the
REM history counts it leaves behind. Read its header before running it: it is the one file here that deliberately writes
REM what item 10 ruled should stay empty.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_21_stampTheRowsNobodyEverStamped.SQL

REM P5 ask of 2026-11-01 ~13:2x ("this is an incomplete migration of the db ... put active as non null"): the four `active`
REM columns become NOT NULL in the database, which is what `model/Note.java` and `model/NoteNode.java` have claimed since
REM the beginning and `createSchema.SQL` never made true. It writes no row - every `active` in all four tables already
REM answers true or false (measured 0 NULL rows, C:/msys64/tmp/p5_r284_ask_active_data_and_schema_out.txt) - so the four ALTERs
REM validate existing data and touch nothing; it adds no column, changes no DEFAULT, edits no trigger, fires no history
REM trigger (an ALTER is not an UPDATE). It ALTERs, so it needs the owner's hand like p5_15 to p5_20. Read its header first:
REM it names what changes in Java afterwards, including the pin that has to be re-typed because its message quotes the live
REM nullable reading this file removes.
REM REPAIRED 2026-11-10, `p8` working session 48, ON THE OWNER'S WORD, VERBATIM "1. Fix it": the five lines
REM above were committed WITHOUT their REM, so cmd would have tried to run "answers", "validate", "trigger",
REM "it" and "nullable" as commands; and the quoted sentence five lines above carried one character outside
REM plain ASCII (U+2026), replaced here by three plain dots. Nothing else in this file moved, and running it
REM stays the owner's hand.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_22_activeBecomesNotNull.SQL

REM ---------------------------------------------------------------------------
REM APPENDED 2026-11-10, `p8` working session 47. The standing word is the owner's, verbatim, recorded at
REM docs/P8-PLAN.md sections 67 / 71 / 74 / 80: "5 update it full". The word for THIS write is his "Commit" of
REM 2026-11-10, given AFTER the order below was reported to him in chat and before a line was written.
REM EVERY LINE ADDED BELOW IS TEXT ONLY: the hand that wrote it ran nothing, ran no psql, touched no database,
REM and running this script stays the owner's hand. The order is quoted from those files' OWN HEADERS and is
REM not this hand's invention.
REM
REM WHAT IS DELIBERATELY NOT ADDED, AND WHY - four files of setup/sql stay out of this bootstrap:
REM   * p5_13_historyChainOneTarget.SQL and p5_15_historyCarriesItsRowsOwnActive.SQL are ALREADY IN THIS BUILD.
REM     Measured 2026-11-10 on createSchema.SQL (685 lines): lines 98-289 carry all six history trigger bodies
REM     WITH p5_15's tie rule "ORDER BY candidate.create_date DESC, candidate.id DESC", lines 523-563 carry the
REM     six triggers, and both history tables already carry active (line 351) and version_id (22 hits). That
REM     file's own header says the six bodies were hand-edited in on 2026-10-25, and p5_13's own header says
REM     running it again "changes nothing - it replaces each body with the same text".
REM   * p5_14_fileOrphanNotesUnderTheRoot.SQL and p5_16_purgeOrphanedHistory.SQL repair ROWS a freshly built
REM     database does not have: 0 orphan notes, 0 orphaned history rows. p5_16 is a DELETE purge and its own
REM     header says it "is applied, or not, on a separate word after this file has been read". A purge has no
REM     place in a build-a-database script, and this repository's rule is soft delete only.
REM
REM p5_17 adds the revision counter to public.note and public.notenode. It IS needed here: createSchema.SQL
REM answers 0 hits for "revision" (grep -c, measured 2026-11-10), so the column exists only when this runs.
REM It alters tables owned by postgres, so it needs the postgres hand, exactly as its header line 39 says.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_17_revisionOnNoteAndNode.SQL

REM p5_23 adds owner_id (the login string, varchar(255)) to public.note and public.notenode. Its own header
REM lines 49-50 rule that the NOT NULL belongs in a LATER file: "The NOT NULL belongs in a later file, `p5_24`,
REM written after the write paths set an owner and proved it". So 23 stands before 24.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_23_ownerIsTheLogin.SQL

REM The order of the next three is RULED IN THEIR OWN WORDS, p5_27_lastChangedAtBecomesNotNull.SQL lines 64-66:
REM "It is ordered last, not by necessity but by ruling: `p5_26` first (0.6 ruling 1 (iii)), `p5_24` next, this
REM one last because it is the only one of the three whose safety depends on proved application behaviour rather
REM than on the data as it stands. Any order runs; this is the one 0.6 ruled." Re-stated at p5_24:77-78 ("0.6
REM ruling 1 (iii) ruled that `p5_26` is applied before `p5_24` and `p5_25` even though it carries the higher
REM number") and at p5_26:95-97 ("THE NUMBER 26 STAYS ... this file is APPLIED BEFORE BOTH of them").
psql -U postgres -h localhost -p 5432 -d notenode -f p5_26_createDateBecomesNotNull.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f p5_24_ownerIdBecomesNotNull.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f p5_27_lastChangedAtBecomesNotNull.SQL

REM p5_28 builds the per-owner root and the unique key notenode (id, owner_id), then re-points both parent keys.
REM Its own header line 32 states the preconditions this script now honours, quoted: "every row has an owner
REM (p5_23, p5_24) and this database now has TWO active roots, one per account"; and lines 63-64 say "Run it as the schema
REM owner (`postgres`), the way `p5_22` to `p5_27` were run".
psql -U postgres -h localhost -p 5432 -d notenode -f p5_28_perOwnerRoot.SQL

REM p5_29 gives every attachment row its own owner and re-keys the table. Its own header lines 109-110 name the
REM rule for the whole group: "no line to `setup/sql/script.bat`, because `p5_23` to `p5_28` were not added to it
REM either: every one of these files is applied by the owner's hand, in order, against a stack whose backend has
REM to be restarted afterwards". Its header lines 8-9 also carry the measured order of its own two halves: the
REM foreign key is dropped FIRST and the table re-keyed second, because a first apply attempt proved the other
REM order aborts. It runs as postgres.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_29_attachmentOwner.SQL

REM THE TAG CHAIN, in the order its own files spell it. p8_31:12-15 "Apply this AFTER
REM p8_30_tagsAndTheirLinks.SQL, which after createSchema.SQL, user.SQL, p5_23 and p5_24"; p8_32:33-35 and
REM p8_33:27-30 both put themselves after 30, 31 and (for 33) 32; p8_34:30-33 spells the whole chain
REM "p8_30 -> p8_31 -> p8_32 -> p8_33 -> p8_34" and p8_34 replaces the body of p8_31's cap function, so it
REM cannot run before it. p8_32:29-31 and p8_33:19-21 both name this script as "known-stale and stops at
REM p5_22" - that sentence is what this append answers. All five need the postgres hand.
psql -U postgres -h localhost -p 5432 -d notenode -f p8_30_tagsAndTheirLinks.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f p8_32_revisionOnTags.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f p8_33_revisionOnNoteTag.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f p8_34_activeFlagOnTagLinks.SQL

REM ---------------------------------------------------------------------------
REM APPENDED 2026-11-11, ON THE OWNER'S WORD ("yes" to the script.bat ask of this stop, at the stop
REM after 9907834). WP-DB-1 of docs/DB-SECURITY-PLAN.md (left the tree 22 Dec 2026 at eef38fb; reads with REM git
REM show 6e0618e:docs/DB-SECURITY-PLAN.md; the landed role shape stands in setup/README.md and appRole.SQL): appRole.SQL creates the SECOND runtime role,
REM notenode_app - CONNECT plus schema USAGE, SELECT INSERT UPDATE on the nine tables of this
REM application, DELETE held on public.note_attachment ONLY as the one exception that WP-DB-2 removes,
REM USAGE plus SELECT on sequences, and ALTER DEFAULT PRIVILEGES FOR ROLE postgres WITHOUT DELETE so a
REM table built next month cannot re-widen a role that was never meant to hold it. Read its own header
REM before running it: it says plainly that it is the STEP and not the target.
REM
REM IT IS LAST IN THE SQL CHAIN, AND THE ORDER IS NOT A PREFERENCE: appRole.SQL grants table by table,
REM so all nine tables must already exist - that means after createSchema.SQL, attachmentsSchema.SQL,
REM p5_18, p5_19 and the whole p8_30 -> p8_34 chain. It is inserted here, after p8_34 and before the
REM final connect, and no line above this block was moved.
REM
REM ON A DATABASE THAT ALREADY EXISTS THIS LINE IS THE WRONG TOOL, AND IT SAYS SO: the ALTER ROLE ...
REM PASSWORD line turns a second run into a PASSWORD ROTATION. To apply WP-DB-1 to the live database,
REM run appRole.SQL once on its own, by your hand, with the command written in
REM C:\msys64\home\admin\github\boucaron\NoteNode\logs\appRole_run_cmd_20261111.md.
REM
REM A SECOND SECRET IS BORN HERE, AND docs/SECRETS.md (86 lines today) IS YOUR PEN. Like the guard at the
REM top of this file, the block below refuses with a named reason when its variable is missing, so no
REM default credential can leak, no role is created with a forgotten password, and no password value is
REM ever printed or stored in this repository.
if "%NOTENODE_APP_DB_PASSWORD%"=="" (
    echo ERROR: NOTENODE_APP_DB_PASSWORD is not set.
    echo        set NOTENODE_APP_DB_PASSWORD=your-strong-password   and run this script again.
    echo        appRole.SQL creates the notenode_app role; with no variable, nothing is created.
    exit /b 1
)
psql -U postgres -h localhost -p 5432 -d notenode -v notenode_app_password="%NOTENODE_APP_DB_PASSWORD%" -f appRole.SQL

REM ---------------------------------------------------------------------------
REM APPENDED 2026-11-11, ON THE OWNER'S WORD ("1. yes" of the batch asked at the stop after a235bbe). WP-DB-2 SCHEMA HALF
REM of docs/DB-SECURITY-PLAN.md (left the tree 22 Dec 2026 at eef38fb; reads with REM git
REM show 6e0618e:docs/DB-SECURITY-PLAN.md): attachmentActiveFlag.SQL gives public.note_attachment its fourth column,
REM `active boolean NOT NULL DEFAULT true`, and writes in the table's own comment that inactive pairs are the DESIGN
REM (his word "T1" - accepted forever, no purge opened, no reverse read written). Read its header before running it.
REM
REM ITS ONLY PRECONDITION IS p5_18, WHICH SITS FAR ABOVE IT IN THIS SCRIPT: the column is added to a table that file
REM creates. It is placed after appRole.SQL and before the final connect purely to keep this script's own chronology -
REM newest declaration last, the way p8_30 -> p8_34 were appended.
REM
REM THE ORDER MATTERS FOR THE CODE THAT FOLLOWS, NOT FOR THIS FILE: application.yaml:70 is ddl-auto: validate, which
REM refuses a MAPPED column the database does not have and says nothing about a column the entity does not map. The
REM column first, the Java mapping after - which is why this line is in the build script and the code half is not.
REM
REM ON A DATABASE THAT ALREADY EXISTS, RUN IT ONCE ON ITS OWN (it is idempotent, but a live ALTER is applied
REM deliberately and not by re-running a whole build script): the command is written in
REM C:\msys64\home\admin\github\boucaron\NoteNode\logs\wp_db_run_order_20261111.md, STEP 3.
psql -U postgres -h localhost -p 5432 -d notenode -f attachmentActiveFlag.SQL

REM Finally connect with the correct user on the database
psql -U notenode -h localhost -p 5432 -d notenode
