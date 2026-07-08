import { createRouter, createWebHistory } from 'vue-router';

// Two routes: the public landing page and the auth-gated admin panel.
// Admin auth is enforced inside AdminPage.vue against Firebase Auth state
// (a router guard can't see the async auth state on first load reliably).
const routes = [
  {
    path: '/',
    name: 'landing',
    component: () => import('@/pages/LandingPage.vue'),
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/pages/AdminPage.vue'),
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    // Support anchor links (e.g. the hero CTA → #register).
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth', top: 12 };
    }
    return { top: 0 };
  },
});
