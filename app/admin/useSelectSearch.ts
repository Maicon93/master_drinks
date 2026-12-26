import type { QSelectProps } from 'quasar'

/** What was typed in a `QSelect` with `use-input`, for the options to follow. Enter chooses the first of them. */
export function useSelectSearch() {
  const query = ref('')
  const filter: NonNullable<QSelectProps['onFilter']> = (typed, update) => {
    update(() => query.value = typed, (select) => {
      if (!typed) return
      select.setOptionIndex(-1)
      select.moveOptionSelection(1, true)
    })
  }
  return { query, filter }
}
