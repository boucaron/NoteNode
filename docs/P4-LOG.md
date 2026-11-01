# P4 - What that phase changed, in short

**P4 is finished.** It was merged into `master` twice and tagged twice: `v0.3.0-frontend-split` on the first merge
(commit `bb0e4c3`) and `v0.3.1-typescript7-strict` on the second (commit `81c5abb`). Nothing in this file is still to
do.

It used to be a 42 316-byte record: every step, every check, every measurement, every closed defect. That is gone, on
your word - "remove anything that is done, I don't want any bloat". The finished detail is not lost:

* the whole previous version of this file: `git show 619b615:docs/P4-LOG.md`
* every step as it landed: `git log --oneline v0.2.1..v0.3.1-typescript7-strict` (151 commits)
* the working records of each step, and where they went: `PHASE_RECORDS.md` sections 2.5 to 2.16

**Section numbers 0 to 8 are kept on purpose**, with a short line where a long section used to be, because other
documents point at them by number. If a section says the text moved, it moved - it was not deleted from history.

## 0. What P4 actually did

The single screen file `Browse.vue` (2 294 lines) was taken apart into focused pieces: the menu, the side panels, the
search box, the folder tree, the dialogs, the editor, the history panel, the attachments, the keyboard shortcuts and
the page chrome. All network calls were moved onto one shared client. The test runner became Vitest. TypeScript was
tightened (strict flags on, "no explicit `any`" an error across the app). Fifteen defects found on the way were fixed.
Every step was checked with the five frontend checks and a saved snapshot of the API answers before it landed, and
every claim you could only see on a screen was answered by you, in the browser, never by me.

The end state: `Browse.vue` became `BrowseView.vue` at 173 lines, with the pieces it used living in `src/features/` and
`src/components/`.

## 1. The steps

Not listed here any more - 48 rows of finished work. Read them with the `git log` command at the top of this file, or
read the previous version of this file.

## 2. The briefs written before the steps ran

Removed. Every one of them described what the plan expected before the work happened, and the work happened.

## 3. The four folder-tree defects P4 owned

Removed as a separate section. All four were closed; their closures are in the commit history with their commits.

## 4. Decisions from P4 that still bind today

* **A child component gets one `model` property, typed to only what that child renders** - not to the whole model of
  the page. This is settled; do not reopen it. `vue/no-mutating-props` stays an error across the app
  (`frontend/notenode-app/eslint.config.mjs`).
* **The About dialog showing an empty user name is known and deliberately not fixed.** The app never receives the
  user's data from Keycloak: the function that used to store it has no caller. Fixing it means changing what the
  backend sends, which belongs to the login work in the next phase. This was recorded 2026-10-20 and deferred by your
  word - do not ask it again as a P4 question.
* **"Cleanup" is not permission to delete a function that ships, inside a refactor.** A cleanup is its own commit, or
  it is nothing.
* **Problem labels are bookkeeping, not authority.** One word from you renumbers them; the decisions are yours.
* **The two date problems P4 handed to the next phase were fixed there** (the shared date helper printing the previous
  day, and the unused formatter in the history dialog). They are closed.

## 5. How the build hashes work here (the rules, not a list of numbers)

* Read the build's hash from `frontend/notenode-app`. The same bytes measured from the repo root give a different
  number.
* A renamed output file means changed bytes. Never claim the styles are identical just because no style rule was
  written.
* A documentation-only commit, a saved snapshot, a test file, a lint-config change or a tag reach nothing the app runs:
  they owe no hash comparison and no before/after rebuild.
* Never read a build number from a build that failed - the output folder still holds the previous build.
* Check the asset list with `sha256sum -c` from the folder that holds `dist/`.
* Every new number has to be attributable: rebuild both sides and show that the previous numbers come back exactly.
* When a snapshot comparison shows an API answer that changed size, say whether it changed because of a commit or
  because a browser walk wrote data - and name it by byte length plus a hash of the content, never by a timestamp.

## 6. The render check that needed no browser

What it can prove: given properties, what markup a component renders. What it cannot prove: a component reacting to a
change of its own property. That limit is why one defect closed on a unit test plus your look at the app instead of on
this check. If you use it, import `quasar/dist/quasar.client.js`, not bare `quasar` (bare `quasar` resolves to the
server-side build and asks for a context object). The recipe itself lives in `P4-PLAN.md` section F.6.

## 7. The old measurement tables

Removed: line counts of a file that no longer exists in that shape, the breakdown of type warnings at the time, the
list of call sites with their line numbers, and the earlier restatements of the build hash chain. All of them measured
a tree that no longer exists. If you need one of those numbers, measure it again on the current tree.

## 8. Where the removed text went

| What was removed | Roughly | Where to find it |
|---|---|---|
| the step-by-step narration (48 rows, some rows 12 000-15 000 characters long) | 244 KB | `git show ad506f9:docs/P4-LOG.md` (lines 90-137) and the step records listed in `PHASE_RECORDS.md` 2.5-2.15 |
| the per-step build-hash measurements | 52 KB | same `git show`, lines 342-756, plus `PHASE_RECORDS.md` 2.13-2.15 |
| the closed-defect narrative and the search-box rework detail | 14 KB | same `git show`, lines 141-169 and 259-300 |
| the phase narrative paragraphs at the old start | 14 KB | same `git show`, lines 18-79 |
| the stale measurement rows that used to sit in `P4-PLAN.md` | 5 KB | same `git show`, lines 789-802 |
| everything else in this file's own condensation of 2026-10-23 | - | `PHASE_RECORDS.md` section 2.16 |
