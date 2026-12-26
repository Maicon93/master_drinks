import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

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
    expect(code.includes('isPublic'), 'only the login works without a session').toBe(path === 'api/admin/login.post.ts')
  })
})
