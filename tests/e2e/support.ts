import type { Locator, Page } from '@playwright/test'
import { test as base, expect } from '@playwright/test'
import { extractText } from 'unpdf'
import { BASE_URL } from './server'

export { expect }

/** Well-known test numbers. Never use the ones of a real person or company. */
export const TEST_CPF = '529.982.247-25'
export const TEST_CNPJ = '11.222.333/0001-81'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

interface Fixtures {
  /** Calls the admin API. Fails the test if the answer is an error. */
  api: <Result = { id: string }>(method: Method, path: string, data?: unknown) => Promise<Result>
  /** Beginning of the name of everything this test creates. */
  tag: string
  isPhone: boolean
  /** Errors that the browser writes for an answer the test provokes on purpose. */
  allowedErrors: RegExp[]
  guard: void
}

let testCount = 0

export const test = base.extend<Fixtures>({
  /** No test may leave this computer, and none may cause an error in the page. */
  guard: [async ({ context, allowedErrors }, use) => {
    const errors: string[] = []
    const leaks: string[] = []
    await context.route(url => url.protocol.startsWith('http') && url.origin !== BASE_URL, (route) => {
      leaks.push(route.request().url())
      return route.abort()
    })
    context.on('weberror', error => errors.push(error.error().message))
    context.on('console', (message) => {
      if (message.type() === 'error' || message.text().includes('[Vue warn]')) errors.push(message.text())
    })
    await use()
    expect(leaks, 'requests to other sites').toEqual([])
    expect(errors.filter(error => !allowedErrors.some(allowed => allowed.test(error))), 'errors in the page').toEqual([])
  }, { auto: true }],

  allowedErrors: async ({}, use) => {
    await use([])
  },

  api: async ({ request }, use) => {
    await use(async (method, path, data) => {
      const response = await request.fetch(`/api/admin/${path}`, { method, data, headers: { origin: BASE_URL } })
      expect(response.ok(), `${method} ${path}: ${response.status()} ${response.ok() ? '' : await response.text()}`).toBe(true)
      return response.status() === 204 ? undefined : await response.json()
    })
  },

  tag: async ({}, use) => {
    await use(`Teste ${++testCount}-${Date.now().toString(36)}`)
  },

  isPhone: async ({ isMobile }, use) => {
    await use(!!isMobile)
  },
})

/** The form on top, since one can open over another. */
export function getPanel(page: Page): Locator {
  return page.locator('.side-panel').last()
}

export async function expectPanels(page: Page, count: number) {
  await expect(page.locator('.side-panel')).toHaveCount(count)
}

export function getField(scope: Locator, name: string): Locator {
  return scope.locator(`[data-field="${name}"]`).locator('input, textarea').first()
}

export async function save(page: Page) {
  await getPanel(page).getByRole('button', { name: 'Salvar', exact: true }).click()
}

/** Types in a field that suggests options. Phones open it in a dialog with a field of its own. */
export async function search(page: Page, field: Locator, text: string) {
  await field.locator('xpath=ancestor::*[contains(@class, "q-field__control ")][1]').click()
  await expect(page.locator('input:focus')).toBeVisible()
  await page.keyboard.type(text)
}

export async function choose(page: Page, field: Locator, text: string, option = text) {
  await search(page, field, text)
  await page.getByRole('option', { name: option }).first().click()
}

export function readMessage(href: string | null) {
  const url = new URL(href ?? '')
  return { number: url.origin === 'https://wa.me' ? url.pathname.slice(1) : null, text: url.searchParams.get('text') }
}

export async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
}

/** Text of a PDF, with a single space between words. */
export async function readPdf(data: Buffer): Promise<string> {
  const { text } = await extractText(new Uint8Array(data), { mergePages: true })
  return text.replace(/\s+/g, ' ')
}

/** Ignores spaces, which a PDF does not always keep. */
export function squeeze(text: string) {
  return text.replace(/\s+/g, '')
}
