import type { ContractData } from '#shared/utils/contract'

/** Obviously fake data, for a preview that does not depend on any event. */
const event: ContractData['event'] = {
  title: 'Evento Exemplo',
  date: '2027-03-20',
  time: '18:00',
  venue: 'Salão Exemplo',
  grossAmountCents: 250_000,
  guestCount: 80,
  durationMinutes: 180,
  drinks: ['Gin Tropical', 'Aperol Spritz'],
  bartenderCount: 1,
  waiterCount: 1,
  hasDraftBeer: true,
  paymentTerms: '50% na assinatura e 50% na entrega do serviço',
  city: 'Cidade Exemplo',
  state: 'SC',
  address: 'Rua Exemplo, 100',
}

const contact = { phone: null, email: null, notes: null, city: 'Cidade Exemplo', state: 'SC' }

export const sampleContracts: Record<'company' | 'person', Pick<ContractData, 'event' | 'client'>> = {
  company: {
    event,
    client: { ...contact, kind: 'company', name: 'Empresa Exemplo Ltda', document: '11222333000181', address: 'Avenida Exemplo, 300', representativeName: 'Representante Exemplo', representativeDocument: '52998224725' },
  },
  person: {
    event: { ...event, bartenderCount: 2, waiterCount: null, hasDraftBeer: false },
    client: { ...contact, kind: 'person', name: 'Cliente Exemplo', document: '52998224725', address: 'Rua Exemplo, 200', representativeName: null, representativeDocument: null },
  },
}
