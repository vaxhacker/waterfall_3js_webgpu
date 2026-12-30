import { deviceDefaults, readDevicePatch } from '@waterfallsim/sdk/parameters'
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
}

export type Id = string
export const ids = Object.keys(devices) as Id[]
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
    level: devices[id]!.kind === 'modulator' ? 100 : 55,
    patch: defaultsFor(devices[id]!),
    source: 'Falls',
    destinations: ['', '', '', ''],
  }
}

export const destinations = new Map<string, { name: string; id: Id; dial: Dial }>()
for (const id of ids) {
  const m = devices[id]!
  if (m.kind === 'modulator') continue
  for (const dial of m.dials) {
    if (dial.hidden || dial.choices || dial.max === dial.min) continue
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
      Object.keys(s).length !== ('rhythm' in s ? 6 : 5) ||
      ('rhythm' in s && (!valid(s.rhythm, 0, rhythms.length - 1) || !Number.isInteger(s.rhythm))) ||
      typeof s.on !== 'boolean' ||
      !valid(s.level, 0, 100) ||
      !sources.some(b => b === s.source) ||
      !Array.isArray(s.destinations) ||
      s.destinations.length !== 4 ||
      !s.destinations.every(name => name === '' || destinations.has(name)) ||
      !object(s.patch)
    )
      throw Error('Invalid Waterfall device ' + key)
    const id = key as Id
    result[id] = {
      ...('rhythm' in s ? { rhythm: s.rhythm as number } : {}),
      on: s.on,
      level: s.level,
      source: s.source as Slot['source'],
      destinations: [...s.destinations],
      patch: readDevicePatch(devices[id]!, s.patch),
    }
  }
  return result
}

export function routed(rack: Rack, tick: number, windows?: ReadonlyMap<Id, Float32Array>) {
  const patches: Partial<Record<Id, Patch>> = {}
  for (const id of ids) {
    const slot = rack[id]
    const mod = devices[id]!.modulate
    if (!slot?.on || !mod || !slot.level) continue
    slot.destinations.forEach((name, index) => {
      const target = destinations.get(name)
      if (!target) return
      const original = rack[target.id]
      if (!original?.on) return
      const { min, max, step, key } = target.dial
      const raw = mod(slot.patch, tick, index, windows?.get(id), (original.patch[key]! - min) / (max - min))
      if (!Number.isFinite(raw)) return
      patches[target.id] ??= { ...original.patch }
      const p = patches[target.id]!
      const depth = slot.level * rhythmLevel(slot, tick) / 100
      const value = original.patch[key]! + (min + (max - min) * raw - original.patch[key]!) * depth
      p[key] = Math.max(min, Math.min(max, min + Math.round((value - min) / step) * step))
    })
  }
  return patches
}
