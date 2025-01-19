import { createRouter, createWebHistory } from 'vue-router';


import axios from 'axios';

import Home from '../views/Home.vue';
import Browse from '../views/Browse.vue';
// import EditorPage from '@/views/EditorPage.vue'; // Path to EditorPage.vue

import {jwtDecode} from "jwt-decode";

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


// Utility function to check if cookies are present
const hasRequiredCookies = () => {
  console.log('cookie = ' + JSON.stringify(document.cookie));
  return document.cookie.includes("notenode_access_token") && document.cookie.includes("notenode_id_token");
};

function getCookie(cname) {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(document.cookie);
  let ca = decodedCookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) == " ") {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

const removeCookie = (name:string ) => {
  document.cookie = `${name}=; Max-Age=0; path=/`;
};

// Global navigation guard
router.beforeEach(async (to, from, next) => {
  // Check if the route requires authentication
  if (to.meta.requiresAuth) {
    if (hasRequiredCookies()) {
      try {
        const JWTToken  = getCookie("notenode_access_token");
        console.log('JWTToken = ' + JWTToken);

        const decodedToken = jwtDecode(JWTToken);
        // console.log("Decoded JWT:", decodedToken);

        // Check token expiration
        const currentTime = Math.floor(Date.now() / 1000); // Current time in seconds
        if (decodedToken.exp && decodedToken.exp < currentTime) {
          console.warn("JWT token has expired, redirecting to login...");        
          removeCookie("notenode_access_token");
          removeCookie("notenode_id_token");
          redirectToLogin();
        }

        // Send request to backend to validate the JWT token
        const response = await axios.get("/api/check-auth", 
          { headers: {"Authorization" : `Bearer ${JWTToken}`},
             withCredentials: true }
        );

        if (response.status === 200) {
          next(); // User is authenticated, proceed
        } else {
          console.warn("Unexpected response, redirecting to login...");
          redirectToLogin();
        }
      } catch (error) {
        console.error("Authentication check failed, redirecting to login...");
        redirectToLogin();
      }
    } else {
      console.warn("Required cookies are missing, redirecting to login...");
      redirectToLogin();
    }
  } else {
    // Route does not require authentication
    next();
  }
});

// Redirect to OAuth2 login
const redirectToLogin = () => {
   // window.location.href = "http://localhost:8080/check-auth";
};


export default router;
