import type { AdminClient, EventDetails, EventSummary } from '#shared/types/admin'
import { choose, expect, expectNoSidewaysScroll, expectPanels, getField, getPanel, save, search, test, TEST_CNPJ, TEST_CPF } from './support'

test.describe('Clients', () => {
  test('creates a person and finds them by document', async ({ page, api, tag }) => {
    const name = `${tag} João Exemplo`
    await page.goto('/admin/clients?edit=new')
    const panel = getPanel(page)
    await getField(panel, 'name').fill(name)
    await getField(panel, 'document').fill('529.982.247-24')
    await getField(panel, 'phone').pressSequentially('00000000000')
    await save(page)
    await expect(panel.getByText('CPF inválido.')).toBeVisible()
    await getField(panel, 'document').fill('')
    await getField(panel, 'document').pressSequentially('52998224725')
    await expect(getField(panel, 'document')).toHaveValue(TEST_CPF)
    await getField(panel, 'address').fill('Rua Exemplo, 200')
    await panel.getByLabel('Cidade').fill('Cidade Exemplo')
    await panel.getByRole('combobox', { name: 'Estado' }).click()
    await page.getByRole('option', { name: 'Santa Catarina (SC)' }).click()
    await save(page)
    await expectPanels(page, 0)

    const client = (await api<AdminClient[]>('GET', 'clients')).find(client => client.name === name)!
    expect(client).toMatchObject({ kind: 'person', document: '52998224725', phone: '00000000000', state: 'SC', representativeName: null })
    const search = page.getByPlaceholder('Nome, CPF, CNPJ ou telefone')
    await search.fill(name.replace('João', 'joao').toLowerCase())
    await expect(page.locator('.clients li')).toHaveCount(1)
    await search.fill('529.982')
    await expect(page.locator('.clients li').filter({ hasText: name })).toBeVisible()
    await search.fill(`${tag} ninguém`)
    await expect(page.locator('.clients li')).toHaveCount(0)
    await expectNoSidewaysScroll(page)
    await api('DELETE', `clients/${client.id}`)
  })

  test('creates a company with its representative and warns about a repeated CNPJ', async ({ page, api, tag }) => {
    await page.goto('/admin/clients?edit=new')
    let panel = getPanel(page)
    await panel.getByRole('button', { name: 'Empresa', exact: true }).click()
    await getField(panel, 'name').fill(`${tag} Empresa Ltda`)
    await getField(panel, 'document').pressSequentially('11222333000181')
    await expect(getField(panel, 'document')).toHaveValue(TEST_CNPJ)
    await getField(panel, 'representativeName').fill('Representante Exemplo')
    await getField(panel, 'representativeDocument').pressSequentially('52998224725')
    await save(page)
    await expectPanels(page, 0)
    const client = (await api<AdminClient[]>('GET', 'clients')).find(client => client.name === `${tag} Empresa Ltda`)!
    expect(client).toMatchObject({ kind: 'company', document: '11222333000181', representativeName: 'Representante Exemplo' })

    await page.goto('/admin/clients?edit=new')
    panel = getPanel(page)
    await panel.getByRole('button', { name: 'Empresa', exact: true }).click()
    await getField(panel, 'document').pressSequentially('11222333000181')
    await expect(panel.getByRole('alert')).toContainText('já está no cadastro com este CNPJ')
    await panel.getByRole('button', { name: 'Cancelar' }).click()
    await page.getByRole('button', { name: 'Sair sem salvar' }).click()
    await expectPanels(page, 0)
    await api('DELETE', `clients/${client.id}`)
  })

  test('creates a client over an event without losing what was typed', async ({ page, api, tag }) => {
    await page.goto('/admin/events?event=new&date=2030-06-15')
    await getField(getPanel(page), 'title').fill(`${tag} Aniversário`)
    await getField(getPanel(page), 'guestCount').fill('80')
    const picker = getPanel(page).getByRole('combobox', { name: 'Cliente' })
    await search(page, picker, `${tag} Maria`)
    await page.locator('.client-picker__new').click()
    await expectPanels(page, 2)
    await expect(getField(getPanel(page), 'name')).toHaveValue(`${tag} Maria`)
    await save(page)
    await expectPanels(page, 1)
    await expect(getField(getPanel(page), 'title')).toHaveValue(`${tag} Aniversário`)
    await expect(getField(getPanel(page), 'guestCount')).toHaveValue('80')
    await expect(getPanel(page).getByRole('combobox', { name: 'Cliente' })).toHaveValue(`${tag} Maria`)
    await save(page)
    await expectPanels(page, 0)

    const client = (await api<AdminClient[]>('GET', 'clients')).find(client => client.name === `${tag} Maria`)!
    const { id } = (await api<EventSummary[]>('GET', 'events')).find(event => event.title === `${tag} Aniversário`)!
    expect((await api<EventDetails>('GET', `events/${id}`)).clientId).toBe(client.id)

    // The event opens from the client, and deleting the client keeps the event.
    await page.goto(`/admin/clients?edit=${client.id}`)
    await getPanel(page).getByRole('link', { name: `${tag} Aniversário` }).click()
    await expectPanels(page, 2)
    await expect(getField(getPanel(page), 'title')).toHaveValue(`${tag} Aniversário`)
    await getPanel(page).getByRole('button', { name: 'Fechar' }).click()
    await expectPanels(page, 1)
    await getPanel(page).getByRole('button', { name: 'Excluir cliente' }).click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expectPanels(page, 0)
    expect(await api<EventDetails>('GET', `events/${id}`)).toMatchObject({ title: `${tag} Aniversário`, clientId: null })
    await api('DELETE', `events/${id}`)
  })

  test('chooses an existing client in the event', async ({ page, api, tag }) => {
    const client = await api('POST', 'clients', { kind: 'person', name: `${tag} Cliente Antigo` })
    const event = await api('POST', 'events', { title: `${tag} Festa`, date: '2030-07-01' })
    await page.goto(`/admin/events?event=${event.id}`)
    await choose(page, getPanel(page).getByRole('combobox', { name: 'Cliente' }), `${tag} Cliente Antigo`)
    await save(page)
    await expectPanels(page, 0)
    expect((await api<EventDetails>('GET', `events/${event.id}`)).clientId).toBe(client.id)
    await api('DELETE', `events/${event.id}`)
    await api('DELETE', `clients/${client.id}`)
  })
})
