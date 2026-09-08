import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor wraps the same Vite bundle the web app ships. `webDir` therefore
 * points at the normal `vite build` output — run `pnpm build:prod` (or any
 * production build) before `cap sync` so the bundle baked into the APK
 * resolves VITE_PROD_API_URL rather than the localhost dev API, which on a
 * handset would point at the handset itself.
 */
const config: CapacitorConfig = {
  appId: 'com.greysoft.itta.app',
  appName: 'Itta',
  webDir: 'dist',
  android: {
    // The WebView is served from https://localhost so vue-router's
    // createWebHistory keeps working and the origin stays secure — the
    // camera/measurement flow (@mediapipe) needs a secure context.
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
