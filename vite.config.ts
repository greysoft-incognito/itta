import { URL, fileURLToPath } from 'node:url';

import basicSsl from '@vitejs/plugin-basic-ssl';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// HTTPS is opt-in (`pnpm dev:https`): plain http://localhost is already a
// secure context, so the KYC widget's camera works there with no cert
// warning. Only LAN/phone testing (https://<ip>:5173) needs basic-ssl.
export default defineConfig(({ mode }) => ({
  plugins: [vue(), ...(mode === 'https' ? [basicSsl()] : [])],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
}));
