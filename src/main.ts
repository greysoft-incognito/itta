import { createApp } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

import App from './App.vue';
import router, { installAuthGuard } from './router';
import { useUiStore } from '@/stores/ui';

import 'remixicon/fonts/remixicon.css';
import './styles/index.css';
// Tailor-side design language — plain CSS second entry, see the file header.
import './styles/tailor.css';

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);

app.use(pinia);

// Auth guard needs Pinia installed before it runs
installAuthGuard(router);

app.use(router);

// Global error safety net — anything that escapes a component without
// being handled (Vue render error, unawaited promise rejection, sync
// throw outside Vue) now logs AND surfaces a toast so the user gets
// real feedback instead of a frozen-looking screen.
//
// Skip a small allow-list of benign noise the browser itself emits:
//  - "ResizeObserver loop completed with undelivered notifications" —
//    layout heuristic, not a real failure
//  - Errors thrown from devtools / browser extensions
//  - Vue's HMR machinery during dev hot reload
function isIgnorableError(err: unknown): boolean {
  if (!err) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('ResizeObserver loop') ||
    msg.includes('Non-Error promise rejection captured') ||
    msg.startsWith('Loading chunk') /* chunk-loading retries are handled by Vite */
  );
}

function toastError(err: unknown, source: string) {
  if (isIgnorableError(err)) return;
  console.error(`[global-error:${source}]`, err);
  // Lazy-resolve the ui store — pinia is mounted by this point but
  // calling useUiStore() at module-init time would fail because the
  // pinia instance is installed via app.use() above.
  try {
    const ui = useUiStore();
    const msg = err instanceof Error && err.message ? err.message : 'Something went wrong.';
    ui.toast(msg, 'error');
  } catch {
    /* ui store not ready — error happened before mount, nothing to do */
  }
}

app.config.errorHandler = (err, _instance, info) => {
  toastError(err, `vue:${info}`);
};

window.addEventListener('error', (event) => {
  toastError(event.error ?? event.message, 'window');
});

window.addEventListener('unhandledrejection', (event) => {
  toastError(event.reason, 'promise');
});

app.mount('#app');
