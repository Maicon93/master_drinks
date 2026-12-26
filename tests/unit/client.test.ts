import { describe, expect, it } from 'vitest'
import { clientSchema, companySchema } from '../../shared/schemas/client'
import { findSameDocument, searchClients } from '../../shared/utils/clients'

const person = clientSchema.parse({ kind: 'person', name: ' João Exemplo ', document: '529.982.247-25', phone: '(00) 00000-0000' })
const company = clientSchema.parse({ kind: 'company', name: 'Empresa Exemplo Ltda', document: '11.222.333/0001-81', representativeName: 'Representante' })

describe('clientSchema', () => {
  it('needs only the name', () => {
    expect(clientSchema.parse({ kind: 'person', name: 'Ana' })).toMatchObject({ name: 'Ana', document: null, phone: null, email: null })
    expect(clientSchema.safeParse({ kind: 'person', name: ' ' }).success).toBe(false)
  })

  it('stores documents and phones without punctuation', () => {
    expect(person).toMatchObject({ name: 'João Exemplo', document: '52998224725', phone: '00000000000' })
  })

  it('takes a CPF for a person and a CNPJ for a company', () => {
    expect(clientSchema.safeParse({ kind: 'company', name: 'x', document: '52998224725' }).error?.issues[0]).toMatchObject({ path: ['document'], message: 'CNPJ inválido.' })
    expect(clientSchema.safeParse({ kind: 'person', name: 'x', document: '11222333000181' }).error?.issues[0]).toMatchObject({ path: ['document'], message: 'CPF inválido.' })
    expect(clientSchema.safeParse({ kind: 'company', name: 'x', representativeDocument: '52998224700' }).success).toBe(false)
  })

  it('keeps a representative only for companies', () => {
    expect(clientSchema.parse({ ...company, kind: 'person', document: null }).representativeName).toBeNull()
    expect(company.representativeName).toBe('Representante')
  })

  it('refuses phones without area code and wrong e-mails', () => {
    expect(clientSchema.safeParse({ kind: 'person', name: 'x', phone: '99999-0000' }).success).toBe(false)
    expect(clientSchema.safeParse({ kind: 'person', name: 'x', email: 'x@' }).success).toBe(false)
  })
})

describe('companySchema', () => {
  it('can be saved in parts, with valid documents', () => {
    expect(companySchema.parse({ name: 'Empresa' })).toMatchObject({ name: 'Empresa', document: null })
    expect(companySchema.safeParse({ document: '52998224725' }).success).toBe(false)
  })
})

describe('looking for clients', () => {
  const clients = [{ ...person, id: '1' }, { ...company, id: '2' }]
  const find = (query: string) => searchClients(clients, query).map(client => client.id)

  it('finds by name, document and phone', () => {
    expect(find('')).toEqual(['1', '2'])
    expect(find('joao')).toEqual(['1'])
    expect(find('ltda empresa')).toEqual(['2'])
    expect(find('529.982')).toEqual(['1'])
    expect(find('11.222.333/0001')).toEqual(['2'])
    expect(find('(00) 0000')).toEqual(['1'])
    expect(find('nada')).toEqual([])
  })

  it('finds a repeated document, except the client itself', () => {
    expect(findSameDocument(clients, '52998224725')?.id).toBe('1')
    expect(findSameDocument(clients, '52998224725', '1')).toBeUndefined()
    expect(findSameDocument(clients, null)).toBeUndefined()
  })
})
