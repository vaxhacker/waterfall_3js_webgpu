import * as rainradar from '@waterfallmusic/sdk/constellation/rainradar'
import * as junglegym from '@waterfallmusic/sdk/constellation/junglegym'
import * as notemotel from '@waterfallmusic/sdk/constellation/notemotel'
import {
  deviceDefaults,
  readDevicePatch,
  pitchedDials,
  kitDials,
  kitPrograms,
  type PulsePattern,
  type PulseGenerator,
} from '@waterfallmusic/sdk/constellation/parameters'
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
import type { StepSequence } from '@waterfallmusic/sdk/sequence'
import type { Patch, Generator, Hit } from '@waterfallmusic/sdk/generators/types'

// Only numeric models are imported here. Hosts supply the Lit composition.
function patternGenerator(
  id: string,
  title: string,
  { device, generate }: { device: PulsePattern; generate: PulseGenerator },
  drums: boolean,
): Generator {
  return {
    id,
    title,
    sharedFace: device.id,
    accent: device.accent,
    help: device.help,
    ...(device.routable ? { routable: device.routable } : {}),
    dials: drums
      ? [...kitDials('Track MIDI'), ...device.dials]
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
    face: ({ html, patternFace, patch, change, tick, length, notes, input }) =>
      patternFace?.({
        editor: true,
        // A conditional rest is silent. Only a genuinely empty row uses the pulse fallback.
        patch: patch.stepSource && !input?.length && !notes.length ? { ...patch, stepSource: 0 } : patch,
        change,
        tick,
        length,
        notes: drums ? notes : (input ?? []),
        targets: [],
      }) ?? html``,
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
  millrace,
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
export function phraseLength(state: GeneratorState) {
  return state.active === 'junglegym' && state.patches.junglegym?.soundVersion ? junglegym.phrase : 0
}
export const generatorIds = Object.keys(generators) as GeneratorId[]
export const generatorDefaults = (g: Generator): Patch => deviceDefaults(g)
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
  if (state.active === 'junglegym' && !patches.junglegym)
    patches.junglegym = generatorDefaults(generators.junglegym!)
  return { active: state.active, patches, ...(state.layer === undefined ? {} : { layer: state.layer }) }
}

// Exactly one immutable event list is used by piano roll, mixer, synth and ports.
export function generate(state: GeneratorState, length: number, input?: readonly Hit[], bar = 0): Hit[] {
  if (!state.active) return []
  const g = generators[state.active]!
  const patch = state.patches[state.active] ?? generatorDefaults(g)
  return g
    .generate({ ...patch }, length, input, bar)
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

// Read the active PX row directly. Reading the track output here would feed
// the generator back into itself and apply channel effects a second time.
type Grid = Pick<StepSequence, 'notePattern' | 'length' | 'tempo' | 'trackDelay'> & {
  pattern?: (track: number) => { division: number }
}

export function generatorInput(
  sequence: Grid,
  track: number,
  bar = 0,
  elapsedBars = Infinity,
  onDelay?: (bars: number) => void,
): Hit[] {
  const { steps, baseNote, durationMs } = sequence.notePattern(track)
  const { length, tempo } = sequence
  const spacing = 4 / (sequence.pattern?.(track).division ?? 4)
  const delayMs = sequence.trackDelay(track)
  const ms = 15000 / tempo
  const hits: Hit[] = []
  for (let i = 0; i < length * 2 && i * spacing < length; i++) {
    const cell = steps[i % length]!
    if (!cell.velocity) continue
    const due = i * spacing + (delayMs + (cell.delayMs ?? 0)) / ms
    const late = Math.floor(due / length)
    if ((bar - late - (cell.shift ?? 0)) % (cell.bar ?? 1)) continue
    // A wrapped note has no previous cycle to originate from on first play.
    if (late > bar) onDelay?.(late - bar)
    if (late > elapsedBars + bar) continue
    const at = due - late * length
    const gate = durationMs ? durationMs / ms : (spacing * cell.gate) / 100
    hits.push({
      at,
      length: Math.min(length - at, gate * (cell.time ?? 1)),
      velocity: cell.velocity,
      note: cell.note + baseNote - 60,
    })
  }
  return hits.sort((a, b) => a.at - b.at)
}

/** Keep the editor's raw attacks and processed notes in the same bar as playback. */
export function generatorPreview(
  sequence: Grid,
  track: number,
  state: GeneratorState,
  bar = 0,
  elapsedBars = Infinity,
) {
  const fromTrack = state.active && state.patches[state.active]?.stepSource
  const input = fromTrack ? generatorInput(sequence, track, bar, elapsedBars) : []
  if (
    fromTrack &&
    !input.length &&
    sequence
      .notePattern(track)
      .steps.slice(0, sequence.length)
      .some(s => s.velocity)
  )
    return { input, notes: [] }
  return { input, notes: generate(state, sequence.length, fromTrack ? input : undefined, bar) }
}

export function generateForTrack(
  sequence: Grid,
  track: number,
  state: GeneratorState,
  bar = 0,
  elapsedBars = Infinity,
): Hit[] {
  return generatorPreview(sequence, track, state, bar, elapsedBars).notes
}
