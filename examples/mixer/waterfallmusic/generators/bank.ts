import * as rainradar from '@waterfallsim/sdk/patterns/rainradar'
import * as junglegym from '@waterfallsim/sdk/patterns/junglegym'
import * as notemotel from '@waterfallsim/sdk/patterns/notemotel'
import {
  deviceDefaults,
  readDevicePatch,
  pitchedDials,
  kitDials,
  kitPrograms,
  type PulsePattern,
  type PulseGenerator,
} from '@waterfallsim/sdk/parameters'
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
import { generator as rill } from '@waterfallmusic/sdk/generators/rill'
import { generator as ricochet } from '@waterfallmusic/sdk/generators/ricochet'
import { generator as fourfalls } from '@waterfallmusic/sdk/generators/fourfalls'
import { generator as ebb } from '@waterfallmusic/sdk/generators/ebb'
import { generator as mistcell } from '@waterfallmusic/sdk/generators/mistcell'
import { generator as acidrain } from '@waterfallmusic/sdk/generators/acidrain'
import { generator as tributary } from '@waterfallmusic/sdk/generators/tributary'
import { generator as meander } from '@waterfallmusic/sdk/generators/meander'
import { generator as pitchpool } from '@waterfallmusic/sdk/generators/pitchpool'
import { generator as roadbook } from '@waterfallmusic/sdk/generators/roadbook'
import { generator as spinrack } from '@waterfallmusic/sdk/generators/spinrack'
import { generator as luckycrate } from '@waterfallmusic/sdk/generators/luckycrate'
import { generator as hexaflow } from '@waterfallmusic/sdk/generators/hexaflow'
import type { Patch, Generator, Hit } from '@waterfallmusic/sdk/generators/types'

// Only numeric models are imported here. Hosts supply the Lit composition.
function patternGenerator(
  id: string,
  title: string,
  { device, generate }: { device: PulsePattern; generate: PulseGenerator },
  drums: boolean,
): Generator {
  const kit = kitDials('Track MIDI')[0]
  const banks = [...(kit?.choices ?? ['Track MIDI']), 'Synth drums']
  return {
    id,
    title,
    sharedFace: device.id,
    accent: device.accent,
    help: device.help,
    ...(device.routable ? { routable: device.routable } : {}),
    ...(drums ? { synthKit: banks.length - 1 } : {}),
    dials: drums
      ? [
          {
            key: 'voiceKit',
            label: 'Drum kit',
            sourceMenu: true,
            min: 0,
            max: banks.length - 1,
            value: 1,
            step: 1,
            choices: banks,
          },
          ...device.dials,
        ]
      : [
          ...pitchedDials(),
          {
            key: 'stepSource',
            label: 'Step input',
            min: 0,
            max: 1,
            value: 0,
            step: 1,
            choices: ['Pulse', 'Track steps'],
          },
          ...device.dials,
        ],
    presets: drums ? kitPrograms(device.presets) : device.presets,
    generate,
  }
}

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
  rill,
  ricochet,
  fourfalls,
  ebb,
  mistcell,
  acidrain,
  tributary,
  meander,
  pitchpool,
  roadbook: { ...roadbook, dials: [...pitchedDials(), ...roadbook.dials] },
  spinrack,
  luckycrate,
  hexaflow,
  rainradar: patternGenerator('rainradar', 'Rain Radar', rainradar, true),
  junglegym: patternGenerator('junglegym', 'Jungle Gym', junglegym, true),
  notemotel: patternGenerator('notemotel', 'Note Water Motel', notemotel, false),
}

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
export function generate(state: GeneratorState, length: number, input?: readonly Hit[]): Hit[] {
  if (!state.active) return []
  const g = generators[state.active]!
  const patch = state.patches[state.active] ?? generatorDefaults(g)
  const hits = g
    .generate({ ...patch }, length, input)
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
  // A MIDI release names only the pitch. End a held note before it repeats.
  const held = new Map<number, Hit>()
  for (const hit of [...hits].sort((a, b) => a.at - b.at)) {
    const key = (hit.channelOverride ?? 0) * 128 + hit.note
    const last = held.get(key)
    if (last && last.at < hit.at) last.length = Math.min(last.length, hit.at - last.at)
    held.set(key, hit)
  }
  return hits
}
