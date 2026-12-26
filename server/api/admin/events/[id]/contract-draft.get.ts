import type { ContractFonts } from '../../../../utils/contractPdf'
import { z } from 'zod'
import { optionalText } from '#shared/schemas/common'
import { renderContract } from '#shared/utils/contract'
import { getToday, isValidDate } from '#shared/utils/dates'

const querySchema = z.object({
  signatureDate: z.string().refine(isValidDate, 'Informe uma data válida.').optional(),
  signatureCity: optionalText(120),
})

async function readFonts(): Promise<ContractFonts> {
  const storage = useStorage('assets:server')
  const read = async (name: string) => new Uint8Array(await storage.getItemRaw<ArrayBuffer>(`fonts/gelasio-${name}.ttf`) ?? [])
  const [regular, bold, italic] = await Promise.all([read('regular'), read('bold'), read('italic')])
  return { regular, bold, italic }
}

/** The contract template filled in with the event, as a PDF to print or sign. */
export default defineAdminHandler(async (event) => {
  const { signatureDate = null, signatureCity } = getValidQuery(event, querySchema)
  const { clientId, ...details } = await readEventDetails(event, getValidId(event))
  const [client, company, template, fonts] = await Promise.all([
    clientId ? findClient(event, clientId) : null,
    readCompany(event),
    readContractTemplate(event),
    readFonts(),
  ])
  const contract = renderContract(template.text, { event: details, client, company, signatureDate, signatureCity, today: getToday() })
  const title = `Contrato - ${details.title}`
  return sendPdf(event, await createContractPdf(contract, title, fonts), `${title}.pdf`)
})
