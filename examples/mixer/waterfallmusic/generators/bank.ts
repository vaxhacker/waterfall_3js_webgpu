import { deviceDefaults, readDevicePatch } from '@waterfallsim/sdk/parameters'
import type { Patch, Generator, Hit } from '@waterfallmusic/sdk/generators/types'

export const generators: Record<string, Generator> = {}

export type GeneratorId = string
export type GeneratorState = {
  active: GeneratorId | null
  layer?: boolean
  patches: Partial<Record<GeneratorId, Patch>>
}
export const generatorIds = Object.keys(generators) as GeneratorId[]
export const generatorDefaults = deviceDefaults
export function checkedGenerator(state: GeneratorState): GeneratorState {
  if (
    !state ||
    (state.layer !== undefined && typeof state.layer !== 'boolean') ||
    (state.active !== null && !generatorIds.includes(state.active)) ||
    typeof state.patches !== 'object' ||
    !state.patches ||
    Array.isArray(state.patches)
  )
    throw TypeError('Invalid MIDI generator')
  const patches: GeneratorState['patches'] = {}
  for (const id of Object.keys(state.patches) as GeneratorId[]) {
    const p = state.patches[id]
    if (!Object.hasOwn(generators, id) || typeof p !== 'object' || !p || Array.isArray(p))
      throw TypeError('Unknown MIDI generator')
    patches[id] = readDevicePatch(generators[id]!, p)
  }
  return { active: state.active, patches, ...(state.layer === undefined ? {} : { layer: state.layer }) }
}

// Exactly one immutable event list is used by piano roll, mixer, synth and ports.
export function generate(state: GeneratorState, length: number): Hit[] {
  if (!state.active) return []
  const g = generators[state.active]!
  const patch = state.patches[state.active] ?? generatorDefaults(g)
  return g
    .generate({ ...patch }, length)
    .filter(
      n =>
        Number.isFinite(n.at) &&
        n.at >= 0 &&
        n.at < length &&
        Number.isFinite(n.length) &&
        n.length > 0 &&
        Number.isInteger(n.note) &&
        n.note >= 0 &&
        n.note <= 127 &&
        Number.isFinite(n.velocity) &&
        n.velocity > 0,
    )
    .slice(0, 512)
    .map(n => ({
      ...n,
      velocity: Math.min(127, Math.max(1, Math.round(n.velocity))),
      length: Math.min(length - n.at, n.length),
    }))
}
