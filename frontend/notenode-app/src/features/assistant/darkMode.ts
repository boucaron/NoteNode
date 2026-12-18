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
import { ref } from 'vue';

/** The single day/night flag. False is the shipped default face. */
export const isDark = ref(typeof document !== 'undefined' && document.body.classList.contains('body--dark'));

/** Vditor's theme for the flag -- the mapping NoteNode runs for its editor. */
export function editorTheme(isDark: boolean): 'dark' | 'classic' {
  return isDark ? 'dark' : 'classic';
}
