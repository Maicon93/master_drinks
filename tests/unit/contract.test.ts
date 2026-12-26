import type { ContractData, RenderedContract } from '../../shared/utils/contract'
import { readFileSync } from 'node:fs'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { sampleContracts } from '../../app/admin/sampleContracts'
import { createContractPdf } from '../../server/utils/contractPdf'
import { defaultContractTemplate } from '../../server/utils/defaultContractTemplate'
import { emptyCompany, renderContract } from '../../shared/utils/contract'

const today = '2027-01-02'
const company = { name: 'Bar Exemplo', document: '11222333000181', address: 'Avenida Exemplo, 1', representativeName: 'Dono Exemplo', representativeDocument: '52998224725', signatureCity: 'Cidade Exemplo/SC' }
const base: ContractData = { ...sampleContracts.company, company, signatureDate: null, today }

function withEvent(changes: Partial<ContractData['event']>): ContractData {
  return { ...base, event: { ...base.event, ...changes } }
}

function toText({ blocks, footer }: RenderedContract) {
  const lines = blocks.map((block) => {
    if (block.type === 'signatures') return block.signatures.map(item => [item.name, ...item.lines, item.label].join('\n')).join('\n')
    return block.type === 'row' ? block.cells.map(cell => cell.map(run => run.text).join('')).join(' | ') : block.runs.map(run => run.text).join('')
  })
  return [...lines, footer?.left].join('\n')
}

const write = (data: ContractData, template = defaultContractTemplate) => toText(renderContract(template, data))

describe('template language', () => {
  it('fills fields, ignoring accents, capitals and spaces', () => {
    expect(write(base, '{{ Garçons }} e {{BARMEN}}')).toContain('01 (um) garçom e 01 (um) barmen')
  })

  it('reports what does not exist', () => {
    const { unknown } = renderContract('{{nada}} {{se chuva}}x{{fim}} {{se chopp}}sem fim', base)
    expect(unknown).toEqual(['{{se chuva}}', '{{nada}}', '{{se chopp}}'])
  })

  it('never reads the marks of the template in what was typed in a form', () => {
    const { blocks } = renderContract('- *{{evento}}* {{drinks}}', withEvent({ title: '*a* | {{valor}}', drinks: ['# x $&'] }))
    expect(blocks).toEqual([{ type: 'item', runs: [{ text: '*a* | {{valor}}', isBold: true }, { text: ' # x $&', isBold: false }] }])
  })

  it('chooses the parts for each case', () => {
    const template = '{{se chopp e garçom}}ambos{{senão}}não{{fim}}'
    expect(write(base, template)).toContain('ambos')
    expect(write(withEvent({ waiterCount: 0 }), template)).toContain('não')
  })

  it('tells what is missing and where to fill it in, once', () => {
    const { missing, blocks } = renderContract('{{valor}} {{valor_extenso}} {{empresa}} {{cliente_endereco}}', {
      ...withEvent({ grossAmountCents: null }),
      company: emptyCompany,
      client: { ...base.client!, address: null, city: null, state: null },
    })
    expect(missing.map(({ source, field }) => `${source}.${field}`)).toEqual(['event.grossAmountCents', 'company.name', 'client.address'])
    expect(JSON.stringify(blocks)).toContain('____________________')
    expect(renderContract('{{cliente}} {{cliente_documento}}', { ...base, client: null }).missing).toEqual([{ label: 'Cliente', source: 'event', field: 'clientId' }])
  })
})

describe('contract of the company', () => {
  it('has everything it needs with a complete event', () => {
    for (const data of Object.values(sampleContracts)) {
      expect(renderContract(defaultContractTemplate, { ...base, ...data })).toMatchObject({ missing: [], unknown: [] })
    }
  })

  it('identifies a company and its representative', () => {
    const text = write(base)
    expect(text).toContain('CONTRATANTE: EMPRESA EXEMPLO LTDA, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº 11.222.333/0001-81, com escritório na Avenida Exemplo, 300, Cidade Exemplo/SC, neste ato representada por seu representante legal Representante Exemplo, inscrito no CPF sob o nº 529.982.247-25.')
    expect(text).not.toContain('pessoa física')
    expect(text).toContain('Rep. Legal: Representante Exemplo (CPF: 529.982.247-25)\nCONTRATANTE\nBAR EXEMPLO')
  })

  it('identifies a person', () => {
    const text = write({ ...base, client: sampleContracts.person.client })
    expect(text).toContain('CONTRATANTE: CLIENTE EXEMPLO, pessoa física, inscrita no CPF sob o nº 529.982.247-25, residente e domiciliada na Rua Exemplo, 200, Cidade Exemplo/SC.')
    expect(text).toContain('CLIENTE EXEMPLO\nCPF: 529.982.247-25\nCONTRATANTE')
  })

  it('writes the details of the service like the original', () => {
    const text = write(withEvent({ guestCount: 60, durationMinutes: 120, grossAmountCents: 95_000, drinks: ['Gin Tropical', 'Aperol'] }))
    expect(text).toContain('Público Estimado | Estimativa de 60 (sessenta) pessoas.')
    expect(text).toContain('Cardápio de Drinks | Gin Tropical e Aperol.')
    expect(text).toContain('Horário de Execução | Das 18h00 às 20h00 (duração de 2 horas de serviço).')
    expect(text).toContain('Equipe Inclusa | 01 (um) barmen para preparo dos drinks e 01 (um) garçom para servir chopp.')
    expect(text).toContain('o valor total de R$ 950,00 (novecentos e cinquenta reais).')
    expect(text).toContain('estimativa de 60 convidados e o período de 2 (duas) horas;')
    expect(text).toContain('equipe composta por 01 (um) barmen e 01 (um) garçom destinado ao serviço de chopp, devidamente uniformizados e capacitados;')
    expect(text).toContain('para que o garçom contratado realize o serviço')
  })

  it('agrees in singular and plural', () => {
    const one = write(withEvent({ guestCount: 1, durationMinutes: 60, waiterCount: null, hasDraftBeer: false }))
    expect(one).toContain('Estimativa de 1 (uma) pessoa.')
    expect(one).toContain('1 convidado e o período de 1 (uma) hora;')
    expect(one).toContain('composta por 01 (um) barmen, devidamente uniformizado e capacitado;')
    const many = write(withEvent({ bartenderCount: 2, waiterCount: 2, durationMinutes: 90 }))
    expect(many).toContain('02 (dois) barmen para preparo dos drinks e 02 (dois) garçons para servir chopp.')
    expect(many).toContain('garçons destinados ao serviço de chopp, devidamente uniformizados')
    expect(many).toContain('para que os garçons contratados realizem o serviço')
    expect(many).toContain('1 (uma) hora e 30 (trinta) minutos;')
  })

  it('goes past midnight', () => {
    expect(write(withEvent({ time: '21:00', durationMinutes: 240 }))).toContain('Das 21h00 à 01h00 (duração de 4 horas')
    expect(write(withEvent({ time: '01:00', durationMinutes: 60 }))).toContain('Da 01h00 às 02h00')
  })

  it('mentions draft beer and waiters only when there are any', () => {
    const none = write(withEvent({ hasDraftBeer: false, waiterCount: null }))
    expect(none).not.toMatch(/chop|garço/i)
    expect(none).toContain('instalação da estrutura do bar, garantindo acesso prévio à equipe da CONTRATADA para montagem.')
    const waiterOnly = write(withEvent({ hasDraftBeer: false }))
    expect(waiterOnly).not.toMatch(/chop/i)
    expect(waiterOnly).toContain('01 (um) barmen e 01 (um) garçom, devidamente uniformizados')
    const beerOnly = write(withEvent({ waiterCount: 0 }))
    expect(beerOnly).toContain('ponto de serviço de chopp, garantindo acesso prévio à equipe da CONTRATADA para montagem.')
    expect(beerOnly).not.toMatch(/garço/i)
    expect(renderContract(defaultContractTemplate, withEvent({ waiterCount: null })).missing).toMatchObject([{ field: 'waiterCount' }])
  })

  it('leaves the date to fill in by hand, or writes it', () => {
    expect(write(base)).toContain('Cidade Exemplo/SC, _____ de ____________________ de 2027.')
    expect(write({ ...base, signatureDate: '2027-03-01', signatureCity: 'Outra/SC' })).toContain('Outra/SC, 1 de março de 2027.')
  })

  it('does not repeat the period of the payment', () => {
    expect(write(withEvent({ paymentTerms: 'à vista.' }))).toContain('da seguinte forma: à vista.\n')
  })

  it('has no real document', () => {
    expect(defaultContractTemplate).not.toMatch(/\d{3}\.\d{3}/)
  })
})

describe('createContractPdf', () => {
  const read = (name: string) => new Uint8Array(readFileSync(new URL(`../../server/assets/fonts/gelasio-${name}.ttf`, import.meta.url)))
  const fonts = { regular: read('regular'), bold: read('bold'), italic: read('italic') }
  const create = async (data: ContractData, template = defaultContractTemplate) =>
    PDFDocument.load(await createContractPdf(renderContract(template, data), 'Contrato', fonts))

  it('fits in two pages, like the original', async () => {
    const document = await create(base)
    expect(document.getPageCount()).toBe(2)
    expect(document.getTitle()).toBe('Contrato')
  })

  it('takes long texts, long words and characters the font does not have', async () => {
    const document = await create(withEvent({ title: 'x'.repeat(500), drinks: Array.from({ length: 40 }, () => 'Drink 🍹 Łódź') }), `{{evento}}\n| a | {{drinks}}\n${'Texto longo. '.repeat(1500)}`)
    expect(document.getPageCount()).toBeGreaterThan(3)
  })
})
