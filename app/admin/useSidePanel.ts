import type { LocationQueryRaw } from 'vue-router'

/** Value in the address for something that does not exist yet. */
export const NEW_ITEM = 'new'

/**
 * A side panel opens over an admin page through the address, as in `?edit=<id>` or `?edit=new`.
 * That keeps the page behind it untouched, and makes direct links and the Back button work.
 */
export function useSidePanel(param: string, extraParams: string[] = []) {
  const route = useRoute()
  const router = useRouter()

  const openId = computed(() => {
    const value = route.query[param]
    return typeof value === 'string' ? value : null
  })

  function getPanelLocation(id: string, extra: LocationQueryRaw = {}): { query: LocationQueryRaw } {
    return { query: { ...route.query, [param]: id, ...extra } }
  }

  async function closePanel() {
    const query = Object.fromEntries(Object.entries(route.query).filter(([key]) => key !== param && !extraParams.includes(key)))
    const target = router.resolve({ path: route.path, query })
    // Going back, when possible, leaves no repeated page in the history.
    if (window.history.state?.back === target.fullPath) router.back()
    else await router.replace(target)
  }

  return { openId, getPanelLocation, closePanel }
}
