import { chromium } from '@playwright/test'
import { BASE_URL, mainUser, SIGNED_IN_STATE } from './server'

const pages = ['/', '/admin', '/admin/account', '/admin/events?event=new', '/admin/clients?edit=new', '/admin/contract-template', '/admin/beverages?edit=new', '/admin/packages', '/admin/site?tab=drinks&edit=new']

/** Signs in for the other tests and opens every page once: the first visit compiles it, which is too slow for the time limits of a test. */
export default async function warmUp() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ baseURL: BASE_URL })
  await page.goto('/admin/login', { waitUntil: 'networkidle', timeout: 90_000 })
  const response = await page.request.post('/api/admin/login', { data: mainUser, headers: { origin: BASE_URL } })
  if (!response.ok()) throw new Error(`The test user could not sign in: ${response.status()}`)
  await page.context().storageState({ path: SIGNED_IN_STATE })
  for (const path of pages) await page.goto(path, { waitUntil: 'networkidle', timeout: 90_000 })
  await browser.close()
}
