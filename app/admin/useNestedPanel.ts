import type { ShallowRef } from 'vue'

/** A form over another form. It stays out of the address, so what was typed in the form below is not lost. */
export function useNestedPanel<Content>(form: Readonly<ShallowRef<{ canLeave: () => Promise<boolean> } | null>>) {
  const isOpen = ref(false)
  /** It outlives `isOpen`, so the form stays in place while the panel slides away. */
  const content = shallowRef<Content | null>(null)

  function open(newContent: Content) {
    content.value = newContent
    isOpen.value = true
  }

  /** Asks first when something was not saved. */
  async function close() {
    if (!form.value || await form.value.canLeave()) isOpen.value = false
  }

  function clear() {
    content.value = null
  }

  return { isOpen, content, open, close, clear }
}
