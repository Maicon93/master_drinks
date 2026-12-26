import { z } from 'zod'

export const MIN_PASSWORD_LENGTH = 6
const MAX_PASSWORD_LENGTH = 128

export const emailSchema = z.string().trim().toLowerCase().max(160, 'Use até 160 caracteres.').pipe(z.email('Informe um e-mail válido.'))

const typedPasswordSchema = z.string().min(1, 'Preencha a senha.').max(MAX_PASSWORD_LENGTH, `Use até ${MAX_PASSWORD_LENGTH} caracteres.`)

export const newPasswordSchema = z.string()
  .min(MIN_PASSWORD_LENGTH, `Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(MAX_PASSWORD_LENGTH, `Use até ${MAX_PASSWORD_LENGTH} caracteres.`)

export const loginSchema = z.object({ email: emailSchema, password: typedPasswordSchema })

export const passwordChangeSchema = z.object({
  currentPassword: typedPasswordSchema,
  newPassword: newPasswordSchema,
  confirmation: z.string(),
}).refine(change => change.newPassword === change.confirmation, { path: ['confirmation'], message: 'As senhas não são iguais.' })
