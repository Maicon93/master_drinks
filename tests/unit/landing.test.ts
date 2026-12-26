import { describe, expect, it } from 'vitest'
import { splitIntoRows } from '../../app/utils/mosaic'
import { buildPlanMessage, buildWhatsappUrl } from '../../app/utils/whatsapp'
import { defaultContent } from '../../server/content/defaultContent'
import { buildLanding } from '../../server/utils/landing'

const build = (changes: Partial<typeof defaultContent> = {}) => buildLanding({ ...defaultContent, ...changes })

describe('buildLanding', () => {
  it('keeps the approved content', () => {
    const content = build()
    expect(content.drinks.items).toHaveLength(15)
    expect(content.quote.plans.map(({ name, price, bottles }) => [name, price, bottles.length])).toEqual([['Clássico', 200_000, 7], ['Premium', 250_000, 7], ['Monte o seu', null, 0]])
  })

  it('leaves hidden items out and counts only what is shown', () => {
    const drinks = defaultContent.drinks.map((drink, index) => ({ ...drink, isHidden: index === 0 }))
    const plans = defaultContent.plans.map((plan, index) => ({ ...plan, isHidden: index === 0 }))
    const content = build({ drinks, plans })
    expect(JSON.stringify(content)).not.toContain(drinks[0]!.name)
    expect(content.drinks.text).toContain('14')
    expect(content.quote.plans.map(plan => plan.name)).toEqual(['Premium', 'Monte o seu'])
  })

  it('removes the custom plan when there are no drinks to pick', () => {
    expect(build({ drinks: [] }).quote.plans.some(plan => plan.isCustom)).toBe(false)
  })

  it('follows the stored order', () => {
    const galleryPhotos = defaultContent.galleryPhotos.map(photo => ({ ...photo, position: -photo.position }))
    expect(build({ galleryPhotos }).gallery.photos.map(photo => photo.id)).toEqual(defaultContent.galleryPhotos.map(photo => photo.id).reverse())
  })

  it('survives a missing image', () => {
    const content = build({ images: [] })
    expect(content.gallery.photos).toEqual([])
    expect(content.hero.photo.image.id).toBe(defaultContent.texts.hero.imageId)
  })
})

describe('WhatsApp message of a plan', () => {
  it('follows the name, price and guests', () => {
    expect(buildPlanMessage({ name: 'Ouro', price: 234_550, maxGuests: 80 }).replace(/\s/g, ' ')).toContain("o plano Ouro da Master Drink's (R$ 2.345,50, até 80 convidados).")
    expect(buildPlanMessage({ name: 'Ouro', price: null, maxGuests: null })).toContain("Master Drink's.\n")
  })

  it('escapes the address', () => expect(buildWhatsappUrl('5549', 'a & b?')).toBe('https://wa.me/5549?text=a%20%26%20b%3F'))
})

it('splits any number of items into balanced rows', () => {
  expect(splitIntoRows([], 4)).toEqual([])
  expect([1, 5, 8, 9, 10].map(count => splitIntoRows(Array.from({ length: count }), 4).map(row => row.length))).toEqual([[1], [3, 2], [4, 4], [3, 3, 3], [4, 3, 3]])
})
