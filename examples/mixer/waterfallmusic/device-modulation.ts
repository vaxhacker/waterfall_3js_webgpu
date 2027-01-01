import { channels, oscillator } from '@waterfallsim/studio/scene/modulation'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { avenueControl } from '@waterfallsim/studio/scene/avenue'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { deviceReader } from '@waterfallmusic/sdk/chain-place'
import { modDials, modUid, patchDials } from '@waterfallmusic/sdk/mod-dials'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

/** Studio destinations already own a connection mask and relative or absolute
 * mappings. Only controls outside Settings need an address in the song. */
export type ModRoute = Readonly<{ uid: string; key: string; bit: number; amount: number }>
export type ModDial = {
  key: string
  label: string
  min: number
  max: number
  step: number
  studioKey?: Parameter
  stops?: readonly number[]
}
export type ModRow = ModDial & {
  mask: number
  amount(bit: number): number
  connect(bit: number, on: boolean): void
  setAmount(bit: number, amount: number): void
}
export type ModPatch = <T extends object>(uid: string, patch: T, seconds?: number) => T

const bits = [1, 2, 4, 8, 16]
const empty: readonly ModRoute[] = Object.freeze([])
const address =
  /^(?:constellation:[\w-]+|strip:[\w-]+:(?:Avenue|EQ\+)|(?:[1-9]|1[0-6]):(?:(?:generator|chain):[\w-]+|midi-effects|px|sampler|mixer))$/

export function readModRoutes(raw: unknown): readonly ModRoute[] {
  if (raw === undefined) return empty
  if (!Array.isArray(raw)) throw TypeError('Expected device modulation routes')
  if (!raw.length) return empty
  const seen = new Set<string>()
  const rows: ModRoute[] = []
  for (const route of raw) {
    if (!route || typeof route !== 'object' || Array.isArray(route) || Object.keys(route).length !== 4)
      throw TypeError('Invalid modulation route')
    const { uid, key, bit, amount } = route
    if (
      typeof uid !== 'string' ||
      !address.test(uid) ||
      typeof key !== 'string' ||
      !/^[\w.-]+$/.test(key) ||
      !bits.includes(bit) ||
      !Number.isFinite(amount) ||
      Math.abs(amount) > 1
    )
      throw TypeError('Invalid modulation destination, source or amount')
    const id = uid + '/' + key + '/' + bit
    if (seen.has(id)) throw TypeError('Duplicate modulation connection')
    seen.add(id)
    rows.push(Object.freeze({ uid, key, bit, amount }))
  }
  return Object.freeze(rows)
}

function padDials(pad: number, frames: number): ModDial[] {
  const dial = (field: string, label: string, min: number, max: number) => ({
    key: 'pad' + pad + '.' + field,
    label: 'Pad ' + pad + ' · ' + label,
    min,
    max,
    step: 1,
  })
  return [
    dial('start', 'Start', 0, frames - 1),
    dial('end', 'End', 1, frames),
    dial('cents', 'Tune', -2400, 2400),
    dial('root', 'Root', 0, 127),
    dial('level', 'Level', 0, 100),
    dial('gate', 'Gate', 0, 1),
    dial('reverse', 'Reverse', 0, 1),
  ]
}

function samplerDials(project: MusicProject) {
  return Array.from({ length: 16 }, (_, i) => {
    const pad = project.sampler.pad(i + 1)
    return pad ? padDials(i + 1, pad.frames) : []
  }).flat()
}

/** Fixed stages and mixer strips have no movable device or preset bank. */
export type ModTarget =
  | TrackDevice
  | {
      uid: string
      id: string
      entry: { title: string }
      dials(): readonly ModDial[]
      present(): boolean
    }

export function modRows(project: MusicProject, device: ModTarget): ModRow[] {
  const fixed = 'dials' in device
  const uid = fixed ? device.uid : modUid(device)
  const scene = project.scene
  const reader = !fixed && (device.channel || device.bus) ? deviceReader(project, device) : undefined
  const present = () => project.scene === scene && (fixed ? device.present() : !reader || !!reader())
  const main = fixed ? device.dials() : modDials(project, device)
  const dials = !fixed && device.entry.key === 'sampler' ? [...main, ...samplerDials(project)] : main
  const routes = project.modRoutes.filter(route => route.uid === uid)
  return dials.map(dial => {
    const { key, studioKey } = dial
    if (studioKey)
      return {
        ...dial,
        mask: project.settings.routes[studioKey] ?? 0,
        amount: bit => project.settings.routeAmounts[studioKey]?.[bit] ?? 1,
        connect(bit, on) {
          if (present()) project.connect(studioKey, bit, on)
        },
        setAmount(bit, amount) {
          if (present()) project.route({ key: studioKey, bit, amount })
        },
      }
    const matches = (row: ModRoute, bit: number) => row.uid === uid && row.key === key && row.bit === bit
    const edit = (bit: number, on: boolean, amount?: number) => {
      if (!present()) return
      const old = project.modRoutes.find(row => matches(row, bit))
      if (on === !!old && (amount === undefined || amount === old?.amount)) return
      const route = { uid, key, bit, amount: amount ?? 1 }
      project.modRoutes = old
        ? on
          ? project.modRoutes.map(row => (row === old ? route : row))
          : project.modRoutes.filter(row => row !== old)
        : [...project.modRoutes, route]
    }
    return {
      ...dial,
      mask: routes.reduce((mask, row) => (row.key === key ? mask | row.bit : mask), 0),
      amount: bit => project.modRoutes.find(row => matches(row, bit))?.amount ?? 1,
      connect: (bit, on) => edit(bit, on),
      setAmount: (bit, amount) => edit(bit, true, amount),
    }
  })
}

// Relative modulation is a fraction of the dial's travel. Sum the five
// sources before clamping, so opposing routes can cancel at either end.
function travel(dial: ModDial, base: number, delta: number) {
  const { min, max, step, stops } = dial
  const value = stops ? stops.indexOf(base) : base
  const next = value + delta * (max - min)
  const bounded = Math.max(min, Math.min(max, step > 0 ? min + Math.round((next - min) / step) * step : next))
  return stops ? (stops[bounded] ?? base) : Number(bounded.toPrecision(12))
}

// A sampler hit or an audio frame usually reads only a few dials in a
// bank of hundreds. Index the immutable catalog once per device model.
const indices = new WeakMap<readonly ModDial[], Map<string, ModDial>>()
function indexOfDials(dials: readonly ModDial[]) {
  let map = indices.get(dials)
  if (!map) {
    map = new Map(dials.map(d => [d.key, d]))
    indices.set(dials, map)
  }
  return map
}

export class DeviceModulation {
  readonly routes: readonly ModRoute[]
  private readonly grouped = new Map<string, Map<string, ModRoute[]>>()
  readonly targets: ReadonlySet<string>
  readonly notes: boolean
  private seconds = 0
  private signals: readonly number[] | undefined
  private scene: Settings | undefined
  private offline = false

  constructor(routes?: readonly ModRoute[]) {
    this.routes = readModRoutes(routes)
    for (const route of this.routes) {
      let group = this.grouped.get(route.uid)
      if (!group) {
        group = new Map()
        this.grouped.set(route.uid, group)
      }
      const entries = group.get(route.key)
      if (entries) entries.push(route)
      else group.set(route.key, [route])
    }
    this.targets = new Set(this.grouped.keys())
    this.notes = this.routes.some(route => /^\d/.test(route.uid))
  }

  invalidate() {
    this.scene = undefined
    this.signals = undefined
  }

  frame(scene: Settings, out: Settings, seconds: number, offline: boolean) {
    this.seconds = seconds
    this.offline = offline
    this.scene = out
    // With no Studio destinations modulate() may return its argument.
    this.signals = out.lfoClock === scene.lfoClock ? undefined : out.lfoClock.signals
  }

  apply<T extends object>(
    project: MusicProject,
    uid: string,
    patch: T,
    seconds = this.seconds,
    envelope?: number,
  ): T {
    const group = this.grouped.get(uid)
    if (!group) return patch
    const { bypassedApps: off } = project
    const sameTime = seconds === this.seconds
    const scene = this.scene ?? project.settings
    const dials = indexOfDials(patchDials(uid, patch))
    const source = patch as Record<string, unknown>
    let result: Record<string, unknown> | undefined
    for (const [key, entries] of group) {
      const base = source[key]
      if (typeof base !== 'number' && typeof base !== 'boolean') continue
      let dial = dials.get(key)
      if (!dial && uid.endsWith(':sampler') && key.startsWith('pad')) {
        const n = Number(key.slice(3, key.indexOf('.')))
        if (Number.isInteger(n) && n >= 1 && n <= 16) {
          const pad = project.sampler.pad(n)
          if (pad) dial = padDials(n, pad.frames).find(d => d.key === key)
        }
      }
      if (!dial) continue
      let delta = 0
      for (const { bit, amount } of entries) {
        if (bit === 16) {
          if (!off.includes('sensor'))
            delta += amount * (envelope ?? (this.offline ? 0 : project.chain.value))
        } else if (!off.includes('lfo')) {
          const i = Math.log2(bit)
          const id = channels[i]!
          const signal =
            sameTime && this.signals
              ? this.signals[i]!
              : (oscillator(scene, id, seconds) * scene[`depth${id}`]) / 100
          delta += amount * signal
        }
      }
      if (!delta || !Number.isFinite(delta)) continue
      const value = travel(dial, Number(base), delta)
      if (value === Number(base)) continue
      result ??= { ...source }
      result[key] = typeof base === 'boolean' ? !!value : value
    }
    return (result ?? patch) as T
  }

  strips(project: MusicProject, out: Settings) {
    for (const uid of this.targets) {
      if (!uid.startsWith('strip:')) continue
      const bus = uid.split(':')[1] as TrackId
      if (uid.endsWith(':Avenue')) {
        const unit = out.avenue?.[bus]
        if (!unit) continue
        const patch = this.apply(project, uid, unit.patch)
        if (patch === unit.patch) continue
        for (const key of ['Rratio', 'Rrecovery']) patch[key] = patch[avenueControl(patch, key)]!
        out.avenue = { ...out.avenue, [bus]: { ...unit, patch } }
      } else {
        const rack = out.vintageFX?.[bus]
        const eq = rack?.['EQ+']
        if (!eq) continue
        const source = { model: eq.id, ...eq.values }
        const next = this.apply(project, uid, source)
        if (next === source) continue
        const { model: _, ...values } = next
        out.vintageFX = { ...out.vintageFX, [bus]: { ...rack, 'EQ+': { ...eq, values } } }
      }
    }
  }
}
