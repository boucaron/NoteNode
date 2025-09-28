import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

// PrimeVue imports
import PrimeVue from 'primevue/config';

import Aura from '@primevue/themes/aura'; // PrimeVue theme
// import 'primevue/resources/primevue.min.css'; // Core PrimeVue CSS
import 'primeicons/primeicons.css'; // PrimeVue Icons

import 'primeflex/primeflex.css'; // PrimeFlex Styles

import router from './router'; // Path to your router setup

import { createPinia } from 'pinia';

// Import global Vditor styles
import 'vditor/dist/index.css'; // Vditor Styles


import Tooltip from 'primevue/tooltip';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';
import Toast from 'primevue/toast';


const pinia = createPinia();
const app = createApp(App);


app.directive('tooltip', Tooltip);

app.use(pinia);
app.use(router);
app.use(ConfirmationService);
app.use(ToastService);
app.component('Toast', Toast);

// Use PrimeVue for UI components
app.use(PrimeVue, {
		  theme: {
		  	 preset: Aura,
		 	options: {
			            prefix: 'p',
				// darkModeSelector: 'system',
				darkModeSelector: '.my-app-dark',
				cssLayer: false
			   }
			 }
});

app.mount('#app');

