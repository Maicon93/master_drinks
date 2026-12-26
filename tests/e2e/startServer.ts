/*
 * Starts a development server for the browser tests, with a new database that has only the default content and
 * one user.
 */
import { execFileSync, spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
import { createUser } from '../../scripts/userAccounts.ts'
import { mainUser, OUTPUT_FOLDER, PORT, STORAGE_FOLDER, target } from './server.ts'

rmSync(STORAGE_FOLDER, { recursive: true, force: true })
execFileSync('node_modules/.bin/wrangler', ['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', STORAGE_FOLDER], { stdio: 'ignore' })
execFileSync('node', ['scripts/seed-content.ts', STORAGE_FOLDER], { stdio: 'inherit' })
await createUser(target, mainUser.email, mainUser.password)

const server = spawn('node_modules/.bin/nuxt', ['dev', '--port', String(PORT), '--host', 'localhost'], {
  stdio: 'inherit',
  env: { ...process.env, MASTER_DRINKS_WORKSPACE: OUTPUT_FOLDER, NUXT_DEVTOOLS_ENABLED: 'false', NUXT_TELEMETRY_DISABLED: '1' },
})
server.on('exit', code => process.exit(code ?? 0))
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => server.kill(signal))
