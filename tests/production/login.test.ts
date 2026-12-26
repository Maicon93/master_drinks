import type { ProductionServer } from './productionServer'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createUser as createAccount, resetPassword } from '../../scripts/userAccounts'
import { startProduction } from './productionServer'

/* The login of the production build. Each test has its own user and pretends to be in its own network. */

const PASSWORD = 'abc123'
const NEW_PASSWORD = 'def456'
const DAY = 24 * 60 * 60 * 1000
let server: ProductionServer
let count = 0

beforeAll(async () => {
  server = await startProduction(8798, { isFilled: true })
})

afterAll(() => server?.stop())

/** A browser: keeps the cookies and says where its requests come from. */
class Browser {
  cookies = new Map<string, string>()
  setCookies: string[] = []

  constructor(public network = `203.0.113.${++count}`) {}

  async request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const response = await fetch(server.url + path, {
      method,
      redirect: 'manual',
      headers: {
        'cookie': [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        'cf-connecting-ip': this.network,
        ...(method !== 'GET' && { 'origin': server.url, 'content-type': 'application/json' }),
        ...headers,
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    })
    this.setCookies = response.headers.getSetCookie()
    for (const cookie of this.setCookies) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie)!
      if (value) this.cookies.set(name!, value)
      else this.cookies.delete(name!)
    }
    return response
  }

  async login(email: string, password = PASSWORD) {
    return (await this.request('POST', '/api/admin/login', { email, password })).status
  }

  /** Status of a route that needs a session. */
  async open(path = '/api/admin/events') {
    return (await this.request('GET', path)).status
  }
}

async function createUser() {
  const email = `user-${++count}@example.com`
  expect(await createAccount(server.target, email, PASSWORD)).toBe(true)
  return email
}

async function signIn(email: string) {
  const browser = new Browser()
  expect(await browser.login(email)).toBe(204)
  return browser
}

describe('login', () => {
  it('opens pages, data and contracts only with a session', async () => {
    const email = await createUser()
    const browser = new Browser()
    expect(await browser.open()).toBe(401)
    expect(await browser.login(email.toUpperCase())).toBe(204)
    expect(await browser.open()).toBe(200)
    expect(await browser.open('/admin/events')).toBe(200)
    expect(await (await browser.request('GET', '/api/admin/account')).json()).toEqual({ email })

    const { id } = await (await browser.request('POST', '/api/admin/events', { title: 'Evento de teste', date: '2030-01-01' })).json() as { id: string }
    const pdf = await browser.request('GET', `/api/admin/events/${id}/contract-draft`)
    expect([pdf.status, pdf.headers.get('content-type'), pdf.headers.get('cache-control')]).toEqual([200, 'application/pdf', 'private, no-store'])
    expect(await new Browser().open(`/api/admin/events/${id}/contract-draft`)).toBe(401)
  })

  it('protects the cookie and stores only the hash of the code', async () => {
    const browser = await signIn(await createUser())
    expect(browser.setCookies).toHaveLength(1)
    const [cookie] = browser.setCookies
    expect(cookie).toMatch(/^__Host-session=[\w-]{43};/)
    for (const attribute of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax', `Max-Age=${30 * DAY / 1000}`]) expect(cookie!.split('; ')).toContain(attribute)
    expect(cookie).not.toContain('Domain')

    const stored = JSON.stringify([server.runSql('select * from sessions'), server.runSql('select * from users'), server.runSql('select * from login_attempts')])
    expect(stored).toContain('$scrypt$ln=14,r=8,p=5$')
    for (const secret of [...browser.cookies.values(), PASSWORD]) expect(stored).not.toContain(secret)
  })

  it('answers the same for an unknown e-mail and a wrong password, in a similar time', async () => {
    const email = await createUser()
    const answers = new Set<string>()
    // One after the other, and only the fastest of each, because the rest measures how busy this computer is.
    const fastest = { [email]: Infinity, 'nobody@example.com': Infinity }
    for (let round = 0; round < 10; round++) {
      for (const address of Object.keys(fastest)) {
        const start = performance.now()
        const response = await new Browser().request('POST', '/api/admin/login', { email: address, password: 'wrong!' })
        fastest[address] = Math.min(fastest[address]!, performance.now() - start)
        answers.add(`${response.status} ${(await response.json() as { message: string }).message}`)
      }
    }
    expect([...answers]).toEqual(['401 E-mail ou senha incorretos.'])
    const ratio = fastest['nobody@example.com']! / fastest[email]!
    expect(ratio).toBeGreaterThan(0.6)
    expect(ratio).toBeLessThan(1.6)
  })

  it('blocks for a while after 5 wrong passwords, only where they came from', async () => {
    const email = await createUser()
    const attacker = new Browser()
    for (let attempt = 0; attempt < 5; attempt++) expect(await attacker.login(email, 'wrong!')).toBe(401)
    const response = await attacker.request('POST', '/api/admin/login', { email, password: PASSWORD })
    expect(response.status).toBe(429)
    expect((await response.json() as { message: string }).message).toBe('Muitas tentativas. Espere 15 minutos e tente de novo.')
    expect(await new Browser().login(email)).toBe(204)

    // Insisting does not extend the block.
    const getEnd = () => server.runSql('select expires_at from login_attempts where count > 5')
    const end = getEnd()
    expect(end).toHaveLength(1)
    expect(await attacker.login(email)).toBe(429)
    expect(getEnd()).toEqual(end)
    server.runSql('update login_attempts set expires_at = 1')
    expect(await attacker.login(email)).toBe(204)
  })

  it('forgets the wrong passwords after a right one', async () => {
    const email = await createUser()
    const browser = new Browser()
    for (let round = 0; round < 2; round++) {
      for (let attempt = 0; attempt < 4; attempt++) expect(await browser.login(email, 'wrong!')).toBe(401)
      expect(await browser.login(email)).toBe(204)
    }
  })

  it('counts many attempts made at the same moment', async () => {
    const email = await createUser()
    const attacker = new Browser()
    const statuses = await Promise.all(Array.from({ length: 20 }, () => attacker.login(email, 'wrong!')))
    expect(statuses.filter(status => status === 401)).toHaveLength(5)
    expect(statuses.filter(status => status === 429)).toHaveLength(15)
  })

  it('refuses changes from other sites, even with a session', async () => {
    const browser = await signIn(await createUser())
    const event = { title: 'Evento de teste', date: '2030-01-01' }
    for (const headers of [{ origin: 'https://example.com' }, { origin: 'null' }, { origin: 'http://localhost:1' }]) {
      expect((await browser.request('POST', '/api/admin/events', event, headers)).status).toBe(403)
      expect((await browser.request('POST', '/api/admin/login', { email: 'x@example.com', password: 'x' }, headers)).status).toBe(403)
      expect((await browser.request('POST', '/api/admin/logout', undefined, headers)).status).toBe(403)
    }
    expect((await browser.request('POST', '/api/admin/events', event)).status).toBeLessThan(300)
  })

  it('refuses malformed requests', async () => {
    const browser = new Browser()
    expect((await browser.request('POST', '/api/admin/login', { email: 'x@example.com', password: 'x'.repeat(5000) })).status).toBe(422)
    expect((await browser.request('POST', '/api/admin/login', { email: { $ne: null }, password: ['x'] })).status).toBe(422)
    expect((await browser.request('POST', '/api/admin/login')).status).toBe(422)
  })
})

describe('session', () => {
  it('ends after 30 days without use, and each use renews it', async () => {
    const email = await createUser()
    const browser = await signIn(email)
    const hash = `user_id = (select id from users where email = '${email}')`
    const setExpiry = (time: number) => server.runSql(`update sessions set expires_at = ${time} where ${hash}`)
    const getExpiry = () => Number(server.runSql(`select expires_at from sessions where ${hash}`)[0]?.expires_at)

    const first = getExpiry()
    await browser.open()
    expect(browser.setCookies).toEqual([])
    expect(getExpiry()).toBe(first)

    setExpiry(Date.now() + 2 * DAY)
    expect(await browser.open()).toBe(200)
    expect(browser.setCookies[0]).toMatch(/^__Host-session=/)
    expect(getExpiry()).toBeGreaterThan(Date.now() + 29.9 * DAY)

    setExpiry(Date.now() - 1000)
    expect(await browser.open()).toBe(401)
    expect(await browser.open('/admin')).toBe(302)
  })

  it('ends at once when leaving, here or everywhere', async () => {
    const email = await createUser()
    const [phone, computer, other] = [await signIn(email), await signIn(email), await signIn(await createUser())]
    const copy = new Map(phone.cookies)
    expect((await phone.request('POST', '/api/admin/logout')).status).toBe(204)
    phone.cookies = copy
    expect(await phone.open()).toBe(401)
    expect(await computer.open()).toBe(200)

    expect(await phone.login(email)).toBe(204)
    expect((await phone.request('POST', '/api/admin/logout-everywhere')).status).toBe(204)
    expect(await computer.open()).toBe(401)
    expect(await other.open()).toBe(200)
  })
})

describe('database', () => {
  it('explains a failure without showing the query', async () => {
    const browser = await signIn(await createUser())
    server.runSql('alter table sessions rename to sessions_away')
    const response = await browser.request('GET', '/api/admin/events')
    server.runSql('alter table sessions_away rename to sessions')
    expect(response.status).toBe(500)
    const text = await response.text()
    expect(text).toContain('Não foi possível concluir. Tente de novo.')
    expect(text).not.toMatch(/select|token_hash/)
    expect(await browser.open()).toBe(200)
  })
})

describe('password', () => {
  it('changes only with the current one and ends the other sessions', async () => {
    const email = await createUser()
    const [here, elsewhere] = [await signIn(email), await signIn(email)]
    const change = { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, confirmation: NEW_PASSWORD }
    expect((await here.request('PUT', '/api/admin/password', { ...change, currentPassword: 'wrong!' })).status).toBe(422)
    expect((await here.request('PUT', '/api/admin/password', { ...change, newPassword: 'short', confirmation: 'short' })).status).toBe(422)
    expect(await elsewhere.open()).toBe(200)

    expect((await here.request('PUT', '/api/admin/password', change)).status).toBe(204)
    expect(await here.open()).toBe(200)
    expect(await elsewhere.open()).toBe(401)
    expect(await new Browser().login(email)).toBe(401)
    expect(await new Browser().login(email, NEW_PASSWORD)).toBe(204)
  })

  it('cannot be guessed from an open session', async () => {
    const browser = await signIn(await createUser())
    const change = { currentPassword: 'wrong!', newPassword: NEW_PASSWORD, confirmation: NEW_PASSWORD }
    for (let attempt = 0; attempt < 5; attempt++) expect((await browser.request('PUT', '/api/admin/password', change)).status).toBe(422)
    expect((await browser.request('PUT', '/api/admin/password', { ...change, currentPassword: PASSWORD })).status).toBe(429)
  })

  it('is reset from the terminal, which ends the sessions and the block', async () => {
    const email = await createUser()
    const browser = await signIn(email)
    const blocked = new Browser()
    for (let attempt = 0; attempt < 5; attempt++) await blocked.login(email, 'wrong!')
    expect(await blocked.login(email)).toBe(429)

    expect(await resetPassword(server.target, email, NEW_PASSWORD)).toBe(true)
    expect(await browser.open()).toBe(401)
    expect(await blocked.login(email, NEW_PASSWORD)).toBe(204)
    expect(await resetPassword(server.target, 'nobody@example.com', NEW_PASSWORD)).toBe(false)
  })

  it('belongs to a single user per e-mail', async () => {
    const email = await createUser()
    expect(await createAccount(server.target, email, NEW_PASSWORD)).toBe(false)
    expect(await new Browser().login(email)).toBe(204)
  })
})
