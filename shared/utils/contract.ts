import type { ClientData, CompanyData } from '../schemas/client'
import type { EventDetails } from '../types/admin'
import { formatDuration, formatLongDate } from './dates'
import { formatDocument } from './document'
import { formatMoney } from './money'
import { writeMoney, writeNumber } from './numberWords'
import { formatPhone } from './phone'
import { simplifyText } from './texts'

/*
 * The contract template is plain text the user can edit. Everything written in it is visible to them, hence in Portuguese:
 *   # title, ## subtitle, ### section, - item, > party, >> right aligned, | table | row, *bold*
 *   Assinaturas: CONTRATANTE | CONTRATADO
 *   Rodapé: left | right
 *   {{campo}} and {{se condição}}…{{senão}}…{{fim}}, which cannot be nested
 */

export type ContractEvent = Omit<EventDetails, 'id' | 'clientId' | 'costs' | 'contract'>

export interface ContractData {
  event: ContractEvent
  client: ClientData | null
  company: CompanyData
  /** `YYYY-MM-DD`, or `null` to leave a line to fill in by hand. */
  signatureDate: string | null
  /** Instead of the usual city of the company. */
  signatureCity?: string | null
  today: string
}

export interface MissingField {
  label: string
  /** Where the user fills it in. */
  source: 'event' | 'client' | 'company'
  /** Name of the field in the form of that source. */
  field: string
}

export interface ContractRun { text: string, isBold: boolean }

export type ContractBlock =
  | { type: 'title' | 'subtitle' | 'heading' | 'item' | 'party' | 'right' | 'paragraph', runs: ContractRun[] }
  | { type: 'row', cells: ContractRun[][], isHeader: boolean }
  | { type: 'signatures', signatures: { name: string, lines: string[], label: string }[] }

export interface RenderedContract {
  blocks: ContractBlock[]
  /** The page tokens are still in it, because only the PDF knows the pages. */
  footer: { left: string, right: string } | null
  missing: MissingField[]
  /** What is written between braces in the template and means nothing. */
  unknown: string[]
}

/** Returns the value or a blank line, and takes note of what is missing. */
type Need = (value: string | 0 | null | undefined | false, field: MissingField) => string

interface ContractToken {
  token: string
  label: string
  render: (data: ContractData, need: Need) => string
}

/** Largest signed contract that can be attached to an event. */
export const MAX_CONTRACT_BYTES = 10 * 1024 * 1024

const BLANK = '____________________'

export const emptyCompany: CompanyData = { name: null, document: null, address: null, representativeName: null, representativeDocument: null, signatureCity: null }

function fromEvent(label: string, field: keyof ContractEvent): MissingField {
  return { label, source: 'event', field }
}

function fromCompany(label: string, field: keyof CompanyData): MissingField {
  return { label: `${label} (dados da empresa)`, source: 'company', field }
}

function needClient({ client }: ContractData, need: Need, label: string, field: keyof ClientData, value: string | null | undefined | false) {
  return client
    ? need(value, { label: `${label} do cliente`, source: 'client', field })
    : need(null, { label: 'Cliente', source: 'event', field: 'clientId' })
}

function toUpperCase(text: string) {
  return text.toLocaleUpperCase('pt-BR')
}

function count(amount: number, singular: string, plural: string) {
  return `${amount.toLocaleString('pt-BR')} ${amount === 1 ? singular : plural}`
}

/** `60 (sessenta) pessoas` */
function countInWords(amount: number, singular: string, plural: string, gender: 'masculine' | 'feminine') {
  return `${amount.toLocaleString('pt-BR')} (${writeNumber(amount, gender)}) ${amount === 1 ? singular : plural}`
}

/** `01 (um) garçom` */
function countStaff(amount: number, singular: string, plural: string) {
  return `${String(amount).padStart(2, '0')} (${writeNumber(amount)}) ${amount === 1 ? singular : plural}`
}

function writeDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [
    hours && countInWords(hours, 'hora', 'horas', 'feminine'),
    rest && countInWords(rest, 'minuto', 'minutos', 'masculine'),
  ].filter(Boolean).join(' e ')
}

function formatContractTime(time: string) {
  return time.replace(':', 'h')
}

function getEndTime(time: string, durationMinutes: number) {
  const [hours, minutes] = time.split(':').map(Number)
  const end = (hours! * 60 + minutes! + durationMinutes) % (24 * 60)
  return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`
}

/** One o'clock is singular: "Da 01h00 às 05h00", "Das 21h00 à 01h00". */
function isOneOClock(time: string) {
  return time.startsWith('01:')
}

function formatSchedule({ event: { time, durationMinutes } }: ContractData, need: Need) {
  const end = time && durationMinutes ? getEndTime(time, durationMinutes) : null
  const start = need(time && formatContractTime(time), fromEvent('Horário de início', 'time'))
  if (!durationMinutes) need(null, fromEvent('Duração', 'durationMinutes'))
  return `${time && isOneOClock(time) ? 'Da' : 'Das'} ${start} ${end && isOneOClock(end) ? 'à' : 'às'} ${end ? formatContractTime(end) : BLANK}`
}

function formatPlace({ event }: ContractData) {
  const street = [event.venue, event.address].filter(Boolean).join(', ')
  return street && [street, formatCity(event)].filter(Boolean).join(', ')
}

function formatCity({ city, state }: { city: string | null, state: string | null }) {
  return [city, state].filter(Boolean).join('/')
}

export const contractTokenGroups: { title: string, tokens: ContractToken[] }[] = [
  {
    title: 'Cliente',
    tokens: [
      { token: 'cliente', label: 'Nome', render: (data, need) => needClient(data, need, 'Nome', 'name', data.client?.name) },
      { token: 'cliente_maiusculas', label: 'Nome em maiúsculas', render: (data, need) => toUpperCase(needClient(data, need, 'Nome', 'name', data.client?.name)) },
      { token: 'cliente_documento', label: 'CPF ou CNPJ', render: (data, need) => needClient(data, need, data.client?.kind === 'company' ? 'CNPJ' : 'CPF', 'document', data.client?.document && formatDocument(data.client.document)) },
      { token: 'cliente_endereco', label: 'Endereço', render: (data, need) => {
        const address = needClient(data, need, 'Endereço', 'address', data.client?.address)
        return data.client ? [address, formatCity(data.client)].filter(Boolean).join(', ') : address
      } },
      { token: 'cliente_representante', label: 'Representante', render: (data, need) => needClient(data, need, 'Representante legal', 'representativeName', data.client?.representativeName) },
      { token: 'cliente_representante_cpf', label: 'CPF do representante', render: (data, need) => needClient(data, need, 'CPF do representante', 'representativeDocument', data.client?.representativeDocument && formatDocument(data.client.representativeDocument)) },
      { token: 'cliente_telefone', label: 'Telefone', render: (data, need) => needClient(data, need, 'Telefone', 'phone', data.client?.phone && formatPhone(data.client.phone)) },
      { token: 'cliente_email', label: 'E-mail', render: (data, need) => needClient(data, need, 'E-mail', 'email', data.client?.email) },
    ],
  },
  {
    title: 'Evento',
    tokens: [
      { token: 'evento', label: 'Título', render: ({ event }, need) => need(event.title, fromEvent('Título', 'title')) },
      { token: 'data_evento', label: 'Data', render: ({ event }, need) => need(event.date && formatLongDate(event.date), fromEvent('Data', 'date')) },
      { token: 'horario', label: 'Horário de início e fim', render: formatSchedule },
      { token: 'duracao', label: 'Duração', render: ({ event }, need) => need(event.durationMinutes && formatDuration(event.durationMinutes), fromEvent('Duração', 'durationMinutes')) },
      { token: 'duracao_extenso', label: 'Duração por extenso', render: ({ event }, need) => need(event.durationMinutes && writeDuration(event.durationMinutes), fromEvent('Duração', 'durationMinutes')) },
      { token: 'local_evento', label: 'Local e endereço', render: (data, need) => need(formatPlace(data), fromEvent('Local ou endereço', 'venue')) },
      { token: 'pessoas', label: 'Pessoas', render: ({ event }, need) => need(event.guestCount && count(event.guestCount, 'pessoa', 'pessoas'), fromEvent('Quantidade de pessoas', 'guestCount')) },
      { token: 'pessoas_extenso', label: 'Pessoas por extenso', render: ({ event }, need) => need(event.guestCount && countInWords(event.guestCount, 'pessoa', 'pessoas', 'feminine'), fromEvent('Quantidade de pessoas', 'guestCount')) },
      { token: 'convidados', label: 'Convidados', render: ({ event }, need) => need(event.guestCount && count(event.guestCount, 'convidado', 'convidados'), fromEvent('Quantidade de pessoas', 'guestCount')) },
    ],
  },
  {
    title: 'Serviço e valor',
    tokens: [
      { token: 'drinks', label: 'Drinks', render: ({ event }, need) => need(new Intl.ListFormat('pt-BR').format(event.drinks), fromEvent('Drinks', 'drinks')) },
      { token: 'barmen', label: 'Barmen', render: ({ event }, need) => need(event.bartenderCount && countStaff(event.bartenderCount, 'barmen', 'barmen'), fromEvent('Barmen', 'bartenderCount')) },
      { token: 'garcons', label: 'Garçons', render: ({ event }, need) => need(event.waiterCount && countStaff(event.waiterCount, 'garçom', 'garçons'), fromEvent('Garçons', 'waiterCount')) },
      { token: 'valor', label: 'Valor', render: ({ event }, need) => need(event.grossAmountCents !== null && formatMoney(event.grossAmountCents), fromEvent('Valor bruto', 'grossAmountCents')) },
      { token: 'valor_extenso', label: 'Valor por extenso', render: ({ event }, need) => need(event.grossAmountCents !== null && writeMoney(event.grossAmountCents), fromEvent('Valor bruto', 'grossAmountCents')) },
      // The sentence of the template already ends with a period.
      { token: 'pagamento', label: 'Forma de pagamento', render: ({ event }, need) => need(event.paymentTerms?.replace(/\s+/g, ' ').replace(/[.\s]+$/, ''), fromEvent('Forma de pagamento', 'paymentTerms')) },
    ],
  },
  {
    title: 'Sua empresa e assinatura',
    tokens: [
      { token: 'empresa', label: 'Nome', render: ({ company }, need) => need(company.name, fromCompany('Razão social', 'name')) },
      { token: 'empresa_maiusculas', label: 'Nome em maiúsculas', render: ({ company }, need) => toUpperCase(need(company.name, fromCompany('Razão social', 'name'))) },
      { token: 'empresa_documento', label: 'CNPJ', render: ({ company }, need) => need(company.document && formatDocument(company.document), fromCompany('CNPJ', 'document')) },
      { token: 'empresa_endereco', label: 'Endereço', render: ({ company }, need) => need(company.address, fromCompany('Endereço', 'address')) },
      { token: 'empresa_representante', label: 'Representante', render: ({ company }, need) => need(company.representativeName, fromCompany('Representante legal', 'representativeName')) },
      { token: 'empresa_representante_cpf', label: 'CPF do representante', render: ({ company }, need) => need(company.representativeDocument && formatDocument(company.representativeDocument), fromCompany('CPF do representante', 'representativeDocument')) },
      { token: 'cidade_assinatura', label: 'Cidade da assinatura', render: ({ company, signatureCity }, need) => need(signatureCity || company.signatureCity, fromCompany('Cidade da assinatura', 'signatureCity')) },
      { token: 'data_assinatura', label: 'Data da assinatura', render: ({ signatureDate, today }) => signatureDate ? formatLongDate(signatureDate) : `_____ de ${BLANK} de ${today.slice(0, 4)}` },
    ],
  },
]

const tokens = new Map(contractTokenGroups.flatMap(group => group.tokens).map(item => [item.token, item]))

/** Known only when the PDF is made, and used in the footer. */
const PAGE_TOKENS = ['pagina', 'paginas']

/** What can follow "se" in the template. */
export const contractConditions: { name: string, label: string, isTrue: (data: ContractData) => boolean }[] = [
  { name: 'chopp', label: 'Só com chopp', isTrue: ({ event }) => event.hasDraftBeer },
  { name: 'garçom', label: 'Só com garçom', isTrue: ({ event }) => !!event.waiterCount },
  { name: 'um garçom', label: 'Só com um garçom', isTrue: ({ event }) => event.waiterCount === 1 },
  { name: 'vários garçons', label: 'Só com dois ou mais garçons', isTrue: ({ event }) => (event.waiterCount ?? 0) > 1 },
  { name: 'uma pessoa na equipe', label: 'Só com uma pessoa na equipe', isTrue: ({ event }) => (event.bartenderCount ?? 0) + (event.waiterCount ?? 0) === 1 },
  // Without a client yet, the contract is written as for a company.
  { name: 'cliente empresa', label: 'Só para cliente empresa', isTrue: ({ client }) => client?.kind !== 'person' },
  { name: 'cliente pessoa física', label: 'Só para cliente pessoa física', isTrue: ({ client }) => client?.kind === 'person' },
]

/** Accents and capitals do not matter in what the user writes between braces. */
function simplifyName(text: string) {
  return simplifyText(text).replace(/\s+/g, ' ')
}

const conditions = new Map(contractConditions.map(condition => [simplifyName(condition.name), condition]))

const CONDITIONAL = /\{\{\s*se\s+([^{}]+)\}\}([\s\S]*?)(?:\{\{\s*sen[aã]o\s*\}\}([\s\S]*?))?\{\{\s*fim\s*\}\}/gi

const markers: [RegExp, 'title' | 'subtitle' | 'heading' | 'item' | 'party' | 'right'][] = [
  [/^###\s*/, 'heading'],
  [/^##\s*/, 'subtitle'],
  [/^#\s*/, 'title'],
  [/^>>\s*/, 'right'],
  [/^>\s*/, 'party'],
  [/^[-•]\s+/, 'item'],
]

export function renderContract(template: string, data: ContractData): RenderedContract {
  const missing = new Map<string, MissingField>()
  const unknown = new Set<string>()
  const { client, event } = data

  const need: Need = (value, field) => {
    if (value) return value
    missing.set(`${field.source}.${field.field}`, field)
    return BLANK
  }

  function chooseText(match: string, names: string, text: string, otherwise = '') {
    const parts = names.normalize('NFC').split(/\s+e\s+/i).map(name => conditions.get(simplifyName(name)))
    if (parts.some(condition => !condition)) {
      unknown.add(match.slice(0, match.indexOf('}}') + 2))
      return text
    }
    return parts.every(condition => condition!.isTrue(data)) ? text : otherwise
  }

  function fill(text: string) {
    return text.replace(/\{\{([^{}]*)\}\}/g, (match, name: string) => {
      const token = simplifyName(name).replaceAll(' ', '_')
      if (PAGE_TOKENS.includes(token)) return `{{${token}}}`
      const item = tokens.get(token)
      if (item) return item.render(data, need)
      unknown.add(match)
      return match
    })
  }

  // The marks are read before the values come in, so nothing typed in a form can change the layout.
  function toRuns(text: string): ContractRun[] {
    return text.split(/(\*[^*]+\*)/).filter(Boolean).map((part) => {
      const isBold = /^\*[^*]+\*$/.test(part)
      return { text: fill(isBold ? part.slice(1, -1) : part), isBold }
    })
  }

  function createSignatures(labels: string[]): ContractBlock {
    const token = (name: string) => fill(`{{${name}}}`)
    const representative = (prefix: string) => `Rep. Legal: ${token(`${prefix}_representante`)} (CPF: ${token(`${prefix}_representante_cpf`)})`
    return {
      type: 'signatures',
      signatures: [
        {
          name: token('cliente_maiusculas'),
          lines: client?.kind === 'person'
            ? [`CPF: ${token('cliente_documento')}`]
            : [`CNPJ: ${token('cliente_documento')}`, representative('cliente')],
          label: labels[0] ?? '',
        },
        { name: token('empresa_maiusculas'), lines: [`CNPJ: ${token('empresa_documento')}`, representative('empresa')], label: labels[1] ?? '' },
      ],
    }
  }

  // Whoever serves the draft beer is part of what the contract says about it.
  if (event.hasDraftBeer && event.waiterCount === null && /\{\{\s*se[^{}]*gar[cç]/i.test(template)) need(null, fromEvent('Garçons (use 0 se não houver)', 'waiterCount'))

  const blocks: ContractBlock[] = []
  let footer: RenderedContract['footer'] = null

  for (const line of template.replace(/\r\n?/g, '\n').replace(CONDITIONAL, chooseText).split('\n').map(item => item.trim())) {
    if (!line) continue
    const special = /^(assinaturas|rodap[eé])\s*:\s*(.*)$/i.exec(line)
    if (special) {
      const parts = special[2]!.split('|').map(part => part.trim())
      if (/^a/i.test(special[1]!)) blocks.push(createSignatures(parts))
      else footer = { left: fill(parts[0] ?? ''), right: fill(parts[1] ?? '') }
      continue
    }
    if (line.startsWith('|')) {
      const cells = line.replace(/^\||\|$/g, '').split('|').map(cell => toRuns(cell.trim()))
      blocks.push({ type: 'row', cells, isHeader: blocks.at(-1)?.type !== 'row' })
      continue
    }
    const marker = markers.find(([pattern]) => pattern.test(line))
    blocks.push({ type: marker?.[1] ?? 'paragraph', runs: toRuns(marker ? line.replace(marker[0], '') : line) })
  }
  return { blocks, footer, missing: [...missing.values()], unknown: [...unknown] }
}

export function fillPages(text: string, page: number, pageCount: number): string {
  return text.replaceAll('{{pagina}}', String(page)).replaceAll('{{paginas}}', String(pageCount))
}
