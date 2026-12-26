import type { PDFFont, PDFPage } from 'pdf-lib'
import type { ContractBlock, ContractRun, RenderedContract } from '#shared/utils/contract'
import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb } from 'pdf-lib'
import { fillPages } from '#shared/utils/contract'

/* Draws the contract with the layout of the original document of the company. Measures are in points. */

export interface ContractFonts { regular: Uint8Array, bold: Uint8Array, italic: Uint8Array }

interface Style { size: number, lineHeight: number }
/** A piece of text with a single font, never broken between lines. A space before it can stretch. */
interface Word { text: string, font: PDFFont, color: Color, width: number, hasSpaceBefore: boolean, spaceWidth: number }
interface Line { words: Word[], width: number, isLast: boolean }
type Color = ReturnType<typeof rgb>

const PAGE = { width: 595.28, height: 841.89 }
const MARGIN = { top: 50, bottom: 72, side: 51 }
const CONTENT_WIDTH = PAGE.width - 2 * MARGIN.side

const STYLES = {
  title: { size: 17, lineHeight: 24 },
  subtitle: { size: 9.5, lineHeight: 14 },
  heading: { size: 11.5, lineHeight: 16 },
  text: { size: 10.5, lineHeight: 16.5 },
  table: { size: 10, lineHeight: 15 },
  signature: { size: 9.5, lineHeight: 14 },
  footer: { size: 8.5, lineHeight: 12 },
} satisfies Record<string, Style>

const CELL_PADDING = { x: 8, y: 6 }
/** `space` is where each one signs, above the line. */
const SIGNATURE = { space: 46, padding: 6, gap: 16, inset: 8 }

const COLORS = {
  text: rgb(0.114, 0.161, 0.231),
  brand: rgb(0.114, 0.227, 0.369),
  subtitle: rgb(0.275, 0.329, 0.412),
  footer: rgb(0.392, 0.455, 0.545),
  line: rgb(0.796, 0.835, 0.882),
  tableHeader: rgb(0.945, 0.957, 0.976),
}

/** Characters the font does not have, such as emoji, become a question mark. */
function toPrintable(text: string, font: PDFFont): string {
  const available = new Set(font.getCharacterSet())
  return [...text.normalize('NFC').replace(/\s/g, ' ')].map(character => available.has(character.codePointAt(0)!) ? character : '?').join('')
}

function breakLongWord(word: Word, size: number, maxWidth: number): Word[] {
  if (word.width <= maxWidth) return [word]
  const parts: Word[] = []
  let text = ''
  const add = () => parts.push({ ...word, text, width: word.font.widthOfTextAtSize(text, size), hasSpaceBefore: word.hasSpaceBefore && !parts.length })
  for (const character of word.text) {
    if (text && word.font.widthOfTextAtSize(text + character, size) > maxWidth) {
      add()
      text = ''
    }
    text += character
  }
  add()
  return parts
}

function toWords(runs: { text: string, font: PDFFont, color: Color }[], size: number, maxWidth: number): Word[] {
  let hasSpaceBefore = false
  return runs.flatMap(({ text, font, color }) => {
    const spaceWidth = font.widthOfTextAtSize(' ', size)
    return toPrintable(text, font).split(/( +)/).flatMap((part) => {
      if (!part) return []
      if (part.startsWith(' ')) {
        hasSpaceBefore = true
        return []
      }
      const word: Word = { text: part, font, color, width: font.widthOfTextAtSize(part, size), hasSpaceBefore, spaceWidth }
      hasSpaceBefore = false
      return breakLongWord(word, size, maxWidth)
    })
  })
}

function wrap(words: Word[], maxWidth: number): Line[] {
  // Words without a space between them, such as a bold name and the comma after it, stay together.
  const groups: Word[][] = []
  for (const word of words) {
    const group = groups.at(-1)
    if (group && !word.hasSpaceBefore && group.reduce((width, item) => width + item.width, word.width) <= maxWidth) group.push(word)
    else groups.push([word])
  }

  const lines: Line[] = []
  let line: Line = { words: [], width: 0, isLast: false }
  for (const group of groups) {
    const width = group.reduce((total, word) => total + word.width, 0)
    const space = line.words.length && group[0]!.hasSpaceBefore ? group[0]!.spaceWidth : 0
    if (line.words.length && line.width + space + width > maxWidth + 0.01) {
      lines.push(line)
      line = { words: group, width, isLast: false }
    }
    else {
      line = { words: [...line.words, ...group], width: line.width + space + width, isLast: false }
    }
  }
  return [...lines, { ...line, isLast: true }]
}

type Align = 'left' | 'center' | 'right' | 'justify'

function drawLine(page: PDFPage, { words, width, isLast }: Line, { x, y, maxWidth, size, align }: { x: number, y: number, maxWidth: number, size: number, align: Align }) {
  const spaceCount = words.slice(1).filter(word => word.hasSpaceBefore).length
  const extraSpace = align === 'justify' && !isLast && spaceCount ? (maxWidth - width) / spaceCount : 0
  let position = x + (align === 'center' ? (maxWidth - width) / 2 : align === 'right' ? maxWidth - width : 0)
  words.forEach((word, index) => {
    if (index && word.hasSpaceBefore) position += word.spaceWidth + extraSpace
    page.drawText(word.text, { x: position, y, size, font: word.font, color: word.color })
    position += word.width
  })
}

export async function createContractPdf({ blocks, footer }: Pick<RenderedContract, 'blocks' | 'footer'>, title: string, fontFiles: ContractFonts): Promise<Uint8Array> {
  const document = await PDFDocument.create()
  document.registerFontkit(fontkit)
  document.setTitle(title)
  document.setLanguage('pt-BR')
  const fonts = {
    regular: await document.embedFont(fontFiles.regular, { subset: true }),
    bold: await document.embedFont(fontFiles.bold, { subset: true }),
    italic: await document.embedFont(fontFiles.italic, { subset: true }),
  }

  let page = document.addPage([PAGE.width, PAGE.height])
  /** Top of what comes next. */
  let y = PAGE.height - MARGIN.top

  function startPage() {
    page = document.addPage([PAGE.width, PAGE.height])
    y = PAGE.height - MARGIN.top
  }

  function hasRoom(height: number) {
    return y - height >= MARGIN.bottom
  }

  function drawRule(x: number, width: number, thickness: number, color: Color) {
    page.drawLine({ start: { x, y }, end: { x: x + width, y }, thickness, color })
  }

  function toLines(runs: ContractRun[], { size }: Style, maxWidth: number, { color = COLORS.text, isAllBold = false }: { color?: Color, isAllBold?: boolean } = {}) {
    return wrap(toWords(runs.map(run => ({
      text: run.text,
      font: run.isBold || isAllBold ? fonts.bold : fonts.regular,
      color,
    })), size, maxWidth), maxWidth)
  }

  /** Draws a line in the middle of its height and goes to the next one. */
  function drawNextLine(line: Line, { size, lineHeight }: Style, { x, maxWidth, align }: { x: number, maxWidth: number, align: Align }) {
    drawLine(page, line, { x, y: y - (lineHeight + size * 0.7) / 2, maxWidth, size, align })
    y -= lineHeight
  }

  /** Draws the lines from `y` down and goes to another page when needed. */
  function drawLines(lines: Line[], style: Style, { x = MARGIN.side, maxWidth = CONTENT_WIDTH, align = 'left' as Align, onLine = (_top: number) => {} } = {}) {
    lines.forEach((line, index) => {
      // Neither the first nor the last line of a paragraph is left alone on a page.
      const isPairStart = lines.length > 1 && (index === 0 || index === lines.length - 2)
      if (!hasRoom(style.lineHeight * (isPairStart ? 2 : 1))) startPage()
      onLine(y)
      drawNextLine(line, style, { x, maxWidth, align })
    })
  }

  function drawRow({ cells, isHeader }: Extract<ContractBlock, { type: 'row' }>) {
    const columnWidth = CONTENT_WIDTH / Math.max(cells.length, 1)
    const lines = cells.map((runs, index) => toLines(runs, STYLES.table, columnWidth - 2 * CELL_PADDING.x, {
      color: isHeader ? COLORS.brand : COLORS.text,
      // The first column names each row.
      isAllBold: isHeader || index === 0,
    }))
    const lineCount = Math.max(...lines.map(cell => cell.length))
    if (!hasRoom(getRowHeight(lineCount) + (isHeader ? 40 : 0))) startPage()
    // A row taller than a page goes on in the next one.
    const linesPerPage = Math.floor((PAGE.height - MARGIN.top - MARGIN.bottom - getRowHeight(0)) / STYLES.table.lineHeight)
    for (let start = 0; start < lineCount; start += linesPerPage) {
      if (start) startPage()
      drawCells(lines.map(cell => cell.slice(start, start + linesPerPage)), isHeader)
    }
  }

  function getRowHeight(lineCount: number) {
    return lineCount * STYLES.table.lineHeight + 2 * CELL_PADDING.y
  }

  function drawCells(cells: Line[][], isHeader: boolean) {
    const columnWidth = CONTENT_WIDTH / cells.length
    const height = getRowHeight(Math.max(...cells.map(cell => cell.length)))
    const top = y
    cells.forEach((lines, index) => {
      page.drawRectangle({
        x: MARGIN.side + index * columnWidth,
        y: top - height,
        width: columnWidth,
        height,
        borderWidth: 0.75,
        borderColor: COLORS.line,
        ...(isHeader ? { color: COLORS.tableHeader } : {}),
      })
      y = top - CELL_PADDING.y
      for (const line of lines) {
        drawNextLine(line, STYLES.table, { x: MARGIN.side + index * columnWidth + CELL_PADDING.x, maxWidth: columnWidth, align: 'left' })
      }
    })
    y = top - height
  }

  function measureSignatures({ signatures }: Extract<ContractBlock, { type: 'signatures' }>) {
    const { size, lineHeight } = STYLES.signature
    const width = (CONTENT_WIDTH - 2 * SIGNATURE.inset - SIGNATURE.gap) / 2
    const columns = signatures.map(({ name, lines, label }) => [
      { text: name, font: fonts.bold },
      ...lines.map(text => ({ text, font: fonts.regular })),
      { text: label, font: fonts.italic },
    ].flatMap(({ text, font }) => wrap(toWords([{ text, font, color: COLORS.text }], size, width), width)))
    return { width, columns, height: SIGNATURE.space + SIGNATURE.padding + Math.max(...columns.map(lines => lines.length)) * lineHeight }
  }

  function drawSignatures(block: Extract<ContractBlock, { type: 'signatures' }>) {
    const { width, columns, height } = measureSignatures(block)
    if (!hasRoom(height)) startPage()
    const bottom = y - height
    const top = y - SIGNATURE.space
    columns.forEach((lines, index) => {
      const x = MARGIN.side + SIGNATURE.inset + index * (width + SIGNATURE.gap)
      y = top
      drawRule(x, width, 0.75, COLORS.text)
      y -= SIGNATURE.padding
      for (const line of lines) {
        drawNextLine(line, STYLES.signature, { x, maxWidth: width, align: 'center' })
      }
    })
    y = bottom
  }

  function drawBlock(block: ContractBlock, next: ContractBlock | undefined) {
    switch (block.type) {
      case 'title':
        drawLines(toLines(block.runs, STYLES.title, CONTENT_WIDTH, { color: COLORS.brand, isAllBold: true }), STYLES.title, { align: 'center' })
        y -= 4
        break
      case 'subtitle':
        drawLines(toLines(block.runs, STYLES.subtitle, CONTENT_WIDTH, { color: COLORS.subtitle }), STYLES.subtitle, { align: 'center' })
        y -= 9
        drawRule(MARGIN.side, CONTENT_WIDTH, 1.5, COLORS.brand)
        y -= 16
        break
      case 'heading': {
        const lines = toLines(block.runs, STYLES.heading, CONTENT_WIDTH, { color: COLORS.brand, isAllBold: true })
        // A heading never stays alone at the bottom of a page.
        if (!hasRoom(lines.length * STYLES.heading.lineHeight + 50)) startPage()
        else y -= 6
        drawLines(lines, STYLES.heading)
        y -= 3
        drawRule(MARGIN.side, CONTENT_WIDTH, 0.75, COLORS.line)
        y -= 7
        break
      }
      case 'party': {
        const [label, ...runs] = block.runs
        const lines = label?.isBold
          ? wrap(toWords([
              { text: label.text, font: fonts.bold, color: COLORS.brand },
              ...runs.map(run => ({ text: run.text, font: run.isBold ? fonts.bold : fonts.regular, color: COLORS.text })),
            ], STYLES.text.size, CONTENT_WIDTH - 11), CONTENT_WIDTH - 11)
          : toLines(block.runs, STYLES.text, CONTENT_WIDTH - 11)
        drawLines(lines, STYLES.text, {
          x: MARGIN.side + 11,
          maxWidth: CONTENT_WIDTH - 11,
          align: 'justify',
          onLine: top => page.drawRectangle({ x: MARGIN.side, y: top - STYLES.text.lineHeight, width: 2, height: STYLES.text.lineHeight, color: COLORS.brand }),
        })
        y -= next?.type === 'party' ? 14 : 8
        break
      }
      case 'item': {
        const lines = toLines(block.runs, STYLES.text, CONTENT_WIDTH - 15)
        let isFirst = true
        drawLines(lines, STYLES.text, {
          x: MARGIN.side + 15,
          maxWidth: CONTENT_WIDTH - 15,
          align: 'justify',
          onLine: (top) => {
            if (isFirst) page.drawCircle({ x: MARGIN.side + 5.5, y: top - STYLES.text.lineHeight / 2, size: 1.4, color: COLORS.text })
            isFirst = false
          },
        })
        y -= next?.type === 'item' ? 3 : 12
        break
      }
      case 'right':
        // The signatures never go to a page without the place and date before them.
        if (next?.type === 'signatures' && !hasRoom(6 + STYLES.text.lineHeight + measureSignatures(next).height)) startPage()
        else y -= 6
        drawLines(toLines(block.runs, STYLES.text, CONTENT_WIDTH), STYLES.text, { align: 'right' })
        break
      case 'row':
        drawRow(block)
        if (next?.type !== 'row') y -= 12
        break
      case 'signatures':
        drawSignatures(block)
        break
      case 'paragraph':
        drawLines(toLines(block.runs, STYLES.text, CONTENT_WIDTH), STYLES.text, { align: 'justify' })
        y -= next?.type === 'item' ? 5 : next?.type === 'row' ? 8 : 12
    }
  }

  blocks.forEach((block, index) => drawBlock(block, blocks[index + 1]))

  const pages = document.getPages()
  pages.forEach((item, index) => {
    if (!footer) return
    page = item
    y = 58
    drawRule(MARGIN.side, CONTENT_WIDTH, 0.75, COLORS.line)
    const { size, lineHeight } = STYLES.footer
    const toFooterLines = (text: string, maxWidth: number) => wrap(toWords([{ text: fillPages(text, index + 1, pages.length), font: fonts.regular, color: COLORS.footer }], size, maxWidth), maxWidth)
    const [right] = toFooterLines(footer.right, 120)
    const leftWidth = CONTENT_WIDTH - (right?.width ?? 0) - 16
    toFooterLines(footer.left, leftWidth).slice(0, 2).forEach((line, lineIndex) => drawLine(item, line, { x: MARGIN.side, y: 38 - lineIndex * lineHeight, maxWidth: leftWidth, size, align: 'left' }))
    if (right) drawLine(item, right, { x: MARGIN.side, y: 38, maxWidth: CONTENT_WIDTH, size, align: 'right' })
  })
  return document.save()
}
