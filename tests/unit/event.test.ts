import { describe, expect, it } from 'vitest'
import { eventSchema } from '../../shared/schemas/event'

const minimum = { title: 'Evento Exemplo', date: '2027-03-20' }

describe('eventSchema', () => {
  it('requires only title and date', () => {
    expect(eventSchema.parse(minimum)).toMatchObject({ ...minimum, time: null, grossAmountCents: null, clientId: null, drinks: [], hasDraftBeer: false, costs: [] })
    expect(eventSchema.safeParse({ title: ' ', date: '2027-03-20' }).success).toBe(false)
    expect(eventSchema.safeParse({ title: 'Evento' }).success).toBe(false)
  })

  it('takes a client by id, and drinks and staff within limits', () => {
    expect(eventSchema.safeParse({ ...minimum, clientId: 'x' }).success).toBe(false)
    expect(eventSchema.parse({ ...minimum, drinks: [' Aperol '], bartenderCount: 0 })).toMatchObject({ drinks: ['Aperol'], bartenderCount: 0 })
    expect(eventSchema.safeParse({ ...minimum, drinks: [''] }).success).toBe(false)
    expect(eventSchema.safeParse({ ...minimum, waiterCount: -1 }).success).toBe(false)
  })

  it('refuses fractions of a cent, negative amounts and incomplete costs', () => {
    for (const grossAmountCents of [10.5, -1, Number.NaN]) expect(eventSchema.safeParse({ ...minimum, grossAmountCents }).success).toBe(false)
    expect(eventSchema.safeParse({ ...minimum, costs: [{ title: '', amountCents: 10 }] }).success).toBe(false)
    expect(eventSchema.safeParse({ ...minimum, costs: [{ title: 'Gelo', amountCents: null }] }).success).toBe(false)
  })

  it('drops fields that clients cannot set', () => {
    expect(eventSchema.parse({ ...minimum, id: 'x', contractKey: 'other', isSample: true })).not.toHaveProperty('contractKey')
  })
})
