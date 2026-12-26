export default defineNuxtRouteMiddleware(async () => {
  const { installQuasar } = await import('~/admin/quasar')
  installQuasar(useNuxtApp().vueApp)
})
