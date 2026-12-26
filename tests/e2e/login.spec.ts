import type { Page } from '@playwright/test'
import { createUser, runSql } from '../../scripts/userAccounts'
import { BASE_URL, target } from './server'
import { expect, expectNoSidewaysScroll, getField, getPanel, save, test } from './support'

const PASSWORD = 'abc123'
const NEW_PASSWORD = 'def456'
let count = 0

async function addUser(prefix: string) {
  const email = `${prefix}-${++count}-${Date.now().toString(36)}@example.com`
  expect(await createUser(target, email, PASSWORD)).toBe(true)
  return email
}

async function fillLogin(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

/** Waits for the form too: leaving a page that is still loading is an error in WebKit. */
async function expectLogin(page: Page, next: string | null = null) {
  // The router may write the same address in another way.
  await expect(page).toHaveURL(url => url.pathname === '/admin/login' && url.searchParams.get('next') === next)
  await expect(page.getByLabel('E-mail')).toBeVisible()
}

async function openAccount(page: Page) {
  await page.getByRole('link', { name: 'Conta', exact: true }).filter({ visible: true }).click()
  await expect(page.getByRole('heading', { name: 'Conta', exact: true })).toBeVisible()
}

/** Everyone starts without a session here. */
test.use({ storageState: { cookies: [], origins: [] } })

test.describe('Login', () => {
  test('leads to the page asked for', async ({ page }) => {
    const email = await addUser('enter')
    await page.goto('/admin/events?month=2031-08')
    await expectLogin(page, '/admin/events?month=2031-08')
    await expectNoSidewaysScroll(page)
    await fillLogin(page, email)
    await expect(page).toHaveURL('/admin/events?month=2031-08')
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible()
  })

  test('checks the fields and can show the password', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page.getByText('Informe um e-mail válido.')).toBeVisible()
    await expect(page.getByText('Preencha a senha.')).toBeVisible()
    const password = page.getByLabel('Senha', { exact: true })
    await password.fill('visible')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Mostrar a senha' }).click()
    await expect(password).toHaveAttribute('type', 'text')
    await expect(password).toHaveValue('visible')
  })

  test.describe('refused', () => {
    test.use({ allowedErrors: [/status of (401|429)/] })

    test('a wrong password says the same as an unknown e-mail, and never leads to another site', async ({ page }) => {
      const email = await addUser('wrong')
      await page.goto(`/admin/login?next=${encodeURIComponent('//example.com/admin')}`)
      for (const address of [email, `nobody-${email}`]) {
        await fillLogin(page, address, 'wrong!')
        await expect(page.getByRole('alert').filter({ hasText: 'E-mail ou senha incorretos.' })).toBeVisible()
      }
      await fillLogin(page, email)
      // The address asked for belongs to another site.
      await expect(page).toHaveURL('/admin')
    })

    test('too many attempts block for a while', async ({ page }) => {
      const email = await addUser('block')
      await page.goto('/admin/login')
      for (let attempt = 0; attempt < 5; attempt++) {
        const response = await page.request.post('/api/admin/login', { data: { email, password: 'wrong!' }, headers: { origin: BASE_URL } })
        expect(response.status()).toBe(401)
      }
      await fillLogin(page, email)
      await expect(page.getByRole('alert').filter({ hasText: /Muitas tentativas\. Espere 1[45] minutos/ })).toBeVisible()
      runSql(target, ['update login_attempts set expires_at = 1'])
      await fillLogin(page, email)
      await expect(page).toHaveURL('/admin')
    })
  })
})

test.describe('Without a session', () => {
  test('pages lead to the login, and data and contracts are refused', async ({ page, request }) => {
    for (const path of ['/admin', '/admin/events?event=new']) {
      await page.goto(path)
      await expectLogin(page, path)
    }
    const id = '00000000-0000-4000-8000-000000000000'
    for (const path of ['clients', `events/${id}/contract`]) {
      expect((await request.get(`/api/admin/${path}`)).status(), path).toBe(401)
    }
  })
})

test.describe('Session', () => {
  test('leaving ends it, and Back does not bring the data back', async ({ page }) => {
    const email = await addUser('leave')
    await page.goto('/admin/login')
    await fillLogin(page, email)
    await expect(page).toHaveURL('/admin')
    await openAccount(page)
    await expect(page.getByText(email)).toBeVisible()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await expectLogin(page)
    await page.waitForLoadState('networkidle')
    await page.goBack()
    await expect(page.getByLabel('E-mail')).toBeVisible()
    await expect(page.getByText(email)).toBeHidden()
  })

  test.describe('ended elsewhere', () => {
    test.use({ allowedErrors: [/status of 401/] })

    test('an expired session leads to the login', async ({ page }) => {
      const email = await addUser('expired')
      await page.goto('/admin/login?next=/admin/clients?edit=new')
      await fillLogin(page, email)
      await getField(getPanel(page), 'name').fill('Teste')
      runSql(target, [`update sessions set expires_at = 1 where user_id = (select id from users where email = '${email}')`])
      await save(page)
      await expect(page.getByText('Sua sessão terminou. Atualize a página para entrar de novo.').first()).toBeVisible()
      await expect(getField(getPanel(page), 'name')).toHaveValue('Teste')
      await page.goto('/admin/events')
      await expectLogin(page, '/admin/events')
    })

    test('the contract text survives a failed save of the company', async ({ page }) => {
      const email = await addUser('contract')
      await page.goto('/admin/login?next=/admin/contract-template')
      await fillLogin(page, email)
      const editor = page.locator('textarea').first()
      await editor.fill('# Texto de teste')
      await page.getByRole('link', { name: 'Editar dados da empresa' }).click()
      await getField(getPanel(page), 'name').fill('Empresa Teste')
      runSql(target, [`delete from sessions where user_id = (select id from users where email = '${email}')`])
      await save(page)
      await expect(page.getByText('Sua sessão terminou.').first()).toBeVisible()
      await expect(getField(getPanel(page), 'name')).toHaveValue('Empresa Teste')
      await expect(editor).toHaveValue('# Texto de teste')
    })

    test('leaving everywhere and changing the password reach the other devices', async ({ page, browser }) => {
      const email = await addUser('devices')
      const context = await browser.newContext({ baseURL: BASE_URL, storageState: { cookies: [], origins: [] } })
      const other = await context.newPage()
      for (const device of [page, other]) {
        await device.goto('/admin/login?next=/admin/account')
        await fillLogin(device, email)
        await expect(device.getByText(email)).toBeVisible()
      }

      await page.getByRole('button', { name: 'Sair de todos os aparelhos' }).click()
      await page.getByRole('button', { name: 'Sair de todos', exact: true }).click()
      await expectLogin(page)
      await other.goto('/admin/account')
      await expectLogin(other, '/admin/account')

      for (const device of [page, other]) {
        await device.goto('/admin/login?next=/admin/account')
        await fillLogin(device, email)
        await expect(device.getByText(email)).toBeVisible()
      }
      await page.getByLabel('Senha atual').fill(PASSWORD)
      await page.getByLabel('Senha nova', { exact: true }).fill(NEW_PASSWORD)
      await page.getByLabel('Repita a senha nova').fill(NEW_PASSWORD)
      await page.getByRole('button', { name: 'Trocar a senha' }).click()
      await expect(page.getByText('Senha trocada.')).toBeVisible()
      await expect(page.getByLabel('Senha atual')).toHaveValue('')
      await page.reload()
      await expect(page.getByText(email)).toBeVisible()
      await other.goto('/admin/account')
      await fillLogin(other, email)
      await expect(other.getByRole('alert').filter({ hasText: 'E-mail ou senha incorretos.' })).toBeVisible()
      await fillLogin(other, email, NEW_PASSWORD)
      await expect(other.getByText(email)).toBeVisible()
      await context.close()
    })
  })

  test.describe('password form', () => {
    test.use({ allowedErrors: [/status of 422/] })

    test('explains what is wrong', async ({ page }) => {
      const email = await addUser('form')
      await page.goto('/admin/login?next=/admin/account')
      await fillLogin(page, email)
      const submit = page.getByRole('button', { name: 'Trocar a senha' })
      await page.getByLabel('Senha atual').fill('wrong!')
      await page.getByLabel('Senha nova', { exact: true }).fill('12345')
      await page.getByLabel('Repita a senha nova').fill('other')
      await submit.click()
      await expect(page.getByText('Use pelo menos 6 caracteres.')).toBeVisible()
      await page.getByLabel('Senha nova', { exact: true }).fill(NEW_PASSWORD)
      await submit.click()
      await expect(page.getByText('As senhas não são iguais.')).toBeVisible()
      await page.getByLabel('Repita a senha nova').fill(NEW_PASSWORD)
      await submit.click()
      await expect(page.getByText('A senha atual está incorreta.')).toBeVisible()
      await expectNoSidewaysScroll(page)
    })
  })
})
