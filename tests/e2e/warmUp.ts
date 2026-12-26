import { chromium } from '@playwright/test'
import { BASE_URL } from './server'

const pages = ['/', '/admin', '/admin/events?event=new', '/admin/clients?edit=new', '/admin/contract-template', '/admin/beverages?edit=new', '/admin/packages', '/admin/site?tab=drinks&edit=new']

/** Opens every page once: the first visit compiles it, which is too slow for the time limits of a test. */
export default async function warmUp() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ baseURL: BASE_URL })
  for (const path of pages) await page.goto(path, { waitUntil: 'networkidle', timeout: 90_000 })
  await browser.close()
}
