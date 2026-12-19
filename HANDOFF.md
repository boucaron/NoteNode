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
   comment prose only; docs/RULING-LEDGER and DB-SECURITY-PLAN still describe the pre-fix sql.init state;
   ScopedChat2's own REMAINS row 1 (Send hover reading) open there; view-layer state stays PER MOUNT BY RULING
   (editing draft, menu surfaces, clipboard flags -- each writes 0 shared state); 4-mode matrix gaps: real devices,
   cross-tab localStorage races, the beginReply abort filter, widths >= 1024 on tablet desktop-mode UAs, and a
   pre-fix counterfactual run.
5. Scratch lives in /c/msys64/Downloads/ (nn_*, untracked, 0 ledger per rule 8). 0 tag, 0 branch, 0 merge, 0 push
   taken anywhere in this session.
