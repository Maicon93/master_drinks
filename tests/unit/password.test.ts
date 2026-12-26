import { scryptSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { hashPassword, UNKNOWN_USER_HASH, verifyPassword } from '../../server/utils/password'

describe('passwords', () => {
  it('accepts only the right password', async () => {
    const hash = await hashPassword('a made-up phrase')
    expect(hash).toMatch(/^\$scrypt\$ln=14,r=8,p=5\$[\w+/=]{24}\$[\w+/=]{44}$/)
    expect(await verifyPassword('a made-up phrase', hash)).toBe(true)
    for (const wrong of ['', 'A made-up phrase', 'a made-up phrase ']) expect(await verifyPassword(wrong, hash)).toBe(false)
  })

  it('never writes the same hash twice', async () => {
    expect(await hashPassword('a made-up phrase')).not.toBe(await hashPassword('a made-up phrase'))
  })

  it('accepts the same accented letter from any keyboard', async () => {
    expect(await verifyPassword('coqueteis\u0301 e coração'.normalize('NFD'), await hashPassword('coqueteis\u0301 e coração'.normalize('NFC')))).toBe(true)
  })

  it('uses the cost stored with the hash', async () => {
    const salt = Buffer.from('0123456789abcdef')
    const key = scryptSync('older password', salt, 32, { N: 1024, r: 8, p: 1 })
    const hash = `$scrypt$ln=10,r=8,p=1$${salt.toString('base64')}$${key.toString('base64')}`
    expect(await verifyPassword('older password', hash)).toBe(true)
    expect(await verifyPassword('another password', hash)).toBe(false)
  })

  it('has a hash with the same cost for unknown users, which no password matches', async () => {
    expect(UNKNOWN_USER_HASH).toContain('ln=14,r=8,p=5')
    expect(await verifyPassword('', UNKNOWN_USER_HASH)).toBe(false)
  })

  it('refuses to work with anything else', async () => {
    await expect(verifyPassword('x', 'plain text')).rejects.toThrow('Unknown password hash.')
  })
})
