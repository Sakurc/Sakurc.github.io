import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // The static shell paints first; React + the glass engine arrive as a
    // lazy chunk on idle, so they never block first paint or LCP.
    chunkSizeWarningLimit: 600,
    cssCodeSplit: false,
    modulePreload: false,
  },
})
