import type { Plan } from '#shared/types/content'
import { formatPrice } from './price'
import { formatGuestLimit } from './planLimits'

export const quoteMessage = "Olá! Quero um orçamento da Master Drink's para o meu evento."
export const questionMessage = "Olá! Tenho uma dúvida sobre o bar de drinks da Master Drink's."

/** Left blank for the client to complete in the conversation. */
const eventDetails = ['Data do evento:', 'Cidade:', 'Número de convidados:'].join('\n')

export function buildPlanMessage({ name, price, maxGuests }: Pick<Plan, 'name' | 'price' | 'maxGuests'>): string {
  const details = [
    price === null ? undefined : formatPrice(price),
    maxGuests ? formatGuestLimit(maxGuests).toLowerCase() : undefined,
  ].filter(Boolean).join(', ')
  return `Olá! Quero contratar o plano ${name} da Master Drink's${details ? ` (${details})` : ''}.\n\n${eventDetails}`
}

export function buildMenuMessage(drinks: string[]): string {
  const menu = drinks.length ? `Drinks (${drinks.length}): ${drinks.join(', ')}` : 'Drinks: a combinar'
  return `Olá! Quero um orçamento da Master Drink's com o menu que montei.\n\n${menu}\n\n${eventDetails}`
}

/** `event` comes with its article: `um casamento`. */
export function buildEventMessage(event: string): string {
  return `Olá! Quero um orçamento da Master Drink's para ${event}.\n\n${eventDetails}`
}

export function buildWhatsappUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}
