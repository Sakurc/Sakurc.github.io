import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // The glass components are copied verbatim; only the runtime
      // shrinks. Preact/compat provides createRoot/createPortal/hooks
      // at a fraction of React DOM's wire size.
      react: 'preact/compat',
      'react-dom': 'preact/compat',
      'react-dom/client': 'preact/compat/client',
    },
  },
  build: {
    // The static shell paints first; React + the glass engine arrive as a
    // lazy chunk on idle, so they never block first paint or LCP.
    chunkSizeWarningLimit: 600,
    // CSS code-splitting stays ON: Tailwind belongs to the lazy glass
    // chunk and loads with it on idle, never in the critical HTML.
    cssMinify: 'lightningcss',
    target: 'es2022',
    modulePreload: false,
    rolldownOptions: {
      output: {
        // Shared helpers (vite preload) must not land in the entry chunk:
        // the entry is inlined into index.html and deleted post-build.
        codeSplitting: {
          groups: [{ name: 'shared', test: /vite[/\\].*preload|preload-helper/, priority: 10 }],
        },
      },
    },
  },
})
