import type { H3Event } from 'h3'

const KEY = 'contract-template'

export async function readContractTemplate(event: H3Event): Promise<{ text: string }> {
  return await readSetting<{ text: string }>(event, KEY) ?? { text: defaultContractTemplate }
}

export async function writeContractTemplate(event: H3Event, value: { text: string }) {
  await writeSetting(event, KEY, value)
}
