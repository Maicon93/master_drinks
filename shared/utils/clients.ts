import type { AdminClient } from '../types/admin'
import { formatDocument, normalizeDocument } from './document'
import { formatPhone } from './phone'
import { simplifyText } from './texts'

/** Finds clients by any part of the name, or by the CPF, CNPJ or phone typed with or without punctuation. */
export function searchClients<Client extends Pick<AdminClient, 'name' | 'document' | 'phone' | 'representativeName'>>(clients: Client[], query: string): Client[] {
  const words = simplifyText(query).split(/\s+/).filter(Boolean)
  if (!words.length) return clients
  const code = normalizeDocument(query)
  // Without a digit it is a name, not a document or a phone.
  const isCode = /\d/.test(code)
  return clients.filter((client) => {
    const name = simplifyText(`${client.name} ${client.representativeName ?? ''}`)
    return words.every(word => name.includes(word))
      || (isCode && (!!client.document?.includes(code) || !!client.phone?.includes(code)))
  })
}

/** Another client with the same complete CPF or CNPJ. */
export function findSameDocument<Client extends Pick<AdminClient, 'id' | 'document'>>(clients: Client[], document: string | null, ownId?: string): Client | undefined {
  if (!document || document.length < 11) return undefined
  return clients.find(client => client.document === document && client.id !== ownId)
}

/** `529.982.247-25 · (00) 00000-0000` */
export function describeClient(client: Pick<AdminClient, 'document' | 'phone' | 'email'>): string {
  return [
    client.document && formatDocument(client.document),
    client.phone && formatPhone(client.phone),
    client.email,
  ].filter(Boolean).slice(0, 2).join(' · ')
}
