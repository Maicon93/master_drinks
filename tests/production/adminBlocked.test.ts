import type { ProductionServer } from './productionServer'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startProduction } from './productionServer'

/* Runs the production build in the real Workers runtime, on this computer and with an empty database. */

const id = '00000000-0000-4000-8000-000000000000'
let server: ProductionServer
let url: string

beforeAll(async () => {
  server = await startProduction(8799)
  url = server.url
})

afterAll(() => server?.stop())

describe('production build', () => {
  it('serves the landing page without anything from the admin', async () => {
    const html = await (await fetch(url)).text()
    expect(html).toContain('lang="pt-BR"')
    expect(html).not.toMatch(/quasar|admin/i)

    const files = [...html.matchAll(/\/_nuxt\/[\w.-]+\.(?:js|css)/g)].map(match => match[0])
    expect(files.length).toBeGreaterThan(0)
    for (const file of new Set(files)) {
      expect(await (await fetch(url + file)).text(), file).not.toMatch(/\.q-btn|QBtn|Quasar/)
    }
  })

  it.each([
    '/admin', '/admin/', '/ADMIN', '//admin', '/admin/events', '/admin/events/new', '/admin/contract-template',
    '/admin/clients', '/api/admin/clients', `/api/admin/clients/${id}`, '/api/admin/company',
    '/admin/beverages', '/admin/packages', '/admin/site',
    '/api/admin/beverages', '/api/admin/plans', '/api/admin/drinks', '/api/admin/gallery', '/api/admin/event-types', '/api/admin/site',
    '/api/admin/dashboard', '/api/admin/events', '/API/admin/events', '/api//admin/events', '/api/admin/contract-template',
    `/api/admin/events/${id}`, `/api/admin/events/${id}/contract`, `/api/admin/events/${id}/contract-draft`,
  ])('blocks %s', async (path) => {
    const response = await fetch(url + path, { redirect: 'manual' })
    expect([403, 404]).toContain(response.status)
  })

  it('really blocks the main routes, instead of not finding them', async () => {
    for (const path of ['/admin', '/api/admin/events', '/api/admin/clients', '/api/admin/company', `/api/admin/events/${id}/contract-draft`]) {
      expect((await fetch(url + path)).status).toBe(403)
    }
  })

  it.each([['POST', '/api/admin/events'], ['PUT', `/api/admin/events/${id}`], ['DELETE', `/api/admin/events/${id}`], ['PUT', `/api/admin/events/${id}/contract`], ['PUT', '/api/admin/contract-template'],
    ['POST', '/api/admin/clients'], ['PUT', `/api/admin/clients/${id}`], ['DELETE', `/api/admin/clients/${id}`], ['PUT', '/api/admin/company'],
    ['POST', '/api/admin/images'], ['POST', '/api/admin/beverages'], ['DELETE', `/api/admin/beverages/${id}`], ['PUT', `/api/admin/plans/${id}`], ['PUT', '/api/admin/site/hero']])('blocks %s %s', async (method, path) => {
    const response = await fetch(url + path, { method, headers: { 'content-type': 'application/json', 'origin': url }, body: '{"title":"x","date":"2027-01-01"}' })
    expect(response.status).toBe(403)
  })
})
