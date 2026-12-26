export interface ImageInfo {
  contentType: 'image/jpeg' | 'image/png' | 'image/webp'
  width: number
  height: number
}

function readWebp(view: DataView, chunk: string): ImageInfo | null {
  const contentType = 'image/webp'
  if (chunk === 'VP8 ') {
    return { contentType, width: view.getUint16(26, true) & 0x3FFF, height: view.getUint16(28, true) & 0x3FFF }
  }
  if (chunk === 'VP8L') {
    const bits = view.getUint32(21, true)
    return { contentType, width: (bits & 0x3FFF) + 1, height: ((bits >> 14) & 0x3FFF) + 1 }
  }
  if (chunk === 'VP8X') {
    const readUint24 = (offset: number) => view.getUint16(offset, true) | (view.getUint8(offset + 2) << 16)
    return { contentType, width: readUint24(24) + 1, height: readUint24(27) + 1 }
  }
  return null
}

function readJpeg(view: DataView): ImageInfo | null {
  let offset = 2
  while (offset + 9 < view.byteLength) {
    if (view.getUint8(offset) !== 0xFF) return null
    const marker = view.getUint8(offset + 1)
    const isFrame = marker >= 0xC0 && marker <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(marker)
    if (isFrame) {
      return { contentType: 'image/jpeg', height: view.getUint16(offset + 5), width: view.getUint16(offset + 7) }
    }
    offset += 2 + view.getUint16(offset + 2)
  }
  return null
}

/** Reads the real type and size of an image from its content, whatever its name or declared type. `null` for anything else. */
export function readImageInfo(bytes: Uint8Array): ImageInfo | null {
  if (bytes.length < 32) return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const readText = (start: number, end: number) => new TextDecoder('latin1').decode(bytes.subarray(start, end))
  let info: ImageInfo | null = null
  if (readText(0, 4) === 'RIFF' && readText(8, 12) === 'WEBP') {
    info = readWebp(view, readText(12, 16))
  }
  else if (view.getUint32(0) === 0x89504E47 && readText(12, 16) === 'IHDR') {
    info = { contentType: 'image/png', width: view.getUint32(16), height: view.getUint32(20) }
  }
  else if (view.getUint16(0) === 0xFFD8) {
    info = readJpeg(view)
  }
  return info && info.width > 0 && info.height > 0 ? info : null
}
