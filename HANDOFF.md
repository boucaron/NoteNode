# NoteNode HANDOFF (updated 2026-12-19 16:52, at the owner's ordered word "ye" to the asked question "should I
# update HANDOFF.md to cover today's session and commit it this time -- yes or no?". The 18 Dec word "don't commit
# the handoff file about the progress" stood until that word; both words stand here side by side. From this commit
# THIS FILE IS TRACKED: later updates append, house-style, never rewrite committed text.)

STATE re-taken at the writing: branch master, HEAD 82a833d, 15 commits since d36dfed (all one-line messages per the
18 Dec rule, all staged by their own paths, 0 -A, 0 push, 0 tag/branch/merge). 0 remote on this repo. Working tree:
clean save THIS file. Servers live (netstat re-taken): vite [::1]:5173/27100, model server :8080/2948, backend
:8085/28684 (same pid since the 18 Dec 21:46 restart -- the SPRING_APPLICATION_JSON issuer-overrides launch stands;
a bare stack.sh backend restart STILL FAILS until REMAINS row 2(a)), native Keycloak 127.0.0.1:8082/23120, silo
:9000/15964, postgres :5432/7124. Gates: last FULL 7-run green = logs/gate/20261218-212517 (unchanged since); a long
string of frontend-only greens since, newest logs/gate/20261219-134855 (69 files / 1,360 tests / 0). Measured now:
style.css 534 lines, assistant.css 1,635, useMarkdownEditor.ts 638. e2e/.auth/state.json = the owner's 18 Dec 21:52
capture (2,491 bytes) -- dead since ~19 Dec 06:52 per its KEYCLOAK_SESSION cookie; a fresh capture is the
CAPTURE_COMMAND at e2e/helpers/session.ts:55-56, the owner's hand.
MACHINE NOTE unchanged: this machine's JAVA_HOME env names the GONE folder C:/DEVJAVA/jdk-21.0.13.10002-hotspot;
every gate call needs inline JAVA_HOME='C:/Program Files/Eclipse Adoptium/jdk-21.0.13.10002-hotspot'. Renaming the
env value stays the owner's door.

DONE this session (15 commits; each at the owner's ordered word; full detail in the commit texts, the chat record
and logs/gate/):
A. NIGHT CSS family (3): `aae4be7` hljs token map for editor fences (the light github.min.css sheet painted
   #24292e-on-#fff inside the night panel; every shipped token measured >= 3.98 on #2f363d; one substitution
   #1f6feb -> #79c0ff). `25af7e2` fence chip onto a visible face (fence #2c2c32 + 1 px #8b949e border, chip
   #3a3a42; chat-look the owner named). `68f04d9` assistant composer gains scroll bars (its 50vh cap had 0 bar; bar
   on the footer + max-height calc(50vh - 12px) on its editor mount; new composerScroller.test.ts; vitest css door
   widened to read style sheets).
B. EDITOR -> ASSISTANT TRANSFER line (12): Ctrl+Shift+K chord + toolbar AI button, one shared body, one Pinia slot
   (transferStore: sendToAssistant / consume-once / wake). `63967d4` MVP (store + chord + Composer watcher).
   `97a6273` preview-half window-selection fallback (later superseded, named). `fa1a010` the AI toolbar button
   (vditorConfig transferEntry, both bars) + Notify toasts + 3 i18n keys x 9 locales. `617f3de` + `b54470a` the
   Composer consumes only when VISIBLE (getClientRects gate before consume; proven root cause: the always-mounted
   hidden mobile Composer ate the one-shot slot first). `d251358` then `5c33e01` two fence-rebuild attempts --
   BOTH superseded per the owner's word and their live code removed by `2b1b63f`. `2b1b63f` + `b4ec47f` THE SOUND
   BASIS: ask vditor to copy -- bind one-shot copy listeners on the container and its .vditor-reset nodes, fire
   document.execCommand('copy'), read clipboardData text/plain from the event (the vendor's own handlers run
   first: IR copy = lute.VditorIRDOM2Md, index.js:12196), push it. useMarkdownEditor.ts 394 -> 638. `95ad238` +
   `8d5b945` the mobile wake: chip landing on assistant bumps store wakeTick, deferred one render (measured: wake
   landed while the footer was still collapsed -- nextTick fixed it).
C. ONE ASSISTANT BRAIN (`82a833d`, the owner's "Delegate A ... I guess this is the source"): the real break was
   TWO AssistantChat mounts (gt-sm + lt-md) each calling useSession(), which built ALL state per call -- two
   independent assistants sharing only localStorage. Session + request state moved to Pinia stores
   (assistantSessionStore id assistantSession 212 lines, assistantRequestStore id assistantRequest 243);
   useSession/useStoredEndpoint/useStoredKeyModel/useRequestSettings/useModelList became accessors, names and
   callers unchanged; state-writing watches + boot moved into the stores (once per Pinia): /models double-fetch
   2 -> 1 per flip, 4 window drop listeners -> 2 ref-counted, per-mount onMounted boot -> store boot, reply ids
   from one counter. useSession 224 -> 106. Acceptance-pinned: two useSession() calls return IDENTICAL refs and
   write through; live matrix (see below) saw one draft survive a half unmount+remount.
D. Delegated read-only work OUTSIDE this repo, at the owner's word: ScopedChat2 got its OWN composer overflow fix
   `0571bac` there (bar on its 50vh cap + calc(50vh - 13px) on its mount; its gate re-run green 22 files / 122
   tests; its HANDOFF.md left uncommitted there as ordered). Reviewers/analysts behind every batch (hljs review,
   ScopedChat2 checks, the transfer feature analysis that produced option A).
E. TESTERS (delegated, read-only, live app on 5173 with scratch /api stubs, 0 backend writes, 0 login): 4-mode
   matrix (chromium 1280, chromium 412 touch, webkit iPhone 13, webkit 412 no-touch) run twice -- on the mobile
   wake (all 4 modes: transfer lands after the chip) and on the one-brain refactor (all 4 modes: toast, wake,
   draft visible, shared draft survives unmount+remount, 1 fetch per flip, 2 drop listeners total, 0 auto-send).
   Both verdicts PASS-WITH-GAPS (gaps named in FINDINGS).

REMAINS, in order:
1. The owner's acts ONLY: a fresh login capture (state.json dead since 06:52 today; CAPTURE_COMMAND proven at
   session.ts:55-56) then the fresh-page owner's-eye reading: night fence chips + token colors + composer scroll
   bars; the AI-button / Ctrl+Shift+K transfer -- ALL FOUR emulated modes pass, the REAL PHONE is still unconfirmed
   (last live report predates the nextTick fix 8d5b945; hard-reload first); the one-brain draft survival on the
   phone; a REAL Send through /v1 to the 8080 model server; and the 18 Dec owner's-eye list still standing
   (default 300/534/420 desktop row with handles, drag + reload persistence, panel scroller, narrow-window mobile
   reading, mobile pixels still unmeasured).
2. Decisions named, 0 act, the owner's word each: (a) point the git-ignored issuer lines at localhost:8082 -- a
   bare backend restart keeps failing without it; (b) Keycloak client 5173 redirect URI; (c) nginx 8086 /v1 half;
   (d) mobile hardcoded heights (MobileLayout.vue 3 copies); (e) push ScopedChat2 -- remote IS configured
   (github.com/boucaron/ScopedChat2) but this shell has 0 fetched origin/main ref, so the ahead count is NOT
   measurable here; `0571bac` stands unpushed from this machine; (f) rename the stale machine JAVA_HOME; (g) bare
   localStorage apiKey/model keys; (h) editor clamp 248 vs named 250; (i) where the 192 + 140 comment pointers to
   docs/P8-PLAN.md land -- no such file exists; (j) day Send hover 4.47 (assistant.css); (m) the 2 real-Postgres
   testcontainer classes (23 tests, pom.xml excludes) -- default-gate part is a door decision, recipe recorded
   18 Dec; (n) backend review rows standing on PAST rulings (hash-oracle 404-vs-403, upload allowlist deferred,
   oversize spool accepted, CSRF-off cookie session documented; /attachments/list DTO needs a docs/api/openapi.json
   write -- the owner's door); NEW (o) e2e/helpers/session.ts:88 hard-pins Keycloak discovery to :8081 (GONE; live
   answers :8082) -- 3 of 6 noLogin specs die on ECONNREFUSED there, 1-line fix owed a ruling; NEW (p)
   useMarkdownEditor.ts 638 lines, 388 over the 250 aim (gate lists it) -- split decision; NEW (q) useModelList
   keeps 2 deps (endpoint, keyInput) it no longer reads after 82a833d -- cleanup row; NEW (r) preview-half
   selections transfer NOTHING through the copy trick (the vendor preview copy handler clones internally, 0
   text/plain setData, index.js:12494-12502) -- today accepted by the owner's "ok now we are talking it is
   working", stays named.
3. Frontend review rows from 18 Dec still open: hardcoded model default 'Tiel-Coder-35B-A3B-UD-IQ3_XXS' in the
   useStoredKeyModel lineage; 4 storage-key regimes coexist (bare apiKey/model, scopechat_locale, fcp_*,
   notenode.*); 107 console.log calls in non-test src; style.css :80/:276 comments say "vditor 4.0.0" vs the 4.0.1
   pin (file is 534 lines now; those line pointers stand -- additions were appended at the tail); scaffold
   leftovers .my-app-dark/.my-app-day with hardcoded colors in BrowseView.vue:170-181.
4. FINDINGS named, 0 action, each waits its place: roughly 1-in-5 page loads carry a DEAD vditor resize binding
   (predates this session); the editor div lost Quasar's min-width:0 with the col tokens (0 effect measured);
   AttachmentManagerService.java:163 removeObject skips the lazy bucket hook; README:135 "Spring Boot 4.1.2" vs
   pom.xml:4.2.0 half-missed correction; the example username line stands at :18; SetupSqlChain test header cites
   stale pom lines; gate.sh census prints to stdout only, 0 record file; 4 '!important' mentions in style.css are
   comment prose only; docs/RULING-LEDGER and DB-SECURITY-PLAN (left the tree 22 Dec 2026 at eef38fb; reads whole with git show 6e0618e:docs/DB-SECURITY-PLAN.md) still describe the pre-fix sql.init state;
   ScopedChat2's own REMAINS row 1 (Send hover reading) open there; view-layer state stays PER MOUNT BY RULING
   (editing draft, menu surfaces, clipboard flags -- each writes 0 shared state); 4-mode matrix gaps: real devices,
   cross-tab localStorage races, the beginReply abort filter, widths >= 1024 on tablet desktop-mode UAs, and a
   pre-fix counterfactual run.
5. Scratch lives in /c/msys64/Downloads/ (nn_*, untracked, 0 ledger per rule 8). 0 tag, 0 branch, 0 merge, 0 push
   taken anywhere in this session.

## CLOSING ADDENDUM 2026-12-19 16:55 (session end, at the owner's word verbatim: "you are out of context, write
what is done, what remains in the appropriate file. don't do anything else, no babble, no side job... don't commit
the handoff file about the progress")

State at the closing, re-taken: branch master, HEAD 6d1fe2e (the HANDOFF commit itself); working tree clean save
THIS appended section -- left UNCOMMITTED per the word above, the only uncommitted path in this repo. Full 7-run
gate behind the handoff commit: logs/gate/20261219-165437 (backend 2 runs 0, frontend 5 runs 0, dist 540 files
sha256 OK; newest prior frontend-only green logs/gate/20261219-134855, 69 files / 1,360 tests / 0). Servers live
unchanged since the 18 Dec restart: vite 27100, model 2948, backend 28684, Keycloak 23120, silo 15964, postgres
7124. Everything in DONE A-E above stands committed (15 commits d36dfed..82a833d plus 6d1fe2e = 16, 0 push).

REMAINS unchanged, verbatim force: row 1 (fresh login capture + owner's-eye reading, real PHONE transfer check
after a hard reload, real Send on /v1, the 18 Dec panel list) and every decision row 2(a)-(r), 3, 4. Next hand:
start at REMAINS row 1, re-take all numbers, 0 inherit, one-line commits, JAVA_HOME inline at every gate call,
0 push, 0 commit of THIS file's appended sections without the owner's word.

## CLOSING ADDENDUM 2 2026-12-20 (appended at the owner's ordered word "Delegate a worker for 1, 2 and 3", 2 being
## the HANDOFF record; the 18 Dec "don't commit the handoff file" and the 19 Dec "0 commit of THIS file's appended
## sections without the owner's word" both stand until this word, which now covers committing the addenda)

STATE re-taken at the writing: branch master, HEAD 7360e5c; 22 commits since the 19 Dec close 6d1fe2e (all one-line,
staged by path, 0 -A, 0 push -- this repo has 0 remote); working tree clean save THIS file (the 16-line 19 Dec
addendum above joins the history with THIS commit). Gates: newest frontend-only green logs/gate/20261220-182415
(5 runs 0; vitest 78 files / 1475 tests); newest FULL 7-run green stands at 20261219-165437 (0 backend file moved
since). Servers re-taken: backend RESTARTED this day -- pid 8556 on 8085 (profile dev, Started CoreApplication in
5.646 s, /api/notes 401 without token) started by hand, NOT by stack.sh: the bare start still dies on the dead
issuer in the git-ignored application-dev.yaml (row 2(a) OPEN), so the process carries SPRING_APPLICATION_JSON with
the db identity (user notenode_app, 20 chars, 0 value printed) AND the issuer override on BOTH keys to
http://localhost:8082/realms/notenode -- the exact string proven from the live Keycloak discovery document
(.well-known/openid-configuration "issuer"), 0 inherited. vite dev pid 29216 on 5173; model 2948 (:8080), Keycloak
23120 (127.0.0.1:8082), silo 15964 (:9000), postgres 7124 (:5432) unchanged.

DONE this day, past the 19 Dec close (22 commits; one-line messages per the 18 Dec rule):
- 20 commits 6d1fe2e..f1a5f0a: copy-to-editor buttons + reverse transfer slot (dc4be48); docs re-takes incl.
  docs/P8-PLAN.md restored byte-exact (437d9b2, b2d233b, 2ae7770, 1a426b8); stale pin/pom/quasar citations
  re-pointed (763e2c0); queue copy + mobile editor wake (8081cdd); honest toasts + wrap css pin (926b1a4); night
  abc-notation paper (1c89644); gate census writes census.log (8a4cae4); model default resolves from the fetched
  list (2adadf6); ONE storage namespace with one-time legacy copy, 0 deletes (1fa273c); 99 debug logs out + 4
  re-classified (7b985ac); scaffold dead css out (85e0e75); pointer-event swap (e956198); layout clamp ceiling +
  reclamp + drag guard + open/mode flags (afb9140, fbe5f2e rows 1-4); narrow-column toolbar 460 threshold
  (b3c4642); row 7 comment sweep (f1a5f0a).
- 5f11c04 THE STOP ACT (the owner's ordered "Stop button for chat", closing the row 11 finding -- the exact words
  stand in assistantSessionStore.ts: "beginReply aborts only the PREVIOUS stream fetch; there is no user-facing
  Stop"): footer Send slot swaps to a Stop button while busy (v-if/v-else, idle markup byte-unchanged); store
  stopReply()/wasStopped() + stoppedControllers WeakSet + liveControllers ref-count (busy clears only at 0 live);
  the stopped slot KEEPS its partial content + reasoning, marked 'stopped', persisted with saveSession(target);
  error precedence (an error on the slot stands, 0 positive toast); llm.ts final-decode flush (every COMPLETE SSE
  line up to the cut kept; only an unclosed data: fragment dropped -- the "0 byte silently thrown away" overclaim
  re-pointed); .stop-btn mirrors all five .send-btn heads; 3 dictionary rows x 9 locales; 12 paths, +1018/-35,
  77 files / 1466 tests behind it at the time; a delegated review caught the empty-slot + busy-race +
  error-clobber + overclaim items and they are IN this commit.
- 7360e5c BUILT-IN TOOLS DEFAULT OFF (the owner's "I see the thinking tokens, but I don't have the answer",
  first proven on ScopedChat2, ported here): re-measured live on :8080 at this stop -- body WITH tools: 16
  reasoning deltas, 3 tool_calls deltas, finish_reason "tool_calls", 0 content delta; the same body without
  tools: 34 content deltas, finish "stop". This client runs 0 tool loop, so the ON default answered empty.
  notenode.useTools now reads ON only from a stored 'true' (matches what persistSetting stores); reset writes
  false + removes the row. 4 body pins + realCapturedStreamShape.test.ts (5 pins over the byte-exact captured
  stream class: keep-alive comment lines, empty role chunk, reasoning+content order, [DONE], the tool_calls turn
  answers 0 content 0 crash). Gate 20261220-182415 green.
- LIVE RE-PROOF 6/6 PASS on 5173 with the fixes in (scratch ~/Downloads/nn_stop_reproof_20261220/, 18 shots):
  idle 1 send/0 stop; mid-stream stop keeps 70 DOM/71 stored chars + badge stopped + localStorage state 'stopped'
  + toast "Reply stopped, kept: 71"; reload byte-identical; supersede orphan 0 kept 0 in storage, second stop
  kept 55/56; real-shape un-stopped stream completes (278 chars, reasoning panel 475 chars); live body carries
  0 tools by default, the settings box restores both tool names when ticked, 0 console errors, 0 login, 0 real
  8080/8085 request.
- CROSS-REPO: this act traveled to ScopedChat2 -- f0346bc (port), 19eb3de (same tools fault, same fix), 7500e83
  (its handoff); its main stands 3 ahead of origin/main awaiting the owner's manual push (this shell cannot
  answer the credential dialog).

FINDINGS named, 0 action: a stopped partial re-enters the NEXT request as a finished assistant turn (memory.ts
state-blind to 'stopped') -- design consequence 0 one has ruled; the kept-count toast reads content chars only
(stop mid-reasoning says "kept: 0" while reasoning bytes stay kept); the tools box, when ticked, still produces
the no-answer turn (0 tool loop by design); notenode.toolTime/toolInfo keep ON defaults but ride 0 body until the
master toggle turns on; two stale committed pointer eras in assistant.css comments (":137"-era, ":111/:113"-era
readings drifted) named not rewritten.

REMAINS unchanged in force: row 1 (fresh login capture + the owner's-eye list -- now also the Stop button day/night
faces + glyph on 5173) and every decision row 2(a)-(r) -- 2(a) the permanent issuer pointer, 2(o) session.ts:88
:8081 pin (3 of 6 noLogin specs), 2(m) testcontainers, 2(p) editor split, 2(q) useModelList dead deps included --
plus the new named rows above each wait their own place. Next hand: re-take everything here before acting, 0
inherit, one-line commits, JAVA_HOME inline at every gate call, 0 push.

## ADDENDUM 2026-12-21 (THE COMMENT-COMPRESSION AND CENSUS ACT, recorded by the hand that ran it. Append-only: 0 line
## of the text above was edited, moved or removed; `git diff --numstat -- HANDOFF.md` answers 29 added / 0 removed)

WHAT THE ACT WAS, re-taken by command at this stop, 0 inherited. Base `088040d` ("handoff addendum 2", 20 Dec), the
work in the WORKING TREE. `git diff --name-only HEAD -- frontend` answers **50** files: **37** comment-only (36 under
`src/` + `vite.config.ts`, 0 code byte changed -- the comment-stripped transpile proof stands in `REPO_ANALYSIS.md`
section 21) and **13** test files whose pinned counts now read from the new untracked `test/census.ts` (76 lines, **31**
rows, every row read back against `wc -l`: 0 mismatch). Over the 50, `git show HEAD:<path> | wc -l` vs `wc -l <path>`:
**23,375 -> 21,768** (-1,607). Suite re-run here: **78** files / **1,475** tests, 0 failed; `vue-tsc -b --force`,
`eslint .` and `prettier --check .` each clean. Docs carried: `REPO_ANALYSIS.md` 21, `docs/P8-PLAN.md` 133, the
`docs/RULING-LEDGER-2026-11-06.md` 21-Dec block, `docs/STATE.md` 53.

STALE CITATIONS THIS FILE CARRIES for files of that diff: 4 name one, 3 no longer hold, 0 moved BECAUSE of this act --
all were off already at `088040d`. `:13` "useMarkdownEditor.ts 638" and `:79` row 2(p) "638 lines, 388 over the 250
aim": that file answers **796** at HEAD and **608** in the tree (the gap named there is 358 today). `:43`
"assistantRequestStore id assistantRequest 243": **313** at HEAD, **288** in the tree. `:37` "useMarkdownEditor.ts 394
-> 638" is the `2b1b63f` record of 19 Dec and stands as history, per the section-21 ruling. Collisions checked, 0 of
them files of this diff: `:15`/`:61`/`:77`/`:179` "session.ts:55-56" and "session.ts:88" name `e2e/helpers/session.ts`
(re-read, standing, 0 `e2e/` path moved); `:37`/`:82` "index.js:12196" and ":12494-12502" name the vditor vendor
bundle, not `src/router/index.ts`. Non-diff paths drifted on their own: style.css 534 -> **574** (`:80` reads
"vditor 4.0.1" since `763e2c0`), assistant.css 1,635 -> **1,687**, `assistantSessionStore.ts` 212 -> **257**.

RESUME HERE: `REPO_ANALYSIS.md` section 21 + `test/census.ts` are the single source of pinned frontend line counts -- a
doc or ledger number is an as-of-the-day measurement, and a comment cites a symbol or a census row, never a restated
count or its own `:NNN`. State: HEAD `088040d`, 50 frontend + 4 docs paths modified, census.ts untracked, **0 staged,
0 committed** -- committing is the owner's hand. Open rulings: row 2(p), `useMarkdownEditor.ts` at **608** still past
the 500-line redesign ceiling, and census.ts needs an explicit `git add` if the changeset is committed. 0 commit, 0
stage, 0 push, 0 SQL, 0 credential read and 0 browser act by this append. -- 2026-12-21

## ADDENDUM 2026-12-22 (THE STALE-NUMBERS CONVENTION, MADE EXPLICIT. Append-only: 0 line of the text above was edited,
## moved or removed; 0 code path, 0 gate, 0 stage and 0 commit by this append.)

EVERY NUMBER IN A DATED SECTION IS AN AS-OF-THAT-DAY RECORD, NOT A LIVE POINTER. This is the ruling of
`REPO_ANALYSIS.md` section 21 ("a count quoted in a plan or a ledger is the measurement of the day it was
written"), and it covers `HANDOFF.md`, `docs/STATE.md` (its numbered sections are dated), `docs/P8-PLAN.md`,
`docs/RULING-LEDGER-2026-11-06.md` and the dated blocks of `REPO_ANALYSIS.md` itself. A later shrink or split
owes an earlier line 0 edit: dated sections are never rewritten and their numbers stay.

TODAY'S COUNTS HAVE ONE OWNER: `frontend/notenode-app/test/census.ts` (the `EXPECTED_LINES` table its test files
read) and the census of `scripts/gate.sh` (`bash scripts/gate.sh census` re-reads counts and dist, runs nothing).
The 21-Dec 2026 re-take entries correct superseded claims and stand beside what they correct: the
`FRONTEND LINE-COUNT AND :NNN RE-TAKE OF 21 DEC 2026` block of `docs/RULING-LEDGER-2026-11-06.md`,
`docs/STATE.md` section 53, `docs/P8-PLAN.md` section 133 and the ADDENDUM 2026-12-21 of this file.

A CONFLICT RESOLVES IN FAVOUR OF THE CENSUS PLUS THE LATEST DATED ENTRY: doc number against the tree reads
census + `wc -l`; two dated entries against each other, the later one. Code comments cite a symbol or a census
row, never a restated count or their own `:NNN` (section 21's convention, which the 22 Dec split commit
`40df030` followed: its pins moved as re-pointed census rows, 0 restated count). -- 2026-12-22
