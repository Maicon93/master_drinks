import { z } from 'zod'
import { isValidCnpj, isValidCpf, normalizeDocument } from '../utils/document'
import { optionalState, optionalText, requiredText } from './common'

const optionalDocument = z.string().nullish().transform(value => normalizeDocument(value ?? '') || null)
const optionalCpf = optionalDocument.refine(value => value === null || isValidCpf(value), 'CPF inválido.')

export const clientSchema = z.object({
  kind: z.enum(['person', 'company']),
  /** Name of the person or legal name of the company. */
  name: requiredText(160, 'Preencha o nome.'),
  document: optionalDocument,
  address: optionalText(240),
  city: optionalText(120),
  state: optionalState,
  representativeName: optionalText(160),
  representativeDocument: optionalDocument,
  /** Digits with the area code. */
  phone: z.string().nullish().transform(value => value?.replace(/\D/g, '') || null)
    .refine(value => value === null || (value.length >= 10 && value.length <= 15), 'Informe o telefone com DDD.'),
  email: z.string().trim().max(160, 'Use até 160 caracteres.').nullish().transform(value => value || null)
    .refine(value => value === null || z.email().safeParse(value).success, 'E-mail inválido.'),
  notes: optionalText(2000),
}).transform(client => client.kind === 'company' ? client : { ...client, representativeName: null, representativeDocument: null })
  .superRefine((client, context) => {
    const isCompany = client.kind === 'company'
    if (client.document && !(isCompany ? isValidCnpj : isValidCpf)(client.document)) {
      context.addIssue({ code: 'custom', path: ['document'], message: isCompany ? 'CNPJ inválido.' : 'CPF inválido.' })
    }
    if (client.representativeDocument && !isValidCpf(client.representativeDocument)) {
      context.addIssue({ code: 'custom', path: ['representativeDocument'], message: 'CPF inválido.' })
    }
  })

export type ClientData = z.output<typeof clientSchema>

/** The company that provides the service, as the contracts identify it. */
export const companySchema = z.object({
  name: optionalText(160),
  document: optionalDocument.refine(value => value === null || isValidCnpj(value), 'CNPJ inválido.'),
  address: optionalText(240),
  representativeName: optionalText(160),
  representativeDocument: optionalCpf,
  /** Where contracts are signed, such as `Cidade Exemplo/SC`. */
  signatureCity: optionalText(120),
})

export type CompanyData = z.output<typeof companySchema>
