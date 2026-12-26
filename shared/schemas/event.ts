import { z } from 'zod'
import { isValidDate, isValidTime } from '../utils/dates'
import { MAX_AMOUNT_CENTS } from '../utils/money'
import { idSchema, optionalState, optionalText, requiredText } from './common'

const amountCents = z.number('Informe um valor.').int('Valor inválido.').min(0, 'O valor não pode ser negativo.').max(MAX_AMOUNT_CENTS, 'Valor alto demais.')
const staffCount = z.number().int('Use um número inteiro.').min(0).max(99, 'Número alto demais.').nullable().default(null)

export const eventSchema = z.object({
  title: requiredText(120, 'Preencha o título.'),
  date: z.string().refine(isValidDate, 'Informe uma data válida.'),
  time: z.string().nullish().transform(value => value || null).refine(value => value === null || isValidTime(value), 'Informe um horário válido.'),
  venue: optionalText(160),
  grossAmountCents: amountCents.nullable().default(null),
  guestCount: z.number().int('Use um número inteiro.').min(1, 'Informe ao menos 1 pessoa.').max(100_000, 'Número alto demais.').nullable().default(null),
  durationMinutes: z.number().int().min(1, 'Informe a duração.').max(7 * 24 * 60, 'Duração longa demais.').nullable().default(null),
  clientId: idSchema.nullable().default(null),
  /** Kept as names, so changing the menu later does not change what was agreed. */
  drinks: z.array(requiredText(80, 'Informe o drink.')).max(40, 'Use até 40 drinks.').default([]),
  bartenderCount: staffCount,
  waiterCount: staffCount,
  /** Draft beer served at the event. The contract calls it "chopp". */
  hasDraftBeer: z.boolean().default(false),
  paymentTerms: optionalText(500),
  city: optionalText(120),
  state: optionalState,
  address: optionalText(250),
  costs: z.array(z.object({
    title: requiredText(120, 'Preencha o título do custo.'),
    amountCents,
  })).max(100, 'Use até 100 custos.').default([]),
})
export type EventInput = z.input<typeof eventSchema>
export type EventData = z.output<typeof eventSchema>

export const contractTemplateSchema = z.object({
  text: z.string().trim().min(1, 'Escreva o texto do contrato.').max(60_000, 'Texto longo demais.'),
})
