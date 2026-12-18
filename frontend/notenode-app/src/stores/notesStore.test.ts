import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia, storeToRefs } from 'pinia';

import { useNotesStore } from './notesStore';
import type { Note } from '../models/Note';
// Vite `?raw` (the src/api/client.test.ts pattern): half of D-5 is a TEMPLATE question — which two bindings
// write the selection — and the source text is what answers it.
import browseSource from '../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import desktopLayoutSource from '../components/DesktopLayout.vue?raw';
import mobileLayoutSource from '../components/MobileLayout.vue?raw';
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the destructure that makes `onRowClick` / `onTableSelection` names
   left the view with the rest of its setup body - it is in `src/features/browse/useBrowseComposition.ts` now, and
   the view still owns the two TEMPLATE bindings this pin counts. */
import compositionSource from '../features/browse/useBrowseComposition?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';
/* RE-POINTED again 2026-10-25 (Piece B, the folder-history read side): the destructure left the composition too.
   `useBrowseComposition.ts` was at the project's 250-line budget and the folder menu entry pushed it over, so the row
   half - the unsaved-changes guard and the two notes-table paths - moved into `src/features/browse/useBrowseRowWiring.ts`
   (the rule for a file over budget is to split it, never to excuse it, decision D20). The two names this pin counts
   are still made by one destructure of `useNoteRowSelection`; they are just in that file now, and the composition
   keeps the 0 that says the call left it. */
import rowWiringSource from '../features/browse/useBrowseRowWiring?raw';
/* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): the notes table left both layouts into `src/components/NotesPanel.vue`,
   so the `<q-table>` whose bindings this file counts - the two D-5 landed - is read there, and the two layouts are read
   for the relay they added. */
import notesPanelSource from '../components/NotesPanel.vue?raw';
/* P5.2 row 1 pin 2 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2): one claim below is a COUNT OF THIS STORE'S OWN
   SOURCE - that the selection notice has exactly one writer line. The `?raw` read is how every other such claim in this
   project is measured (`src/api/client.test.ts`, `src/stores/editorStore.test.ts`). */
import notesStoreSource from './notesStore?raw';

/*
 * P4.4 (docs/P4-PLAN.md §E.1: "Half of D-5: the two `@update:selectedNote` bindings and `selectedNote` land
 * in `notesStore` here") — the notes table's state, out of `Browse.vue` and into a store a test can drive.
 *
 * What is pinned, and why each one is a real risk rather than a formality:
 *  - `applyLoadedNotes` replaces the rows AND clears the selection. That clearing is the write `P4.3b` (D-8)
 *    had to await: `onNodeSelect` is async and its tail wipes `selectedNote`, so an FTS pick that selects
 *    before the load finishes ends up with an unticked row. The pin here is the tail itself.
 *  - `patchRow` mutates the row the table is already rendering (`Object.assign`, as `handleSaveNote` and
 *    `confirmNoteRename` did). Row identity is load-bearing: `P4.fix-1` (D-2) works only because QTable
 *    mutates `selected` in place and re-emits the same reference, which is what `HistoryDialog`'s
 *    `{ deep: true }` watcher leans on. Replacing rows instead of patching them would silently re-open D-2.
 *  - `prependRow` assigns a NEW array (`[note, ...rows]`), which is what `confirmNewNote` did — the front of
 *    the list is where a just-created note belongs, matching the backend's `create_date DESC` answer for
 *    `/notes/parent/{id}`.
 *  - the refs write through (the layouts emit `update:selectedNote` and `Browse.vue` answers onto the
 *    `storeToRefs` ref — since `P4.5a` through `onTableSelection`, which writes the store itself), and
 *    `useSearch` mutates the selection array in place
 *    (`selectedNote.value = []` then `.push(note)`) — which reaches the store because the array IS the
 *    store's state.
 *
 * D-5 and what this file now proves (`decision **D19**`: a defect closes on a browser walk, not on a green
 * suite): `P4.4` moved the state, `P4.5` merged the guard copies, `P4.5a` fed the checkbox path — the two
 * bindings below no longer write the store themselves, they hand the payload to `Browse.vue`'s
 * `onTableSelection`, which guards it. The pin flipped from "these two bindings write the selection
 * directly" to "these two bindings feed the handler that guards it", and the two layout sources are imported
 * so the WHOLE chain (`q-table` emit → layout handler → `Browse` handler) composes in one test: the emit that
 * used to go nowhere is now bound, and that is a template fact only a source pin can show.
 */

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `content of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: null,
  active: true,
  revision: 0,
  ...overrides,
});

let store: ReturnType<typeof useNotesStore>;

beforeEach(() => {
  setActivePinia(createPinia());
  store = useNotesStore();
});

/* ------------------------------------------------------------------ *
 * Loading a node's notes
 * ------------------------------------------------------------------ */

describe("applyLoadedNotes: onNodeSelect's tail, as one action", () => {
  it('replaces the rows', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);

    expect(store.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
  });

  it('clears the selection with them — the write P4.3b (D-8) had to await', () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(note('n-1'));

    store.applyLoadedNotes([note('n-2')]);

    expect(store.rows.map((row) => row.id)).toEqual(['n-2']);
    expect(store.selected).toEqual([]);
    // RE-POINTED 2026-11-10 (`P8` working session 46): the row gained its reason read, because the CLEAR is the half this row
    // pins and the reason is the half the panel prints. A LIVE row that left is still the silent clear `P4.3b` decided.
    expect(store.selectionClearedReason).toBe('');
  });

  /* THE PICK OUTLIVING A RE-ASK OF THE SAME LIST, 2026-11-10 (`P8` working session 46, the owner's report verbatim:
     "actually, I cannot add a tag now to a selected note !" then "Case: I select a note, adding a tag does not work at all !"
     and his word on this shape, verbatim: "Ok do it"). THE MEASURED CASE, read out of his own tab (`C:/msys64/tmp/p8_r1012_*`,
     DOM only, nothing pressed): the row stood WITHOUT `selected`, the bottom line without `1 record selected`, and the attach
     `disabled: true` -- every load path wiped a pick the new answer still held, and `TagPickerBar.vue` gates the attach on
     `selectedNoteId === null`. THE SHAPE HE RULED: same id in the rows about to be shown means the pick stays, and it stays
     as the NEW object, because `QTable` mutates `selected` in place and re-emits the reference (`P4.fix-1` / D-2), so a stale
     copy would be a selection the table is not rendering. THE OLD CASE ABOVE STANDS UNTOUCHED beside this one. */
  it('KEEPS the pick when the rows about to be shown carry the same id, and hands it the NEW object', () => {
    const first = note('n-1');
    store.applyLoadedNotes([first, note('n-2')]);
    store.selectRow(first);

    const reRead = note('n-1', { revision: 4 });
    store.applyLoadedNotes([reRead, note('n-2')]);

    expect(store.selected).toHaveLength(1);
    expect(store.selected[0]?.id).toBe('n-1');
    /* THE IDENTITY THAT MATTERS IS THE ONE THE TABLE SEES, and this row was wrong about it at first: `toBe(reRead)` FAILED
       (`Expected: { id: 'n-1', ... } / Received: serializes to the same string`), because Pinia puts the object it is handed
       into a reactive proxy, so a raw fixture and the state's own copy are never the same reference. The claim this row is
       actually about -- and the one `P4.fix-1` / D-2 depends on -- is that the selection names THE ROW THE TABLE IS RENDERING,
       which is the object sitting in `rows`, so that is what it now asks. */
    expect(store.selected[0]).toBe(store.rows[0]);
    expect(store.selectionClearedReason).toBe('');
  });

  it('a pick whose row LEFT is still cleared, marked or not, and the marked case still names its reason', () => {
    const gone = note('n-1');
    store.applyLoadedNotes([gone]);
    store.selectRow(gone);

    store.applyLoadedNotes([note('n-2')]);

    expect(store.selected).toEqual([]);
    expect(store.selectionClearedReason).toBe('');

    const marked = note('n-3', { active: false });
    store.applyLoadedNotes([marked]);
    store.selectRow(marked);

    store.applyLoadedNotes([note('n-2')]);

    expect(store.selected).toEqual([]);
    expect(store.selectionClearedReason).toBe('hidden');
  });

  it('an empty load empties both (the onNodeSelect(null) path: nothing open, nothing selected)', () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(note('n-1'));

    store.applyLoadedNotes([]);

    expect(store.rows).toEqual([]);
    expect(store.selected).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * The selection (the half of D-5 this pass owns)
 * ------------------------------------------------------------------ */

describe('the QTable selection', () => {
  it('selectRow puts one row in the list the table reads (selection="single" still hands Quasar a list)', () => {
    const row = note('n-1');

    store.applyLoadedNotes([row, note('n-2')]);
    store.selectRow(row);

    expect(store.selected).toEqual([row]);
  });

  it('setSelected takes whatever the table emits (a checkbox tick, one row or none)', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.setSelected([note('n-1'), note('n-2')]);

    expect(store.selected.map((row) => row.id)).toEqual(['n-1', 'n-2']);

    store.setSelected([]);
    expect(store.selected).toEqual([]);
  });

  it('clearSelected empties it without touching the rows', () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(store.rows[0]!);
    store.clearSelected();

    expect(store.selected).toEqual([]);
    expect(store.rows).toHaveLength(1);
  });

  it('the selection is written by the guarded handler now, on both layouts (the chain D-5 was about, composed)', () => {
    /* Built from pieces (gotcha G36): these are the exact strings the source pins look for, and an assertion
       that spelled one out whole would match its own file. `?raw` greps only ever read the three files below. */
    const tableEmitBinding = '@update' + ':selected="onNoteSelected"';
    const tableSelectedProp = ':sel' + 'ected="selectedNote"';
    const tickHandlerBinding = '@update:selectedNote="onTable' + 'Selection($event)"';
    const oldDirectWrite = '@update:selectedNote="selectedNote' + ' = $event"';
    const layoutReEmit = "emit('update:selectedNote', select" + 'ion)';
    const panelReEmit = "emit('update:selectedNote', [...se" + 'lection])';
    const panelEmitBinding = '@update:selectedNote="onNote' + 'Selected"';

    /* RE-POINTED 2026-10-27, nothing softened: the chain D-5 was about has three links now instead of two. QTable's
       `@update:selected` is bound in `src/components/NotesPanel.vue`, which is the one table both layouts used to
       duplicate; the panel emits `update:selectedNote` with the copy Quasar handed it; each layout's own
       `onNoteSelected` relays that payload untouched; and the view's two `@update:selectedNote = onTableSelection($event)`
       bindings - the pair D-5a landed, counted below exactly as they have always been counted - still answer 2. Each
       link is pinned in the file that carries it. */
    const panelTableTag = notesPanelSource.match(/<q-table[\s\S]*?>/)![0];

    // the table draws a tick column at all (selection is set) and renders it from the store's selection
    expect(panelTableTag).toContain('selection="single"');
    expect(panelTableTag).toContain(tableSelectedProp);
    // ...and the emit that used to be dropped on the floor is bound to the panel's own handler
    expect(panelTableTag).toContain(tableEmitBinding);
    // the row path is untouched by P4.5a and untouched by item 22
    expect(panelTableTag).toContain('@row-click="onRowClick"');
    // the panel hands its own emit out, with the copy of the array Quasar proposed
    expect(notesPanelSource).toContain(panelReEmit);
    // the panel does not relay to a layout, it emits: the layout-shaped spelling is absent from it
    expect(notesPanelSource.split(layoutReEmit).length - 1).toBe(0);

    for (const [which, layoutSource] of [
      ['Desktop', desktopLayoutSource],
      ['Mobile', mobileLayoutSource],
    ] as const) {
      const panelTag = layoutSource.match(/<NotesPanel[\s\S]*?\/>/)![0];

      // the layout hands the store's selection down and hands the panel's emit back up, untouched
      expect(panelTag).toContain(':selected-note="selectedNote"');
      expect(panelTag).toContain(panelEmitBinding);
      expect(panelTag).toContain('@row-click="onRowClick"');
      expect(panelTag).not.toContain('selection="single"'); // the table itself is not a layout's markup any more

      // the layout hands the payload up untouched, as the mutable array the store owns
      expect(layoutSource).toContain(layoutReEmit);

      // the pin reads the layout it names (both of them were silent, which is why D-5 counted TWO bindings)
      expect(layoutSource).toContain(`name: '${which}Layout'`);
    }

    /* Plain string counting, NOT a RegExp: three of the literals above carry regex metacharacters (`$`, `(`,
       `)`, `[`), and a RegExp built from one of them matches nothing at all — the near-miss this pin fell
       into on its first run. `split` counts occurrences with no pattern to get wrong.
       (Also G36-proof: `?raw` reads the three files named in the imports, never this one.) */
    const occurrences = (source: string, needle: string) => source.split(needle).length - 1;

    expect(occurrences(browseSource, tickHandlerBinding)).toBe(2); // both layouts, both answered
    expect(occurrences(browseSource, oldDirectWrite)).toBe(0); // the assignment D-5a replaced is gone

    // the handler the bindings name exists, is destructured from the composable, and is handed to the template
    /* RE-POINTED by `P4.collapse-2h`, not deleted and not softened: `2h` moved the destructure out of the view, so
       the SAME two spelling-specific needles (`const { ... } = useNoteRowSelection(` and the `} = ...({` tail) are
       counted on the composition - each answers exactly 1 - and the view and the dialog half answer 0 for both.
       The view's own half of the chain stays where it always was: the two live bindings its template carries.
       RE-POINTED AGAIN 2026-10-25 (Piece B): those two needles now answer 1 on `useBrowseRowWiring.ts` and 0 on the
       composition - the call moved, the claim (ONE destructure, in exactly one wiring file, and none in the view or
       the dialog half) is the claim this test has made since `2h`. The needle is the whole destructure line, not the
       bare name: the new file's own header quotes the call in prose, and prose is not counted (G50 / G36). */
    expect(rowWiringSource).toContain('const { onRowClick, onTableSelection } = useNoteRowSelection(');
    expect(occurrences(rowWiringSource, 'onTableSelection } = useNoteRowSelection({')).toBe(1);
    expect(occurrences(compositionSource, 'onTableSelection } = useNoteRowSelection({')).toBe(0);
    expect(occurrences(compositionSource, 'const { onRowClick, onTableSelection } = ')).toBe(0);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(occurrences(source, 'useNoteRowSelection('), 'no row-selection call here').toBe(0);
      expect(occurrences(source, 'const { onRowClick, onTableSelection } = ')).toBe(0);
    }
    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened: this half used to read `onTableSelection` out of
       the setup return block (six spaces - the old `setup()` nesting). `<script setup>` returns nothing, so "handed
       to the template" is now pinned at both ends of the hand-off: the top-level binding that makes it, and the two
       live bindings both layouts pass (the very two D-5a landed, counted with `split`, G48). */
    expect(occurrences(browseSource, 'onTableSelection } = useNoteRowSelection({')).toBe(0);
    expect(occurrences(browseSource, 'onTableSelection,')).toBe(1); // the view's own destructure of the composition
    expect(occurrences(browseSource, '@row-click="onRowClick"')).toBe(2);
  });

  it('the two layouts still declare the same emits, so flipping the binding moved no contract', () => {
    const emits = /emits: \[([^\]]*)\]/g;
    const desktop = [...desktopLayoutSource.matchAll(emits)][0]![1];
    const mobile = [...mobileLayoutSource.matchAll(emits)][0]![1];

    /* RE-POINTED 2026-12-18 (Option A: user-resizable desktop panels, the owner's ordered word VERBATIM: 'Go for
       recommendation delegate the work, delegate after the review/tests'). The two lists are NO LONGER the same string:
       the desktop half grew the two emits its drag handles hand up and the mobile half stayed the stacked column its own
       2026-11-09 ruling made it. The claim this row makes now, in the same shape: the mobile list is the FIRST EIGHT of
       the desktop list, byte for byte, and the desktop's two extra entries are exactly the resize pair -- so the D-5
       binding flip this file was written to guard still moved no contract either.
       THE `names` READ IS A SPLIT AND NOT THE OLD STRING: a comment spelled inside one `emits: []` would join the
       captured text, and `DesktopLayout.vue`'s own note above its `emits` says why its comment stands outside the list. */
    const names = (raw: string | undefined) =>
      (raw ?? '')
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
    expect(names(mobile)).toHaveLength(8);
    expect(names(desktop)).toHaveLength(10);
    expect(names(desktop).slice(0, 8)).toEqual(names(mobile));
    expect(names(desktop).slice(8)).toEqual(["'start-resize'", "'start-resize-assistant'"]);
    expect(desktop).toContain("'update:selectedNote'");
    expect(desktop).toContain("'row-click'");
  });

  it('a mutation the search feature makes on the array lands on the store (selectedNote.value = [] + push)', () => {
    const { selected } = storeToRefs(store);
    const row = note('n-1');

    store.applyLoadedNotes([row]);
    selected.value = [];
    selected.value.push(row);

    expect(store.selected.map((row2) => row2.id)).toEqual(['n-1']);
  });
});

/* ------------------------------------------------------------------ *
 * Row writes
 * ------------------------------------------------------------------ */

describe('row writes', () => {
  it('prependRow puts a created note at the FRONT and leaves the older rows in place', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.prependRow(note('n-new'));

    expect(store.rows.map((row) => row.id)).toEqual(['n-new', 'n-1', 'n-2']);
  });

  it('prependRow assigns a new array but keeps each row object (QTable reads rows by row-key="id")', () => {
    store.applyLoadedNotes([note('n-1')]);
    const before = store.rows;
    const firstRow = store.rows[0];

    store.prependRow(note('n-new'));

    expect(store.rows).not.toBe(before);
    expect(store.rows[1]).toBe(firstRow);
  });

  it('patchRow merges into the row the table is rendering, identity included (the D-2 / P4.fix-1 reliance)', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    const row = store.rows[0]!;

    const patched = store.patchRow('n-1', { title: 'Renamed', content: 'edited', active: true });

    expect(patched).toBe(true);
    expect(store.rows[0]).toBe(row);
    expect(row.title).toBe('Renamed');
    expect(row.content).toBe('edited');
    // an untouched field keeps its value: a patch is not a rebuild
    expect(row.parentNotenodeId).toBe('root-1');
  });

  it('patchRow answers false when no row has that id (the caller logs it, as handleSaveNote did)', () => {
    store.applyLoadedNotes([note('n-1')]);

    expect(store.patchRow('nope', { title: 'Nothing' })).toBe(false);
    expect(store.patchRow(null, { title: 'Nothing' })).toBe(false);
    expect(store.rows[0]!.title).toBe('Note n-1');
  });

  it('removeRow splices the deleted note out and reports what it did', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);

    expect(store.removeRow('n-1')).toBe(true);
    expect(store.rows.map((row) => row.id)).toEqual(['n-2']);
    expect(store.removeRow('n-1')).toBe(false);
    expect(store.removeRow(null)).toBe(false);
  });

  /* RE-POINTED 2026-11-02 (docs/P5.2-PLAN.md section 10 item 2, P5.2 row 1 pin 2). The title used to read "removeRow
     does not touch the selection (confirmDeleteNote never cleared it, and the walk shows it does not)" - a sentence
     about the case pinned below, in which the row that leaves the table is NOT the row that was picked. The case where
     the row that leaves IS the picked one is what pin 2 closes, and it is pinned in the describe under this one. Nothing
     about this behaviour changed: a row leaving while another one is picked still leaves that pick alone, ticked.
     The extra line added here is the OTHER half of the same fact - a clear that is not happening announces nothing. */
  it('removeRow leaves the pick alone when the row it removes is NOT the picked one', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.selectRow(store.rows[0]!);

    store.removeRow('n-2');

    expect(store.selected).toHaveLength(1);
    expect(store.selected[0]!.id).toBe('n-1');
    expect(store.selectionClearedReason).toBe('');
  });

  it('findRow answers the row object, or undefined (confirmMoveNote patches through it)', () => {
    store.applyLoadedNotes([note('n-1')]);

    expect(store.findRow('n-1')).toBe(store.rows[0]);
    expect(store.findRow('nope')).toBeUndefined();
    expect(store.findRow(null)).toBeUndefined();
  });

  it('findRow is the shape QTable needs for a selection match: a different object, the same id', () => {
    store.applyLoadedNotes([note('n-1')]);

    const sameIdDifferentObject = note('n-1', { content: 'loaded from the search endpoint' });

    expect(store.findRow('n-1')).toBe(store.rows[0]);
    expect(sameIdDifferentObject).not.toBe(store.rows[0]);
    // which is why the search pick selects the row the table already has (Browse.vue selects `row`, found
    // through findRow) instead of the object the FTS endpoint returned
    store.selectRow(store.rows[0]!);
    expect(store.selected[0]).toBe(store.rows[0]);
  });
});

/* ------------------------------------------------------------------ *
 * A selection that cannot outlive its own row (P5.2 row 1 pin 2)
 * ------------------------------------------------------------------ */

/** P5.2 row 1 pin 2 (2026-11-02, ASK 1's ruling closed on 2026-11-02 and ASK 2 (a) made it a pin): "a selection that
 *  survives its own row being hidden or marked - it clears, and the panel says so". The CLEAR is the store's own
 *  business (`selected` and `rows` are both its state, and no other file may answer which rows are on show); the WORDS
 *  are `../features/trash/clearedSelection.ts`'s, which `src/components/NotesPanel.vue` prints. Read the rule rows
 *  themselves in `src/features/trash/clearedSelection.test.ts`; what is pinned here is that the two writes of THIS
 *  store reach it, and that a write which clears nothing says nothing. */
describe('the selection notice (P5.2 pin 2): the clear is recorded, and the reason is carried for the panel', () => {
  it('removeRow of the PICKED row clears the selection and records the marking reason', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.selectRow(store.rows[0]!);

    expect(store.removeRow('n-1')).toBe(true);

    expect(store.rows.map((row) => row.id)).toEqual(['n-2']);
    expect(store.selected).toEqual([]);
    expect(store.selectionClearedReason).toBe('marked');
  });

  it('applyLoadedNotes records the hidden reason when the picked row is a marked row the new list does not hold', () => {
    store.applyLoadedNotes([note('n-1'), note('marked-1', { active: false })]);
    store.selectRow(store.findRow('marked-1')!);

    // The tick going off is the shape: the same page, asked again, answered without its marked rows.
    store.applyLoadedNotes([note('n-1')]);

    expect(store.selected).toEqual([]);
    expect(store.selectionClearedReason).toBe('hidden');
  });

  it("applyLoadedNotes records NOTHING for a live row leaving - D-8's silent clear stays silent", () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(store.rows[0]!);

    // Another folder picked, or another page asked: the pick goes, and it has always gone without a word.
    store.applyLoadedNotes([note('n-9')]);

    expect(store.selected).toEqual([]);
    expect(store.selectionClearedReason).toBe('');
  });

  it('applyLoadedNotes records NOTHING when the picked marked row IS in the new list - the tick-on re-read keeps its pick', () => {
    // `../features/trash/useReReadAfterMarking.ts` re-reads the page after a marking delete and moves the pick back onto
    // the fresh row. The marked row is ON SHOW there, so this rule says nothing at all: your word of 2026-10-27 keeps
    // that pick exactly so the `Restore` menu entry is one click and not a reload and a hunt.
    store.applyLoadedNotes([note('n-1'), note('marked-1', { active: false })]);
    const clientCopy = store.findRow('marked-1')!;
    store.selectRow(clientCopy);

    // A re-read hands the table FRESH objects for the same ids, marked row included - the id is what decides.
    const freshRowForTheSameId = note('marked-1', { active: false, revision: 1 });

    expect(freshRowForTheSameId).not.toBe(clientCopy);

    store.applyLoadedNotes([note('n-2'), freshRowForTheSameId]);

    expect(store.selectionClearedReason).toBe('');
  });

  it('a new pick retires the notice, and a remove that found no row says nothing at all', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.selectRow(store.findRow('n-1')!);
    store.removeRow('n-1');

    expect(store.selectionClearedReason).toBe('marked');

    store.selectRow(store.rows[0]!);

    expect(store.selectionClearedReason).toBe('');

    expect(store.removeRow('nowhere')).toBe(false);

    expect(store.selectionClearedReason).toBe('');

    store.setSelected([note('n-3')]);

    expect(store.selectionClearedReason).toBe('');
  });

  it('clearSelected retires the notice too and announces nothing of its own - it names no row', () => {
    store.applyLoadedNotes([note('n-1'), note('marked-1', { active: false })]);
    store.selectRow(store.findRow('marked-1')!);
    store.applyLoadedNotes([note('n-1')]);

    expect(store.selectionClearedReason).toBe('hidden');

    store.clearSelected();

    expect(store.selected).toEqual([]);
    expect(store.selectionClearedReason).toBe('');
  });

  it('ONE line of this store writes the name, so no second owner can wipe it (decision D26 rule 2)', () => {
    const count = (needle: string) => notesStoreSource.split(needle).length - 1;

    // Every write goes through the store's own action, and the action's body is the only assignment the name has.
    // Measured off this file on 2026-11-02, not counted by hand from the design: five call sites - the two writes that
    // can end a pick (`applyLoadedNotes`, `removeRow`) and the three that make or un-make one (`setSelected`,
    // `clearSelected`, `selectRow`) - and one assignment.
    expect(count('this.selectionClearedReason =')).toBe(1);
    expect(count('this.setSelectionClearedReason(')).toBe(5);
  });
});

/* ------------------------------------------------------------------ *
 * The refs the view binds
 * ------------------------------------------------------------------ */

describe('the refs Browse.vue binds write through to the store', () => {
  it('assigning the selection ref lands on the store (the template does this on a layout emit)', () => {
    const { rows, selected } = storeToRefs(store);

    store.applyLoadedNotes([note('n-1')]);
    selected.value = [store.rows[0]!];

    expect(store.selected).toHaveLength(1);
    expect(rows.value).toBe(store.rows);
  });

  it('an action writes through to the same refs the template reads', () => {
    const { rows, selected } = storeToRefs(store);

    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.selectRow(store.rows[1]!);

    expect(rows.value.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(selected.value.map((row) => row.id)).toEqual(['n-2']);
  });

  it('a row patched in place is visible through the rows ref (no rebind needed)', () => {
    const { rows } = storeToRefs(store);

    store.applyLoadedNotes([note('n-1')]);
    store.patchRow('n-1', { title: 'Renamed' });

    expect(rows.value[0]!.title).toBe('Renamed');
    expect(rows.value).toBe(store.rows);
  });
});
