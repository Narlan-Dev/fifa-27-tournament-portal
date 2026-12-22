import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

import { receiptsApi } from './server/vite-plugin.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Without .env.emulator this mode would silently use the real Firebase configured in .env.
  if (mode === 'emulator' && env.VITE_APP_FIREBASE_USE_EMULATOR !== 'true') {
    throw new Error('Falta o .env.emulator. Rode: cp env.emulator.example .env.emulator');
  }

  return {
    base: env.VITE_APP_BASE_NAME || '/',
    server: {
      // Only this computer. Use `yarn start --host` to open it on a phone of the same network.
      port: Number(env.DEV_SERVER_PORT) || 3000
    },
    plugins: [react(), receiptsApi(env)],
    resolve: {
      tsconfigPaths: true
    },
    build: {
      // Maps would publish the source along with the site.
      sourcemap: false,
      chunkSizeWarningLimit: 1000,
      rolldownOptions: {
        output: {
          chunkFileNames: 'js/[name]-[hash].js',
          entryFileNames: 'js/[name]-[hash].js',
          assetFileNames: (assetInfo) => {
            const name = assetInfo.names[0] || '';
            if (/\.css$/.test(name)) return 'css/[name]-[hash][extname]';
            if (/\.(png|jpe?g|gif|svg|webp|avif|ico)$/.test(name)) return 'images/[name]-[hash][extname]';
            if (/\.(woff2?|eot|ttf|otf)$/.test(name)) return 'fonts/[name]-[hash][extname]';
            return 'assets/[name]-[hash][extname]';
          }
        }
      }
    }
  };
});
