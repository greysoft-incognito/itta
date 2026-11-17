import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor wraps the same Vite bundle the web app ships. `webDir` therefore
 * points at the normal `vite build` output — run `pnpm build:prod` (or any
 * production build) before `cap sync` so the bundle baked into the APK
 * resolves VITE_PROD_API_URL rather than the localhost dev API, which on a
 * handset would point at the handset itself.
 */
const development = process.env.CAP_DEV === '1';

const config: CapacitorConfig = {
  appId: 'com.greysoft.itta.app',
  appName: 'Itta',
  webDir: 'dist',
  android: {
    path: 'src-capacitor/android',
    allowMixedContent: development,
  },
  ios: {
    path: 'src-capacitor/ios',
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SocialLogin: {
      // Facebook sign-in is web only, so its SDK stays out of the app builds.
      providers: {
        google: true,
        facebook: false,
        apple: true,
        twitter: false,
      },
    },
  },
};

export default config;
