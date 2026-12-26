import type { Ref } from 'vue'

const INTERVAL = 5000

/** Calls `advance` at a steady pace, only while the element is in view and nobody is using it. */
export function useAutoplay(element: Readonly<Ref<HTMLElement | null>>, advance: () => void) {
  const isInView = ref(false)
  const isPageVisible = ref(false)
  const prefersReducedMotion = ref(true)
  const isHovered = ref(false)
  const isFocused = ref(false)
  const isPressed = ref(false)

  const isPlaying = computed(() => isInView.value && isPageVisible.value && !prefersReducedMotion.value
    && !isHovered.value && !isFocused.value && !isPressed.value)

  const cleanup = new AbortController()
  let observer: IntersectionObserver | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  /** Starts counting again, so a manual move is never followed by an immediate automatic one. */
  function restart() {
    clearTimeout(timer)
    if (!isPlaying.value) return
    timer = setTimeout(() => {
      advance()
      restart()
    }, INTERVAL)
  }

  watch(isPlaying, restart)

  onMounted(() => {
    const target = element.value
    if (!target) return
    const { signal } = cleanup

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => prefersReducedMotion.value = motionQuery.matches
    const updateVisibility = () => isPageVisible.value = !document.hidden
    updateMotion()
    updateVisibility()
    motionQuery.addEventListener('change', updateMotion, { signal })
    document.addEventListener('visibilitychange', updateVisibility, { signal })

    // A touch also fires pointer events, but a finger never hovers.
    target.addEventListener('pointerenter', event => isHovered.value = event.pointerType === 'mouse', { signal })
    target.addEventListener('pointerleave', () => isHovered.value = false, { signal })
    // Only keyboard focus pauses: a click on an arrow also leaves the focus there.
    target.addEventListener('focusin', event => isFocused.value = (event.target as Element).matches(':focus-visible'), { signal })
    target.addEventListener('keydown', () => isFocused.value = true, { signal })
    target.addEventListener('focusout', () => isFocused.value = false, { signal })
    target.addEventListener('touchstart', () => isPressed.value = true, { signal, passive: true })
    target.addEventListener('touchend', () => isPressed.value = false, { signal })
    target.addEventListener('touchcancel', () => isPressed.value = false, { signal })

    observer = new IntersectionObserver(([entry]) => isInView.value = entry!.isIntersecting, { threshold: 0.4 })
    observer.observe(target)
  })

  onBeforeUnmount(() => {
    cleanup.abort()
    observer?.disconnect()
    clearTimeout(timer)
  })

  return { restart, isPressed }
}
