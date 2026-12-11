import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { existsSync } from 'node:fs';

/**
 * Jeu d'icônes officiel (logo fourni localement, non versionné) s'il a été généré,
 * sinon icônes de repli versionnées. Voir assets/README.md.
 */
const hasOfficialIcons = existsSync(new URL('./public/officiel/pwa-512.png', import.meta.url));
const iconDir = hasOfficialIcons ? 'officiel/' : '';

function pickIcons(): Plugin {
  return {
    name: 'pick-icons',
    transformIndexHtml(html) {
      if (!hasOfficialIcons) return html;
      return html
        .replace('href="/icon.svg" type="image/svg+xml"', 'href="/officiel/favicon.png" type="image/png"')
        .replace('href="/apple-touch-icon.png"', 'href="/officiel/apple-touch-icon.png"');
    },
  };
}

/**
 * `bundle.css` importe les polices depuis Google Fonts, ce qui casse le hors-ligne.
 * On retire cet `@import` à la volée (le fichier du design system reste intact) :
 * les polices sont auto-hébergées via @fontsource et importées dans `main.ts`.
 */
function stripRemoteFontImport(): Plugin {
  return {
    name: 'strip-remote-font-import',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('design-system/components/bundle.css')) return null;
      return code.replace(/@import url\(['"]https:\/\/fonts\.googleapis\.com[^)]*\);?/g, '');
    },
  };
}

export default defineConfig({
  plugins: [
    stripRemoteFontImport(),
    pickIcons(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: hasOfficialIcons ? [`${iconDir}apple-touch-icon.png`, `${iconDir}favicon.png`] : ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Tirage de circuits',
        short_name: 'Tirage',
        description: 'Tirage aléatoire de circuits Mario Kart World, sans les routes.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        theme_color: '#6b4226',
        background_color: '#ffffff',
        shortcuts: [
          {
            name: 'Tirer un circuit',
            short_name: 'Tirer',
            url: '/?action=tirer',
            icons: [{ src: 'icons/shortcut-tirer-96.png', sizes: '96x96', type: 'image/png' }],
          },
        ],
        icons: [
          { src: `${iconDir}pwa-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${iconDir}pwa-512.png`, sizes: '512x512', type: 'image/png' },
          { src: `${iconDir}pwa-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/officiel/roulette.mp3'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'sons',
              expiration: { maxEntries: 4 },
              cacheableResponse: { statuses: [200] },
              rangeRequests: true,
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/rallies/') && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'rallyes',
              expiration: { maxEntries: 30 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/captures/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'captures',
              expiration: { maxEntries: 120 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
});
