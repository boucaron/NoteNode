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

## 0. If a session stopped here - resume point (written 2026-10-25, rewritten at the end of that day)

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
the status code, the length of the answer body and a hash of that body with its timestamps replaced. Your ruling of
2026-10-25 is that a comparison starts from a fresh pair, not from an older saved one, and the fresh pair is now
saved: `docs/baseline/auth-shapes-20261025-p5.13pre.txt` (what a logged-in request answers) and
`docs/baseline/smoke-20261025-p5.13pre-anonymous.txt` (what the same addresses answer with no login), both taken from
the process above. The name means "taken before the history chain work". The three read-only reference numbers in
them - 611 bytes with hash `24c27c4a4a2e5aec` for the folder list under node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a`, 963 bytes with `3333fe863490ae5d` for the history of note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825`, and 970 bytes with `9f4bc70fca0b73d0` for `/notenodes/active`. Read against
the pair saved earlier the same day, this one moved on three lines of the logged-in half: the header line, the note
list from 2738 to 2877 bytes (proved as one note's stored content growing from 512 to 649 bytes with its line breaks
written as two characters each), and the attachment list from 1884 to 2338 bytes (proved as two rows added by
uploads, 239 and 210 characters plus two commas, the last 3 bytes of the difference being a three-byte apostrophe and
a two-byte accented letter inside one file name). The anonymous half moved on its header line only.

**The history chain piece, where it stands.**

* Done. The fix is `setup/sql/p5_13_historyChainOneTarget.SQL` and it has been run against the local database by you.
  All six function replacements and all six ownership statements succeeded, and every read-only count the file printed
  answered 0 - four counts before the replacements and the same four after: notes holding anything other than exactly
  one history row with no link, note history rows pointed at by more than one row, and the two folder equivalents.
* Done. Verified afterwards with read-only queries, readings kept in `logs/p5_13_functions_live.txt`: all six history
  trigger functions living in the database now contain the one-row pick, and not one of them still contains the old
  condition that grabbed every unchained row.
* Learned, so nobody re-learns it. The six history trigger functions belong to the database role `postgres`, and the
  role the application connects as is not a super-user, so a file replacing those bodies cannot be run as the
  application's role. This machine has no `.pgpass` file, no PostgreSQL password in the environment, and its
  `pg_hba.conf` demands a password for every local connection.
* NOT done: the proof, which failed at its first step. A scratch proof was attempted with a login token - create a
  scratch folder under the leaf folder named "child" (id `563c8cf1-bf27-40c8-a525-1cd20934c96f`), create a scratch
  note under it, save it six times, read its history, delete it, write the same note id back so the new after-insert
  chaining is tested, then delete again. The folder create answered 500, every note save answered 500, and the history
  reads answered 0 rows - so nothing was created and no scratch folder or scratch note exists in the data. The scratch
  script itself was also wrong in a way worth naming: its helper dropped the request verb, so the delete calls reached
  the application as GET and answered 405 "Method 'GET' is not supported". Those refusals are the script's fault, not
  the application's.
* First job of the next session: find the exception behind the 500s in `logs/backend.log` (14:22:02 for the folder,
  14:22:04 through 14:22:28 for the note saves) and say why a create was refused. These were the first writes this
  machine has ever done against the fixed triggers, so a replaced trigger body is the first thing to measure - not
  assume - and the second thing to measure is whether a body written by a script is shaped like the bodies the browser
  actually sends. The failed attempt changed nothing in the data.
* Then finish the proof: a scratch folder and a scratch note under a parent that is not the protected node
  `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` and not the protected note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`; five
  saves; a history reading expecting 6 rows with 5 links and one row carrying no link; a delete expecting 7 rows and 6
  links; writing the same note id back expecting 8 rows and 7 links, which is what the after-insert chaining looks
  like; then removing the scratch rows, re-taking the shape pair and expecting it to differ from the pair named above
  on its header line only, with the three read-only numbers unmoved.
* Still owed before the piece can close: the five front-end checks and the back-end test run on the committed trees,
  and that shape-pair comparison. The folder history read address and its view have not started.

**Scratch on this machine, to delete when you say so:** in `C:/msys64/tmp` the sparse upload probe files `p5_a.bin`
(1153433601 bytes), `p5_b1.bin` and `p5_b2.bin` (590000000 bytes each), the small accepted upload `p5_probe.png` (68
bytes) and the refused `p5_small.txt` (27 bytes); the downloaded attachments `dl_*.bin` for eight signatures (about
9 MB); the captured request answers `p5_hdr_A.txt`, `p5_hdr_B.txt`, `p5_resp_A.txt`, `p5_resp_B.txt`,
`p5_up_resp.json`, `p5_up_resp2.json`; the attachment-list readings `p5_att_list.json` (1884 bytes, 8 rows) and
`p5_att_list2.json` (2338 bytes, 10 rows); `p5_diff_shapes.txt`; the probe test outputs
`p5_probe_handlerargs2.txt` to `p5_probe_handlerargs5.txt` and `p5_suite_after_probe.txt`; the login token file
`access_token`; the scratch text files `p5_msg_*.txt` and `p5_phase_records_new.md`; and the chain proof script
`p5_13_proof.sh` with its three history readings `p5_13_hist_after_edits.json`, `p5_13_hist_after_delete.json` and
`p5_13_hist_after_reinsert.json` - that script has the dropped-verb bug described above.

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
(`C:/msys64/tmp/...`): named as `/c/msys64/tmp/...` curl fails before sending anything, with curl error 26.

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

**Questions still needing your answer: 1.** Item 20 in section 2: whether `setup/sql/createSchema.SQL`, the file a
fresh database is built from, gets the same trigger bodies. Items 17, 18 and 19 were answered on 2026-10-25: the fresh
pair above is the reference; the tie between history rows carrying the same date is broken by a written rule the fix
file names as arbitrary; and the after-insert history triggers chain too.

**Still open in this phase:** item 20 of section 2, then the two pieces named at the end of section 6 - the history
chain fix, already written but not applied, then the folder history read side and its view. The rules and commands in
sections 3 and 4 apply to all of it.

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
First read what is listening on 8085 and the rest of the stack, before trusting any number. Start the backend only if
8085 is silent: scripts/stack.sh start backend (Maven is always offline here). Never restart a running backend without
my word.
Ask me the open questions - the ones left in section 2 and the one in section 6. Ask, never answer, one at a time.
No code, no build, no test run, no restart, no SQL, no browser work, no deletions until I say so.
Write plainly and self-contained: no shorthand, no codes that need another file, terms explained where used.
Keep finished work out of the documents - git is the record. Documents stay plain ASCII.
Commit with short plain-English messages. Nothing pushed, no tag moved, no ./mvnw clean, never touch port 8080.
```

## 2. Open questions: things that need an answer, or a measurement, before they can be fixed

**The item numbers keep gaps on purpose.** An item that has been answered is removed, because the answer and the
measurements that led to it live in the branch history. A piece of an answered item stays where its number stood only
when it names something still unfixed. The numbers you see now run 3, 4a, 5, 7, 10, 11, 16, 20, and only 20 still
needs a word from you.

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

**The one question that still needs your answer**

20. `setup/sql/createSchema.SQL` is the file the bootstrap script feeds to a fresh database, and it still holds the
    six old trigger bodies. Should it be rewritten so a new database starts with the fixed triggers, or stay as the
    record of what this database was built from, with the fix living only in the newer file? If it stays, the two
    files describe different triggers and the difference has to be written down somewhere.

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
* **A refused create answers in the old error shape.** On 2026-10-25 the scratch attempts described in section 0 were
  refused with status 500 and a body carrying `timestamp`, `status`, `error` and `path` - the shape the phase that
  unified the error answers left in place for failures it does not know about, not the shared shape with its own title
  and detail. Named here, not investigated: the refusal itself is the live job, and what an unknown failure should
  answer is a question for you once the cause is known.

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

**Ruling of 2026-10-25 on the first piece: the history chain covers both tables, and folder history also gets a read
side and a view.** It closes as two pieces, in this order.

* **Piece A - make the chain hold.** One new file in `setup/sql/`, written before it is run, replacing all six history
  trigger function bodies: after insert, after update and after delete on the note table, and the same three on the
  folder table. Today each of the four that chain links the new history row by updating every row of that item that
  still has no link, with no order and no limit, so two unchained rows would both be pointed at the new row and the
  chain would become a fan. It has to touch the newest unchained row only. Measured on 2026-10-25 on all ten live
  notes: 4, 3, 4, 5, 4, 7, 4, 3, 2 and 3 history rows, each note holding exactly one unchained row, so nothing in the
  data is broken today and this piece rewrites no stored row. Folder history rows cannot be read through the app at
  all today, which is why the folder side was read from `setup/sql/createSchema.SQL` only. A mocked test cannot run a
  trigger, so the proof is running the file and reading the rows afterwards.
  STATUS on 2026-10-25: written as `setup/sql/p5_13_historyChainOneTarget.SQL` and applied to the local database by
  you. It replaces all six
  history trigger bodies - after insert, after update and after delete, on both tables. Each follow-up update picks the
  unchained row with the newest date and nothing else, ties broken by the row identifier, which the file names as
  arbitrary; for the first history row of an item the follow-up update finds nothing and touches nothing. Four
  read-only counts run in the same transaction before and after the replacement and must read 0 all the way through.
  The proof has been attempted once and failed at its first step: both creates answered 500 and nothing was written.
  What was measured and what to measure next is written in section 0. Item 20 above is the ruling still missing.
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
