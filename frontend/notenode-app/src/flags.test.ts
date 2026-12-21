import { describe, it, expect, vi, afterEach } from 'vitest';

import { FEATURE_FLAG_DEFAULTS, featureEnabled } from './flags';
import { historyPanelColumns } from './features/history/historyPanelColumns';

// The `?raw` reads this file's facts from, the same shape `useVersionRestore.test.ts` uses for `HistoryDialog.vue`:
// a `?raw` import is a module-level read, so the source text arrives at import time.
import flagsFileSource from './flags?raw';
import panelColumnsFileSource from './features/history/historyPanelColumns?raw';
import historyDialogFileSource from './features/history/HistoryDialog.vue?raw';
import exportFeatureSource from './features/export/markdownExport?raw';
import menuExportEntrySource from './features/ui/menuGroupsScreenAndSession?raw';
import useMenuFileSource from './features/ui/useMenu?raw';
import menuGroupsFileSource from './features/ui/menuGroups?raw';
import treeZipExportFeatureSource from './features/export/treeZipExport?raw';
// P8 LINE 899 STAGE 2 (2026-11-09, THE TAGS): the four files the tag screen is made of, read as text so the ONE flag read can
// be counted where it lives and pinned as ZERO where it does not.
import tagPanelFeatureSource from './features/tags/useTagPanel?raw';
import tagPickerBarSource from './components/TagPickerBar.vue?raw';
import notesPanelSource from './components/NotesPanel.vue?raw';
import tagServiceSource from './api/endpoints/tagService?raw';
import tagsStoreSource from './stores/tagsStore?raw';
import envExampleFileSource from '../.env.example?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../test/census';

/**
 * P8 FEATURE FLAGS, pinned as data (2026-11-06, `ASK 112` ruled "(A)" on the owner's word).
 *
 * WHAT THIS FILE IS FOR. `ASK 112` asked which flag mechanism `P8` would use, and the owner chose shape (A): one
 * small file (`src/flags.ts`) reading `import.meta.env`, one env key per feature. A flag nobody can flip is a flag
 * nobody verifies, so these tests hold BOTH states of `R8.1`'s key and read what the history table becomes in each:
 * the four columns its pins already name, and the three it held before `R8.1` landed. `vi.stubEnv` is what makes the
 * OFF state reachable, because it writes `import.meta.env` - the object `./flags.ts` reads when no env is handed to
 * it, which is the same path the shipped application walks.
 *
 * NOTHING HERE touches the backend, a browser, a login, a fetch or SQL. No HTTP client, no `/api/` literal.
 */

const KEY = 'VITE_FEATURE_HISTORY_DIFF';
const SWITCH_READ = "featureEnabled('VITE_FEATURE_HISTORY_DIFF')";
// P8 row `R8.2` half 1 (2026-11-06): the SECOND key, and the second switch read, pinned the same two ways - ON in the
// table of defaults, and read in ONE file that owns the thing it switches.
const EXPORT_KEY = 'VITE_FEATURE_MARKDOWN_EXPORT';
const EXPORT_SWITCH_READ = "featureEnabled('VITE_FEATURE_MARKDOWN_EXPORT')";
// P8 row `R8.2`, THE FRONTEND HALF OF THE FOLDER EXPORT (2026-11-06): the THIRD key and the THIRD switch read, pinned the
// same two ways - ON in the table of defaults, and read in ONE file, which is the file that owns the entry it switches
// (`./features/ui/menuGroups.ts`, the `Node` group's `Export Folder`). WHY IT IS A NEW KEY AND NOT A SECOND USE OF THE ONE
// ABOVE is written in `./flags.ts`'s own header, and one of its reasons is pinned two rows below: this file counts reads
// PER FILE, and `menuGroupsFileSource` is pinned at exactly ONE read of the Markdown key - a second feature answering the
// same key in the same file is the shape `ASK 112` option (B) was and the owner did not choose.
const ZIP_KEY = 'VITE_FEATURE_TREE_ZIP_EXPORT';
const ZIP_SWITCH_READ = "featureEnabled('VITE_FEATURE_TREE_ZIP_EXPORT')";
// P8 LINE 899 STAGE 2 (2026-11-09, THE TAGS and their note-row chips, the owner's word "start the job"): the FOURTH key and the
// FOURTH switch read, pinned the same two ways as the three above - ON in the table of defaults, and read in ONE file, which is
// the file BOTH tag surfaces are built through (`./features/tags/useTagPanel.ts`, whose `tagsScreenEnabled` answers the picker
// row AND the chips). WHY IT IS A NEW KEY AND NOT A SECOND USE OF THE ZIP ONE is written in `./flags.ts`'s own header: this row
// counts reads PER FILE and `docs/P8-PLAN.md` section 7 counts a flag per FEATURE - tags are their own `MASTER_PLAN` row (899).
const TAGS_KEY = 'VITE_FEATURE_TAGS';
const TAGS_SWITCH_READ = "featureEnabled('VITE_FEATURE_TAGS')";

describe('src/flags.ts (P8, ASK 112 "(A)", 2026-11-06)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;
  const count = (source: string, needle: string) => source.split(needle).length - 1;

  /* RE-POINTED 2026-11-06 (P8 row `R8.2` half 1, the single-note Markdown export). The row this file carried since
     `ASK 112` was ruled read `FEATURE_FLAG_DEFAULTS = { VITE_FEATURE_HISTORY_DIFF: true }` and `Object.keys = [one key]`;
     a second key joined it, so the two numbers are re-taken rather than softened - the claim is the same one the row was
     written to hold ("the table names EVERY flag this app owns", an `toEqual` over the whole object, which is what forbids
     a third flag joining un-named). The new key ships ON for the same measured reason the first one does: the half that
     is built is landed, so its key exists to switch it off. What `R8.2` has NOT built - the ZIP the owner ruled "(A)"
     BACKEND work, and the attachments inside it - carries no key, because there is nothing there yet to switch off. */
  it('the defaults table names every flag this app owns (RE-POINTED 2026-11-06: ONE flag became TWO, and THREE at the `R8.2` frontend half; RE-POINTED 2026-11-09 (`P8` LINE 899 STAGE 2, THE TAGS): FOUR), and names all four ON', () => {
    expect(FEATURE_FLAG_DEFAULTS).toEqual({
      VITE_FEATURE_HISTORY_DIFF: true,
      VITE_FEATURE_MARKDOWN_EXPORT: true,
      VITE_FEATURE_TREE_ZIP_EXPORT: true,
      // RE-POINTED 2026-11-09 (`P8` LINE 899 STAGE 2, THE TAGS): the fourth key joins the SAME table, and it joins ON for the
      // reason the three above give - the feature it switches is landed and gated, so the key exists to switch it OFF. The
      // claim this row holds is unchanged and is still what forbids a fifth key joining un-named: an `toEqual` over the whole
      // object, and an `Object.keys` list in the order the table writes it.
      VITE_FEATURE_TAGS: true,
    });
    expect(Object.keys(FEATURE_FLAG_DEFAULTS)).toEqual([KEY, EXPORT_KEY, ZIP_KEY, TAGS_KEY]);
  });

  it('an absent key answers the NAMED default, not `undefined` (the fallback is a written fact, not a gap)', () => {
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', {})).toBe(true);
    // The real `import.meta.env` at test time carries no such key - `.env.local` is git-ignored and this run
    // creates none - so this is the path the shipped application walks when a developer sets nothing.
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF')).toBe(true);
  });

  it('`false` and `true` are read, as booleans and as the strings vite hands over', () => {
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: false })).toBe(false);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: 'false' })).toBe(false);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: true })).toBe(true);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: 'true' })).toBe(true);
  });

  it('an empty string means the same as absent (`KEY=` in an env file sets nothing)', () => {
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: '' })).toBe(true);
  });

  it('a value it does not understand falls back to the named default AND says which value did it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: 'off' })).toBe(true);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: '1' })).toBe(true);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toContain(KEY);
    warn.mockRestore();
  });

  it('the flag is flip-able through `import.meta.env` too, which is the only way a test reads the OFF state', () => {
    vi.stubEnv(KEY, 'false');
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF')).toBe(false);
    vi.unstubAllEnvs();
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF')).toBe(true);
  });

  it('ON: the history table is the FOUR columns its pins read, `diff` last at index 3', () => {
    expect(historyPanelColumns().map((column) => column.name)).toEqual(['createDate', 'active', 'restore', 'diff']);
  });

  it('OFF: it is the THREE columns this table held before `R8.1`, and indexes 0-2 do not move', () => {
    vi.stubEnv(KEY, 'false');
    const columns = historyPanelColumns();
    expect(columns).toHaveLength(3);
    expect(columns.map((column) => column.name)).toEqual(['createDate', 'active', 'restore']);
  });

  it('the switch is read in ONE file: the column list holds it, the dialog holds none of it (D-26)', () => {
    // With no `diff` column the dialog's `body-cell-diff` slot draws nothing, so the row cannot be reached and the
    // flag needs no second read anywhere else.
    expect(count(panelColumnsFileSource, SWITCH_READ)).toBe(1);
    expect(count(historyDialogFileSource, 'featureEnabled')).toBe(0);
  });

  /* RE-POINTED 2026-11-06 (P8 row `R8.2` half 1): the same claim, asked of the second flag. The thing it switches is a
     MENU ENTRY, and the file that owns that entry is the one file allowed to ask the question - the shape
     `menuGroupsScreenAndSession.ts`'s own header now records. What is deliberately asked THREE ways below is the
     absence: the composable that hands the command down, the composer that forwards it, and the export feature itself
     all hold no read of the key. A flag read at three places is the shape `ASK 112` option (B) was and the owner did
     not choose. */
  it('the `R8.2` switch is read in ONE file too: the menu file that owns the entry, and nowhere else on its path', () => {
    // RE-POINTED the same day it was written, on the owner's word "Put the export in the Note menu": the entry moved into
    // the `Note` group of `./features/ui/menuGroups.ts`, and the one read of the key moved with it. The claim is the same
    // claim asked from the other side: the file that DRAWS the entry holds exactly one read, the file the entry left holds
    // none of it, and neither the composable that hands the command down nor the export feature itself holds one.
    expect(count(menuGroupsFileSource, EXPORT_SWITCH_READ)).toBe(1);
    /* RE-POINTED 2026-11-07 (`R8.3` STAGE B, the dictionary `src/i18n/messages.ts`): this needle named the ENTRY by
       its English literal, and that literal is not in this file any more - the entry now asks the dictionary for its
       label by identifier. The claim is the same claim, one level deeper: the entry is drawn exactly once, in the
       file that owns it, and now it is drawn by exactly one key. */
    expect(count(menuGroupsFileSource, "label: msg('menu.note.exportNote.label')")).toBe(1);
    expect(count(menuExportEntrySource, EXPORT_SWITCH_READ)).toBe(0);
    expect(count(menuExportEntrySource, "label: msg('menu.note.exportNote.label')")).toBe(0);
    expect(count(useMenuFileSource, 'featureEnabled')).toBe(0);
    expect(count(exportFeatureSource, 'featureEnabled')).toBe(0);
    // OFF and there is no entry, so there is no command that could reach the export - the entry is built inside a
    // ternary on that one read, pinned once here and answered as 27 entries in `useMenu.test.ts`.
  });

  it('the key is documented where a developer looks: `.env.example` names it and points at `src/flags.ts`', () => {
    expect(envExampleFileSource).toContain(KEY);
    expect(envExampleFileSource).toContain('src/flags.ts');
  });

  /* RE-POINTED 2026-11-06 (P8 row `R8.2` half 1): the same row, asked of the second key. A flag a developer cannot find
     is a flag that ships un-tested by accident, and `.env.example` is where this app says a key exists. */
  it('`.env.example` names the `R8.2` key too, and names the file it does NOT belong to', () => {
    expect(envExampleFileSource).toContain(EXPORT_KEY);
    // The export feature reads no flag: the entry that reaches it is what the key switches (pinned above).
    expect(exportFeatureSource).not.toContain('import.meta.env');
  });

  /* RE-POINTED 2026-11-06 (P8 row `R8.2`'S FRONTEND HALF): the same three claims, asked of the THIRD key. The entry it
     switches lives in `./features/ui/menuGroups.ts` - the file that already owns the `Export Note` entry and the one read
     of the Markdown key - so BOTH counts are asked of the SAME source text, and neither may rise above one. */
  it('the `R8.2` folder-export switch is read in ONE file too: the menu file that owns the entry, and nowhere else on its path', () => {
    expect(count(menuGroupsFileSource, ZIP_SWITCH_READ)).toBe(1);
    // RE-POINTED 2026-11-07 (`R8.3` STAGE B), same reason as the row above: the entry is now drawn by its dictionary
    // key, so the needle asks for the key and the count still says ONE, in the file that owns the entry.
    expect(count(menuGroupsFileSource, "label: msg('menu.node.exportFolder.label')")).toBe(1);
    // The two keys of one row are two reads, not one key read twice: `menuGroups.ts` holds one of EACH.
    expect(count(menuGroupsFileSource, EXPORT_SWITCH_READ)).toBe(1);
    expect(count(menuExportEntrySource, ZIP_SWITCH_READ)).toBe(0);
    expect(count(menuExportEntrySource, "label: msg('menu.node.exportFolder.label')")).toBe(0);
    expect(count(useMenuFileSource, 'featureEnabled')).toBe(0);
    expect(count(treeZipExportFeatureSource, 'featureEnabled')).toBe(0);
    expect(count(treeZipExportFeatureSource, 'import.meta.env')).toBe(0);
  });

  it('`.env.example` names the folder-export key too, and the export feature still reads no flag', () => {
    expect(envExampleFileSource).toContain(ZIP_KEY);
    expect(treeZipExportFeatureSource).not.toContain('import.meta.env');
  });

  /* ADDED 2026-11-09 (`P8` LINE 899 STAGE 2, THE TAGS, the owner's word "start the job"). THE SAME CLAIM ASKED OF THE FOURTH
     KEY, and asked from both sides the way the export rows above ask it: the ONE read lives in the file that BUILDS the two tag
     surfaces, and the surfaces themselves - the picker control, the notes table that draws the chips - hold none of it, nor do
     the request module or the store. OFF must therefore answer the shipped screen at BOTH surfaces from ONE read, which is what
     `useTagPanel.ts`'s `tagsScreenEnabled` is asked for: `TagPickerBar.vue` renders its row under `v-if`, `NotesPanel.vue`
     draws its chips under a `v-if` of the same name, and every ask in `useTagPanel.ts` returns before it reaches `TagService`.
     `SearchBar.vue` is NOT in this list on purpose: the picker sits BESIDE it and the search keeps its own behaviour (docs/
     P8-PLAN.md section 47's reason - two questions, two addresses, `GET /tags/notes?tag=` and `GET /notes/search?query=`). */
  it('the tag switch is read in ONE file too: the feature file that builds both tag surfaces, and nowhere else on their path', () => {
    expect(count(tagPanelFeatureSource, TAGS_SWITCH_READ)).toBe(1);
    expect(count(tagPickerBarSource, 'featureEnabled')).toBe(0);
    expect(count(notesPanelSource, 'featureEnabled')).toBe(0);
    expect(count(tagServiceSource, 'featureEnabled')).toBe(0);
    expect(count(tagsStoreSource, 'featureEnabled')).toBe(0);
    // And the file that reads it reads `import.meta.env` only through `featureEnabled`, never inline: an inline read is the
    // shape `ASK 112` option (B) was, and the owner did not choose it.
    expect(count(tagPanelFeatureSource, 'import.meta.env')).toBe(0);
  });

  /* ADDED 2026-11-09 (`P8` LINE 899 STAGE 2, THE TAGS): the same documentation claim the other three keys hold - a key a
     developer cannot find in `.env.example` is a key that ships un-tested by accident. */
  it('`.env.example` names the tag key too, and the tag request module still reads no flag', () => {
    expect(envExampleFileSource).toContain(TAGS_KEY);
    expect(tagServiceSource).not.toContain('import.meta.env');
    expect(tagsStoreSource).not.toContain('import.meta.env');
  });

  it('`flags.ts` stays a small file, pinned as data (D20 aim: 250 lines)', () => {
    // RE-POINTED TWICE on 2026-11-06: 68 -> 79 when the second key joined, then 79 -> 85 for the six lines that name the
    // entry's move to the `Note` group. No mechanism, no new function, no new read path: the file still does exactly the
    // four things its header says it does.
    // RE-POINTED A THIRD TIME the same day (P8 row `R8.2`'s frontend half): 85 -> 104, and the 19 lines are ONE key in the
    // union (3, after the line break prettier chose), its default with its 4 comment lines, and a 12-line header paragraph
    // naming WHY it is a new key rather than a second use of the Markdown one. Still no mechanism, no new function and no
    // new read path - the file still does the four things its header says it does, now about three keys.
    // RE-POINTED A FOURTH TIME 2026-11-09 (`P8` LINE 899 STAGE 2, THE TAGS): 104 -> 124, and the 20 lines are ONE key in the
    // union (it stays on its own line, prettier's break), its default with its 5 comment lines, and a 14-line header paragraph
    // naming WHY the tag screen gets a key of its own instead of a second use of the ZIP one. Still no mechanism, no new
    // function and no new read path - the file still does the four things its header says it does, now about four keys.
    expect(lines(flagsFileSource)).toBe(EXPECTED_LINES['flags.ts']);
    expect(EXPECTED_LINES['flags.ts']).toBeLessThan(250);
  });
});
