import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { hashPassword } from '../server/utils/password.ts'

/** Which database to change, as options of `wrangler d1 execute`: `--remote`, or `--local` with an optional folder. */
export type Target = ['--remote'] | ['--local'] | ['--local', '--persist-to', string]

function quote(value: string) {
  return `'${value.replaceAll('\'', '\'\'')}'`
}

/** Only the hash of a password ever gets here. Returns the rows of each statement. */
export function runSql(target: Target, statements: string[]): Record<string, unknown>[][] {
  const output = execFileSync('node_modules/.bin/wrangler', ['d1', 'execute', 'DB', ...target, '--yes', '--json', '--command', statements.join(';\n')], {
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'pipe'],
    // Otherwise wrangler may keep the whole command, with the hash, in its log.
    env: { ...process.env, WRANGLER_LOG_PATH: '/dev/null' },
  })
  return (JSON.parse(output) as { results: Record<string, unknown>[] }[]).map(({ results }) => results)
}

/** Returns `false` if there is already a user with this e-mail. */
export async function createUser(target: Target, email: string, password: string): Promise<boolean> {
  const values = [quote(randomUUID()), quote(email), quote(await hashPassword(password)), Date.now(), Date.now()]
  const [created] = runSql(target, [
    `insert into users (id, email, password_hash, created_at, updated_at) values (${values.join(', ')}) on conflict (email) do nothing returning id`,
  ])
  return !!created?.length
}

/** Also ends every session of the user and removes the blocks for wrong passwords. Returns `false` if there is no such user. */
export async function resetPassword(target: Target, email: string, password: string): Promise<boolean> {
  const [updated] = runSql(target, [
    `update users set password_hash = ${quote(await hashPassword(password))}, updated_at = ${Date.now()} where email = ${quote(email)} returning id`,
    `delete from sessions where user_id in (select id from users where email = ${quote(email)})`,
    'delete from login_attempts',
  ])
  return !!updated?.length
}
