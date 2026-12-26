/**
 * In development Nuxt links every stylesheet it has loaded so far on every page, which would mix the
 * landing page and admin styles. A production build only links what each page uses.
 */
export default defineNitroPlugin((nitroApp) => {
  if (!import.meta.dev) return
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const isAdmin = /^\/admin(\/|$)/.test(event.path)
    // The admin runs only in the browser, where Vite adds its styles along with the components.
    html.head = html.head.map(chunk => chunk.replace(/<link rel="stylesheet"[^>]*>/g, link =>
      isAdmin || /quasar|\/admin[/.]/.test(link.replace(/@fs\/.*?\/node_modules/, '')) ? '' : link))
  })
})
