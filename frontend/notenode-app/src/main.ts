import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';

// Quasar setup
// Dark is NOT imported here: Browse.vue and HistoryDialog.vue import and drive it directly
// (main.ts never used it - TS6133).
import { Quasar, Dialog, Notify } from 'quasar';
import quasarIconSet from 'quasar/icon-set/material-icons';
// P8 row `R8.3` (2026-11-07, ruled "(B)" -- hand-rolled, no dependency fetched): the ONE locale read this file
// makes, and it is made in `./i18n/locale.ts` rather than here. Absent the env key the answer is 'en', which is
// what Quasar answered before this line existed, so nothing on screen moves until the owner sets the key.
import { initAppLocale, quasarLangPack } from './i18n/locale';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/src/css/index.sass';

// Global Vditor styles
import 'vditor/dist/index.css';

import './style.css';

const app = createApp(App);

// P8 row `R8.3` STAGE A (2026-11-07, `docs/P8-PLAN.md` section 20): this run's locale is DECIDED here, once, before
// Quasar is installed -- a stored choice first, then the build-time key this file does not read, then the named
// default. The decision and its order live in `./i18n/locale.ts`; the line below only says "decide at startup".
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
