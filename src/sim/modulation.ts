import { framingKeys } from './framing'
import { applyAir, airState } from './environment'
import { foundryTerrain } from './foundry'
import { hallTerrain } from './liminal'
import { machineTerrain } from './machines'
import { transitTerrain } from './transit-station'
import { maskTerrain } from './mask'
import { terraceTerrain } from './terraces'
import { meridianTerrain } from './meridian-controls'
import {
  channels,
  controls,
  copySettings,
  initialClock,
  lfoDials,
  type Channel,
  type LfoClock,
  type Parameter,
  type RouteRange,
  type Settings,
} from './settings'
export { channels, type Channel }

const terrain = new Set<Parameter>([
  ...framingKeys,
  ...foundryTerrain,
  ...hallTerrain,
  ...machineTerrain,
  ...transitTerrain,
  ...maskTerrain,
  ...terraceTerrain,
  ...meridianTerrain,
  'terrainSeed',
  'basin',
  'depth',
  'opening',
  'bankStart',
  'rockHeight',
  'rockWidth',
  'rockTilt',
  'monumentHeight',
  'monumentSpacing',
  'tiers',
  'caveHeight',
  'stackHeight',
])
export const assignable = (key: Parameter) => !terrain.has(key)

const internal = new Set(['tempo', ...channels.flatMap((id) => Object.keys(lfoDials).map((key) => key + id))])
export function destination(key: Parameter) {
  return (internal.has(key) && key !== 'tempo' ? 'LFO ' + key.slice(-1) + ' · ' : '') + controls[key][0]
}
export function frequency(s: Settings, id: Channel) {
  return s[`sync${id}`] ? s.tempo / 60 / s[`division${id}`] : s[`rate${id}`]
}

export function envelopeTimes(s: Settings, id: Channel, t: number) {
  const attack = s[`attack${id}`],
    decay = s[`decay${id}`],
    sustain = s[`sustain${id}`] / 100
  const hold = s[`hold${id}`],
    release = s[`release${id}`]
  const duration = attack + decay + hold + release
  const elapsed = Math.max(0, t - s.lfoClock.triggers[channels.indexOf(id)]!)
  const position = s[`loop${id}`] ? elapsed % duration : Math.min(duration, elapsed)
  return { attack, decay, sustain, hold, release, duration, position }
}

export function lfoEnvelope(s: Settings, id: Channel, t: number) {
  if (!s[`envelope${id}`]) return 1
  const { attack, decay, sustain, release, duration, position } = envelopeTimes(s, id, t)
  if (position < attack) return position / attack
  if (position < attack + decay) return 1 - ((1 - sustain) * (position - attack)) / decay
  return sustain * Math.min(1, (duration - position) / release)
}

export function oscillator(s: Settings, id: Channel, t: number) {
  const i = channels.indexOf(id)
  const clock = s.lfoClock
  const phase = clock.cycles[i]! + (t - clock.time) * frequency(s, id) + s[`phase${id}`] / 360
  const f = phase - Math.floor(phase)
  const level = lfoEnvelope(s, id, t)
  switch (s[`shape${id}`]) {
    case 'Sine':
      return level * Math.sin(Math.PI * 2 * f)
    case 'Triangle':
      return level * (1 - 4 * Math.abs(f - 0.5))
    case 'Square':
      return f < 0.5 ? level : -level
    case 'Saw':
      return level * (2 * f - 1)
    case 'Hold':
    case 'Smooth random': {
      const random = (index: number) => {
        const x = Math.sin(index * 17.87 + id.charCodeAt(0)) * 32442
        return 2 * (x - Math.floor(x)) - 1
      }
      const index = Math.floor(phase)
      const here = random(index)
      return (
        level * (s[`shape${id}`] === 'Hold' ? here : here + (random(index + 1) - here) * f * f * (3 - 2 * f))
      )
    }
  }
}

export type MappingEdit = { key: Parameter; bit: number; amount: number; range?: RouteRange | null }

/** Edit a mapping without sharing a nested object with the original preset. */
export function editMapping(base: Settings, { key, bit, amount, range }: MappingEdit) {
  const routes = { ...base.routes, [key]: (base.routes[key] ?? 0) | bit }
  const routeAmounts = { ...base.routeAmounts, [key]: { ...base.routeAmounts[key], [bit]: amount } }
  const routeRanges = { ...base.routeRanges }
  if (range !== undefined) {
    const maps = { ...routeRanges[key] }
    if (range === null) delete maps[bit]
    else maps[bit] = range
    if (Object.keys(maps).length) routeRanges[key] = maps
    else delete routeRanges[key]
  }
  return { routes, routeAmounts, routeRanges }
}

const unit = (v: number) => Math.min(1, Math.max(0, v))
/** Depth is already applied to both source signals. Oscillators are bipolar,
 * the detector opens from silence. Reverse a route before shaping its curve. */
export function rangePosition(range: RouteRange, signal: number, mic: boolean, reverse: boolean) {
  let u = mic ? unit(Math.abs(signal) * range.scale) : unit(0.5 + 0.5 * signal * range.scale)
  if (reverse) u = 1 - u
  return u ** range.curve
}

function apply(base: Settings, out: Settings, keys: Parameter[], signals: number[], input: number) {
  for (const key of keys) {
    const mask = base.routes[key]!
    const amounts = base.routeAmounts[key]
    const ranges = base.routeRanges[key]
    const [, min, max, step] = controls[key]
    const logarithmic = key === 'viscosity'
    let delta = 0,
      mapped = 0,
      weight = 0
    for (let i = 0; i <= channels.length; i++) {
      const bit = 1 << i
      if (!(mask & bit)) continue
      const amount = amounts?.[bit] ?? 1
      const mic = bit === 16
      const signal = mic ? input : signals[i]!
      const range = ranges?.[bit]
      if (!range) {
        delta += signal * amount
        continue
      }
      const flip = mic && (signal < 0 || (signal === 0 && base.chainDepth < 0))
      const u = rangePosition(range, signal, mic, flip !== amount < 0)
      const target = logarithmic
        ? range.min * (range.max / range.min) ** u
        : range.min + (range.max - range.min) * u
      mapped += target * Math.abs(amount)
      weight += Math.abs(amount)
    }
    // Absolute mappings share the destination proportionally. Keep the
    // original value for any unused weight, then add relative modulation.
    const origin = weight > 1 ? mapped / weight : base[key] * (1 - weight) + mapped
    const x = logarithmic ? origin * (max / min) ** delta : origin + (max - min) * delta
    out[key] = Math.max(min, Math.min(max, step === 1 ? Math.round(x) : x))
  }
}

// All feedback paths read the same previous sample. A fixed control clock makes
// loops independent of frame cadence and of the order mappings were added in.
const samples = 120
const checkpointSeconds = 30
const cache = new WeakMap<Settings, LfoClock>()
// A morph emits a new settings object per frame. Its discrete controls (and
// feedback network) still belong to one endpoint. Keep the two clocks separate,
// including when both sides were loaded from the same preset.
const owners = new WeakMap<Settings, Settings>()
export function carryFeedback(surface: Settings, frame: Settings) {
  if (Object.keys(surface.routes).some((key) => internal.has(key)))
    owners.set(frame, owners.get(surface) ?? surface)
  return frame
}
function sample(base: Settings, t: number, keys: Parameter[], input = 0) {
  const out = copySettings(base)
  const feedback = keys.filter((key) => internal.has(key))
  const origin = t < base.lfoClock.time ? initialClock : base.lfoClock
  let clock = origin
  if (feedback.length) {
    const owner = owners.get(base) ?? base
    const prior = cache.get(owner)
    if (prior && prior.time <= t && prior.time >= origin.time) clock = prior
    const tick = Math.floor((t - origin.time) * samples)
    let start = Math.round((clock.time - origin.time) * samples)
    // Ordinary playback advances a few ticks at a time. Files always have a
    // recent checkpoint. Bound work on a discontinuous seek without history
    // by jumping the carrier forward before integrating the last second.
    if (tick - start > samples * checkpointSeconds) {
      start = tick - samples
      const elapsed = start / samples
      clock = {
        ...origin,
        time: origin.time + elapsed,
        cycles: channels.map((id, i) => origin.cycles[i]! + elapsed * frequency(base, id)),
      }
    }
    for (let j = start; j < tick; j++) {
      out.lfoClock = clock
      apply(base, out, feedback, clock.signals, input)
      const time = origin.time + (j + 1) / samples
      clock = {
        time,
        triggers: clock.triggers,
        cycles: channels.map((id, i) => clock.cycles[i]! + frequency(out, id) / samples),
        signals: channels.map((id) => (oscillator(out, id, time) * out[`depth${id}`]) / 100),
      }
    }
    cache.set(owner, clock)
    apply(base, out, feedback, clock.signals, input)
  }
  out.lfoClock = {
    ...clock,
    time: t,
    cycles: channels.map((id, i) => clock.cycles[i]! + (t - clock.time) * frequency(out, id)),
  }
  const signals = channels.map((id) => (oscillator(out, id, t) * out[`depth${id}`]) / 100)
  out.lfoClock.signals = signals
  apply(
    base,
    out,
    keys.filter((key) => !internal.has(key)),
    signals,
    input,
  )
  return out
}

// Checkpoint a long-running feedback loop on export. Save the completed
// control tick so fractional-frame progress resumes on the same sample grid.
export function snapshotLfo(base: Settings, t: number) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.some((key) => internal.has(key))) return base
  if (t - base.lfoClock.time < checkpointSeconds && !owners.has(base)) return base
  sample(base, t, keys)
  return { ...base, lfoClock: cache.get(owners.get(base) ?? base)! }
}
// Anchor phase at the edit so changing speed never multiplies the new rate by
// the entire scene age. Envelope triggers share the same pause-aware clock.
export function retune(base: Settings, next: Settings, t: number): Settings {
  const keys = Object.keys(base.routes) as Parameter[]
  const clock = sample(base, t, keys).lfoClock
  const triggers = channels.map((id, i) =>
    next[`envelope${id}`] && (!base[`envelope${id}`] || next[`loop${id}`] !== base[`loop${id}`])
      ? t
      : next.lfoClock.triggers[i]!,
  )
  return { ...next, lfoClock: { ...clock, triggers } }
}
export function modulate(base: Settings, t: number, input = 0) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.length && t >= base.lfoClock.time) return base
  return sample(base, t, keys, input)
}

// Only the freshly sampled settings belong to this frame. Reuse them for
// ice and mixture adjustments without mutating the editable scene.
export function liveSettings(base: Settings, sim: { signalTime: number; time: number }, input = 0) {
  const state = modulate(base, sim.signalTime, input)
  return state === base ? airState(base, sim.time) : applyAir(state, sim.time)
}
