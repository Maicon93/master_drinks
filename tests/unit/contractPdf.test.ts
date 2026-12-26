import { readFileSync } from 'node:fs'
import { extractText } from 'unpdf'
import { describe, expect, it } from 'vitest'
import { createContractPdf } from '../../server/utils/contractPdf'

const readFont = (name: string) => new Uint8Array(readFileSync(new URL(`../../server/assets/fonts/gelasio-${name}.ttf`, import.meta.url)))
const fonts = { regular: readFont('regular'), bold: readFont('bold'), italic: readFont('italic') }

/** Text of each page and the lowest point where something is written. */
async function draw(cell: string) {
  const row = { type: 'row' as const, isHeader: false, cells: [[{ text: 'Drinks', isBold: false }], [{ text: cell, isBold: false }]] }
  return (await extractText(await createContractPdf({ blocks: [row], footer: null }, 'Teste', fonts))).text
}

describe('createContractPdf', () => {
  it('keeps every line of a table row taller than a page', async () => {
    const words = Array.from({ length: 700 }, (_, index) => `drink${index}`)
    const pages = await draw(words.join(' '))
    expect(pages.length).toBeGreaterThan(1)
    // Each page only has what fits in it.
    for (const page of pages) expect(page.split(/\s+/).length).toBeLessThan(400)
    const text = pages.join(' ')
    expect(words.filter(word => !new RegExp(`${word}\\b`).test(text))).toEqual([])
  })

  it('keeps a small row in one page', async () => expect(await draw('Negroni')).toHaveLength(1))
})
