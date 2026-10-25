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
standard answer for every error, which you closed on 2026-10-25. Ten have not started. The section numbers keep a
gap: the section that held the error-format work is removed now that the work is closed, so the sections run 0, 2, 3,
4, 5, 6, 7.

## 0. If a session stopped here - resume point (written 2026-10-25, later the same day)

**State of the stack, read live, and this is the part that matters:** the backend on port 8085 is UP - process id
31780, java, started 25/10/2026 13:25:09 - and it answers with the code committed on this branch. The proof, read
without restarting anything: every compiled class in `backend/target/classes` is stamped 13:24:28, the newest source
file is stamped 13:24:16, and the process started at 13:25:09, so it started after the last compile and carries it.
PostgreSQL 5432 up (pid 7460), MinIO 9000 up (3916), Keycloak 8081 up (30996), the browser app on 5173 up (22496),
and 8080 is still a foreign server (pid 22804) - never touch it. If 8085 is silent in a later session, bring the
backend up with `scripts/stack.sh start backend`: Maven is always run offline here, which is what makes it start in
seconds instead of hanging. When something already listens on 8085, do not start it again - that is a restart, it
needs your word first, and a logged-in session cookie dies with it.

**The saved shape pair to compare against.** A shape pair is a saved text file holding, for a fixed list of addresses,
the status code, the length of the answer body and a hash of that body with its timestamps replaced. The current pair
is `docs/baseline/auth-shapes-20261025-p5.15b.txt` (what a logged-in request answers) and
`docs/baseline/smoke-20261025-p5.15b-anonymous.txt` (what the same addresses answer with no login), both taken from
the process above. Each compares with the older pair at exit 1 with exactly one difference, on line 1: the header line
naming the label and the time. The three read-only reference numbers are unchanged in them - 611 bytes with hash
`24c27c4a4a2e5aec` for the folder list under node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a`, 963 bytes with
`3333fe863490ae5d` for the history of note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`, and 970 bytes with
`9f4bc70fca0b73d0` for `/notenodes/active`.

**Scratch on this machine, to delete when you say so:** in `C:/msys64/tmp` the sparse upload probe files `p5_a.bin`
(1153433601 bytes), `p5_b1.bin` and `p5_b2.bin` (590000000 bytes each); the captured request answers
`p5_hdr_A.txt`, `p5_hdr_B.txt`, `p5_resp_A.txt`, `p5_resp_B.txt`; `p5_att_list.json`, `p5_diff_shapes.txt`; the login
token file `access_token`; and the scratch text files `p5_msg_*.txt` and `p5_phase_records_new.md`.

**Learned today, so nobody re-learns it.** Maven is always run offline here, on your word. The OWASP scan is bound
to the verify phase and `spring-boot:run` stops at the test-compile step, so that scan is NOT what hung - the hang
was Maven reaching for the network in some other step, and offline starts fix it. The machine's temporary directory
`C:/msys64/tmp` is where the container spools an upload: `tomcat.8085.*` folders and an `uploads` directory appear
there while the backend runs, and that is also where this app's own buffered copy lives. Restarting the backend is
pre-authorized in this phase - say afterwards that it happened, and a logged-in session cookie dies with it.

**Questions still needing your answer: 19.** Eighteen in section 2, counting the separate questions inside one item
separately. One in section 6: whether the next piece of work is the history trigger chain (the change that makes a
note's history row link to the newest previous row only) or paging (long lists coming back a page at a time instead
of all at once).

**Still open in this phase:** the questions in section 2, then the choice in section 6 about which piece of work is
next, then the not-started work listed there. The rules and commands in sections 3 and 4 apply to all of it.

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
First tell me the questions in section 2 that need my answer - ask, never answer, one at a time.
No code, no build, no test run, no restart, no SQL until I say so.
Write plainly and self-contained: no shorthand, no codes that need another file, terms explained where used.
Keep finished work out of the documents - git is the record. Documents stay plain ASCII.
Commit with short plain-English messages. Nothing pushed, no tag moved, no ./mvnw clean, never touch port 8080.
```

## 2. Open questions: things that need an answer, or a measurement, before they can be fixed

**Uploads**

1. Read against the live process on 2026-10-25: a refusal at the server's per-file limit (1100 MB per file) and a
   refusal at its whole-request limit (1105 MB per request) now answer identically - 413, `application/problem+json`,
   the same 115 bytes: `{"detail":"Maximum upload size exceeded","instance":"/attachments/upload","status":413,
   "title":"Content Too Large"}`. The slower one took 4.044 seconds because the size of a single part is only known
   while its bytes are read; the other took 0.0046 seconds because the whole-request size is read from the request's
   length header before any body is read. Two questions here. First: an older measurement reported a refusal with no
   content type and no body at all at 1100 MB, and a 447-byte HTML page from Tomcat at 1105 MB - neither is
   reproducible against this process, and the only guesses on the table are an older process or differently built
   requests. Worth chasing, or dropped? Second: is that 115-byte answer written by this app's own error class or by
   the framework's built-in answer for an upload that is too large? They write the same four fields and neither logs
   anything that tells them apart, so this is not settled.
2. An older measurement says a refused 1 GB upload leaves about 2 GB of temporary files behind (the server spools any
   part over 10 MB, then this app's own buffer grows in `C:/msys64/tmp`). Measured against the live process on
   2026-10-25 at both limits: nothing was left behind - the `tomcat.8085.*` folders and the `uploads` folder in
   `C:/msys64/tmp` were empty afterwards. Fix it, accept it, or call it closed?
3. Should the size the server reports for a file ever be a reason to refuse it on its own? Answered on 2026-10-25:
   yes - and it is used as a GATE, not as the check. A file whose claimed size is over this app's limit is now
   refused before this app writes its own copy, and the byte-for-byte count inside the read loop stays the real
   check, because a request that declares a small size and then sends more can only be caught by counting. Three
   things are still open inside this item. The sentence used when a declared size and the counted bytes disagree is my
   wording and you have not ruled on it: it reads "The size the request declared does not match the bytes received."
   The disagreement refusal has only ever run in mocked tests - the server counts the bytes of a part it has already
   received, so a request that claims less than it sends is caught before this app ever counts, and that refusal
   cannot be provoked over the network. And the byte count now written into the attachment row has never been seen
   through an upload that is accepted: seeing it needs one accepted upload, which writes a database row and a stored
   object, so it needs your word. Not seen over the network either: this app's own refusal body, 124 bytes and titled
   "Upload refused" - at both sizes tested the server answered first, at 115 bytes.
4. One upload of about 500 MB finished, "very slowly", with only a spinning cursor and nothing in the console. Is that
   a job to fix, a piece of work of its own, or nothing? No duration was ever measured.
4a. Your own look in the browser on 2026-10-25: uploading a file over 1000 MB showed no message, nothing uploaded,
   nothing in the console and no network activity at all, which suggests the browser never sent the request. Is that
   the same job as item 4, a job of its own, or nothing?
5. Four attachments existed before the upload work. Only their list was ever read - do they still download?
6. The limits themselves: our app refuses files over 1000 MB (1 048 576 000 bytes, the same number the app itself
   uses), the server is set to 1100 MB per file and 1105 MB per request, and "MB" always means 1 048 576 bytes here.
   The server's numbers must stay above ours, otherwise our own refusal can never happen.

**Errors**

7. Renaming a note: the service answers "nothing" and the client is told "not found or could not be updated". Named,
   not fixed - the error work was not told to touch it.
8. `AttachmentManagerService.downloadAttachment` looks the row up twice and throws
   `IllegalStateException("Attachment not found or has been deleted")`, which now answers 500 and a test pins it.
   Read on 2026-10-25: the controller stops a row the database does not have before the service is ever reached, and
   the live backend answers 404 for a missing attachment download - measured 404, 153 bytes, in the shared problem
   format. The 500 belongs to that duplicate lookup inside the service, which a real request never reaches. Keep it
   as 500, or make it 404?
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
17. A saved shape pair was said to describe an older process and to sit behind the attachment data that exists now. A
   fresh pair is saved from the live process, named above, and the attachment list measures 1884 bytes in both pairs.
   Is this item closed?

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
