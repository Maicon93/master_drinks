/** Checks the real content of a PDF, whatever its name or declared type. */
export function isPdf(bytes: Uint8Array): boolean {
  const decoder = new TextDecoder('latin1')
  return decoder.decode(bytes.subarray(0, 5)) === '%PDF-'
    && decoder.decode(bytes.subarray(-1024)).includes('%%EOF')
}
