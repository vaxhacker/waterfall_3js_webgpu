import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

// Integer units keep all the dotted and triplet divisions exact across bar lines.
const units = 24
export const divisions = [
  ['1', 384],
  ['1/2 dotted', 288],
  ['1/1 triplet', 256],
  ['1/2', 192],
  ['1/4 dotted', 144],
  ['1/2 triplet', 128],
  ['1/4', 96],
  ['1/8 dotted', 72],
  ['1/4 triplet', 64],
  ['1/8', 48],
  ['1/16 dotted', 36],
  ['1/8 triplet', 32],
  ['1/16', 24],
  ['1/32 dotted', 18],
  ['1/16 triplet', 16],
  ['1/32', 12],
  ['1/64 dotted', 9],
  ['1/32 triplet', 8],
  ['1/64', 6],
  ['1/64 triplet', 4],
] as const

export const slots = Array.from({ length: 16 }, (_, i) => i)
export type Lane = 'cut' | 'res'

function program(
  name: string,
  mode: number,
  length: number,
  division: number,
  reset: number,
  glide: number,
  trim: number,
  cut: number[],
  res: number[],
) {
  const patch: Patch = { mode, length, division, reset, glide, trim }
  for (const i of slots) {
    patch['cut' + i] = cut[i]!
    patch['res' + i] = res[i]!
  }
  return { name, patch }
}

const presets = [
  program(
    'Hot rivets',
    0,
    16,
    12,
    1,
    22,
    0,
    [810, 374, 511, 295, 638, 425, 715, 868, 521, 285, 620, 382, 756, 338, 510, 665],
    [18, 49, 32, 76, 44, 65, 37, 21, 83, 56, 38, 71, 24, 44, 75, 58],
  ),
  program(
    'Brass whistle',
    1,
    7,
    11,
    0,
    8,
    5,
    [460, 525, 721, 549, 672, 382, 614, 360, 818, 356, 541, 351, 678, 527, 329, 718],
    [84, 33, 93, 61, 85, 37, 69, 17, 65, 94, 38, 82, 68, 55, 83, 76],
  ),
  program(
    'Slag tide',
    0,
    8,
    9,
    0,
    368,
    0,
    [314, 382, 528, 753, 952, 790, 620, 495, 304, 636, 804, 930, 714, 540, 430, 384],
    [34, 62, 80, 58, 36, 21, 36, 40, 61, 93, 61, 31, 22, 31, 43, 50],
  ),
  program(
    'Spark shower',
    1,
    13,
    16,
    1,
    33,
    4,
    [808, 514, 663, 820, 670, 477, 714, 841, 401, 624, 819, 933, 368, 612, 418, 990],
    [11, 58, 35, 90, 39, 41, 57, 24, 48, 60, 36, 11, 86, 33, 18, 65],
  ),
]
const initial = presets[0]!.patch
const dial = (key: string, label: string, min: number, max: number): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value: initial[key]!,
})

export const frequency = (cut: number) => 40 * 400 ** (cut / 1000)
export const resonance = (res: number) => 0.6 * (8 / 0.6) ** (res / 100)

export function target(p: Patch, index: number, rate: number) {
  const hz = Math.min(rate * 0.45, frequency(p['cut' + index]!))
  const q = resonance(p['res' + index]!)
  // Web Audio low-pass takes decibels, band-pass takes a linear Q.
  return { hz, q, db: 20 * Math.log10(q), compensation: 1 / Math.sqrt(Math.max(1, q)) }
}

export function position(p: Patch, tick: number) {
  const time = Math.max(0, tick)
  const elapsed = (p.reset ? time % 16 : time) * units
  const phase = elapsed / divisions[p.division!]![1]
  const step = Math.floor(phase + 1e-9)
  return { index: step % p.length!, fraction: Math.max(0, phase - step) }
}

/** All boundaries inside one sixteenth, plus the opening value so that a seek,
 * a skipped pulse or a live edit is picked up even during a whole-note hold. */
export function steps(p: Patch, tick: number) {
  const start = (p.reset ? tick % 16 : tick) * units
  const span = divisions[p.division!]![1]
  const result = [{ index: position(p, tick).index, offset: 0 }]
  for (let offset = span - (start % span); offset < units; offset += span) {
    result.push({ index: ((start + offset) / span) % p.length!, offset: offset / units })
  }
  return result
}

/** Move just the active pairs, leaving any parked steps in place. */
export function shift(p: Patch, delta: number) {
  const edit: Patch = {}
  for (let i = 0; i < p.length!; i++) {
    const source = (((i - delta) % p.length!) + p.length!) % p.length!
    edit['cut' + i] = p['cut' + source]!
    edit['res' + i] = p['res' + source]!
  }
  return edit
}

interface Ramp {
  start: number
  end: number
  from: number
  to: number
}

export function glideValue(r: Ramp, time: number, log: boolean) {
  if (time >= r.end) return r.to
  if (time <= r.start) return r.from
  const blend = (time - r.start) / (r.end - r.start)
  return log ? r.from * (r.to / r.from) ** blend : r.from + (r.to - r.from) * blend
}

// Preserve the part of a scheduled ramp already heard when a new target
// interrupts it. Keep only the small lookahead window on the owning deck.
function automate(param: AudioParam, log: boolean) {
  const queue: Ramp[] = []
  const ramp = (v: number, at: number) =>
    log ? param.exponentialRampToValueAtTime(v, at) : param.linearRampToValueAtTime(v, at)
  return (to: number, at: number, duration: number, now: number) => {
    // A reduction in swing can pull the next pulse over the previous
    // pulse's last subdivisions. At most six subdivisions need revisiting.
    while (queue.length > 7 || (queue.length > 1 && queue[1]!.start < now)) queue.shift()
    const rewind = queue.length > 0 && queue.at(-1)!.start >= at
    if (rewind) {
      param.cancelScheduledValues(at)
      while (queue.length && queue.at(-1)!.start >= at) queue.pop()
    }
    const last = queue.at(-1)
    if (last?.to === to) {
      if (rewind && last.end >= at) ramp(to, last.end)
      return
    }
    const from = last ? glideValue(last, at, log) : to
    if (last && last.end >= at) {
      param.cancelScheduledValues(at)
      ramp(from, at)
    } else {
      param.setValueAtTime(from, at)
    }
    const end = at + (last ? duration : 0)
    if (end > at) ramp(to, end)
    else if (from !== to) param.setValueAtTime(to, at)
    queue.push({ start: at, end, from, to })
  }
}

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  input.channelCount = 1
  input.channelCountMode = 'explicit'
  const low = ctx.createBiquadFilter(),
    band = ctx.createBiquadFilter()
  low.type = 'lowpass'
  band.type = 'bandpass'
  const balance = ctx.createGain(),
    lp = ctx.createGain(),
    bp = ctx.createGain()
  const trim = ctx.createGain(),
    guard = ctx.createWaveShaper()
  // A unity-slope soft knee bounds the wet return, including trim and filter peaks.
  guard.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i - 1024) / 256))
  input.connect(low).connect(balance).connect(lp).connect(trim)
  input.connect(band).connect(bp).connect(trim)
  trim.connect(guard).connect(output)

  const lowHz = automate(low.frequency, true),
    bandHz = automate(band.frequency, true)
  const lowQ = automate(low.Q, false),
    bandQ = automate(band.Q, true)
  const compensate = automate(balance.gain, true)
  const tune = (p: Patch, index: number, time: number, now: number) => {
    const { hz, q, db, compensation } = target(p, index, ctx.sampleRate)
    const glide = p.glide! / 1000
    lowHz(hz, time, glide, now)
    bandHz(hz, time, glide, now)
    lowQ(db, time, glide, now)
    bandQ(q, time, glide, now)
    compensate(compensation, time, glide, now)
  }
  let mode: number | undefined, gain: number | undefined
  // Only for songs from before soundVersion.
  let even: Frame | undefined
  let skew = 0
  return {
    input,
    update(p) {
      input.channelCount = p.soundVersion ? 2 : 1
      const now = ctx.currentTime
      if (mode === undefined) tune(p, 0, now, now)
      if (mode !== p.mode) {
        if (mode === undefined) {
          lp.gain.value = 1 - p.mode!
          bp.gain.value = p.mode!
        } else {
          lp.gain.setTargetAtTime(1 - p.mode!, now, 0.004)
          bp.gain.setTargetAtTime(p.mode!, now, 0.004)
        }
        mode = p.mode
      }
      if (gain !== p.trim) {
        const level = 10 ** (p.trim! / 20) / 4
        if (gain === undefined) trim.gain.value = level
        else trim.gain.setTargetAtTime(level, now, 0.006)
        gain = p.trim
      }
    },
    pulse(p, frame) {
      const { time, step, seconds } = frame
      // Every pulse brings its own swung length. Older songs swing it a second
      // time, from the distance between the two pulses of a pair.
      if (step % 2 === 0) even = frame
      else if (even && even.step + 1 === step)
        skew = Math.max(0, Math.min(0.5, (time - even.time) / seconds - 1))
      const span = p.soundVersion ? seconds : seconds * (step % 2 ? 1 - skew : 1 + skew)
      const now = ctx.currentTime
      for (const { index, offset } of steps(p, step)) {
        tune(p, index, Math.max(now, time + offset * span), now)
      }
    },
    close() {
      for (const node of [input, low, band, balance, lp, bp, trim, guard]) node.disconnect()
    },
  }
}

export const device: Module = {
  patterns: true,
  tone: ['division', 'glide', 'trim'],
  id: 'millwheel',
  title: 'Millwheel Meltdown',
  kind: 'effect',
  accent: '#ffb558',
  help: 'Draw cutoff and resonance across the two tracks. Tap a number between them to set the last step. The wheel follows the host clock.',
  presets,
  dials: [
    soundVersion,
    { ...dial('mode', 'Filter', 0, 1), choices: ['Low pass', 'Band pass'], hidden: true },
    { ...dial('length', 'Steps', 1, 16), hidden: true },
    { ...dial('division', 'Step time', 0, divisions.length - 1), choices: divisions.map(d => d[0]) },
    { ...dial('glide', 'Glide', 0, 500), unit: ' ms' },
    { ...dial('trim', 'Output trim', -12, 12), unit: ' dB' },
    { ...dial('reset', 'Bar reset', 0, 1), choices: ['Continue', 'Restart each bar'] },
    ...slots.flatMap(i => [
      { ...dial('cut' + i, 'Cutoff ' + (i + 1), 0, 1000), hidden: true },
      { ...dial('res' + i, 'Resonance ' + (i + 1), 0, 100), hidden: true },
    ]),
  ],
  create,
}
