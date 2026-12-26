import { Dialog, Notify } from 'quasar'

export function getErrorMessage(error: unknown): string {
  const message = (error as { data?: { message?: unknown } } | null)?.data?.message
  return typeof message === 'string' && message ? message : 'Não foi possível concluir. Verifique a conexão e tente de novo.'
}

export function notifySuccess(message: string) {
  Notify.create({ type: 'positive', message })
}

/** After a change of the site: offers a look at the result, at the given part of the page. */
export function notifySiteSaved(message: string, anchor: string) {
  Notify.create({
    type: 'positive',
    message,
    timeout: 6000,
    actions: [{ label: 'Ver no site', color: 'white', handler: () => void window.open(`/${anchor}`, '_blank', 'noopener') }],
  })
}

export function notifyError(error: unknown) {
  Notify.create({ type: 'negative', message: typeof error === 'string' ? error : getErrorMessage(error) })
}

interface Confirmation {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
}

export function confirmAction({ title, message, confirmLabel, cancelLabel = 'Cancelar' }: Confirmation): Promise<boolean> {
  return new Promise((resolve) => {
    Dialog.create({
      title,
      message,
      ok: { label: confirmLabel, color: 'negative', unelevated: true },
      cancel: { label: cancelLabel, flat: true, color: 'primary' },
      focus: 'cancel',
    }).onOk(() => resolve(true)).onDismiss(() => resolve(false))
  })
}

export function confirmDiscard() {
  return confirmAction({
    title: 'Sair sem salvar?',
    message: 'As alterações que você fez serão perdidas.',
    confirmLabel: 'Sair sem salvar',
    cancelLabel: 'Continuar editando',
  })
}
