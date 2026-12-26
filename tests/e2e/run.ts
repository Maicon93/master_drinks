/*
 * Runs the browser tests of each engine at the same time, each with its own server and database.
 *   node tests/e2e/run.ts [chromium|webkit] [options of `playwright test`]
 */
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { lanes } from './server.ts'

const [first, ...rest] = process.argv.slice(2)
const isLane = first !== undefined && lanes.includes(first)
const options = isLane ? rest : process.argv.slice(2)

const codes = await Promise.all((isLane ? [first] : lanes).map((lane) => {
  const child = spawn('node_modules/.bin/playwright', ['test', ...options], { env: { ...process.env, E2E_LANE: lane }, stdio: ['ignore', 'pipe', 'pipe'] })
  for (const stream of [child.stdout, child.stderr]) createInterface({ input: stream }).on('line', line => console.log(`[${lane}] ${line}`))
  for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => child.kill(signal))
  return new Promise<number>(resolve => child.on('exit', code => resolve(code ?? 1)))
}))
process.exit(Math.max(...codes))
