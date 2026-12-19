import {
  channels,
  controls,
  initialClock,
  lfoDials,
  type Channel,
  type LfoClock,
  type Parameter,
  type Settings,
} from './settings'
export { channels, type Channel }

export const assignable = (key: Parameter) =>
  ![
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
  ].includes(key)

const internal = new Set([
  'tempo',
  ...channels.flatMap((id) => Object.keys(lfoDials).map((key) => key + id)),
])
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
        level *
        (s[`shape${id}`] === 'Hold' ? here : here + (random(index + 1) - here) * f * f * (3 - 2 * f))
      )
    }
  }
}

function apply(base: Settings, out: Settings, keys: Parameter[], signals: number[], input: number) {
  for (const key of keys) {
    const mask = base.routes[key]!
    const amounts = base.routeAmounts[key]
    let delta = mask & 16 ? input * (amounts?.[16] ?? 1) : 0
    for (let i = 0; i < channels.length; i++)
      if (mask & (1 << i)) delta += signals[i]! * (amounts?.[1 << i] ?? 1)
    const [, min, max, step] = controls[key]
    const x = key === 'viscosity' ? base[key] * (max / min) ** delta : base[key] + (max - min) * delta
    out[key] = Math.max(min, Math.min(max, step === 1 ? Math.round(x) : x))
  }
}

// All feedback paths read the same previous sample. A fixed control clock makes
// loops independent of frame cadence and of the order mappings were added in.
const samples = 120
const checkpointSeconds = 30
const cache = new WeakMap<Settings, LfoClock>()
function sample(base: Settings, t: number, keys: Parameter[], input = 0) {
  const out = { ...base }
  const feedback = keys.filter((key) => internal.has(key))
  const origin = t < base.lfoClock.time ? initialClock : base.lfoClock
  let clock = origin
  if (feedback.length) {
    const prior = cache.get(base)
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
    cache.set(base, clock)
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
  if (t - base.lfoClock.time < checkpointSeconds || !keys.some((key) => internal.has(key))) return base
  sample(base, t, keys)
  return { ...base, lfoClock: cache.get(base)! }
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
