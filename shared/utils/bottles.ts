export const bottleHeights = ['short', 'regular', 'tall'] as const
export type BottleHeight = typeof bottleHeights[number]

export const HEIGHT_FACTORS: Record<BottleHeight, number> = { short: 0.8, regular: 1, tall: 1.06 }

/** Bottles on the shelf behind look a little smaller. */
export const DEFAULT_SCALES = { frontScale: 1, backScale: 0.96 }

/** How much each bottle covers the previous one, compared to the height of the group. */
export const BOTTLE_OVERLAP = 0.068

/** Widest group that fits a plan card at full size, compared to its height. Seven usual bottles fill it. */
const MAX_GROUP_WIDTH = 1.56

/** Fewer bottles than this stand in a single row. */
const MIN_BOTTLES_FOR_SHELF = 3

export interface ArrangeableBottle {
  image: { width: number, height: number }
  frontScale: number
  backScale: number
}

export type ArrangedBottle<Bottle> = Bottle & {
  /** Stands on the shelf behind the front bottles. */
  isBehind: boolean
  /** Height compared to the group. */
  scale: number
}

export interface BottleArrangement<Bottle> {
  bottles: ArrangedBottle<Bottle>[]
  hasShelf: boolean
  /** Reduces the whole group when it would not fit the card. */
  fit: number
}

/**
 * Stands bottles in two rows, alternating the shelf behind and the front so no label is hidden.
 * Large groups shrink as a whole, which keeps the same look with any number of bottles.
 */
export function arrangeBottles<Bottle extends ArrangeableBottle>(bottles: Bottle[]): BottleArrangement<Bottle> {
  const hasShelf = bottles.length >= MIN_BOTTLES_FOR_SHELF
  const arranged = bottles.map((bottle, index) => {
    const isBehind = hasShelf && index % 2 === 0
    return { ...bottle, isBehind, scale: isBehind ? bottle.backScale : bottle.frontScale }
  })
  const overlap = hasShelf ? BOTTLE_OVERLAP * (bottles.length - 1) : 0
  const width = arranged.reduce((total, { image, scale }) => total + scale * image.width / image.height, 0) - overlap
  return { bottles: arranged, hasShelf, fit: Math.min(1, MAX_GROUP_WIDTH / width) }
}
