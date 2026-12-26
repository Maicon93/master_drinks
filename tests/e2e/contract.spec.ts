import type { Page } from '@playwright/test'
import { expect, expectNoSidewaysScroll, expectPanels, getField, getPanel, readPdf, save, squeeze, test, TEST_CNPJ, TEST_CPF } from './support'

const company = {
  name: 'Bar Exemplo Ltda',
  document: TEST_CNPJ,
  address: 'Rua do Bar, 10, Cidade Exemplo/SC',
  representativeName: 'Dono Exemplo',
  representativeDocument: TEST_CPF,
  signatureCity: 'Cidade Exemplo/SC',
}
const event = {
  date: '2030-09-07',
  time: '19:00',
  durationMinutes: 240,
  venue: 'Salão Exemplo',
  address: 'Rua do Salão, 50',
  city: 'Cidade Exemplo',
  state: 'SC',
  guestCount: 80,
  drinks: ['Negroni', 'Aperol Spritz'],
  bartenderCount: 2,
  grossAmountCents: 350_050,
  paymentTerms: '50% na assinatura e 50% na entrega do serviço',
}
const address = { address: 'Rua do Cliente, 200', city: 'Cidade Exemplo', state: 'SC', phone: '00000000000' }

const dialogOf = (page: Page) => page.getByRole('dialog', { name: 'Gerar contrato' })

/** Reads the PDF behind the button, without opening another tab. */
async function readDraft(page: Page, button: 'Abrir PDF' | 'Gerar mesmo assim') {
  const href = await dialogOf(page).getByRole('link', { name: button }).getAttribute('href')
  const response = await page.request.get(href!)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toBe('application/pdf')
  expect(response.headers()['cache-control']).toContain('no-store')
  return squeeze(await readPdf(await response.body()))
}

test.describe('Contract', () => {
  test.beforeEach(({ api }) => api('PUT', 'company', company))

  const cases = [
    { kind: 'person', hasDraftBeer: false },
    { kind: 'person', hasDraftBeer: true },
    { kind: 'company', hasDraftBeer: false },
    { kind: 'company', hasDraftBeer: true },
  ] as const
  for (const { kind, hasDraftBeer } of cases) {
    test(`for a ${kind}, ${hasDraftBeer ? 'with' : 'without'} draft beer`, async ({ page, api, tag }) => {
      const name = `${tag} Contratante`
      const client = await api('POST', 'clients', kind === 'person'
        ? { kind, name, document: TEST_CPF, ...address }
        : { kind, name, document: TEST_CNPJ, representativeName: 'Representante Exemplo', representativeDocument: TEST_CPF, ...address })
      const { id } = await api('POST', 'events', { ...event, title: `${tag} Evento`, clientId: client.id, hasDraftBeer, waiterCount: hasDraftBeer ? 1 : 0 })

      await page.goto(`/admin/events?event=${id}`)
      await getPanel(page).getByRole('button', { name: 'Gerar contrato do modelo' }).click()
      await expect(dialogOf(page).getByText('Todos os dados do contrato estão preenchidos.')).toBeVisible()
      await dialogOf(page).getByLabel('Data da assinatura').fill('01/08/2030')
      await expect(dialogOf(page).getByRole('link', { name: 'Abrir PDF' })).toHaveAttribute('href', /signatureDate=2030-08-01/)
      const text = await readDraft(page, 'Abrir PDF')

      const expected = [name, 'Bar Exemplo Ltda', TEST_CNPJ, '7 de setembro de 2030', '1 de agosto de 2030', 'Salão Exemplo', 'Negroni', 'Aperol Spritz', '3.500,50', '80 pessoas']
      if (kind === 'company') expected.push('Representante Exemplo')
      for (const value of expected) expect.soft(text.toLowerCase()).toContain(squeeze(value).toLowerCase())
      expect(text).toContain(kind === 'person' ? '529.982.247-25' : '11.222.333/0001-81')
      expect(/chopp/i.test(text)).toBe(hasDraftBeer)
      expect(text).not.toMatch(/\{\{|\}\}|undefined|null|NaN/)

      await api('DELETE', `events/${id}`)
      await api('DELETE', `clients/${client.id}`)
    })
  }

  test('lists what is missing, leads to each field and goes on', async ({ page, api, tag }) => {
    const client = await api('POST', 'clients', { kind: 'person', name: `${tag} Incompleto`, ...address, address: null })
    const { id } = await api('POST', 'events', { ...event, title: `${tag} Incompleto`, clientId: client.id, guestCount: null, waiterCount: 0 })
    await page.goto(`/admin/events?event=${id}`)
    await getPanel(page).getByRole('button', { name: 'Gerar contrato do modelo' }).click()
    const dialog = dialogOf(page)
    await expect(dialog.locator('li')).toHaveCount(3)
    await expect(dialog.locator('li')).toContainText(['CPF do cliente', 'Endereço do cliente', 'Quantidade de pessoas'])
    // It can be printed anyway, with a line to fill in by hand.
    expect(await readDraft(page, 'Gerar mesmo assim')).toMatch(/_{5,}/)

    await dialog.getByRole('button', { name: 'Quantidade de pessoas' }).click()
    await expect(getField(getPanel(page), 'guestCount')).toBeFocused()
    await getField(getPanel(page), 'guestCount').fill('90')
    await getPanel(page).getByRole('button', { name: 'Salvar e gerar contrato do modelo' }).click()
    await expect(dialog.locator('li')).toHaveCount(2)

    await dialog.getByRole('button', { name: 'CPF do cliente' }).click()
    await expectPanels(page, 2)
    await expect(getField(getPanel(page), 'document')).toBeFocused()
    await getField(getPanel(page), 'document').pressSequentially('52998224725')
    await getField(getPanel(page), 'address').fill('Rua do Cliente, 200')
    await save(page)
    await expect(dialog.getByText('Todos os dados do contrato estão preenchidos.')).toBeVisible()
    expect(await readDraft(page, 'Abrir PDF')).toContain('90pessoas')
    await api('DELETE', `events/${id}`)
    await api('DELETE', `clients/${client.id}`)
  })

  test('without a client asks for one', async ({ page, api, tag }) => {
    const { id } = await api('POST', 'events', { title: `${tag} Vazio`, date: '2030-10-01' })
    await page.goto(`/admin/events?event=${id}`)
    await getPanel(page).getByRole('button', { name: 'Gerar contrato do modelo' }).click()
    await expect(dialogOf(page).getByRole('button', { name: 'Cliente', exact: true })).toBeVisible()
    expect(await readDraft(page, 'Gerar mesmo assim')).not.toMatch(/undefined|null|NaN/)
    await api('DELETE', `events/${id}`)
  })

  test('the company data is edited in the contract page', async ({ page, api }) => {
    await page.goto('/admin/contract-template')
    await expect(page.locator('.contract-preview')).toBeVisible()
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: 'Editar dados da empresa' }).click()
    const panel = getPanel(page)
    await getField(panel, 'document').fill('11.222.333/0001-80')
    await save(page)
    await expect(panel.getByText('CNPJ inválido.')).toBeVisible()
    await getField(panel, 'document').fill('')
    await getField(panel, 'document').pressSequentially('11222333000181')
    await getField(panel, 'representativeName').fill('Outra Pessoa Exemplo')
    await save(page)
    await expectPanels(page, 0)
    await expect(page.locator('.contract-preview')).toContainText('Outra Pessoa Exemplo')
    expect(await api('GET', 'company')).toMatchObject({ document: '11222333000181', representativeName: 'Outra Pessoa Exemplo' })
  })
})
