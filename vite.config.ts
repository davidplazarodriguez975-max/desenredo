import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// La app vive en https://<usuario>.github.io/desenredo/
const BASE = '/desenredo/';

export default defineConfig({
  base: BASE,
  plugins: [
    preact(),
    VitePWA({
      strategies: 'injectManifest', // en la Fase 2 el service worker recibirá avisos push
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      registerType: 'prompt',
      manifestFilename: 'manifest.webmanifest',
      includeManifestIcons: false,
      manifest: {
        id: BASE,
        name: 'Desenredo',
        short_name: 'Desenredo',
        description: 'De la maraña a un solo hilo: lo que toca ahora.',
        lang: 'es-ES',
        dir: 'ltr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#121016',
        theme_color: '#121016',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // El contenido de David y las pantallas de arranque se guardan aparte (en tiempo de uso)
        globIgnores: ['contenido-david/**', 'splash/**'],
      },
    }),
  ],
  build: { target: 'safari16' },
});
