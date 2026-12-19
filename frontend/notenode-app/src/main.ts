import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';

// Quasar setup
// Dark is NOT imported here: Browse.vue and HistoryDialog.vue import and drive it directly
// (main.ts never used it - TS6133).
// CORRECTION IN NEW TEXT, 2026-11-10 (`P8` working session 45, the owner's "Do the recommendation" on
// option (B) of `docs/P8-PLAN.md` section 74), THE TWO SENTENCES ABOVE STAND AS COMMITTED AND ARE STALE IN
// THEIR NAMES: `Browse.vue` no longer exists on this tree (it is `views/BrowseView.vue` + `features/navigation/
// useLayoutPanels.ts` + `components/BrowseChrome.vue` since the P4 collapse), and `features/history/
// HistoryDialog.vue` imports NO `Dark` -- measured by a grep over `src` for `Dark`: the ONLY `Dark` import in
// this application is `features/navigation/useLayoutPanels.ts:2`. "Dark is NOT imported here" is TRUE and still
// true after this act: what changed is that this file now has a NIGHT AT BOOT to describe -- the OS preference
// is read and applied in `useLayoutPanels.ts`, not here, because that composable is the only writer of
// `stores/uiStore.ts`'s `isDark` and the only place a theme change is pushed out to Quasar, the document
// classes and the live editor. Registering Quasar's `Dark` plugin in the `plugins` block below was NOT done
// and is NOT needed: `useLayoutPanels.ts` calls the plugin object directly, as it has since P4.2.
import { Quasar, Dialog, Notify } from 'quasar';
import quasarIconSet from 'quasar/icon-set/material-icons';
// P8 row `R8.3` (2026-11-07, ruled "(B)" -- hand-rolled, no dependency fetched): the ONE locale read this file
// makes, and it is made in `./i18n/locale.ts` rather than here. Absent the env key the answer is 'en', which is
// what Quasar answered before this line existed, so nothing on screen moves until the owner sets the key.
import { initAppLocale, quasarLangPack } from './i18n/locale';
// REMAINS row 3 item 2 (2026-12-19, the owner's ordered FIX): the ONE-TIME storage migration runs here, BEFORE
// `initAppLocale` below and before any store or component reads a key -- it copies the inventoried legacy rows
// into the `notenode.*` namespace (copies, 0 delete; marker `notenode.migrated` makes a second boot a 0-change
// boot). The inventory, the idempotence and the locale precedence stand in the file itself.
import { migrateLegacyStorage } from './stores/legacyStorageMigration';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/src/css/index.sass';

// Global Vditor styles
import 'vditor/dist/index.css';

import './style.css';

const app = createApp(App);

// P8 row `R8.3` STAGE A (2026-11-07, `docs/P8-PLAN.md` section 20): this run's locale is DECIDED here, once, before
// Quasar is installed -- a stored choice first, then the build-time key this file does not read, then the named
// default. The decision and its order live in `./i18n/locale.ts`; the line below only says "decide at startup".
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
