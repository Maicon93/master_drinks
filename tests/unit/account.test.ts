import { describe, expect, it } from 'vitest'
import { getNetwork } from '../../server/utils/clientNetwork'
import { emailSchema, newPasswordSchema, passwordChangeSchema } from '../../shared/schemas/account'
import { getAdminRedirect } from '../../shared/utils/adminRedirect'

describe('getAdminRedirect', () => {
  it('goes back to the page asked for', () => {
    for (const path of ['/admin', '/admin/events?event=new&date=2030-01-01', '/admin/site?tab=drinks#top']) {
      expect(getAdminRedirect(path)).toBe(path)
    }
  })

  it('never leaves the admin', () => {
    for (const value of [
      undefined, null, '', ['/admin'], 'admin', 'https://example.com/admin', '//example.com/admin', '/\\example.com/admin', '\\\\example.com/admin',
      '/\t/example.com/admin', '/.//example.com/admin', '/admin/..//example.com', 'javascript:alert(1)', '/', '/administrator', '/api/admin/events', '/admin/../media/x', '//[', '/admin/login', '/admin/login?next=/admin/login', '/admin/login/',
    ]) expect(getAdminRedirect(value), String(value)).toBe('/admin')
  })
})

describe('getNetwork', () => {
  it('keeps IPv4 addresses apart', () => {
    expect(getNetwork('203.0.113.7')).toBe('203.0.113.7')
    expect(getNetwork('203.0.113.8')).not.toBe(getNetwork('203.0.113.7'))
  })

  it('counts a whole IPv6 connection as one', () => {
    expect(getNetwork('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(getNetwork('2001:db8:1:2::1'))
    expect(getNetwork('2001:db8::a:b:c:d')).toBe(getNetwork('2001:db8::b:b:c:d'))
    expect(getNetwork('2001:db8:1:3::1')).not.toBe(getNetwork('2001:db8:1:2::1'))
  })
})

describe('account schemas', () => {
  it('writes every e-mail in the same way', () => {
    expect(emailSchema.parse(' Teste@Example.com ')).toBe('teste@example.com')
    expect(emailSchema.safeParse('teste').success).toBe(false)
  })

  it('accepts any password with at least 6 characters', () => {
    for (const password of ['123456', 'aaaaaa', 'ção 😀!', '\' or 1=1', '      ', 'x'.repeat(128)]) expect(newPasswordSchema.parse(password)).toBe(password)
    expect(newPasswordSchema.safeParse('12345').error?.issues[0]?.message).toBe('Use pelo menos 6 caracteres.')
    expect(newPasswordSchema.safeParse('x'.repeat(129)).success).toBe(false)
  })

  it('explains what is wrong with a password change', () => {
    const change = { currentPassword: 'abc123', newPassword: 'def456', confirmation: 'def456' }
    expect(passwordChangeSchema.safeParse(change).success).toBe(true)
    expect(passwordChangeSchema.safeParse({ ...change, confirmation: 'x' }).error?.issues[0]?.path).toEqual(['confirmation'])
  })
})
