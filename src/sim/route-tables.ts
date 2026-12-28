import type { Parameter, Settings } from './settings'

/** All sparse per-destination settings. Reset, migration, history, locks
 * and destructive replacements must travel together when this list grows. */
export const routeTables = ['routes', 'routeAmounts', 'routeRanges', 'chainLanes', 'chainFollowers'] as const
type Tables = Pick<Settings, typeof routeTables[number]>

/** Forget the entire assignment. Ordinary disconnect only clears the bit. */
export function withoutRoutes(base: Tables, keys: readonly Parameter[]): Tables {
  const tables = {} as Tables
  for (const name of routeTables) {
    const entries = { ...base[name] }
    for (const key of keys) delete entries[key]
    Object.assign(tables, { [name]: entries })
  }
  return tables
}
