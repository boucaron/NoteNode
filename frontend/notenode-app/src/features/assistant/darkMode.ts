// Day/night at boot -- the NoteNode practice reused (ported 2026-12-16 from
// NoteNode's `useLayoutPanels.ts` `prefersDarkAtBoot` and `vditorConfig.ts`
// `editorTheme`). The app asks the browser ONE question at page load:
// does the OS report `prefers-color-scheme: dark`? If YES, the app boots in
// its night face (Quasar's `body--dark` + Vditor `theme: 'dark'`, which is
// what makes mermaid render with its dark palette). If NO -- no reader, a
// throw, a non-boolean answer -- the answer is FALSE, the light face: the
// decision fails safe to the same state a node/SSR run sees. Follow is at
// BOOT only (NoteNode's own ruling): an OS that flips mid-session is not
// chased -- a reload moves the app.
//
// ONE OWNER OF ONE FACT (the NoteNode uiStore pattern, condensed): `isDark`
// below is the single day/night flag. `main.ts` seeds it once at boot; the
// header toggle moves it through the two writers below (`setDayMode` /
// `setNightMode` -- mirrors of NoteNode's menu handlers), and each writer
// moves Quasar's Dark plugin with it, so the `body--dark` class is never
// hand-pushed alongside the plugin (the shape NoteNode wrote its store to
// end). `VEditor.vue` watches the flag and re-themes live Vditor instances.
//
// 17 Dec 2026 (row A slice 2): the "header toggle" above became a PAIR of View
// rows in the menu bar (Day Mode / Night Mode, src/ui/menuGroups.ts). The flag,
// the two writers and everything they move stand exactly as written here --
// only the surface that presses them changed.

// TRIM (2026-12-17, implementation B at the owner's ordered word): this file now
// lives inside NoteNode's assistant panel (features/assistant) and the panel is
// NOT an app of its own -- it FOLLOWS THE HOST'S NIGHT FACE and owns 0 toggle.
// `isDark` below is seeded once from the host document's own `body--dark` class,
// the class NoteNode's Quasar Dark plugin already puts on <body>; 0 writer here
// moves the flag, so the panel can never flip the host nor fight its store.
// Deleted by this trim: `setNightMode`, `setDayMode`, `PREFERS_DARK_QUERY`,
// `prefersDarkAtBoot`, `PreferredDarkReader` and the `quasar` `Dark` import. The
// Day Mode / Night Mode rows that called those writers were removed from
// ui/menuGroups.ts by the same act; the i18n 'dayMode' / 'nightMode' rows stand
// untouched (unused labels, 0 locale text moved). Read the header comment above
// with THIS block as its correction: it names writers that no longer exist, and
// committed text is not rewritten.
//
// ENTRY POINTS (2026-12-18, review row 10): read the header text above as committed
// but out of date -- the "header toggle" and its `setDayMode` / `setNightMode` writers
// are gone (the TRIM block above). The day/night switch as of this date is the LIVE
// FOLLOW block at the foot of this file (landed at f69ccdc): a MutationObserver on the
// host <body>'s class attribute re-reads `body--dark` into `isDark` on every host flip.
// The only surfaces that flip that class are NoteNode's OWN View-menu rows -- Day Mode /
// Night Mode at src/features/ui/menuGroupsScreenAndSession.ts:131-140, running the
// `dayMode` / `nightMode` handlers of src/features/navigation/useLayoutPanels.ts, which
// move Quasar's Dark plugin -- and the panel itself holds 0 toggle: its sole entry
// points into this file are `VEditor.vue`'s `watch(isDark, ...)` and its
// `theme: editorTheme(isDark.value)` reads. Committed text stands; this block corrects.
import { ref } from 'vue';

/** The single day/night flag. False is the shipped default face. */
export const isDark = ref(typeof document !== 'undefined' && document.body.classList.contains('body--dark'));

/** Vditor's theme for the flag -- the mapping NoteNode runs for its editor. */
export function editorTheme(isDark: boolean): 'dark' | 'classic' {
  return isDark ? 'dark' : 'classic';
}

// LIVE FOLLOW (2026-12-18, the owner's ordered words, verbatim: 'In dark mode it seems there
// is a generic issue on the color used to display the text ... can you investigate that' then
// 'Ok do it'): the flag above was SEEDED once at module load -- BEFORE the host's Quasar Dark
// plugin paints body--dark from its onMounted -- and 0 writer moved it after the 2026-12-17
// trim, so a night host mounted day themes (measured at this stop: isDark false with
// body--dark on the body; code text #24292e on chip #3a3a42 = 1.30:1). This block makes the
// flag FOLLOW the host's face: a MutationObserver on <body>'s class attribute re-reads
// body--dark on every host flip. 0 new writer touches the host: the panel READS only the
// class its own host store pushes. The observer attaches only where a DOM exists -- vitest in
// this repo runs in the node environment with 0 document, where the module stands on the
// seeded value. Read the file header's "Follow is at BOOT only" line with THIS block as its
// correction -- the committed text stands as written; the follow ruling for the HOST's face
// moved on this date (0 OS query is re-added; the 2026-12-17 trim deleted it and it stays
// deleted).
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const syncFromHost = (): void => {
    isDark.value = document.body.classList.contains('body--dark');
  };
  new MutationObserver(syncFromHost).observe(document.body, { attributeFilter: ['class'] });
  syncFromHost();
}
