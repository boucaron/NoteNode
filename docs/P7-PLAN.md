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
