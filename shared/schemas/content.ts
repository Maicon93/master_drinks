import { z } from 'zod'
import { bottleHeights } from '../utils/bottles'
import { MAX_AMOUNT_CENTS } from '../utils/money'
import { normalizePhone } from '../utils/phone'
import { idSchema, optionalText, requiredText } from './common'

export const glassTypes = ['balloon', 'coupe', 'highball', 'hurricane', 'lowball', 'martini', 'mug', 'wine'] as const
export type GlassType = typeof glassTypes[number]

export const MAX_PLAN_BEVERAGES = 10

/** Images that come with the site have readable ids, and uploads have a UUID. */
const imageId = (message: string) => z.string(message).regex(/^[\w-]{1,64}$/, message)
const altText = requiredText(200, 'Descreva a foto em poucas palavras.')
const focus = z.number().int().min(0).max(100)
const wholeNumber = (max: number, message: string) => z.number(message).int(message).min(1, message).max(max, 'Número alto demais.').nullable()

export const beverageSchema = z.object({
  name: requiredText(60, 'Preencha o nome.'),
  alt: optionalText(200),
  imageId: imageId('Envie a imagem da garrafa.'),
  height: z.enum(bottleHeights).default('regular'),
})
export type BeverageData = z.output<typeof beverageSchema>

export const planSchema = z.object({
  name: requiredText(40, 'Preencha o nome.'),
  priceCents: z.number('Informe o preço ou marque "Sob consulta".').int().min(1, 'Informe o preço ou marque "Sob consulta".').max(MAX_AMOUNT_CENTS, 'Valor alto demais.').nullable(),
  maxGuests: wholeNumber(100_000, 'Informe ao menos 1 convidado.'),
  maxHours: wholeNumber(168, 'Informe ao menos 1 hora.'),
  items: z.array(requiredText(80, 'Preencha o item ou remova a linha.')).max(12, 'Use até 12 itens.'),
  description: optionalText(200),
  courtesy: optionalText(120),
  courtesyBeverageId: idSchema.nullable(),
  isFeatured: z.boolean(),
  isHidden: z.boolean(),
  beverageIds: z.array(idSchema).max(MAX_PLAN_BEVERAGES, `Use até ${MAX_PLAN_BEVERAGES} bebidas por pacote.`)
    .refine(ids => new Set(ids).size === ids.length, 'A mesma bebida aparece duas vezes.'),
}).refine(plan => !plan.courtesyBeverageId || plan.courtesy, { path: ['courtesy'], message: 'Escreva o texto da cortesia ou tire a bebida.' })
export type PlanData = z.output<typeof planSchema>

export const drinkSchema = z.object({
  name: requiredText(60, 'Preencha o nome.'),
  style: requiredText(60, 'Preencha a descrição curta.'),
  ingredients: z.array(requiredText(60, 'Preencha o ingrediente.')).min(1, 'Informe ao menos um ingrediente.').max(20, 'Use até 20 ingredientes.'),
  glass: z.enum(glassTypes, 'Escolha a taça.'),
  imageId: imageId('Envie a foto.').nullable(),
  isNameOnPhoto: z.boolean(),
  focusX: focus,
  focusY: focus,
  isHidden: z.boolean(),
})
export type DrinkData = z.output<typeof drinkSchema>

export const galleryPhotoSchema = z.object({
  imageId: imageId('Envie a foto.'),
  alt: altText,
  caption: optionalText(80),
  focusX: focus,
  focusY: focus,
})
export type GalleryPhotoData = z.output<typeof galleryPhotoSchema>

export const eventTypeSchema = z.object({
  name: requiredText(40, 'Preencha o nome.'),
  inMessage: requiredText(80, 'Preencha como o tipo de evento aparece na mensagem.'),
  imageId: imageId('Envie a foto.'),
  alt: altText,
  focusX: focus,
  focusY: focus,
})
export type EventTypeData = z.output<typeof eventTypeSchema>

export const orderSchema = z.object({ ids: z.array(idSchema).max(500) })

const title = requiredText(60, 'Preencha o título.')

/** Texts of each part of the site, edited one part at a time. */
export const siteSectionSchemas = {
  hero: z.object({
    title,
    text: requiredText(220, 'Preencha o texto.'),
    buttonLabel: requiredText(30, 'Preencha o texto do botão.'),
    imageId: imageId('Envie a imagem do topo.'),
    imageAlt: altText,
    focusX: focus,
    focusY: focus,
  }),
  drinks: z.object({ title, text: requiredText(220, 'Preencha o texto.') }),
  gallery: z.object({ title }),
  eventTypes: z.object({ title }),
  quote: z.object({ title }),
  contact: z.object({
    whatsappNumber: z.string().transform(normalizePhone).pipe(z.string().regex(/^55[1-9]\d(9\d{8}|[2-8]\d{7})$/, 'Informe o número com DDD, como (49) 98888-7777.')),
    /** Without the @. People often paste the whole address. */
    instagramHandle: z.string().trim()
      .transform(value => value.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, ''))
      .pipe(z.string().regex(/^[\w.]{1,30}$/, 'Informe só o nome do perfil, sem espaços.')),
  }),
  seo: z.object({
    title: requiredText(70, 'Preencha o título.'),
    description: requiredText(200, 'Preencha a descrição.'),
  }),
}
export type SiteSection = keyof typeof siteSectionSchemas
export type SiteTexts = { [Section in SiteSection]: z.output<typeof siteSectionSchemas[Section]> }
