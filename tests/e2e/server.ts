import type { Target } from '../../scripts/userAccounts.ts'

/** Groups of tests that run at the same time, each with its own server, port and database. */
export const lanes = ['chromium', 'webkit']

export const lane = process.env.E2E_LANE ?? lanes[0]!

/** Away from the usual server, which has the real data. */
export const PORT = 3105 + lanes.indexOf(lane)
export const BASE_URL = `http://localhost:${PORT}`
export const SERVER_START_TIMEOUT = 180_000

/** Everything the browser tests write. It is outside version control and can be deleted at any time. */
export const OUTPUT_FOLDER = `.e2e/${lane}`
export const STORAGE_FOLDER = `${OUTPUT_FOLDER}/storage`

export const target: Target = ['--local', '--persist-to', STORAGE_FOLDER]

/** Cookies of the user that most tests use. */
export const SIGNED_IN_STATE = `${OUTPUT_FOLDER}/signed-in.json`
export const mainUser = { email: 'main@example.com', password: 'abc123' }
