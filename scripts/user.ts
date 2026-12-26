/*
 * Manages who may use the admin. Asks for the e-mail and the password, which is never shown nor stored.
 *   node scripts/user.ts create [--remote]
 *   node scripts/user.ts reset-password [--remote]
 * Changes the local database, or the one on Cloudflare with `--remote`.
 */
import type { Target } from './userAccounts.ts'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { parseArgs } from 'node:util'
import { emailSchema, newPasswordSchema } from '../shared/schemas/account.ts'
import { createUser, resetPassword } from './userAccounts.ts'

function stop(message: string): never {
  console.error(message)
  process.exit(1)
}

function readArguments() {
  try {
    return parseArgs({ allowPositionals: true, options: { remote: { type: 'boolean' } } })
  }
  catch {
    return stop('Unknown option. The e-mail and the password are typed afterwards, never here.')
  }
}

const { values, positionals: [action, ...extra] } = readArguments()
if ((action !== 'create' && action !== 'reset-password') || extra.length) stop('Use: node scripts/user.ts create|reset-password [--remote]')
if (!process.stdin.isTTY || !process.stdout.isTTY) stop('Run this in a terminal: the password must be typed.')

const target: Target = values.remote ? ['--remote'] : ['--local']
console.log(`Database: ${values.remote ? 'Cloudflare (remote)' : 'this computer (local)'}`)

let isHidden = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!isHidden) process.stdout.write(chunk)
    done()
  },
})
const prompt = createInterface({ input: process.stdin, output, terminal: true })
prompt.on('SIGINT', () => stop('\nCancelled.'))

async function askHidden(question: string) {
  process.stdout.write(question)
  isHidden = true
  const answer = await prompt.question('')
  isHidden = false
  process.stdout.write('\n')
  return answer
}

const email = emailSchema.safeParse(await prompt.question('E-mail: '))
if (!email.success) stop(email.error.issues[0]!.message)
const password = newPasswordSchema.safeParse(await askHidden('Password (hidden): '))
if (!password.success) stop(password.error.issues[0]!.message)
if (await askHidden('Type it again: ') !== password.data) stop('The passwords are different. Nothing changed.')
prompt.close()

try {
  if (action === 'create') {
    if (!await createUser(target, email.data, password.data)) stop('There is already a user with this e-mail. To change the password use reset-password.')
    console.log('User created.')
  }
  else {
    if (!await resetPassword(target, email.data, password.data)) stop('There is no user with this e-mail.')
    console.log('Password changed. Every session of this user ended.')
  }
}
catch (error) {
  // The message of the error includes the whole command, so only what wrangler answered is shown.
  const { stdout, stderr } = error as { stdout?: string, stderr?: string }
  stop(`The database refused the change. Did you run the migrations?\n${[stdout, stderr].filter(Boolean).join('\n') || 'Wrangler did not start.'}`)
}
