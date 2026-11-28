/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks, cached across app releases. Groups are claimed in order together with their
        // dependencies, so the libraries the shell needs (react, radix + class helpers, react-query) come first;
        // recharts, react-table and html5-qrcode then stay out of the entry and load only with the pages using them.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/ },
            { name: 'vendor-radix', test: /node_modules[\\/](radix-ui|@radix-ui|clsx|tailwind-merge|class-variance-authority)[\\/]/ },
            { name: 'vendor-query', test: /node_modules[\\/]@tanstack[\\/](react-query|query-core)[\\/]/ },
            { name: 'vendor-table', test: /node_modules[\\/]@tanstack[\\/](react-table|table-core)[\\/]/ },
            { name: 'vendor-recharts', test: /node_modules[\\/]recharts[\\/]/ },
            { name: 'vendor-qrcode', test: /node_modules[\\/]html5-qrcode[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/test/setup.ts'],
    css: false,
    // Page tests render the whole app (lazy imports, charts); allow for a loaded machine running files in parallel.
    testTimeout: 15_000,
    // Seed/date tests assume Vietnam wall-clock time (UTC+7); pin it so they pass on any machine.
    env: { TZ: 'Asia/Ho_Chi_Minh' },
  },
})
