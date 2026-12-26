/** Takes the user to the first element that matches. A form can open over another one: only the one on top matters. */
export async function focusInTopForm(selector: string) {
  await nextTick()
  const form = [...document.querySelectorAll('.side-panel')].at(-1) ?? document
  const field = form.querySelector(selector)
  field?.scrollIntoView({ block: 'center' })
  field?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true })
}

/** Takes the user to a field marked with `data-field`. */
export function focusField(name: string) {
  return focusInTopForm(`[data-field="${name}"]`)
}
