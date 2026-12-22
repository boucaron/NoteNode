/* THE EDITOR SURFACE'S TWO MAPPINGS -- the part of this file that is neither bar nor upload, kept when the file
   split 2026-12-22 (the 250-line aim pass, the third split of the feature, the owner-ordered design change on it):
   which container the live instance mounts into (`EDITOR_CONTAINER_IDS`, `editorContainerId`) and which theme it
   draws under (`editorTheme`). The toolbar arrays and the glyphs went to `./editorToolbarEntries.ts` +
   `./editorToolbar.ts`, the upload hooks to `./editorUpload.ts`. NOT here: the `new Vditor(...)` call (the
   composable owns the instance and the mount) nor the `#vditor` / `#vditorMobile` `<div>`s, which
   `DesktopLayout.vue` and `MobileLayout.vue` render; the attachments dialog its `sponsor` button opens is `P4.7`'s. */

/** `DesktopLayout.vue` renders `<div id="vditor">`, `MobileLayout.vue` `<div id="vditorMobile">`; both are
 *  always mounted -- only CSS hides one -- which is why `P4.fix-2` rebuilt into whichever became visible (D-3). */
export const EDITOR_CONTAINER_IDS = { desktop: 'vditor', mobile: 'vditorMobile' } as const;

/** Which container the live instance mounts into: maps `useLayoutPanels`'s active-layout flag (D18) to an id. */
export function editorContainerId(isMobile: boolean): string {
  return isMobile ? EDITOR_CONTAINER_IDS.mobile : EDITOR_CONTAINER_IDS.desktop;
}

/** Vditor's theme for the day/night flag: `isDark` can only be true after a re-init, never at mount. */
export function editorTheme(isDark: boolean): 'dark' | 'classic' {
  return isDark ? 'dark' : 'classic';
}
