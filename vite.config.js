import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/** Runs the backend inside `npm run dev` and `npm run preview`, and gives the home page its share tags. */
function backend(mode) {
  const load = async () => {
    for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) process.env[k] ??= v
    return (await import('./server/node.js')).listener
  }
  const attach = (server, mine) => {
    const listener = load()
    server.middlewares.use((req, res, next) => (mine(decodeURI(req.url.split('?')[0])) ? listener.then((run) => run(req, res)).catch(next) : next()))
  }
  return {
    name: 'uart-backend',
    configureServer: (server) => attach(server, (path) => /^\/(api|uploads)\/|^\/sitemap\.xml$/.test(path)),
    // The finished site: files that exist are served as they are, the rest goes to the backend, as on Vercel
    configurePreviewServer: (server) => attach(server, (path) => path !== '/' && !existsSync(join('dist', path))),
    transformIndexHtml: {
      order: 'post',
      handler: async (html, { server, bundle }) => {
        if (server) return html
        // Fetch the content and the app at the same time as the first script, not one after the other
        const app = Object.values(bundle).find((f) => f.name === 'App' && f.isEntry === false)
        const early = ['<link rel="preload" href="/api/content" as="fetch" crossorigin />', ...(app ? [app.fileName, ...app.imports].map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`) : [])]
        html = html.replace('</head>', `  ${early.join('\n    ')}\n  </head>`)
        const { withMeta } = await import('./server/pages.js')
        const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
        return html.replace(/<!--meta-->.*<!--\/meta-->/s, (block) => `<!--meta-->${withMeta(block, '/', JSON.parse(readFileSync('src/data/siteData.json')), site ? `https://${site}` : '').html}<!--/meta-->`)
      },
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), backend(mode)],
  build: { target: 'es2022' },
  preview: { port: 8787 },
}))
