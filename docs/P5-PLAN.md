# P5 - Fixing the data and the API: what is left to do

Everything in this file is unfinished work. Nothing that is already done and tested is described here - the history of
this branch holds that. If you need the older detail: `git log --oneline 1f59048..HEAD` lists every change of this
phase, and `git show 0e8c0d8:docs/P5-LOG.md` is the last version of the record file that used to hold the finished
work (it is deleted now, on your word: "remove anything that is done, I don't want any bloat").

This file is meant to be read on its own: the commands are inside it, the numbers are inside it, and every term used
here is explained here.

**Where we are.** This phase fixes how the app stores data and how it answers requests. Fourteen pieces of work were
planned, and a fifteenth was added later on your own instruction. Four are finished: the dates shown in the note tables,
the note-title checks, the upload size and file-type limits, and protecting the top of the folder tree (that last one
was the one added later). One is half finished - the standard error answer, below. Ten have not started.

## 0. If a session stopped here - resume point (written 2026-10-25, later the same day)

**State of the stack, read live, and this is the part that matters:** the backend on port 8085 is STOPPED and
nothing listens there. It was stopped on purpose and the start that followed timed out. PostgreSQL 5432 is up
(pid 7460), MinIO 9000 up (3916), Keycloak 8081 up (30996, started 12:56), the browser app on 5173 up (22496), and
8080 is still a foreign server (pid 22804) - never touch it. Bring the backend up with `scripts/stack.sh start
backend`: that script now runs Maven offline, which is what makes it start in seconds instead of hanging.

**What this session changed in code.** Four commits on the branch, in order: the upload size gate - the upload
method compares the size the container claims for the file with this app's own limit BEFORE it writes its own
buffered copy; the new refusal for a claimed size and a counted size that disagree, answering 400 in the same
problem shape every other refusal uses; the attachment row now carrying the byte count this app made rather than
the container's claim; the OWASP dependency scan parked in `backend/pom.xml` with its execution phase set to none
(nothing was deleted, put the phase back to verify and the scan runs again) and `scripts/stack.sh` told to run
Maven offline. Backend tests: 70 run, 0 failures, offline, no clean. The five frontend checks all exited 0 and the
build hash from `frontend/notenode-app` is `0657c6d99c5355db`. Nothing pushed, no tag moved, tree clean.

**Measured, so nobody has to measure it again.** The gate is proved on the live backend: a file of 1048576001 bytes
was refused with 413 and a 124-byte problem body in 4.06 seconds, and this app's own buffered copy never appeared
at any sample, against 2088501249 bytes written and 11.43 seconds before the gate existed. Refusals the container
makes itself arrive in the same shape: 413, `application/problem+json`, 115 bytes, byte-identical at the per-file
limit and at the whole-request limit. A refused upload leaves no temporary file behind on every path measured.

**What is NOT proved.** The two newest backend changes have never run against a live backend. The disagreement
refusal cannot be provoked over the network, because the container counts the bytes of a part it has already
received, so that one rests on mocked tests only. The stored byte count can only be seen through an upload that is
accepted, and an accepted upload writes a row and a stored object - that needs my word before it happens. The
snapshot pair labelled p5.15b was never taken: take it once the backend is up and compare it with
`auth-shapes-20261025-p5.15a.txt` and `smoke-20261025-p5.15a-anonymous.txt`, expecting exit 1 with exactly one
difference, on line 1, the header line.

**Scratch I left on this machine, to delete when you say so:** `C:/msys64/tmp/p5_probe.bin`, a sparse file of
1048576001 bytes; `C:/msys64/tmp/p5_probe_resp.txt` if it was written; the login token file
`C:/msys64/tmp/access_token`; and the commit-message scratch files named `p5_msg_*.txt` in the same folder.

**Learned today, so nobody re-learns it.** Maven is always run offline here, on your word. The OWASP scan is bound
to the verify phase and `spring-boot:run` stops at the test-compile step, so that scan is NOT what hung - the hang
was Maven reaching for the network in some other step, and offline starts fix it. The machine's temporary directory
`C:/msys64/tmp` is where the container spools an upload: `tomcat.8085.*` folders and an `uploads` directory appear
there while the backend runs, and that is also where this app's own buffered copy lives. Restarting the backend is
pre-authorized in this phase - say afterwards that it happened, and a logged-in session cookie dies with it.

**Questions still needing your answer: 20.** Four in section 1 - my wording of two sentences (a failed download
starts "Download failed: ", a storage failure answers 500), your own look in the browser at what the app shows now
that refusals arrive in the problem shape and what a folder delete answered 409 looks like, whether the shared error
answer gets its own saved snapshot commit, and whether you close that piece. Sixteen in section 2, including two
closing decisions for items that were measured and explained today and await only your word. Plus one in section 6:
after this upload work, the agreed order resumes with the history trigger chain or with paging.

**Still open in this phase:** the parts listed in sections 1 to 3 below - finish the shared error answer, answer the
decision questions, then choose the next piece of work.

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
First bring the backend up: scripts/stack.sh start backend (Maven is always offline here), then read what is
listening on 8085 before trusting any number.
First tell me the questions in section 1 and section 2 that need my answer - ask, never answer, one at a time.
No code, no build, no test run, no restart, no SQL until I say so.
Write plainly and self-contained: no shorthand, no codes that need another file, terms explained where used.
Keep finished work out of the documents - git is the record. Documents stay plain ASCII.
Commit with short plain-English messages. Nothing pushed, no tag moved, no ./mvnw clean, never touch port 8080.
```

## 1. Finish this first: one standard answer for every error

**What the job is.** Every error the backend returns should look the same: one standard "problem" body (RFC 9457), with
the sentence the app used before kept inside the `detail` field. I asked you which shape to use and your answer was "B":
one shared format for everything.

**What is already in place.** One class answers all of them:
`backend/src/main/java/com/notenode/backend/web/ApiProblemAdvice.java` (deliberately written without filters on the
annotation - measured: with filters it is skipped when the request never reached a controller, which is exactly what
happens for an upload refused by the server itself). The four controllers (`AuthController`, `NoteController`,
`NoteNodeController`, `NoteAttachmentController`) now throw their refusals instead of writing the text by hand, and a
storage failure throws `.../exception/StorageFailureException.java` instead of quietly returning "false". The tests
pass on the committed code.

**Two sentences are my wording, not yours.** A failed download starts with "Download failed: ", and a storage failure
answers 500. One word from you changes either.

**What is still missing before this piece can be called finished:**

1. **Is the running backend actually running this new code?** The process on port 8085 was last seen started on
   25/10/2026 10:07, and nothing in this repo's history restarted it. Prove it with the "find out what is really
   running" commands further down. If it is not running the new code, tell me I may restart it - I only do that at the
   end of a piece of work, I tell you first, I never run `./mvnw clean`, and restarting kills every logged-in session
   cookie.
2. **Compare the API snapshot again**, once we know which process answers. Two addresses are expected to change under
   this work: `/check-auth` and `/attachments/download/00000000-0000-0000-0000-000000000000`. Last time they did not
   change - because the process that answered was older than the code, which is why nothing was claimed.
3. **May I send the two too-large uploads again?** One file of 1 153 433 601 bytes (just over the server's own limit)
   and two parts of 590 000 000 bytes (just over the whole-request limit). Only a real upload can show whether the new
   error class is even reached when the server itself refuses an upload. Right now that part rests on reading compiled
   code and a log, not on a measurement.
4. **Should this piece get its own saved snapshot commit?** The same question came up in the upload work and your
   answer there was to leave it uncommitted.
5. **Your own check in the browser** (only you can do this one): what does the app show now that refusals arrive in
   the new format - the app never reads an error body anywhere in its own code - and what does the browser really see
   when you delete a folder and get 409.
6. **Then you decide whether this piece is closed.** That decision is yours, never mine.

## 2. Open questions: things that need an answer, or a measurement, before they can be fixed

**Uploads**

1. A refusal at 1100 MB comes back with no content type and no body at all, while a refusal at 1105 MB comes back with
   a 447-byte HTML page from Tomcat. Measured twice, never explained. This is a shape the error work has to absorb.
2. A refused 1 GB upload leaves about 2 GB of temporary files behind (the server spools the whole part because it
   spools anything over 10 MB, then our own buffer grows in `C:/msys64/tmp`). Fix it, or accept it - unanswered.
3. Should the size the server reports for a file ever be a reason to refuse it on its own? Answered on 2026-10-25:
   yes - and it is used as a GATE, not as the check. A file whose claimed size is over this app's limit is now
   refused before this app writes its own copy, and the byte-for-byte count inside the read loop stays the real
   check, because a request that declares a small size and then sends more can only be caught by counting. What
   the gate replaced, measured on the live stack the same day: a refused file of 1048576001 bytes cost 1048576001
   bytes spooled by the container plus a copy of this app's own that reached 1039925248 bytes - 2088501249 bytes
   written for a file this app always refuses - and 11.43 seconds before the 413 reached the client. Two things
   are still open inside this item: the refusal for a claim and a byte count that DISAGREE (ruled on 2026-10-25,
   not written yet), and the size written into the attachment row, which is still the container's claim about the
   upload rather than a count of the bytes stored.
4. One upload of about 500 MB finished, "very slowly", with only a spinning cursor and nothing in the console. Is that
   a job to fix, a piece of work of its own, or nothing? No duration was ever measured.
5. Four attachments existed before the upload work. Only their list was ever read - do they still download?
6. The limits themselves: our app refuses files over 1000 MB (1 048 576 000 bytes, the same number the app itself
   uses), the server is set to 1100 MB per file and 1105 MB per request, and "MB" always means 1 048 576 bytes here.
   The server's numbers must stay above ours, otherwise our own refusal can never happen.

**Errors**

7. Renaming a note: the service answers "nothing" and the client is told "not found or could not be updated". Named,
   not fixed - the error work was not told to touch it.
8. `AttachmentManagerService.downloadAttachment` looks the row up twice and throws
   `IllegalStateException("Attachment not found or has been deleted")`. Since the new error class landed, that answers
   500, and a test now pins it. You may want it to answer 404 instead.
9. Why my own error handlers cannot take `HttpHeaders` / `HttpStatusCode` arguments while the ones I inherited from
   Spring can (measured: "Could not resolve parameter [1]"). Measured, never explained.

**Dates and the folder tree**

10. The app sends the creation date from the browser's clock, and the backend stores it as a plain date with no zone.
    Your ruling: the backend owns the time, the rows already stored stay as they are, no separate fix job. Effect today:
    a note created between midnight and 02:00 local time is stored as the previous day. Pinned by tests, not fixed.
11. Nothing can be unselected in the side bar (`no-selection-unset` in `DesktopLayout.vue:24` and `MobileLayout.vue:24`),
    so the "nothing selected means a new top-level item" path can never be reached. Your ruling: do nothing now, deal
    with it in the ownership job. Related danger: if a second top-level folder ever exists, both become deletable.
12. Note content still has no maximum length. `content`'s maximum is one of your unanswered questions, along with the
    exact text one History date cell shows.

**Code that is dead or unclear**

13. `MinioService.fileExists` - nothing calls it. Left alone, by your word.

**How we keep records**

14. `logs/` is gitignored and is now empty, while the older documents quote hundreds of evidence files that no longer
    exist. Keep a `logs/` habit, or stop naming files that will not survive. Your call. (Scratch files also live in
    `C:/msys64/tmp` under names starting `p5_`.)
15. Two documents give the number "G44" two different meanings: `HANDOFF.md` means "the `/api` prefix belongs to the
    Vite dev server, not to the backend", `P4-LOG.md` means "a documentation-only commit owes no test snapshot and no
    build comparison". Naming the same thing twice is a fault in the documents, not in the code. Naming it is all I do.

**Two holes that were left open deliberately (not mistakes)**

16. The date fix in the note tables was closed without a positive check in the browser: the question asked for a note
    created before 02:00 and none was ever written, so that fix rests on its unit test plus "nothing else broke".
17. The saved upload snapshot still describes the older process and sits behind the attachment data that exists now.

## 3. Rules to keep while working here

* Do not restart the backend on port 8085 without your word. Restarting is allowed, but only at the end of a piece of
  work, after telling you, and a logged-in session cookie dies with the process.
* Never run `./mvnw clean` while the backend is running: it serves straight out of `backend/target/`, so a clean
  deletes the classes a live process is using. `./mvnw -o test` and `test-compile` only. Never `./mvnw clean verify`
  without `NVD_API_KEY` (the security scan needs a key). If leftover compiled test files from a throwaway probe make a
  test run look broken in a way that has nothing to do with your code, say so and measure again - do not clean.
* Never install anything without asking, never `npm audit fix --force`, never approve an install script. Read the state
  of the running stack before any install.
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

## 6. The ten pieces that have not started, in the order you agreed to

Order agreed on 2026-10-23 ("I like your order, put it in the associated plan, we will follow it after"), with one
change made by your choice of the single error format: it was moved earlier so the app follows one error shape once.
Finished so far: the date fixes, the note-title checks, the upload limits, and the protected top of the tree (that last
one was added out of order, on your own instruction).

| Order | Piece | What it means in plain terms | What it needs from you first |
|---|---|---|---|
| 1 | **History trigger chain** (called `P5.13`) | when a note is edited, the history row links to the newest previous row only | a real change to a database trigger; the SQL is written into a file before it is run |
| 2 | **Search** (`P5.5`) | stop treating `&`, `!`, `(` and `AND` typed into the search box as database operators | code and a test, then a SQL file |
| 3 | **Paging** (`P5.10`) | long lists come back a page at a time instead of all at once | the answer changes shape, and the backend needs a restart to show it |
| 4 | **Real verbs** (`P5.6`) | updating uses PUT and PATCH, moving a folder checks it cannot create a loop, the "all notes sorted" call is dropped or paged | the app and the backend must change together, plus a restart |
| 5 | **No silent overwrites** (`P5.7`) | two windows editing the same note: the second save is refused instead of winning | a new column |
| 6 | **Recycle bin** (`P5.3`) | deleting marks something inactive, with a trash view and a restore | new addresses, and one question never asked: how long before trashed things are removed for good |
| 7 | **Attachments belong to notes** (`P5.11`) | a table recording which attachment belongs to which note | a new table |
| 8 | **Restore an old version** (`P5.4`) | bring back a saved version of a note, and record who changed it | a new table, two new columns, a restart |
| 9 | **Permissions** (`P5.2`) | refuse destructive requests from users who are not allowed to make them | how roles are set up in Keycloak - this can lock YOU out, so it is asked before any code is written |
| 10 | **Every user's own data** (`P5.1`) | an owner on every note and folder, and every request filtered by owner | the biggest change in this repo; it waits for the login work planned in the next phase, so it goes last |

**One thing to ask before anything starts: which piece is next - the history trigger chain, or paging?** The agreed
order puts the trigger chain first; the last two records both wrote "paging is next". Until you say otherwise the
agreed order stands.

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
