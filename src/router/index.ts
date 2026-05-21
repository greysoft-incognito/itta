import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';

import type { UserRole } from 'src/types/domain';
import { defineRouter } from '#q-app/wrappers';
import routes from './routes';
import { useAuthStore } from 'src/stores/auth-store';
import { setUnauthorizedHandler } from 'src/services/alova';

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default defineRouter(function (/* { store, ssrContext } */) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : process.env.VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory;

  const Router = createRouter({
    scrollBehavior (to, _from, savedPosition) {
      if (savedPosition) {
        return savedPosition;
      }
      if (to.hash) {
        return {
          el: to.hash,
          top: 0,
          behavior: 'smooth',
        };
      }
      return { left: 0, top: 0 };
    },
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  setUnauthorizedHandler(() => {
    const authStore = useAuthStore();
    const currentRoute = Router.currentRoute.value;

    authStore.clearSession();

    if (currentRoute.path === '/auth/login') return;

    void Router.push({
      path: '/auth/login',
      query: { redirect: currentRoute.fullPath },
    }).catch(() => undefined);
  });

  Router.beforeEach((to) => {
    const authStore = useAuthStore();
    authStore.initialize();

    const requiresAuth =
      to.matched.some((record) => record.meta.requiresAuth) &&
      to.meta.requiresAuth !== false;

    const requiredRole = to.matched.find((record) => record.meta.role)?.meta
      .role as UserRole | undefined;

    if (to.path.startsWith('/auth') && authStore.isAuthenticated) {
      return authStore.getDashboardRoute();
    }

    if (requiresAuth && !authStore.canAccess(requiredRole)) {
      if (authStore.isAuthenticated) {
        return authStore.getDashboardRoute();
      }
      return { path: '/auth/login', query: { redirect: to.fullPath } };
    }

    return true;
  });

  return Router;
});
