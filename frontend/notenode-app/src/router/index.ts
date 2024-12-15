import { createRouter, createWebHistory } from 'vue-router';
import Home from '../views/Home.vue';
import Browse from '../views/Browse.vue';
// import EditorPage from '@/views/EditorPage.vue'; // Path to EditorPage.vue

const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  { path: '/browse', name: 'browse', component: Browse },
 // { path: '/editor', name: 'editor', component: EditorPage },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
