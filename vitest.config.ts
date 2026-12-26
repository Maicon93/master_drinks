import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const alias = { '#shared': fileURLToPath(new URL('./shared', import.meta.url)) }

export default defineConfig({
  test: {
    projects: [
      // Far from Brazil on purpose: dates must not depend on the time zone of the machine.
      { resolve: { alias }, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'], env: { TZ: 'Pacific/Kiritimati' } } },
      { resolve: { alias }, test: { name: 'production', include: ['tests/production/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 90_000 } },
    ],
  },
})
