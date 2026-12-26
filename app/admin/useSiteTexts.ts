/** Texts of the site, shared by the pages that show them. */
export function useSiteTexts() {
  return useFetch('/api/admin/site', { key: 'admin-site', lazy: true })
}
