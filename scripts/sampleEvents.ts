import type { clientSchema } from '../shared/schemas/client.ts'
import type { EventInput } from '../shared/schemas/event.ts'
import type { z } from 'zod'

type SampleEvent = Omit<EventInput, 'date' | 'clientId'> & { daysFromToday: number, client?: z.input<typeof clientSchema> }

/** Made-up events to try the admin with. `529.982.247-25` and `11.222.333/0001-81` are well-known test numbers. */
export const sampleEvents: SampleEvent[] = [
  {
    title: '[Exemplo] Casamento',
    daysFromToday: 12,
    time: '19:00',
    venue: 'Salão Exemplo',
    grossAmountCents: 450_000,
    guestCount: 120,
    durationMinutes: 300,
    client: { kind: 'person', name: 'Cliente Exemplo Um', phone: '00000000000', document: '52998224725', address: 'Rua Exemplo, 200', city: 'Cidade Exemplo', state: 'SC' },
    drinks: ['Gin Tropical', 'Aperol Spritz'],
    bartenderCount: 2,
    paymentTerms: '50% na assinatura e 50% na entrega do serviço',
    city: 'Cidade Exemplo',
    state: 'SC',
    address: 'Rua Exemplo, 100',
    costs: [
      { title: 'Bebidas', amountCents: 120_000 },
      { title: 'Equipe', amountCents: 90_000 },
      { title: 'Gelo', amountCents: 15_050 },
    ],
  },
  {
    title: '[Exemplo] Formatura',
    daysFromToday: 40,
    time: '21:30',
    grossAmountCents: 600_000,
    guestCount: 200,
    client: { kind: 'person', name: 'Cliente Exemplo Dois' },
    costs: [{ title: 'Bebidas', amountCents: 180_000 }],
  },
  {
    title: '[Exemplo] Aniversário (só título e data)',
    daysFromToday: 5,
  },
  {
    title: '[Exemplo] Festa da empresa',
    daysFromToday: -35,
    time: '18:00',
    grossAmountCents: 320_000,
    guestCount: 80,
    durationMinutes: 240,
    client: {
      kind: 'company',
      name: 'Empresa Exemplo Ltda',
      document: '11222333000181',
      address: 'Avenida Exemplo, 300',
      city: 'Cidade Exemplo',
      state: 'SC',
      representativeName: 'Representante Exemplo',
      representativeDocument: '52998224725',
    },
    drinks: ['Gin Tropical'],
    bartenderCount: 1,
    waiterCount: 1,
    hasDraftBeer: true,
    costs: [
      { title: 'Bebidas', amountCents: 85_000 },
      { title: 'Transporte', amountCents: 20_000 },
    ],
  },
]
