import { generatedImageUrls } from './server/content/generatedImages'

/**
 * Folder with the database, the uploads and the build files of a second server, so it can run next to the usual one
 * without touching its data. The browser tests use it.
 */
const workspace = process.env.MASTER_DRINKS_WORKSPACE

export default defineNuxtConfig({
  ...(workspace && { buildDir: `${workspace}/nuxt` }),
  modules: ['@nuxt/image'],
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      title: "Master Drink's",
      meta: [
        { name: 'theme-color', content: '#0d0c0b' },
        { name: 'color-scheme', content: 'dark' },
      ],
      link: [{ rel: 'icon', type: 'image/png', href: '/favicon.png' }],
    },
  },
  image: {
    // Resizes the images that come with the site: on demand in development and at build time for production,
    // where Workers cannot do it. The addresses come from `shared/utils/images.ts`.
    provider: process.env.NODE_ENV === 'production' ? 'ipxStatic' : 'ipx',
  },
  routeRules: {
    // The admin runs only in the browser: Quasar never renders on the server.
    '/admin/**': { ssr: false },
  },
  nitro: {
    preset: 'cloudflare_module',
    ...(workspace && { cloudflareDev: { persistDir: `${workspace}/storage/v3` } }),
    prerender: { routes: generatedImageUrls },
  },
  hooks: {
    // The dev server only fills in `x-forwarded-for` when it is missing, and the admin relies on it to refuse other devices.
    'listen': (server) => {
      server.prependListener('request', (request) => { delete request.headers['x-forwarded-for'] })
    },
    // Otherwise the landing page would download the admin in advance.
    'build:manifest': (manifest) => {
      for (const chunk of Object.values(manifest)) {
        chunk.dynamicImports = chunk.dynamicImports?.filter(path => !/(^|\/)admin[./]/.test(path))
      }
    },
  },
  vite: {
    ...(workspace && { cacheDir: `${workspace}/vite` }),
    // Prepared at startup, so opening the admin for the first time does not reload every open page.
    optimizeDeps: {
      include: ['quasar', 'quasar/icon-set/svg-material-symbols-rounded.js', 'quasar/lang/pt-BR.js', '@quasar/extras/material-symbols-rounded', 'zod'],
    },
    // The local database holds customer data, so the dev server must not serve its files.
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.wrangler/**', '**/.e2e/**'] } },
  },
})
