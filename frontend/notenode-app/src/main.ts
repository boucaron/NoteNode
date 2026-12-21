import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';

// Quasar setup
// Dark is NOT imported here: Browse.vue and HistoryDialog.vue import and drive it directly
// (main.ts never used it - TS6133).
// CORRECTION IN NEW TEXT (P8 option (B), docs/P8-PLAN.md section 74): the two sentences above stand as
// committed and are stale in their names - since the P4 collapse the view is views/BrowseView.vue, and the
// ONLY `Dark` import in this application is features/navigation/useLayoutPanels.ts. "Dark is NOT imported
// here" stays TRUE; what changed is a NIGHT AT BOOT: the OS preference is applied in `useLayoutPanels.ts`,
// the only writer of stores/uiStore.ts's `isDark` and the only place a theme change reaches Quasar, the
// document classes and the live editor. Registering Quasar's `Dark` plugin was NOT done and is NOT needed -
// useLayoutPanels.ts calls the plugin object directly (since P4.2).
import { Quasar, Dialog, Notify } from 'quasar';
import quasarIconSet from 'quasar/icon-set/material-icons';
// P8 row `R8.3` (ruled "(B)" -- hand-rolled, no dependency fetched): the ONE locale read this file makes, made
// in `./i18n/locale.ts` rather than here. Absent the env key the answer is 'en', so nothing on screen moves
// until the key is set.
import { initAppLocale, quasarLangPack } from './i18n/locale';
// REMAINS row 3 item 2 (owner-ordered FIX): the ONE-TIME storage migration runs here, BEFORE `initAppLocale`
// below and before any store or component reads a key - it copies the inventoried legacy rows into the
// `notenode.*` namespace (copies, 0 delete; marker `notenode.migrated` makes a second boot a 0-change boot).
import { migrateLegacyStorage } from './stores/legacyStorageMigration';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/src/css/index.sass';

// Global Vditor styles
import 'vditor/dist/index.css';

import './style.css';

const app = createApp(App);

// P8 row `R8.3` STAGE A (docs/P8-PLAN.md section 20): this run's locale is DECIDED here, once, before Quasar is
// installed - stored choice first, then the build-time key, then the named default; the order lives in ./i18n/locale.ts.
migrateLegacyStorage();
initAppLocale();

app.use(router);
app.use(createPinia());

app.use(Quasar, {
  plugins: {
    Dialog,
    Notify,
  },
  iconSet: quasarIconSet,
  // Quasar's own pack, picked by the locale this file reads once above: it is what answers Quasar's labels
  // (dialog buttons, table labels, pagination, date and time pickers) in that language.
  lang: quasarLangPack(),
});

app.mount('#app');
