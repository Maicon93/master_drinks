import type { Page } from '@playwright/test'
import { expect, expectNoSidewaysScroll, readMessage, test } from './support'

const WHATSAPP_NUMBER = '5549989202247'

/** Position of the row of cards, in pixels. */
function readScroll(page: Page, selector: string) {
  return page.locator(selector).evaluate(element => element.scrollLeft)
}

test.describe('Landing page', () => {
  test.beforeEach(async ({ page }) => {
    // Keeps the carousel still, so its position only changes with what the test does.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/', { waitUntil: 'networkidle' })
  })

  test('shows every section, in order and without sideways scroll', async ({ page }) => {
    await expect(page).toHaveTitle('Master Drink\'s | Coquetelaria para eventos')
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
    expect(await page.locator('main > section').evaluateAll(sections => sections.map(section => section.querySelector('h1, h2')?.textContent)))
      .toEqual(['Coquetelaria para o seu evento', 'Carta de drinks', 'Nossas histórias', 'Tipos de evento', 'Orçamento'])
    await expect(page.locator('#drinks .carousel__list > li')).toHaveCount(15)
    await expect(page.locator('#quote h3')).toHaveText(['Clássico', 'Premium', 'Monte o seu'])
    await expect(page.getByText('Desenvolvido por Maicon Ramos')).toBeVisible()
    await expectNoSidewaysScroll(page)
  })

  test('loads every image', async ({ page }) => {
    // The ones inside a closed dialog only load when it opens.
    const images = page.locator('img:not(dialog img)')
    expect(await images.count()).toBeGreaterThan(40)
    for (const image of await images.all()) {
      await image.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'center' }))
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
    }
  })

  test('the menu leads to the sections', async ({ page, isPhone }) => {
    const menu = page.getByRole('navigation', { name: 'Menu principal' })
    for (const [name, id] of [['Drinks', 'drinks'], ['Eventos', 'event-types'], ['Orçamento', 'quote']] as const) {
      if (isPhone) {
        await page.getByRole('button', { name: 'Menu', exact: true }).click()
        await expect(page.getByRole('button', { name: 'Fechar' })).toHaveAttribute('aria-expanded', 'true')
      }
      await menu.getByRole('link', { name, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`#${id}$`))
      await expect(page.locator(`#${id}-title`)).toBeInViewport()
      if (isPhone) await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveAttribute('aria-expanded', 'false')
    }
  })

  test('the drinks carousel moves with the arrows and the keyboard', async ({ page, isPhone }) => {
    const row = '.carousel__viewport'
    await page.locator(row).scrollIntoViewIfNeeded()
    const start = await readScroll(page, row)
    if (!isPhone) {
      await page.getByRole('button', { name: 'Próximo drink' }).click()
      await expect.poll(() => readScroll(page, row)).toBeGreaterThan(start + 50)
      await page.getByRole('button', { name: 'Drink anterior' }).click()
      await expect.poll(() => readScroll(page, row)).toBeLessThan(start + 5)
    }
    await page.locator(row).focus()
    await page.keyboard.press('End')
    await expect(page.locator(`${row} li`).last()).toBeInViewport({ ratio: 0.9 })
    await page.keyboard.press('Home')
    await expect(page.locator(`${row} li`).first()).toBeInViewport({ ratio: 0.9 })
  })

  test('the drinks carousel follows the mouse', async ({ page, isPhone }) => {
    test.skip(isPhone, 'Phones scroll it with the finger, without any code.')
    const row = page.locator('.carousel__viewport')
    await row.scrollIntoViewIfNeeded()
    const box = (await row.boundingBox())!
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 12 })
    await page.mouse.up()
    await expect.poll(() => readScroll(page, '.carousel__viewport')).toBeGreaterThan(200)
  })

  test('the drinks carousel moves by itself', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.reload({ waitUntil: 'networkidle' })
    await page.locator('.carousel__viewport').scrollIntoViewIfNeeded()
    const start = await readScroll(page, '.carousel__viewport')
    await expect.poll(() => readScroll(page, '.carousel__viewport'), { timeout: 20_000 }).toBeGreaterThan(start + 50)
  })

  test('on a phone the plans slide and the dots choose one', async ({ page, isPhone }) => {
    test.skip(!isPhone, 'The three plans fit side by side.')
    await page.locator('#quote').scrollIntoViewIfNeeded()
    for (const name of ['Monte o seu', 'Clássico', 'Premium']) {
      await page.getByRole('button', { name: `Mostrar o plano ${name}` }).click()
      // In the middle of the screen, however tall it is.
      const card = page.locator('.quote__cards > li', { has: page.getByRole('heading', { name, exact: true }) })
      await expect.poll(() => card.evaluate((element) => {
        const { left, width } = element.getBoundingClientRect()
        return Math.abs(left + width / 2 - document.documentElement.clientWidth / 2)
      })).toBeLessThan(5)
      await expect(page.getByRole('button', { name: `Mostrar o plano ${name}` })).toHaveAttribute('aria-current', 'true')
    }
  })

  test('the photos open enlarged and can be browsed', async ({ page }) => {
    const photos = page.getByRole('button', { name: /^Ampliar foto/ })
    await expect(photos).toHaveCount(8)
    await photos.first().click()
    const lightbox = page.getByRole('dialog', { name: 'Fotos dos eventos' })
    await expect(lightbox.getByText('1 de 8')).toBeVisible()
    await lightbox.getByRole('button', { name: 'Próxima foto' }).click()
    await expect(lightbox.getByText('2 de 8')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(lightbox.getByText('8 de 8')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(lightbox).toBeHidden()
    await photos.nth(2).click()
    await lightbox.getByRole('button', { name: 'Fechar' }).click()
    await expect(lightbox).toBeHidden()
  })

  test('a like is kept after reloading', async ({ page }) => {
    const like = page.locator('.mosaic__like').first()
    const before = await like.getAttribute('aria-pressed')
    expect(before).toBe('false')
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    await page.reload({ waitUntil: 'networkidle' })
    await expect(like).toHaveAttribute('aria-pressed', 'true')
  })

  test('every WhatsApp link has the right number and message', async ({ page }) => {
    const links = page.locator('a[href^="https://wa.me/"]')
    const all = await links.evaluateAll(elements => elements.map(element => ({ href: element.getAttribute('href'), target: element.getAttribute('target'), rel: element.getAttribute('rel') })))
    // Two plans, four types of event, the question, the menu dialog and the footer.
    expect(all).toHaveLength(9)
    for (const { href, target, rel } of all) {
      expect(readMessage(href).number).toBe(WHATSAPP_NUMBER)
      expect(readMessage(href).text).toContain('Master Drink\'s')
      expect(target).toBe('_blank')
      expect(rel).toContain('noopener')
    }

    const details = '\n\nData do evento:\nCidade:\nNúmero de convidados:'
    const read = async (name: RegExp) => readMessage(await page.getByRole('link', { name }).getAttribute('href')).text?.replaceAll('\u00A0', ' ')
    expect(await read(/Escolher o plano Clássico/)).toBe(`Olá! Quero contratar o plano Clássico da Master Drink's (R$ 2.000, até 50 convidados).${details}`)
    expect(await read(/Escolher o plano Premium/)).toBe(`Olá! Quero contratar o plano Premium da Master Drink's (R$ 2.500, até 50 convidados).${details}`)
    expect(await read(/^Casamento/)).toBe(`Olá! Quero um orçamento da Master Drink's para um casamento.${details}`)
    expect(await read(/^Fale com a gente/)).toBe('Olá! Tenho uma dúvida sobre o bar de drinks da Master Drink\'s.')
  })

  test('the menu dialog puts the chosen drinks in the message', async ({ page, isPhone }) => {
    if (isPhone) await page.getByRole('button', { name: 'Mostrar o plano Monte o seu' }).click()
    await page.getByRole('button', { name: 'Montar o menu' }).click()
    const dialog = page.getByRole('dialog', { name: 'Monte o seu menu' })
    const link = dialog.getByRole('link', { name: /Pedir no WhatsApp/ })
    expect(readMessage(await link.getAttribute('href')).text).toContain('Drinks: a combinar')
    await dialog.getByText('Negroni', { exact: true }).click()
    await expect(dialog.getByText('1 drink escolhido')).toBeVisible()
    await dialog.getByText('Mojito Cubano', { exact: true }).click()
    await expect(dialog.getByText('2 drinks escolhidos')).toBeVisible()
    const message = readMessage(await link.getAttribute('href'))
    expect(message.number).toBe(WHATSAPP_NUMBER)
    expect(message.text).toContain('Drinks (2): ')
    expect(message.text).toContain('Negroni')
    expect(message.text).toContain('Mojito Cubano')
    await dialog.getByRole('button', { name: 'Fechar' }).click()
    await expect(dialog).toBeHidden()
  })

  test('the page and the public API have no private data', async ({ api, request, tag }) => {
    const client = await api('POST', 'clients', { kind: 'person', name: `${tag} Cliente Secreto`, document: '52998224725' })
    const event = await api('POST', 'events', { title: `${tag} Evento Secreto`, date: '2030-05-10', clientId: client.id })
    for (const path of ['/', '/api/landing']) {
      const text = await (await request.get(path)).text()
      expect(text).not.toContain(tag)
      expect(text).not.toContain('52998224725')
    }
    await api('DELETE', `events/${event.id}`)
    await api('DELETE', `clients/${client.id}`)
  })
})
