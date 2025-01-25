import { createRouter, createWebHistory } from 'vue-router';


import axios from 'axios';

import Home from '../views/Home.vue';
import Browse from '../views/Browse.vue';
// import EditorPage from '@/views/EditorPage.vue'; // Path to EditorPage.vue
import NotFoundPage from '../views/NotFoundPage.vue';

import {jwtDecode} from "jwt-decode";

import { useUserStore } from '../stores/userStore';

const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  { path: '/browse', name: 'browse', component: Browse , meta: { requiresAuth: true }},
  { path: '/:catchAll(.*)', name: 'NotFound', component: NotFoundPage },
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

    console.log('Router debug to = ' + JSON.stringify(to) + ' from = ' + JSON.stringify(from));
    const baseUrl = 'http://localhost:5173';
    const urlRedirect = baseUrl + to.fullPath;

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
          redirectToLogin(urlRedirect);
        }

        // Send request to backend to validate the JWT token
        const response = await axios.get("/api/check-auth", 
          { headers: {"Authorization" : `Bearer ${JWTToken}`},
             withCredentials: true }
        );

        if (response.status === 200) {

    //       console.log('Debug check-auth  = ' + JSON.stringify(response.data));            
          console.log('Debug check-auth  = ' + response.data.claims.preferred_username + ' ' + response.data.claims.email + ' ' + response.data.claims.given_name  + ' '  +  response.data.claims.family_name);

          

          const userStore = useUserStore();          

          // Set user metadata
          userStore.setUserMetadata({
              login: response.data.claims.preferred_username,
              email: response.data.claims.email,
              firstname: response.data.claims.given_name,
              lastname: response.data.claims.family_name,
          });

          next(); // User is authenticated, proceed
        } else {
          console.warn("Unexpected response, redirecting to login...");
          alert("Unexpected response, redirecting to login...")
          redirectToLogin(urlRedirect);
        }
      } catch (error) {
        console.error("Authentication check failed, redirecting to login...");
        alert("Authentication check failed, redirecting to login...")
        redirectToLogin(urlRedirect);
      }
    } else {
      console.warn("Required cookies are missing, redirecting to login...");
      alert("Required cookies are missing, redirecting to login...")
      redirectToLogin(urlRedirect);
    }
  } else {
    // Route does not require authentication
    next();
  }
});

// Redirect to OAuth2 login
const redirectToLogin = (redirectUrl?: string) => {
  console.log('Redirect to Login');
  
  if ( redirectUrl === null || redirectUrl === undefined ) {
    console.error('redirectToLogin not expected no url given');
     // window.location.href = "http://localhost:8080/check-auth";
  } else {
    console.log('Redirecting to the URL = ');
     setTimeout(() => {
        window.location.href = "http://localhost:8080/check-auth?redirect=" + encodeURIComponent(redirectUrl);
      }, 3000); // 3 seconds
    
  }
};


export default router;
