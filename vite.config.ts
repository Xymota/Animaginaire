import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// Chemins relatifs : le site fonctionne quel que soit le nom du dépôt GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Animaginaire',
        short_name: 'Animaginaire',
        description: "Quand l'imagination devient animation.",
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FBF5EC',
        theme_color: '#2B2340',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest}'],
        // Les pochettes à imprimer s'ouvrent comme des fichiers, pas comme une page du site.
        navigateFallbackDenylist: [/\.pdf$/],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
