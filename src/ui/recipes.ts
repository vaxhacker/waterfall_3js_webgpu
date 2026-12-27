import { arrive, type Source } from '../sim/arrival'
import type { Settings } from '../sim/settings'

export type Recipe<T extends object = Settings> = {
  name: string
  patch: Partial<T>
  /** Optional for presets which also install non-conflicting routes.
   * Evaluate only on explicit Apply, with the current authored state. */
  resolve?: (state: T) => Partial<T>
  matches?: (state: T) => boolean
  /** Subsets of a broader bank can match unrelated edits. Only identify
   * these as current when the user explicitly applied that subset. */
  partial?: boolean
  description?: string
  group?: string
}
export type Recipes<T extends object> = Readonly<Record<string, Partial<T>>> | readonly Recipe<T>[]

export interface RecipeBank<T extends object = Settings> {
  recipes: Recipes<T>
  base?: Partial<T>
  preserve?: readonly (keyof T)[]
  level?: Source
  label?: string
}

export function matchesRecipe<T extends object>(settings: T, patch: Partial<T>) {
  for (const raw in patch) if (Object.hasOwn(patch, raw) && settings[raw] !== patch[raw]) return false
  return true
}

export function asList<T extends object>(recipes: Recipes<T>): readonly Recipe<T>[] {
  if (Array.isArray(recipes)) return recipes
  return Object.entries(recipes as Readonly<Record<string, Partial<T>>>).map(([name, patch]) => ({
    name,
    patch,
  }))
}

export function prepareRecipe<T extends object>(entry: Recipe<T>, base?: Partial<T>, preserve?: readonly (keyof T)[]) {
  const patch = { ...base, ...entry.patch }
  for (const key of preserve ?? []) delete patch[key]
  return { ...entry, patch }
}

/** Resolve once, at the point of recall. Browsing only reads the prepared patch. */
export function recallRecipe<T extends object>(item: Recipe<T>, settings?: T, preserve?: readonly (keyof T)[], level?: Source, scene?: object) {
  const changes = settings && item.resolve ? { ...item.resolve(settings) } : { ...item.patch }
  for (const key of preserve ?? []) delete changes[key]
  return level ? arrive(settings as unknown as Settings, level, item.name, changes as Partial<Settings>, undefined, scene) : changes
}
