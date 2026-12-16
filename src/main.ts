import { createApp } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

import App from './App.vue';
import router, { installAuthGuard } from './router';
import { handleAuthExpiry } from '@/utils/user-error';
import { StaleChunkRecovery } from '@/utils/stale-chunks';
import { HardwareBack } from '@/services/hardware-back';

import 'remixicon/fonts/remixicon.css';
import './styles/index.css';
// Tailor-side design language, plain CSS second entry, see the file header.
import './styles/tailor.css';

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);

app.use(pinia);

// Auth guard needs Pinia installed before it runs
installAuthGuard(router);

app.use(router);

new StaleChunkRecovery(router).install();
new HardwareBack(router).install();

// Global error safety net, anything that escapes a component without
// being handled (Vue render error, unawaited promise rejection, sync
// throw outside Vue) logs to the console for developers, redirects to
// sign-in when the cause is an expired session, and otherwise stays
// SILENT toward the user.
//
// Skip a small allow-list of benign noise the browser itself emits:
//  - "ResizeObserver loop completed with undelivered notifications" -
//    layout heuristic, not a real failure
//  - Errors thrown from devtools / browser extensions
//  - Vue's HMR machinery during dev hot reload
function isIgnorableError(err: unknown): boolean {
  if (!err) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('ResizeObserver loop') ||
    msg.includes('Non-Error promise rejection captured') ||
    msg.startsWith('Loading chunk') /* stale chunks are handled by StaleChunkRecovery */
  );
}

function onEscapedError(err: unknown, source: string) {
  if (isIgnorableError(err)) return;
  console.error(`[itta:${source}]`, err);
  // Session expiry: when the token dies, EVERY in-flight request 401s
  // at once, redirect to sign-in ONCE instead of surfacing anything.
  if (handleAuthExpiry(err)) return;
  // Everything else stays CONSOLE-ONLY. An error that escaped to a
  // global handler has no user context, and a wall of "Something went
  // wrong" toasts makes the app look broken (user complaint,
  // 2026-07-10: "block all unnecessary toasts"). Actions the user
  // actually took have their own catch handlers with meaningful,
  // deduped copy (toastUserError), those are the only toasters.
}

app.config.errorHandler = (err, _instance, info) => {
  onEscapedError(err, `vue:${info}`);
};

window.addEventListener('error', (event) => {
  onEscapedError(event.error ?? event.message, 'window');
});

window.addEventListener('unhandledrejection', (event) => {
  onEscapedError(event.reason, 'promise');
});

app.mount('#app');
