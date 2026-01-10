import { createRouter, createWebHistory } from 'vue-router'
import axios from 'axios'

import Home from '../views/Home.vue'
import Browse from '../views/Browse.vue'
import NotFoundPage from '../views/NotFoundPage.vue'

import { jwtDecode } from 'jwt-decode'

import { useUserStore } from '../stores/userStore'
import { useSessionStore } from '../stores/session'

import { hasRequiredCookies, getCookie, removeCookie } from '../services/cookieTools'

const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  {
    path: '/browse',
    name: 'browse',
    component: Browse,
    meta: { requiresAuth: true }
  },
  { path: '/:catchAll(.*)', name: 'NotFound', component: NotFoundPage }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, from, next) => {
  const sessionStore = useSessionStore()

  // Shortcut: If no auth required, go through
  if (!to.meta.requiresAuth) {
    return next()
  }

  // No cookies → force login
  if (!hasRequiredCookies()) {
    console.warn('No cookies — redirect to login')
    sessionStore.redirectToLogin(window.location.href)
    return
  }

  const JWTToken = getCookie('notenode_access_token')

  try {
    // Decode & check expiration locally first
    const decodedToken = jwtDecode(JWTToken)
    const currentTime = Math.floor(Date.now() / 1000)

    if (decodedToken.exp && decodedToken.exp < currentTime) {
      console.warn('JWT expired — clearing & redirecting')
      removeCookie('notenode_access_token')
      removeCookie('notenode_id_token')
      sessionStore.redirectToLogin(window.location.href)
      return
    }

    // Backend validation
    const response = await axios.get('/api/check-auth', {
      headers: { Authorization: `Bearer ${JWTToken}` },
      withCredentials: true
    })

    if (response.status !== 200) {
      console.warn('Auth not valid — redirect')
      sessionStore.redirectToLogin(window.location.href)
      return
    }

    // Populate user store
    const userStore = useUserStore()
    const claims = response.data.claims
    userStore.setUserMetadata({
      login: claims.preferred_username,
      email: claims.email,
      firstname: claims.given_name,
      lastname: claims.family_name
    })

    return next()
  } catch (err) {
    console.error('Auth error — redirect to login', err)
    sessionStore.redirectToLogin(window.location.href)
  }
})

export default router
