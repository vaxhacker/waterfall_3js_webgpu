import { deviceDefaults, readDevicePatch } from '@waterfallsim/sdk/parameters'
import { pulseInstrument } from '@waterfallsim/studio/scene/constellation/pulse'
import * as rainradar from '@waterfallsim/sdk/patterns/rainradar'
import * as junglegym from '@waterfallsim/sdk/patterns/junglegym'
import * as notemotel from '@waterfallsim/sdk/patterns/notemotel'
import { device as darwin } from '@waterfallsim/studio/scene/constellation/darwin'
import { device as chopmarina } from '@waterfallsim/studio/scene/constellation/chopmarina'
import { device as wetheaven } from '@waterfallsim/studio/scene/constellation/wetheaven'
import { device as foreverfalls } from '@waterfallsim/studio/scene/constellation/foreverfalls'
import { device as glaciermill } from '@waterfallsim/studio/scene/constellation/glaciermill'
import { device as glasslake } from '@waterfallsim/studio/scene/constellation/glasslake'
import { device as floodbell } from '@waterfallsim/studio/scene/constellation/floodbell'
import { device as eightings } from '@waterfallsim/studio/scene/constellation/eightings'
import { device as foldwater } from '@waterfallsim/studio/scene/constellation/foldwater'
import { device as beaconrock } from '@waterfallsim/studio/scene/constellation/beaconrock'
import { device as slatequarry } from '@waterfallsim/studio/scene/constellation/slatequarry'
import { device as facets } from '@waterfallsim/studio/scene/constellation/facets'
import { device as windover } from '@waterfallsim/studio/scene/constellation/windover'
import { device as mouthriver } from '@waterfallsim/studio/scene/constellation/mouthriver'
import { device as mangrove } from '@waterfallsim/studio/scene/constellation/mangrove'
import { device as cavern } from '@waterfallsim/studio/scene/constellation/cavern'
import { device as threeweirs } from '@waterfallsim/studio/scene/constellation/threeweirs'
import { device as opalfall } from '@waterfallsim/studio/scene/constellation/opalfall'
import { device as spillway } from '@waterfallsim/studio/scene/constellation/spillway'
import { device as shoal } from '@waterfallsim/studio/scene/constellation/shoal'
import { device as ferry } from '@waterfallsim/studio/scene/constellation/ferry'
import { device as fourotters } from '@waterfallsim/studio/scene/constellation/fourotters'
import { device as wildrice } from '@waterfallsim/studio/scene/constellation/wildrice'
import { device as millwheel } from '@waterfallsim/studio/scene/constellation/millwheel'
import { device as bentreed } from '@waterfallsim/studio/scene/constellation/bentreed'
import { device as icesieve } from '@waterfallsim/studio/scene/constellation/icesieve'
import { device as chophouse } from '@waterfallsim/studio/scene/constellation/chophouse'
import { device as highmist } from '@waterfallsim/studio/scene/constellation/highmist'
import { device as sprayglass } from '@waterfallsim/studio/scene/constellation/sprayglass'
import { device as eddyfield } from '@waterfallsim/studio/scene/constellation/eddyfield'
import { device as compassrose } from '@waterfallsim/studio/scene/constellation/compassrose'
import { device as wavebuoys } from '@waterfallsim/studio/scene/constellation/wavebuoys'
import { device as headwater } from '@waterfallsim/studio/scene/constellation/headwater'
import { device as loadeddice } from '@waterfallsim/studio/scene/constellation/loadeddice'
import { device as sounding } from '@waterfallsim/studio/scene/constellation/sounding'
import { device as fourshores } from '@waterfallsim/studio/scene/constellation/fourshores'
import { device as tracefossil } from '@waterfallsim/studio/scene/constellation/tracefossil'
import { device as manymouths } from '@waterfallsim/studio/scene/constellation/manymouths'
import { device as longrapids } from '@waterfallsim/studio/scene/constellation/longrapids'
import { device as prismist } from '@waterfallsim/studio/scene/constellation/prismist'
import { device as cairn } from '@waterfallsim/studio/scene/constellation/cairn'
import { device as bendbank } from '@waterfallsim/studio/scene/constellation/bendbank'
import { device as murmur } from '@waterfallsim/studio/scene/constellation/murmur'
import { device as bloomtap } from '@waterfallsim/studio/scene/constellation/bloomtap'
import { device as gyre } from '@waterfallsim/studio/scene/constellation/gyre'
import { device as frosthold } from '@waterfallsim/studio/scene/constellation/frosthold'
import { device as spawning } from '@waterfallsim/studio/scene/constellation/spawning'
import { device as confluence } from '@waterfallsim/studio/scene/constellation/confluence'
import { device as ripplewell } from '@waterfallsim/studio/scene/constellation/ripplewell'
import { device as sluice } from '@waterfallsim/studio/scene/constellation/sluice'
import { device as undertide } from '@waterfallsim/studio/scene/constellation/undertide'
import { device as watershed } from '@waterfallsim/studio/scene/constellation/watershed'
import { device as cinderpool } from '@waterfallsim/studio/scene/constellation/cinderpool'
import { device as trailglass } from '@waterfallsim/studio/scene/constellation/trailglass'
import { device as gritmill } from '@waterfallsim/studio/scene/constellation/gritmill'
import { device as sluicebox } from '@waterfallsim/studio/scene/constellation/sluicebox'
import { device as stackshack } from '@waterfallsim/studio/scene/constellation/stackshack'
import { device as looptavern } from '@waterfallsim/studio/scene/constellation/looptavern'
import { device as tinharp } from '@waterfallsim/studio/scene/constellation/tinharp'
import { device as fogparlor } from '@waterfallsim/studio/scene/constellation/fogparlor'
import { device as knobcreek } from '@waterfallsim/studio/scene/constellation/knobcreek'
import { device as spincycle } from '@waterfallsim/studio/scene/constellation/spincycle'
import { device as cascade8 } from '@waterfallsim/studio/scene/constellation/cascade8'
import type { Module, Patch, Dial } from '@waterfallsim/studio/scene/constellation/types'

export const devices: Record<string, Module> = {
  foreverfalls,
  glaciermill,
  glasslake,
  floodbell,
  eightings,
  foldwater,
  beaconrock,
  slatequarry,
  facets,
  windover,
  mouthriver,
  mangrove,
  cavern,
  threeweirs,
  opalfall,
  spillway,
  shoal,
  ferry,
  fourotters,
  wildrice,
  millwheel,
  bentreed,
  icesieve,
  chophouse,
  highmist,
  sprayglass,
  eddyfield,
  compassrose,
  wavebuoys,
  headwater,
  loadeddice,
  sounding,
  fourshores,
  tracefossil,
  manymouths,
  longrapids,
  prismist,
  cairn,
  bendbank,
  murmur,
  bloomtap,
  gyre,
  frosthold,
  spawning,
  confluence,
  ripplewell,
  sluice,
  undertide,
  watershed,
  cinderpool,
  trailglass: { ...trailglass, midi: true },
  gritmill: { ...gritmill, midi: true },
  sluicebox,
  stackshack: { ...stackshack, midi: true },
  looptavern,
  tinharp: { ...tinharp, midi: true },
  fogparlor,
  knobcreek,
  spincycle,
  cascade8: { ...cascade8, midi: true },
  rainradarbox: pulseInstrument(rainradar, 'drums', 16),
  junglegymbox: pulseInstrument(junglegym, 'drums', 64),
  notemotelbox: pulseInstrument(notemotel, 'keys', 16),
  darwin,
  chopmarina,
  wetheaven,
}

import { registerDevice } from '@waterfallsim/studio/scene/device-routes'
export type Id = string
export const ids = Object.keys(devices) as Id[]
export function levelDial(spec: Module): Dial {
  const label = spec.kind === 'modulator' ? 'Depth' : spec.kind === 'effect' ? 'Return' : 'Level'
  return {
    key: 'level',
    label,
    min: 0,
    max: 100,
    step: 1,
    value: spec.kind === 'modulator' ? 100 : 55,
    unit: '%',
  }
}
for (const spec of Object.values(devices))
  registerDevice(spec, 0, levelDial(spec), [...(spec.tone ?? []), ...(spec.routable ?? [])])
export const sources = ['Falls', 'Synth', 'Wf33', 'Drums', 'Field', 'Drone', 'Bells'] as const
export const rhythms = [
  { name: 'Continuous', line: '9999999999999999' },
  { name: 'Downpour', line: '9353935393539353' },
  { name: 'Skipping stones', line: '9118117191181171' },
  { name: 'Undertow', line: '1247897423469874' },
  { name: 'Backwater', line: '2295329822953279' },
  { name: 'Mist', line: '9632211153211111' },
] as const
export interface Slot {
  channel?: number
  rhythm?: number
  on: boolean
  level: number
  patch: Patch
  source: (typeof sources)[number]
  destinations: string[]
}
export type Rack = Partial<Record<Id, Slot>>
export const defaultsFor = deviceDefaults
export function rhythmLevel(slot: Slot, tick: number) {
  const beat = ((Math.floor(tick) % 16) + 16) % 16
  return Number(rhythms[slot.rhythm ?? 0]!.line[beat]) / 9
}

export function panelDials(spec: Module, editor: boolean) {
  if (editor || !(spec.patterns ?? spec.kind === 'instrument')) return spec.dials
  return spec.dials.filter(d => spec.tone?.includes(d.key)).map(d => ({ ...d, hidden: false }))
}
export function fresh(id: Id): Slot {
  return {
    on: false,
    level: levelDial(devices[id]!).value,
    patch: defaultsFor(devices[id]!),
    source: 'Falls',
    destinations: Array.from({ length: devices[id]!.outputs ?? 4 }, () => ''),
  }
}

export const destinations = new Map<string, { name: string; id: Id; dial: Dial }>()
for (const id of ids) {
  const m = devices[id]!
  if (m.kind === 'modulator') continue
  for (const dial of m.dials) {
    if (dial.actionOnly || dial.hidden || dial.choices || dial.max === dial.min) continue
    destinations.set(id + '/' + dial.key, {
      name: m.title + ' · ' + dial.label,
      id,
      dial,
    })
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
function valid(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}
export function readRack(value: unknown): Rack | null {
  if (value === null) return null
  if (!object(value)) throw Error('Expected Waterfall devices')
  const result: Rack = {}
  for (const [key, s] of Object.entries(value)) {
    if (
      !Object.hasOwn(devices, key) ||
      !object(s) ||
      Object.keys(s).length !== 5 + Number('rhythm' in s) + Number('channel' in s) ||
      ('channel' in s && (!devices[key]!.midi || !valid(s.channel, 0, 16) || !Number.isInteger(s.channel))) ||
      ('rhythm' in s && (!valid(s.rhythm, 0, rhythms.length - 1) || !Number.isInteger(s.rhythm))) ||
      typeof s.on !== 'boolean' ||
      !valid(s.level, 0, 100) ||
      !sources.some(b => b === s.source) ||
      !Array.isArray(s.destinations) ||
      (s.destinations.length !== (devices[key]!.outputs ?? 4) && s.destinations.length !== 4) ||
      !s.destinations.every(name => name === '' || destinations.has(name)) ||
      !object(s.patch)
    )
      throw Error('Invalid Waterfall device ' + key)
    const id = key as Id
    result[id] = {
      ...('channel' in s ? { channel: s.channel as number } : {}),
      ...('rhythm' in s ? { rhythm: s.rhythm as number } : {}),
      on: s.on,
      level: s.level,
      source: s.source as Slot['source'],
      destinations: [
        ...s.destinations,
        ...Array<string>((devices[id]!.outputs ?? 4) - s.destinations.length).fill(''),
      ],
      patch: readDevicePatch(devices[id]!, s.patch),
    }
  }
  return result
}

import type { Attack, NoteGrid } from '@waterfallsim/studio/scene/constellation/types'

/** Resolve a preceding attack in the current or previous lap. Time is in
 * absolute host sixteenths. Before the first event there is no prior lap. */
export function latestAttack(
  grid: NoteGrid | undefined,
  channel: number,
  tick: number,
  note = -1,
): Attack | undefined {
  if (!grid || tick < 0) return
  const row = grid.channels.get(channel)
  if (!row?.length) return
  const start = Math.floor(tick / grid.length) * grid.length
  for (let lap = start; lap >= 0 && lap >= start - grid.length; lap -= grid.length) {
    for (let i = row.length - 1; i >= 0; i--) {
      const hit = row[i]!
      if ((note < 0 || hit.note === note) && lap + hit.at <= tick + 1e-8) return { ...hit, at: lap + hit.at }
    }
  }
}

export function routed(rack: Rack, tick: number, windows?: ReadonlyMap<Id, Float32Array>, grid?: NoteGrid) {
  const patches: Partial<Record<Id, Patch>> = {}
  for (const id of ids) {
    const slot = rack[id]
    const mod = devices[id]!.modulate
    if (!slot?.on || !mod || !slot.level) continue
    const attack = slot.patch.noteSource
      ? latestAttack(grid, slot.channel || 1, tick, slot.patch.noteFilter)
      : undefined
    slot.destinations.forEach((name, index) => {
      const target = destinations.get(name)
      if (!target) return
      const original = rack[target.id]
      if (!original?.on) return
      const { min, max, step, key } = target.dial
      const raw = mod(
        slot.patch,
        tick,
        index,
        windows?.get(id),
        (original.patch[key]! - min) / (max - min),
        attack,
      )
      if (!Number.isFinite(raw)) return
      patches[target.id] ??= { ...original.patch }
      const p = patches[target.id]!
      const depth = (slot.level * rhythmLevel(slot, tick)) / 100
      const value = original.patch[key]! + (min + (max - min) * raw - original.patch[key]!) * depth
      p[key] = Math.max(min, Math.min(max, min + Math.round((value - min) / step) * step))
    })
  }
  return patches
}
