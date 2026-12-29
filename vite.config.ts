import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const base = process.env.VITE_BASE ?? (mode === 'production' ? '/despiece-vstrom-250/' : '/')

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
        manifest: {
          id: base,
          name: 'Despiece V-Strom 250 SX',
          short_name: 'Despiece 250 SX',
          description: 'Catálogo interactivo de partes y despieces de la Suzuki V-Strom 250 SX (DS250RLM3). Funciona sin conexión.',
          lang: 'es-CO',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#0D1117',
          theme_color: '#0D1117',
          categories: ['utilities', 'reference'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Precache everything including the JSON catalog, all 74 WebP exploded diagrams and their thumbnails (~5.2 MB total)
          // so the entire catalog works 100% offline right after install.
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,webp}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // Let real files (sitemap.xml, robots.txt, llms.txt) through instead of serving the app.
          navigateFallbackDenylist: [/^[^?]*\.[a-z0-9]+(\?|$)/i],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
        },
      }),
    ],
  }
})
