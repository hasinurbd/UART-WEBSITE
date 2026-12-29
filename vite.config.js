import { copyFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const backend = 'http://localhost:8787'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // The backend starts from the same content the site is built with
    { name: 'seed', apply: 'build', closeBundle: () => copyFileSync('src/data/siteData.json', 'dist/api/seed.json') },
  ],
  build: { target: 'es2022' },
  // `npm run dev` talks to `npm run server`
  server: { proxy: { '/api': backend, '/uploads': backend } },
})
