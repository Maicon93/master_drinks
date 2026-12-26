import type { Target } from '../../scripts/userAccounts.ts'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runSql } from '../../scripts/userAccounts.ts'

const WRANGLER = 'node_modules/.bin/wrangler'

export interface ProductionServer {
  url: string
  /** Its database, for the commands that manage users. */
  target: Target
  /** Changes the database of this server directly. */
  runSql: (command: string) => Record<string, unknown>[]
  stop: () => void
}

/** Starts the production build with its own temporary database, which stays empty unless `isFilled`. */
export async function startProduction(port: number, { isFilled = false } = {}): Promise<ProductionServer> {
  const storage = mkdtempSync(join(tmpdir(), 'master-drinks-'))
  const target: Target = ['--local', '--persist-to', storage]
  if (isFilled) {
    execFileSync(WRANGLER, ['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', storage], { stdio: 'ignore' })
    execFileSync('node', ['scripts/seed-content.ts', storage], { stdio: 'ignore' })
  }

  const child = spawn(WRANGLER, ['dev', '.output/server/index.mjs', '--assets', '.output/public', '--port', String(port), '--inspector-port', String(port + 1000), '--persist-to', storage], { stdio: 'ignore', detached: true })
  const server: ProductionServer = {
    target,
    url: `http://localhost:${port}`,
    runSql: command => runSql(target, [command])[0] ?? [],
    stop: () => void (child.pid && process.kill(-child.pid)),
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await fetch(server.url).then(response => response.ok, () => false)) return server
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  server.stop()
  throw new Error('The production build did not start.')
}
