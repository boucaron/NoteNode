# P5 - Fixing the data and the API: what is left to do

Everything in this file is unfinished work. Nothing that is already done and tested is described here - the history of
this branch holds that. If you need the older detail: `git log --oneline 1f59048..HEAD` lists every change of this
phase, and `git show 0e8c0d8:docs/P5-LOG.md` is the last version of the record file that used to hold the finished
work (it is deleted now, on your word: "remove anything that is done, I don't want any bloat").

This file is meant to be read on its own: the commands are inside it, the numbers are inside it, and every term used
here is explained here.

**Where we are.** This phase fixes how the app stores data and how it answers requests. Fourteen pieces of work were
planned, and a fifteenth was added later on your own instruction. Five are finished, and they are not described here
because the branch history holds them: the dates shown in the note tables, the note-title checks, the upload size and
file-type limits, protecting the top of the folder tree (added out of order, on your own instruction), and the one
standard answer for every error, which you closed on 2026-10-25. The history chain piece - its history trigger fix
and its create-identifier refusal - is written, applied, proven live and committed, and waits only on your word to
close. Nine have not started. The
section numbers keep a gap: the section that held the error-format work is removed now that the work is closed, so
the sections run 0, 2, 3, 4, 5, 6, 7.

## 0. If a session stopped here - resume point (rewritten 2026-10-25, after the history chain proof)

**Read the running stack before trusting any number written anywhere in this file.** `scripts/stack.sh status`
answers one line per part with its process id, and says plainly that port 8080 belongs to a foreign process - never
touch it. The same reading comes from `netstat -ano -p tcp | grep 8085`. Whether the running backend carries the
committed code is measured without restarting it: every compiled class under `backend/target/classes` must be
stamped earlier than the start time of the java process holding 8085, read with
`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId=<pid>' | Select ProcessId,Name,CreationDate"`.
If 8085 is silent, bring the backend up with `scripts/stack.sh start backend`: Maven is always run offline here,
which is what makes it start in seconds instead of hanging. When something already listens on 8085, starting it
again is a restart - it needs your word first, and a logged-in session cookie dies with it.

**The saved shape pair to compare against.** A shape pair is a saved text file holding, for a fixed list of addresses,
the status code, the length of the answer body and a hash of that body with its timestamps replaced. Your ruling of
2026-10-25 is that a comparison starts from a fresh pair, not from an older saved one. The pair the next comparison
starts from is `docs/baseline/auth-shapes-20261025-p5.17proof.txt` (what a logged-in request answers) and
`docs/baseline/smoke-20261025-p5.17proof-anonymous.txt` (what the same addresses answer with no login), both taken
from the live backend after the marking delete and the two restore addresses were deployed. The three read-only reference numbers inside
them - 611 bytes with hash `24c27c4a4a2e5aec` for the folder list under node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a`, 963 bytes with `3333fe863490ae5d` for the history of note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825`, and 970 bytes with `9f4bc70fca0b73d0` for `/notenodes/active` - are read,
never written, and must not move. `/notes/sorted` at 2877 bytes is a fourth reading that must not move either: it is
the one list whose content the new active filter could have changed, and it did not, because every live row is active.

**What is left of the history chain piece.** Only you close a piece, and this one is not closed. What is left, in order:

* Your word that closes the history chain piece. Its trigger fix, its create-identifier refusal, their tests, their
  live proof and their shape pair are in the branch history; closing a piece is yours alone.
* Piece B at the end of section 6: reading the folder history through the application and showing it. There is no
  folder-history address in the application today, which is why the folder side of the chain can only be read out of
  the database.

**Work in hand, not committed, 2026-10-25: the marking delete and the two restore addresses.** Your ruling ("Ok fill
the gap do it") took the shape proposed: a delete marks the row inactive instead of removing it, and a restore is an
ordinary update marking it active again - so no route ever has to insert a row under an identifier the database does
not have, and the two ON DELETE CASCADE keys (`note.parent_notenode_id`, `notenode.parent_id`) have nothing left to
travel on.

*Written, tested, deployed, proven live, NOT committed:* new exception
`backend/src/main/java/com/notenode/backend/exception/ParentFolderMissingException.java`; `NoteService.deleteNoteById`
and `NoteNodeService.deleteNodeById` write the flag instead of calling `deleteById`; new `restoreNoteById` and
`restoreNodeById` (an absent row answers null, an already-active row is answered unchanged with nothing written, a
marked row whose folder is absent or still marked is refused with the new exception, a note carrying no folder is filed
on the oldest active root and refused with `TreeHasNoRootException` if there is none); new addresses
`PATCH /notes/{noteId}/restore` and `PATCH /notenodes/{nodeId}/restore` answering 200 with the row, 404 with the
existing absence sentence, 409 with the refusing sentence, 400 for a path that is not an identifier; the active filter
added to `NoteRepository.findAllSortedByParentNotenodeId` and to the full-text `searchNote`. Test rows, all green:
`NoteServiceTest` 24 (7 new; 2 re-pointed by name, `deleteNoteByIdDeletesAndReportsTrue` became
`deleteNoteByIdMarksTheRowInactiveAndReportsTrue`), `NoteNodeServiceTest` 14 (5 new; 3 re-pointed by name,
`aRootIsStillDeletedWhenAnotherActiveRootRemains` became `aRootIsStillMarkedInactiveWhenAnotherActiveRootRemains`,
`aChildNodeIsDeletedWithTheRootCountNeverConsulted` became `aChildNodeIsMarkedInactiveWithTheRootCountNeverConsulted`,
`deleteIsStillAHardDeleteAndThisRungDoesNotChangeThat` became `deleteMarksInactiveAndNeverIssuesTheHardDelete`),
`NoteControllerTest` 22 (4 new), `NoteNodeControllerTest` 13 (2 new). Suite: 98 tests, 0 failures, offline, no clean.

*Already done for it:* the backend was restarted on your word for this piece - java pid 26664 stopped, pid 30016
started 2026-10-25 17:22 carrying the compiled classes, and the logged-in session cookie died with 26664. Proven live
with scratch rows created and removed again (a folder, a folder under it, a note under that): the delete answers its
old 200 sentence and the rows survive marked; while marked they are out of `GET /notenodes/active`, out of `GET
/notes/sorted` and out of `GET /notes/search`; the cascade took nothing - the note under the marked folder stayed in
the note table and active, where the old code destroyed it; restoring the note first answered 409 naming the folder it
waits on, then folder, child folder and note answered 200 each, and a second restore of the same note answered 200 with
nothing written behind it; a restore aimed at an identifier that is not there answered 404 and created nothing; a path
that is not an identifier answered 400; the last root is still undeletable with its 409. The history a marking writes
reads `INSERT -> UPDATE -> UPDATE`, one chained line, newest unchained: a delete no longer leaves a row saying DELETE,
which is a consequence of the ruling and is written in the code comments. After cleanup the live tables read 10 notes,
6 folders, all active, 55 note-history rows, 16 folder-history rows, nothing named GAP or GLIMIT anywhere, and the
pinned readings are unmoved: 970, 611, 963 and `/notes/sorted` 2877.

*Shape pair, both files untracked:* `docs/baseline/auth-shapes-20261025-p5.17proof.txt` and
`docs/baseline/smoke-20261025-p5.17proof-anonymous.txt`, compared with the p5.21proof pair - each ends exit 1 with
exactly one hunk, the header line. No GET answer moved, because every live row is active.

*Left to do, in order:* (1) `git status --porcelain`, then three commits - the code and its tests; the two baseline
files; this document - each with a short plain-English message written to a scratch file first, its first line checked,
plain ASCII, documentation commit staging only its own paths; (2) from `frontend/notenode-app` run the five checks with
each exit read directly, no pipes, after the commits - no frontend file is touched by this piece; (3) ask me, alone and
never answered by you, the two things that wait on me: the word that closes the history chain piece, and item 18 in
section 2.

**Scratch: cleaned on your word, 2026-10-25.** This work's hand-made scratch is gone: 103 entries out of
`C:/msys64/tmp` - the proof scripts and the folder of answers they read back, the upload probe files (the largest was
a sparse file of 1153433601 apparent bytes, which used only 65536 bytes of disk), the captured request answers, the
attachment lists, the probe test outputs, the check outputs, 27 commit message drafts, the 89111-byte draft of the
record file you had deleted, eight downloaded attachments totalling 9.8 MB, and the login token file `access_token` -
plus the 23 readings this work had written into `logs/`. What is left is not this work's hand: in `C:/msys64/tmp` the
`tomcat.8085.*` and `tomcat-docbase.8085.*` work folders of the backend process on 8085, its `uploads` spool folder,
`vertx-cache`, `node-compile-cache`, `hsperfdata_admin`, two `spring-boot-*.argfile` launch files and eight
`mockitoboot*.jar` files left by test runs; in `logs/` the backend's own `backend.log` (1167034 bytes, still growing)
and `keycloak.log`. Taking the process-owned folders apart while the backend lives is a restart risk, so they stay,
and `logs/` stays git-ignored.

**Learned today, so nobody re-learns it.** Maven is always run offline here, on your word. The OWASP scan is bound
to the verify phase and `spring-boot:run` stops at the test-compile step, so that scan is NOT what hung - the hang
was Maven reaching for the network in some other step, and offline starts fix it. The machine's temporary directory
`C:/msys64/tmp` is where the container spools an upload: `tomcat.8085.*` folders and an `uploads` directory appear
there while the backend runs, and that is also where this app's own buffered copy lives. Restarting the backend needs
your word, as section 3 says; a logged-in session cookie dies with the process. A login token from Keycloak lives only
a few minutes: a request answered 401 with an empty body at 14:12 was answered fine seconds after a fresh token was
taken. An attachment row's stored upload time reads one hour behind this machine's clock, measured to the
millisecond: the 68-byte probe upload row carries 2026-10-25T13:16:32.674046 while the file holding that upload's
response, `C:/msys64/tmp/p5_up_resp2.json`, is stamped 14:16:32.676. So a stored upload time is not a reliable clock
for telling when data changed - compare byte counts and hashes instead. A multipart upload field that also declares its content type works here ONLY with a Windows-style file path
(`C:/msys64/tmp/...`): named as `/c/msys64/tmp/...` curl fails before sending anything, with curl error 26. The
backend writes its own log lines in this machine's local time and writes the timestamps inside the bodies it answers
in Coordinated Universal Time, one hour behind, so the same refused request reads 15:22 in `logs/backend.log` and
14:22 inside its own answer body. The six history trigger functions belong to the database role `postgres`, and the
role the application connects as is not a super-user, so a file replacing those bodies cannot be run as the
application's role; rows in the note and folder tables can be written by the application's own role, which holds
read, insert, update and delete on every table of the schema. This machine has no `.pgpass` file and no PostgreSQL
password in the environment, its `pg_hba.conf` asks for a password on every local connection, and `psql.exe` lives
in `C:/Program Files/PostgreSQL/16/bin` rather than in the shell's path. Run `psql.exe` with the never-prompt switch:
without it a rejected or missing password turns into an interactive prompt and the call hangs forever. Reading
`pg_proc.prosrc`, the text the database stores for a function body, works as the application's own role, which is how
the six history trigger bodies were compared with the files that write them without touching the database. A request
helper that forgets the verb sends a delete as a get, and this application answers 405 with no body written. A
helper that fires the same request twice writes the row twice: read the status, the content type and the body from
one call. `jq -Sc '.[]'` crashes this box exactly like `jq -c '.[]'` does.

**Rulings taken on 2026-10-25, binding on what follows.** The two sentences of the error work are kept as written: a
failed download starts "Download failed: " and a storage failure answers 500. The shared error format piece is CLOSED.
The unreproducible older upload shapes are dropped. The temporary-file leftover on a refused upload is accepted as it
is. The refusal sentence "The size the request declared does not match the bytes received." is kept. A 500 MB upload
that finishes slowly is accepted. The gap where a file over 1000 MB is never sent by the browser is named and left for
the moment. The two attachments of 57700823 bytes and 530875506 bytes are left unchecked and stay named. Renaming a
note with its one vague sentence is named and left. The duplicate row lookup in the attachment download service is
left alone, 500 and all. The date text in the History dialog stays exactly as it is, including `1970-01-01 00:00:00`
for an empty value, and the disagreement with the note tables on an empty value is named, not fixed. Note content gets
a ceiling of 4194304 bytes, applied to new and newly changed content only. The `logs/` habit is kept while a piece of
work is in hand, with the leftovers cleaned up afterwards on your word. The clashing label in two old documents is
left.

**Questions still needing your answer in section 2: one, item 18** - how long a marked row stays before it may be
removed for good, and what the history rows that name a folder as their parent do when that happens. The questions
that still have no answer are named where they bite: how the roles are set up in Keycloak, in the Permissions row of
the table in section 6; what happens to the history rows that name a folder as their parent when that folder is
deleted, at the end of section 5.

**Still open in this phase:** the history chain piece, whose code, tests, deployment, live proof and shape pair are
committed and which now waits only on your word to close; Piece B at the end of section 6 - the folder history read
side with its view - which has not started; the browser half of the recycle bin, since its backend half is built and
nothing yet shows a trash or offers a restore; and item 18 in section 2, how long a marked row stays before it may be
removed for good. The rules and commands in sections 3 and 4 apply to all of it.

**Still open in the document cleanup:** `docs/MASTER_PLAN.md` (88 KB), `docs/PHASE_RECORDS.md` (91 KB),
`docs/P4-PLAN.md` (151 KB, every step in it is finished), `docs/HANDOFF.md` (171 KB). Same treatment: finished work
out of the working documents, plain English, git keeps the detail.

**The rule for every document in this repo, on your word (2026-10-25):** plain English and self-content. No shorthand
labels, no codes that only make sense in another file, no cross-references you have to chase to understand a sentence -
every term explained where it is used, the commands and numbers inside the file that needs them. And nothing that is
done and tested is described in a working document: git is the record, the documents hold only what is still to do.

**The prompt to start the next session:**

```
Read docs/P5-PLAN.md, sections 0 to 3. Work on branch p5/data-api-correctness.
Ask me for the word that closes the history chain piece, and for the answer to item 18 in section 2 - how long a marked
row stays before it may be removed for good, and what the history rows naming a folder as a parent do then. The chain
piece's trigger fix and its create-identifier refusal are committed, built, deployed and proven live, so closing it
needs no build and no restart - only my word. Ask me both alone, and do not answer either. Nothing else, no side job.
If I then open the folder history read side (Piece B in section 6) or the browser half of the recycle bin, say so before
any restart: new backend code means a rebuild and a restart, and a restart is my word alone.
First read what is listening on 8085 and the rest of the stack before trusting any number. Never restart the backend
without my word.
Ask me only if the work opens a real question: it gets a number in section 2, I am asked alone, and you never answer it.
No deletions of what you did not create, no installs, no tags, no pushing, no browser work, never port 8080.
Write plainly and self-contained: no shorthand, no codes that need another file, terms explained where used.
Keep finished work out of the documents - git is the record. Documents stay plain ASCII.
Commit with short plain-English messages. Nothing pushed, no tag moved, no ./mvnw clean, never touch port 8080.
```

## 2. Open questions: things that need an answer, or a measurement, before they can be fixed

**The item numbers keep gaps on purpose.** An item that has been answered is removed, because the answer and the
measurements that led to it live in the branch history. A piece of an answered item stays where its number stood only
when it names something still unfixed. The numbers you see now run 3, 4a, 5, 7, 10, 11, 16 and 18. Every one of them
names something you have already ruled and left, or a limit of a proof, except 18, which is a question waiting on your
word. Anything new that needs a word from you gets a number in this section.

**Uploads**

3. The size rule is settled and built: a file whose declared size is over this app's limit is refused before this
   app writes its own copy, and the byte-for-byte count taken while reading stays the real check, because a request
   that declares a small size and then sends more can only be caught by counting. One limit of the proof remains:
   the refusal raised when a declared size and the counted bytes disagree has only ever run in mocked tests, and it
   cannot be provoked over the network, because the server counts the bytes of a part it has already received and
   answers before this app ever counts. That is a named limit, not a question.
4a. A file over 1000 MB offered in the browser: nothing on the screen, nothing uploaded, nothing in the browser
   console, and no network activity at all, which suggests the browser never sends the request. Named and left, on
   your word, with no job opened. If it is ever opened, the work is on the browser side: either the browser says the
   file is too large before sending anything, or it sends and shows the refusal that comes back.
5. Every attachment that existed before the accepted upload of 2026-10-25 downloads whole - status 200, the delivered
   byte count equal to the length the list claims, and the content hashing to the signature the row claims. Two are
   left unchecked because of their size: the video at 57700823 bytes and the file at 530875506 bytes.

**Errors**

7. Renaming a note: the service answers "nothing" and the client is told "not found or could not be updated". Named,
   not fixed, on your word. Because a plain "false" carries no reason, that one sentence covers every possible
   failure - the note is missing, it was already deleted, the title is not allowed, or the database went wrong.

**Dates and the folder tree**

10. The app sends the creation date from the browser's clock, and the backend stores it as a plain date with no zone.
    Your ruling: the backend owns the time, the rows already stored stay as they are, no separate fix job. Effect today:
    a note created between midnight and 02:00 local time is stored as the previous day. Pinned by tests, not fixed.
11. Nothing can be unselected in the side bar (`no-selection-unset` in `DesktopLayout.vue:24` and `MobileLayout.vue:24`),
    so the "nothing selected means a new top-level item" path can never be reached. Your ruling: do nothing now, deal
    with it in the ownership job. Related danger: if a second top-level folder ever exists, both become deletable.

**A limit named and left on purpose, not a mistake**

16. The date fix in the note tables rests on its unit test alone and gets no proof in the browser. Ruled on
    2026-10-25. The proof would need a note created between midnight and 02:00 local time, and none was ever written,
    so the fix stands on its test plus "nothing else broke". No job opened.

**Deleted things, and how long they stay**

18. How long a marked row stays before it may be removed for good, and what happens to the history rows that name a
    folder as their parent when it is. The ruling of 2026-10-25 answers what a delete does and what a restore does - a
    delete marks the row inactive, `PATCH /notes/{id}/restore` and `PATCH /notenodes/{id}/restore` mark it active
    again - and it leaves this half open, which is what the recycle-bin row of section 6 has always said it would
    leave open. It bites now because of what the ruling changed: the application no longer issues a real delete at
    all, so from now on every delete leaves a row behind for good unless a removal path is built and ruled. Read in
    the database on 2026-10-25: 5 notes and 3 folders exist only in history, from the hard deletes the old code did,
    and no address of the application can bring those back. The two decisions are yours and I do not make them:
    whether a marked row is ever physically removed, by whom, and after how long; and what happens to the history
    rows naming a folder as their parent at that removal - `notenode_history.parent_id` points at `notenode(id)` with
    no action attached for the delete case, 13 history rows name the root today, and that is why a physical folder
    delete is refused by the database rather than by this application.

## 3. Rules to keep while working here

* Note content gets a ceiling of 4194304 bytes (4 MB where MB means 1048576 bytes), ruled 2026-10-25, applied to new
  content and to content that is newly changed: a note already longer than the ceiling stays editable. Nothing has
  been built for it yet - no backend refusal, no browser guard - and when it is built the refusal answers 400 in the
  shared error format.
* The date text in the History dialog is fixed as it now stands: a day, a space, a clock time to the second, read on
  this machine's clock, and `1970-01-01 00:00:00` for an empty value. Changing it, or making it agree with the note
  tables on an empty value, needs a fresh ruling from you.
* Do not restart the backend on port 8085 without your word. Restarting is allowed, but only at the end of a piece of
  work, after telling you, and a logged-in session cookie dies with the process.
* Ruling of 2026-10-25, on your word: applying a SQL file that this work has just written is part of the job, not a
  question to ask. That covers running a file in `setup/sql/` against the local development database on port 5432,
  reading credentials from the git-ignored `backend/src/main/resources/application-dev.yaml` or from the local
  PostgreSQL install without ever printing them, and the scratch rows needed to prove what a changed trigger does -
  created by this work, edited by this work, removed again by this work, never touching the note
  `dba2c8c7-367e-4f2e-89e0-5cadc7988825` or the node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a`, which stay read-only.
  Still needing a word: restarting the backend, deleting anything this work did not create, installing anything,
  `./mvnw clean`, tags, and pushing.
* Ruling of 2026-10-25, on your word: when something already written turns out to be wrong against a measurement or a
  check - a status line, a saved number, a sentence in this plan, a comment in a SQL file - correct it as you go,
  without asking. That covers the words and the readings. It lifts nothing that still needs your word: restarting the
  backend, deleting anything this work did not create, installing anything, `./mvnw clean`, tags, pushing, and
  building or testing a piece you have not been told to build.
* Never run `./mvnw clean` while the backend is running: it serves straight out of `backend/target/`, so a clean
  deletes the classes a live process is using. `./mvnw -o test` and `test-compile` only. Never `./mvnw clean verify`
  without `NVD_API_KEY` (the security scan needs a key). If leftover compiled test files from a throwaway probe make a
  test run look broken in a way that has nothing to do with your code, say so and measure again - do not clean.
* Never install anything without asking, never `npm audit fix --force`, never approve an install script. Read the state
  of the running stack before any install.
* The three upload size numbers are confirmed and stay as they are (ruled 2026-10-25): this app refuses a file over
  1048576000 bytes, which is 1000 MB where MB means 1048576 bytes; the server behind it allows 1153433600 bytes for
  one file and 1158656000 bytes for a whole request. The server's numbers must stay above this app's, otherwise this
  app's own refusal - the one carrying its own sentence and its own title - can never be reached.
* An error handler this app declares may be given the exception (twice, if it wants it twice), `WebRequest`, the
  servlet request, the servlet response, the model, the principal, session and request attributes, and redirect
  attributes. Never the response headers, never the status code - not even when the class extends the framework's own
  error base class. The framework's own handlers take those two because that base class calls its per-exception
  methods from Java, passing values read off the exception itself; the only method the framework hands arguments to is
  its `handleException(exception, WebRequest)`. Getting this wrong answers with the right status code and no body at
  all, or with nothing at all. The test that measured it is kept and asserts nothing: run it alone with
  `./mvnw -o test -Dtest=HandlerArgsProbeTest`.
* After every commit, from `frontend/notenode-app`, run the five checks: `typecheck`, `lint`, `build`, `format:check`,
  `test`. Measure each exit code directly - piping to `tail` reports `tail`'s result, not the check's. If `typecheck`
  fails, `dist/` still holds the previous build: never read a build number from a failed build.
* Read the build hash only from `frontend/notenode-app`, and check the asset manifest with `sha256sum -c` from the
  folder that holds `dist/`. A renamed file means changed bytes.
* A commit that only touches documents, a saved snapshot, a test file or a tag changes no code the app runs: it owes no
  snapshot, no build comparison and no browser check. Documentation commits stage only their own document paths.
* Write the commit message into a scratch file first, plain ASCII, and check its first line before using it. Never
  rewrite a message after the commit lands. Keep messages short and in plain English.
* Compare snapshots with `git diff --no-index` and count the hunks from that command. Describe data by byte length plus
  a hash of the content, never by a timestamp. Snapshot files are only comparable with the same harness and the same
  `--save` mode.
* Browser evidence is yours, never mine. When a claim rests on "what the screen shows", say whether it rests on a test
  that uses real data or on your own look at the app.
* Everything I add is plain ASCII. If a line I must change already contains a non-ASCII character, I name it rather
  than retype it.
* A fix never travels with a refactor, and a refactor never travels with a fix. Writing a problem down is not fixing
  it. Labels I invent for problems can be renamed by you in one word.
* Never delete or move anything in `setup/dumps/`. Never write to node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note
  `dba2c8c7-367e-4f2e-89e0-5cadc7988825` - they are read only, as fixed reference points for the snapshot checks, never
  changed. Never touch port 8080: on
  this machine it is a foreign Python server, not this app.
* Ask, do not answer. Closing a piece of work or a problem is your decision.
* Write plainly and self-contained: no shorthand, no labels that need another file to decode, terms explained where they
  are used, commands and numbers inside the file that needs them. Finished work does not get described in a working
  document - git is the record.

## 4. Commands (copy and paste)

```bash
# Get the current state. Never copy these numbers into a document: they change with every commit.
git status --porcelain; git rev-parse --short HEAD; git ls-files | wc -l
git rev-list --count v0.2.1..HEAD; git rev-list --count v0.3.0-frontend-split..HEAD
git rev-list --count v0.3.1-typescript7-strict..HEAD; git rev-list --count 1f59048..HEAD
git rev-list --count master..HEAD; git rev-list --count HEAD..master; git tag -l; git remote -v

# The five frontend checks. Run them from frontend/notenode-app. Exits read directly, no pipes.
npm run typecheck    ; echo "typecheck exit=$?"      # or send the output to a scratch file first, then echo the exit
npm run lint         ; echo "lint exit=$?"
npm run build        ; echo "build exit=$?"
npm run format:check ; echo "format exit=$?"
npm test             ; echo "test exit=$?"
# the build hash - ONLY from the folder that holds dist/
find dist -type f | sort | xargs sha256sum | sha256sum
# and the asset list, written and checked in that same folder
find dist -type f | sort | xargs sha256sum > /c/msys64/tmp/p5_dist_list.txt
sha256sum -c /c/msys64/tmp/p5_dist_list.txt

# Backend: build and tests. JAVA_HOME is not set in MSYS shells, so set it first. Compile and test only.
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
cd backend && ./mvnw -q -DskipTests test-compile && ./mvnw -o test

# A login token for the shape snapshot. The secret stays in the git-ignored application-dev.yaml and is never printed.
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never print the token itself
unset SECRET

# Take a snapshot and compare it with the last saved one. From the repo root.
scripts/stack.sh status
SHAPE_LABEL=p5.9 scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p5.9-anonymous.txt
git diff --no-index docs/baseline/auth-shapes-20261024-p5.12.txt docs/baseline/auth-shapes-<today>-p5.9.txt
# A good comparison ends with exit 1 and exactly ONE difference, on line 1 (the header line that names the label and
# the date). Anything else has to be explained as "the code changed it" or as "the data changed it" before going on.

# Find out what is really running, and whether it carries the code you just wrote (never print the whole classpath).
netstat -ano -p tcp | grep 8085
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId=<pid>' | Select ProcessId,Name,CreationDate"
javap -p -cp backend/target/classes com.notenode.backend.web.ApiProblemAdvice
ls -l --time-style=full-iso backend/target/classes/com/notenode/backend/**/*.class | sort -k6 | tail -5

# Restart the backend - only when you say so, at the end of a piece of work, never with a clean, a session cookie dies.
scripts/stack.sh stop backend            # it checks by itself that the process on 8085 is java
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
( cd backend && ./mvnw -o -DskipTests test-compile )   # "Nothing to compile" proves nothing needed rebuilding
scripts/stack.sh start backend           # then read the new process id and its start time, as above
```

**Ports on this machine:** PostgreSQL 5432, MinIO 9000, Keycloak 8081, this app's backend 8085, the app in the browser
(Vite) 5173, and 8080 which belongs to something else entirely - never touch it. Always read the live state before
trusting any number written in any document.

**Numbers a snapshot must not move** (these are read, never written): the folder list under node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` = 611 bytes / hash `24c27c4a4a2e5aec`; the history of note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825` = 963 bytes / `3333fe863490ae5d` (3 rows); `/notenodes/active` = 970 bytes /
`9f4bc70fca0b73d0`.

**Things already learned about this machine, so nobody re-learns them:** `jq -c '.[]'` and `jq -r '.[].id'` crash this
box (jq 1.8.2, `/c/msys64/usr/bin/jq`, exit 139, even on valid JSON). What works: `jq -Sc .`,
`jq -r '.[] | tostring | length'`, `jq -r '.[] | [.id, ...] | @tsv`. Count row bytes with `tostring | length`, not
`wc -c` (it counts the trailing newline). `spring-boot:run` writes its whole classpath on one line with doubled
backslashes, so counting lines counts one. `spring-boot-starter-validation` is a meta-package, never a jar file. The
`/api` prefix belongs to the Vite dev server: the backend itself answers on 8085 without it, which is why the snapshot
script calls 8085 directly. In mocked backend tests, `StandaloneMockMvcBuilder` does not pick up the error class by
itself (`setControllerAdvice` is needed) and has no upload resolver, so the 1100 MB / 1105 MB server limits can only be
proved on the real running stack.

## 5. Problems written down but not fixed

* **Dates shown in the note tables.** Both tables show the raw stored value as the mouse-over title (microseconds, no
  time zone). An earlier cleanup removed that raw printing in the History dialog only. `DesktopLayout.vue:60`,
  `MobileLayout.vue:57`.
* **The date fix touched four places, not two.** Each layout also prints the short date inside the name tooltip.
  `DesktopLayout.vue:60` and `:72`, `MobileLayout.vue:57` and `:69`.
* **The two date formatters disagree.** On an empty value the shared helper returns an empty string, the History
  dialog's own version evaluates `new Date(null)` and prints `1970-01-01`. The dialog's own comment says this, and says
  making them agree is a change of behaviour. `dateUtils.ts:2-4`, `HistoryDialog.vue:134-139`.
* **A comment that names the wrong class.** `src/api/endpoints/nodeService.ts:6` says `/notenodes/active` is served by
  `NoteController#getAllActiveNodes`. In fact it is `NoteNodeController#getActiveNoteNodes`
  (`NoteNodeController.java:59-61`), which calls `noteNodeService.getAllActiveNodesSortedByCreateDate()`.
* **`MinioService.fileExists`** has no callers.
* **A note stays readable through its hidden parent's address.** Measured 2026-10-25 with a scratch folder and one
  scratch note under it: marking the folder inactive takes the folder out of `GET /notenodes/active` and out of the
  tree, and the note under it - still active, still whole - is answered by `GET /notes/parent/{the hidden folder's
  identifier}`, because that query filters the note's own flag and says nothing about whether the folder above it is
  reachable. No browser path asks a hidden folder for its notes today, so nothing shipped shows the inconsistency; the
  trash view has to decide whether a hidden folder's notes belong to the trash too.
* **A folder that any folder-history row names as its parent cannot be physically removed.** `notenode_history.parent_id`
  is a foreign key to `notenode(id)` with nothing attached to it for the delete case, and every history row keeps the
  parent the folder had at the moment the row was written. Since the marking delete was deployed this is a
  database-level block waiting on the removal step item 18 in section 2 asks about, not something the application can
  walk into: a delete marks, and marking leaves the row where the history rows point at it. Read 2026-10-25 after that
  deploy: the root `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` is named by 13 history rows - it was 5 before any proof
  scratch was written, and every scratch folder created, changed and then removed under it leaves history behind, which
  is what history does - and `46e2e155-c5c5-4945-9323-e2334c144ecd` (the folder named P4WALK) by 1, so a physical
  removal of P4WALK is refused by the database. Notes are not affected, because no history table points at the note
  table. What happens to those history rows at a removal is part of item 18.

## 6. The pieces that are not closed yet, in the order you agreed to

Order agreed on 2026-10-23 ("I like your order, put it in the associated plan, we will follow it after"), with one
change made by your choice of the single error format: it was moved earlier so the app follows one error shape once.
Finished so far: the date fixes, the note-title checks, the upload limits, and the protected top of the tree (that last
one was added out of order, on your own instruction).

| Order | Piece | What it means in plain terms | What it needs from you first |
|---|---|---|---|
| 1 | **History trigger chain** (called `P5.13`) | when a note is edited, the history row links to the newest previous row only | your word to close the piece |
| 2 | **Search** (`P5.5`) | stop treating `&`, `!`, `(` and `AND` typed into the search box as database operators | code and a test, then a SQL file |
| 3 | **Paging** (`P5.10`) | long lists come back a page at a time instead of all at once | the answer changes shape, and the backend needs a restart to show it |
| 4 | **Real verbs** (`P5.6`) | updating uses PUT and PATCH, moving a folder checks it cannot create a loop, the "all notes sorted" call is dropped or paged | the app and the backend must change together, plus a restart |
| 5 | **No silent overwrites** (`P5.7`) | two windows editing the same note: the second save is refused instead of winning | a new column |
| 6 | **Recycle bin** (`P5.3`) | deleting marks something inactive, with a trash view and a restore | its backend half is built (a delete marks, `PATCH /notes/{id}/restore` and `PATCH /notenodes/{id}/restore` mark back, `/notes/sorted` and `/notes/search` keep active rows only); what is left is the trash view and the restore action in the browser, and the purge question - item 18 in section 2 |
| 7 | **Attachments belong to notes** (`P5.11`) | a table recording which attachment belongs to which note | a new table |
| 8 | **Restore an old version** (`P5.4`) | bring back a saved version of a note, and record who changed it | a new table, two new columns, a restart |
| 9 | **Permissions** (`P5.2`) | refuse destructive requests from users who are not allowed to make them | how roles are set up in Keycloak - this can lock YOU out, so it is asked before any code is written |
| 10 | **Every user's own data** (`P5.1`) | an owner on every note and folder, and every request filtered by owner | the biggest change in this repo; it waits for the login work planned in the next phase, so it goes last |

**Ruling of 2026-10-25 on the first piece: the history chain covers both tables, and folder history also gets a read
side and a view.** It closes as two pieces, in this order.

* **Piece A - make the chain hold.** `setup/sql/p5_13_historyChainOneTarget.SQL`, applied to this database, holds the
  six history trigger bodies that the database now runs: after insert, after update and after delete, on the note
  table and on the folder table. Each follow-up update picks the unchained history row with the newest date and
  nothing else, ties broken by the row identifier, which the file names as arbitrary; for the first history row of an
  item the pick finds nothing and touches nothing. A mocked test cannot run a trigger, so proof means running the
  file and reading the rows afterwards, and until Piece B gives the application a folder-history address the folder
  side can only be read out of the database. What still needs your word is the word that closes the piece - the
  refusal of a create that names an identifier the database does not have is built and proven live and belongs to
  this same piece.
* **Piece B - read the folder history and show it.** A new address `GET /notenodesHistory/{nodeId}`, answering a list
  newest first with id, node id, name, parent id, date, active flag, operation and link: the folder twin of the note
  history address, an unknown id answering an empty list as the note history address does, failures in the one shared
  error format. New back-end code means a rebuild and a restart before it shows, which needs your word, then a re-taken
  shape pair. On the browser side: a folder-history call in the node service, and the existing history dialog reused
  rather than a second dialog built, opened from the folder menu, one folder per dialog, nothing selected means nothing
  opens. `src/models/NodeHistory.ts` is named for folder history but holds the note history interface today, so a
  folder-history interface is added to it. The date text keeps the ruling already written in section 3.

## 7. When this phase can be called finished

* Each piece closes on its own: the checks re-run on every committed tree with no pipes, the backend test run (no
  clean), a snapshot comparison against the previous piece's snapshot, and your own browser check wherever only the
  browser can prove it.
* Only you close a piece or a problem.
* The phase cannot be signed off while the Keycloak role question, the purge-schedule question and the login
  dependency of the ownership work are unanswered.
* A tag at the end is asked for, never created in advance. Neither existing tag moves. There is no remote repository
  yet, so nothing can be pushed.
* A closed piece leaves its leftover questions in section 2 of this file and nothing else: no story, no snapshot
  reading, no measurement list. The history is the record.
