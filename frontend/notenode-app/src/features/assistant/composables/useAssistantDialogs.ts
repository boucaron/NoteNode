import { ref, computed, type ComputedRef, type Ref } from 'vue';
import type { Session } from '../types';
import { useAppLocale } from '../i18n/app';
import { tabLabel } from '../ui/tabLabel';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the three dialog flags of the composition root moved
// here VERBATIM out of `../AssistantChat.vue` -- the About flag, the Close-tab flag with its confirm and
// the tab label the dialog names. They keep living in the composition root because `useAssistantDialogs()`
// is called there, in its setup, exactly as the three refs were made there. 0 behavior change; the
// settings flag stands in `AssistantChat.vue` because the header gear and ControlsRow share it in the
// template itself.

export interface UseAssistantDialogsDeps {
  activeId: Ref<string | null>;
  sessionList(): Session[];
  closeSession(id: string): void;
}

export interface UseAssistantDialogsReturn {
  aboutOpen: Ref<boolean>;
  openAbout(): void;
  closeTabOpen: Ref<boolean>;
  openCloseTab(): void;
  confirmCloseTab(): void;
  closeTabLabel: ComputedRef<string>;
}

export function useAssistantDialogs(deps: UseAssistantDialogsDeps): UseAssistantDialogsReturn {
  // The About dialog flag (17 Dec 2026, the owner's word "do it" on the About-dialog ask):
  // it lives HERE (composition root) because the About menu row exists in FOUR places -- the
  // desktop bar, the drawer's bar twin, and their press handlers all reach this one flag.
  // The dialog itself is AboutDialog.vue, mounted once below.
  const aboutOpen = ref(false);
  function openAbout(): void {
    aboutOpen.value = true;
  }

  // The Close-tab VALIDATION flag (17 Dec 2026, the owner's word "What is missing now is a
  // close on a session for a given tab, add a menu entry, with a validation dialog"): the
  // Session row raises it HERE (same composition-root habit as About -- the row exists in
  // bar AND drawer). Nothing leaves the store until CloseTabDialog answers 'confirm';
  // then useSession.closeSession removes the ACTIVE tab's session and moves the active
  // tab to its neighbor. The dialog names the tab with the pill's own shared label.
  const closeTabOpen = ref(false);
  const { t } = useAppLocale();
  function openCloseTab(): void {
    closeTabOpen.value = true;
  }
  function confirmCloseTab(): void {
    deps.closeSession(deps.activeId.value as string);
    closeTabOpen.value = false;
  }
  const closeTabLabel = computed(() => {
    const list = deps.sessionList();
    const i = list.findIndex((s) => s.id === deps.activeId.value);
    // TYPECHECK FIX 2026-12-18 (`noUncheckedIndexedAccess`, tsconfig.app.json :23): `list[i]` is typed
    // `Session | undefined`; `i >= 0` already proves the entry exists, so this is the same read written so the checker
    // can see it. 0 behavior change.
    const found = list[i];
    return i >= 0 && found !== undefined ? tabLabel(found, i, t) : '';
  });

  return { aboutOpen, openAbout, closeTabOpen, openCloseTab, confirmCloseTab, closeTabLabel };
}
