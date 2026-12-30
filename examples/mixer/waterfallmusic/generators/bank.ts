import { generator as catchwater } from '@waterfallmusic/sdk/generators/catchwater'
import { generator as oxbow } from '@waterfallmusic/sdk/generators/oxbow'
import { generator as foamreader } from '@waterfallmusic/sdk/generators/foamreader'
import { generator as sunbreak } from '@waterfallmusic/sdk/generators/sunbreak'
import { generator as splitcurrent } from '@waterfallmusic/sdk/generators/splitcurrent'
import { generator as forklight } from '@waterfallmusic/sdk/generators/forklight'
import { generator as floodgate } from '@waterfallmusic/sdk/generators/floodgate'
import { generator as springheads } from '@waterfallmusic/sdk/generators/springheads'
import { generator as onedrop } from '@waterfallmusic/sdk/generators/onedrop'
import { generator as patchcreek } from '@waterfallmusic/sdk/generators/patchcreek'
import { generator as lockstep } from '@waterfallmusic/sdk/generators/lockstep'
import { generator as pebblegrid } from '@waterfallmusic/sdk/generators/pebblegrid'
import { generator as negspace } from '@waterfallmusic/sdk/generators/negspace'
import { generator as braided } from '@waterfallmusic/sdk/generators/braided'
import { generator as fishladder } from '@waterfallmusic/sdk/generators/fishladder'
import { generator as millrace } from '@waterfallmusic/sdk/generators/millrace'
import type { Patch, Generator, Hit } from '@waterfallmusic/sdk/generators/types'

export const generators: Record<string, Generator> = {
  catchwater,
  oxbow,
  foamreader,
  sunbreak,
  splitcurrent,
  forklight,
  floodgate,
  springheads,
  onedrop,
  patchcreek,
  lockstep,
  pebblegrid,
  negspace,
  braided,
  fishladder,
  millrace,
}

export type GeneratorId = string
export type GeneratorState = {
  active: GeneratorId | null
  layer?: boolean
  patches: Partial<Record<GeneratorId, Patch>>
}
export const generatorIds = Object.keys(generators) as GeneratorId[]
export const generatorDefaults = (g: Generator): Patch =>
  Object.fromEntries(g.dials.map(d => [d.key, d.value]))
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
    const { dials } = generators[id]!
    if (Object.keys(p).length !== dials.length) throw TypeError('Invalid generator controls')
    const checked: Patch = {}
    for (const dial of dials) {
      const value = p[dial.key]!
      if (
        !Number.isFinite(value) ||
        value < dial.min ||
        value > dial.max ||
        (Number.isInteger(dial.step) && !Number.isInteger(value))
      )
        throw RangeError('Check ' + id + ' ' + dial.label)
      checked[dial.key] = value
    }
    patches[id] = checked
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
