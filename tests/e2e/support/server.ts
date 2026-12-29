/**
 * Where the site under test lives. `E2E_PORT` lets two copies of the repository run their tests
 * at the same time: each port has a database of its own.
 *
 * @module tests/e2e/support/server
 */

/** Port of the site under test. */
export const PORT = Number(process.env.E2E_PORT ?? 3100)

/** Its address. */
export const ORIGIN = `http://localhost:${PORT}`

/** Its database, created anew for every run. */
export const DATABASE = `sochtemsya_e2e_${PORT}`
