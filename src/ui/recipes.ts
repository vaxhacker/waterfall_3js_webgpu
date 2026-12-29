import { arrive, type Source } from '@waterfallsim/studio/scene/arrival'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export type Recipe<T extends object = Settings> = {
  name: string
  patch: Partial<T>
  /** Optional for presets which also install non-conflicting routes.
   * Evaluate only on explicit Apply, with the current authored state. */
  resolve?: (state: T, time?: number) => Partial<T>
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
  preserve?: readonly (keyof T)[] | ((settings: T) => readonly (keyof T)[] | undefined)
  level?: Source | ((settings: T) => Source | undefined)
  label?: string
}

export function preservedKeys<T extends object>(bank: RecipeBank<T> | undefined, settings?: T) {
  const keys = bank?.preserve
  return typeof keys === 'function' ? settings && keys(settings) : keys
}

export function recipeLevel<T extends object>(bank: RecipeBank<T> | undefined, settings?: T) {
  const level = bank?.level
  return typeof level === 'function' ? settings && level(settings) : level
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
export function recallRecipe<T extends object>(item: Recipe<T>, settings?: T, bank?: RecipeBank<T>, scene?: object, time?: number) {
  const changes = settings && item.resolve ? { ...item.resolve(settings, time) } : { ...item.patch }
  for (const key of preservedKeys(bank, settings) ?? []) delete changes[key]
  const level = recipeLevel(bank, settings)
  return level && settings ? arrive(settings as unknown as Settings, level, item.name, changes as Partial<Settings>, undefined, scene) : changes
}
