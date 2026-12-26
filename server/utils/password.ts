import type { ScryptOptions } from 'node:crypto'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/*
 * scrypt with one of the equivalent settings recommended by OWASP: N=2^14, r=8, p=5. It is the one with 16 MB of memory,
 * which leaves room in the 128 MB of a Worker. Argon2 does not exist in Workers, and PBKDF2 there stops far below
 * the recommended number of iterations.
 */
const COST = { ln: 14, r: 8, p: 5 }
const SALT_BYTES = 16
const KEY_BYTES = 32

function derive(password: string, salt: Buffer, { ln, r, p }: typeof COST): Promise<Buffer> {
  const N = 2 ** ln
  const options: ScryptOptions = { N, r, p, maxmem: 256 * N * r }
  return new Promise((resolve, reject) => {
    // Normalized because phones and computers may write the same accented letter in different ways.
    scrypt(password.normalize('NFKC'), salt, KEY_BYTES, options, (error, key) => error ? reject(error) : resolve(key))
  })
}

function format(cost: typeof COST, salt: Buffer, key: Buffer) {
  return `$scrypt$ln=${cost.ln},r=${cost.r},p=${cost.p}$${salt.toString('base64')}$${key.toString('base64')}`
}

/** The cost goes along with the hash, so changing it later does not break the passwords already stored. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES)
  return format(COST, salt, await derive(password, salt, COST))
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [, ln, r, p, salt, key] = /^\$scrypt\$ln=(\d+),r=(\d+),p=(\d+)\$([\w+/=]+)\$([\w+/=]+)$/.exec(hash) ?? []
  if (!salt || !key) throw new Error('Unknown password hash.')
  const expected = Buffer.from(key, 'base64')
  const actual = await derive(password, Buffer.from(salt, 'base64'), { ln: Number(ln), r: Number(r), p: Number(p) })
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

/** Checked when the e-mail does not exist, so the answer takes as long as for a wrong password. */
export const UNKNOWN_USER_HASH = format(COST, Buffer.alloc(SALT_BYTES), Buffer.alloc(KEY_BYTES))
