import type { LandingContent } from '../../shared/types/content'
import type { ProductionServer } from './productionServer'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildLanding } from '../../server/utils/landing'
import { defaultContent } from '../../server/content/defaultContent'
import { sampleLikes } from '../../app/utils/sampleLikes'
import { startProduction } from './productionServer'

/* The landing page of the production build, with a filled database and with none at all. */

let filled: ProductionServer
let empty: ProductionServer

beforeAll(async () => {
  [filled, empty] = await Promise.all([startProduction(8797, { isFilled: true }), startProduction(8796)])
})

afterAll(() => {
  filled?.stop()
  empty?.stop()
})

function setVersion(version: string) {
  filled.runSql(`insert into settings (key, value, updated_at) values ('site.version', '"${version}"', 0) on conflict (key) do update set value = excluded.value`)
}

describe('landing page', () => {
  it('shows the stored content, which starts equal to the default one', async () => {
    const content: LandingContent = await (await fetch(`${filled.url}/api/landing`)).json()
    expect(content).toEqual(buildLanding(defaultContent))
  })

  it('comes complete from the server', async () => {
    const html = await (await fetch(filled.url)).text()
    for (const text of ['Coquetelaria para o seu evento', 'Caipirinha Tradicional', 'Nossas histórias', 'Casamento', 'R$ 2.500', 'Monte o seu', 'Desenvolvido por Maicon Ramos']) {
      expect(html).toContain(text)
    }
    expect(html).toContain('<meta name="description" content="Bar de drinks')
  })

  it('has every image it asks for', async () => {
    const html = await (await fetch(filled.url)).text()
    const paths = new Set([...html.matchAll(/\/_ipx\/[^"\s\\]+/g)].map(match => match[0].replaceAll('&amp;', '&').replaceAll('\\u002F', '/')))
    expect(paths.size).toBeGreaterThan(200)
    const responses = await Promise.all([...paths].map(async path => [path, (await fetch(filled.url + path)).status]))
    expect(responses.filter(([, status]) => status !== 200)).toEqual([])
  })

  it('is cached until the content gets a new version', async () => {
    setVersion('one')
    await fetch(filled.url)
    await expect.poll(async () => (await fetch(filled.url)).headers.get('x-landing-cache')).toBe('hit')

    filled.runSql('update plans set name = \'Clássico Novo\' where name = \'Clássico\'')
    expect(await (await fetch(filled.url)).text()).not.toContain('Clássico Novo')
    setVersion('two')
    const response = await fetch(filled.url)
    expect(response.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate')
    expect(await response.text()).toContain('Clássico Novo')
  })

  it('never keeps the address of a visitor', async () => {
    setVersion('campaign')
    expect(await (await fetch(`${filled.url}/?utm_source=teste`)).text()).toContain('utm_source=teste')
    const response = await fetch(filled.url)
    expect(response.headers.get('x-landing-cache')).toBeNull()
    expect(await response.text()).not.toContain('utm_source')
    await expect.poll(async () => (await fetch(`${filled.url}/?utm_source=outro`)).headers.get('x-landing-cache')).toBe('hit')
  })

  it('escapes the stored texts', async () => {
    filled.runSql('update drinks set name = \'<script>alert(1)</script>\' where name = \'Negroni\'')
    setVersion('three')
    const html = await (await fetch(filled.url)).text()
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script>alert(1)')
  })

  it('shows the default content, without caching it, when the database fails', async () => {
    const response = await fetch(empty.url)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-landing-cache')).toBeNull()
    expect(await response.text()).toContain('Coquetelaria para o seu evento')
  })

  it('never sends the made-up likes', async () => {
    const html = await (await fetch(filled.url)).text()
    expect(html).toContain('Curtir foto, 0 curtidas')
    const files = new Set([...html.matchAll(/\/_nuxt\/[\w.-]+\.js/g)].map(match => match[0]))
    for (const file of files) {
      expect(await (await fetch(filled.url + file)).text(), file).not.toContain(`"events-team-behind-bar":${sampleLikes['events-team-behind-bar']}`)
    }
  })

  it('serves only uploaded images from the media route', async () => {
    for (const path of ['/media/x/640', '/media/00000000-0000-4000-8000-000000000000/640', '/media/..%2Fdocuments/640', '/media/00000000-0000-4000-8000-000000000000/..%2F..']) {
      expect([400, 404, 422]).toContain((await fetch(filled.url + path)).status)
    }
  })
})
