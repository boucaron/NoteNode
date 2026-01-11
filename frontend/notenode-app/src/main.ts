import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'

// Quasar setup
import { Quasar, Dialog, Notify, Dark } from 'quasar'
import quasarIconSet from 'quasar/icon-set/material-icons'
import '@quasar/extras/material-icons/material-icons.css'
import 'quasar/src/css/index.sass'

// Global Vditor styles
import 'vditor/dist/index.css'

import './style.css'

const app = createApp(App)

app.use(router)
app.use(createPinia())

app.use(Quasar, {
  plugins: {
    Dialog,
    Notify
  },
  iconSet: quasarIconSet
})

app.mount('#app')
