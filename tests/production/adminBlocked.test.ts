import type { ProductionServer } from './productionServer'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startProduction } from './productionServer'

/* Nobody has a session here. Runs the production build in the real Workers runtime, on this computer and with made-up data. */

const id = '00000000-0000-4000-8000-000000000000'
let server: ProductionServer
let url: string

beforeAll(async () => {
  server = await startProduction(8799, { isFilled: true })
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
    '/admin/clients', '/admin/beverages', '/admin/packages', '/admin/site', '/admin/account', '/admin/events?event=new&date=2030-01-01',
  ])('sends %s to the login', async (path) => {
    const response = await fetch(url + path, { redirect: 'manual' })
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe(`/admin/login?next=${encodeURIComponent(path.replace('//', '/'))}`)
    expect(response.headers.get('cache-control')).toContain('no-store')
  })

  it('opens the login with a slash at the end too', async () => {
    expect((await fetch(`${url}/admin/login/`, { redirect: 'manual' })).status).toBe(200)
  })

  it('serves a login page that no other site can embed', async () => {
    const response = await fetch(`${url}/admin/login`)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-security-policy')).toBe('frame-ancestors \'none\'')
  })

  it.each([
    '/api/admin/clients', `/api/admin/clients/${id}`, '/api/admin/company', '/api/admin/account',
    '/api/admin/beverages', '/api/admin/plans', '/api/admin/drinks', '/api/admin/gallery', '/api/admin/event-types', '/api/admin/site',
    '/api/admin/dashboard', '/api/admin/events', '/API/admin/events', '/api//admin/events', '/api/%61dmin/events', '/api/admin/contract-template',
    `/api/admin/events/${id}`, `/api/admin/events/${id}/contract`, `/api/admin/events/${id}/contract-draft`,
  ])('refuses %s', async (path) => {
    const response = await fetch(url + path, { redirect: 'manual' })
    expect(response.status).toBe(401)
    expect(await response.text()).not.toMatch(/"(id|title|name|email)"/)
  })

  it('refuses made-up sessions', async () => {
    for (const cookie of ['__Host-session=', '__Host-session=made-up', 'master-drinks-session=made-up', `__Host-session=${'a'.repeat(5000)}`]) {
      expect((await fetch(`${url}/api/admin/events`, { headers: { cookie } })).status).toBe(401)
    }
  })

  it.each([
    ['POST', '/api/admin/events'], ['PUT', `/api/admin/events/${id}`], ['DELETE', `/api/admin/events/${id}`],
    ['PUT', `/api/admin/events/${id}/contract`], ['PUT', '/api/admin/contract-template'],
    ['POST', '/api/admin/clients'], ['PUT', `/api/admin/clients/${id}`], ['DELETE', `/api/admin/clients/${id}`], ['PUT', '/api/admin/company'],
    ['POST', '/api/admin/images'], ['POST', '/api/admin/beverages'], ['DELETE', `/api/admin/beverages/${id}`], ['PUT', `/api/admin/plans/${id}`], ['PUT', '/api/admin/site/hero'],
    ['PUT', '/api/admin/password'], ['POST', '/api/admin/logout'], ['POST', '/api/admin/logout-everywhere'],
  ])('refuses %s %s', async (method, path) => {
    const send = (origin: Record<string, string>) => fetch(url + path, { method, headers: { 'content-type': 'application/json', ...origin }, body: '{"title":"x","date":"2027-01-01"}' })
    expect((await send({ origin: url })).status).toBe(401)
    expect((await send({})).status).toBe(403)
  })
})
