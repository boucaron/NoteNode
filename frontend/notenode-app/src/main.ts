import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';

// Quasar setup
// Dark is NOT imported here: Browse.vue and HistoryDialog.vue import and drive it directly
// (main.ts never used it - TS6133).
import { Quasar, Dialog, Notify } from 'quasar';
import quasarIconSet from 'quasar/icon-set/material-icons';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/src/css/index.sass';

// Global Vditor styles
import 'vditor/dist/index.css';

import './style.css';

const app = createApp(App);

app.use(router);
app.use(createPinia());

app.use(Quasar, {
  plugins: {
    Dialog,
    Notify,
  },
  iconSet: quasarIconSet,
});

app.mount('#app');
