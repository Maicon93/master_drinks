/** Position and size of a photo, as fractions of the mosaic width and height. */
export interface MosaicTile {
  x: number
  y: number
  width: number
  height: number
}

export interface Mosaic {
  /** Width divided by height. */
  ratio: number
  tiles: MosaicTile[]
}

export interface MosaicOptions {
  photosPerRow: number
  /** How much shorter than its photos a row is: 1 shows them whole, 1.25 crops a fifth of their height. */
  crop: number
  /** Lowest width / height of a row, so that one with few photos does not grow too tall. */
  minRowRatio: number
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

/** Splits the items, in order, into rows whose sizes differ by one item at most. */
export function splitIntoRows<Item>(items: Item[], itemsPerRow: number): Item[][] {
  const rowCount = Math.ceil(items.length / itemsPerRow)
  const shortRowSize = Math.floor(items.length / rowCount)
  const longRowCount = items.length % rowCount

  let start = 0
  return Array.from({ length: rowCount }, (_, index) => {
    const end = start + shortRowSize + (index < longRowCount ? 1 : 0)
    const row = items.slice(start, end)
    start = end
    return row
  })
}

/**
 * Arranges photos into rows that fill the whole width, without holes, whatever their number.
 * All photos in a row have the same height, and wider photos get wider tiles.
 */
export function buildMosaic(ratios: number[], { photosPerRow, crop, minRowRatio }: MosaicOptions): Mosaic {
  const rows = splitIntoRows(ratios, photosPerRow)
  const rowHeights = rows.map(row => 1 / Math.max(sum(row) * crop, minRowRatio))
  const totalHeight = sum(rowHeights)

  let y = 0
  const tiles = rows.flatMap((row, index) => {
    const height = rowHeights[index]! / totalHeight
    let x = 0
    const rowTiles = row.map((ratio) => {
      const tile = { x, y, width: ratio / sum(row), height }
      x += tile.width
      return tile
    })
    y += height
    return rowTiles
  })
  return { ratio: 1 / totalHeight, tiles }
}
