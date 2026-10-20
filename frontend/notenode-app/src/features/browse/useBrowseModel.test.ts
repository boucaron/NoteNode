import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { reactive, toRaw } from 'vue';

import { useBrowseModel } from './useBrowseModel';
import { useUserStore } from '../../stores/userStore';
import type { Note } from '../../models/Note';

// Vite `?raw` imports (the pattern src/api/client.test.ts set in P4.0e): which file declares which ref is a claim
// about source text, and only source text answers it.
import browseSource from '../../views/BrowseView.vue?raw';
import modelSource from './useBrowseModel?raw';

/*
 * P4.collapse-2b (docs/P4-PLAN.md sec E.1 "final, parts 2b+") - the Browse MODEL facade, driven.
 *
 * Why this file exists: a move of this shape is invisible to every gate. Typecheck, lint, build, format:check and
 * the backend capture pair all stay green if the About copy, the optional argument of the network-error opener or
 * the single column of the notes table breaks on the way. So the BEHAVIOUR is pinned here by calling the real
 * composable against the real Pinia store, and the SHAPE of the move is pinned from the source text of both files.
 *
 * What moved, and which pin holds each one:
 *  - the About pair (`user` + the visibility ref + `showAboutDialog`), moved AS-IS. The copy renders
 *    `firstname lastname (login)` out of `src/stores/userStore.ts`, and no code on this branch writes that store -
 *    candidate **D-16**, recorded here rather than fixed (D18: a fix never rides inside a refactor commit), and
 *    ruled DEFERRED to the Keycloak retrieval work. The test below pins the rendering AS IT SHIPS, empty included,
 *    so that the day the user data arrives this file has to move with it.
 *  - the network-error trio: the two refs `src/features/browse/useBrowseTreeWiring.ts` writes in its two `catch`
 *    blocks, plus the opener with its OPTIONAL argument - the shipped `onNodeSelect` catch writes the copy itself
 *    and then calls the opener with nothing, which is what shows the dialog without overwriting that copy.
 *  - `noteColumns`: the ONE column array BOTH layouts render (`:note-columns`), its never-rendered commented-out
 *    `createDate` column travelling with it unrendered, the way `sha256Signature` travelled in `P4.7` (D18 + G41).
 *
 * GOTCHA **G50** governs every count below: both files' header comments NAME the very things these tests look for.
 * Needles are therefore declaration-shaped or import-shaped, counts are taken with `split` (G48: a literal carrying
 * `$` `(` `)` matches nothing when built into a `RegExp`), and the composable's own CODE is sliced off its header
 * before it is counted. The `reactive()` wrapper decision D26 names is NOT created by the shipped file - it is
 * built where the model is first consumed, in the next step - so the wrapper test below composes it the way that
 * component will, and says out loud (G46) which rung that evidence stands on.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** The composable's CODE only - its header quotes the members it owns (G50), so the header is sliced off. */
const modelBody = modelSource.slice(modelSource.indexOf('export function useBrowseModel'));

/** The view's `return {...}` block: the exact place G39's `TS18004` fires in when a name is dropped. */
const returnStart = browseSource.indexOf('    return {');
const browseReturnBlock = browseSource.slice(returnStart, browseSource.indexOf('\n    };', returnStart));

/** The CALL, sliced out of the view (the view's comments name the same seven members, G50). */
const callStart = browseSource.indexOf('const {\n      user,\n');
const modelCall = browseSource.slice(callStart, browseSource.indexOf('} = useBrowseModel();', callStart));

const noteRow = (id = 'n-1'): Note => ({
  id,
  title: `Title of ${id}`,
  content: 'body',
  parentNotenodeId: 'root-1',
  createDate: '2026-10-20T00:00:00.000Z',
  active: true,
});

let log: Mock;
let model: ReturnType<typeof useBrowseModel>;

beforeEach(() => {
  setActivePinia(createPinia());
  log = vi.spyOn(console, 'log').mockImplementation(() => {});
  model = useBrowseModel();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * 1. The About pair - moved AS-IS, empty user included (candidate D-16 recorded, not fixed).
 * ------------------------------------------------------------------ */

describe('the About pair (user / aboutDialogVisible / showAboutDialog)', () => {
  it('starts closed and silent, the way the view shipped it', () => {
    expect(model.user.value).toBe('');
    expect(model.aboutDialogVisible.value).toBe(false);
  });

  it('the opener logs, writes the shipped copy out of the user store and opens the dialog', () => {
    model.showAboutDialog();

    expect(log).toHaveBeenCalledWith('showAboutDialog');
    // An untouched store renders as two spaces and a pair of parentheses. That IS what the browser answers today
    // ("User:  ()"), which is candidate D-16: measured here so it is not silently invented and not silently fixed.
    expect(model.user.value).toBe('  ()');
    expect(model.aboutDialogVisible.value).toBe(true);
  });

  it('the copy is the store shape: fill the store through Pinia and the same line renders the name', () => {
    const userStore = useUserStore();
    // Written as plain state on purpose. `setUserMetadata` has no call site on this branch, and a test that used it
    // would move the measurement candidate D-16 rests on (D-16 stays DEFERRED to the Keycloak retrieval work).
    userStore.firstname = 'Ada';
    userStore.lastname = 'Lovelace';
    userStore.login = 'ada';

    model.showAboutDialog();

    expect(model.user.value).toBe('Ada Lovelace (ada)');
  });

  it('the log line and the copy travelled verbatim: once in the facade, none left in the view', () => {
    expect(count(modelBody, "console.log('showAboutDialog');")).toBe(1);
    expect(count(browseSource, "console.log('showAboutDialog');")).toBe(0);
    expect(count(modelBody, 'user.value = `${userStore.firstname}')).toBe(1);
    expect(count(browseSource, 'user.value = `${userStore.firstname}')).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * 2. The network-error trio - the shape both of the tree wiring's catch blocks are written against.
 * ------------------------------------------------------------------ */

describe('the network-error trio (the two refs + the opener)', () => {
  it('starts closed, with an empty message', () => {
    expect(model.networkErrorDialogVisible.value).toBe(false);
    expect(model.networkErrorDialogMessage.value).toBe('');
  });

  it('an argument writes the copy and opens', () => {
    model.showNetworkErrorDialog('Failed to load notes for node root-1');

    expect(model.networkErrorDialogMessage.value).toBe('Failed to load notes for node root-1');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('NO argument opens without overwriting a copy the caller wrote first - the shipped onNodeSelect catch', () => {
    model.networkErrorDialogMessage.value = 'URL = /api/notenodes/active, error = Error: boom';

    model.showNetworkErrorDialog();

    expect(model.networkErrorDialogMessage.value).toBe('URL = /api/notenodes/active, error = Error: boom');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('the guard is truthiness, not presence: an empty argument leaves the copy alone', () => {
    model.showNetworkErrorDialog('first copy');
    model.showNetworkErrorDialog('');

    expect(model.networkErrorDialogMessage.value).toBe('first copy');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('the opener is passed as the handler it is: a thunk twice, the name itself twice', () => {
    // Two composers are handed the opener DIRECTLY (`showNetworkError: showNetworkErrorDialog`), the editor and the
    // attachments half take the deferred thunk spelling - both forms existed before this step and neither moved.
    expect(count(browseSource, 'showNetworkError: showNetworkErrorDialog')).toBe(2);
    expect(count(browseSource, 'showNetworkError: (msg) => showNetworkErrorDialog(msg),')).toBe(2);
    expect(count(browseSource, 'showAbout: () => showAboutDialog(),')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * 3. noteColumns - ONE array, TWO layouts (the tree's second copy closed D-1 in P4.4).
 * ------------------------------------------------------------------ */

describe('noteColumns (the notes table the two layouts render)', () => {
  it('exactly ONE column - the commented-out createDate column travelled with it, unrendered', () => {
    const columns = model.noteColumns.value;

    expect(columns).toHaveLength(1);
    // The commented-out half is the shipped shape, moved not cleaned (D18 + G41), the way `P4.7` moved the
    // attachments table's never-rendered column. It is pinned as TEXT because it renders nothing.
    expect(count(modelBody, "name: 'createDate',")).toBe(1);
    expect(count(browseSource, "name: 'createDate',")).toBe(0);
  });

  it('the one column, as data: name, label, align literal, sortable, and field reading the row title', () => {
    const column = model.noteColumns.value[0];

    expect(column.name).toBe('title');
    expect(column.label).toBe('Title');
    expect(column.align).toBe('left');
    expect(column.sortable).toBe(true);
    expect(typeof column.field).toBe('function');
    expect((column.field as (row: Note) => string)(noteRow())).toBe('Title of n-1');
  });

  it('the view hands the SAME array to both layouts (two bindings, no second copy)', () => {
    expect(count(browseSource, ':note-columns="noteColumns"')).toBe(2);
  });
});

/* ------------------------------------------------------------------ *
 * 4. The facade shape: what the view no longer owns, and what the model still does not own.
 * ------------------------------------------------------------------ */

describe('the shape of the move (G50: declaration-shaped and import-shaped needles)', () => {
  it('the view imports the model exactly once and calls it exactly once', () => {
    expect(count(browseSource, "from '../features/browse/useBrowseModel'")).toBe(1);
    expect(count(browseSource, '} = useBrowseModel();')).toBe(1);
  });

  it('the view owns NO state of its own any more: five refs left it, and the model declares exactly those five', () => {
    // Both spellings are counted: the typed one (`ref<QTableColumn[]>([`) does not match the bare `ref(` needle.
    expect(count(browseSource, '= ref(')).toBe(0);
    expect(count(browseSource, '= ref<')).toBe(0);
    expect(count(modelBody, '= ref(')).toBe(4);
    expect(count(modelBody, '= ref<QTableColumn[]>(')).toBe(1);

    // Five declared, five moved, none added, and none of them a copy of a store or of another composable's state -
    // the "no new refs" half of decision D26 measured instead of claimed.
    for (const declaration of [
      "const user = ref('');",
      'const aboutDialogVisible = ref(false);',
      'const networkErrorDialogVisible = ref(false);',
      "const networkErrorDialogMessage = ref('');",
      'const noteColumns = ref<QTableColumn[]>([',
    ]) {
      expect(count(browseSource, declaration), declaration).toBe(0);
      expect(count(modelBody, declaration), declaration).toBe(1);
    }
  });

  it('the view declares neither of the two handlers it used to declare', () => {
    for (const handler of ['const showAboutDialog = () => {', 'const showNetworkErrorDialog = (msg?: string) => {']) {
      expect(count(browseSource, handler), handler).toBe(0);
      expect(count(modelBody, handler), handler).toBe(1);
    }
  });

  it('the three imports travelled with the things they typed (the store, the column type, the note model)', () => {
    for (const needle of ["from '../stores/userStore'", 'import type { QTableColumn }', "from '../models/Note'"]) {
      expect(count(browseSource, needle), needle).toBe(0);
    }
    expect(count(modelSource, "import { useUserStore } from '../../stores/userStore';")).toBe(1);
    expect(count(modelSource, "import type { QTableColumn } from 'quasar';")).toBe(1);
    expect(count(modelSource, "import type { Note } from '../../models/Note';")).toBe(1);
  });

  it('the destructuring names all seven members, and the return block still lists the five it always listed (G39)', () => {
    for (const name of [
      'user,',
      'aboutDialogVisible,',
      'showAboutDialog,',
      'networkErrorDialogVisible,',
      'networkErrorDialogMessage,',
      'showNetworkErrorDialog,',
      'noteColumns,',
    ]) {
      expect(count(modelCall, name), name).toBe(1);
    }

    for (const entry of [
      'user,',
      'noteColumns,',
      'aboutDialogVisible,',
      'networkErrorDialogVisible,',
      'networkErrorDialogMessage,',
    ]) {
      expect(browseReturnBlock.includes(entry), entry).toBe(true);
    }
  });

  it('the template is untouched: the same two dialog bindings and the same table binding, fed from the model now', () => {
    expect(count(browseSource, '<AboutDialog v-model="aboutDialogVisible" :user="user" />')).toBe(1);
    expect(count(browseSource, 'v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage"')).toBe(1);
  });

  it('the tree wiring still receives the trio as three deps - the call, not a comment, is counted (G50)', () => {
    const wiringStart = browseSource.indexOf('useBrowseTreeWiring({');
    const wiringCall = browseSource.slice(wiringStart, browseSource.indexOf('});', wiringStart));

    expect(count(wiringCall, 'networkErrorDialogMessage,')).toBe(1);
    expect(count(wiringCall, 'networkErrorDialogVisible,')).toBe(1);
    expect(count(wiringCall, 'showNetworkErrorDialog,')).toBe(1);
  });

  it('the model owns no lifecycle hook and no request (the mount order and the axios gate are untouched)', () => {
    expect(count(modelBody, 'Mounted')).toBe(0);
    expect(count(modelBody, 'Unmounted')).toBe(0);
    expect(count(modelBody, 'Notify')).toBe(0);
    expect(count(modelBody, "from '../../api/")).toBe(0);
  });

  it('the model mirrors NO store: it reads the user store, and imports neither tree nor notes store', () => {
    expect(count(modelBody, 'useUserStore()')).toBe(1);
    expect(count(modelBody, 'storeToRefs')).toBe(0);
    expect(count(modelBody, 'TreeStore')).toBe(0);
    expect(count(modelBody, 'NotesStore')).toBe(0);
  });

  it('the model is inside the D20 budget (non-test source, <= 250 lines)', () => {
    expect(modelSource.split('\n').length).toBeLessThanOrEqual(250);
  });
});

/* ------------------------------------------------------------------ *
 * 5. The boundary itself (decision D26): ONE reactive model object, refs unwrapped, writes landing through.
 *    RUNG (G46): this composes `reactive(...)` over the real model and reads it back - it proves the wrapper reads
 *    and writes THE SAME refs. It does not prove a mounted component re-renders: no component consumes the model
 *    until the next step, so the browser check is what carries that half.
 * ------------------------------------------------------------------ */

describe('the model as the boundary D26 will pass it (reactive wrapper, composed by the test)', () => {
  it('reactive() over the model unwraps the refs on property access', () => {
    const view = reactive(model);

    expect(view.aboutDialogVisible).toBe(false);
    expect(view.user).toBe('');
    expect(view.networkErrorDialogMessage).toBe('');
    expect(view.noteColumns).toHaveLength(1);
    expect(view.noteColumns[0].name).toBe('title');
  });

  it('a write through the proxy lands on the underlying ref - the mechanism `model.x = $event` rests on', () => {
    const view = reactive(model);

    view.aboutDialogVisible = true;

    expect(model.aboutDialogVisible.value).toBe(true);

    view.networkErrorDialogMessage = 'written through the proxy';
    expect(model.networkErrorDialogMessage.value).toBe('written through the proxy');
  });

  it('a handler reached through the proxy writes the same refs (this is how a child component will open the dialog)', () => {
    const view = reactive(model);

    view.showAboutDialog();

    expect(model.aboutDialogVisible.value).toBe(true);
    expect(model.user.value).toBe('  ()');

    view.showNetworkErrorDialog('copy through the proxy');
    expect(model.networkErrorDialogMessage.value).toBe('copy through the proxy');
    expect(model.networkErrorDialogVisible.value).toBe(true);
  });

  it('the wrapper is a view, not a copy: the state underneath is the very object the composable returned', () => {
    const view = reactive(model);

    expect(toRaw(view)).toBe(model);
    // `ref([...])` makes the ref's OWN value a reactive proxy, and `view.noteColumns` is the proxy of the same raw
    // array - so both sides are normalised with `toRaw` before the identity is claimed (G48's fourth trap: Pinia's
    // and Vue's reactive proxies, compared through `toRaw`). One array, and it is the one both layouts render.
    expect(toRaw(view.noteColumns)).toBe(toRaw(model.noteColumns.value));
  });
});
