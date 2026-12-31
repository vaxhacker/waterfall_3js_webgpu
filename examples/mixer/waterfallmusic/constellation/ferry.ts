import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

// Periods in host sixteenths. One pendulum crossing takes one reader period.
export const periods = [0.25, 0.5, 1, 4 / 3, 2, 8 / 3, 3, 4, 16 / 3, 6, 8, 12, 16, 24, 32, 64, 128, 256, 512]
export const bars = [
  '1/64',
  '1/32',
  '1/16',
  '1/8 triplet',
  '1/8',
  '1/4 triplet',
  '1/8 dotted',
  '1/4',
  '1/2 triplet',
  '1/4 dotted',
  '1/2',
  '1/2 dotted',
  '1',
  '1½',
  '2',
  '4',
  '8',
  '16',
  '32',
]
export const rates = ['Still', ...bars]
export const shapes = ['Sine', 'Triangle', 'Ramp', 'Square', 'Random']
export const targets = ['Off', 'Offset', 'Depth', 'Gravity']
export const lanes = ['a', 'b', 'c'] as const
export const minSpan = 14
const tau = Math.PI * 2
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
const cycle = (n: number) => n - Math.floor(n)

const initial: Patch = {
  reader: 12,
  reverse: 0,
  pendulum: 1,
  wave: 16,
  upstream: 0,
  start: 8,
  end: 92,
  linked: 0,
  slope: 13,
  near: 50,
  far: 50,
  multiply: 1.75,
  ripple: 54,
  scan: 0,
  offset: 5,
  depth: 94,
  gravity: 0,
  multi: 0,
  phase: 180,
  exponent: 1.5,
  leftWave: 0,
  rightWave: 0,
  rightExponent: 1.5,
  aShape: 0,
  aRate: 14,
  aTarget: 1,
  aAmount: 18,
  bShape: 1,
  bRate: 13,
  bTarget: 1,
  bAmount: 7,
  cShape: 4,
  cRate: 7,
  cTarget: 0,
  cAmount: 25,
}

function dial(key: string, label: string, min: number, max: number, unit = '', step = 1): Dial {
  return { key, label, min, max, unit, step, value: initial[key]! }
}
function panel(key: string, label: string, min = 0, max = 1): Dial {
  return { ...dial(key, label, min, max), hidden: true }
}

const dials: Dial[] = [
  dial('depth', 'Depth ±', -100, 100, '%'),
  dial('offset', 'Offset', 0, 100, '%'),
  dial('gravity', 'Gravity', -100, 100, '%'),
  dial('multiply', 'Waves', 0.25, 5, '×', 0.05),
  dial('ripple', 'Ripple', 0, 100, '%'),
  { ...dial('scan', 'Scan', 0, 2), choices: ['Following', 'Cross sea', 'Standing'] },
  dial('multi', 'Right waves ±', -3, 3, '×', 0.05),
  dial('phase', 'Right phase', 0, 360, '°'),
  dial('exponent', 'Exponent', 1, 5, '×', 0.05),
  { ...panel('leftWave', 'Left wave', 0, shapes.length - 1), extension: true },
  { ...panel('rightWave', 'Right wave', 0, shapes.length), extension: true },
  { ...dial('rightExponent', 'Right exponent', 1, 5, '×', 0.05), extension: true },
  dial('slope', 'Feather', 0, 50, '%'),
  dial('near', 'Start level', 0, 100, '%'),
  dial('far', 'End level', 0, 100, '%'),
  panel('reader', 'Reader period', 0, bars.length - 1),
  panel('reverse', 'Reverse reader'),
  panel('pendulum', 'Pendulum'),
  panel('wave', 'Wave period', 0, rates.length - 1),
  panel('upstream', 'Reverse waves'),
  panel('start', 'Motion starts', 0, 100 - minSpan),
  panel('end', 'Motion ends', minSpan, 100),
  panel('linked', 'Lock span'),
  ...lanes.flatMap(lane => {
    const label = lane.toUpperCase() + ' '
    return [
      panel(lane + 'Shape', label + 'shape', 0, shapes.length - 1),
      panel(lane + 'Rate', label + 'period', 0, bars.length - 1),
      panel(lane + 'Target', label + 'destination', 0, targets.length - 1),
      panel(lane + 'Amount', label + 'range', -100, 100),
    ]
  }),
]

export function readerPosition(p: Patch, tick: number) {
  const travel = tick / periods[p.reader!]!
  const leg = p.pendulum ? 1 - Math.abs(2 * cycle(travel / 2) - 1) : cycle(travel)
  return p.reverse ? 1 - leg : leg
}

/** Keep at least one handle width between the two buoys. */
export function moveBuoy(p: Patch, key: 'start' | 'end', position: number): Patch {
  const value = Math.round(position)
  if (p.linked) {
    const delta = clamp(value - p[key]!, -p.start!, 100 - p.end!)
    return { start: p.start! + delta, end: p.end! + delta }
  }
  return key === 'start'
    ? { start: clamp(value, 0, p.end! - minSpan) }
    : { end: clamp(value, p.start! + minSpan, 100) }
}

export function oscillator(shape: number, turns: number, salt: number) {
  const x = cycle(turns)
  switch (shape) {
    case 1:
      return 1 - 4 * Math.abs(x - 0.5)
    case 2:
      return 2 * x - 1
    case 3:
      return x < 0.5 ? 1 : -1
    case 4: {
      // Clock-indexed sample and hold. Seeking back gives the same value.
      let bits = Math.imul(Math.floor(turns) + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x45d9f3b)
      bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b)
      return (bits ^ (bits >>> 16)) / 2147483648
    }
    default:
      return Math.sin(tau * x)
  }
}

/** A range of 50 spans half the destination's travel. Sum first, then clip. */
export function tide(p: Patch, tick: number) {
  const sum = [0, 0, 0, 0]
  const signals = lanes.map((lane, index) => {
    const turns = tick / periods[p[lane + 'Rate']!]!
    const value = (oscillator(p[lane + 'Shape']!, turns, index) * p[lane + 'Amount']!) / 100
    const dest = p[lane + 'Target']!
    if (dest) sum[dest] = sum[dest]! + value
    return value
  })
  const travel = p.wave ? (tick / periods[p.wave - 1]!) * (p.upstream ? -1 : 1) : 0
  const offset = clamp(p.offset! / 100 + sum[1]! / 2)
  const depth = clamp(p.depth! / 100 + sum[2]!, -1, 1)
  const gravity = clamp(p.gravity! / 100 + sum[3]!, -1, 1)
  const start = p.start! / 100
  const end = Math.max(start + minSpan / 100, p.end! / 100)
  const feather = Math.min(p.slope! / 100, (end - start) / 2)
  return {
    position: readerPosition(p, tick),
    phase: cycle(travel + offset),
    depth,
    gravity,
    signals,
    start,
    end,
    feather,
  }
}

/** A phase-warped wave with a travelling or standing secondary ripple.
 * Right phase of 180° gives complementary linear gains at neutral gravity.
 * Exponent stretches both sides of the centre without changing that symmetry. */
export function levels(p: Patch, state: ReturnType<typeof tide>, x: number) {
  const { start, end, feather, gravity, phase, depth } = state
  const dock = (x < (start + end) / 2 ? p.near! : p.far!) / 100
  if (x <= start || x >= end) return { left: dock, right: dock }
  const edge = feather ? clamp(Math.min(x - start, end - x) / feather) : 1
  const blend = edge * edge * (3 - 2 * edge)
  const wake =
    p.scan === 2
      ? Math.sin(tau * 3 * x) * Math.cos(tau * phase)
      : Math.sin(tau * (2 * x + (p.scan ? -2 : 1) * phase))
  const warp = p.ripple! * (0.0022 * wake + 0.00055 * Math.sin(tau * (5 * x - phase)))
  const angle = x * p.multiply! + phase + warp
  function channel(turns: number, right: boolean) {
    const separate = right && !!p.rightWave
    const shape = separate ? p.rightWave! - 1 : p.leftWave!
    const exponent = separate ? p.rightExponent! : p.exponent!
    const wave = shape ? oscillator(shape, turns, Number(separate)) : Math.sin(tau * turns)
    const shaped = Math.sign(wave) * (1 - (1 - Math.abs(wave)) ** exponent)
    const level = 0.5 + 0.5 * (gravity + (1 - Math.abs(gravity)) * depth * shaped)
    return clamp(dock + blend * (level - dock))
  }
  return { left: channel(angle, false), right: channel(angle + p.phase! / 360 + x * p.multi!, true) }
}

export function reading(p: Patch, tick: number) {
  const state = tide(p, tick)
  return levels(p, state, state.position)
}

export function createFerry(context: BaseAudioContext, output: AudioNode): Processor {
  // Speakers upmix a mono send to both sides. True stereo stays isolated.
  const input = context.createGain()
  input.channelCount = 2
  input.channelCountMode = 'explicit'
  const split = context.createChannelSplitter(2)
  const join = context.createChannelMerger(2)
  const port = context.createGain()
  const starboard = context.createGain()
  input.connect(split)
  split.connect(port, 0)
  split.connect(starboard, 1)
  port.connect(join, 0, 0)
  starboard.connect(join, 0, 1)
  join.connect(output)
  // The sweep that sounds and those the host has sent ahead.
  const sweeps: { frame: Frame; patch: Patch; until: number }[] = []
  let closed = false

  // Linear ramps avoid discontinuities on edits, hard edges and reader wraps.
  // A nominal tick is available immediately for offline or single-pulse use.
  // When the next timestamp arrives, correct the remaining segment for swing.
  function sweep(p: Patch, frame: Frame, until: number) {
    const from = Math.max(context.currentTime, frame.time)
    if (from >= until) return
    port.gain.cancelScheduledValues(from + 1e-6)
    starboard.gain.cancelScheduledValues(from + 1e-6)
    // Increase control resolution for fast scans with several waves per pass.
    const samples = Math.max(300 * (until - from), 40 / periods[p.reader!]!)
    const count = Math.min(256, Math.ceil(samples))
    for (let i = 1; i <= count; i++) {
      const time = i === count ? until : from + ((until - from) * i) / count
      const tick = frame.step + (time - frame.time) / (until - frame.time)
      const { left, right } = reading(p, tick)
      port.gain.linearRampToValueAtTime(left, time)
      starboard.gain.linearRampToValueAtTime(right, time)
    }
  }

  return {
    input,
    update(p) {
      if (closed || sweeps.length) return
      const { left, right } = reading(p, 0)
      port.gain.value = left
      starboard.gain.value = right
    },
    pulse(p, { late = 0, ...played }) {
      if (closed || !(played.seconds > 0)) return
      // A sweep starts with its step, also when the ferry comes in later.
      const frame = { ...played, time: played.time - late }
      while (sweeps.length > 1 && sweeps[1]!.frame.time <= context.currentTime) sweeps.shift()
      const previous = sweeps.at(-1)
      let until = frame.time + frame.seconds
      if (previous && previous.frame.step + 1 === frame.step) {
        const last = previous.frame
        if (Math.abs(previous.until - frame.time) > 1e-6) {
          sweep(previous.patch, last, frame.time)
          previous.until = frame.time
        }
        // The host swings pairs. A long first step shortens the second by
        // exactly the same amount, including the last offbeat in an export.
        const proportion = (frame.time - last.time) / last.seconds
        if (proportion > 0 && proportion < 2) until = frame.time + (2 - proportion) * frame.seconds
      } else {
        const at = Math.max(frame.time, context.currentTime)
        const { left, right } = reading(p, frame.step + (at - frame.time) / frame.seconds)
        port.gain.linearRampToValueAtTime(left, at)
        starboard.gain.linearRampToValueAtTime(right, at)
      }
      sweep(p, frame, until)
      sweeps.push({ patch: p, frame, until })
    },
    cancelPulses(from) {
      while (sweeps.length && sweeps.at(-1)!.frame.time >= from) sweeps.pop()
      port.gain.cancelScheduledValues(from + 1e-6)
      starboard.gain.cancelScheduledValues(from + 1e-6)
      const last = sweeps.at(-1)
      if (!last || last.until <= from + 1e-6) return
      // That took the ramp under way as well. Take it as far as this moment.
      const { patch, frame, until } = last
      const { left, right } = reading(patch, frame.step + (from - frame.time) / (until - frame.time))
      port.gain.linearRampToValueAtTime(left, from)
      starboard.gain.linearRampToValueAtTime(right, from)
    },
    close() {
      if (closed) return
      closed = true
      for (const node of [input, split, port, starboard, join]) node.disconnect()
    },
  }
}

export const device: Module = {
  id: 'ferry',
  active: (key, p) => key !== 'rightExponent' || !!p.rightWave,
  title: 'Ferry-Go-Round',
  kind: 'effect',
  accent: '#ffcd7b',
  help: 'Drag the brass buoys to set the moving span. Reverse the reader or let it swing like a pendulum. Match the waves for tremolo. Gauges show channel gain.',
  dials,
  create: createFerry,
  presets: [
    { name: 'Harbor lights', patch: initial },
    {
      name: 'Bell buoy',
      patch: {
        ...initial,
        reader: 7,
        pendulum: 0,
        wave: 0,
        multiply: 1,
        depth: 100,
        ripple: 0,
        phase: 0,
        start: 0,
        end: 100,
        slope: 0,
        exponent: 2.5,
        offset: 0,
        aTarget: 0,
        bTarget: 0,
      },
    },
    {
      name: 'Twin screws',
      patch: {
        ...initial,
        wave: 13,
        reader: 10,
        reverse: 1,
        pendulum: 0,
        upstream: 1,
        phase: 120,
        multi: 1.25,
        scan: 1,
        ripple: 68,
        exponent: 2,
        start: 16,
        end: 85,
        near: 28,
        far: 28,
        slope: 8,
        aTarget: 2,
        aAmount: -25,
        bTarget: 2,
        bAmount: -20,
        cTarget: 3,
        cAmount: 35,
      },
    },
    {
      name: 'Night watch',
      patch: {
        ...initial,
        wave: 18,
        reader: 14,
        multiply: 1.2,
        phase: 195,
        gravity: 20,
        depth: -88,
        scan: 2,
        slope: 20,
        ripple: 30,
        start: 12,
        end: 75,
        linked: 1,
        near: 42,
        far: 65,
        aTarget: 3,
        bTarget: 3,
        cTarget: 3,
        cAmount: 8,
        cRate: 12,
      },
    },
  ],
}
