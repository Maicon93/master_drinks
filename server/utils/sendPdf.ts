import type { H3Event } from 'h3'

export function sendPdf(event: H3Event, bytes: Uint8Array, fileName: string) {
  setResponseHeaders(event, {
    'content-type': 'application/pdf',
    'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName).replace(/['()*]/g, character => `%${character.charCodeAt(0).toString(16)}`)}`,
    'x-content-type-options': 'nosniff',
  })
  return bytes
}
