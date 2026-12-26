import { describe, expect, it } from 'vitest'
import { arrangeBottles, DEFAULT_SCALES } from '../../shared/utils/bottles'

const bottle = { image: { width: 260, height: 1000 }, ...DEFAULT_SCALES }
const arrange = (count: number) => arrangeBottles(Array.from({ length: count }, () => bottle))

describe('arrangeBottles', () => {
  it('accepts a plan without bottles', () => expect(arrange(0)).toEqual({ bottles: [], hasShelf: false, fit: 1 }))

  it('stands one or two bottles in a single row', () => {
    for (const count of [1, 2]) expect(arrange(count).bottles.every(({ isBehind }) => !isBehind)).toBe(true)
  })

  it('alternates the rows, starting behind', () => {
    expect(arrange(5).bottles.map(({ isBehind }) => isBehind)).toEqual([true, false, true, false, true])
  })

  it('shrinks the group only when it does not fit', () => {
    expect(arrange(5).fit).toBe(1)
    expect(arrange(10).fit).toBeLessThan(1)
    expect(arrange(10).fit).toBeGreaterThan(0.6)
  })
})
