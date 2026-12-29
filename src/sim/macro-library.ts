import { macroKeys, primaryMacroCount, type MacroKey } from '@waterfallsim/studio/scene/macro-dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export interface MacroPreset {
  readonly name: string
  readonly positions: readonly number[]
}

export interface MacroLibrary {
  // Keep the wire key used by existing scenes, links and stored setups.
  readonly takes: readonly MacroPreset[]
}

export const presetLimit = 16
export const presetNameLimit = 28
export const emptyLibrary: MacroLibrary = Object.freeze({ takes: Object.freeze([]) })

/** Earlier saves can include locks, partial recall and randomization settings.
 * Keep every named position. Recall always uses the exact values shown. */
export function readLibrary(value: unknown): MacroLibrary {
  if (value === undefined) return emptyLibrary
  const invalid = () => Error('Invalid macro presets')
  if (!value || typeof value !== 'object' || !('takes' in value)) throw invalid()
  const { takes } = value
  if (!Array.isArray(takes) || takes.length > presetLimit) throw invalid()
  if (!takes.length) return emptyLibrary
  const names = new Set<string>()
  return {
    takes: takes.map((item: unknown) => {
      if (!item || typeof item !== 'object') throw invalid()
      const { name, positions } = item as Record<string, unknown>
      if (
        typeof name !== 'string' || !name.trim() || name.length > presetNameLimit ||
        names.has(name.trim().toLowerCase()) || !Array.isArray(positions) ||
        positions.length < primaryMacroCount || positions.length > macroKeys.length
      ) throw invalid()
      names.add(name.trim().toLowerCase())
      return {
        name: name.trim(),
        positions: Array.from(positions, (v: unknown) => {
          if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) throw invalid()
          return v
        }),
      }
    }),
  }
}

export function saveMacroPreset(s: Settings, count: number, name: string): MacroLibrary {
  const takes = [...s.macroLibrary.takes]
  const id = name.trim().toLowerCase()
  const index = takes.findIndex((p) => p.name.toLowerCase() === id)
  takes[index < 0 ? takes.length : index] = { name, positions: macroKeys.slice(0, count).map((key) => s[key]) }
  return readLibrary({ takes })
}

export function macroPresetPatch(positions: readonly number[], count: number) {
  const patch: Partial<Record<MacroKey, number>> = {}
  for (const [i, key] of macroKeys.entries()) {
    if (i >= count || i >= positions.length) break
    patch[key] = positions[i]!
  }
  return patch
}
