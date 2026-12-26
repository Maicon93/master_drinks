import type { AdminBeverage, AdminDrink, AdminPlan, AdminSite } from '#shared/types/admin'
import type { Page } from '@playwright/test'
import sharp from 'sharp'
import { expect, expectNoSidewaysScroll, expectPanels, getPanel, readMessage, save, test } from './support'

/** A bottle on a transparent background, or a plain photo. */
function createPicture(kind: 'bottle' | 'photo') {
  const bottle = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="1000"><rect x="150" y="50" width="100" height="250" fill="#386"/><rect x="80" y="280" width="240" height="680" rx="40" fill="#386"/></svg>'
  return kind === 'bottle'
    ? sharp(Buffer.from(bottle)).png().toBuffer()
    : sharp({ create: { width: 800, height: 1000, channels: 3, background: '#a63' } }).jpeg().toBuffer()
}

async function upload(page: Page, kind: 'bottle' | 'photo') {
  const isPng = kind === 'bottle'
  await getPanel(page).locator('input[type=file]').setInputFiles({ name: isPng ? 'garrafa.png' : 'foto.jpg', mimeType: isPng ? 'image/png' : 'image/jpeg', buffer: await createPicture(kind) })
  await expect(getPanel(page).getByRole('button', { name: 'Trocar imagem' })).toBeEnabled({ timeout: 20_000 })
}

async function openLanding(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
}

const getPlanCard = (page: Page, name: string) => page.locator('#quote li', { has: page.getByRole('heading', { name, exact: true }) }).first()

test.describe('Content of the site', () => {
  test('a new beverage goes to a plan and shows on the site', async ({ page, api, tag }) => {
    const name = `${tag} Garrafa`
    const plan = (await api<AdminPlan[]>('GET', 'plans')).find(({ name }) => name === 'Clássico')!
    await page.goto('/admin/beverages?edit=new')
    await save(page)
    await expect(getPanel(page).locator('.field__message--error').first()).toBeVisible()
    await getPanel(page).getByLabel('Nome').fill(name)
    await upload(page, 'bottle')
    await save(page)
    await expectPanels(page, 0)
    await expect(page.getByRole('link', { name })).toContainText('Fora dos pacotes')
    await expectNoSidewaysScroll(page)

    try {
      await page.goto(`/admin/packages?edit=${plan.id}`)
      await getPanel(page).getByRole('button', { name: `Colocar ${name} no pacote` }).click()
      await save(page)
      await expectPanels(page, 0)
      await openLanding(page)
      const bottle = getPlanCard(page, 'Clássico').getByRole('img', { name })
      await bottle.scrollIntoViewIfNeeded()
      await expect.poll(() => bottle.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    }
    finally {
      const { id, bottle: _, ...fields } = plan as AdminPlan & { bottle?: unknown }
      await api('PUT', `plans/${id}`, fields)
      const beverage = (await api<AdminBeverage[]>('GET', 'beverages')).find(beverage => beverage.name === name)
      if (beverage) await api('DELETE', `beverages/${beverage.id}`)
    }
  })

  test('refuses a file that is not an image', async ({ page }) => {
    await page.goto('/admin/beverages?edit=new')
    await getPanel(page).locator('input[type=file]').setInputFiles({ name: 'falsa.png', mimeType: 'image/png', buffer: Buffer.from('<svg onload="alert(1)"/>') })
    await expect(getPanel(page).locator('.image-input__message--error')).toBeVisible()
    await expect(getPanel(page).getByRole('button', { name: 'Escolher imagem' })).toBeVisible()
  })

  test('the price, the limits and the texts of a plan show on the site and in the message', async ({ page, api }) => {
    const { id, ...fields } = (await api<AdminPlan[]>('GET', 'plans')).find(({ name }) => name === 'Premium')!
    await page.goto(`/admin/packages?edit=${id}`)
    const panel = getPanel(page)
    await panel.getByRole('textbox', { name: 'Preço' }).fill('')
    await panel.getByRole('textbox', { name: 'Preço' }).pressSequentially('312345')
    await panel.getByLabel('Convidados até').fill('75')
    await panel.getByLabel('Horas até').fill('5')
    await panel.getByRole('button', { name: 'Adicionar item' }).click()
    await expect(panel.getByRole('textbox', { name: 'Item' }).last()).toBeFocused()
    await panel.getByRole('textbox', { name: 'Item' }).last().fill('Item de teste')
    await save(page)
    await expectPanels(page, 0)
    try {
      await openLanding(page)
      const card = getPlanCard(page, 'Premium')
      await expect(card).toContainText(/R\$\s3\.123,45/)
      await expect(card).toContainText('Até 75 convidados')
      await expect(card).toContainText('Item de teste')
      expect(readMessage(await card.getByRole('link').getAttribute('href')).text).toMatch(/R\$\s3\.123,45, até 75 convidados/)
      await expectNoSidewaysScroll(page)
    }
    finally {
      await api('PUT', `plans/${id}`, fields)
    }
  })

  test('a hidden plan leaves the site', async ({ page, api }) => {
    const { id, ...fields } = (await api<AdminPlan[]>('GET', 'plans')).find(({ name }) => name === 'Clássico')!
    await page.goto(`/admin/packages?edit=${id}`)
    await getPanel(page).getByText('Mostrar este pacote').click()
    await save(page)
    await expectPanels(page, 0)
    try {
      await openLanding(page)
      await expect(page.locator('#quote h3')).toHaveText(['Premium', 'Monte o seu'])
    }
    finally {
      await api('PUT', `plans/${id}`, fields)
    }
  })

  test('a new drink enters the menu, changes place and leaves', async ({ page, api, tag }) => {
    const name = `${tag} Drink`
    const before = await api<AdminDrink[]>('GET', 'drinks')
    await page.goto('/admin/site?tab=drinks&edit=new')
    const panel = getPanel(page)
    await panel.getByLabel('Nome').fill(name)
    await panel.getByLabel('Descrição curta').fill('Feito no teste')
    await panel.getByLabel('Ingredientes').fill('Gelo, limão')
    await upload(page, 'photo')
    await save(page)
    await expectPanels(page, 0)
    try {
      const card = page.locator('.carousel__list > li')
      await openLanding(page)
      await expect(card).toHaveCount(before.length + 1)
      await expect(card.last()).toContainText(name)
      await expect(card.last()).toContainText('Gelo, limão')
      await expect(page.getByText(`${before.length + 1} opções`)).toBeVisible()

      await page.goto('/admin/site?tab=drinks')
      const isSaved = page.waitForResponse(response => response.url().endsWith('/drinks/order'))
      await page.getByRole('button', { name: `Mover ${name} para antes` }).click()
      expect((await isSaved).ok()).toBe(true)
      expect((await api<AdminDrink[]>('GET', 'drinks')).at(-2)?.name).toBe(name)
    }
    finally {
      const drink = (await api<AdminDrink[]>('GET', 'drinks')).find(drink => drink.name === name)
      if (drink) await api('DELETE', `drinks/${drink.id}`)
    }
    await openLanding(page)
    await expect(page.locator('.carousel__list > li')).toHaveCount(before.length)
  })

  test('a new photo and a new type of event show on the site', async ({ page, api, tag }) => {
    const lists = [
      { tab: 'gallery', endpoint: 'gallery', fill: () => getPanel(page).getByLabel('Descrição da foto').fill(`${tag} foto`) },
      { tab: 'event-types', endpoint: 'event-types', fill: async () => {
        await getPanel(page).getByLabel('Nome').fill(`${tag} tipo`)
        await getPanel(page).getByLabel('Na mensagem').fill('um evento de teste')
        await getPanel(page).getByLabel('Descrição da foto').fill('Foto de teste')
      } },
    ]
    const before = await Promise.all(lists.map(({ endpoint }) => api<{ id: string }[]>('GET', endpoint)))
    try {
      for (const { tab, fill } of lists) {
        await page.goto(`/admin/site?tab=${tab}&edit=new`)
        await upload(page, 'photo')
        await fill()
        await save(page)
        await expectPanels(page, 0)
      }
      await openLanding(page)
      await expect(page.getByRole('button', { name: `Ampliar foto: ${tag} foto` })).toBeVisible()
      const link = page.locator('#event-types').getByRole('link', { name: `${tag} tipo` })
      expect(readMessage(await link.getAttribute('href')).text).toContain('para um evento de teste.')
      await expectNoSidewaysScroll(page)
    }
    finally {
      for (const [index, { endpoint }] of lists.entries()) {
        const added = (await api<{ id: string }[]>('GET', endpoint)).filter(({ id }) => !before[index]!.some(item => item.id === id))
        for (const { id } of added) await api('DELETE', `${endpoint}/${id}`)
      }
    }
  })

  test('the texts and the WhatsApp number show on the site', async ({ page, api }) => {
    const { texts } = await api<AdminSite>('GET', 'site')
    try {
      await page.goto('/admin/site?section=hero')
      await getPanel(page).getByLabel('Título').fill('Título de teste')
      await save(page)
      await expectPanels(page, 0)
      await page.goto('/admin/site?section=contact')
      await getPanel(page).getByLabel('WhatsApp').fill('')
      await getPanel(page).getByLabel('WhatsApp').pressSequentially('49900000000')
      await save(page)
      await expectPanels(page, 0)
      await openLanding(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Título de teste')
      const hrefs = await page.locator('a[href^="https://wa.me/"]').evaluateAll(links => links.map(link => link.getAttribute('href')))
      expect(new Set(hrefs.map(href => readMessage(href).number))).toEqual(new Set(['5549900000000']))
    }
    finally {
      await api('PUT', 'site/hero', texts.hero)
      await api('PUT', 'site/contact', texts.contact)
    }
  })
})
