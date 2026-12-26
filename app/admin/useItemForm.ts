import type { z } from 'zod'
import { confirmAction, notifyError, notifySiteSaved, notifySuccess } from './feedback'
import { useUnsavedChanges } from './useUnsavedChanges'
import { useValidation } from './useValidation'

interface ItemFormOptions<Schema extends z.ZodType> {
  schema: Schema
  /** What the user is editing, in the shape the schema expects. */
  getValue: () => unknown
  /** Address of the list. Its items are at `<endpoint>/<id>`. */
  endpoint: string
  /** Missing for something that does not exist yet. */
  id?: string
  /** Where the result shows up on the landing page, such as `#drinks`. Missing for what is not on it. */
  anchor?: string
  /** Parameter of the address that keeps the form open. */
  panel?: string
  /** Receives the id, except after deleting. */
  onDone: (savedId?: string) => void
}

/** Validation, saving, deleting and the warning about unsaved changes, shared by the forms of the admin. */
export function useItemForm<Schema extends z.ZodType>({ schema, getValue, endpoint, id, anchor, panel = 'edit', onDone }: ItemFormOptions<Schema>) {
  const { errors, validate } = useValidation(schema, getValue)
  const { markSaved, canLeave } = useUnsavedChanges(getValue, panel)
  const isSaving = ref(false)
  const isDeleting = ref(false)

  async function run(isBusy: Ref<boolean>, message: string, send: () => Promise<{ id: string } | undefined>) {
    if (isBusy.value) return
    isBusy.value = true
    try {
      const saved = await send()
      markSaved()
      // Updates the list behind the panel.
      refreshNuxtData()
      if (anchor) notifySiteSaved(message, anchor)
      else notifySuccess(message)
      onDone(saved?.id)
    }
    catch (error) {
      notifyError(error)
      // Something may have changed elsewhere: what is on the screen must not hide it.
      // Without a session everything would fail to load, and take with it what was typed.
      if ((error as { statusCode?: number }).statusCode !== 401) refreshNuxtData()
    }
    finally {
      isBusy.value = false
    }
  }

  async function save(message: string) {
    const body = validate()
    if (!body) return
    await run(isSaving, message, () => $fetch<{ id: string }>(id ? `${endpoint}/${id}` : endpoint, { method: id ? 'PUT' : 'POST', body: body as Record<string, unknown> }))
  }

  async function remove({ query, message, ...question }: { title: string, message: string, query?: Record<string, string> }, doneMessage: string) {
    if (!await confirmAction({ ...question, message, confirmLabel: 'Excluir' })) return
    await run(isDeleting, doneMessage, () => $fetch<undefined>(`${endpoint}/${id}`, { method: 'DELETE', query }))
  }

  return { errors, isSaving, isDeleting, save, remove, markSaved, canLeave }
}
