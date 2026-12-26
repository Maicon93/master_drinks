import type { EventDetails, EventSummary } from '#shared/types/admin'
import { expect, expectNoSidewaysScroll, expectPanels, getField, getPanel, save, test } from './support'

test.describe('Agenda', () => {
  test('creates, edits and deletes an event', async ({ page, api, tag }) => {
    const title = `${tag} Casamento`
    await page.goto('/admin/events?event=new&date=2030-03-20')
    const panel = getPanel(page)
    await getField(panel, 'title').fill(title)
    await expect(getField(panel, 'date')).toHaveValue('20/03/2030')
    await getField(panel, 'time').fill('1930')
    await panel.getByLabel('Horas').fill('4')
    await panel.getByLabel('Minutos').fill('30')
    await getField(panel, 'venue').fill('Salão Exemplo')
    await getField(panel, 'guestCount').fill('120')
    await getField(panel, 'grossAmountCents').pressSequentially('350050')
    await expect(getField(panel, 'grossAmountCents')).toHaveValue(/^R\$\s3\.500,50$/)
    await panel.getByRole('button', { name: 'Adicionar custo' }).click()
    await panel.getByLabel('Título do custo 1').fill('Bebidas')
    await panel.getByLabel('Valor do custo 1').pressSequentially('100025')
    await expect(panel.locator('.event-form__profit dd')).toHaveText(/^R\$\s2\.500,25$/)
    await panel.getByRole('button', { name: '50% + 50%' }).click()
    await save(page)
    await expectPanels(page, 0)

    const { id } = (await api<EventSummary[]>('GET', 'events')).find(event => event.title === title)!
    expect(await api<EventDetails>('GET', `events/${id}`)).toMatchObject({
      date: '2030-03-20', time: '19:30', durationMinutes: 270, guestCount: 120, venue: 'Salão Exemplo', grossAmountCents: 350_050,
      costs: [{ title: 'Bebidas', amountCents: 100_025 }], paymentTerms: '50% na assinatura e 50% na entrega do serviço',
    })

    await page.goto(`/admin/events?event=${id}`)
    await getField(getPanel(page), 'title').fill(`${title} editado`)
    await getPanel(page).getByRole('button', { name: 'Remover custo Bebidas' }).click()
    await save(page)
    await expectPanels(page, 0)
    expect(await api<EventDetails>('GET', `events/${id}`)).toMatchObject({ title: `${title} editado`, costs: [], grossAmountCents: 350_050 })

    await page.goto(`/admin/events?event=${id}`)
    await getPanel(page).getByRole('button', { name: 'Excluir evento' }).click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expectPanels(page, 0)
    expect((await api<EventSummary[]>('GET', 'events')).some(event => event.id === id)).toBe(false)
  })

  test('says what is wrong and keeps what was typed', async ({ page }) => {
    await page.goto('/admin/events?event=new')
    const panel = getPanel(page)
    await getField(panel, 'venue').fill('Chácara Exemplo')
    await getField(panel, 'date').fill('31/02/2030')
    await save(page)
    await expect(panel.locator('[data-field=title] .field__message--error')).toBeVisible()
    await expect(panel.locator('[data-field=date] .field__message--error')).toBeVisible()
    await expect(getField(panel, 'title')).toBeFocused()
    await expect(getField(panel, 'venue')).toHaveValue('Chácara Exemplo')
    await panel.getByRole('button', { name: 'Cancelar' }).click()
    await expect(page.getByText('Sair sem salvar?')).toBeVisible()
    await page.getByRole('button', { name: 'Continuar editando' }).click()
    await expect(getField(panel, 'venue')).toHaveValue('Chácara Exemplo')
    await panel.getByRole('button', { name: 'Cancelar' }).click()
    await page.getByRole('button', { name: 'Sair sem salvar' }).click()
    await expectPanels(page, 0)
  })

  test('shows the event in the month and in the list', async ({ page, api, tag, isPhone }) => {
    const { id } = await api('POST', 'events', { title: `${tag} Formatura`, date: '2031-08-31', time: '21:00' })
    await page.goto('/admin/events?month=2031-08')
    await expect(page.locator('.agenda__month-title')).toHaveText(/agosto de 2031/i)
    // The days of a phone only have room for a mark, and the events come in a list below.
    const link = page.locator(isPhone ? '.event-list' : '.calendar').getByRole('link', { name: `${tag} Formatura` })
    await expect(link).toBeVisible()
    if (!isPhone) await expect(page.locator('.calendar__day', { has: page.getByRole('link', { name: 'Novo evento em 31 de agosto de 2031' }) })).toContainText(`${tag} Formatura`)
    await link.click()
    await expect(getField(getPanel(page), 'title')).toHaveValue(`${tag} Formatura`)
    await getPanel(page).getByRole('button', { name: 'Fechar' }).click()
    await expectPanels(page, 0)
    await page.getByRole('button', { name: 'Próximo mês' }).click()
    await expect(page.locator('.agenda__month-title')).toHaveText(/setembro de 2031/i)
    await page.getByRole('button', { name: 'Lista', exact: true }).click()
    await expect(page.getByRole('link', { name: `${tag} Formatura` })).toContainText('31/08/2031')
    await expectNoSidewaysScroll(page)
    await api('DELETE', `events/${id}`)
  })

  test('attaches, opens and removes the signed contract', async ({ page, api, tag, allowedErrors }) => {
    allowedErrors.push(/status of 422/)
    const { id } = await api('POST', 'events', { title: `${tag} Contrato`, date: '2030-04-01' })
    await page.goto(`/admin/events?event=${id}`)
    const panel = getPanel(page)
    await expect(panel.getByText('Nenhum PDF anexado')).toBeVisible()
    const input = panel.getByLabel('PDF do contrato')
    await input.setInputFiles({ name: 'falso.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<script>not a pdf</script>') })
    await expect(page.getByText('Envie um arquivo PDF válido.')).toBeVisible()
    await input.setInputFiles({ name: 'assinado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n') })
    await expect(panel.getByText('assinado.pdf')).toBeVisible()
    const file = await page.request.get(await panel.getByRole('link', { name: 'Ver PDF' }).getAttribute('href') ?? '')
    expect(file.headers()['content-type']).toBe('application/pdf')
    expect(file.headers()['cache-control']).toMatch(/no-store/)
    await panel.getByRole('button', { name: 'Remover PDF' }).click()
    await page.getByRole('button', { name: 'Remover', exact: true }).click()
    await expect(panel.getByText('Nenhum PDF anexado')).toBeVisible()
    await api('DELETE', `events/${id}`)
  })

  test.describe('far from Brazil', () => {
    test.use({ timezoneId: 'Pacific/Kiritimati' })
    test('keeps the day of the event', async ({ page, api, tag }) => {
      await page.goto('/admin/events?event=new&date=2030-01-01')
      await getField(getPanel(page), 'title').fill(`${tag} Virada`)
      await save(page)
      await expectPanels(page, 0)
      const event = (await api<EventSummary[]>('GET', 'events')).find(({ title }) => title === `${tag} Virada`)!
      expect(event.date).toBe('2030-01-01')
      await api('DELETE', `events/${event.id}`)
    })
  })
})
