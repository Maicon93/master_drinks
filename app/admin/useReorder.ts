import { notifyError } from './feedback'
import { pickByIds } from './pickByIds'

/** Shows the new order right away and stores it, going back to the stored one if that fails. */
export function useReorder<Item extends { id: string }>(items: Ref<Item[] | null | undefined>, endpoint: string, refresh: () => Promise<unknown>) {
  let isSending = false
  let waiting: string[] | null = null

  return async (ids: string[]) => {
    items.value = pickByIds(items.value ?? [], ids)
    waiting = ids
    if (isSending) return
    isSending = true
    try {
      // One at a time, or an older order could be the last one to be stored. Only the latest matters.
      while (waiting) {
        const body: { ids: string[] } = { ids: waiting }
        waiting = null
        await $fetch<unknown>(`${endpoint}/order`, { method: 'PUT', body })
      }
    }
    catch (error) {
      waiting = null
      notifyError(error)
      await refresh()
    }
    finally {
      isSending = false
    }
  }
}
