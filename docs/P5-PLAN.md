# P5 - Data & API correctness: the working plan (written 2026-10-23, BEFORE any P5 code)

> **Live work sheet for P5. Read the SELF-CONTEXT BLOCK below first - it is the short version of the state; the long
> `RESUME-HERE` block follows it; the record of every closed rung is [`P5-LOG.md`](P5-LOG.md).** (This line used to say
> "Read the RESUME-HERE block below first - there is only one" - re-pointed because the block above it exists now, and
> re-pointing it one commit late is named in the commit message rather than smoothed over: G36 / G50.) ~~**AS OF 2026-10-24
> THERE ARE STILL TWO SELF-CONTEXT BLOCKS BELOW: read the one headed "RE-TAKEN 2026-10-24 A SIXTH TIME" - that is the
> live one**~~ **BEHIND THE FACTS AS OF 2026-10-25, MARKED here and not retyped (G40 / G50): there are now THREE self-context
> blocks below and the live one is headed "RE-TAKEN 2026-10-25 A SEVENTH TIME". The SIXTH stays exactly as it was written, with its
> own heading marked stale where it is stale, and the block headed "A SECOND TIME" stays a dated record of what was known on
> 2026-10-23 (kept and marked, not deleted, G36 / G50).** **THE FOURTH version of the live block was re-taken IN PLACE into the FIFTH one and NOT left
> standing as a stale block (same rule that retired the THIRD version, which is what the paragraph above this one names): what
> moved between `cc06229` and `c697dd8` - HEAD, each rev-list, `1f59048..HEAD`, `master..HEAD` - and what moved in THAT
> block's own sentences (the browser half, ask item L4, the attachments side of the data, the pair question the user answered
> `leave it`) is named in the commit message that carried that re-take and measured in
> `logs/p5_f602a_state_pre_measure.txt` / `logs/p5_f604c_state_before_docs.txt` /
> `logs/p5_f604b_disttip_and_manifest_retaken.txt`, rather than smoothed over (G36 / G50 / G40).** **AND THE FIFTH version was
> re-taken IN PLACE into this SIXTH one by the SAME rule (24/10/2026 21:14: rung `P5.12` CLOSED on the user's own word `3`):
> what moved between `c697dd8` and `90c6cd2` - HEAD, `git ls-files` UNCHANGED, each rev-list, `1f59048..HEAD`,
> `master..HEAD` - and what moved in THIS block's own sentences (the rung's own STATUS, OPEN to CLOSED) is named in the commit
> message that carries this re-take and measured in `logs/p5_f605b_state_after_commit.txt` /
> `logs/p5_f605j_commit_numstat_read.txt` / `logs/p5_f605k_stack_and_tmp_after_commit.txt` /
> `logs/p5_f606_disttip_after_commit.txt`, rather than smoothed over (G36 / G50 / G40).**
> Everything DONE in P5 goes to [`P5-LOG.md`](P5-LOG.md) (one row per rung) the moment a rung closes; this file keeps
> only what is still to do or still binding. Authority for the phase map: [`MASTER_PLAN.md`](MASTER_PLAN.md) sec 9
> (P5.1 - P5.13) and its gate table sec 13. Authority for every gotcha: [`HANDOFF.md`](HANDOFF.md) sec 1 (**G1-G61**).
> P4's record: [`P4-LOG.md`](P4-LOG.md); P4's rulebook and gate recipes: [`P4-PLAN.md`](P4-PLAN.md) sec F / sec R
> (reproduced below so a P5 session never has to read a closed phase).

**SELF-CONTEXT BLOCK - RE-TAKEN 2026-10-25 A SEVENTH TIME, IN PLACE, ON THE TREE `87618dd` (rung `P5.9` - one error shape for
every API error - HAS ITS SIX PLANNED CODE COMMITS LANDED AND IS **NOT CLOSED**). THIS IS THE LIVE BLOCK. Everything in it was
re-taken by this writing on 2026-10-25; nothing in it is inherited and nothing in it is predicted (G40).**

**THE NUMBERS, re-taken twice in this turn.** Straight before the rung's commit `C6`, on `9fc4b12` with a clean tree
(`logs/p5_f708a_state_before_c6.txt`, 09:29:27): `git ls-files` **360**, `docs/baseline` **159**, rev-lists `v0.2.1` /
`v0.3.0-frontend-split` / `v0.3.1-typescript7-strict` ..HEAD = **205 / 86 / 54**, `1f59048..HEAD` **29**, `master..HEAD` **45**,
`HEAD..master` **0**, 12 tags, `git remote -v` 0 lines. Straight after `C6` landed, on `87618dd` (`logs/p5_f715b_state_after_c6.txt`,
09:38:36): **360 / 159 / 206 / 87 / 55 / 30 / 46 / 0 / 12 tags / 0 remote lines**, neither P4 tag moved (`git rev-list -n 1` answering
`bb0e4c3cbcf67b8079b12d56a2f25f061c658130` and `81c5abbe9277f91d3054b08f4aa3dd6e62b6c534`). NOTHING MERGED, NOTHING PUSHED, NO TAG
MOVED (G25). **THE TRAP, NAMED (G40): the session prompt this turn started from quoted 360 files, 205 / 86 / 54, 29, 45 and gate 6 =
65, and those were the honest numbers of the tree after `C5`. `C6` landed between that prompt and this block, so what a re-take
answers now is 360 files (unchanged - `C6` added no tracked file) and 206 / 87 / 55, 30, 46, gate 6 = 67. The re-take wins over the
prompt and that is said here instead of copying the older set. The docs commit carrying this re-take adds no tracked file either and
moves those five counts by exactly one more; its own post-commit re-take is measured after it lands and is NOT predicted here.**

**WHAT IS TRUE NOW.** Rungs `P5.0`, `P5.8`, `P5.14` and `P5.12` are CLOSED (`P5-LOG.md` sec 1, sec 4b, sec 4c, sec 4d) and so are the
candidates the user closed by their own words. **Rung `P5.9` is OPEN with its six code commits landed**: `6a76703` = `C1`, the advice
class with NO selectors (a measurement, not a taste); `db3a300` = `C2`, the hand-written 401 / 404 / 400 / 409 / 500 of four
controllers thrown and answered by one advice, `AuthControllerTest` born, the handler signature decided by a measured failure
("Could not resolve parameter [1]"); `0168593` = `C3`, the two upload refusals say the user's own S1 / T1 with the title kept;
`03d1fd6` = `C4`, the note-delete swallow gone, so a storage failure can no longer be answered as absence; `9fc4b12` = `C5`, the
folder swallow gone the same way; `87618dd` = `C6`, the download catch gone - an absent row throws 404 with "File not found or has
been deleted." kept verbatim, a storage failure answers 500. The rung's detail is `P5-LOG.md` **sec 4e**, its status rows are in
**sec 1**, its live facts are **sec 0g**.

**NOT ONE BYTE OF IT IS LIVE.** Backend pid **3736** (`CreationDate 24/10/2026 14:17:31`) has NOT been restarted: it answers with the
classes it loaded before `ApiProblemAdvice` existed. postgres 7460 - minio 3916 - keycloak 17300 - backend 3736 - `:8080` foreign
22804 untouched (G3). **vite moved 21552 -> 22496** between this turn's two stack readings - the user's own dev server, not this
writing's doing. `logs/backend.log` **43 365 B**, last written 2026-10-25 08:27:17 - unchanged before and after this turn's read-only
probes, so those probes added 0 bytes to it. Every test number below is a HARNESS number.

**GATES re-taken by this writing with NO pipes** - five frontend gates `FROM frontend/notenode-app` plus gate 6 (`logs/p5_f708b..g`
and the collected `logs/p5_f708l`, before `C6`; `logs/p5_f713b..g`, after it): **0 / 0 / 0 / 0 / 0** = **30 test files / 557 frontend
tests**, lint output **39 B** = the npm header only, and gate 6 `./mvnw -o test` (JAVA_HOME exported, NO `clean`) **exit 0**, which is
**65 tests** before `C6` and **67** after it, in 4 / 16 / 17 / 10 / 6 / 14. **The FRONTEND suite did not move at all in this rung -
30 files / 557 tests, exactly as it stood at the close of `P5.12`.** The backend suite across the rung: **55 -> 57 -> 62 -> 62 -> 63
-> 65 -> 67** (read off the saved runs `logs/p5_f652`, `logs/p5_f673`, `logs/p5_f679b` / `logs/p5_f685`, `logs/p5_f693`,
`logs/p5_f701`, `logs/p5_f709b` - and one of those is a run that RECOMPILED rather than saying "Nothing to compile", named in
`P5-LOG.md` sec 0g rather than smoothed). The dist tip, read FROM `frontend/notenode-app`, is **UNCHANGED** at
`0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c`, 7 assets, 1 315 940 B, manifest 7/7 OK with `sha256sum -c` FROM
the directory holding `dist/`, and the manifests taken before and after `C6` differ by **0 BYTES**
(`logs/p5_f714c_postc6_manifest_compare.txt`) - so no commit of this rung claims a chain link or owes an A/B (G44 / G42 / G51).

**THE RUNG'S PAIR READ of 2026-10-25** (full reading `logs/p5_f719a_pairread_record_20261025.txt`, summary in `P5-LOG.md` sec 4e-7):
read-only, **NO `--save`**, no baseline file, `docs/baseline` still **159** tracked files. The token was expired (1 344 B written
2026-10-24 20:19:58, `expires_in 300`) and a fresh one was minted with recipe E.3 - a live credential request to Keycloak on `:8081`,
1 344 B after the mint, never printed. Shapes half: `git diff --no-index` against the rung's committed pair
`docs/baseline/auth-shapes-20261024-p5.12.txt` answers exit 1 with THREE hunks; the probe lines alone answer exit 1 with **TWO**.
**`/check-auth` (401 / 52 B / `d2e8196e8cd1a875`) and `/attachments/download/0000...0000` (404 / 35 B / `cd7c75629e13e4ff`) - the two
lines this rung is ruled to move once the process is restarted - read UNMOVED, and NO move is claimed.** Two lines DID move and both
are proved as already-recorded data off SAVED bodies, never off a probe line: `/attachments/list` 916 -> 1 652 B /
`dfb908da0492237d` (byte-identical to the body `P5-LOG.md` sec 4d-8 saved on 2026-10-24, its own diff 0 BYTES) and `/notes/sorted`
2 358 B / `e9b8c6063fa670e6` -> 2 611 B / `6b04dbdd00044155`, **10 rows both sides with ONE row replaced and none added or removed** -
the note titled "test" (`1f5c5d2c-2814-4b88-bb3c-e33fc4fe255c`) carries two more attachment links than it did. The notes side that
sec 4d-8 left unmeasured is measured now: `/notes/sorted` moved, and `/notenodes/active` (970 B / `9f4bc70fca0b73d0`),
`/notes/parent/c0b38e2c...` (611 B / `24c27c4a4a2e5aec`) and the protected `/notesHistory/dba2c8c7...` (963 B / `3333fe863490ae5d`)
did not. The anonymous half: 11 `METHOD PATH STATUS` lines both sides, exit 0, ZERO hunks, eleven `401` both sides.

**WHAT THE RUNG CHANGED IN THE CLIENT'S EYES - once a restart makes it real.** A validation 400 now says WHY (the field reasons in
`detail` plus an `errors` array). The two upload refusals say the user's sentences with `title` "Upload refused". The 401 / 404 / 400
/ 409 of four controllers are one RFC-9457 shape with the old sentences kept verbatim in `detail`. A storage failure is a 500 and not
a 404 on three paths - note delete, node delete, download. And **the rung's ONE new client sentence is "Download failed: " plus the
exception's own message: this writing's wording choice, not a ruling, replaceable by one word from the user.** What this rung does NOT
change: the 200 bodies, the container's own two 413 shapes, and anything the user has not ruled.

**WHAT `P5.9` OWES, in the order it will be asked - each ask written into a `logs/` file BEFORE it is put, each answer saved verbatim:
(1)** the word to RESTART the backend (told first, never with `./mvnw clean`, because 3736 serves out of `backend/target/`) - the only
thing that makes any of the above live; **(2)** the word to re-send the `1100MB` / `1105MB` oversize probes, a real upload, the only way
to find out whether an advice is reached at all for a container refusal; **(3)** whether the rung gets its own SAVED pair commit (the
same question in `P5.12` was answered `leave it`; nobody has answered it for `P5.9`); **(4)** the browser half - what the SPA shows now
that refusals arrive as `ProblemDetail` (it reads NO error body anywhere in its non-test source today) and the 409 on
`DELETE /notenodes/{id}` as the browser really sees it, owed since 2026-10-23. Browser evidence is the user's, never this writing's
(G46). **Then this writing stops and asks one thing at a time.**

**STILL NAMED, STILL NOT FIXED** (each one a ruling somebody else owns): the rename swallow on both ends (service answers null, "not
found or could not be updated"); `MinioService.fileExists` (dead, zero callers, ruled untouched); the duplicate attachment lookup whose
answer `C6` moves to 500; the 500 choice for a storage failure; "Download failed: " as wording; the ~2 GB of temp disk a REFUSED 1 GB
upload costs; the `file.getSize()` DISAGREE question; whether the slow ~500 MB upload is a candidate, a rung or nothing; whether the 4
pre-existing attachments still download; `P5.8` item 8's exact History date-cell text; `content`'s maximum; finding `F8`; the eleven
standing asks of `logs/p5_f69_ask_followup.txt`; `P5.2` `D6`, `P5.3`'s never-asked purge schedule, `P6`'s Bearer dependency inside
`P5.1`; and why the base class's handlers get `HttpHeaders` / `HttpStatusCode` and this subclass's do not - measured, never explained.
**The adopted 13-position order in sec C below puts `P5.10` next, and that order stands until the USER re-rules it. Anything opened
starts as a measurement, not a fix. NO tag, NO merge, NO push, NO install, NO SQL, NO upload, NO DELETE, NO `clean`, NO restart and NO
browser check were done by this writing (G1-G61 stands, no gotcha issued).**

**SELF-CONTEXT BLOCK - THE SIXTH, RE-TAKEN 2026-10-24 IN PLACE, ON THE TREE `90c6cd2` (rung `P5.12` CLOSED 24/10/2026
21:14 ON THE USER'S OWN WORD `3`: its three commits and its first pair landed, THE RESTART IS DONE on the user's own word, ITS
LIVE UPLOAD CHECKS ANSWERED, ITS BROWSER HALF ANSWERED AS A BATCH THE USER THEN CORRECTED THEMSELVES, ITS ATTACHMENTS DATA
MOVED BY THE USER'S OWN WALK, AND ITS CLOSE ROW AND SEC 4d-9 ARE IN [`P5-LOG.md`](P5-LOG.md)). ~~THIS IS THE LIVE BLOCK.~~ **NO
LONGER THE LIVE ONE, as of 2026-10-25 - the SEVENTH block above it is (G40 / G50). EVERY number below is the number of `90c6cd2`
(357 tracked files, rev-lists 199 / 80 / 48, `1f59048..HEAD` 23, `master..HEAD` 39, gate 6 = 55) and is NOT the number of this tree;
this block knows NOTHING about rung `P5.9`, which is why the block above it exists.**
Everything in it was re-taken, none of it inherited (G40), and the
tree numbers below were measured ON `90c6cd2` - the commit THIS close lands AFTER - in
`logs/p5_f605b_state_after_commit.txt` (24/10/2026 21:01:08 - 21:01:17, `git status --porcelain` answering **0 lines** with its
own file holding 0 BYTES), the commit's own readings in `logs/p5_f605j_commit_numstat_read.txt` (21:01:25 - 21:01:26) and the
stack / temp / scratch re-take in `logs/p5_f605k_stack_and_tmp_after_commit.txt` (raw outputs 21:01:37):
`git ls-files` **357**, `docs/baseline` **159** tracked files, rev-lists `v0.2.1` / `v0.3.0-frontend-split` /
`v0.3.1-typescript7-strict` ..HEAD = **199 / 80 / 48**, `1f59048..HEAD` **23**, `git tag -l` **12**
(`v0.3.0-frontend-split` still on commit `bb0e4c3cbcf67b8079b12d56a2f25f061c658130`, `v0.3.1-typescript7-strict` still on
`81c5abbe9277f91d3054b08f4aa3dd6e62b6c534`, NEITHER moved - read with `git rev-list -n 1`, which answers the COMMIT and not
the tag object), `git remote -v` **0 lines**, `master..HEAD` **39**, `HEAD..master` **0**. NOTHING MERGED, NOTHING PUSHED,
NO TAG MOVED (G25). **THE STALE-BY-ITS-OWN-COMMIT TRAP, NAMED AGAIN (G40 - this phase's own count of these namings is kept in
`P5-LOG.md` sec 0f, where it is a SEVENTEENTH naming, and `P5-LOG.md` wins): the commit carrying this re-take
adds NO tracked file and moves `v0.2.1..HEAD`, `v0.3.0-frontend-split..HEAD`, `v0.3.1-typescript7-strict..HEAD`,
`1f59048..HEAD` and `master..HEAD` by exactly ONE each while leaving `git ls-files` **357** and `docs/baseline` **159**
where they are; its own post-commit re-take is MEASURED straight after it lands, in its own `logs/` reading, and is NOT
predicted here.** **AND A SECOND TRAP THIS BLOCK USED TO WALK INTO IS NAMED WITH IT (G40): a sentence about a MEASURED
NUMBER moves the number it quotes only if the number is re-taken - the attachments side moved under this phase's feet
(916 B / 4 rows -> 1652 B / 7 rows) and a block that keeps quoting the old one is stale by fact, not by commit. Every
attachments number in THIS block was re-taken at 20:20:31 from one read-only `GET`.** If this file and
[`P5-LOG.md`](P5-LOG.md) ever disagree, `P5-LOG.md` wins and this block is re-taken.**

WHAT IS TRUE NOW, in short: rungs `P5.0`, `P5.8` and `P5.14` are CLOSED (`P5-LOG.md` sec 1, sec 4b, sec 4c) and so are the
candidates the user closed by their own words - `D-30` closed, `D-31` / `F10` answered **`D` - nothing is done**, `F11` ruled,
left PINED, no rung (`P5-LOG.md` sec 3d). ~~**`P5.12` (Upload hardening) IS OPENED and is NOT closed**~~ **BEHIND THE FACTS
and MARKED, not retyped (G40 / G50): `P5.12` IS CLOSED - 24/10/2026 21:14, on the user's own word `3` (asked FIRST in
`logs/p5_f607_ask_close_meaning.txt`, answered VERBATIM in `logs/p5_f607_answer_close_3_verbatim.txt`); its close row is the
LAST row of `P5-LOG.md` sec 1, the close itself is `P5-LOG.md` sec 4d-9 and the live facts at it are sec 0f. The close records
that the RUNG is DONE AS RULED and says plainly WHICH LEFTOVERS STAY OPEN - they are listed at the end of sec 4d-9 and they
are NOT folded into any rung. Everything the sentences below say about WHAT THAT RUNG DID stands as measured: four commits
are landed -** `0d42dd4` commit A the refactor ALONE (read the upload ONCE into a temp file, hash it on the way, store FROM it),
`a7f3668` commit B THE FIX ALONE (the app's own `1000MB` cap refused with a **413 decided mid-stream on the bytes actually
read**, a **415 decided on the DECLARED type before a byte is read**, the container guards at `1100MB` / `1105MB` sitting
ABOVE the app's cap because they must, `README.md` re-pointed in the same commit), `9d45982` the rung's PERMANENT mocked test
(13 tests, **backend suite 42 -> 55**, its first run RED with two `ClosedChannelException` errors and that finding kept) and
`0c3acae` the rung's FIRST capture pair (both halves `git diff --no-index` exit 1 with ONE hunk, the header line only -
nothing moved, so NOTHING in it is DATA). Gates `0 / 0 / 0 / 0 / 0` with NO pipes plus gate 6 `./mvnw -o test` exit 0 = **55**
tests, BUILD SUCCESS, on both sides of the last two commits; the dist tip is UNCHANGED at
`0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c` (7 assets, manifest 7/7 OK), so NONE of those four
commits claims a chain link or an A/B (G44 / G42 / G51). ~~**Backend 30112 has NOT been restarted** (booted 23/10/2026 20:50:23,
still reads the 256 MB it booted with, so NOT one of commit B's numbers is live)~~ - **BEHIND THE FACTS and MARKED, not
retyped (G40 / G50): THE RESTART HAPPENED**, at the rung's END, in its own turn, on the user's own word `"Just restart the
backend"` (quoted in `logs/p5_f541`), told first, with NO `clean` run anywhere in it: `scripts/stack.sh stop backend` took
**30112** down behind its own name guard (the pid on 8085 checked to be `java.exe` first, G3),
`./mvnw -o -DskipTests test-compile` answered exit 0 with **"Nothing to compile - all classes are up to date"** on BOTH
compile and testCompile with **31** `.class` newer than the newest main source and **0** older (`logs/p5_f542`,
`logs/p5_f542b`, `logs/p5_f543`), and `scripts/stack.sh start backend` gave **3736** (`java.exe`,
`CreationDate 24/10/2026 14:17:31`, "Started CoreApplication in 4.342 seconds", profile `dev`, Tomcat 8085; `logs/p5_f544`,
`logs/p5_f545`, `logs/p5_f546` - that file keeping its own WQL quote slip and the re-take that fixed it). **THE NEW PROCESS
WAS PROVEN TO CARRY THE RUNG BEFORE ONE REQUEST WAS SENT AT IT**: `backend/target/classes/application.yaml` read at line 33
`1100MB`, line 34 `1105MB`, line 39 `location: ${NOTENODE_UPLOAD_TEMP_DIR:${java.io.tmpdir}}`, line 97 `1000MB`; the
process runs off `target/classes`; **ZERO** env knobs set, **ZERO** `-D` overrides in the forked command line and **0**
overrides counted in `application-dev.yaml` (counts only, contents never printed - credentials); `javap` answering the 413
body constant 1, the 415 body constant 1, the fields `uploadTempDir` + `uploadMaxFileSize` and `getInputStream` **count 1** -
commit A's single read visible in the bytecode of the shipped process (`logs/p5_f547`, `logs/p5_f548`, `logs/p5_f549`).
**THE LIVE UPLOAD CHECKS WERE RUN AND ANSWERED** (`P5-LOG.md` sec 4d-6; asked in `logs/p5_f551`): **L1** a declared
`application/x-msdownload` AND a part declaring NO type each answer `415` / `text/plain;charset=UTF-8` / **46 B**, body
VERBATIM `Upload refused: this file type is not accepted`, 0 temp files after (`logs/p5_f554`). **L2** a body of
1 048 576 001 B (the app's own cap +1, built sparse: apparent that size, **0** blocks used) answers a CLEAN `413` /
`text/plain;charset=UTF-8` / **64 B**, body VERBATIM `Upload refused: the file is larger than the maximum allowed size`
(`size_upload 1 048 576 210`, 11.952 s) - so the question 4d used to carry, mid-stream refusal or broken connection
(Tomcat `max-swallow-size`), is CLOSED as a 413 (`logs/p5_f556c`; its failed first take is kept in `logs/p5_f556` /
`logs/p5_f556b`: `curl` exit 26, `http_code 000`, `size_upload 0`, no backend log line, nothing leaving the machine, and
the MSYS-style path proved to be the fault because the same request with a WINDOWS-style path answered `415`). **L3**
1 153 433 601 B with an ACCEPTED declared type answers `413` with **NO content type and a 0-byte body**
(`size_upload 1 153 433 806`, 4.670 s), while TWO parts of 590 000 000 B each - 1 180 000 000 B, EACH part under the file
cap, so only the envelope can refuse - answer `413` with `text/html;charset=utf-8` and **Tomcat's 447 B "HTTP Status 413 -
Payload Too Large" page** (`size_upload 327 680`, 0.011 s) (`logs/p5_f557`). **WHO MAPS a container refusal to 413 was
re-measured, not inherited:** the landed claim that this stack names NO handling of `MaxUploadSizeExceededException` STANDS
(`logs/p5_f558`, its own claim re-checked in `logs/p5_f558_who_maps_it_to_413_a_landed_claim_CHECKED.txt`, `grep -c` with
its own exit 1), and the 413 arrives anyway because the exception IMPLEMENTS `ErrorResponse` and
`DefaultHandlerExceptionResolver.doResolveException` dispatches `instanceof ErrorResponse` into the generic
`handleErrorResponse` (`logs/p5_f558b`). **NOT DETERMINED, and said as that: WHY one of those answers has an EMPTY body and
the other carries Tomcat's HTML** - the shape `P5.9` must fold, measured twice and explained zero times. **THE TEMP AREA IS
WITNESSED NOW, not read off a yaml** (`logs/p5_f559`, 54 samples, all 54 non-empty): Boot's spool
`upload_ab530572_4976_4452_9b0e_067af206f6ae_00000005.tmp` grows to the WHOLE 1 048 576 001 B, THEN commit A's own
`notenode-upload-16674223419820922961.part` grows 9 601 024 B -> 1 048 395 776 B, both in the ONE area `location` names and
both gone after the refusal - so with `file-size-threshold: 10MB` ONE refused 1 GB upload costs its whole 1 GB of spool PLUS
commit A's own buffer, about **2 GB of temp disk to store nothing**. Nothing was ruled or changed about that; it is on the
record so the next ruling on `P5.12` / `P5.9` is not made blind. ~~**NO DATA MOVED, PROVED off saved bodies and never off a
probe line:** ten upload POSTs were attempted, THREE never left the machine, seven were answered (three `415`, four `413`),
**ZERO succeeded**, and `/attachments/list` answers 200 / **916 B / `72378ef136a926df`** / 4 rows at EVERY point of the run
(`logs/p5_f553`, `logs/p5_f556_list_after413.json`, `logs/p5_f557_list_after_l3.json`, `logs/p5_f559`, `logs/p5_f560`, and
again in `logs/p5_f573_live_vs_pair_shapes_compare.txt`: 33 probe lines both sides, `git diff --no-index` **exit 0, ZERO
hunks**).~~ **THAT WAS THE REFUSAL RUN, IT STANDS AS IT WAS MEASURED, AND IT IS NOW BEHIND THE FACTS - MARKED, NOT RETYPED
(G40 / G50): THE USER'S OWN BROWSER WALK OF 2026-10-24 MOVED THE DATA. Three uploads SUCCEEDED (a 1 MB image, a 50 MB video,
a ~500 MB file) and `/attachments/list` now answers 200 / 1652 B / `dfb908da0492237d` / 7 rows - three rows ADDED, none
removed - PROVED off saved bodies and off their arithmetic, not off a probe line: the pair's own saved body, the body saved
before any POST and the body saved after the L3 refusal all re-hash to `72378ef136a926df` at 916 B and 4 rows (each pair
`git diff --no-index` exit 0), 4 rows summing 911 B + 3 commas + 2 brackets = 916, 7 rows summing 1644 B + 6 commas + 2
brackets = 1652, and the row diff is ONE hunk with 3 added lines and ZERO removed (`logs/p5_f602d_attachments_list_now.json`,
`logs/p5_f602e_list_get.txt`, `logs/p5_f602i_move_proved_retaken.txt`). THE BROKEN FIRST TAKE OF THAT PROOF IS KEPT
(`logs/p5_f602g_move_proved_off_saved_bodies.txt`, a `jq` filter spacing fault, SIGSEGV exit 139, named in
`logs/p5_f602h_jq_filter_spacing_named.txt`) - G36 / G50. Full reading in `P5-LOG.md` sec 4d-8.** **THE PHASE'S STANDING SENTENCE "every call against the running stack was a GET" IS BEHIND THE FACTS from
2026-10-24 14:26 and is MARKED here, not retyped (G40 / G50).** Gates re-taken on `cc06229` with NO pipes: **0 / 0 / 0 / 0 /
0** = **30 test files / 557 tests** (lint output 39 B = the npm header only; `logs/p5_f576`..`logs/p5_f580`, collected
`logs/p5_f584_gatefamily_now.txt`) plus gate 6 `./mvnw -o test` exit 0 = **55** tests in 13 / 14 / 9 / 5 / 14, BUILD
SUCCESS, "Nothing to compile - all classes are up to date" on BOTH compile and testCompile (`logs/p5_f583_gate6_now.txt`);
the dist tip re-taken with NO PIPES from `frontend/notenode-app` after this writing's own build is UNCHANGED at
`0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c`, 7 assets, manifest `logs/dist_manifest_p5_f582_now.txt`
re-checked **7/7 OK** with `sha256sum -c` FROM the directory holding `dist/` and **IDENTICAL** to
`logs/dist_manifest_p5_f531_postpair.txt` (`git diff --no-index` exit 0, ZERO hunks) - `logs/p5_f582_disttip_now.txt`, whose
broken first take `logs/p5_f581` is kept and names its own bad `sed` there (G36 / G50) - so this record claims **NO chain
link and owes NO A/B** (G44 / G42 / G51). **AND THAT FAMILY IS NOW TWO COMMITS BEHIND the tree it is quoted on: it was taken
on `cc06229`; the family the CLOSE row quotes is the one measured on `c697dd8` (`logs/p5_f588_tc.txt` .. `logs/p5_f592_test.txt`,
counts `logs/p5_f592b_test_counts.txt`, collected `logs/p5_f594d_gatefamily_after_docs.txt`, gate 6
`logs/p5_f593c_gate6_after_docs.txt` + `logs/p5_f593d_gate6_counts.txt`), NO code has landed since `9d45982` so that family is
stale by COUNT and not by content, and NO gate was re-run and NO build was run in the closing turn - said plainly in
`P5-LOG.md` sec 0f rather than dressed up as fresh (G40).** `:8080` is still held by foreign pid 22804 and was never touched, and
~~`logs/p5_f405_browser_ask_p512.txt` - the rung's browser ask, written BEFORE any of its code - is **still unanswered**.~~
**BEHIND THE FACTS and MARKED, not retyped (G40 / G50): IT IS ANSWERED, as ONE batch of two messages, THE SECOND CORRECTING
THE FIRST - "Silent no error for zip and files above 1GB. Zip no error message shown. 300 to 500 MB file stuck in the
frontend. Upload with success for 50 MB video and 1MB image." then "The 500 MB upload succeeded actually it was super
slow..." then, at 20:36, "1. super slow, nothing on the screen it was just having a forbidden icon the time of the upload and
nothing in the console. 2. Keep. 3. leave it." (verbatim in `logs/p5_f601_answer_p512_browser_walk_verbatim.txt` and
`logs/p5_f603_answers_batch_verbatim.txt`). THE 'stuck' WORDING IS RETIRED BY THE USER'S OWN CORRECTION and appears now only
struck and marked; WHAT THE BATCH DOES NOT ANSWER is listed at the end of `P5-LOG.md` sec 4d-8.**
THE FULL DETAIL, including the rulings and what they overruled, is `P5-LOG.md` **sec 0d, sec 0e, sec 0f, sec 1's 2026-10-24
rows INCLUDING the rung's CLOSE row, and sec 4d-1..4d-9**.

**WHAT THE BLOCK BELOW DOES NOT KNOW (it is a 2026-10-23 record, kept and marked, G36 / G50):** it does not know the green
light, the browser ask, the `B` ruling and its blocker, the `C` ruling, the probe that `C` does not remove the hazard, the
re-ruling to `A`, commit A `0d42dd4`, the temp-dir knob and the ONE-temp-area consequence, the four measurements that killed
the advice options, the `OPTION 2` ruling, `max-request-size` moving with `max-file-size`, the answers of ask `p5_f455`,
commit B `a7f3668` with the `1000MB` / `1100MB` / `1105MB` numbers, the mocked test `9d45982`, the suite moving 42 -> 55, the
`ClosedChannelException` finding, the pair `0c3acae`, **the RESTART (`logs/p5_f541` quoting `"Just restart the backend"`,
30112 -> 3736, 24/10/2026 14:17:31, no `clean`), the four LIVE upload answers with their bodies and byte counts
(`logs/p5_f554`, `logs/p5_f556c`, `logs/p5_f557`), the re-measured fact that this stack still maps NOTHING by name to
`MaxUploadSizeExceededException` while `ErrorResponse` -> `handleErrorResponse` answers the 413 anyway (`logs/p5_f558b`),
the ONE-temp-area WITNESS and the ~2 GB of temp disk one refused 1 GB upload costs (`logs/p5_f559`), the ten POSTs with
zero successes and `/attachments/list` unmoved at every point (`logs/p5_f553`..`logs/p5_f560`, `logs/p5_f573`), or** that
the gate family is now `0 / 0 / 0 / 0 / 0` + gate 6 = **55**. **AND IT DOES NOT KNOW THE LAST DAY OF THE RUNG EITHER
(G36 / G50): not the user's browser batch and their own correction of it, not the three SUCCEEDED uploads and ask item L4
answered in fact, not the console silence and the forbidden cursor, not `/attachments/list` at 1652 B /
`dfb908da0492237d` / 7 rows and the three attachments the walk stored, not the three completed-upload timings (0.066 s /
0.568 s / 5.963 s of the backend's own storage step), not the completed upload leaving the temp area EMPTY (the spool
question closed by measurement, not by asking), not `Keep` and not `leave it` (`logs/p5_f601_answer_p512_browser_walk_verbatim.txt`,
`logs/p5_f603_answers_batch_verbatim.txt`, `P5-LOG.md` sec 4d-8).** **AND IT DOES NOT KNOW THE CLOSE EITHER, named as the same
kind of hole (G36 / G50): rung `P5.12` CLOSED 24/10/2026 21:14 on the user's own word `3`, its CLOSE row in `P5-LOG.md` sec 1,
sec 4d-9 telling the close and sec 0f carrying the live facts at it.**
Its tree numbers (`354` tracked files, rev-lists `190 / 71 / 39`, `1f59048..HEAD` `14`, `master..HEAD` `30`) and its
"gate 6 = **42** tests" are the numbers of the tree THAT writing stood on (G40) and are NOT the numbers of this one.

**WHAT IS LEFT, in order, as of this block:** (1) **DONE in this same docs work:** `P5-LOG.md` sec 0d, its NEW sec 1 row for
the restart and the live checks, its new sec 4d-6, sec 4d-7 with its two behind-the-facts bullets STRUCK THROUGH and MARKED
rather than retyped, its 4d-5 pointer to the no-`--save` re-take, sec 2c's newest dist reading - and this re-take of the
block, in place. **THAT LIST IS THE FOURTH VERSION'S, IT STANDS AS IT WAS WRITTEN, AND IT IS MARKED AS BEHIND THIS VERSION
(G40 / G50): what THIS docs work adds is `P5-LOG.md` NEW sec 0e, its NEW sec 1 row for the browser batch AND the data that
walk moved, its NEW sec 4d-8, four of sec 4d-7's bullets STRUCK THROUGH AND MARKED - and this FIFTH re-take of this block,
in place. **AND THAT FIFTH-WRITE SENTENCE IS ITSELF NOW BEHIND THE FACTS, MARKED AND NOT RETYPED (G40 / G50): the CLOSE of the
rung added `P5-LOG.md` NEW sec 0f, its NEW CLOSE row as the LAST row of sec 1 and NEW sec 4d-9, `P5-LOG.md` sec 4d's heading and
4d-7's open-status bullet STRUCK THROUGH AND MARKED, and this SIXTH in-place re-take of this block - see item (6) at the end of
this list.** (2) **THE ANSWERS to `logs/p5_f405_browser_ask_p512.txt`** - ~~Group A walkable now as the baseline, Group
B only after the restart~~ **BEHIND THE FACTS, MARKED not retyped (G40 / G50): Group B IS NOW THE WALKABLE HALF, and Group
A3's BEFORE reading is GONE.** The process that carried the `256MB` cap (30112) no longer exists; the cap live in 3736 is
`1000MB`, so a 300-500 MB file now SUCCEEDS and A3 as written measures nothing new. The refusal walk that exists to be
walked is the over-1 GB one Group B already names, and the `before` half of that comparison now stands on the mocked test
(`9d45982`) and on the record of what 30112 was booted with - walking a real `before` would mean a SECOND restart onto an
OLDER tree, which is a word only the user can give. The user's half only, as ever (G46), and the re-ask - Group B spelled as the
walkable half, Group A3 named as NO LONGER a `before` reading - is written into `logs/p5_f595_browser_ask_p512_reask.txt`
BEFORE it is put, as the rule requires. **AND EVEN THAT IS NOW BEHIND THE FACTS, MARKED not retyped (G40 / G50): THE BROWSER
HALF IS ANSWERED - as one batch of two messages on 2026-10-24, the second correcting the first, and a third answer at 20:36
naming what the screen showed (nothing but a forbidden cursor) and what the console showed (nothing). The ask
`logs/p5_f603_ask_p512_slowness_and_console.txt` is the one that got those words, and the residues it did NOT clear are
named at the end of `P5-LOG.md` sec 4d-8 - the retried-file question, a duration in seconds, and whether a console line
exists for the two refusals.** (3) ~~**THE RESTART at the rung's END, on the user's word only**, told first, NO
`./mvnw clean`, a `JSESSIONID` dying with the process~~ - **CLOSED 2026-10-24 14:16-14:17, on the user's own word**
(`logs/p5_f541`, 30112 -> 3736, no `clean`, every `JSESSIONID` the SPA held dying with 30112); what that rule still binds is
the SHAPE of a FUTURE restart, not this one. (4) ~~**AFTER the restart only:** the live oversize upload check, the live 415,
and the container guard at `1100MB` / `1105MB` - all still unmeasured~~ - **ALL THREE MEASURED against 3736** (`logs/p5_f554`,
`logs/p5_f556c`, `logs/p5_f557`, read in `P5-LOG.md` sec 4d-6); ~~plus whether the pair is RE-TAKEN against the restarted
process the way `P5.14` did with `205a41d`~~ - that call is still open and stands now in item (5). What is LEFT of item 4 is
narrower and is named, not smoothed: ~~**(a)** ask item **L4 - does ONE upload SUCCEED end to end on the live process** - NOT
run, still the user's call and the user's write, re-asked in `logs/p5_f596_ask_p512_L4_one_successful_upload.txt`; **(b)** what
the BROWSER shows for each of those refusals (Group A1-A6 and
Group B1-B5);~~ **BOTH ARE ANSWERED NOW AND ARE MARKED, not retyped (G40 / G50): (a) L4 is ANSWERED IN FACT BY THE USER'S OWN
HAND - three uploads SUCCEEDED, 1 MB / 50 MB / ~500 MB, the first live successes this phase has - and the OTHER HALF of that
ask is answered too, `Keep`: the new attachments stay and NO delete is authorised; (b) the refusals show NOTHING in the SPA,
and the slow success showed NOTHING but a forbidden cursor and left the console empty (`logs/p5_f603_answers_batch_verbatim.txt`,
`P5-LOG.md` sec 4d-8). What is left of item 4 is (c) and (d) below, plus the named residues of 4d-8.** **(c)** why the 1100MB refusal has an EMPTY body while the 1105MB envelope refusal carries Tomcat's HTML;
**(d)** whether the ~2 GB of temp disk one refused 1 GB upload costs is a thing to fix or a thing to accept - **now with a
MEASURED HALF (sec 4d-8): the ~2 GB belongs to a REFUSAL; a COMPLETED upload leaves the temp area EMPTY (0 `upload_*`, 0
`notenode-upload-*`, 0 `junit-*` counted at 20:16, 20:23 and 20:40, the 530 875 506 B spool gone with `ls` exit 2), and the
slowness of that completion is ASKED and ANSWERED as an experience, not diagnosed.** (5) The things
that are STILL THE USER'S TO GIVE and this writing will not answer: the `P5.14` 409 status line and body VERBATIM, `P5.8`
item 8's exact History date-cell text, `content`'s maximum, finding `F8`'s lying comment in
`frontend/notenode-app/src/api/endpoints/nodeService.ts`, the eleven standing asks of `logs/p5_f69_ask_followup.txt`, the
`file.getSize()` DISAGREE question raised by `9d45982` and answered by nobody, whether ask `logs/p5_f551` gets its answers
re-asked and SAVED the way every other ask of this phase was saved, ~~and **whether the rung's pair is RE-TAKEN against
backend 3736 AND COMMITTED as its own `test(baseline)` commit the way `P5.8` did `86dab44` and `P5.14` did `205a41d`** -
this writing re-took the same 11 probes with NO `--save`, wrote NO baseline file and committed NOTHING, so `docs/baseline`
is still **159** tracked files, and that is the user's call (asked in
`logs/p5_f597_ask_p512_pair_retake_against_3736.txt`).)~~ **AND THAT ONE IS ANSWERED, MARKED not retyped (G40 / G50): it was
re-asked in `logs/p5_f603c_ask_p512_f597_pair_retake_reask_data_now.txt`, now that a re-take MOVES PROBES and would be DATA,
and the user's word is `leave it`. NO re-take, NO new baseline file, NO `test(baseline)` commit; `0c3acae` stands as the
rung's pair, `docs/baseline` is still **159** tracked files, and the pair's own limit is written twice over now - it reflects
the OLD process 30112 AND it sits behind the live attachment data (1652 B / `dfb908da0492237d` / 7 rows against the 916 B /
`72378ef136a926df` / 4 rows it records). STILL UNANSWERED, unchanged: `P5.14`'s 409 body, `P5.8` item 8's date-cell text,
`content`'s maximum, `F8`, the eleven standing asks, the `file.getSize()` DISAGREE question, whether `logs/p5_f551` gets its
answers re-asked and SAVED, and whether the slowness of a ~500 MB success is a candidate, a rung or nothing - the user's
ruling alone.** (6) **DONE by THIS re-take:** rung `P5.12` is CLOSED on the user's own word - `P5-LOG.md` NEW sec 0f, its NEW
CLOSE row as the last row of sec 1, NEW sec 4d-9, `P5-LOG.md` sec 4d's heading and its 4d-7 open-status bullet STRUCK THROUGH
AND MARKED rather than retyped, and this SIXTH in-place re-take of this block. **AND THEN THIS SESSION STOPS, because that is
what the `3` said: "row it CLOSED, commit it, then stop".** NOTHING is opened by this writing in the closing turn: no new rung,
no new candidate, no new ask, no pair, no baseline file, no gate run, no build, no restart, no `clean`, no tag, no merge, no
push, no SQL, no upload, no DELETE. What is LEFT for a later session, whenever the user chooses to open it, is exactly the list
at the end of `P5-LOG.md` sec 4d-9 plus the pile `P5.9` must fold (a 413 with NO body at `1100MB`+, a 413 with Tomcat's 447 B
HTML at the `1105MB` envelope, the `P5.8` 400 with no content type and a 0-byte body, and `P5.14`'s 409 nobody has quoted) - and
the phase's own standing rule for any of them: it STARTS as a measurement, not a fix.**

---

**SELF-CONTEXT BLOCK - the whole state of P5 in plain language, for a session that has read nothing else. **SUPERSEDED BY
THE BLOCK ABOVE AND KEPT AS WHAT WAS KNOWN ON 2026-10-23 (G36 / G50 - marked, not deleted; every number in it is the number
of the tree it was written on, G40).** RE-TAKEN
2026-10-23 A SECOND TIME, after `531f062` (the `P5.14` close row) AND after the THIRD ANSWER BATCH of the same day
(`P5-LOG.md` **sec 3d**, verbatim `logs/p5_f387_answers_20261023c.txt`): that batch CLOSES candidate `D-30`, answers
`D-31` / `F10` with **`D` - nothing is done**, rules on `F11` and then leaves it **PINED with no rung**, and answers all
three asks of rung `P5.12` (1 GB / 413 + 415 / mirror the SPA's `accept` list) - while starting NOTHING. The tree numbers
in DONE item 1 are the ones measured on `ecc77b4` (`logs/p5_f373_state_post_paircommit.txt`) and re-taken after `531f062`
(`logs/p5_f377_state_post_close_docs.txt`: porcelain 0 lines, `git ls-files` 354, rev-lists **191 / 72 / 40**,
`1f59048..HEAD` 15, 12 tags, remote 0 lines, `master..HEAD` 31, `HEAD..master` 0), NOT copied from the block below or from
the block above it; the state THIS writing leaves behind is measured in `logs/p5_f388_state_after_answers_batch.txt` and it
is TWO MODIFIED, UNCOMMITTED docs paths and nothing else. THE LONG VERSION OF THE SAME STATE IS THE `RESUME-HERE` BLOCK
THAT FOLLOWS (it is the state as of the `P5.14` restart, and MORE of its sentences are now behind the facts - the browser
answer, the post-walk pair, the rung's close row, the pair's live re-take, and the four answers of sec 3d), and the full
record of every rung is `P5-LOG.md`. If these files ever disagree, `P5-LOG.md` wins and this block is re-taken.**

DONE (past tense, evidence in `P5-LOG.md` and in `logs/`):
1. Branch `p5/data-api-correctness`. `master` untouched, nothing merged, nothing pushed, no tag moved: `git ls-files`
   **354** (352 + the two capture files `ecc77b4` adds), rev-lists **190 / 71 / 39**, `1f59048..HEAD` **14**, 12 tags
   (`v0.3.0-frontend-split` still on `bb0e4c3`, `v0.3.1-typescript7-strict` still on `81c5abb`, neither moved), no remote,
   `master..HEAD` **30**, `HEAD..master` 0. **`git status --porcelain` answers 0 lines.** These are the numbers measured
   on `ecc77b4` BEFORE the docs commit that carries this block; that docs commit adds no tracked file and moves each
   rev-list by exactly one (G40, tenth time round), and its own re-take is measured after it lands, never predicted here.
2. Rung `P5.0` (`D-28` previous-day date bug, `D-29` dead function) - closed.
3. Rung `P5.8` (blank / over-long title answers 400 in the code and in the running backend, SPA stops at 255,
   backend's first tests) - closed: code, pair twice, browser batch, restart.
4. Rung `P5.14` = candidate `D-30`, the protected root. CODE DONE: five commits (`606e77e` `e0d2d06` `ac385ea` `a1ba6f7`
   `9fc08e2`) + the applied SQL migration. PAIR DONE TWICE: `0746643`, then re-taken after the restart (`31612` 16:22:51
   -> `30112` 20:50:23) as `205a41d`. RECORD DONE: `1556646`, `a13d2c1`, `88bd648`, `2153c54`. **BROWSER HALF ANSWERED
   by you as ONE batch** - your words "All the browser tests are ok", recorded verbatim in
   `logs/p5_f330_answer_browser_batch_p514.txt`: items 1-8 OK, which is the first positive browser witness that the root
   Delete guard (`rootRules.ts`, `9fc08e2`) works in the shipped app and the first that `RootNote` shows under the root
   node; `P5.8` items 10-11 OK too. **RUNG CLOSED 2026-10-23: its close row is in `P5-LOG.md` sec 1, its per-commit
   detail stays in sec 4c, its pair reading is sec 4c-1 / 4c-2 / 4c-3, and its THIRD pair landed as `ecc77b4`.
   **AND CANDIDATE `D-30` ITSELF IS NOW CLOSED TOO - BY YOUR OWN WORDS**, "So D30 is closed" (verbatim
   `logs/p5_f387_answers_20261023c.txt`, the reading is `P5-LOG.md` **sec 3d**): a candidate closes only by your call (the
   `D-14` / `D-28` / `D-29` precedent), and your answer also **defers the per-user half of your own model** - "For multiple
   users it is handled further in the future in the master plan outside" - to where `MASTER_PLAN` already put it (`P5.1`
   bound to the P6 Bearer epic `D16`). What is left on the record, unfixed and unfixed ON PURPOSE: today's guard protects
   **the last active root** (`countActiveRoots() <= 1`, `model.roots.length === 1`), not **an owner's default root**, and
   today there is no `owner_id` and no `UserEntity` at all.
5. POST-WALK CAPTURE PAIR TAKEN, READ AND **COMMITTED AS `ecc77b4`** (the walk wrote, so a walk moves probe bytes = DATA,
   G27 / G56): shapes half exit 1 with TWO hunks (`@@ -1,4 +1,4 @@` + `@@ -8,13 +8,13 @@`), smoke half exit 1 with ONE
   header hunk, 36 / 36 and 13 / 13 lines, 9 of 11 probes byte-identical
   (`logs/p5_f357_pair_close_shapes_diff.txt`, `logs/p5_f358_pair_close_smoke_diff.txt`, counts
   `logs/p5_f359_pair_close_counts.txt`; the earlier take stands in `logs/p5_f334` / `logs/p5_f335`). TWO probes moved and
   BOTH are proved as your walk's data, not asserted: `/notes/parent/c0b38e2c...` 418 B / `be10e700bc5c2da0` -> **611 B /
   `24c27c4a4a2e5aec`**, reconstructed BYTE FOR BYTE as the saved 418 B body + 1 comma + the new 192 B row (the
   reconstruction equals the saved body and re-hashes to the pair's own hash); `/notes/sorted` 2166 B -> **2358 B /
   `e9b8c6063fa670e6`**, proved as ROW-SUM arithmetic (10 rows summing 2347 B + 9 commas + 2 brackets = 2358; the 9
   pre-walk rows 2156 B + 8 commas + 2 brackets = **2166**, the pair's own number, once the ONE character note `1f5c5d2c`
   "test" lost is restored from its OWN history file: 139 -> 138, its trigger-written UPDATE at 21:24:14). The new row is
   your create-at-the-root-with-nothing-selected note `d4126ea3-... "rootNote"` at 192 B. Row ids 9 -> 10 with EXACTLY ONE
   added id and none removed (`logs/p5_f338_idset_diff.txt`, `git diff --no-index` exit 1, one hunk). **ONE LIMIT NAMED,
   NOT SMOOTHED: the reconstructed pre-walk body re-hashes to `b17dc7cb732a550b`, NOT the pair's `0a9e9f961a99283d`,
   because `/notes/sorted` does not order rows by `createDate` (newest sits 9th of 10) and no saved file pins the pre-walk
   ORDER - the byte count is re-derived exactly, the order is not** (`logs/p5_f360_pair_close_data_proof.txt`). UNTOUCHED,
   re-proved: the protected note `dba2c8c7...` history 963 B / `3333fe863490ae5d` (3 rows), `/notenodes/active` 970 B /
   `9f4bc70fca0b73d0`, `/attachments/list` 916 B. **THE PAIR IS NOT STALE: the same 11 probes were re-taken live at the
   landing with no `--save` and all 11 answer IDENTICAL, `git diff --no-index` exit 0, zero hunks, eleven 401s on the
   anonymous side too** (`logs/p5_f361`, `logs/p5_f362`, `logs/p5_f363`). Live data: 6 nodes, 10 notes, still exactly 1
   root (`logs/p5_f328_nodes_active_now.tsv`, `logs/p5_f336b_notes_after_walk.tsv`, `logs/p5_f340_rowbytes_sorted_after.tsv`,
   `logs/p5_f341_rowbytes_parent_after.tsv`).
6. Gates and chain, last measured reading (taken AFTER `ecc77b4` landed, with NO pipes): 0 / 0 / 0 / 0 / 0 = 30 test files
   / 557 tests plus gate 6 `./mvnw -o test` exit 0 = 42 tests, BUILD SUCCESS (`logs/p5_f364..logs/p5_f369`, collected in
   `logs/p5_f372_pairland_gatefamily.txt`), dist tip read FROM `frontend/notenode-app` UNCHANGED at
   `0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c`, 7 assets, `index-CTOmdw7T.js` 779 034 B,
   `index-CTEbnBAw.css` 256 590 B, manifest `sha256sum -c` 7/7 OK (`logs/p5_f370`, `logs/p5_f371`; its home is
   `P5-LOG.md` sec 2c) - so `ecc77b4` claims NO chain link and owes NO A/B (G44).
7. Stack, re-taken at the pair landing (`logs/p5_f355_pre_pair_stack.txt`, exit 0): postgres 7460 - minio 3916 -
   keycloak 17300 - backend 30112 (java, started 20:50:23) - vite 21468 (node, started by you at 21:02:48) - :8080 held by
   pid 22804, not NoteNode, never touched (`logs/p5_f331_pre_pair_stack.txt`). Nothing in this turn started or stopped a
   process, and every call made against the stack was a GET.
8. **THE THIRD ANSWER BATCH OF 2026-10-23 - DONE, in the sense that it is ANSWERED, recorded VERBATIM in
   `logs/p5_f387_answers_20261023c.txt` and read in `P5-LOG.md` sec 3d. It changed NO file and started NO rung.**
   * **`D-30` CLOSED** (your words, above at DONE 4), the per-user half deferred to `P5.1` / `P6`.
   * **`D-31` / finding `F10` ANSWERED `D` - "We do nothing for this case so D."** `no-selection-unset` stays exactly where
     `P4.fix-4` / `D-9` put it (`DesktopLayout.vue:24`, `MobileLayout.vue:24`); no candidate is opened, no code touched, no
     browser ask is owed by it. The measured facts stay on the record unfixed BY DECISION (no click returns the app to
     "nothing selected"; the shipped "nothing selected is a ROOT" path stays unreachable in the app; a second root would
     make `isLastRootNode` false and BOTH roots deletable - left where it belongs, `P5.1`).
   * **`F11` RULED THREE TIMES AND CLOSED UNFIXED**: the rule is yours - *"The date of creation or update should be set in
     the backend, it is not the frontend to tell us that"* (and `setup/sql/createSchema.SQL:256 / :276 / :294 / :311` already
     read `create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP`, so the mechanism exists and it is only the
     app that invents one); the **already-stored rows are left alone** (`A`: no `UPDATE`, no `setup/sql/` file, the protected
     node and note untouched, no baseline probe moved); and the fix is **left PINED, no rung opened** (`D`), so
     `NoteControllerTest.java:211`, `NoteControllerTest.java:231` ("Pinned, NOT fixed ... it belongs to P5.6's verbs") and
     `NoteNodeControllerTest.java:110` ("Pinned, not fixed: the node create body carries `id` and `createDate` from the
     client today (P5.6 territory)") keep pinning today's behaviour. **The 00:00-02:00 window is therefore open ON PURPOSE**:
     a note the app creates is stored 2 h early, so a note created in that window is stored as the PREVIOUS day and `P5.0`'s
     fixed formatter prints that previous day faithfully. If it is ever rung-ified, the detail to honour is this: **create
     must not set the column and update must not touch it** - the column carries a DEFAULT but NOT a `NOT NULL`, so copying
     `null` over a stored value blanks it.
   * **`P5.12`'s THREE ASKS ARE ANSWERED** - "1C, 2C, 3C" then "1C = 1GB": max size **1 GB** (the SPA's number becomes the
     real one: the backend default moves UP from `256MB` at `application.yaml:25-26`, `NOTENODE_MAX_FILE_SIZE` stays a
     documented env knob, and the SPA's `UPLOAD_MAX_BYTES = 1000 * 1024 * 1024` at `vditorConfig.ts:175` stays PINNED by
     `vditorConfig.test.ts:320` rather than re-pointed); refusals split into **413 Content Too Large** for size and **415
     Unsupported Media Type** for type, both later folded into `P5.9`'s one `ProblemDetail`; MIME = **mirror the SPA's list,
     enforce the DECLARED type, defer content sniffing to a later rung and name it as not-done**.
   * **ONE MEASUREMENT ADDED, read-only, and it moved NOTHING:** `GET /attachments/list` answers **200 / 916 B** and the saved
     body re-hashes to `72378ef136a926df` - byte-for-byte and hash-for-hash the probe line the capture pairs carry (G27 /
     G56). **4 attachments, ALL images, biggest 2 199 506 B** (`IMG_20230204_132006.jpg`), then 626 503 / 495 055 / 294 871 B.
     So both limits today - the SPA's 1 GB and the backend's 256 MB - are fiction against what you actually upload. The
     first take of that call used `/api/attachments/list` and answered **404 / 104 B** because `/api` is the **Vite proxy's**
     prefix, not the backend's context path (`scripts/shapes.sh:31` `BASE_URL=http://localhost:8085`, `:50` the path) - the
     mistake is recorded, not retyped out.

LEFT, in order:
1. **CLOSED SINCE THE LAST VERSION OF THIS LIST, named rather than deleted: THE PAIR COMMIT.**
   `docs/baseline/auth-shapes-20261023-p5.14close.txt` (36 lines / 1958 B) and
   `docs/baseline/smoke-20261023-p5.14close-anonymous.txt` (13 lines / 492 B) landed as their own `test(baseline)` commit
   `ecc77b4` - the `0746643` / `205a41d` shape, a docs commit staging only its docs paths so a pair never rides docs -
   with the gate family re-taken after it with NO pipes and the dist tip re-read FROM `frontend/notenode-app` measuring
   UNCHANGED, so it claims no chain link (G44 / G42 / G51). `git status --porcelain` closed to 0 lines.
2. **CLOSED SINCE THE LAST VERSION OF THIS LIST: THE ROW `P5.14` CLOSED in `P5-LOG.md` sec 1** (your order: "row the close
   in P5-LOG sec 1, then start rung `P5.12"), and `sec 4c` re-pointed to match - its heading now says RUNG CLOSED and its
   close row sits in sec 1 together with a browser-batch row and the third-pair row. **AND THE CANDIDATE `D-30` IS CLOSED
   TOO now, by your own words (sec 3d, `logs/p5_f387_answers_20261023c.txt`) - it is no longer a LEFT item.**
3. **TWO TEXT RESIDUES the batch answer could not supply**, still yours: the `P5.14` item 6 **409 status line and body
   verbatim** (the refusal is browser-evidenced as a fact, it is not quoted as text anywhere, so `P5.9`'s one
   `ProblemDetail` still has no verbatim body for `DELETE /notenodes/{id}`), and `P5.8` item 8's exact History
   date-cell text.
4. **`P5.12` IS THE NEXT RUNG, IT IS OPENED, AND ALL THREE OF ITS ASKS ARE NOW ANSWERED - THE ONE THING STILL LEFT IS
   YOUR GREEN LIGHT TO START IT, WHICH THIS WRITING WILL NOT GIVE ITSELF.** What your answers set: max size **1 GB**
   (backend default `256MB` -> 1 GB at `application.yaml:25-26`; the SPA's pinned `UPLOAD_MAX_BYTES` stays as it is);
   **413** for a size refusal and **415** for a type refusal (both later folded into `P5.9`'s one `ProblemDetail`); a
   backend MIME rule **mirroring `UPLOAD_ACCEPT` verbatim**, enforcing the declared content type only, with **content
   sniffing deferred and named as not-done**. What the rung then owes, in order: a refactor commit and a fix commit
   SEPARATELY (D18 - the double `file.getInputStream()` at `NoteAttachmentController.java:57` + `:59`, `sha256()` closing a
   stream it does not own at `:46`, the un-read outer stream handed to MinIO, `file.getContentType()` copied unchecked at
   `:66`), a mocked unit test covering both refusals, **no schema**, the five gates + gate 6 re-taken with NO pipes after
   EACH commit, its own capture pair, its own `P5-LOG.md` row, **a browser ask written into `logs/` BEFORE the code it
   walks** (Vditor posts the upload itself to `UPLOAD_URL = '/api/attachments/upload'`, not an `apiClient` request, so
   `scripts/shapes.sh` never sees this path and no gate can - G44 / G46), and a **RESTART at the rung's END on your word** -
   `application.yaml` is read at startup, so a 1 GB cap is not live in a process that booted with 256 MB (ask (ii): you are
   told first, a `JSESSIONID` dies with it). **NOT RATIFIED, this writing's take only:** `max-request-size` =
   `max-file-size` + 1 MB, so the multipart envelope itself does not trip the size guard before the intended answer.
5. **CLOSED SINCE THE LAST VERSION OF THIS LIST: `D-31` / FINDING `F10`, ANSWERED `D` - NOTHING IS DONE.** Your words:
   "We do nothing for this case so D." The measured reading stands as it was measured (`logs/p5_f329_d31_selection_measurement.txt`:
   `no-selection-unset` on `DesktopLayout.vue:24` + `MobileLayout.vue:24`, added at `P4.fix-4` / `D-9` for behaviour
   preservation, no test pins it; the shipped "nothing selected = create a ROOT" path is unreachable in the app) and it is
   recorded UNFIXED BY YOUR CHOICE in `P5-LOG.md` sec 3d and sec 4c-3. The consequence you were asked to weigh - a second
   root makes `isLastRootNode` false and BOTH roots deletable - is left where it belongs: `P5.1`, when an owner's default
   root is a real thing.
6. **CLOSED SINCE THE LAST VERSION OF THIS LIST: FINDING `F11`, RULED AND LEFT PINED, NO RUNG OPENED.** The rule is yours -
   the backend / the database own creation and update dates, not the frontend - and the two follow-ups you gave were
   **leave the already-stored rows** and **leave it pinned, no rung**. So `NoteControllerTest.java:211` / `:231` and
   `NoteNodeControllerTest.java:110` keep pinning today's shipped behaviour, no `UPDATE` was written, no `setup/sql/` file,
   no probe moved, and **the 00:00-02:00 window stays open on purpose**: a note the app creates is stored 2 h early, so a
   note created in that window is stored as the previous day and `P5.0`'s fixed formatter prints it faithfully. Full reading
   in `P5-LOG.md` sec 3d and sec 4c-3.
7. **THE ELEVEN STANDING ASKS, all unanswered** (`logs/p5_f69_ask_followup.txt`): `content`'s maximum; `F8`'s lying
   comment in `nodeService.ts:6`; `npm audit fix --force`; `@parcel/watcher`'s `node-gyp` postinstall; whether the
   `P4.9-auditfix` gap becomes **G62** (G1-G61 stands); `NVD_API_KEY`; backend `D6 / D11`; `SECRETS.md` sec 2 rotation;
   a git remote; `setup/dumps/`; `P5.2`'s Keycloak realm role mapping (can lock you out); `P5.3`'s purge schedule; the
   P6 Bearer dependency inside `P5.1`.

TWO MEASUREMENT HAZARDS THIS SESSION LEARNED, keep them: `jq -c '.[]'` and `jq -r '.[].id'` SEGFAULT on this box
(exit 139, reproducible on valid JSON, `jq-1.8.2` at `/c/msys64/usr/bin/jq`) - the working recipes are
`jq -Sc .`, `jq -r '.[] | tostring | length'` and `jq -r '.[] | [.id, ...] | @tsv'`; and a `sha256sum`/`wc -c` reading
of a `jq -r ... | tostring` line includes the trailing newline, so per-row byte counts come from `tostring | length`.

STILL ASKED, NEVER ANSWERED BY ME (all of them are yours, restated in `logs/p5_f69_ask_followup.txt`): how long
`content` may be; whether to fix finding `F8` (a comment in `src/api/endpoints/nodeService.ts:6` names the wrong
controller); `npm audit fix --force`; `@parcel/watcher`'s unapproved `node-gyp` postinstall; whether the `P4.9-auditfix`
process gap becomes gotcha **G62** (G1-G61 stands until you say); `NVD_API_KEY`; backend `D6 / D11`; rotating
`SECRETS.md` sec 2; a git remote; `setup/dumps/`; `P5.2`'s Keycloak realm role mapping (**it can lock your own account
out** - I ask before writing any `@PreAuthorize`); whether `P5.3` ever purges trashed rows on a schedule; the P6 Bearer
work that `P5.1` depends on.

STILL OPEN FINDINGS, recorded and deliberately NOT fixed: a request naming a parent that does not exist still writes a
hanging note (0 such rows today); the menu never greys the Delete item out; the `ON DELETE CASCADE`s stay `P5.3`'s
decision; "a root for every new user" cannot be built today (there is no `UserEntity` and no `owner_id`) - that is
`P5.1` / `P6` work.

NEVER DONE WITHOUT YOUR WORD: restarting the backend, `npm audit fix --force`, any install or install script, `./mvnw
clean` while the backend runs off `backend/target/`, writing node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825`, deleting or moving anything in `setup/dumps/`, moving either P4 tag, a merge, a
new tag, or a push.

---

**RESUME-HERE (rewritten 2026-10-23 at 21:06 local, AFTER the `P5.14` RESTART and after the pair RE-TAKE that follows it.
Everything this writing is allowed to do to this rung is now DONE: its five code commits and the applied SQL migration,
its pair taken and READ (`0746643`), its docs close (`1556646`), THE RESTART (backend `31612`, started 16:22:51 ->
backend `30112`, started 20:50:23, no `clean` run) and the pair re-taken against the rung's own code (`205a41d`).
`P5` IS OPEN. RUNG `P5.14` IS OPEN ON ONE HALF ONLY: its BROWSER half, which only the user can answer (G46).**

**FOUR SENTENCES OF THIS BLOCK ARE NOW BEHIND THE FACTS and are marked here rather than retyped (G40 / G50):** (a) the
`P5.14` BROWSER half IS ANSWERED, as one batch (`logs/p5_f330_answer_browser_batch_p514.txt`); (b) the POST-WALK PAIR is
TAKEN, READ AND COMMITTED as `ecc77b4` and its reading is `P5-LOG.md` sec 4c-3; (c) `P5.14` IS NO LONGER OPEN - its close
row is in `P5-LOG.md` sec 1 and its heading in sec 4c now says CLOSED; (d) every commit count quoted below this line is
the count of the tree it was written on, not of the current one. **THE SELF-CONTEXT BLOCK AT THE TOP OF THIS FILE is the
live short version; `P5-LOG.md` is the record and wins every disagreement.**

WHAT THE RULING IS, because it is the user's and not this writing's (recorded VERBATIM in
`logs/p5_f112_answer_d30_ruling.txt`): the user first answered the four `D-30` questions ("C, B => I think the frontend
pulls it already no ? check, A => and perform the filter in the move picker, A now"), the CHECK they ordered came back
FALSE (`grep -rn "notes/sorted"` over `frontend/notenode-app/src`, non-test: ZERO matches - the SPA never fetches every
note anywhere; `getNotesByParent` is the only list read), the user then proposed their own model ("we force always to
have a least a root, and so it means for any new user we will have to generate by default a root node that cannot be
deleted") and adopted it ("Ok let's do this then right now"). "Show root notes" is OFF the table: the hole is closed by
making an unreachable note impossible, not by giving it a UI place. It REVERSES the user's own same-day "Allow null"
answer, and the two committed tests that existed to keep that answer visible were re-pointed, not left lying. The
answers 2.2 B (a new SPA read of `/notes/sorted`) and 2.3 A (a synthetic "Root" tree row plus the Move-picker filter)
DISAPPEAR with the model - a root is a NODE with a real uuid, so `/notes/parent/{uuid}` reaches root notes and nothing
synthetic exists to filter out of `moveTargetKey`. That is written here so a later session does not read them as skipped
instructions.

FIVE COMMITS ARE ON THE BRANCH, one behaviour each (D18): `606e77e` the backend root DELETE guard (a node whose parent
is NULL is a root; the LAST active root cannot be deleted; `RootNodeUndeletableException`, `NoteNodeController` answers
409 with its own String body; harness 32 -> 38, new `NoteNodeServiceTest` 5 rows); `e0d2d06` a note can no longer be
orphaned (`NoteService.saveNote` files a parentless note on the OLDEST ACTIVE ROOT via the new
`NoteNodeRepository.findActiveRootsByCreateDate`; measured RED first: exactly ONE of 38 broke,
`logs/p5_f133_c2_red_first.txt`, re-pointed by name; harness 38 -> 42; the REQUEST SHAPE is untouched - a body with no
parent key is still accepted, pinned by the re-named
`postNotesStillAcceptsUnboundedContentAndABodyWithNoParentKey`); `ac385ea` `setup/sql/p5_14_fileOrphanNotesUnderTheRoot.SQL`
written first then APPLIED (`logs/p5_f150_sql_applied.txt`: notes_without_parent_before 1, UPDATE 1, after 0, COMMIT,
psql exit 0) - no uuid in the file, the root is a query; `a1ba6f7` the SPA can no longer refuse a root note
(`confirmNewNote` posts with NO parent key instead of alerting "Please select a node before"; the quirk pin RE-POINTED
after measuring `logs/p5_f162_c4_red_first.txt`, 1 failed / 547 passed); `9fc08e2` the SPA cannot delete the last root
(NEW `src/features/tree/rootRules.ts` + `rootRules.test.ts`, applied at BOTH ends of the delete action; frontend suite
548 -> 557 across 30 test files, and the sweep pin in `src/api/client.test.ts` re-pointed 69 -> 70 with its own
out-of-band re-take `logs/p5_f188_c5_globset_recount.txt`).

GATES AND CHAIN, all measured, all exits taken WITHOUT pipes (G39): five frontend gates 0/0/0/0/0 after every one of the
five commits, 30 test files / 557 tests on `9fc08e2` (`logs/p5_f206..p5_f209_c5_postcommit_*`), gate 6 `./mvnw -o test`
exit 0 = 42 tests, 0 failures (`logs/p5_f205_c5_gate6_postcommit.txt`). NO `clean` was run anywhere - not in the five
code commits, not at the docs close, not at either capture commit and NOT in the restart either: the backend serves out of
`backend/target/` (31612 until 20:50, 30112 from 20:50). THE DIST CHAIN HAS A THIRD AND FOURTH LINK, each read in BOTH directions (G42 / G41):
`f5241a11...` (left by `737c16e`) -> `440fcc8d608045bf001e7b888c54f02f6514ee8d5277be8cecdbcb21d6ea83f1` at `a1ba6f7`
(`index-Bradi7SF.js` 778 781 B -> `index-BW9BK3Ys.js` 778 731 B = -50 B) ->
`0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c` at `9fc08e2` (`index-BW9BK3Ys.js` 778 731 B ->
`index-CTOmdw7T.js` 779 034 B = +303 B). The "without" builds reproduced the previous tip EXACTLY both times
(`logs/p5_f168_c4_ab_tip_without.txt`, `logs/p5_f194_c5_ab_tip_without.txt`), the committed tree re-built the new tip
(`logs/p5_f203_c5_postcommit_disttip.txt`), manifest 7/7 OK by `sha256sum -c` FROM `frontend/notenode-app`
(`logs/p5_f204_c5_sha256c.txt`). NO CSS neutrality is claimed from either build. **The chain's HOME is `docs/P5-LOG.md`
sec 2c** (G42: one list, one home, read the tip there); it is repeated above only because a rung that moves it owes the
link spelled out, and repeated below only to say it is UNCHANGED at this close.

WHAT `D-30` MEASURABLY IS NOW, as DATA (G56): the one live orphan is gone - 9 notes before and 9 after, NULL parents
1 -> 0, `logs/p5_f123_data_before_notes.tsv` read against `logs/p5_f153_data_after_notes.tsv` with `git diff --no-index`
(`logs/p5_f154_notes_before_after_diff.txt`): only RootNote's parent column moved, NULL -> the root node's uuid. THE
PROBE THIS MOVED, NAMED NOT SMOOTHED: `GET /notes/parent/c0b38e2c...` goes **217 B -> 418 B**, one row longer
(`logs/p5_f148_fixture_parent_c0b38e2c_before.json`, `logs/p5_f151_fixture_parent_c0b38e2c_after.json`) - intended data,
and the protected note `dba2c8c7...` keeps its own id, parent and create_date in that diff and its history probe stays
963 B. THE PROTECTED NODE WAS NEVER WRITTEN: `c0b38e2c...` is not named in the SQL file, is not renamed, deleted or
re-parented; no rule in the code names it either - a root is `parent_id IS NULL AND active = TRUE`, counted.

THE RUNG'S PAIR, READ (the item that used to head this list is DONE, and the reading is the phase's FIRST pair that is
NOT "one hunk on line 1" - the exception is PROVED, not asserted, G55). The smoke half was NAMED first, by the
`P4-PLAN` sec E.2 recipe: `docs/baseline/smoke-20261023.txt` -> `docs/baseline/smoke-20261023-p5.14-anonymous.txt`.
Both halves were then read with `git diff --no-index` against the rung's own `86dab44` pair
(`auth-shapes-20261023-p5.8restart-bearer.txt`, `smoke-20261023-p5.8restart-anonymous.txt`):
`logs/p5_f214_pair_rung_shapes_diff.txt`, `logs/p5_f215_pair_rung_smoke_diff.txt`, hunk and line counts in
`logs/p5_f216_pair_hunkcount.txt` (every count its own `grep -c` with its own exit, no pipe anywhere). THE ANONYMOUS
HALF: exit **1**, **ONE** hunk, `@@ -1,4 +1,4 @@`, the header line only - 13 lines both sides, all eleven status codes
401 on both sides, NOTHING moved. THE SHAPES HALF: exit **1**, **TWO** hunks - the header hunk and `@@ -8,13 +8,13 @@` -
36 lines both sides, and **9 of the 11 probes are byte-identical**. TWO moved, and both are the applied migration's
DATA (G27 / G56), named by byte length plus canonical hash, never by a timestamp:

* `GET /notes/parent/c0b38e2c...` **217 B / `219af245476f2fe0` -> 418 B / `be10e700bc5c2da0`** = **+201 B**, 1 row ->
  2 rows. The added row is the ex-orphan `05def414-8418-409a-b5c7-67e8a7d970ef` "RootNote", now filed on the root node.
  Proved on the SAVED BODIES, not off the probe line (`logs/p5_f217_pair_probe_bodies_rehashed.txt`): re-hashing the two
  saved bodies with `shapes.sh`'s own method answers exactly the pair's two byte counts and exactly its two canonical
  hashes, and the after-body IS the before-body minus its closing `]` + one comma + the 200-byte row + `]` -
  217 + 1 + 200 = 418, reconstructed byte for byte and compared equal.
* `GET /notes/sorted` **2132 B / `64e96bde27ac1c41` -> 2166 B / `0a9e9f961a99283d`** = **+34 B** while the ROW COUNT did
  NOT move: 9 -> 9, the same nine ids (`logs/p5_f218_pair_sorted_delta_proof.txt` compares the two TSVs' id columns,
  exit 0). The 34 B is ONE column: `"parentNotenodeId":null` is 23 B,
  `"parentNotenodeId":"c0b38e2c-b7fb-49f9-a55d-68e876a00d2a"` is 57 B. **THIS BLOCK'S EARLIER VERSION NAMED ONE PROBE
  AND THE PAIR MOVED TWO, and the under-count is written here rather than smoothed:** the second move is the same event
  read from the other end - a NULL parent became a reachable one, so the list endpoint's bytes moved too.

THE PROTECTED FIXTURES, re-proved in the same reading: `/notesHistory/dba2c8c7...` answers **963 B / `3333fe863490ae5d`**
on BOTH sides, 3 rows both sides, and the two saved raw bodies hash identically to each other; the protected NOTE
`dba2c8c7...` sits inside the MOVED `/notes/parent` body field for field unchanged (id, content, createDate, parent,
title, active); the protected NODE `c0b38e2c...` is still not named in the SQL file and is not renamed, deleted or
re-parented - it appears there only as the TARGET of a query. `git diff --no-index` is the command that answered the hunk
counts; plain `diff` of the same two files answers 0 (G55). Non-ascii in the pair: the shapes half answers **0**, the
smoke half answers **1** and it is `scripts/smoke.sh`'s own header line, the em dash it has printed in every capture
since `P1` (`logs/p5_f219_pair_nonascii.txt`).

WHAT THIS PAIR DOES NOT PROVE, which is the hole it carries to the restart: it ran at 19:57 against backend **31612**,
a process started at 16:22:51 - BEFORE any `P5.14` class existed. The DATA moves are real because `psql` wrote them
straight against postgres 7460, not the backend; the rung's **409**, its **parent default** and its **SPA guard** stay
MockMvc / unit claims (G45 / G46), and the pair must be RE-TAKEN after the restart exactly as `5fb1905` had to be
re-taken as `86dab44`. Stack at the pair (`logs/p5_f210_pre_pair_stack.txt`): postgres 7460 - minio 3916 - keycloak
17300 - backend 31612 - vite 716 - :8080 foreign 22804, nothing started or stopped by this writing.

WHAT IS NOT DONE, and this is the resume list, in order:
1. **CLOSED SINCE THE LAST VERSION OF THIS BLOCK**: the rung's PAIR COMMIT LANDED as `0746643` (a `test(baseline)` commit
   of its own, the `5fb1905` / `86dab44` shape, two files / 49 lines, no chain link and no browser check claimed, G44),
   gates re-taken after it 0 / 0 / 0 / 0 / 0 = 30 files / 557 tests plus gate 6 exit 0 = 42 tests
   (`logs/p5_f241..p5_f246`, collected in `logs/p5_f249`), dist tip MEASURED unchanged at `0657c6d9...` with the manifest
   re-checked 7/7 OK (`logs/p5_f247`, `logs/p5_f248`), and the tree went to `git status --porcelain` **0 lines** for the
   first time in this rung.
2. THE DOCS COMMIT THIS WRITING MAKES NOW is the one that RECORDS the restart and the re-taken pair, and its trap is the
   same trap (G40, SEVENTH time round): every number it quotes is measured on the tree BEFORE it. Measured on `205a41d`
   (`logs/p5_f276_state_pre_docs.txt`): `git status --porcelain` **0 lines**, `git ls-files` **352**
   (`345 i/lf w/lf` + `4 i/lf w/crlf` + `2 i/-text w/-text` + `1 i/none w/none` - 348 at `9fc08e2` plus the FOUR baseline
   halves this rung's two capture commits landed), `git rev-list --count v0.2.1..HEAD` **184**,
   `v0.3.0-frontend-split..HEAD` **65**, `v0.3.1-typescript7-strict..HEAD` **33**, `1f59048..HEAD` **8**
   (five code commits including the applied SQL, one docs close, two `test(baseline)` captures), `git tag -l` **12**,
   `git remote -v` **0 lines**. This writing's own commit adds NO tracked file and moves every rev-list count by exactly
   one - **352 / 185 / 66 / 34 / 9** - and that re-take is MEASURED after the commit lands (`logs/p5_f2xx_state_postdocs`),
   never predicted here. The earlier readings of this trap stay where they were written: `3362ea0` quoted 332 / 163 / 44 /
   12, `6aaddfa` 333 / 164 / 45 / 13, `a8b7ac7` 340 / 172 / 53 / 21, `201ce1a` 340 / 173 / 54 / 22, `1f59048` moved
   342 / 175 / 56 / 24 to 342 / 176 / 57 / 25, and the P5.14 docs close `1556646` quoted 348 / 181 / 62 / 30 on
   `9fc08e2` and re-took 348 / 182 / 63 / 31 after itself (`logs/p5_f234_state_postdocs.txt`).
3. **THE RESTART IS DONE, ON THE USER'S OWN WORD ("Ok restart the backend fully", 2026-10-23), at the rung's END, and
   the pair was re-taken against it.** The shape: `scripts/stack.sh stop backend` (its name guard checked the pid on 8085
   is `java.exe` before killing it, G3) -> `./mvnw -o -DskipTests test-compile` exit 0 answering **"Nothing to compile -
   all classes are up to date"** with every `.class` STILL timestamped 19:43:02 against the newest main source at 19:42:45
   (`logs/p5_f251`, `logs/p5_f253` - it recompiled NOTHING, and that is the measurement that the compiled tree already
   matched the committed sources) -> `scripts/stack.sh start backend` -> pid **30112**, CreationDate **20:50:23**,
   "Started CoreApplication in 3.152 seconds" (`logs/p5_f255`). **NO `clean` was run at any point.** THE HOLE THIS CLOSES
   IS MEASURED, NOT ASSERTED: `target/classes` already carried the rung's code (`RootNodeUndeletableException.class` and
   `TreeHasNoRootException.class` at 19:43:02) while the process that was running was started at 16:22:51, so until
   20:50 the shipped backend served PRE-rung classes out of a tree that held the rung's code. WHAT THE NEW PROCESS IS
   PROVEN TO CARRY, without one write (`logs/p5_f258` / `logs/p5_f257` / `logs/p5_f259`): its own argfile's FIRST
   classpath entry is `backend/target/classes`; `spring-boot-validation 4.1.1`, `hibernate-validator` and
   `jakarta.validation-api 3.1.1` are on its classpath (`spring-boot-starter-validation` itself answers 0 because it is a
   POM aggregator and never a jar); `javap -v` over the loaded classes answers `NoteWriteRequest` carrying
   `Ljakarta/validation/constraints/NotBlank;` + `.../Size;`, `NoteNodeService` referencing
   `RootNodeUndeletableException` x10 and `countActiveRoots` x4, `NoteService` referencing `findActiveRootsByCreateDate`
   x4. **The 409, the parent default and the SPA guard are therefore no longer "code the shipped process does not run" -
   and they are STILL not browser-evidenced (G46), which is item 4.** THE RE-TAKEN PAIR (`205a41d`, read against the
   rung's own `0746643` halves): BOTH halves exit **1** with **ONE** hunk `@@ -1,4 +1,4 @@`, the header only; the 11
   extracted probe lines diff at exit **0**; `/notesHistory/dba2c8c7...` answers 963 B / `3333fe863490ae5d` again;
   `/notes/parent/c0b38e2c...` 418 B / `be10e700bc5c2da0` and `/notes/sorted` 2166 B / `0a9e9f961a99283d` hold the
   migration's DATA unchanged - **the restart moved no probe and no data** (`logs/p5_f262..p5_f266`). Cost named: every
   `JSESSIONID` the old process had issued died with it.
4. THE BROWSER ASK IS UNANSWERED, AND IT IS NOW THE ONLY THING STANDING BETWEEN THIS RUNG AND CLOSED:
   `logs/p5_f113_browser_ask_p514.txt`, 8 numbered items, written before the code as the rule requires. Only the user
   answers it. **One prerequisite this writing measured and cannot supply: vite is DOWN** (`logs/p5_f240`, `logs/p5_f251`,
   `logs/p5_f255` - it was 18812 at the previous close and it was already down before anything in this turn ran, nothing
   was stopped by this writing), so items 1-5 and 7-8 cannot be walked until the user starts their dev server again,
   and a fresh login is needed anyway because the restart killed the session. Item 1 is the migration's witness (does RootNote appear under the root
   node), item 2 is create-at-root, item 3 is the root's Delete affordance being gone, item 4 is that an ordinary node is
   still deletable, item 5 is move-to-the-root, item 6 is the 409 status line and body after a restart, item 7 the
   no-regression walk, item 8 the console. STILL OWED FROM `P5.8` TOO, never folded in: items 10-11 and item 8's exact
   History date-cell text of `logs/p5_f38_browser_ask_p58.txt`.
5. THE SMALL OPEN THINGS THIS RUNG NAMED AND DID NOT FIX: a body naming a parent that DOES NOT EXIST still writes a
   dangling note (measured today: 0 such rows, `logs/p5_f147_sql_precheck_counts.tsv`) - its own candidate, its own
   commit; the menu never greys Delete out (`useMenu.ts` is a 19-entry model pinned item by item - asked, not assumed);
   `content`'s maximum is STILL unanswered; finding `F8`'s lying comment in `nodeService.ts:6`; the ON DELETE CASCADEs
   (`createSchema.SQL:524`, `:542`) stay `P5.3`'s decision; and "a root per new user" is NOT buildable here - there is
   no `UserEntity` and no `owner_id` anywhere (measured), so it is `P5.1` / `P6` work on top of the same rule.
6. THE ASKS THAT GATE THE RUNGS AFTER THIS ONE, all of them written already into `logs/p5_f69_ask_followup.txt` and none
   of them answered: `content`'s maximum (item 3), finding `F8`'s lying comment yes/no (item 4), and the eleven standing
   asks of item 5 - 5.1 the six dev-side `npm audit` highs (`--force` never run), 5.2 `@parcel/watcher`'s `node-gyp`
   postinstall, 5.3 whether the `P4.9-auditfix` process gap becomes **G62** (**G1-G61 stands** until that ruling),
   5.4 `NVD_API_KEY` (R1), 5.5 backend **D6 / D11**, 5.6 `SECRETS.md` sec 2 rotation, 5.7 R5 a git remote (there is
   none), 5.8 R6 the `setup/dumps/` files (never deleted, never moved, G7), 5.9 **`P5.2`'s Keycloak realm role mapping**
   (it can lock the user's own account out - ask before writing `@PreAuthorize`), 5.10 **`P5.3`'s** "are trashed rows
   ever purged, on a schedule?", 5.11 the P6 Bearer dependency inside `P5.1`. **`P5.12` is the next rung of the 13-position
   order and it starts only when `P5.14` closes or the user re-rules the order** (sec C). **`P5.14` left `P5.9` one more
   obligation than it had before: the one `ProblemDetail` now has THREE shapes to fold - `P5.8`'s 400 with no content type
   and a 0-byte body (`logs/p5_f33_probe_400_shapes.txt`), this rung's 409 String body on `DELETE /notenodes/{id}`, and
   its 409 `TreeHasNoRootException` body.** NOTHING ON THIS BRANCH IS MERGED: `master` still sits at `e6a99c7` with
   **25 commits** above it, `HEAD..master` 0, 12 tags with neither P4 tag moved, `git remote -v` 0 lines. A merge, a tag
   and a push are each asked, never taken (sec D).**

**IF A NEXT SESSION READS ONLY ONE LINE, read these four:** (a) rung `P5.14` waits on `logs/p5_f113_browser_ask_p514.txt`
and on nothing else this writing can do; (b) `P5.12` is the next rung and it does not start before `P5.14` closes; (c)
the stack is postgres 7460 - minio 3916 - keycloak 17300 - **backend 30112** - **vite DOWN** - :8080 foreign 22804
untouched; (d) every measurement of this turn lives in `logs/p5_f240..logs/p5_f287` and the chain tip is
`0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c`, whose home is `docs/P5-LOG.md` sec 2c (G42).**

**STATE (every number re-taken in this writing, none copied out of a doc, `logs/p5_f276_state_pre_docs.txt`).** Branch
`p5/data-api-correctness` (P5-D2), HEAD `git rev-parse --short HEAD` (this file does not write its own close's hash,
G40). `git status --porcelain` **0 lines** measured on `205a41d` - the rung's pair is no longer untracked, item 1 above
says what landed it. `git ls-files` **352** (`345 i/lf w/lf` + `4 i/lf w/crlf` + `2 i/-text w/-text` + `1 i/none w/none`;
345 = the 341 of the `P5.14` docs close + the FOUR baseline halves of the rung's two capture commits),
`git rev-list --count v0.2.1..HEAD` **184**, `v0.3.0-frontend-split..HEAD` **65**,
`v0.3.1-typescript7-strict..HEAD` **33**, `git tag -l` **12** with `v0.3.0-frontend-split` on `bb0e4c3` and
`v0.3.1-typescript7-strict` on `81c5abb` and **NEITHER to be moved**, `git remote -v` empty (nothing has ever been
pushed). TWO MEASUREMENT ERRORS OF THIS WRITING, named rather than hidden: the FIRST take of the EOL shape used the
two-space needle `i/lf  w/lf` and answered **0 / 0 / 0 / 0** on a 348-file tree, because `git ls-files --eol` PADS its
columns with variable width (re-taken with a bracket needle); and the argfile reading taken at the restart needed THREE
takes (`logs/p5_f256`, `logs/p5_f257`, `logs/p5_f258`) because `spring-boot:run` writes its classpath as ONE line with
DOUBLED backslashes while `grep -c` counts LINES - the backslash needles answered 0 twice before the split-on-`;`
recipe answered the reading. A third, smaller one: `logs/p5_f252` printed `netstat | grep | head -5` and attributed the
exit to `grep`, which is G39 in disguise - `logs/p5_f253` re-took it with no pipe at all.
Gates re-taken with NO pipes from `frontend/notenode-app` (`logs/p5_f222_close_tc/lint/fmt/build/test.txt`, exits and
content collected in `logs/p5_f231_gate_family.txt`): **0 / 0 errors 0 warnings (39 B = the npm header only) / 0 / 0 / 0
= 30 test files / 557 tests** (548 at `86dab44` -> 557 at `9fc08e2`: +1 test file `rootRules.test.ts` and +9 `it`, the
548 re-measured green with the rung's changes in place, no pin dropped, renamed or softened - the `client.test.ts` sweep
pin moved 69 -> 70 with its own out-of-band re-take), plus **gate 6 `./mvnw -o test` exit 0 = 42 tests, 0 failures**
(`logs/p5_f230_close_gate6.txt`: NoteControllerTest 14, NoteNodeControllerTest 9, NoteServiceTest 14,
NoteNodeServiceTest 5, BUILD SUCCESS; NO `clean` run anywhere, because the backend serves out of `backend/target/`).
THE SAME FAMILY WAS RE-TAKEN AFTER EACH OF THE TWO CAPTURE COMMITS AND ANSWERS THE SAME NUMBERS: 0 / 0 / 0 / 0 / 0 =
30 test files / 557 tests plus gate 6 exit 0 = 42 tests (`logs/p5_f241..p5_f246` collected in `logs/p5_f249` for
`0746643`, `logs/p5_f267..p5_f274` collected in `logs/p5_f275` for `205a41d`), which is the reading that proves the
restart and the two captures moved no gate and no test count.
dist tip read FROM `frontend/notenode-app` (G42) =
`0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c` (7 assets, `logs/p5_f228_disttip.txt`), **IDENTICAL to
the tip the rung's commit 5 built** (`logs/p5_f203_c5_postcommit_disttip.txt`) - `index-CTOmdw7T.js` **779 034 B**,
`index-CTEbnBAw.css` 256 590 B, `wc -c` not vite's `kB` - so this close reaches no bundled file and owes NO chain link
(G44); the rung's third and fourth links are recorded in `docs/P5-LOG.md` **sec 2c**, which is the chain's home and where
a later session reads the tip from; the 7-line manifest `logs/dist_manifest_p5_f228_committed.txt` re-checked **7/7 OK**
with `sha256sum -c` FROM `frontend/notenode-app` (G51, `logs/p5_f229_sha256c.txt`) - and re-checked twice more after the
rung's two capture commits, still **7/7 OK** with the tip MEASURED UNCHANGED at the same value
(`logs/p5_f247` + `logs/p5_f248`, `logs/p5_f272` + `logs/p5_f273`): two captures and a process restart reach no bundled
file, so they claim no link (G44). **THE STALE-BY-ITS-OWN-COMMIT TRAP, NAMED A SEVENTH TIME (G40):** `3362ea0` quoted
**332 / 163 / 44 / 12**, `6aaddfa` quoted **333 / 164 / 45 / 13**, `a8b7ac7` quoted **340 / 172 / 53 / 21** and re-took
**340 / 173 / 54 / 22** after itself (`logs/p5_f58_state_postdocs.txt`), `201ce1a` quoted **340 / 173 / 54 / 22** and
re-took **340 / 174 / 55 / 23** after itself (`logs/p5_f71_state_postdocs.txt`), `1f59048` moved **342 / 175 / 56 / 24**
to **342 / 176 / 57 / 25**, and `1556646` quoted **348 / 181 / 62 / 30** on `9fc08e2` and re-took **348 / 182 / 63 / 31**
after itself (`logs/p5_f234_state_postdocs.txt`). This block does NOT inherit any of those: it re-took the tree straight
on `205a41d` and answers **352 / 184 / 65 / 33**, and 182 (the docs close's own re-take) + this rung's TWO capture
commits = 184 is how the two readings check each other. This block's numbers are measured BEFORE the commit that carries
them, and that commit adds no tracked file while moving every rev-list count by exactly one - **352 / 185 / 66 / 34** -
so its own post-commit re-take is measured after the commit rather than predicted here. **THE PREDICTION WAS CHECKED, NOT
LEFT HANGING (`logs/p5_f278_state_postdocs.txt`, taken after `38854ec` landed): `git ls-files` 352,
rev-lists **185 / 66 / 34**, `1f59048..HEAD` **9**, `git status --porcelain` **0 lines** - every one of them exactly the
number this block named as the commit's own effect. Gates re-taken once more after that docs commit answer the SAME shape
again: 0 / 0 / 0 / 0 / 0 = 30 test files / 557 tests plus gate 6 exit 0 = 42 tests, dist tip UNCHANGED with the manifest
7/7 OK (`logs/p5_f279..p5_f287`). `master..HEAD` is **25** and `HEAD..master` **0**: nothing on this branch has been
merged and nothing has ever been pushed (G25, R5).** **STACK, RE-TAKEN, AND TWICE IT
MOVED:** at the `P5.14` pair (`logs/p5_f210_pre_pair_stack.txt`) postgres **7460** - minio **3916** - keycloak **17300** -
backend **31612** - vite **716** - :8080 foreign **22804**; at the `P5.14` docs close (`logs/p5_f221_stack_precommit.txt`)
the same but **vite 18812**; at THIS writing's pre-restart reading (`logs/p5_f240_precommit_state_pair.txt`, and again at
`logs/p5_f251`) postgres 7460 - minio 3916 - keycloak 17300 - **backend 31612 (still the `P5.8` process, started 16:22:51)
- vite DOWN** - :8080 foreign **22804** (G3, never touched); and AFTER the restart (`logs/p5_f255_post_restart_backend.txt`,
exit 0) postgres **7460** - minio **3916** - keycloak **17300** - **backend 30112 :8085, started 20:50:23** - **vite still
DOWN** - :8080 foreign **22804**. **Vite's movement (716 -> 18812 -> down) is named, not explained away (G40): nothing in
this writing started, stopped or killed a dev server, and a browser pass cannot be walked until the user starts one.**
The two restarts' own readings stay where they were written: `P5.8` at `logs/p5_f81` (backend 14844, vite 10004) /
`logs/p5_f86` (backend 31612, vite 716), and `P5.14` at `logs/p5_f251` (backend 31612, its pid read before the stop) /
`logs/p5_f255` (backend 30112).

**WHAT P5 OWNS.** The two defects P4 named and did not fix, and nothing else is owed to P4:
**D-28** `src/utils/dateUtils.ts` `formatShortDate` prints the PREVIOUS DAY for a naive local timestamp written before
02:00 local on this +0200 box (measured again at this open: `2025-04-01T00:30:00.085548` -> `2025-03-31`); and
**D-29** `src/features/history/HistoryDialog.vue`'s OWN `formatShortDate`, declared and returned and called by nothing in
its own markup (line 44 calls `formatDetailDate`) - **its own commit, or nothing** (D18).
**Both code halves now exist** (`70cdc59` + `f0ce3cb`, rows in `P5-LOG.md` sec 1) and so does the rung's pair
(`71d7d06`) and the user's browser batch (`A)`, items 1-5 OK as ONE batch). **NEITHER candidate is closed - closing one
is the user's call** (the D-14 precedent), and the rung closing does NOT close them.

---

## A. The four calls this writing made on the user's "do all P5" - each REVERSIBLE with one word

| # | Call taken | What it means | How to re-rule it |
|---|---|---|---|
| **P5-D1** | **Scope = the whole MASTER_PLAN sec 9**, executed in the order sec 9 itself orders it ("ordered by blast radius"), with the two hand-off defects as rung `P5.0` FIRST because they are the only two items P5 is *owed* by name | P5.1 - P5.13 are all in this plan | one word narrows P5 to `P5.0` alone |
| **P5-D2** | **A branch, named `p5/data-api-correctness`**, cut from `master`'s tip and stayed on (G25: no branch-hopping before a merge) | `master` stays where it is until the phase closes | one word moves P5 onto `master`, or renames the branch |
| **P5-D3** | **Order inside `P5.0`: D-28 first, then D-29**, one rung, **TWO commits** (D18: a fix and a cleanup never ride each other), ONE capture pair for the rung | the day fix lands before the dead-code cleanup | one word swaps them |
| **P5-D4** | **"Correct" for D-28 = read the local calendar day out of the value, and keep every other shipped behaviour exactly as it is** - no UTC round trip; the falsy guard (`null` / `undefined` / `''` -> `''`) stays; an unparseable value KEEPS throwing `RangeError` (measured: today it throws, and a fix that also changes that is two changes in one commit) | the naive-strings defect is fixed; the two cases `dateUtils.test.ts` today pins as UTC output (`2026-10-17T23:30:00Z` and a `Date` built from 23:30Z) are RE-POINTED, on purpose, and named in the commit message | one word re-rules it to (b) "naive strings only, offset-bearing inputs unchanged" or (c) "fix the API at the source" |

**THE ANSWERS THAT ARRIVED 2026-10-23 (verbatim in `logs/p5_asks_answered_20261023.txt`, rows in `P5-LOG.md` sec 3a) -
these are ANSWERED, do not re-ask them.** **(i)** live SQL against postgres **7460**: **YES** - written into a
`setup/sql/` file before it is applied, `ddl-auto: validate` stands, Flyway stays a `P6.1` decision. **(ii)** restarting
backend **14844**: **YES** - at the END of a rung, user told first, a `JSESSIONID` dies with it. **Ruling D3**: **option
B - one RFC-9457 `ProblemDetail` for every error**, which is a shipped-behaviour change and therefore owes the frontend a
follow-up and the user a browser ask. **Candidates `D-28` and `D-29`: CLOSED** by the user. **The rung order: adopted**
(sec C below).

**THE LATER BATCH THE SAME DAY (verbatim `logs/p5_f67_answers_20261023b.txt`, rows in `P5-LOG.md` sec 3b): four more
answers and one new candidate.** `P5.8` ask item 4 (the 400 body) is **ANSWERED = the take this writing offered, option
A**: Boot's default stands until `P5.9` lands the one `ProblemDetail`. `P5.8` ask item 3(c), `@NotNull` on `parent` at
create, is answered **THE OTHER WAY: ALLOW NULL**, so no enforcement lands and the shipped tests that keep accepting a
missing parent stand as written. `P5.8`'s browser ask is **ANSWERED AS ONE BATCH** for items 1-9. And the `parent` answer
came with a requirement attached, which opens candidate **`D-30`** (finding **`F9`**, measured in
`logs/p5_f68_rootitems_measurement.txt`): root items must be showable, and today they are not. **`P5.8` ask item 3(b),
content's maximum, is STILL unanswered** - the user's "already said" was searched for in the record and the record has no
such answer (`logs/p5_f67` names the search), so it is re-asked as one line rather than inferred. The restart was told in
its own turn, got no reply at first, and was then ORDERED by the user ("Restart the backend") and DONE at the rung's END:
pid 14844 -> pid 31612, recorded in `docs/P5-LOG.md` sec 1's restart row.

**What is STILL ASKED and is NOT decided here** (the user's alone, restated in `logs/p5_ask_20261023.txt` /
`logs/p5_ask_short_20261023.txt`): the six dev-side `npm audit` highs (`--force` offered, never run);
`@parcel/watcher@2.6.0`'s unrun, unapproved `node-gyp` postinstall; whether the `P4.9-auditfix` process gap becomes
**G62** (**G1-G61 stands** until that answer); **R1** `NVD_API_KEY` (never a keyless download); backend **D6 / D11**;
`SECRETS.md` sec 2 rotation; **R5** remote; **R6** the dumps. And two that this phase opens rather than closes, answered
only when their rung opens: whether `P5.3`'s trashed rows are ever purged on a schedule, and the **Keycloak realm role
mapping** `P5.2` needs (which is where D6 lives, and where locking the user's own account out is a real risk).

---

## B. Recorded, NOT candidates (asked, never fixed by this writing - D18)

| # | Finding, measured at this open | Where |
|---|---|---|
| **F1** | Both notes tables print the RAW naive field as the hover title (`:title="props.row.createDate"` - microseconds, no offset). `P4.d18` removed that raw print in HISTORY only; the tables keep it, and `useHistory.test.ts` pins it at 1 per layout | `DesktopLayout.vue:60`, `MobileLayout.vue:57` |
| **F2** | D-28 is **FOUR** markup call sites, not two: each layout also prints `formatShortDate` inside its name-column `q-tooltip` | `DesktopLayout.vue:60` + `:72`, `MobileLayout.vue:57` + `:69` |
| **F3** | The two shipped formatters disagree on a falsy input: the util returns `''`, the dialog's own evaluates `new Date(null)` and prints `1970-01-01` (measured). The dialog's header comment says so and says unifying them is a behaviour change | `dateUtils.ts:2-4`, `HistoryDialog.vue:134-139` |
| **F4** | **A green test suite today pins the defect.** `src/utils/dateUtils.test.ts` calls itself "behaviour DOCUMENTATION, not a wish list" and asserts `2026-10-17T23:30:00Z` -> `2026-10-17` and a `Date` built from 23:30Z -> `2026-10-17`, both of which read `2026-10-18` on this box once the UTC round trip is gone. Any D-28 fix re-points PASSING tests; whether that is allowed is the commit message's job, not a licence | `dateUtils.test.ts:23-28` |
| **F5** | A D-29 deletion breaks two source-text pins that exist to document the shipped shape: `const formatShortDate =` -> 1 and `toISOString` -> 1 (that uncalled function is the ONLY writer of `toISOString` in the file) - **re-checked at the `P5.0b` close and ACCURATE: both line numbers hold on the `70cdc59` tree** | `useHistory.test.ts:679`, `:682` |
| **F6** | Two shipped COMMENTS name the function D-29 removes (`HistoryDialog.vue`'s header comment, `useHistoryPanel.ts:44`) - they must be re-pointed in the same commit so no comment lies about a function that no longer exists (the G36 / G50 family) - **UNDERCOUNT, corrected by measurement: counting them off `70cdc59` answers SEVEN** - `HistoryDialog.vue:39`, `:134`, `:154-155`, `useHistoryPanel.ts:44`, `useHistory.test.ts:518`, `:647`, `:655` (the last asserting the function "is still declared"). All seven are re-pointed inside `f0ce3cb`; the correction lives in `P5-LOG.md` sec 3, this row stays as written so the error is visible | as named |
| **F7** | `backend/src/test` **did not exist**: the backend had ZERO tests while `spring-boot-starter-test` was already a declared dependency. `MASTER_PLAN` put the backend test harness in **P6.5**. **CLOSED BY `11b8532` at rung `P5.8`** - `backend/src/test` exists and answers **32 green tests** in three classes, so `P6.5` starts from a suite. THE OTHER HALF OF THIS ROW WAS WRONG AND IS CORRECTED BY MEASUREMENT: it promised "no install, no new dependency", and `53c9ef2` added `spring-boot-starter-validation` and fetched **8 artefacts from central** (5 new coordinates, `logs/p5_f18_mvnw_list_after_test.txt`, `dependency:list` 143 -> 148 lines). The harness commit itself added no dependency; the DEPENDENCY was its own commit (D18) and it did install | `backend/pom.xml`, `find src/test` -> no such directory (until `11b8532`) |
| **F8** | RECORDED, NOT FIXED (rung `P5.8` opened it, no rung was asked to close it). `frontend/notenode-app/src/api/endpoints/nodeService.ts:6` documents `/notenodes/active` as `NoteController#getAllActiveNodes`. Measured: the path belongs to **`NoteNodeController#getActiveNoteNodes`** (`NoteNodeController.java:59-61`), which delegates to `noteNodeService.getAllActiveNodesSortedByCreateDate()` - the comment names the WRONG CONTROLLER and a method that exists only on the service, spelled differently (the G36 / G50 family: a comment that lies about code) | `nodeService.ts:6`, `backend/.../NoteNodeController.java:59-61` |
| **F9 = candidate `D-30`** | MEASURED, NOT FIXED, and it is the user's own report ("we should be able to show root items, i don't think it works"). **It is TRUE, and a live row proves it**: note `05def414-8418-409a-b5c7-67e8a7d970ef` "RootNote" has `parent_notenode_id` NULL (read-only `GET /notes/sorted`, 9 rows, `logs/p5_f66_root_notes.tsv`) and the shipped SPA has NO path that lists a note whose parent is NULL - `getNotesByParent` is the only notes fetch there is (`noteService.ts:5-9`), and `onNodeSelect`'s own first branch turns "no key" into an EMPTY table (`useBrowseTreeWiring.ts:129-132`). THREE holes, not one (read / create / move), measured with line numbers in `logs/p5_f68_rootitems_measurement.txt`: the SPA refuses a root CREATE (`useNoteNewAndDeleteDialogs.ts:80-83`) and the API cannot express a move TO no parent (`NoteController.java:135` needs a uuid). The NODE half is FINE and is not the bug: a NULL-parent node reaches the root list (`treeOps.ts:74`) and the protected root node's notes load (`/notes/parent/c0b38e2c...`, 217 B). The one accidental path is the search jump, which is P4's **D-11** closed under ruling **D21** "stay silent" | `logs/p5_f68_rootitems_measurement.txt`, `useBrowseTreeWiring.ts:126-166`, `useNoteNewAndDeleteDialogs.ts:80-83`, `useNoteRenameAndMoveDialogs.ts:173-177`, `NoteController.java:31-35` + `:135`, `setup/sql/createSchema.SQL:255` + `:524` |

---

## C. The rungs, in the order they will be taken

**Rung `P5.0` - the two hand-offs (executable now, no backend, no DB, no install). CLOSED: `70cdc59`, `f0ce3cb`,
`71d7d06` and the user's browser batch `A)` - rows in `P5-LOG.md` sec 1. THE ONE HOLE IN IT, named: item 6 of
`logs/p5_browser_ask_d28.txt` asked for a WRITE (a row created before 02:00 local) and the measurement after the answer
reads `same 15 rows, still no row before 02:00` - so the DAY fix has NO positive browser witness and stands on its unit
test plus a browser no-regression.**
`P5.0a` D-28 in `src/utils/dateUtils.ts` + its test file re-pointed and the defect pinned; `P5.0b` D-29 in
`src/features/history/HistoryDialog.vue` + the two pins re-pointed + the two stale comments re-pointed. Exit gate for
the rung: five gates with NO pipes after **each** commit; a capture pair for the rung read with `git diff --no-index`
against `c5e1a61`'s pair; the dist tip re-read FROM `frontend/notenode-app` with a **chain link and an A/B in BOTH
directions** for every commit that changes a bundled file (D-28 changes one; D-29 removes a function that `setup()`
returns, so its bundle effect is MEASURED, not assumed); `logs/p5_*` for every reading; a `P5-LOG.md` row.
**A browser check is owed for what only a browser can see (the day a table cell prints) and ONLY THE USER ANSWERS IT
(G46)** - asked as numbered items written FIRST into `logs/`, one sentence counting as ONE batch.

**Rung `P5.1` - P5.13 - THE FIXED EXECUTION ORDER, adopted by the user 2026-10-23 (`5 I like your order, put it in the
associated plan, we will follow it after`) and re-shaped in ONE place by the `D3 = B` ruling.** Take them in THIS order,
one rung at a time, each with its own gate family, its own pair, its own record row and its own browser ask where a
browser is the only witness:

| # | Rung | In one line | What it needs |
|---|---|---|---|
| 1 | **`P5.8`** - **CLOSED ON CODE, PAIR (TWICE), RECORD, BROWSER BATCH AND RESTART** | a blank or oversized note title now answers **400** in the code AND in the process that is now running; the SPA refuses the 256th character; `content` is STILL unvalidated because that ask is still unanswered, and `parent` STAYS NULLABLE by the user's ruling | landed: `jakarta.validation` + `@Valid`, three request DTOs, `RenameObject` deleted, the SPA cap, **backend's FIRST tests (32, green)**, the rung's pair re-taken against its own code (`86dab44`) and the **RESTART** (14844 -> 31612) - the "no install" plan row is corrected by measurement (F7); what is still owed is browser items 10-11 and item 8's exact text, both the user's |
| 2 | **`P5.12`** | an upload reads its stream ONCE, has a max size and a MIME allow-list | code + mocked unit test; no schema |
| 3 | **`P5.9`** | ONE `@RestControllerAdvice` answering RFC-9457 `ProblemDetail` - the `D3 = B` ruling, moved here so the SPA follows error shapes ONCE | a shipped-behaviour change: frontend follow-up + a browser ask |
| 4 | **`P5.13`** | the history trigger chain targets only the NEWEST unchained row | `CREATE OR REPLACE TRIGGER` -> `setup/sql/` text written first, then applied (ask (i) answered YES) |
| 5 | **`P5.5`** | search stops treating operators/punctuation as magic; `websearch_to_tsquery` | query-building half is code+test; tsvector / `unaccent` half is SQL |
| 6 | **`P5.10`** | `Pageable` on four endpoints + `q-table` wiring | response-shape change (D3 answered), backend restart (answered) |
| 7 | **`P5.6`** | `PUT` / `PATCH` / `POST` verbs, `move` with cycle detection, `/notes/sorted` dropped or paged | SPA and backend must change in the SAME rung and the backend must be RESTARTED for it to be evidenced |
| 8 | **`P5.7`** | `@Version` + `ETag` / `If-Match` so two windows cannot overwrite each other | adds a COLUMN (ask (i) answered YES) |
| 9 | **`P5.3`** | delete becomes trash + restore on the existing `active` flag | new endpoints = payload shapes (D3 answered); **the scheduled purge is still UNASKED** |
| 10 | **`P5.11`** | a `note_attachment` join table | a new TABLE (ask (i) answered YES) |
| 11 | **`P5.4`** | history restore endpoint + `NoteNodeHistory` + `changed_by` | a table + two columns + a backend restart |
| 12 | **`P5.2`** | `@PreAuthorize` on the destructive endpoints | **Keycloak realm role mapping = D6**, and it can lock the user's own account out - ask before writing it |
| 13 | **`P5.1`** | ownership / tenancy: `owner_id` everywhere, every query filtered | the LARGEST blast radius in the repo; bound to the P6 Bearer epic (D16) - do it LAST, not early |

**`P5.8` (position 1) IS CLOSED ON ITS CODE, ITS PAIR TAKEN TWICE, ITS RECORD, ITS BROWSER BATCH AND ITS RESTART** - rows
in `P5-LOG.md` sec 1, sec 2b, sec 4b; its browser half is ANSWERED as one batch (`"A. Browser pass ok"`,
`logs/p5_f67_answers_20261023b.txt`) with two named residues: item 8's exact date-cell text, and items 10-11 which the
restart MADE WALKABLE and which only the user can answer (G46). **THE NEXT RUNG TO EXECUTE IS `P5.12` (position 2)**, and
one consequence of `P5.8` is
written here so `P5.9` does not discover it late: the validation 400 it must fold into the one `ProblemDetail` is, in the
harness, a 400 with NO content type and a 0-byte body (`logs/p5_f33_probe_400_shapes.txt`).

**UPDATED AT THE `P5.14` DOCS CLOSE AND AGAIN AFTER ITS RESTART (G40 - the sentence above is what was true at the `P5.8`
close, and it is marked here rather than retyped):** `P5.12` is still the next rung OF THE 13-POSITION TABLE, and it is
NOT the next rung of the branch. **Rung `P5.14` (candidate `D-30`) is IN FLIGHT on this branch with ONE HALF left: its
five code commits and the applied SQL migration are in, its pair is taken, read, COMMITTED (`0746643`) and RE-TAKEN after
the RESTART (`205a41d`, backend 31612 -> 30112), and its record is written - what is left is its BROWSER half, which only
the user can answer (G46), and one of its items (the 409 seen in the shipped app) could not even be attempted until this
turn. The user ordered that work themselves ("Ok let's do this then right now", and "Ok restart the backend fully"),
which is why it sits outside the table and why the table's order is unchanged for everything else. `P5.12` starts when
`P5.14` closes, or when the user re-rules the order - never before, and never by this writing's choice.

**AND ONE CANDIDATE THE USER OPENED THAT IS NOT IN THIS TABLE AT ALL: `D-30`, finding `F9`, "show root items"**
(`logs/p5_f68_rootitems_measurement.txt`, measured from the user's own words "Allow null, but we should be able to show
root items, i don't think it works check and fix it"). The `check` half is DONE. The `fix` half is NOT WRITTEN because
its shape is the user's and is asked in `logs/p5_f69_ask_followup.txt` item 2: which of the three holes it closes, new
backend endpoint (needs the restart to be evidenced at all) or a SPA-only reading of `GET /notes/sorted`, whether a root
item becomes a tree row (and if it does, the Move dialog reads the SAME tree model, so a synthetic key must be kept out
of `moveTargetKey` or it turns into `/notes/{id}/move/Root` and a 400), and where it sits in the order - before `P5.12`,
after it, or folded into `P5.6` / `P5.10`. **This writing does not pick. Until item 2 is answered the 13-position order
above is unchanged and `P5.12` stays the next rung.**

**THIS ROW WAS WRITTEN BEFORE THE `D-30` RULING AND THREE OF ITS SENTENCES ARE FALSE NOW - named, not retyped (G40).** The
ruling came the same day, verbatim in `logs/p5_f112_answer_d30_ruling.txt`: the user's four answers, the `check` they
ordered (which came back FALSE - `grep -rn "notes/sorted"` over `frontend/notenode-app/src`, non-test, answers ZERO),
their own model ("we force always to have a least a root ... a root node that cannot be deleted") and their adoption of it
("Ok let's do this then right now"). `item 2` of `logs/p5_f69_ask_followup.txt` is ANSWERED by that model and NOT by any
shape this row offered: no new backend endpoint, no SPA-only reading of `GET /notes/sorted`, no synthetic "Root" tree row
and therefore nothing synthetic to keep out of `moveTargetKey`. The three holes (read / create / move) are closed by an
INVARIANT instead - a note cannot be made unreachable, and the last active root cannot be deleted - and it REVERSES the
same user's own earlier "Allow null". The five commits and the applied migration are rowed in `docs/P5-LOG.md` **sec 4c**, as are its two capture commits
(`0746643`, `205a41d`) and the restart between them;
what the ruling does NOT close stays asked: `content`'s maximum, a body naming a parent that does not exist, the menu not
greying Delete out, and finding `F8`'s lying comment.

**The table below this block is the STATE OF THE ASKS AS WRITTEN at the P5 open** - its "BLOCKED" readings name asks that
have since been ANSWERED ((i), (ii), D3) and it is kept as the record of what was unknown then, not as the order of
work. The order above governs. A rung is still never quietly half-done: if a rung's own ask is unanswered, the rung waits.

| Rung | sec 9 item | Executable today? | Why / what it needs |
|---|---|---|---|
| **P5.5** | search quality (`websearch_to_tsquery`, no operator passthrough) | **partly** | the query-building half is code and is testable with a mocked repository; the tsvector / `unaccent` mapping half is SQL -> needs ask (i) |
| **P5.8** | `jakarta.validation` on DTOs + `@Valid` | **yes, additive** | no schema, no payload shape change; blank/oversized title becomes 400 - a NEW error body on a path that today accepts the value, which is D3 territory at the moment the shape of that body is decided |
| **P5.13** | trigger chain targets only the newest unchained row | **no, not alone** | it is a `CREATE OR REPLACE TRIGGER` change -> live SQL, ask (i); its `setup/sql` text can be written without being applied |
| **P5.12** | single-pass upload (no double `getInputStream()`), max size, MIME allow-list | **yes** | code + a mocked unit test; no schema |
| **P5.2** | `@PreAuthorize` on destructive endpoints | **ask first** | it can lock the user's own out: the role mapping is a Keycloak realm change and **D6** is already an open backend ask |
| **P5.6** | `PUT` / `PATCH` / `POST` verbs, `move` with cycle detection, drop or page `/notes/sorted` | **no while 14844 runs the old code** | a verb change makes the SPA and the RUNNING backend disagree; needs ask (ii) |
| **P5.9** | one `@RestControllerAdvice` RFC-9457 `ProblemDetail` | **no** | it is a payload-shape change, and **D3 is the user's unanswered ruling** |
| **P5.10** | `Pageable` on four endpoints + `q-table` wiring | **no** | response-shape change -> **D3**, plus ask (ii) |
| **P5.7** | `@Version` + `ETag` / `If-Match` | **no** | adds a column -> ask (i) |
| **P5.1** | ownership / tenancy (`owner_id` on `note` and `notenode`, every query filtered, `UserEntity` provisioning) | **no** | the largest blast radius in the repo, needs columns (ask (i)) and an authenticated principal, which is the P6 Bearer epic and is bound to **D3** / **D16** |
| **P5.3** | soft delete via the existing `active` flag + trash/restore | **partly** | the flag already exists and the handler change is code; `GET /trash` + restore are new endpoints (a new payload shape, **D3**) and a scheduled purge is a behaviour the user has not been asked about |
| **P5.4** | history restore endpoint + `NoteNodeHistory` + `changed_by` | **no** | needs a table and two columns -> ask (i) |
| **P5.11** | `note_attachment` join table | **no** | needs a table -> ask (i) |
| **P5.1 - P5.13 as a whole** | sec 9's "8-12 days" | - | **P5 cannot be signed off while asks (i) and (ii) are unanswered**; the plan says so rather than pretending a rung is done |

---

## D. The rulebook P5 runs on (inherited, not reinvented)

* **NEVER** restart backend **14844 :8085** *without the user's word* - ask (ii) is answered YES (at a rung's END, told
  first, a `JSESSIONID` dies with it) and that word was given on 2026-10-23: **14844 -> 31612**, done in its own turn with
  no `clean` run (the "same process since P1" chain is broken and that churn is named, not smoothed). Never touch node
  `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`. Never delete or move anything in
  `setup/dumps/` (G7).
* **NEVER** `npm audit fix --force` without the user; **NEVER** install anything without asking (G30); **NEVER** approve
  an install script. Take a stack reading STRAIGHT before any install (the `P4.9-auditfix` gap, G53 family, is an open
  ask about whether it becomes G62 - **G1-G61 stands**).
* **Five gates with NO pipes** re-taken after EVERY commit from `frontend/notenode-app` (G39 / G40): `typecheck`,
  `lint`, `build`, `format:check`, `test`. `npm run typecheck | tail -5; echo "exit:$?"` reports **tail's** status -
  never do it.
* **The dist chain is read ONLY from `frontend/notenode-app`** (G42). `sha256sum -c` runs FROM the directory holding
  `dist/` with the `*` stripped, never `sed` the manifest (G51). A renamed chunk means changed bytes (G41). **A docs
  commit, a capture pair, a test file, a lint-config change and a tag reach no request path and no bundled file: they owe
  NO pair, NO chain link and NO A/B** (G44). A typecheck that is RED leaves `dist/` holding the previous step's
  artefacts, so no dist reading may be taken from a failed build (G53).
* **Commit messages are written FIRST in `logs/`**, ASCII 0, `head -1`'d before use, never amended after they are
  committed (G43 / G40). Docs commits stage **ONLY** their explicit docs paths and take no pair / no browser check / no
  chain line (G44).
* **NEVER** `./mvnw clean` while a rung is open on a RUNNING backend: **14844 :8085 runs out of `backend/target/`**, so a
  `clean` deletes the classes a live process is serving. `./mvnw -o test` / `test-compile` only (and the `P5.8` lesson:
  a stale `target/test-classes` left by a scratch probe can make a later run LOOK like a provider failure - name it and
  re-measure, do not clean). **NEVER** `./mvnw clean verify` without `NVD_API_KEY` (R1 / G8).
* **A fix never rides a refactor and a refactor never rides a fix** (D18). Every candidate id is bookkeeping by this
  writing and is renumbered on one word from the user.
* **Pair diffs are read with `git diff --no-index`** and the hunk count is named from THAT command (G55); DATA is named
  by **byte length + canonical hash**, never a timestamp (G56); harness output is comparable only `--save` vs `--save`
  and canonical hashes only within one harness (G34 / G26 / G21).
* **Browser evidence is the user's, never this writing's** (G46). An ask is written into a `logs/` FILE first; a
  per-number answer counts per item, one sentence counts as ONE batch. A no-browser render claim must say which rung it
  stands on: unit test composing the real data, then the browser (G45 / G46).
* **ASCII 0 in everything this writing adds**, and a MODIFIED line that carries non-ascii is **NAMED**, not retyped
  (the rule HANDOFF sec 0.1's Tags row follows, applied again at `47da459`).
* **Ask, never answer.**

---

## E. Gate recipes (copy-paste, exact - the same block `P4-PLAN.md` sec F uses)

```bash
# E.1 frontend gates, from frontend/notenode-app, exits measured WITHOUT pipes (G39)
npm run typecheck >../../logs/p5_X_tc.txt   2>&1; echo "typecheck exit=$?"
npm run lint      >../../logs/p5_X_lint.txt 2>&1; echo "lint exit=$?"
npm run build     >../../logs/p5_X_build.txt 2>&1; echo "build exit=$?"
npm run format:check >../../logs/p5_X_fmt.txt 2>&1; echo "format exit=$?"
npm test          >../../logs/p5_X_test.txt 2>&1; echo "test exit=$?"
find dist -type f | sort | xargs sha256sum | sha256sum          # FROM THIS DIRECTORY ONLY (G42)

# E.2 capture pair, from the repo root, both read-only, --save vs --save only (G34)
scripts/stack.sh status
SHAPE_LABEL=p5.0-bearer scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p5.0-anonymous.txt
git diff --no-index docs/baseline/smoke-20261023-p4.browser-anonymous.txt docs/baseline/smoke-<today>-p5.0-anonymous.txt

# E.3 fresh Bearer token (secret stays in the git-ignored application-dev.yaml, NEVER printed, expires_in 300)
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never cat the token into a log or a capture
unset SECRET

# E.4 backend build (JAVA_HOME is NOT set in MSYS shells, G11), compile/test only - NEVER a restart of 14844,
# and NEVER ./mvnw clean verify without NVD_API_KEY (R1 / G8)
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
cd backend && ./mvnw -q -DskipTests test-compile
```

**Pass condition for a pair** (`P4-PLAN.md` sec F.2, unchanged): diff exit **1** with exactly ONE hunk on line 1 (the
header; for `shapes.sh` the label is in that line too). Anything else is explained as **code or as data** (G27) before
continuing. The two protected fixtures (`/notes/parent/c0b38e2c...` 217 B / `219af245476f2fe0`,
`/notesHistory/dba2c8c7...` 963 B / `3333fe863490ae5d`) are re-proved byte-identical at every pair.

---

## F. What "P5 done" means, and what cannot be signed off yet

1. `P5.0` is closed when: both commits exist, gates are green on each committed tree, the pair is taken and read, the
   chain link (or the measured absence of one) is recorded with its A/B both ways, `P5-LOG.md` has the row, and the
   **browser answer for the day the tables print is the user's own** - not this writing's. **Read against that list at
   this close: MET - the two commits, gates 0 / 0 / 0 / 0 / 0 on each committed tree, the pair taken and read (both halves
   exit 1 with ONE hunk on line 1, no probe moved), the chain link `11521fbb...` -> `998fecc4...` recorded with its A/B
   run BOTH ways, `P5-LOG.md` holding the rows, AND the browser answer given by the user as ONE batch (`A)`:
   desktop table day, desktop hover day, mobile table and hover, the History date cell after the deletion, clean console.
   **So `P5.0` IS CLOSED - on a browser NO-REGRESSION, with item 6 (a WRITE) unanswered and no positive browser witness of
   the day shift, and with both candidates still the user's to close.**
2. `sec 9`'s remaining rungs are closed one at a time, each with its own gate family, its own record and its own
   browser ask where a browser is the only witness. **`P5.8` was closed that way on its code and pair - five commits,
   gates 0 / 0 / 0 / 0 / 0 with gate 6 (`./mvnw -o test`, adopted by answer 6A) after every one, a pair whose both halves
   exit 1 with ONE hunk on line 1, and one chain link read in both directions - and it is SINCE CLOSED FURTHER: the
   browser half answered as one batch, the restart done on the user's word, and the pair re-taken against the rung's own
   code (`86dab44`, both halves again exit 1 with ONE hunk on line 1, no probe moved). What is still not the writing's to
   claim is written in `P5-LOG.md` sec 4b rather than counted as done: browser items 10-11 and item 8's exact text.**
3. **`MASTER_PLAN` sec 9 WAS not sign-off-able while asks (i) live SQL, (ii) the backend restart and ruling D3 were
   unanswered - all three are ANSWERED 2026-10-23** ((i) YES, (ii) YES, D3 = B, the one `ProblemDetail`), and the fixed
   execution order above replaces the "blocked" readings written at the open. What still gates the phase: `P5.2`'s
   Keycloak role mapping (**D6**), `P5.3`'s unasked purge question, and the P6 Bearer dependency inside `P5.1`. That is
   written here so a later session does not discover it as a surprise.
4. A tag at the phase close is **asked, never created ahead of the merge** (the shape `v0.3.0-frontend-split` and
   `v0.3.1-typescript7-strict` took). Neither existing tag is moved.
