import { createRouter, createWebHistory } from 'vue-router';


import axios from 'axios';

import Home from '../views/Home.vue';
import Browse from '../views/Browse.vue';
// import EditorPage from '@/views/EditorPage.vue'; // Path to EditorPage.vue

const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  { path: '/browse', name: 'browse', component: Browse , meta: { requiresAuth: true }},
 // { path: '/editor', name: 'editor', component: EditorPage },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});


// Global navigation guard
router.beforeEach(async (to, from, next) => {
  // Check if the route requires authentication (use meta fields)
  if (to.meta.requiresAuth) {
    try {
      // Check if the user is authenticated by calling the backend API
      const response = await axios.get("/api/check-auth", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("keycloak-token")}`, // Or get token from anywhere
        },
      });

      // If the user is authenticated, continue the navigation
      if (response.status === 200) {
        next();
      }
    } catch (error) {
      // If not authenticated, redirect to the Keycloak login page
      console.log("Not authenticated, redirecting to Keycloak login...");
      window.location.href =
         'http://localhost:8080/oauth2/authorization/keycloak';
    }
  } else {
    // If route does not require authentication, continue
    next();
  }
});

export default router;
