import type { z } from 'zod'
import { focusInTopForm } from './focusField'

/** Validates a form with the same schema used by the server and hands each message to its field. */
export function useValidation<Schema extends z.ZodType>(schema: Schema, getValue: () => unknown) {
  const errors = ref<Record<string, string>>({})

  function check() {
    const result = schema.safeParse(getValue())
    const issues = result.error?.issues ?? []
    return { data: result.data, errors: Object.fromEntries(issues.toReversed().map(issue => [issue.path.join('.'), issue.message])) }
  }

  /** Returns the clean data, or `null` after showing the messages and moving to the first one. */
  function validate(): z.output<Schema> | null {
    const { data, errors: found } = check()
    errors.value = found
    if (data !== undefined) return data
    focusInTopForm('[data-invalid]')
    return null
  }

  // A message goes away as soon as its field is fixed, and new ones wait for the next attempt to save.
  watch(getValue, () => {
    if (!Object.keys(errors.value).length) return
    const current = check().errors
    errors.value = Object.fromEntries(Object.entries(current).filter(([path]) => path in errors.value))
  }, { deep: true })

  return { errors, validate }
}

/** First message about a list or any of its items, for a field that shows the whole list. */
export function getListError(errors: Record<string, string>, name: string): string | undefined {
  return Object.entries(errors).find(([path]) => path === name || path.startsWith(`${name}.`))?.[1]
}
