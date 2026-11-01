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

REM P5 ask of 2026-11-01 ~13:2x ("this is an incomplete migration of the db … put active as non null"): the four `active`
REM columns become NOT NULL in the database, which is what `model/Note.java` and `model/NoteNode.java` have claimed since
REM the beginning and `createSchema.SQL` never made true. It writes no row - every `active` in all four tables already
answers true or false (measured 0 NULL rows, C:/msys64/tmp/p5_r284_ask_active_data_and_schema_out.txt) - so the four ALTERs
validate existing data and touch nothing; it adds no column, changes no DEFAULT, edits no trigger, fires no history
trigger (an ALTER is not an UPDATE). It ALTERs, so it needs the owner's hand like p5_15 to p5_20. Read its header first:
it names what changes in Java afterwards, including the pin that has to be re-typed because its message quotes the live
nullable reading this file removes.
psql -U postgres -h localhost -p 5432 -d notenode -f p5_22_activeBecomesNotNull.SQL

REM Finally connect with the correct user on the database
psql -U notenode -h localhost -p 5432 -d notenode
