/*
 * Starts a development server for the browser tests, with a new database that has only the default content.
 * It must be a development server, because the admin is blocked in production builds.
 */
import { execFileSync, spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
import { OUTPUT_FOLDER, PORT } from './server.ts'

const storage = `${OUTPUT_FOLDER}/storage`
rmSync(storage, { recursive: true, force: true })
execFileSync('node_modules/.bin/wrangler', ['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', storage], { stdio: 'ignore' })
execFileSync('node', ['scripts/seed-content.ts', storage], { stdio: 'inherit' })

const server = spawn('node_modules/.bin/nuxt', ['dev', '--port', String(PORT), '--host', 'localhost'], {
  stdio: 'inherit',
  env: { ...process.env, MASTER_DRINKS_WORKSPACE: OUTPUT_FOLDER, NUXT_DEVTOOLS_ENABLED: 'false', NUXT_TELEMETRY_DISABLED: '1' },
})
server.on('exit', code => process.exit(code ?? 0))
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => server.kill(signal))
