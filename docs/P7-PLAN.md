# P7 - Editor and runtime autonomy. Opening plan, written BEFORE any of its code.

Opened 2026-11-04 ~22:3x on the owner's word **"Open P7"**. `MASTER_PLAN` sec 10's `P7` row and sec 11's six work
items (`P7.1` - `P7.6`) are left exactly as they were written; this file re-measures them and prices them.
Nothing in this file is built, installed, ruled, applied or closed. **Every numbered item is an ASK.**

## 0. If a session stops here -- the resume point, EVERY NUMBER RE-READ AT THIS STOP

- **Repo.** `master` **`58bdedd`**; **66 / 126** commits since `v0.4.0-p5.1-signoff` / `v0.3.5-p5-signoff`; **19** tags;
  `git tag --points-at HEAD` **0**; **0** remotes; **609** tracked files; tracked working text about **1,717,336** bytes;
  `git count-objects -vH`: **8020** loose, pack **857.29 KiB**; tracked file contents total **7,981,435** bytes (about 7.6 MB, `git ls-files -z | xargs -0 cat | wc -c`); porcelain `?? .pi/` and `?? frontend/notenode-app/pi_count.py`
  only, both left untracked since `P6` opened. `frontend/notenode-app/dist/` is **git-ignored** (`!!`).
- **P6 is closed, signed off and tagged.** All nine `P6` rows closed (plan sections 20, 29, 31); `v0.5.0-p6-signoff`
  annotated on `5f77ea2`; landing text written at `0bca005`. `docs/P6-PLAN.md` **734** lines, last section **32** at **712**.
- **Gate records, read as records; none re-run at this opening.** Newest backend pair `logs/gate/20261104-213202`
  (**579 tests / 0 / 0 / 0**, 16.120 s; `verify` 2.063 s, offline `-o`, no `clean`) with the red `logs/gate/20261104-213132`
  beside it; newest frontend `logs/gate/20261104-201757` (five exits 0, **50** files, **1004** tests); newest schema
  `logs/schema/20261104-205405` (**7 / 16 / 15 / 7**, exit 0) and `20261104-205354` (canary, exit 1). **21** gate records,
  **14** schema records on disk. Newest saved capture pair **`p6.x`** against `p5.2.x` at zero payload blocks moved.
- **Stack (re-read, untouched).** postgres **7480** - minio **6648** - keycloak **22696** - backend **35948** - vite **22504**;
  8080 held by pid **26560**, NOT NoteNode (G3). The MinIO **server** version is read out of a record, not out of the
  service: `logs/minio.log:4` -- `Version: RELEASE.2025-09-07T16-13-09Z (go1.24.6 windows/amd64)`.
- **Live database, read read-only at this stop** (`C:/msys64/tmp/p6_r639_fk_live.out`, 16 constraints;
  `p6_r638_p529_live.out`): `p5_29` **applied** -- `notenode_attachments.owner_id` `NO`, `notenode_attachments_pkey
  (sha256_signature, owner_id)`, `fk_note_attachment_signature` absent, the column comment present; `note_history` still
  carries **no** FK on `parent_notenode_id` while `notenode_history` carries `notenode_history_parent_id_fkey`. The
  **7 tables / 15 indexes / 7 triggers** quoted above come from the freshness record, not from a fresh live read.
- **Backend tree.** **40** test java files (39 `*Test.java` + helper `HarnessPageable.java`); **15 of 15** testable
  `service/` classes named; **10** `src/main` files over 250 (tallest `NoteService.java` **1049**); `io.minio:minio`
  **9.0.4** at `backend/pom.xml:118-120`, okhttp **4.12.0** / okio **3.9.0** pins measured satisfied against 9.0.4's own links.
- **Frontend tree, re-measured now.** `src` **165** `.ts`/`.vue` files, **50** test files, **31** `.vue`, **115** non-test;
  **17** non-test files over 250 (tallest `useSearch.ts` **345**); the editor feature folder is **6** files / **1,908**
  lines (`useMarkdownEditor.test.ts` 599, `vditorConfig.test.ts` 426, `useMarkdownEditor.ts` 332, `vditorConfig.ts` 249,
  `noteReadOnly.test.ts` 197, `noteReadOnly.ts` **105**); **10** test files name `vditor`; **7** files name the `/api/attachments`
  literal (**3** non-test: `attachmentService.ts`, `useAttachments.ts`, `vditorConfig.ts`).
- **The Vditor ground, which is what this phase is actually about.** `vditor` pinned **3.11.3** (`package.json:24`) and
  installed **3.11.3**; `node_modules/vditor/dist` is **23,816 KB** carrying **15** renderer groups -- `lute` **3,652 KB**
  (1 file), `mathjax` 6,573 KB, `mermaid` 3,484 KB, `highlight.js` 2,197 KB (254 files), `katex` 1,536 KB (63 files),
  `graphviz` 1,948 KB, `markmap` 836 KB, `echarts` 1,008 KB, `abcjs` 356 KB, `smiles-drawer` 248 KB, `flowchart.js` 124 KB,
  `wavedrom` 88 KB, `icons` 68 KB, `i18n` 56 KB (12 files), `plantuml` 32 KB -- plus `dist/images/emoji` (17 files) and
  `dist/css/content-theme` (4 files). **`public/` holds one file: `vite.svg`. `grep -c cdn` over `src/` answers 0** -- this
  app never sets Vditor's `cdn` option, so Vditor's own default applies: `src/ts/constants.ts:51`
  `CDN = https://unpkg.com/vditor@${VDITOR_VERSION}`, baked byte-for-byte into the built bundle
  `frontend/notenode-app/dist/assets/index-D7yFGQGU.js` (2 `unpkg` mentions: that constant and
  `https://unpkg.com/vditor/dist/images/logo.png`), with **7** `concat(mergedOptions.cdn` asset-loading sites in
  `dist/index.js` and **20** distinct `/js/...` asset path templates. The baked defaults pull the heavy ones first:
  `MATH_OPTIONS.engine: KaTeX`, `HLJS_OPTIONS.enable: true`, content-theme CSS at `${CDN}/dist/css/content-theme`.
  **The editor therefore fetches its parser (`lute.min.js`, 3,652 KB), KaTeX, highlight.js, its language file and its
  theme CSS from `unpkg.com` today.** 13 `https://ld246.com` literals and the `plantuml`/`b3log`/`github` ones sit inside
  the third-party bundle, **not** in this app's own source (`src` external literals: 4 `www.w3.org` SVG namespaces,
  3 `http://localhost`, 1 `https://github.com/boucaron/NoteNode`).
- **The patch, re-measured.** `patches/vditor+3.11.3.patch` exists: **35** lines, **3** hunks (`@@ -85,11 +85,12 @@`,
  `@@ -119,6 +120,7 @@`, `@@ -829,7 +831,7 @@`) against `node_modules/vditor/dist/index.css`, **4** added lines, and
  **all 4 are present verbatim** in `node_modules/vditor/dist/index.css` (48,552 bytes, mtime 2026-10-17 21:32) today.
  `"postinstall": "patch-package"` at `package.json:15`, `patch-package` **8.0.1** at line 36, `postinstall-postinstall`
  **2.1.0** at line 37. **`MASTER_PLAN` sec 11's `P7.3` "today the patch is silently ignored" is false as measured** --
  named in section 8 and in the `MASTER_PLAN` forward block, not edited.
- **Toolchain, re-taken.** `node` **v24.21.0**, `npm` **11.19.0**, `vite` **8.3.4**, `vue` **3.5.44**, `quasar` **2.35.1**,
  `@quasar/extras` **2.1.0**, `typescript` = the alias `npm:@typescript/typescript6@6.0.2` (`package.json:40`). Absent, all
  re-measured: `playwright` / `@playwright` (**0** in `package.json`, **0** in `node_modules`), `openapi-typescript` (**0**),
  `docker`, `docker-compose`, `podman`, `containerd`, `nerdctl` (all absent), `jacoco` (**0** pom / **0** jars / **0**
  `coverage/` dirs), `spring-security-test` (**0** pom / **0** jars).

## 1. What this phase is for, in plain terms

One sentence: **make the editor and everything it renders work without reaching outside this machine.** Today the
application runs entirely locally except for one thing -- Vditor's renderer assets, which come from `unpkg.com` because
this app never sets the `cdn` option and Vditor's default is a public CDN. The rest of the phase is the two loose ends
`P6` named and did not take (the `vditor` patch's intent, and the `/api`-prefixed literals), plus one `P7` item `P6`
already finished by accident (`MinIO 8.6.0 -> 9.x`) and one it never measured (the MinIO **server** version, which a
record does name).

## 2. The rows, in the order I recommend, and what each needs from you first

| Row | Work (its `MASTER_PLAN` sec 11 id) | Ground measured at this opening | What it needs from you first |
|---|---|---|---|
| 1 | **Vendor Vditor's assets** (`P7.1` + `P7.2`) | 23,816 KB sits local in `node_modules/vditor/dist`; `public/` holds 1 tracked file (`vite.svg`); `cdn` set **0** times in `src`; the built bundle names `unpkg.com` twice; 7 CDN-loading call sites, 20 asset paths; tracked file contents total **7,981,435** bytes | a decision about **where the vendored copy lives** (committed, or copied at build time and git-ignored) and whether the whole 23.8 MB or only what this app can trigger |
| 2 | **The `vditor+3.11.3.patch` decision** (`P7.3`) | 35 lines, 3 hunks, 4 added lines, **all applied in `node_modules` today** | a ruling on **intent** (keep and document / delete / re-derive), and only your hand removes anything |
| 3 | **Spike Vditor 3.11.3 -> 4.0.0** (`P7.4`) | 4.0.0 exists and is not installed; the app's editor surface is 6 files / 1,908 lines and **10** test files name `vditor` | a fetch (`npm install`) and, if a branch is wanted, **your word** -- `MASTER_PLAN` sec 13 names `spike/vditor-4`, no branch exists |
| 4 | **MinIO client 8.6.0 -> 9.x** (`P7.5`) | **Already done in `P6`**: pom holds 9.0.4 at `backend/pom.xml:118-120`; server version read from `logs/minio.log:4` = `RELEASE.2025-09-07T16-13-09Z` | nothing to build; a word on whether the server binary is ever touched (it is a different row from the SDK) |
| 5 | **Remove the `/api`-relative assumptions** (`P7.6`) | measured in `P6`: 4173 / 5173 / 8085 answer identically, **0** nginx, **0** compose, `vite.config.ts` 0 `preview` keys; the literal is stored text in **4** of 25 note rows and **20** of 157 saved versions; **7** frontend files name it (3 non-test) | a decision whether to fix for a host that does not exist here -- `P6` closed this row by parking it named |
| 6 | **The "no external CDN" gate** (sec 16 "Rich blocks offline: CDN-dependent -> self-hosted"; risk `R8`) | the built bundle names 2 `unpkg` literals today, so any such check **fails today**, which is the honest starting number; **0** Playwright, and a browser act is your hand | a choice of **how it is asserted on this machine** (static check on the built bundle, a browser reading you perform, or Playwright by fetch) |

## 3. The ASKS, each with the measured cost

**ASK 39 -- row 1, vendoring: measure-first, vendor-all-committed, vendor-at-build-time, or leave open?** Measured:
**(a)** costs one read-only SELECT through the sanctioned runner -- count which renderer blocks the **25** note rows and
**157** saved versions actually contain, so "what this app can trigger" becomes a number instead of a guess; no code,
no dependency, no gate owed. **(b)** copy `node_modules/vditor/dist` into `frontend/notenode-app/public/vditor/dist`
(23,816 KB) and set `cdn: '/vditor'` in `useMarkdownEditor.ts` -- cost: **committed binary assets about 3x the entire
tracked file contents of this repository today (7,981,435 bytes)**, five frontend gate runs owed, a `dist` rebuild, `node_modules/vditor` now duplicated on
disk, and the `public/` tree needing a git-ignore decision either way. **(c)** a build-time copy script
(`scripts/sync-vditor-assets.sh`, which `P7.2` already names) that copies the needed groups from `node_modules` into a
**git-ignored** `public/vditor/dist`, sets `cdn` to a local path, and refuses to run when the copied version does not
match the `package.json` pin (3.11.3) -- cost: one new script, one option line in `useMarkdownEditor.ts`, five frontend
gate runs, nothing committed except the script, and a fresh `npm ci` re-copying rather than re-fetching. **(d)** leave
open. **Recommendation: (a) first, then re-put (b) against (c) with its number attached** -- (b) is the only option that
puts the bytes in git, and this repository has never held a binary asset of any kind (0 tracked files under
`frontend/notenode-app/public/` except `vite.svg`).

**ASK 40 -- row 2, the patch: read it and write its intent, delete it, or leave it?** Its 4 added lines are applied
today; nobody has ever written down what they fix. **(a)** costs a reading (the 3 hunks and the 4 lines, quoted) written
into this plan, and nothing else. **(b)** removal is your hand -- a file under `patches/` is not something this assistant
deletes. **(c)** leave it applied and undocumented. **Recommendation: (a)** -- `MASTER_PLAN` sec 11's own sentence about
it is already measured false, so the cheapest honest act is to say what the patch does.

**ASK 41 -- row 3, the Vditor 4 spike: park, spike in `node_modules` with a fetch, or spike on a branch?** Cost of any
spike: a network `npm install` of `vditor@4.0.0` (a dependency change -- its own ask), the `dist/index.css` import and
the 6 editor files re-checked, and **10** test files that name `vditor` re-run. A branch (`spike/vditor-4`, named by
`MASTER_PLAN` sec 13) is **your word only**; no branch exists and none is made here. **Recommendation: park named** at
this opening, and put the spike as its own ask only after row 1 lands -- a major bump is easier to read when the assets
are already local.

**ASK 42 -- row 4, MinIO: is anything left?** The client half is closed by `P6` (9.0.4 measured in the pom). The server
version is known from a record and the server binary is a row nobody has asked about. **(a)** name it closed and stop;
**(b)** put a server-version ask, which would need your hand (starting or stopping the MinIO process is a restart of a
live service). **Recommendation: (a)** -- nothing here needs doing, and saying so closes a `MASTER_PLAN` item rather
than inventing work.

**ASK 43 -- row 5, the `/api` literals: park again, or make the base path configurable now?** Cost of fixing: a new
env-configured base, changes across **3** non-test files (`attachmentService.ts`, `useAttachments.ts`,
`vditorConfig.ts`), a re-point of the pinned literals in **4** test files, a `dist` rebuild, and a Vditor `upload.url`
that Vditor itself posts (gotcha G44 -- `shapes.sh` never sees that path, so no gate can prove it). The host that would
need it (nginx, any non-Vite host) is measured absent: **0** nginx, **0** compose files. **Recommendation: park named**
-- this is `P6` row 9's link half, already closed once on a three-address reading.

**ASK 44 -- row 6, the assertion: what proves "no external CDN" on this machine?** **(a)** a small static check over the
built bundle (host literals in `dist/assets/*.js`) wired beside `scripts/gate.sh` -- it would answer **FAIL today** (2
`unpkg` literals), which is what a gate is for; cost: one script, one gate run, and the honest limit that a static check
proves **no external host is named**, not that no request is made. **(b)** a browser reading (DevTools network log on the
editor mount) -- only your hand performs it. **(c)** Playwright, which is an `npm install` of a new tool and its own ask.
**Recommendation: (a)**, with its limit written beside it, and (b) kept for the day row 1 lands.

## 4. Commands (copy and paste) -- re-read at this opening, not copied blindly

```
bash scripts/stack.sh status                            # postgres 7480 - minio 6648 - keycloak 22696 - backend 35948 - vite 22504
bash scripts/gate.sh all                                # five frontend runs + two backend runs, offline -o, never clean
bash scripts/gate.sh frontend                           # row 1 / row 6 work owes this
bash scripts/gate.sh backend                            # only if a backend file is touched (none is named by rows 1-6)
python scripts/schema-freshness.py                       # hand-run check, exit 0 today (7/16/15/7), exit 1 as a canary
python scripts/osv-scan.py                               # keyless stopgap; OWASP dependency-check is the real gate and stays parked
bash scripts/shapes.sh && bash scripts/smoke.sh          # the pair; --save only on the owner's word
grep -c '[^ -~]' <file>                                  # ASCII check on every new text before it is staged
git add -- <path>                                        # never -A; .pi/ and pi_count.py stay untracked
```

## 5. Rules this phase carries, unchanged

Everything from `docs/P6-PLAN.md` section 5 and the house word that governs this folder: **re-read state before acting
and never inherit a number** (G40); **one ask at a time**, self-contained, cost attached, recommendation attached, inside
one screen; plain English; **ASCII** in new text, written through scratch and `cat >>`; **never `-A`**, stage by path;
**never `clean`**; backend always offline (`-o`), a network Maven run being its own ask; **no `npm install`, no new
dependency, no fetch** without the ask that names it; committed text is never rewritten -- corrections live in a NEW
section or a NEW block; **soft delete only, no purge path, nothing removed**; no live service contacted without the ask
that names it (MinIO 6648, backend 35948, foreign 8080 / 26560); **only the owner rules, closes a row, signs off, tags,
pushes, branches, types a login or applies `setup/sql`**; scratch numbers never reused (`p6_rNNN` forward, `p7_rNNN`
opens with this phase).

## 6. What this phase may not do on its own

No `npm install` and no dependency of any kind (rows 1, 3, 6 each can name one). No `node_modules` edit. No new
committed binary without the word that prices it. No branch (`spike/vditor-4` stays a name). No restart of minio, keycloak,
postgres, backend or vite. No `setup/sql`, no SQL write, no data write, nothing removed. No tag, no push (**0** remotes).
No browser act, no login. No `patches/` removal. No edit to any sentence already committed in `MASTER_PLAN`, `README`,
`P6-PLAN` or the phase logs.

## 7. When this phase can be called finished

Not before row 1 is ruled and landed in some form. Then, measured rather than asserted: the built bundle names **no
external asset host for the features this app actually uses**; `useMarkdownEditor.ts` sets a local `cdn`; the copy is
version-locked to the `vditor` pin so a mismatch refuses; `scripts/gate.sh` still answers exits 0 on the tree it runs
on; the patch carries a written intent or a written removal; and rows 3, 4, 5 each stand ruled -- spiked, closed, or
parked with their reopen trigger named. `MASTER_PLAN` sec 10's `P7` gate ("app fully functional with **no external
CDN**") is closed by the owner's word, and by nothing else, and a `P7` sign-off does not make `sec 16`'s other `P6`
columns true: coverage, containers, Flyway, typed client, hosted CI and Playwright are still `no`.

## 8. Named at the opening, so a later session does not re-open what is already closed

- **Closed, not to be re-opened:** `P6` rows 1-9 (plan sections 20, 29, 31); the `MinIO 8.6.0 -> 9.x` half of `P7.5`
  (pom **9.0.4**); the live half of `ASK 30` (backend **35948** on Boot 4.1.2 + minio 9.0.4); `P7.6`'s proxy question as
  `P6` row 9's link half (three-address reading, `P6-PLAN` sections 27-28).
- **`MASTER_PLAN` sentences measured stale at this opening, named rather than edited:** `P7.3`'s "today the patch is
  silently ignored" (**the patch is applied**, 4 of 4 added lines present); `P7.5`'s "8.6.0 -> **9.0.3**" (the pom holds
  **9.0.4**, which `MASTER_PLAN` line 38's own evaluate-in-P7 row anticipated); sec 11's `P7.2` "script
  `scripts/sync-vditor-assets.sh`" (**that script does not exist** -- `ls scripts/` answers 0 hits); line **325**'s "TS
  pinned at 5.9.3" (`package.json:40` pins the alias `npm:@typescript/typescript6@**6.0.2**`); sec 16's "Frontend tests:
  Vitest ... + **3 Playwright flows**" (**0** Playwright installed).
- **Still owed, still yours:** the `note_history.parent_notenode_id` FK ruling at `psql`; `docs/SECRETS.md` section 2
  rows 1, 3, 4, 5, 6 (row 2 DONE 2026-10-17) and `NVD_API_KEY` (absent today); `docs/CHANGELOG.md` (ruled parked,
  absent); the two untracked paths `.pi/` and `frontend/notenode-app/pi_count.py`; the coverage number (`jacoco`,
  `spring-security-test` -- `P6` row 6's two named-not-taken fetches); the 17 frontend and 10 backend files over 250.
- **Ask numbering, so nothing collides:** `ASK 1-38` are consumed (`P6` and its two correction acts). **This opening
  puts `ASK 39` to `ASK 44`, one per row, and `ASK 39` is the one put to the owner now.** Scratch numbering continues at
  `p6_rNNN` for the record of this act and starts at **`p7_r1`** for `P7` work.

---

## 9. 0.1 ASK 39 RULED "(a)" -- ROW 1'S MEASURE-FIRST HALF IS RUN: stored content asks for **NO** renderer bundle at all, and the three assets every editor mount does fetch from `unpkg.com` are `lute.min.js` **3,739,251** B, `js/i18n/en_US.js` **2,419** B and `js/icons/ant.js` **42,983** B -- **3,784,653** bytes, not 23,816 KB -- 2026-11-04 ~22:5x -- **A MEASUREMENT ACT: two read-only queries through the sanctioned runner, no code file, no gate owed, no dependency, no fetch, no restart, no row ruled, no row closed.**

**THE WORD, AND WHAT IT DID NOT OPEN.** ASK 39 was put with four options -- **(a)** measure first, **(b)** vendor all 15 groups into git, **(c)** vendor at build time outside git, **(d)** leave open -- with the recommendation **(a)**, and the owner answered **"a"**. "(a)" chose neither shape: **(b)** and **(c)** are still unchosen, and they are re-put as **ASK 45** with the number this measurement produces. What the answer did NOT open: a `scripts/` file, a `cdn` change, an `npm install`, a `node_modules` change, a `public/` write, a gate run (none is owed -- no code file), a pair, a restart, a tag, a row closed, or the asking of rows 2-6 (`ASK 40`-`ASK 44` stay reserved exactly as section 3 priced them).

**ASK NUMBERING, said before anyone reuses a number.** Section 3 already prices `ASK 40` through `ASK 44` for rows 2-6, so those five numbers are **taken even though they have not been put**. Row 1's shape half therefore takes the next free number: **ASK 45**. This is the same collision rule that turned a "ASK 29" into `docs/P6-PLAN.md` section 27's ASK 33; it is applied before the fact here rather than corrected after it.

**THE QUERY, AND THE HALF THAT ERRORED, both in the record.** `C:/msys64/tmp/p5_r144_query.sh p7_r1_renderer_scan.sql p7_r1_renderer_scan.out` (exit 0 overall, **30** lines of answers) -- but its third SELECT failed: `ERROR: function lower(text[]) does not exist`, because `CROSS JOIN LATERAL regexp_matches(...) AS m(lang)` hands back a **`text[]`**, not a text. Fixed as `lower(m.lang[1])` in `p7_r3_fence_tokens.sql` + `.out`, which returned **0 rows, 0 bytes of output, no stderr**: **there is not one fenced-code language token in the stored content.** A working answer to the same question came from the fourth SELECT the first time, so the measurement was not blocked, and the error stands in `p7_r1_renderer_scan.out.err` rather than being deleted.

**WHAT THE DATABASE ANSWERED (`p7_r1_renderer_scan.out`).** Content lives in **`note.content`** and **`note_history.content`** only -- `notenode` and `notenode_history` carry `name`, not content. Rows: `note` **25** (**20** active), `note_history` **157** (**142** active), `notenode` **11** (10), `notenode_history` **44** (39). Across **182** content bodies: rows/versions containing ```` ``` ```` at all -- **0 of 25** and **0 of 157**; ````mermaid / sequence / gantt / pie / journey```` **0**; `flowchart` **0**; `graphviz / dot` **0**; `echarts` **0**; `markmap` **0**; `abc` **0**; `plantuml` **0**; `smiles-drawer` **0**; `wavedrom` **0**; `$$` math **0**; `\(` or `\)` math **0**. The markdown that IS present: image links `![..](..)` in **24** bodies and plain links `[..](..)` in **24** -- the attachment links, which resolve to `/api/attachments/download/...` on this machine and need **no** Vditor asset.

**THE THREE FETCHES EVERY EDITOR MOUNT MAKES, read out of `node_modules/vditor/dist/index.js`, not inferred.** **lute**, the markdown parser itself, at line **16499**: `addScript(mergedOptions._lutePath || mergedOptions.cdn + "/dist/js/lute/lute.min.js", "vditorLuteScript")`. **i18n**, at lines **16106-16109**: `addScript(cdn + "/dist/js/i18n/" + mergedOptions.lang + ".js")`, whose `.catch` writes the editor's own error tip `GET .../dist/js/i18n/en_US.js net::ERR_ABORTED 404 (Not Found)` -- this app sets `lang: 'en_US'` (`useMarkdownEditor.ts:149`), so that literal is what would be printed if the CDN were unreachable. **icons**, at line **16532**: `addScriptSync(cdn + "/dist/js/icons/" + mergedOptions.icon + ".js")`, the default `icon: "ant"` measured in the same file. Sizes from the tree: `lute.min.js` **3,739,251** B, `i18n/en_US.js` **2,419** B (the `i18n` group holds 12 language files, 56 KB; only `en_US` is loaded), `icons/ant.js` **42,983** B (the group holds `ant.js` and `material.js`, 68 KB; only `ant.js` is loaded). The set actually fetched at every mount is **3,784,653 bytes**.

**THE OTHER TWELVE GROUPS ARE REACHABLE ONLY BY CONTENT, AND THE CONTENT DOES NOT REACH THEM.** `mathjax` (6,573 KB), `mermaid` (3,484), `highlight.js` (2,197 over 254 files), `graphviz` (1,948), `katex` (1,536 over 63), `echarts` (1,008), `markmap` (836), `abcjs` (356), `smiles-drawer` (248), `flowchart.js` (124), `wavedrom` (88), `plantuml` (32) -- together **18,430 KB** of the 23,816 KB -- sit behind fences and math this database does not contain. Vditor's baked defaults (`MATH_OPTIONS.engine: KaTeX`, `HLJS_OPTIONS.enable: true`) make them reachable, not reachable-now. **The reopen trigger is written so a future session does not read this as a permanent fact: one note the owner writes with a ````mermaid fence`, a `$$` block or a fenced code sample makes one of those twelve a runtime fetch, and this measurement would have to be re-taken.**

**THE MEASUREMENT ALSO FOUND AN ESCAPE HATCH, and it is not the `cdn` option.** `_lutePath?: string;` is a documented member of Vditor's own options type (`dist/types/index.d.ts:695`), and line 16499 reads `mergedOptions._lutePath || cdn + "/dist/js/lute/lute.min.js"`. So the single heaviest always-fetched asset -- 3,739,251 bytes, 98.8 % of the always-fetched set -- can be pointed at a local path **without** changing `cdn` at all. `ASK 45` prices that against the `cdn` route.

**WHAT (a) DOES NOT DECIDE AND DOES NOT CLOSE.** It does not choose **(b)** or **(c)**; it does not write `scripts/sync-vditor-assets.sh`; it does not touch `useMarkdownEditor.ts`, `public/`, `package.json` or `node_modules`; it does not close row 1, row 4's MinIO item, or any `P6` leftover; it does not make the "no external CDN" gate true -- the built bundle still names `unpkg.com` twice (`frontend/notenode-app/dist/assets/index-D7yFGQGU.js`), and that is exactly what `ASK 44`'s static check would fail on today. It also says nothing about whether a **browser** fetches anything, because no browser act was performed and none is owed by a query.

**NO GATE OWED, NO PAIR OWED, NO RESTART.** No file under `frontend/` or `backend/` is in this commit, so `scripts/gate.sh` was not run and nothing was re-run; the records stand (`logs/gate/20261104-213202` newest backend, `20261104-201757` newest frontend, `logs/schema/20261104-205405` newest schema). No pair owed: no address, status code, body shape or Content-Type could move -- the reads were `SELECT`s over `note` / `note_history` / `notenode` / `notenode_history` columns and counts, **no row content was printed** and no value left the query. Stack re-read after the act: postgres **7480** - minio **6648** - keycloak **22696** - backend **35948** - vite **22504** - 8080 pid **26560** (foreign, G3). **19** tags stand, `--points-at HEAD` empty, **0** remotes.

**STATE, RE-READ BEFORE AND AFTER (G40).** Before: `master` **`3c49c83`**, **67 / 127** commits (since `v0.4.0-p5.1-signoff` / `v0.3.5-p5-signoff`), 19 tags, **0** remotes, porcelain `?? .pi/` and `?? frontend/notenode-app/pi_count.py` only, `docs/P7-PLAN.md` **195** lines (sections 0-8, no ruling section yet). After this commit: **68 / 128**, `docs/P7-PLAN.md` **195 -> 223** lines with **0** deletions, section **9** at line **199**. ASCII: `grep -c '[^ -~]'` answers **0** on this section, on the commit message and on the ledger block.

**NOT DONE AT THIS ACT.** No code file read into a change, no file written under `frontend/`, `backend/`, `scripts/`, `public/` or `patches/`; no `npm install`, no dependency, no fetch, no network run outside the local database socket; no `node_modules` edit; no write to the database, no `setup/sql`, no `ALTER`, no `DROP`, no data read beyond counts and presence tests; no gate run, no `mvnw`, no `clean`, no `dist` rebuild, no census re-take; no pair, no `shapes.sh` / `smoke.sh`, no token, no login, no browser act; no restart, no container; no tag, no branch, no merge, no push (**0** remotes); nothing removed, no purge path; **no row ruled and no row closed** -- row 1 stays open and unruled until `ASK 45` is answered. **Never `-A`**: **ONE** path staged BY path (`docs/P7-PLAN.md`).

**SCRATCH used at this act:** `p7_r1_renderer_scan.sql` + `p7_r1_renderer_scan.out` (+ `.out.err`, the failed sub-query kept), `p7_r3_fence_tokens.sql` + `p7_r3_fence_tokens.out` (the fixed token query, **0 rows**), `p7_r2_minimal_asset_set.out` (the byte sizes of `lute.min.js`, `i18n/en_US.js`, `icons/ant.js`, `icons/material.js` and the group listings), plus the `dist/index.js` / `dist/types/index.d.ts` readings quoted above, `p6_r651_p7_plan_section9.txt` (this section), `p6_r652_commit_msg_ask39.txt` (this commit's message), `p6_r653_ledger_block.txt` (the ledger append that follows); `p6_rNNN` keeps carrying the record-keeping numbering for this act. **NEXT FREE: `p6_r654` for ledger work, `p7_r4` for P7 work.** **NEXT ACT: the owner's** -- **ASK 45**, row 1's shape half, priced with the measured numbers: **3,784,653** bytes for what every mount fetches, **23,816 KB** for everything, `_lutePath` as the parser-only route, and the git-ignored copy script as the no-commit route. **`ASK 40`-`ASK 44` remain reserved for rows 2-6, unasked. No row of `P7` is closed; `P6` stands closed, signed off and tagged at `v0.5.0-p6-signoff`.**

---

## 10. 0.2 ASK 45 RULED "(c)" -- ROW 1 LANDS AS A VERSION-LOCKED, GIT-IGNORED COPY: `scripts/sync-vditor-assets.sh` (**77** lines) plus `cdn: '/vditor'` in `useMarkdownEditor.ts`; **532** files / **22,998,549** bytes placed locally with no fetch; five frontend gate exits **0** at `logs/gate/20261104-221332` after a first run that was **NOT green** -- 2026-11-04 ~22:1x -- **ROW 1 IS RULED AND LANDED; IT IS NOT CLOSED. A DEPENDENCY, A NETWORK RUN AND A BROWSER ACT WERE ALL REFUSED BY THIS ACT, AND THE GATE IT OWED IS THE FIVE FRONTEND RUNS IT TOOK.**

**THE WORD, AND WHAT IT DID NOT OPEN.** ASK 45 was put with five options -- **(a)** `_lutePath` only, **(b)** vendor all 15 groups committed, **(c)** vendor all 15 at build time, git-ignored, **(d)** vendor only the always-fetched three, git-ignored, **(e)** leave open -- with the recommendation **(c)**, and the owner answered **"c"**. What it did NOT open: row 1's **closure** (only your word closes a row), `ASK 40`-`ASK 44` (rows 2-6, still unasked and still reserved), a dependency, an `npm install`, a network run, a `node_modules` change, a `patches/` change, a restart, a capture pair, a tag, a branch, a push, or any `P6` leftover. The twelve groups that stored content never triggers came across with the whole-tree copy -- that is what "(c)" bought, priced in the ask as the price of a complete mirror.

**WHAT LANDED (five paths, staged BY path, never `-A`).** `scripts/sync-vditor-assets.sh` **new, 77 lines**; `frontend/notenode-app/src/features/editor/useMarkdownEditor.ts` **+6/-0** (332 -> **338**: the `cdn: '/vditor',` line and its five-line comment); `frontend/notenode-app/src/features/editor/useMarkdownEditor.test.ts` **+10/-3** (599 -> **606**: the re-pointed row title, the re-pointed expectation, and the paragraph naming why); `frontend/notenode-app/eslint.config.mjs` **+5/-1** (98 -> **102**: the `public/vditor/**` ignore with its reason); `frontend/notenode-app/.gitignore` **+5/-0** (24 -> **29**: `public/vditor/`). Total code-and-config change: **+26 / -4** over four existing files plus one new script.

**THE SCRIPT, AND ITS FOUR REFUSALS.** It copies `node_modules/vditor/dist` to `frontend/notenode-app/public/vditor/dist` and refuses, with `exit 1` and a printed reason, when (1) the source tree is absent, (2) the installed `vditor` version is not the `package.json` pin -- **that is the version lock `MASTER_PLAN P7.2` asks for, and the script named by `P7.2` did not exist until this file**, (3) the destination exists without this script's own stamp file -- so it never deletes a directory it did not create, (4) the copy disagrees with the source in file count or byte count. **Three of the four refusals were tested**, in a scratch harness (`C:/msys64/tmp/p7_r6_locktest/`, a fake `package.json` + fake installed package, nothing in the repository touched): pin `9.9.9` against installed `3.11.3` answered `REFUSED: version lock (MASTER_PLAN P7.2). package.json pins vditor 9.9.9; node_modules holds 3.11.3`; a missing source tree answered the `npm install` refusal; a stamp-less destination answered the no-delete refusal **and left the directory standing with its contents intact**. The fourth refusal (the copy-disagreement check) was **not exercised** -- it has no safe trigger on this tree, and it is named rather than claimed.

**THE FIRST RUN, and the rule about removal.** `bash scripts/sync-vditor-assets.sh` answered: `OK vditor 3.11.3: 532 files / 22,998,549 bytes copied into frontend/notenode-app/public/vditor/dist/ (git-ignored)`. `git status --porcelain --ignored` answers `!! frontend/notenode-app/public/vditor/` -- **the copy is ignored and nothing from it will be staged**. **Nothing was removed at this act**: the destination did not exist before the run, so the script's self-replacement path (the one reachable only through its own stamp) never executed. Nothing was fetched: the source is the installed package. The byte total is **22,998,549**, not the 23,816 KB that `du -sk` reported in section 0 -- that figure counts block overhead, this one counts file bytes, and the difference is named rather than quietly reconciled.

**THE GATE, OWED (a frontend source file changed) AND TAKEN -- red first, then green.** The first run, **`logs/gate/20261104-221157`**, answered `frontend:test=1` and `frontend:lint=1`, `GATE NOT GREEN`, and named both causes itself. **(1) Lint picked up the vendored copy**: `29,112 problems` reported against `public/vditor/dist/**` -- `.d.ts` files and bundled third-party code this project neither owns nor edits (`no-explicit-any`, `no-unused-expressions`). Fixed by joining `public/vditor/**` to the `notenode-app/ignores` block in `eslint.config.mjs`, with the count written beside the reason so the next reader knows what the line is for. `public/` itself stays linted. **(2) The budget test pinned this file's line count**: `AssertionError: expected 338 to be 332` in `useMarkdownEditor.test.ts`'s D20 row. Fixed by **re-pointing the pinned number, not shaving the file** (below). The re-run, **`logs/gate/20261104-221332`**, answers `test=0 typecheck=0 lint=0 format:check=0 build=0`, **five exits 0**, **50 test files / 1004 tests** unchanged, and a dist file list of **540** files verifying under `sha256sum -c` (list hash `f0db96d798e61f3ac98a1b46e39e7cf6b49fbe6cbf28e40771ad36ea753bc049`). **No backend run was owed or taken**: no file under `backend/` is in this commit.

**THE BUDGET RE-POINT, said on its own because it is the one number this landing moved against the house aim.** `useMarkdownEditor.ts` **332 -> 338**, **+6 lines, 0 shed** (the `cdn` option, and the five comment lines above it), so the file stands **88 over** the 250-line aim of decision D20, and the test row that pinned 332 now reads 338 with the reason written inside it. The file was not shortened to make the row pass, and the count was taken from the tree rather than predicted. The frontend over-250 census was re-taken after the landing: still **17** non-test files, tallest `useSearch.ts` 345.

**WHAT THE BUILT APPLICATION NOW LOOKS LIKE, measured out of `dist/` after the gate's `build` run.** `dist/vditor/dist/js/lute/lute.min.js` **3,739,251** B, `dist/vditor/dist/js/i18n/en_US.js` **2,419** B, `dist/vditor/dist/js/icons/ant.js` **42,983** B -- the three files section 9 measured being fetched from `unpkg.com` now exist at the path Vditor will ask **this application** for, and the built bundle carries **7** `/vditor` references, one of them `/vditor/dist/images/logo.png`. Two honest loose ends, named rather than smoothed: **(1)** `dist/vditor` holds **533** files / **22,998,603** bytes -- one file and 54 bytes more than the copy, because the script's own marker `.p7-vditor-sync.stamp` lives inside `public/vditor/` and Vite copies the whole public directory. Harmless and git-ignored, but it is a marker riding into a build, and a future act can move it out if you want it out. **(2)** the bundle **still names `unpkg.com` twice**: `https://unpkg.com/vditor@3.11.3` (Vditor's baked `Constants.CDN`, now unused for asset loading because `mergedOptions.cdn` is `/vditor`) and `https://unpkg.com/vditor/dist/images/logo.png` (a baked literal in Vditor's own code, not reachable through the `cdn` option). **That is precisely the distinction `ASK 44` has to be written around: a host named in the bundle is not the same thing as a request made to it, and this landing is what makes the difference measurable rather than argued.**

**WHAT THIS ACT DOES NOT PROVE, and what it does not close.** No browser was opened and no browser act is owed by a copy, so nothing here proves that no request leaves the machine at runtime -- the proof on offer today is static (the files exist at the local path; the option that selects that path is in the source) plus the gate. Row 1 is **ruled and landed, not closed**. `ASK 40`-`ASK 44` stay unasked. Nothing closes for `P6`: the `note_history` FK ruling, the five `docs/SECRETS.md` rows, `docs/CHANGELOG.md`, the two untracked paths, `jacoco` and `spring-security-test` all stand where section 8 wrote them. **No pair owed and none taken**: `shapes.sh` / `smoke.sh` measure the backend's addresses, status codes and body shapes, and none of those could move -- the backend was not restarted (pid **35948**), no backend file changed, and the newest saved pair stays `p6.x`.

**NO RESTART, NO TAG, NO REMOTE.** `bash scripts/stack.sh status` re-read after the runs: postgres **7480** - minio **6648** - keycloak **22696** - backend **35948** - vite **22504** - 8080 held by pid **26560**, NOT NoteNode (G3, untouched). **19** tags stand, `v0.5.0-p6-signoff` still on `5f77ea2`, `git tag --points-at HEAD` empty, **0** remotes. Gate records on disk went **21 -> 23** (the red run and the green run both stay).

**STATE, RE-READ BEFORE AND AFTER (G40).** Before: `master` **`717c0aa`**, **68 / 128** commits (since `v0.4.0-p5.1-signoff` / `v0.3.5-p5-signoff`), 19 tags, 0 remotes, porcelain `?? .pi/` and `?? frontend/notenode-app/pi_count.py` only, `docs/P7-PLAN.md` **223** lines, `useMarkdownEditor.ts` 332, frontend gate records ending `20261104-201757`. After this commit: **69 / 129**, `docs/P7-PLAN.md` **223 -> 251** with **0** deletions, section **10** at line **227**, the five code-and-config paths listed above in the same commit, and `frontend/notenode-app/public/vditor/` git-ignored and untracked. ASCII: `grep -c '[^ -~]'` answers **0** on this section, on the new script, on the two edited config files' added text and on the commit message and ledger block.

**NOT DONE AT THIS ACT.** No `npm install`, no dependency, no network run, nothing fetched; no `node_modules` change; no `patches/` change; no removal of any kind (the script's own replacement path never ran); no `clean`; no backend run of any kind; no browser act, no token, no login, no pair, no `shapes.sh` / `smoke.sh`; no restart, no container; no `setup/sql`, no SQL, no database read at this act; no tag, no branch, no merge, no push (**0** remotes); no row closed. **Never `-A`**: **SIX** paths staged BY path (`scripts/sync-vditor-assets.sh`, `frontend/notenode-app/src/features/editor/useMarkdownEditor.ts`, `frontend/notenode-app/src/features/editor/useMarkdownEditor.test.ts`, `frontend/notenode-app/eslint.config.mjs`, `frontend/notenode-app/.gitignore`, `docs/P7-PLAN.md`).

**SCRATCH used at this act:** `p7_r4_sync_vditor_assets_script.txt` (the script before it landed), `p7_r5_sync_run.out` (the first run's answer), `p7_r6_locktest/` (the refusal harness: fake `package.json`, fake installed `vditor`, three refusals proven, repository untouched), `p6_r654_p7_plan_section10.txt` (this section), `p6_r655_commit_msg_ask45.txt` (this commit's message), `p6_r656_ledger_block.txt` (the ledger append that follows). **NEXT FREE: `p6_r657` (ledger), `p7_r7` (P7 work).** **NEXT ACT: the owner's** -- **`ASK 40`**, row 2: the `vditor+3.11.3.patch` whose four added lines are measured applied and whose **intent has never been written down**. **Row 1 is ruled and landed and is not closed; `ASK 41`-`ASK 44` stay reserved for rows 3-6; no `P7` row is closed, and `P6` stands closed, signed off and tagged.**

## 11. 0.3 ASK 40 RULED "(a)" -- ROW 2'S PATCH GETS ITS INTENT WRITTEN DOWN IN THIS PLAN, AND THE READING FINDS THREE THINGS THAT THE PLAN AND `MASTER_PLAN` BOTH LEFT UNSAID: the intent was already written twice (in `bc8bf26`'s own commit message and at `MASTER_PLAN.md:322`), the patch's output is now a SHIPPED asset because row 1's copy carried it (same digest `30a06e30...` in `node_modules/`, in `public/vditor/` and in `dist/vditor/`), and 2 of its 4 changes duplicate CSS this app already owns at `BrowseView.vue:178` and `HistoryDialog.vue:340` -- 2026-11-04 ~22:2x -- **ROW 2 IS RULED AND LANDED; IT IS NOT CLOSED. THIS IS A READING, NOT A FIX: NO BYTE UNDER `patches/`, `node_modules/` OR any CSS file was changed, moved or deleted.**

**THE WORD, AND WHAT IT DID NOT OPEN.** `ASK 40` was put with three options -- **(a)** read it and write its intent into this plan, **(b)** delete it (your hand only), **(c)** leave it applied and undocumented -- with the recommendation **(a)**. The owner answered **"a"**. What it did not open: row 2's **closure** (only your word closes a row), `ASK 41`-`ASK 44` (rows 3-6, still unasked and reserved), any removal, any `npm install` or `npm ci`, any network run, any `node_modules` change, any `patches/` change, a rebuild, a frontend gate run, a restart, a capture pair, a tag, a branch, a push, or any `P6` leftover. **(a) was chosen with its eyes open about one thing: the option as written in section 3 was justified by a claim that this landing measures false -- see the correction below.**

**THE PATCH, RE-MEASURED AT THIS ACT (every number taken from the tree, none inherited).** `frontend/notenode-app/patches/vditor+3.11.3.patch`: **35** lines, **1,260** bytes, **1** `diff --git` header, **3** hunks (at patch lines **5**, **19**, **27**), **4** added lines, **2** removed lines -- `grep -c '^-'` answers **3** because one of those three is the `--- a/...` header, and that difference is named rather than passed on as a hunk count. The file is tracked, **unmodified**, and touched by exactly **one** commit: `bc8bf26` (2026-10-17 17:43 +0200), whose stat is 4 files, **+622 / -1,831** -- it added this 35-line patch and **deleted** the stale hand copy `frontend/notenode-app/patches/vditor/dist/index.css` (**1,825** lines) in the same commit. Against `node_modules/vditor/dist/index.css` (**48,552** bytes, **1,954** lines), the four added lines now sit at **88**, **93**, **123** and **834**: `--reset-color: #24292e;` (light theme block); `--panel-background-color: #2F363D; /* Very dark gray background - same color as editing */` (`.vditor--dark`, replacing `#24292e`); `--reset-color:  #d1d5da;` (`.vditor--dark`, two spaces after the colon as written in the file); and `.vditor-reset { color: var(--reset-color); }`, replacing a hardcoded `color: #24292e`. Two further `color: #24292e` rules survive the patch untouched at lines **1094** and **1264** -- so the patch reaches three rules, not every rule that names that colour, and that limit is stated rather than assumed.

**WHAT THE PATCH IS FOR -- the intent, in this plan for the first time, transcribed from `bc8bf26`'s message and verified against the diff, not guessed.** Vditor hardcodes near-black text (`#24292e`) on `.vditor-reset`, and `.vditor-reset` is the class the editor's content / preview area carries; on a dark panel that text is unreadable. The patch makes the colour a **theme variable**: it defines `--reset-color` as `#24292e` in the light block and `#d1d5da` in the dark block, and changes `.vditor-reset`'s `color` to read the variable. It also lifts the dark panel colour from `#24292e` to `#2F363D`. Two measurements support the claim that the application cannot reach this through its own CSS: `grep -rn -e '--reset-color' -e 'vditor-reset' src` answers **0 matches** (the app's source never names the class or the variable), and `grep -rniF '#24292e' src` answers **0 matches** (the app never uses that near-black anywhere) -- so an app-side `color:` override would fight the library rule directly instead of flowing through a variable the library already reads. The second half of the intent is about why the old file was not kept: as a whole-file replacement of 3.11.3's CSS it is a **161**-line diff that deletes 3.11.3's **20** new `callout-*` variables (light and dark), and callout blocks are part of this UI -- so the change was re-applied by hunk on 3.11.3 and regenerated as a real `patch-package` patch, and the hand copy was deleted. The commit stat above is the record of both halves.

**THE CORRECTION (a NEW section, because committed text is never rewritten).** Section 3's line for `ASK 40` says "**nobody has ever written down what they fix**", and the ledger block that put this ask (`p6_r656`) says its "intent never written down". **Both are measured false at the act that puts the ask**, and the correction lives here instead of in an edit to section 3. The intent was already written, twice, and both writings predate this landing by 18 days: **(i)** the body of `git log -1 bc8bf26`, which quotes all four changes and states the reason outright -- "vditor hardcodes near-black text in the preview/content area, which is unreadable on a dark panel" -- plus the `callout-*` regression argument; **(ii)** `docs/MASTER_PLAN.md:322`, the `P2.5` done row, which goes further and already concludes that **only the `--reset-color` hunks are load-bearing** and names the patch a "candidate for folding the patch into the app CSS". What genuinely did not exist anywhere is a **home for that intent in the plan that governs this row**: at the moment of the ruling this file held sections **0-10** (last heading, line **227**) and **no section 11**. So the true statement was "the intent was never written down *in `docs/P7-PLAN.md`*", and this section is that writing. The `ASK 40` option **(a)** is therefore cheaper than section 3 priced it: the act is transcription plus fresh measurement, not discovery.

**WHAT ROW 1'S LANDING DID TO THIS PATCH -- the new fact, and the reason row 2's question got bigger one hour after row 1 landed.** `sha256sum` answers one digest, `30a06e30fc9bfb038eff06f97cbdf5669daad79510e8cece19f417186c343aa8`, for all three copies of that CSS: `node_modules/vditor/dist/index.css`, `frontend/notenode-app/public/vditor/dist/index.css` (the git-ignored copy row 1 created) and `frontend/notenode-app/dist/vditor/dist/index.css` (the file the built application serves); `cmp` answers **IDENTICAL** on the first two. The patched CSS therefore now travels in three places -- the dependency, the vendored tree, and the built bundle's served assets -- and **no act ever decided that it should**; row 1's whole-tree copy carried it silently. That is recorded here so a later ruling on this patch is not made in ignorance: a decision to change or drop the patch is now also a decision about a shipped file, and it would owe a rebuild and the frontend gate, which a decision about a patch sitting only in `node_modules` would not.

**WHAT DUPLICATES CSS THIS APP ALREADY OWNS (measured today: 2 of the 4 changes are duplicates in effect).** `src/views/BrowseView.vue:178` and `src/features/history/HistoryDialog.vue:340` each hold `--panel-background-color: #2f363d; /* Very dark gray background - same color as editing */`, with a commented-out `#d1d1d1` line directly above each (lines **177** and **339**). The patch's line **93** sets the same colour for `.vditor--dark` and its trailing comment is **word-for-word the same sentence** as the app's two -- only the hex case differs (`#2F363D` in the patch, `#2f363d` in the app). So the panel-colour half of the patch and the app's own CSS say the same thing twice, and `MASTER_PLAN.md:322`'s conclusion -- only the `--reset-color` part (lines **88**, **123**, **834**) carries weight -- is confirmed by the tree. **NOT DONE AT THIS ACT, because none of it was asked:** folding the patch into app CSS, dropping the duplicate hunk, re-deriving the patch, or testing what happens if the patch is not applied. Each is its own decision, on its own ask.

**WIRING, RE-MEASURED (so nobody has to re-derive it).** `frontend/notenode-app/package.json`: `"postinstall": "patch-package"` at line **15**; devDependencies `patch-package 8.0.1` at line **36** and `postinstall-postinstall 2.1.0` at line **37** (line **46** also records `"postinstall-postinstall@2.1.0": true`); the pin `"vditor": "3.11.3"` at line **24**; the installed package reports `"version": "3.11.3"`. One honesty note: `grep -rl 'patch-package' logs/` answers **empty** -- there is **no** log record on disk of `patch-package` running, so today's proof that the patch is applied is the **content of the CSS file** (the four lines at 88 / 93 / 123 / 834) and its digest, not a captured log line. `MASTER_PLAN.md:887` (`P7.3`: "today the patch is silently ignored") remains a stale sentence, already named as one of the three stale sentences at `MASTER_PLAN.md:1033`; **no word of `MASTER_PLAN` was edited here.**

**NO GATE OWED, AND NONE TAKEN (a docs-only act).** No file under `frontend/notenode-app/src`, no script, no config, no CSS, no patch file was touched, so the five frontend runs this plan owes when a source file changes were not owed; gate records on disk stay **23**, both the red `20261104-221157` and the green `20261104-221332` untouched as records. No rebuild, no browser act, no pair (`shapes.sh` / `smoke.sh` measure backend addresses, status codes and body shapes; nothing backend changed), no `setup/sql`, no SQL, no database read, no `npm install`, no fetch, no `node_modules` change, no removal of any kind, no `clean`, no restart -- `bash scripts/stack.sh status` re-read before and after (exit 0 both times): postgres **7480** - minio **6648** - keycloak **22696** - backend **35948** - vite **22504** - 8080 held by pid **26560**, NOT NoteNode (G3, untouched). No tag, no branch, no merge, no push (**0** remotes). **No row closed** -- rows 1 and 2 are ruled and landed; only your word closes them.

**STATE, RE-READ BEFORE AND AFTER (G40).** Before: `master` **`7bdcf2c`**, **69 / 129** commits (since `v0.4.0-p5.1-signoff` / `v0.3.5-p5-signoff`), **19** tags, `git tag --points-at HEAD` empty, **0** remotes, `git status --porcelain` answering **only** `?? .pi/` and `?? frontend/notenode-app/pi_count.py` (nothing modified, nothing staged), `docs/P7-PLAN.md` **251** lines, gate records **23**, patch re-measured as above. After this commit: **70 / 130** commits (both +1), `docs/P7-PLAN.md` **251 -> 275** lines with **0** deletions, section **11** at line **253**, gate records still **23** (nothing owed, nothing added), tags still **19**, `git tag --points-at HEAD` still empty, **0** remotes, and `git status --porcelain` answering again **only** `?? .pi/` and `?? frontend/notenode-app/pi_count.py`. The hash of this commit is carried in the ledger block `p6_r659`, not in this section: a commit cannot contain its own hash, and this plan section is inside the commit it would name. The two predicted counts above (70 / 130, 251 -> 275) are re-read after the commit and any disagreement is recorded in `p6_r659` rather than smoothed. ASCII: `grep -c '[^ -~]'` answers **0** on this section, on this commit's message and on the ledger block that follows.

**NOT DONE AT THIS ACT.** Nothing under `patches/` was read into a change, moved or deleted -- the patch stays exactly as `bc8bf26` left it, and a file under `patches/` is not something this assistant removes. `MASTER_PLAN` rows `P7.3` and the three stale sentences at `:1033` stand as written. `P6` stands closed, signed off and tagged, and none of its leftovers moved: the `note_history.parent_notenode_id` FK ruling at `psql`, `docs/SECRETS.md` rows 1, 3, 4, 5, 6, `docs/CHANGELOG.md` parked and absent, `.pi/` and `pi_count.py` untracked, `jacoco` and `spring-security-test` named-not-taken, `MASTER_PLAN` sec 10 / sec 16 P6 exit gate not met.

**SCRATCH used at this act:** `p7_r8_p7_plan_section11.txt` (this section, before it landed), `p6_r658_commit_msg_ask40.txt` (this commit's message), `p6_r659_ledger_block.txt` (the ledger append that follows). **NEXT FREE: `p6_r660` (ledger), `p7_r9` (P7 work).** **NEXT ACT: the owner's** -- **`ASK 41`**, row 3: the Vditor **3.11.3 -> 4.0.0** spike, which is a fetch and, if a branch is wanted, your word only (`MASTER_PLAN` sec 13 names `spike/vditor-4`; no branch exists here). **Rows 1 and 2 are ruled and landed and neither is closed; `ASK 42`-`ASK 44` stay reserved for rows 4-6; no `P7` row is closed, and `P6` stands closed, signed off and tagged.**
