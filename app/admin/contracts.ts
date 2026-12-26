import { MAX_CONTRACT_BYTES } from '#shared/utils/contract'

export function uploadContract(eventId: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return $fetch(`/api/admin/events/${eventId}/contract`, { method: 'PUT', body })
}

/** Quick check before sending. The server checks the content again. */
export function getContractProblem(file: File): string | null {
  if (file.size > MAX_CONTRACT_BYTES) return `O PDF pode ter até ${MAX_CONTRACT_BYTES / 1024 / 1024} MB.`
  if (file.type !== 'application/pdf') return 'Escolha um arquivo PDF.'
  return null
}
