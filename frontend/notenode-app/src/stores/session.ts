import { defineStore } from "pinia";

export const useSessionStore = defineStore("session", () => {
  
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

   
// Redirect to OAuth2 login
const redirectToLogin = (redirectUrl?: string) => {
    console.log('Redirect to Login');
    
    if ( redirectUrl === null || redirectUrl === undefined ) {
      console.error('redirectToLogin not expected no url given');
       // window.location.href = "http://localhost:8080/check-auth";
    } else {
      console.log('Redirecting to the URL = ' + redirectUrl);
       setTimeout(() => {
          window.location.href = `${BACKEND_URL}/check-auth?redirect=${encodeURIComponent(redirectUrl)}`;
        }, 3000); // 3 seconds
      
    }
  };

  return {
    redirectToLogin,     
  };
});
