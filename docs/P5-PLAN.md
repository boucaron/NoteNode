# P5 - Fixing the data and the API: what is left to do

Everything in this file is unfinished work. Nothing that is already done and tested is described here - the history of
this branch holds that. If you need the older detail: `git log --oneline 1f59048..HEAD` lists every change of this
phase, and `git show 0e8c0d8:docs/P5-LOG.md` is the last version of the record file that used to hold the finished
work (it is deleted now, on your word: "remove anything that is done, I don't want any bloat").

This file is meant to be read on its own: the commands are inside it, the numbers are inside it, and every term used
here is explained here.

**Where we are.** This phase fixes how the app stores data and how it answers requests. Fourteen pieces of work were
planned, and a fifteenth was added later on your own instruction. Five are closed and are not described here because
the branch history holds them: the dates shown in the note tables, the note-title checks, the upload size and
file-type limits, protecting the top of the folder tree (added out of order, on your own instruction), and the one
standard answer for every error, which you closed on 2026-10-25. The sixth is the history chain piece - its history
trigger fix and its create-identifier refusal - which you closed on your word of 2026-10-25; its folder-history read
side is a separate piece that has not started. Nine have not started. The recycle bin piece has its backend half
committed and its browser half not started.
The section numbers keep a gap: the section that held the error-format work is removed now that the work is closed, so
the sections run 0, 2, 3, 4, 5, 6, 7.

## 0. If a session stopped here - resume point (rewritten 2026-10-25, after the marking delete was committed)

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

**The history chain piece is CLOSED, on your word of 2026-10-25.** Its chain-holding half - the trigger fix, the
refusal of a create that names an identifier the database does not have, their tests, their live proof and their shape
pair - is in the branch history, and closing a piece was yours alone. Nothing is left to build or restart for it. What
is left of this line of work is one piece: Piece B at the end of section 6, reading the folder history through the
application and showing it. There is no folder-history address in the application today, which is why the folder side
of the chain can only be read out of the database.

**The marking delete and the two restore addresses are committed, so they are not described here.** The recycle bin
piece is not closed and only you close it. Its backend half - a delete marks the row inactive instead of removing it, a
restore
is an ordinary update marking it active again through `PATCH /notes/{noteId}/restore` and
`PATCH /notenodes/{nodeId}/restore`, and `/notes/sorted` and `/notes/search` answer active rows only - is in the branch
history with its tests, its live proof against scratch rows that were created and removed again, and its shape pair.
What is left of the recycle bin piece is the browser half: a trash view and a restore action. That is the recycle-bin
row of section 6, and it needs your word before any new backend code is built and before the backend is restarted.

**What a session that stops here still owes, in order:** (1) ask nothing that is already answered - the history chain
piece is closed and item 18 is answered - and ask anything genuinely open alone, never answered by you; (2) build or
restart nothing without my word, and say so before any restart: new backend code for the browser half of the recycle
bin or for the folder history read side means a rebuild and a restart, a restart is my word alone, and a logged-in
session cookie dies with the process. The one question in this file still without an answer is item 19 in section 2,
what the permissions piece needs from you about the roles in Keycloak, and it is asked before permissions code, not
before other work.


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
and `logs/` stays git-ignored. Your word of 2026-10-25 then cleared the scratch of the session that committed the
marking delete: its seven commit message drafts and its ten frontend check output files were removed, `rm` exit 0,
nothing else touched. What is still there from this phase and was not made by that session, so it stays until you call
it: 15 loose entries - `chk_type.txt`, `chk_lint.txt`, `chk_build.txt`, `chk_format.txt`, `chk_test.txt`,
`named_by_history.sql`, `runsql.sh`, `p5_dist_list.txt`, `badbody`, `p5_gap_proof.sh`, `p5_gap_proof_draft.sh`,
`p5_gap_smoke.txt`, `p5_gap_test.txt`, `p5_gap_test2.txt`, `p5_gap_token` - plus the folder `p5_gap_live` with 71
files holding captured request answers and the identifiers of the scratch rows the gap proof wrote, 126 kilobytes.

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
left. A deleted row is only ever marked inactive and nothing is physically removed for now - no purge path, no
schedule, no removal address; if a removal is ever built, the fate of the history rows that name a folder as their
parent needs a fresh ruling (your words, 2026-10-25).

**Questions still needing your answer in section 2: one, item 19** - what the permissions piece needs from you about
the roles in Keycloak. Partly answered on 2026-10-25: the gate is the single realm role `default-roles-notenode`, no
role means no access anywhere and the role means everything is allowed for now, accounts are made by hand in the admin
console, and the refusal itself is an error answer. Item 18 was the open question before it and you answered it on
2026-10-25: only soft delete, nothing physically removed for now.

**Still open in this phase:** Piece B at the end of section 6 - the folder history read side with its view - which has
not started; the browser half of the recycle bin, since its backend half is built and nothing yet shows a trash or
offers a restore. The permissions piece, row 9 of the order in section 6, has its role-arrival half committed and
running and its gate not built. The history chain piece is closed on your word of 2026-10-25, and the purge question is
ruled - only soft delete, nothing physically removed for now. The rules and commands in sections 3 and 4 apply to all of
it.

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
The history chain piece is CLOSED on my word of 2026-10-25 and item 18 in section 2 is answered - only soft delete,
nothing removed for now - so do not ask either again. Ask me only what is genuinely still unanswered, alone, and never
answer it yourself. Nothing else, no side job.
If I open the folder history read side (Piece B in section 6) or the browser half of the recycle bin, say so before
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
when it names something still unfixed. The numbers you see now run 3, 4a, 5, 7, 10, 11, 16, 18 and 19. Every one of them
names something you have already ruled and left, or a limit of a proof; 18 keeps its number only because it names the
leftovers of a ruling you gave on 2026-10-25. Anything new that needs a word from you gets a number in this section.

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

18. ANSWERED on 2026-10-25, on your word: only soft delete - a marked row stays where it is and is never physically
    removed for now. No purge path, no schedule, no removal address is built, and none is planned. The item keeps its
    number because a piece of it is still unfixed and named here: 5 notes and 3 folders exist only in history, from the
    hard deletes the old code did, and no address of the application can bring those back. If a removal path is ever
    built, what happens to the history rows naming a folder as their parent needs a fresh ruling from you -
    `notenode_history.parent_id` points at `notenode(id)` with no action attached for the delete case, and 13 history
    rows name the root today. No job opened.

**Permissions, and what I need from you before a line of permissions code is written**

19. Your word of 2026-10-25 asked what the permissions piece - row 9 of the table in section 6 - needs. The needs are
    listed below. The decisions stay yours and none of them is answered here. Measured on the live stack on
    2026-10-25, read-only, no restart, port 8080 never touched, no secret printed:

    * The backend asks for nothing but a valid login today. `SecurityConfig.java` makes every address except
      `/login/**` require an authenticated caller and nothing more, and `grep` for `hasRole`, `hasAuthority`,
      `hasAnyRole` and `PreAuthorize` across `backend/src/main/java` finds only
      `KeycloakGrantedAuthoritiesConverter.java:41`, which rewrites every role name it reads from a token as `ROLE_`
      plus that name in capitals. It reads role names from two token claims, `realm_access.roles` and
      `resource_access.<client>.roles`, and merges them into one flat list, so a realm role and a client role carrying
      the same name become one authority.
    * The machine identity the shape and smoke scripts use - client `notenode_backend` through the client-credentials
      grant, account name `service-account-notenode_backend` - carries the realm roles `offline_access`,
      `uma_authorization` and `default-roles-notenode`, and the client roles `manage-account`, `manage-account-links`
      and `view-profile` under `account`. Nothing consumes them today. A permission rule that asks for a named role
      would refuse this identity unless you give it one, and the scripts that take shape pairs would stop answering.
    * No realm definition is tracked in this repository: `setup/` holds `docker/`, `dumps/`, `sql/` and `README.md`,
      and no realm export file exists in the tracked files. Realm `notenode`, its clients and its roles live only
      inside the running Keycloak's own database on port 8081, so nothing in git shows which roles exist or who holds
      them, and I cannot read them without your admin credentials - `docs/SECRETS.md` section 2 item 5 lists the
      Keycloak admin credentials and the Keycloak database password rotation as still open. Reading
      `http://localhost:8081/realms/notenode/.well-known/openid-configuration` answers 200 and names no role;
      `http://localhost:8081/realms/notenode/login` answers 404 on this Keycloak build, so whether self-registration
      is open is not something I measured.
    * The role name you give is `default-roles-notenode`, corrected in the same turn from `default-roles-nodenode`, and
      it is the name that appears in a live token: this realm is `notenode`, and a plain text search of the decoded
      claims for `nodenode` returns nothing. On the only live identity I can read without your admin credentials, the
      realm role names are `offline_access`, `uma_authorization` and `default-roles-notenode`; the first two are
      Keycloak's own built-in names. Asking `http://localhost:8081/admin/realms/notenode/roles` without credentials
      answers 401, so this realm's full role list is not something I can read. What is measured: `default-roles-notenode`
      sits on the machine identity the shape and smoke scripts use, and it does not sit on every account - the account
      you made by hand, `notenodeinvalid`, carries no role at all, read below. A rule keyed on this role separates that
      account from the machine identity, which is the separation this piece needs.

    What I need from you, each one a fact or a decision I do not supply:

    * The role a permission rule is keyed on: ANSWERED on 2026-10-25, your word - `default-roles-notenode`, an existing
      realm role, not a new name. It is read from the `realm_access` claim, so this app's converter hands it over as
      `ROLE_DEFAULT-ROLES-NOTENODE`. What your answer settles: an account that holds this role is not refused, and the
      machine identity the shape and smoke scripts use holds it today, so those scripts keep working and the lock-out
      you warned about is not what this rule creates. What your answer did not settle at the time was whether an account
      exists that does not hold it - and you have since made one that does not: `notenodeinvalid`, measured below,
      carries no roles at all, which is exactly what a live proof of a refusal needs. A trap named now, from reading the code rather than from running it: because the
      converter capitalises, a check written as `hasRole("default-roles-notenode")` looks for `ROLE_default-roles-notenode`
      and never matches what the converter produces, so the check must carry the capitalised form or the converter must
      change.
    * The shape of the refusal: ANSWERED on 2026-10-25, your words - "If the named role I provided you is not matched,
      the user should receive an error." Read against the code as it stands, that is a change and not a description of
      today: no address in `backend/src/main/java` names a role, `SecurityConfig.java` accepts any authenticated caller
      on everything except `/login/**`, and the account `notenodeinvalid` carries no role at all, so today that account
      is accepted everywhere it is pointed. Where the gate is described below answers the scope question: one gate on
      every address, reads with the changes. What stays yours is the number the refusal carries - 403, you are known but
      not allowed, or 401, you are not known - inside the one shared error shape this app already uses for every
      failure. Neither is measured, because today the app asks no caller for any authority, so there is no refusal to
      read.
    * Who holds the role. Measured part: the machine identity the scripts use holds `default-roles-notenode`, and the
      account you made by hand holds nothing at all. Still yours: whether a browser user that signs in through the login
      flow should hold it, and whether accounts you make from now on are given it when they are created.
    * Where users come from: ANSWERED on 2026-10-25, your word - accounts are made by hand in the Keycloak admin
      console, not by self-registration.
    * The live proof of a refusal, stated as a measurement of my own limits and not as a decision for you: it needs two
      identities, one allowed and one refused. The allowed one I already have - the service account of the
      `notenode_backend` client, taken through the client-credentials grant, which holds `default-roles-notenode`. The
      refused one has to be an account that does not hold that role, and I cannot make one: making an account means the
      admin console, which your rules keep out of my hands, or your admin credentials, which are not in this
      repository. I cannot read the account list either, so whether such an account already exists is not something I
      can tell you - the admin role list answers 401 without credentials. A proof also needs a token for that account,
      and that is now measured, on your word of 2026-10-25: this client does answer the password grant, so an account
      you make by hand gives a token with no browser involved. See the next bullet for the account you made and what
      its token carries.
    * The account you made by hand, name `notenodeinvalid`, tried on your word of 2026-10-25. The first three attempts
      were refused: the password grant on client `notenode_backend` answered 400 with `invalid_grant` and the sentence
      "Account is not fully set up", three times identically. That is what this Keycloak answers while an account still
      has a required action open on it - the shape an account takes when an admin sets a password the account has not
      accepted itself, and clearing it is yours alone, in the account's required actions or through one sign-in in the
      browser. Those attempts also measured that this client does answer the password grant, since the refusal named the
      account's state and not the client, and that the account exists in realm `notenode`. I sent no wrong-password
      probe, so the account was never put at risk of the temporary lockout failed sign-ins can trigger. After you
      cleared it, your retry answered 200 with a token good for 300 seconds, and the claims of that token carry no
      roles at all: `realm_access` is null and `resource_access` is null. That settles the two identities a live proof
      of a refusal needs - `notenodeinvalid` on the refused side, holding nothing, and the service account of
      `notenode_backend` on the allowed side, holding `default-roles-notenode`. Nothing was written to this app and
      nothing was read from it during any of this: with no token in hand, no request was made to port 8085, and the
      pinned readings were not touched. Aiming the new token at this app is a separate thing, and it waits on your
      word.
    * Whether role changes are yours to make in the admin console or mine to make through the admin interface: ANSWERED
      on 2026-10-25, your word - yours. Nothing here needs my admin credentials, and your rules give me no browser work.
    * Whether a realm export file should live in `setup/` so that roles and clients can be read in a diff: ANSWERED on
      2026-10-25, your word - yes, I may update or create it. What that answer does not supply is the content: the realm
      lives only inside the running Keycloak, its admin role list answers 401 without credentials, and `setup/dumps/`
      holds a Keycloak archive from an earlier date which I never move or delete. Measured on 2026-10-25, asked about
      directly: I had created nothing there and changed nothing there - `setup/` still holds only `docker/`, `dumps/`,
      `sql/` and `README.md`, and the archives inside `setup/dumps/` were never moved, renamed or deleted. So the file
      can be written from your export or from your admin credentials - which one is yours to say - and who keeps it in
      step is still open too.
    * The browser half of the gate, measured before any of it is written. `SecurityConfig.java` carries two ways in. The
      bearer token path runs this app's own `KeycloakGrantedAuthoritiesConverter`, which turns `realm_access.roles` into
      `ROLE_<name in capitals>`. The other way is the OIDC login path, `oauth2Login`, the server-side session the SPA
      actually uses today, and it reads no Keycloak role at all: measured with `javap` over the jar this build resolves
      (`/c/Users/admin/.m2/repository/org/springframework/security/spring-security-oauth2-core/7.1.1/spring-security-oauth2-core-7.1.1.jar`,
      class `org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority`), the authority that path grants is
      the constant string `OIDC_USER`, read in its constructor bytecode, and no role name is read there. A gate asking
      for `ROLE_DEFAULT-ROLES-NOTENODE` therefore refused every browser session while that was the whole story.

      The role-arrival half was then built on your word of 2026-10-25 - "check and to update the backend so the role from
      keycloak is received" - together with the rebuild you had already allowed. The login path now reads
      `realm_access` and `resource_access` out of the ID token with the same rule the bearer path has always used, adds
      what it finds to the authorities the framework already grants, and adds nothing when the token names no roles. Six
      tests pin it, including the one that pins the capitalisation trap: the authority written is
      `ROLE_DEFAULT-ROLES-NOTENODE`, and a check asking for `ROLE_default-roles-notenode` matches nothing. The suite runs
      green at 104 tests, 0 failures, offline, no clean. The backend was then stopped and started again on your word.
      Read straight after each restart with the service account's token: `/notenodes/active` 970 bytes
      `9f4bc70fca0b73d0`, `/notes/sorted` 2877 bytes, the history of the pinned note 963 bytes `3333fe863490ae5d`, the
      folder list under the pinned node 611 bytes `24c27c4a4a2e5aec` - none of them moved. Read the same way on the
      second restart, with three identities: the service account, the account you named as holding the role, and the
      account that holds nothing - all three answered 200 with the same 970 bytes and the same hash, and a request with
      no token at all still answered 401. That is the measured proof that these rungs add roles and refuse nothing. The
      gate itself is not built and still waits on your word.
    * The second source of the role names, and the measurement that chose it. `OidcUserRequest` extends
      `OAuth2UserRequest`, so the access token Keycloak hands THIS server during the login is in hand as well as the ID
      token - read out of `spring-security-oauth2-client-7.1.1.jar` with `javap`. And read live on this realm: a user
      account answers a direct token request with an access token whose `realm_access.roles` names `offline_access`,
      `uma_authorization` and `default-roles-notenode`, while that answer carries no `id_token` at all. The mapping now
      reads both: the ID token when Keycloak writes roles into it, and the payload of the access token the login itself
      delivered - a value that came from Keycloak's own answer to this server and not from a caller's request. What is
      still NOT measured is what the browser login hands this server: the login grant is a different grant from the
      direct one I can call, and only a real sign-in in the browser shows it. That reading is yours, not mine - no
      browser work here, and browser evidence is yours by your own rule.
    * Whether you still have to set anything in Keycloak: less than it looked. The account you sign in with must hold
      `default-roles-notenode`, because your ruling is that this role is what grants access, and the account kept
      roleless is the one a later refusal proof needs. A mapper that writes the role claim into the ID token is no
      longer required for this backend to read the roles, since the access token already carries them - and I still
      cannot see your console, because the admin role list answers 401 without credentials, so what is already set
      there is not something I measured.
    * The frontend half of the refusal, your word of 2026-10-25: the SPA must answer it in some way. Read from the code
      as it stands, the SPA answers it today in two ways and neither fits a refusal. `src/api/client.ts` carries no
      interceptor at all - its own comment names a 401 handler as a later piece - so every call site handles the failed
      request on its own, and the dialog paths carry network sentences: "Failed to rename node (id=...)", "Error
      deleting node: ...", "Failed to load notes for node ...". A permission refusal would be shown as one of those,
      which is the wrong story. The router guard in `src/router/index.ts` is the sharper case: it asks `/check-auth` and
      on any failure logs "Auth error - redirect to login" and sends the browser to the login page. A caller who IS
      signed in but holds no role would be sent to a login that succeeds and returns them to the same refusal, which is
      a loop. ANSWERED on 2026-10-25, your words: the sentence is "not authorized" - confirmed the same turn, the
      doubled word you typed was a typo - and the shape is an error dialog
      carrying two buttons, one to log out and one to try to log in again. What is still open in that picture: whether
      the router guard keeps bouncing to the login page on this number or the dialog replaces the bounce.
    * Which side handles it, ANSWERED on 2026-10-25, your words: "I want the backend to handle it if possible." Whether
      it is possible for the browser session is measured as far as it can be without a browser and without your admin
      credentials, and the reading is a wall: asking this client for a token head-on for the account `notenodeinvalid`
      returns no `id_token` at all - the answer's own top-level keys are `access_token`, `expires_in`,
      `not-before-policy`, `refresh_expires_in`, `refresh_token`, `scope`, `session_state`, `token_type` - so there is no
      login-token claim set for me to read from this client, and the claim set the browser session would carry stays
      unmeasured. Two ways make the session carry the role, and both need you first: a Keycloak change so the token the
      login flow gets carries the realm roles, or an account you make that DOES hold `default-roles-notenode`, which
      would let me read whether a user token carries `realm_access` at all. Today the only two identities I can read are
      the service account, which holds the role, and `notenodeinvalid`, which holds nothing - confirmed by your word of
      2026-10-25: `notenodeinvalid` does not hold `default-roles-notenode`.
    * What the gate covers: ANSWERED on 2026-10-25, your words - if `default-roles-notenode` is not there the caller has
      no access at all, if it is there every action is allowed, and the finer split comes later. So this is one gate on
      every address, reads with the changes, not a rule per verb. Read against the saved anonymous pair, the
      unauthenticated answers are already 401 on all eleven probe addresses, so the new case your ruling creates is the
      caller who is signed in and holds no role - which is exactly `notenodeinvalid`, accepted everywhere it is pointed
      today. The number the refusal carries is ANSWERED on 2026-10-25, your word: 403, inside the one shared error shape
      this app already uses for every failure. It is not measured yet, because there is no refusal to read until the gate
      is built and the running backend carries it.
    * The escape hatch: who can undo a wrong role rule, and whether locking the machine identity out of the shape
      scripts counts as locking you out as well.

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
* Run the five checks - `typecheck`, `lint`, `build`, `format:check`, `test` - from `frontend/notenode-app` when a
  commit carries a potential change to what the frontend runs. Your ruling of 2026-10-25: "in general we check on the
  frontend if there is a potential change". A commit that touches only documents, saved snapshots or a tag carries no
  such change and owes no frontend run; whether a backend-only commit counts is yours to say when one comes up, and
  nothing today needs that reading. Measure each exit code directly - piping to `tail` reports `tail`'s result, not the
  check's. If `typecheck` fails, `dist/` still holds the previous build: never read a build number from a failed build.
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
  database-level block and not something the application can walk into: a delete marks, and marking leaves the row
  where the history rows point at it. Your ruling of 2026-10-25 is that nothing is physically removed for now, so no
  removal step exists here to wait on. Read 2026-10-25 after that
  deploy: the root `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` is named by 13 history rows - it was 5 before any proof
  scratch was written, and every scratch folder created, changed and then removed under it leaves history behind, which
  is what history does - and `46e2e155-c5c5-4945-9323-e2334c144ecd` (the folder named P4WALK) by 1, so a physical
  removal of P4WALK is refused by the database. Notes are not affected, because no history table points at the note
  table. What would happen to those history rows at a physical removal is a question for a fresh ruling, since no
  removal path exists today.
* **A download loses its file name when the name is not plain ASCII.** Read out of the backend's own log on 2026-10-25,
  at 19:08:49 and again at 19:08:52, after the newest restart: Tomcat answers WARN - "The HTTP response header
  [Content-Disposition] with value [attachment; filename=...] has been removed from the response because it is invalid"
  - and the cause line under it is `java.nio.charset.UnmappableCharacterException: Input length = 1`. The file name in
  those two lines is a screenshot name carrying an accented letter, which I do not retype here because this file stays
  plain ASCII; the raw lines are in `logs/backend.log`, git-ignored. What the browser loses is the name it would have
  saved the download under. Not fixed, and written down here because the permissions piece is about to knock on the same
  address.

## 6. The pieces that are not closed yet, in the order you agreed to

Order agreed on 2026-10-23 ("I like your order, put it in the associated plan, we will follow it after"), with one
change made by your choice of the single error format: it was moved earlier so the app follows one error shape once.
Finished so far: the date fixes, the note-title checks, the upload limits, and the protected top of the tree (that last
one was added out of order, on your own instruction).

| Order | Piece | What it means in plain terms | What it needs from you first |
|---|---|---|---|
| 1 | **History trigger chain** (called `P5.13`) | when a note is edited, the history row links to the newest previous row only | CLOSED on your word of 2026-10-25; what is left of it is Piece B below, and Piece B needs your word before a rebuild and a restart |
| 2 | **Search** (`P5.5`) | stop treating `&`, `!`, `(` and `AND` typed into the search box as database operators | code and a test, then a SQL file |
| 3 | **Paging** (`P5.10`) | long lists come back a page at a time instead of all at once | the answer changes shape, and the backend needs a restart to show it |
| 4 | **Real verbs** (`P5.6`) | updating uses PUT and PATCH, moving a folder checks it cannot create a loop, the "all notes sorted" call is dropped or paged | the app and the backend must change together, plus a restart |
| 5 | **No silent overwrites** (`P5.7`) | two windows editing the same note: the second save is refused instead of winning | a new column |
| 6 | **Recycle bin** (`P5.3`) | deleting marks something inactive, with a trash view and a restore | its backend half is built (a delete marks, `PATCH /notes/{id}/restore` and `PATCH /notenodes/{id}/restore` mark back, `/notes/sorted` and `/notes/search` keep active rows only); what is left is the trash view and the restore action in the browser. The purge question is ruled on 2026-10-25: only
soft delete, nothing physically removed for now |
| 7 | **Attachments belong to notes** (`P5.11`) | a table recording which attachment belongs to which note | a new table |
| 8 | **Restore an old version** (`P5.4`) | bring back a saved version of a note, and record who changed it | a new table, two new columns, a restart |
| 9 | **Permissions** (`P5.2`) | refuse destructive requests from users who are not allowed to make them | how roles are set up in Keycloak - this can lock YOU out, so it is asked before any code is written; the full list of what is needed is item 19 in section 2 |
| 10 | **Every user's own data** (`P5.1`) | an owner on every note and folder, and every request filtered by owner | the biggest change in this repo; it waits for the login work planned in the next phase, so it goes last |

**Ruling of 2026-10-25 on the first piece: the history chain covers both tables, and folder history also gets a read
side and a view.** It closes as two pieces, in this order.

* **Piece A - make the chain hold.** `setup/sql/p5_13_historyChainOneTarget.SQL`, applied to this database, holds the
  six history trigger bodies that the database now runs: after insert, after update and after delete, on the note
  table and on the folder table. Each follow-up update picks the unchained history row with the newest date and
  nothing else, ties broken by the row identifier, which the file names as arbitrary; for the first history row of an
  item the pick finds nothing and touches nothing. A mocked test cannot run a trigger, so proof means running the
  file and reading the rows afterwards, and until Piece B gives the application a folder-history address the folder
  side can only be read out of the database. CLOSED on your word of 2026-10-25 - the refusal of a create that names an
  identifier the database does not have belongs to this same piece and was proven live before the close.
* **Piece B - read the folder history and show it.** A new address `GET /notenodesHistory/{nodeId}`, answering a list
  newest first with id, node id, name, parent id, date, active flag, operation and link: the folder twin of the note
  history address, an unknown id answering an empty list as the note history address does, failures in the one shared
  error format. New back-end code means a rebuild and a restart before it shows, which needs your word, then a re-taken
  shape pair. On the browser side: a folder-history call in the node service, and the existing history dialog reused
  rather than a second dialog built, opened from the folder menu, one folder per dialog, nothing selected means nothing
  opens. `src/models/NodeHistory.ts` is named for folder history but holds the note history interface today, so a
  folder-history interface is added to it. The date text keeps the ruling already written in section 3.

## 7. When this phase can be called finished

* Each piece closes on its own: the five checks re-run on every committed tree that carries a potential change to what
  the frontend runs, with no pipes, the backend test run (no clean), a snapshot comparison against the previous piece's
  snapshot, and your own browser check wherever only the browser can prove it.
* Only you close a piece or a problem.
* The phase cannot be signed off while the Keycloak role question and the login dependency of the ownership work are
  unanswered. The purge question is answered: only soft delete, nothing physically removed for now, and building a
  removal path would need a fresh ruling from you.
* A tag at the end is asked for, never created in advance. Neither existing tag moves. There is no remote repository
  yet, so nothing can be pushed.
* A closed piece leaves its leftover questions in section 2 of this file and nothing else: no story, no snapshot
  reading, no measurement list. The history is the record.
