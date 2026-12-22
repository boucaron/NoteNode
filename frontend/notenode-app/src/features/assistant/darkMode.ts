// Day/night for the assistant panel (ported 2026-12-16 from NoteNode's `useLayoutPanels.ts`
// `prefersDarkAtBoot` and `vditorConfig.ts` `editorTheme`). `isDark` is the ONE day/night
// flag; `editorTheme` maps it to Vditor's theme ('dark' / 'classic'). The panel is not an
// app of its own -- it FOLLOWS the host's face and owns 0 toggle (TRIM 2026-12-17: deleted
// `setDayMode`, `setNightMode`, `PREFERS_DARK_QUERY`, `prefersDarkAtBoot`,
// `PreferredDarkReader` and the quasar `Dark` import; the Day Mode / Night Mode rows left
// ui/menuGroups.ts; the i18n 'dayMode' / 'nightMode' labels left the dictionary too,
// 2026-12-18). `isDark` is seeded from the host <body>'s `body--dark` class -- the class
// NoteNode's Quasar Dark plugin already pushes -- and the LIVE FOLLOW block at the foot of
// this file re-reads it on every host flip (2026-12-18), so the panel can never flip the
// host nor fight its store. Entry points into this file: `VEditor.vue`'s `watch(isDark, ...)`
// and its `theme: editorTheme(isDark.value)` reads.
import { ref } from 'vue';

/** The single day/night flag. False is the shipped default face. */
export const isDark = ref(typeof document !== 'undefined' && document.body.classList.contains('body--dark'));

/** Vditor's theme for the flag -- the mapping NoteNode runs for its editor. */
export function editorTheme(isDark: boolean): 'dark' | 'classic' {
  return isDark ? 'dark' : 'classic';
}

// LIVE FOLLOW (2026-12-18, f69ccdc -- supersedes the boot-only follow ruling the port
// arrived with): the seed ran at module load, BEFORE the host's Quasar Dark plugin paints
// body--dark, and the 2026-12-17 trim left 0 writers, so a night host mounted day themes
// (measured: code text #24292e on chip #3a3a42 = 1.30:1). A MutationObserver on <body>'s
// class attribute re-reads `body--dark` into `isDark` on every host flip; the panel reads
// only -- 0 writers touch the host. The only surfaces that flip that class are the host's
// own View-menu rows (src/features/ui/menuGroupsScreenAndSession.ts:131-140 ->
// useLayoutPanels.ts `dayMode` / `nightMode` -> Quasar Dark). The observer attaches only
// where a DOM exists: vitest runs in the node environment with 0 document, where the module
// stands on the seeded value. The OS query deleted 2026-12-17 stays deleted; 0 OS query is
// re-added.
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const syncFromHost = (): void => {
    isDark.value = document.body.classList.contains('body--dark');
  };
  new MutationObserver(syncFromHost).observe(document.body, { attributeFilter: ['class'] });
  syncFromHost();
}
