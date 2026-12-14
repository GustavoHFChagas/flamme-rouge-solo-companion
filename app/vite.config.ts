import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const basePath = process.env.VITE_BASE_PATH ?? '/';

export default defineConfig({
  base: basePath,
  resolve: {
    alias: {
      '@models': path.resolve(__dirname, 'src/models'),
      '@logic': path.resolve(__dirname, 'src/logic'),
      '@wire': path.resolve(__dirname, 'src/wire'),
      '@adapters': path.resolve(__dirname, 'src/adapters'),
      '@controllers': path.resolve(__dirname, 'src/controllers'),
      '@diplomat': path.resolve(__dirname, 'src/diplomat'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'icon.svg',
        'icon-maskable.svg',
        'apple-touch-icon-180x180.png',
        'hero-banner.webp',
      ],
      manifest: {
        id: basePath,
        name: 'Flamme Rouge Solo Companion',
        short_name: 'Flamme Rouge',
        description:
          'Assistente offline para jogar solo Flamme Rouge: modos OSK Solo e Grand Tour Oficial com 10 campeonatos completos.',
        lang: 'pt-BR',
        theme_color: '#9b1b1b',
        background_color: '#f1e8d6',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        start_url: basePath,
        scope: basePath,
        categories: ['games', 'entertainment', 'utilities'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,json,woff,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
