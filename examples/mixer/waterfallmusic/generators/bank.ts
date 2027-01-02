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
import { generator as zillion } from '@waterfallmusic/sdk/generators/zillion'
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
    generate: drums
      ? generate
      : (p, length, input, _bar, until) => notemotel.generate(p, length, input, length, until),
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

/** Retrigger at a new chord, including a repeated strike of the same key.
 * Releases end the current gate. Deterministic segments make preview, seek
 * and a saved performance share the same draws. */
function playKeys(play: NonNullable<Generator['keys']>, patch: Patch, length: number, input: readonly Hit[]) {
  const edges = new Map<number, number[]>()
  function edge(position: number, value: number) {
    // A key-up and a strike on the same beat can differ after converting
    // seconds to steps. Use the same precision as a written note.
    const at = Math.round(position * 1e6) / 1e6
    const row = edges.get(at)
    if (row) row.push(value)
    else edges.set(at, [value])
  }
  for (const key of input) {
    if (
      !(
        key.velocity > 0 &&
        key.length > 0 &&
        key.at < length &&
        key.at + key.length > 0 &&
        Number.isInteger(key.note) &&
        key.note >= 0 &&
        key.note <= 127
      )
    )
      continue
    // Offset by one so that a release of MIDI key zero has a sign.
    edge(Math.max(0, key.at), key.note + 1)
    edge(Math.min(length, key.at + key.length), -key.note - 1)
  }
  const held = new Map<number, number>()
  const windows: { at: number; duration: number; pitches: number[] }[] = []
  let start = 0
  let pitches: number[] = []
  for (const [at, changes] of [...edges].sort(([a], [b]) => a - b)) {
    let retrigger = false
    for (const change of changes) {
      const note = Math.abs(change) - 1
      const count = (held.get(note) ?? 0) + Math.sign(change)
      if (count) held.set(note, count)
      else held.delete(note)
      // An earlier release of a restruck key must not retrigger the new gate.
      if (change > 0 || !count) retrigger = true
    }
    if (!retrigger) continue
    if (pitches.length) windows.push({ at: start, duration: at - start, pitches })
    pitches = [...held.keys()].sort((a, b) => a - b)
    start = at
  }
  const out: Hit[] = []
  const count = Math.min(windows.length, 512)
  for (let i = 0; i < count; i++) {
    const index = count === windows.length ? i : Math.round((i * (windows.length - 1)) / (count - 1))
    const { at, duration, pitches } = windows[index]!
    // A generator can have discrete cells indexed up to the end of its
    // window. Round up for generation, then close the gate at the exact key-up.
    for (const hit of play(patch, Math.ceil(duration), pitches)) {
      if (hit.at >= duration) continue
      out.push({ ...hit, at: at + hit.at, length: Math.min(hit.length, duration - hit.at) })
    }
  }
  // Short, dense chords can otherwise silence the end of a bar.
  return out.length <= 512
    ? out
    : Array.from({ length: 512 }, (_, i) => out[Math.round((i * (out.length - 1)) / 511)]!)
}

function withTrack(spec: Generator): Generator {
  const keys = spec.keys
  return {
    ...spec,
    dials: [
      {
        key: 'stepSource',
        label: 'Note input',
        min: 0,
        max: 1,
        value: 0,
        step: 1,
        choices: ['Internal', keys ? 'Track keys' : 'Track steps'],
      },
      ...spec.dials,
    ],
    ...(spec.sound && { sound: ['stepSource', ...spec.sound] }),
    generate: (patch, length, input, bar, until) =>
      keys && patch.stepSource
        ? playKeys(keys, patch, length, input ?? [])
        : spec.generate(patch, length, input, bar, until),
  }
}

export const generators: Record<string, Generator> = {
  catchwater: withTrack(catchwater),
  oxbow,
  foamreader,
  sunbreak,
  splitcurrent,
  forklight,
  floodgate,
  springheads,
  onedrop,
  patchcreek: withTrack(patchcreek),
  lockstep,
  pebblegrid,
  negspace,
  braided,
  fishladder,
  millrace,
  rill,
  ricochet,
  fourfalls,
  ebb: withTrack(ebb),
  mistcell: withTrack(mistcell),
  acidrain: withTrack(acidrain),
  tributary,
  meander,
  pitchpool,
  roadbook: { ...roadbook, dials: [...pitchedDials(), ...roadbook.dials] },
  spinrack: withTrack(spinrack),
  luckycrate,
  hexaflow: withTrack(hexaflow),
  rainradar: patternGenerator('rainradar', 'Rain Radar', rainradar, true),
  junglegym: patternGenerator('junglegym', 'Jungle Gym', junglegym, true),
  notemotel: patternGenerator('notemotel', 'Note Water Motel', notemotel, false),
  zillion,
}

export type GeneratorId = string
/** A source follows this many MIDI processors. Audio-only devices don't count.
 * Rank breaks ties when several lanes contribute sources at the same point. */
export type GeneratorStage = { id: string; after: number; rank?: number; layer?: boolean; bypass?: boolean }
export type GeneratorState = {
  /** Omitted for a single source with implicit position. An empty list parks PX. */
  stages?: GeneratorStage[]
  active: GeneratorId | null
  /** An explicitly installed PX stays on the track even with no written steps. */
  px?: true
  layer?: boolean
  patches: Partial<Record<GeneratorId, Patch>>
}
export function playingIds(state: GeneratorState) {
  return (
    state.stages?.filter(s => s.id !== 'px' && !s.bypass).map(s => s.id) ??
    (state.active ? [state.active] : [])
  )
}
export function phraseLength(state: GeneratorState, captured?: readonly string[]) {
  // The duration query needs only the presence of the multi-bar phrase.
  const plays = state.stages
    ? state.stages.some(stage => stage.id === 'junglegym' && !stage.bypass)
    : state.active === 'junglegym'
  return plays && !captured?.includes('junglegym') ? junglegym.phrase : 0
}
/** A generator's individual outputs, including rest lanes so part identities are stable. */
export function generatorParts(state: GeneratorState, length: number) {
  if (!state.active) return
  const g = generators[state.active]!
  return g.parts?.(state.patches[state.active] ?? generatorDefaults(g), length)
}

export const generatorIds = Object.keys(generators) as GeneratorId[]
export const generatorDefaults = (g: Generator): Patch => deviceDefaults(g)
// Scores made before the extra recall keys contain a complete patch with
// only the four transpose memories. Validate that exact schema before upgrading.
const firstTrillionaire = {
  ...zillion,
  dials: zillion.dials.filter(d => !/^(loop|bank|rule)[1-4]$/.test(d.key)),
}

function readTrillionaire(input: Patch): Patch {
  if (Reflect.ownKeys(input).length !== firstTrillionaire.dials.length) return readDevicePatch(zillion, input)
  const saved = readDevicePatch(firstTrillionaire, input)
  return {
    ...generatorDefaults(zillion),
    ...saved,
    loop1: saved.cycle!,
    bank1: saved.scale!,
    rule1: saved.parity!,
  }
}

export function checkedGenerator(state: GeneratorState): GeneratorState {
  if (
    !state ||
    (state.px !== undefined && state.px !== true) ||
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
    const spec = generators[id]!
    const patch = id === 'zillion' ? readTrillionaire(p) : readDevicePatch(spec, p)
    // A momentary press is live input and never a patch setting.
    for (const key of spec.holds ?? []) patch[key] = 0
    patches[id] = patch
  }
  if (state.stages !== undefined) {
    if (!Array.isArray(state.stages) || state.active !== null || state.layer !== undefined)
      throw TypeError('Invalid MIDI sources')
    const seen = new Set<string>()
    const stages = Array.from(state.stages, stage => {
      if (
        !stage ||
        (stage.id !== 'px' && !generatorIds.includes(stage.id)) ||
        seen.has(stage.id) ||
        !Number.isInteger(stage.after) ||
        stage.after < 0 ||
        stage.after > 1024 ||
        (stage.rank !== undefined &&
          (!Number.isInteger(stage.rank) || stage.rank < 0 || stage.rank > 1024)) ||
        (stage.layer !== undefined && typeof stage.layer !== 'boolean') ||
        (stage.bypass !== undefined && typeof stage.bypass !== 'boolean')
      )
        throw TypeError('Invalid MIDI source position')
      const { id, after, rank, layer, bypass } = stage
      seen.add(id)
      if (id !== 'px') patches[id] ??= generatorDefaults(generators[id]!)
      return {
        id,
        after,
        ...(rank !== undefined && { rank }),
        ...(layer && { layer }),
        ...(bypass && { bypass }),
      }
    })
    return { active: null, patches, stages }
  }
  if (state.active) patches[state.active] ??= generatorDefaults(generators[state.active]!)
  return {
    active: state.active,
    patches,
    ...(state.px ? { px: true } : {}),
    ...(state.layer === undefined ? {} : { layer: state.layer }),
  }
}

// Exactly one immutable event list is used by piano roll, mixer, synth and ports.
export function generate(
  state: GeneratorState,
  length: number,
  input?: readonly Hit[],
  bar = 0,
  until = length,
): Hit[] {
  if (!state.active) return []
  const g = generators[state.active]!
  const patch = state.patches[state.active] ?? generatorDefaults(g)
  return g
    .generate({ ...patch }, length, input, bar, until)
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
      length: Math.min(until - n.at, n.length),
    }))
}

// Read the active PX row directly. Reading the track output here would feed
// the generator back into itself and apply channel effects a second time.
type Grid = Pick<StepSequence, 'notePattern' | 'length' | 'tempo' | 'trackDelay'> & {
  /** With `unswung`, for a grid with swing. */
  stepSpan?: StepSequence['stepSpan']
  unswung?: StepSequence['unswung']
  /** For a grid without `stepSpan`. `division` is how many steps make a beat, 4 if it is not there. */
  pattern?: (track: number) => { division: number }
  generatorRoute?: StepSequence['generatorRoute']
  generatorSpan?: StepSequence['generatorSpan']
  hasPx?: (track: number) => boolean
  pxEnabled?: (track: number) => boolean
}

export function generatorInput(
  sequence: Grid,
  track: number,
  bar = 0,
  elapsedBars = Infinity,
  onDelay?: (bars: number) => void,
  includeHeld = false,
  until = sequence.length,
): Hit[] {
  if (sequence.pxEnabled?.(track) === false) return []
  const { steps, baseNote, durationMs } = sequence.notePattern(track)
  const { length, tempo } = sequence
  const delayMs = sequence.trackDelay(track)
  // Milliseconds in a sixteenth.
  const ms = 15000 / tempo
  const straight = (at: number) => sequence.unswung?.(at) ?? at
  // Sixteenths in a step of a straight grid.
  const spacing = 4 / (sequence.pattern?.(track).division ?? 4)
  const hits: Hit[] = []
  for (let i = 0; i < length * 2; i++) {
    const { start, end } = sequence.stepSpan?.(track, i) ?? { start: i * spacing, end: (i + 1) * spacing }
    if (start >= length) break
    const cell = steps[i % length]!
    if (!cell.velocity) continue
    // A delay and a fixed gate are real time, whatever the swing is. So find when the
    // note sounds and stops, as PX alone plays it, and then where both are on the
    // straight grid. The swing that comes after generation takes them back there.
    const sounds = start + (delayMs + (cell.delayMs ?? 0)) / ms
    const held = (durationMs ? durationMs / ms : ((end - start) * cell.gate) / 100) * (cell.time ?? 1)
    const due = straight(sounds)
    const gate = straight(sounds + held) - due
    // The swing can leave a step a hair before the bar line that it is on.
    const late = Math.floor((due + 1e-9) / length)
    const period = cell.bar ?? 1
    const phase = bar - late - (cell.shift ?? 0)
    const at = Math.max(0, due - late * length)
    if (includeHeld && bar > 0) {
      // Only the latest earlier strike of this cell can outlast the current
      // one. A negative start distinguishes sustain from a new attack.
      const age = ((phase % period) + period) % period || period
      const prior = at - age * length
      if (
        age <= bar &&
        prior + gate > 0 &&
        late <= elapsedBars + bar - age &&
        (sequence.generatorSpan?.(bar - age) ?? Infinity) > age * length
      )
        hits.push({ at: prior, length: gate, note: cell.note + baseNote - 60, velocity: cell.velocity })
    }
    if (phase % period) continue
    // A wrapped note has no previous cycle to originate from on first play.
    if (late > bar) onDelay?.(late - bar)
    if (late > elapsedBars + bar) continue
    hits.push({
      at,
      length: Math.min(until - at, gate),
      velocity: cell.velocity,
      note: cell.note + baseNote - 60,
    })
  }
  return hits.sort((a, b) => a.at - b.at)
}

/** Keep the editor's raw attacks and processed notes in the same bar as playback. */
function generatorWindow(
  sequence: Grid,
  track: number,
  state: GeneratorState,
  bar = 0,
  elapsedBars = Infinity,
) {
  const fromTrack = state.active && state.patches[state.active]?.stepSource
  const keys = !!state.active && !!generators[state.active]?.keys
  const until = fromTrack ? (sequence.generatorSpan?.(bar) ?? sequence.length) : sequence.length
  const input = fromTrack ? generatorInput(sequence, track, bar, elapsedBars, undefined, keys, until) : []
  if (
    fromTrack &&
    !input.length &&
    sequence.hasPx?.(track) !== false &&
    sequence
      .notePattern(track)
      .steps.slice(0, sequence.length)
      .some(s => s.velocity)
  )
    return { input, notes: [] }
  return {
    input,
    notes: generate(
      state,
      sequence.length,
      fromTrack ? input : undefined,
      bar,
      input.length ? until : sequence.length,
    ),
  }
}

/** The editor and download show one complete generator phrase. Playback still
 * requests only the current bar so odd-length PX bars stay in phase. */
export function generatorPreview(
  sequence: Grid,
  track: number,
  state: GeneratorState,
  bar = 0,
  elapsedBars = 0,
) {
  const routes = sequence.generatorRoute?.(track, state)
  const route = routes?.[bar]
  if (state.active === 'zillion') {
    const read = (index: number) =>
      routes?.[index] ?? generatorWindow(sequence, track, state, index, elapsedBars)
    const current = read(bar)
    const first = current.notes[0]
    if (!first?.continuation) return current
    // Show the pitch of the original attack, while the LEDs
    // continue to show the present register. Never change the cached rows.
    let held = first
    for (let i = bar - 1; i >= 0; i--) {
      const last = read(i).notes.at(-1)
      if (!last || last.at + last.length !== sequence.length) break
      held = last
      if (!held.continuation) break
    }
    return { ...current, notes: [{ ...held, at: 0, length: first.length }, ...current.notes.slice(1)] }
  }
  if (route) return route
  const length = phraseLength(state)
  return length
    ? { input: [] as Hit[], notes: generate(state, length) }
    : generatorWindow(sequence, track, state, bar, elapsedBars)
}

export function generateForTrack(
  sequence: Grid,
  track: number,
  state: GeneratorState,
  bar = 0,
  elapsedBars = Infinity,
): Hit[] {
  return generatorWindow(sequence, track, state, bar, elapsedBars).notes
}
