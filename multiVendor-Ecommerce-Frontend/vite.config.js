import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'path';
import { createViteOgMiddleware } from './server/og-server.mjs';

const ogMetaPlugin = () => ({
  name: 'vendora-og-meta',
  configureServer(server) {
    server.middlewares.use(
      createViteOgMiddleware({
        loadTemplateHtml: async () =>
          fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8'),
        transformHtml: async (url, html) => server.transformIndexHtml(url, html),
      })
    );
  },
  configurePreviewServer(server) {
    server.middlewares.use(
      createViteOgMiddleware({
        loadTemplateHtml: async () =>
          fs.readFileSync(path.resolve(__dirname, 'dist/index.html'), 'utf8'),
      })
    );
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const rawApiUrl = env.VITE_API_BASE_URL || 'https://vendor.starchainlabs.in/api/';
  const proxyTarget = rawApiUrl.replace(/\/api\/?$/, '');

  return {
    plugins: [react(), ogMetaPlugin()],
    server: {
      host: true, // Listen on all network addresses (0.0.0.0) to display Network URL
      allowedHosts: true,
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        'motion/react': 'framer-motion',
        motion: 'framer-motion',
      },
    },
  };
});
