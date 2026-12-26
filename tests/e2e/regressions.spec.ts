import type { AdminClient, AdminDrink } from '#shared/types/admin'
import { expect, expectPanels, getField, getPanel, save, search, test } from './support'

/* Defects found in a review. Each of these lost data or left the user without an answer. */

test.describe('Nothing is lost', () => {
  test('a client edited over one of its events keeps those edits', async ({ page, api, tag }) => {
    const client = await api('POST', 'clients', { kind: 'person', name: `${tag} Ana` })
    const event = await api('POST', 'events', { title: `${tag} Festa`, date: '2030-08-01', clientId: client.id })
    await page.goto(`/admin/clients?edit=${client.id}`)
    await getPanel(page).getByRole('link', { name: `${tag} Festa` }).click()
    await expectPanels(page, 2)
    await getPanel(page).getByRole('button', { name: 'Editar cliente' }).click()
    await expectPanels(page, 3)
    await getField(getPanel(page), 'address').fill('Rua Nova, 1')
    await save(page)
    await expectPanels(page, 2)
    await getPanel(page).getByRole('button', { name: 'Fechar' }).click()
    await expectPanels(page, 1)
    await expect.soft(getField(getPanel(page), 'address')).toHaveValue('Rua Nova, 1')
    await getField(getPanel(page), 'phone').pressSequentially('00000000000')
    await save(page)
    await expectPanels(page, 0)
    expect((await api<AdminClient[]>('GET', 'clients')).find(({ id }) => id === client.id)).toMatchObject({ address: 'Rua Nova, 1', phone: '00000000000' })
    await api('DELETE', `events/${event.id}`)
    await api('DELETE', `clients/${client.id}`)
  })

  test('the contract text survives opening the company data', async ({ page }) => {
    await page.goto('/admin/contract-template')
    const editor = page.locator('textarea').first()
    await editor.fill('# Texto de teste')
    await page.getByRole('link', { name: 'Editar dados da empresa' }).click()
    await expect(getPanel(page)).toBeVisible()
    await expect(page.getByText('Sair sem salvar?')).toBeHidden()
    await getPanel(page).getByRole('button', { name: 'Cancelar' }).click()
    await expectPanels(page, 0)
    await expect(editor).toHaveValue('# Texto de teste')
    await page.getByRole('link', { name: 'Clientes', exact: true }).filter({ visible: true }).first().click()
    await expect(page.getByText('Sair sem salvar?')).toBeVisible()
    await page.getByRole('button', { name: 'Sair sem salvar' }).click()
    await expect(page).toHaveURL(/\/admin\/clients$/)
  })

  test('a drink with a name that is too long gets a message', async ({ page, isPhone }) => {
    await page.goto('/admin/events?event=new&date=2030-08-02')
    const panel = getPanel(page)
    await getField(panel, 'title').fill('Teste')
    const drinks = panel.getByLabel('Drinks', { exact: true })
    await search(page, drinks, 'Drink com nome comprido '.repeat(4))
    await page.getByRole('option', { name: /Adicionar/ }).click()
    // The list stays open for the next drink, over the whole screen on a phone.
    if (isPhone) await page.getByRole('button', { name: 'Fechar' }).last().click()
    await save(page)
    await expect(panel.locator('[data-field=drinks] .field__message--error')).toHaveText('Use até 80 caracteres.')
  })

  test('the last of several quick moves is the one that stays', async ({ page, api }) => {
    const before = await api<AdminDrink[]>('GET', 'drinks')
    let sent = 0
    // The first change takes longer than the others.
    await page.route('**/api/admin/drinks/order', async (route) => {
      if (!sent++) await new Promise(resolve => setTimeout(resolve, 1500))
      await route.continue()
    })
    await page.goto('/admin/site?tab=drinks')
    const button = page.getByRole('button', { name: `Mover ${before[0]!.name} para depois` })
    try {
      for (let move = 0; move < 3; move++) await button.click()
      await page.waitForTimeout(2500)
      expect((await api<AdminDrink[]>('GET', 'drinks')).findIndex(({ id }) => id === before[0]!.id)).toBe(3)
    }
    finally {
      await api('PUT', 'drinks/order', { ids: before.map(({ id }) => id) })
    }
  })

  test('deleting a client warns about an event created meanwhile', async ({ page, api, tag, allowedErrors }) => {
    allowedErrors.push(/status of 409/)
    const client = await api('POST', 'clients', { kind: 'person', name: `${tag} Bia` })
    await page.goto(`/admin/clients?edit=${client.id}`)
    await expect(getPanel(page).getByText('Nenhum evento.')).toBeVisible()
    const event = await api('POST', 'events', { title: `${tag} Surpresa`, date: '2030-08-03', clientId: client.id })
    await getPanel(page).getByRole('button', { name: 'Excluir cliente' }).click()
    await page.getByRole('button', { name: 'Excluir', exact: true }).click()
    await expect(page.getByText('Este cliente tem 1 evento.')).toBeVisible()
    await expect(getPanel(page).getByRole('link', { name: `${tag} Surpresa` })).toBeVisible()
    await api('DELETE', `events/${event.id}`)
    await api('DELETE', `clients/${client.id}`)
  })
})
