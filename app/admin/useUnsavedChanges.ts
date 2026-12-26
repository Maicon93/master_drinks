import { confirmDiscard } from './feedback'

/**
 * Tracks edits and asks before leaving them, or closing the tab, while they are not saved.
 * `panel` is the parameter of the address that keeps the form open, or `null` for a form that is the page itself.
 * Other panels can open and close over the form without a question, because it stays where it is.
 */
export function useUnsavedChanges(getState: () => unknown, panel: string | null) {
  const savedState = ref(JSON.stringify(getState()))
  const isDirty = computed(() => JSON.stringify(getState()) !== savedState.value)
  let isAsking = false
  /** What was saved before the user accepted to lose the edits. */
  let previousState: string | null = null

  function markSaved() {
    savedState.value = JSON.stringify(getState())
  }

  async function canLeave() {
    if (!isDirty.value) return true
    // A second attempt while the question is open, such as pressing Back again, changes nothing.
    if (isAsking) return false
    isAsking = true
    const isDiscarded = await confirmDiscard()
    isAsking = false
    if (isDiscarded) {
      previousState = savedState.value
      markSaved()
    }
    return isDiscarded
  }

  function warnBeforeUnload(event: BeforeUnloadEvent) {
    if (isDirty.value) event.preventDefault()
  }

  const router = useRouter()
  const removeGuard = router.beforeEach((to, from) => {
    const isLeaving = to.path !== from.path || (panel !== null && to.query[panel] !== from.query[panel])
    return !isLeaving || canLeave()
  })
  // Another form may have refused to leave, and then the edits of this one are still here.
  const removeCheck = router.afterEach((_to, _from, failure) => {
    if (failure && previousState !== null) savedState.value = previousState
    previousState = null
  })
  onMounted(() => window.addEventListener('beforeunload', warnBeforeUnload))
  onBeforeUnmount(() => {
    removeGuard()
    removeCheck()
    window.removeEventListener('beforeunload', warnBeforeUnload)
  })

  return { isDirty, markSaved, canLeave }
}
