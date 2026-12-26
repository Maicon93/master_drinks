import { z } from 'zod'
import { brazilianStates } from '../utils/states'

export const requiredText = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Use até ${max} caracteres.`)

/** Empty text becomes `null`, so there is a single way to say "not filled in". */
export const optionalText = (max: number) =>
  z.string().trim().max(max, `Use até ${max} caracteres.`).nullish().transform(value => value || null)

export const optionalState = z.string().nullish().transform(value => value || null)
  .refine(value => value === null || Object.hasOwn(brazilianStates, value), 'Escolha um estado.')

export const idSchema = z.uuid('Identificador inválido.')
