import type { H3Event } from 'h3'
import type { CompanyData } from '#shared/schemas/client'
import { emptyCompany } from '#shared/utils/contract'

const KEY = 'company'

/** Identification of the company for the contracts. It exists only in the database, never in the code. */
export async function readCompany(event: H3Event): Promise<CompanyData> {
  return { ...emptyCompany, ...await readSetting<CompanyData>(event, KEY) }
}

export async function writeCompany(event: H3Event, value: CompanyData) {
  await writeSetting(event, KEY, value)
}
