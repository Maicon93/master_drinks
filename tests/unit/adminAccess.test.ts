import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isLocalRequest } from '../../server/utils/localRequest'

const get = { method: 'GET', host: 'localhost:3000', origin: undefined, fetchSite: undefined, address: '127.0.0.1' }

describe('isLocalRequest', () => {
  it('accepts pages opened on this computer', () => {
    for (const host of ['localhost', 'localhost:3000', '127.0.0.1:3000', '[::1]:3000']) expect(isLocalRequest({ ...get, host })).toBe(true)
    expect(isLocalRequest({ ...get, method: 'POST', origin: 'http://localhost:3000', fetchSite: 'same-origin' })).toBe(true)
  })

  it('refuses other devices, whatever the host they write', () => {
    for (const address of [undefined, '', '192.168.0.20', '127.0.0.1, 192.168.0.20', '::ffff:192.168.0.20']) {
      expect(isLocalRequest({ ...get, address })).toBe(false)
    }
    expect(isLocalRequest({ ...get, address: '::1' })).toBe(true)
  })

  it('refuses other hosts', () => {
    for (const host of [undefined, '', 'example.com', 'localhost.example.com', '192.168.0.10:3000', 'user@localhost@example.com']) {
      expect(isLocalRequest({ ...get, host })).toBe(false)
    }
  })

  it('refuses changes sent by other sites', () => {
    const post = { ...get, method: 'POST' }
    expect(isLocalRequest({ ...post, origin: 'https://example.com' })).toBe(false)
    expect(isLocalRequest({ ...post, origin: 'http://localhost:9999' })).toBe(false)
    expect(isLocalRequest({ ...post, origin: 'null' })).toBe(false)
    expect(isLocalRequest({ ...post, fetchSite: 'cross-site' })).toBe(false)
  })
})

describe('server routes', () => {
  const root = join(import.meta.dirname, '../../server')
  /** Open to everyone. They may only return what the landing page shows. */
  const publicRoutes = ['api/landing.get.ts', 'routes/media/[id]/[width].get.ts']
  const routes = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(path => /^(api|routes)\/.*\.ts$/.test(path))

  it('finds the routes', () => expect(routes.length).toBeGreaterThan(8))

  it.each(publicRoutes)('%s stays away from private data', (path) => {
    expect(routes).toContain(path)
    const code = readFileSync(join(root, path), 'utf8')
    expect(code).not.toMatch(/DOCUMENTS|events|eventCosts/)
  })

  it.each(routes.filter(path => !publicRoutes.includes(path)))('%s checks access', (path) => {
    expect(path).toMatch(/^api\/admin\//)
    const code = readFileSync(join(root, path), 'utf8')
    expect(code).toContain('export default defineAdminHandler(')
    expect(code).not.toContain('defineEventHandler')
  })
})
