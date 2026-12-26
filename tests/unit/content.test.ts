import { describe, expect, it } from 'vitest'
import { beverageSchema, MAX_PLAN_BEVERAGES, planSchema, siteSectionSchemas } from '../../shared/schemas/content'
import { formatPhone, normalizePhone } from '../../shared/utils/phone'
import { fillDrinkCount } from '../../shared/utils/texts'

const plan = {
  name: 'Ouro', priceCents: 100, maxGuests: 50, maxHours: 4, items: ['Gelo'], description: null, courtesy: null, courtesyBeverageId: null, isFeatured: false, isHidden: false, beverageIds: [] as string[],
}
const newIds = (count: number) => Array.from({ length: count }, () => crypto.randomUUID() as string)

describe('planSchema', () => {
  it('tells an empty price from one on request', () => {
    expect(planSchema.safeParse({ ...plan, priceCents: null }).success).toBe(true)
    for (const priceCents of [undefined, 0, -1, 1.5]) expect(planSchema.safeParse({ ...plan, priceCents }).success).toBe(false)
  })

  it('limits the beverages and refuses repeated ones', () => {
    const ids = newIds(MAX_PLAN_BEVERAGES + 1)
    expect(planSchema.safeParse({ ...plan, beverageIds: ids.slice(1) }).success).toBe(true)
    expect(planSchema.safeParse({ ...plan, beverageIds: ids }).success).toBe(false)
    expect(planSchema.safeParse({ ...plan, beverageIds: [ids[0], ids[0]] }).success).toBe(false)
  })

  it('requires the text of a courtesy with a bottle', () => {
    const courtesyBeverageId = newIds(1)[0]
    expect(planSchema.safeParse({ ...plan, courtesyBeverageId }).success).toBe(false)
    expect(planSchema.safeParse({ ...plan, courtesyBeverageId, courtesy: 'Licor' }).success).toBe(true)
  })
})

it('requires the image of a beverage', () => {
  expect(beverageSchema.safeParse({ name: 'Gin', alt: null, imageId: null }).success).toBe(false)
  expect(beverageSchema.safeParse({ name: 'Gin', alt: null, imageId: '../secret' }).success).toBe(false)
})

describe('contact', () => {
  const parse = (whatsappNumber: string, instagramHandle = 'perfil') => siteSectionSchemas.contact.safeParse({ whatsappNumber, instagramHandle })

  it('accepts the number as people write it', () => {
    for (const typed of ['(49) 91234-5678', '49912345678', '+55 49 91234-5678']) expect(parse(typed).data?.whatsappNumber).toBe('5549912345678')
    for (const typed of ['', '123', '91234-5678', '00912345678']) expect(parse(typed).success).toBe(false)
  })

  it('accepts the profile as a name or an address', () => {
    for (const typed of ['perfil', '@perfil', 'https://www.instagram.com/perfil/?hl=pt']) expect(parse('49912345678', typed).data?.instagramHandle).toBe('perfil')
    for (const typed of ['', 'javascript:alert(1)', 'dois nomes']) expect(parse('49912345678', typed).success).toBe(false)
  })

  it('formats the number', () => {
    expect(formatPhone('5549912345678')).toBe('(49) 91234-5678')
    expect(formatPhone(normalizePhone('4932345678'))).toBe('(49) 3234-5678')
  })
})

it('replaces the number of drinks', () => expect(fillDrinkCount('São {{quantidade}} e {{ Quantidade }}.', 12)).toBe('São 12 e 12.'))
