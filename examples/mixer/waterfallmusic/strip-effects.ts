import { eqPresets } from '@waterfallsim/sdk/audio/eq'
import { warmFields, warmPresets } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { warmModels } from '@waterfallsim/studio/scene/audiowarmer-color'
import { holeFields, holeModels, holePresets } from '@waterfallsim/studio/scene/blkhole-design'
import { colorFields, colorLabels } from '@waterfallsim/studio/scene/color-catalog'
import { converterKeys, converterPresets } from '@waterfallsim/studio/scene/converter-design'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Rack } from '@waterfallmusic/sdk/constellation/bank'
import {
  availableEffects,
  emptyChains,
  insertOrder,
  type HostedInsert,
  type RackEffect,
} from '@waterfallsim/studio/scene/effect-chains'
import { areaPresets } from '@waterfallsim/studio/scene/environmental-design'
import { flightPresets } from '@waterfallsim/studio/scene/flight-design'
import { ventFields, ventPresets } from '@waterfallsim/studio/scene/fumarole-design'
import { gateFields, gatePresets } from '@waterfallsim/studio/scene/gate-design'
import { gluePresets } from '@waterfallsim/studio/scene/glue-design'
import { glueVoices } from '@waterfallsim/studio/scene/glue-models'
import { hardware } from '@waterfallsim/studio/scene/hardware'
import {
  channelIds,
  deckFields,
  deviceKeys,
  eqFields,
  glueFields,
  reverbFields,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { mistbankFields, mistbankPresets } from '@waterfallsim/studio/scene/mistbank-design'
import { deviceControls } from '@waterfallsim/studio/scene/processor-routing'
import { arrangeRack, editRack, rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { reverbPresets } from '@waterfallsim/studio/scene/reverb-design'
import { riptideFields, riptidePresets } from '@waterfallsim/studio/scene/riptide-design'
import { rotorPresets } from '@waterfallsim/studio/scene/rotor-design'
import { controls, defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import {
  dubModels,
  echoModels,
  spaceFields,
  spaceLabels,
  spacePresets,
} from '@waterfallsim/studio/scene/space-design'
import { tapePatch, tapePresets } from '@waterfallsim/studio/scene/tape-design'
import { undertowFields, undertowPresets } from '@waterfallsim/studio/scene/undertow-design'
import { starting, vintageUnits, type Vintage } from '@waterfallsim/studio/scene/vintage-design'
import { tankNames } from '@waterfallsim/studio/scene/vintage-room-design'
import { foldPresets } from '@waterfallsim/studio/scene/wavefolder'

/** The effects of an audio strip, as WaterfallSim plays them. Everything here
 * reads or returns Studio settings. Studio's own rack code makes each edit, so
 * the Mixer and a track show the same rack. A strip holds each effect once. */

type Values = Readonly<Record<string, unknown>>
export interface EffectProgram {
  readonly name: string
  readonly patch: Values
}
type Dialled = Exclude<RackEffect, 'EQ+'>

/** The names from Studio's Add effect menu, and what each one does. */
export const effectInfo: Readonly<Record<RackEffect, readonly [title: string, help: string]>> = {
  EQ: ['Equalizer', 'Shape the tone with eight bands. Treat both sides alike, apart, or as middle and side.'],
  'EQ+': [
    'EQ+',
    'Equalize through one of 15 older circuits. It starts with Spillway and can switch to any other.',
  ],
  Glue: [
    'Glue compressor',
    'Hold loud and quiet parts together. Choose a clean, opto, FET, VCA or valve circuit.',
  ],
  Tape: ['Tape', 'Record the sound on tape and play it back, with saturation, wow, flutter and hiss.'],
  Reverb: ['Reverb', 'Put the sound in a hall, a canyon, a plate, a set of springs or a 1980s digital room.'],
  BLKH0LE: ['BLKH0LE', 'A vast reverb. Let its tail swell backwards, tune it to a note or hold it forever.'],
  MISTBANK: ['MISTBANK', 'Build a room from early and late echoes, each with its own size, tone and motion.'],
  SPACEDUB: [
    spaceLabels.SPACEDUB,
    'Throw a phrase into a tape echo or a self-regulating cloud that keeps on singing.',
  ],
  Comb: [spaceLabels.Comb, 'Ring any sound at one pitch or as a metallic chord.'],
  FUMAR0LE: [
    'FUMAR0LE',
    'Two filters, in a row or side by side. Hits and a sweep in time with the song move them.',
  ],
  AUDIOWARMER: [
    'AUDIOWARMER',
    'Press and warm the sound through a tape, valve, transformer or mixing desk stage.',
  ],
  Gate: ['Gate', 'Close when the sound gets quiet. Cut the noise between notes or the tail of a room.'],
  RIPTIDE: ['RIPTIDE', 'Distort with three filters before, after or beside the drive, then catch the peaks.'],
  UNDERTOW: ['UNDERTOW', 'Split the sound into four bands and gate, shape and distort each one on its own.'],
  TURBULENCE: [
    colorLabels.TURBULENCE,
    'Drive, filter, gate and echo in one, with a pattern of sixteen steps.',
  ],
  Spectrum: [colorLabels.Spectrum, 'Delay eight bands from bass to treble, each by its own time.'],
  Trails: [colorLabels.Trails, 'Repeats that cross from ear to ear.'],
  Dotted: [colorLabels.Dotted, 'One filtered repeat on the dotted eighth, in time with the song.'],
  Peak: [colorLabels.Peak, 'Keep every peak under a ceiling.'],
  Drive: [colorLabels.Drive, 'Warm saturation with a low pass filter behind it.'],
  ROT0R: [
    colorLabels.ROT0R,
    'A rotary speaker with a horn and a bass drum that speed up, slow down or stop.',
  ],
  Wavefolder: [colorLabels.Wavefolder, 'Fold the wave back on itself. Louder notes can fold more or less.'],
  Converter: ['Bitcrusher', 'Resample and crush the sound like an early sampler, with filters and valves.'],
}
export const stripEffects = availableEffects(channelIds[0]!)

/** The circuits to choose from inside an effect, without its own plain one. */
export const effectModels: Partial<Record<RackEffect, readonly string[]>> = {
  Glue: glueVoices.slice(1),
  Tape: hardware.audioTapeMachine.slice(1),
  Reverb: tankNames.slice(1),
  BLKH0LE: holeModels.slice(1),
  SPACEDUB: [...dubModels, ...echoModels, ...hardware.audioEchoMachine.slice(1)],
  AUDIOWARMER: [...warmModels.slice(1), ...hardware.audioWarmMachine.slice(1)],
  FUMAR0LE: hardware.audioVentMachine.slice(1),
  Converter: hardware.audioConverterMachine.slice(1),
}

// The same dials as on each face, by their name on Master.
const fields: Record<Dialled, readonly string[]> = {
  ...colorFields,
  ...spaceFields,
  EQ: eqFields,
  Glue: glueFields,
  // A program changes the deck, not the linked group it belongs to.
  Tape: deckFields.filter(key => key !== 'audioTapeGroup'),
  Reverb: reverbFields,
  BLKH0LE: holeFields,
  FUMAR0LE: ventFields,
  AUDIOWARMER: warmFields,
  Gate: gateFields,
  RIPTIDE: riptideFields,
  MISTBANK: mistbankFields,
  UNDERTOW: undertowFields,
  Converter: converterKeys,
}

/** Where the dials of an effect live on one strip. The power switch is not a
 * dial, and the tape heads of a return have no mix. */
function dials(track: TrackId, effect: Dialled) {
  const keys: Partial<Record<string, Parameter>> = deviceKeys(track)
  const [power] = deviceControls(effect)
  return fields[effect].flatMap(name => {
    const key = keys[name]
    return key && name !== power ? [[name, key] as const] : []
  })
}
function powerKey(track: TrackId, effect: Dialled) {
  const [power] = deviceControls(effect)
  return deviceKeys(track)[power!]
}

// ── EQ+ ─────────────────────────────────────────────────────────────────

const unitOf = (id: unknown) => vintageUnits.find(unit => unit.id === id)
/** The settings of WaterfallSim can hold an EQ+ outside the rack. Studio shows both alike. */
function boardOn(s: Settings, track: TrackId): Vintage {
  const unit = vintageUnits[0]!
  return (
    s.vintageEQ?.[track] ??
    s.vintageFX?.[track]?.['EQ+'] ?? { id: unit.id, on: false, values: starting(unit) }
  )
}
function putBoard(s: Settings, track: TrackId, board: Vintage): Partial<Settings> {
  if (s.vintageEQ?.[track]) return { vintageEQ: { ...s.vintageEQ, [track]: board } }
  return { vintageFX: { ...s.vintageFX, [track]: { ...s.vintageFX?.[track], 'EQ+': board } } }
}
/** Dials of another circuit are left out. A new circuit starts from its own. */
function retuned(board: Vintage, { model = board.id, ...values }: Values): Vintage {
  const unit = unitOf(model)
  if (!unit) throw RangeError('Unknown EQ+ model')
  const next = { ...(unit.id === board.id ? board.values : starting(unit)) }
  for (const { key } of unit.dials) {
    const value = values[key]
    if (typeof value === 'number') next[key] = value
  }
  return { ...board, id: unit.id, values: next }
}

// ── One effect ──────────────────────────────────────────────────────────

/** A strip whose rack nobody has edited only shows an effect while it does something.
 * Write the rack down with the first edit, so that a bypass or a flat curve
 * cannot make it disappear. */
const pinned = (s: Settings, track: TrackId): Partial<Settings> =>
  s.effectChains?.[track] ? {} : arrangeRack(s, track, rackOrder(s, track))

export const effectOff = (s: Settings, track: TrackId, effect: RackEffect) =>
  effect === 'EQ+' ? !boardOn(s, track).on : s[powerKey(track, effect)] >= 0.5

export function switchEffect(
  s: Settings,
  track: TrackId,
  effect: RackEffect,
  off: boolean,
): Partial<Settings> {
  const edit =
    effect === 'EQ+'
      ? putBoard(s, track, { ...boardOn(s, track), on: !off })
      : { [powerKey(track, effect)]: Number(off) }
  return { ...pinned(s, track), ...edit }
}

export function readEffect(s: Settings, track: TrackId, effect: RackEffect): Values {
  if (effect === 'EQ+') {
    const { id, values } = boardOn(s, track)
    return { model: id, ...values }
  }
  const values = Object.fromEntries(dials(track, effect).map(([name, key]) => [name, s[key]]))
  // The tape heads of a return have no mix. They are always fully wet.
  return effect === 'Tape' ? { audioTapeMix: 100, ...values } : values
}

/** A strip gives a few dials less travel than Master does. */
function within(key: Parameter, value: number) {
  const [, min, max] = controls[key]
  return Math.max(min, Math.min(max, value))
}
export function writeEffect(
  s: Settings,
  track: TrackId,
  effect: RackEffect,
  patch: Values,
): Partial<Settings> {
  const rack = pinned(s, track)
  if (effect === 'EQ+') return { ...rack, ...putBoard(s, track, retuned(boardOn(s, track), patch)) }
  const edit = dials(track, effect).flatMap(([name, key]) => {
    const value = patch[name]
    return typeof value === 'number' ? [[key, within(key, value)] as const] : []
  })
  return { ...rack, ...Object.fromEntries(edit) }
}

/** Studio turns a new effect on and gives it an audible mix. */
export function addEffect(s: Settings, track: TrackId, effect: RackEffect, model?: string) {
  const patch = editRack(s, track, { add: effect })
  if (!patch || !model) return patch
  const next = { ...s, ...patch }
  return { ...patch, ...putBoard(next, track, retuned(boardOn(next, track), { model })) }
}

// ── Taking one out and putting it back ──────────────────────────────────

const banks = ['effectChains', 'vintageEQ', 'vintageFX'] as const
type RackSettings = Readonly<Record<(typeof banks)[number], unknown>>
function rackOn(s: Settings, track: TrackId): RackSettings {
  return {
    effectChains: s.effectChains?.[track],
    vintageEQ: s.vintageEQ?.[track],
    vintageFX: s.vintageFX?.[track],
  }
}
/** The bank with this strip as it was. The other strips keep theirs. */
function withRack(s: Settings, track: TrackId, before: Settings) {
  const patch: Record<string, unknown> = {}
  for (const bank of banks) {
    // Even an EQ+ outside the rack that left its bank entirely keeps its saved position.
    const next: Record<string, unknown> = {}
    const keys = Object.keys({ ...before[bank], ...s[bank] }) as TrackId[]
    for (const id of keys) {
      const row = (id === track ? before : s)[bank]?.[id]
      if (row !== undefined) next[id] = row
    }
    patch[bank] = Object.keys(next).length ? next : bank === 'effectChains' ? emptyChains : null
  }
  return patch as Partial<Settings>
}

/** Take an effect out. Its dials stay in the song, as in WaterfallSim. The
 * second function returns the edit that puts it back into the rack of today. */
export function removeEffect(s: Settings, track: TrackId, effect: RackEffect) {
  const at = rackOrder(s, track).indexOf(effect)
  const off = effectOff(s, track, effect)
  const patch = editRack(s, track, { remove: effect }) ?? {}
  const left = JSON.stringify(rackOn({ ...s, ...patch }, track))
  const back = (now: Settings): Partial<Settings> => {
    const order = rackOrder(now, track)
    if (order.includes(effect)) return {}
    if (JSON.stringify(rackOn(now, track)) === left) return withRack(now, track, s)
    const rack = arrangeRack(now, track, order.toSpliced(Math.min(at, order.length), 0, effect))
    return { ...rack, ...(off ? switchEffect({ ...now, ...rack }, track, effect, true) : {}) }
  }
  return { patch, back }
}

/** Music saves strip addresses in the effect slots. Native settings still
 * describe just the native sub-sequence, in its actual playback order. */
export function stripOrder(project: MusicProject, bus: TrackId) {
  return insertOrder(rackOrder(project.settings, bus), project.inserts.order[bus] ?? [])
}

type Stage = RackEffect | HostedInsert
export const insertId = (entry: HostedInsert) => entry.key.slice('constellation:'.length)

/** Renumber only the devices on the edited strip. */
export function positions(rack: Rack, order: readonly Stage[]) {
  const next = { ...rack }
  order.forEach((item, index) => {
    if (typeof item === 'string') return
    const id = insertId(item)
    next[id] = { ...rack[id]!, index }
  })
  return next
}

// A saved device handle may outlive a move or an earlier removal.
const stageKey = (stage: Stage) => (typeof stage === 'string' ? stage : stage.key)

export function moveEffect(project: MusicProject, bus: TrackId, stage: Stage, to: number) {
  const order = [...stripOrder(project, bus)]
  const from = order.findIndex(item => stageKey(item) === stageKey(stage))
  if (!order[from] || !order[to]) throw RangeError('No such place')
  if (from === to) return
  order.splice(to, 0, ...order.splice(from, 1))
  const native = order.filter((effect): effect is RackEffect => typeof effect === 'string')
  project.batch(() => {
    project.tune(arrangeRack(project.settings, bus, native), { keepClock: true })
    if (order.length !== native.length) project.setConstellation(positions(project.constellation, order))
  })
}

/** Restore only this effect, at its old index in today's chain. */
export function takeEffect(project: MusicProject, bus: TrackId, stage: Stage) {
  const order = stripOrder(project, bus)
  const index = order.findIndex(item => stageKey(item) === stageKey(stage))
  if (index < 0) return () => {}
  const item = order[index]!
  const before = project.constellation
  const strip = project.trackId(bus)
  const there = project.hasStrip(bus)
  const native = typeof item === 'string' ? removeEffect(project.settings, bus, item) : undefined
  const left = order.toSpliced(index, 1)
  const hosted = !!project.inserts.order[bus]?.length
  project.batch(() => {
    if (native) project.tune(native.patch, { keepClock: true })
    if (hosted) {
      const rack = positions(before, left)
      if (typeof item !== 'string') delete rack[insertId(item)]
      project.setConstellation(rack)
    }
  })
  return () => {
    if (project.hasStrip(bus) !== there || project.trackId(bus) !== strip) return
    const now = stripOrder(project, bus)
    if (typeof item === 'string' && now.includes(item)) return
    if (typeof item !== 'string' && project.constellation[insertId(item)]) return
    const next = now.toSpliced(Math.min(index, now.length), 0, item)
    project.batch(() => {
      if (native) project.tune(native.back(project.settings), { keepClock: true })
      if (!hosted && !project.inserts.order[bus]?.length) return
      const rack: Rack = {}
      // Preserve the order of the saved keys on a plain undo.
      for (const key of Object.keys({ ...before, ...project.constellation })) {
        const slot =
          typeof item !== 'string' && insertId(item) === key ? before[key] : project.constellation[key]
        if (slot) rack[key] = slot
      }
      project.setConstellation(positions(rack, next))
    })
  }
}

// ── Factory programs ────────────────────────────────────────────────────

const list = (bank: Readonly<Record<string, object>>): EffectProgram[] =>
  Object.entries(bank).map(([name, patch]) => ({ name, patch: { ...patch } }))

// The programs on each face. The five without a row have none in WaterfallSim.
const authored: Partial<Record<RackEffect, () => EffectProgram[]>> = {
  EQ: () => eqPresets('audio').map(({ name, patch }) => ({ name, patch: { ...patch } })),
  // Each circuit as its Try sound button plays it.
  'EQ+': () =>
    vintageUnits.map(unit => ({
      name: unit.name,
      patch: { model: unit.id, ...starting(unit), ...unit.example },
    })),
  Glue: () => gluePresets.map(({ name, patch }) => ({ name, patch: { ...patch } })),
  Tape: () => tapePresets.map(({ name, patch }) => ({ name, patch: tapePatch('Tape', patch) })),
  Reverb: () => [...list(reverbPresets), ...list(areaPresets)],
  BLKH0LE: () => list(holePresets),
  FUMAR0LE: () => list(ventPresets),
  AUDIOWARMER: () => list(warmPresets),
  Gate: () => list(gatePresets),
  RIPTIDE: () => list(riptidePresets),
  MISTBANK: () => list(mistbankPresets),
  UNDERTOW: () => list(undertowPresets),
  SPACEDUB: () => list(spacePresets.SPACEDUB),
  Comb: () => list(spacePresets.Comb),
  TURBULENCE: () => list(flightPresets),
  ROT0R: () => list(rotorPresets),
  Wavefolder: () => list(foldPresets),
  Converter: () => converterPresets.map(({ name, patch }) => ({ name, patch: { ...patch } })),
}

/** As in WaterfallSim, a program sets the dials it lists. Most leave the mix. */
export function effectPrograms(effect: RackEffect): readonly EffectProgram[] {
  if (effect === 'EQ+') return authored[effect]!()
  const known = new Set(dials('Master', effect).map(([name]) => name))
  return (authored[effect]?.() ?? []).map(({ name, patch }) => ({
    name,
    patch: Object.fromEntries(Object.entries(patch).filter(([key]) => known.has(key))),
  }))
}

/** How an effect starts on a clean strip. The Equalizer has other bands on Master. */
export function freshEffect(effect: RackEffect, track: TrackId = channelIds[0]!): Values {
  return readEffect({ ...defaults, ...addEffect(defaults, track, effect) }, track, effect)
}
