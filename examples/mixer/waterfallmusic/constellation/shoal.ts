import { gridTime } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const centers = Array.from({ length: 32 }, (_, i) => 31.25 * 2 ** ((9 * i) / 31))
export const divisions = ['1/64', '1/32', '1/16', '1/8', '1/4', '1/2', '1', '2', '4', '8', '16', '32']
export const shapes = ['Sine', 'Triangle', 'Ramp', 'Square', 'Random']
export const destinations = ['Offset', 'Invert', 'Gravity']
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
const wrap = (n: number) => n - Math.floor(n)
const tau = 2 * Math.PI
const lanes = [0, 1, 2, 3]
const field = (key: string, label: string, value: number, max: number, min = 0, step = 1): Dial => ({
  key,
  label,
  min,
  max,
  step,
  value,
  hidden: true,
})

const dials: Dial[] = [
  { key: 'multiply', label: 'Multiply', min: 0.25, max: 10, step: 0.05, value: 3.35, unit: '×' },
  { key: 'ripple', label: 'Ripple', min: 0, max: 100, step: 1, value: 52, unit: '%' },
  { key: 'scan', label: 'Scan', min: 0, max: 100, step: 1, value: 37, unit: '%' },
  { key: 'invert', label: 'Invert', min: -100, max: 100, step: 1, value: 98, unit: '%' },
  { key: 'gravity', label: 'Gravity', min: -100, max: 100, step: 1, value: -2, unit: '%' },
  { key: 'agility', label: 'Agility', min: 0, max: 100, step: 1, value: 84, unit: '%' },
  { key: 'release', label: 'Release', min: 0, max: 650, step: 1, value: 32, unit: ' ms' },
  { key: 'slope', label: 'Slope', min: 0, max: 8, step: 0.1, value: 2.5, unit: ' bands' },
  {
    key: 'spread',
    label: 'Stereo spread',
    min: 0,
    max: 3,
    step: 1,
    value: 3,
    choices: ['Mono', 'Subtle', 'Medium', 'Wide'],
  },
  { key: 'width', label: 'Width', min: 0, max: 100, step: 1, value: 95, unit: '%' },
  { key: 'bass', label: 'Mono below', min: 0, max: 500, step: 1, value: 116, unit: ' Hz' },
  field('display', 'View bands', 0, 1),
  field('page', 'Edit panel', 0, 4),
  field('freeze', 'Freeze motion', 0, 1),
  field('offset', 'Offset', 21, 100),
  field('low', 'First moving band', 2, 31),
  field('high', 'Last moving band', 29, 31),
  field('link', 'Link window', 0, 1),
  field('floor', 'Low shelf gain', 24, 100),
  field('ceiling', 'High shelf gain', 15, 100),
  field('equal', 'Link shelf gains', 0, 1),
  ...lanes.flatMap(i => {
    const name = i ? 'LFO ' + i : 'Wave'
    return [
      field('mode' + i, name + ' rate scale', 0, 2),
      field('rate' + i, name + ' bar division', [7, 8, 6, 9][i]!, divisions.length - 1),
      field('hz' + i, name + ' Hz', [0.2, 0.13, 0.51, 0.08][i]!, 4, -4, 0.01),
      field('triplet' + i, name + ' triplet', 0, 1),
      field('dotted' + i, name + ' dotted', 0, 1),
      field('reverse' + i, name + ' reverse', 0, 1),
      field('phase' + i, name + ' phase memory', 0, 65536, 0, 0.000001),
      ...(i
        ? [
            field('shape' + i, name + ' waveform', i - 1, shapes.length - 1),
            field('route' + i, name + ' destinations', 1 << (i - 1), 7),
            field('depth' + i, name + ' range', [0, 27, 0, 11][i]!, 100),
          ]
        : []),
    ]
  }),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** One bar is sixteen straight host ticks. Both switches together select the golden ratio. */
export function period(p: Patch, lane: number) {
  const triplet = p['triplet' + lane]
  const dotted = p['dotted' + lane]
  const factor = triplet && dotted ? 1.618 : triplet ? 2 / 3 : dotted ? 1.5 : 1
  return 2 ** (p['rate' + lane]! - 2) * factor
}

// Beat-synced lanes use the straight tick, free-running lanes use elapsed
// seconds. Both the panel and the processor query that same point in time.
export function elapsedRate(tick: number, straight: number, barSteps = 16, swing = 0) {
  return tick && swing ? (straight * gridTime(tick, barSteps, swing)) / tick : straight
}
function straightRate({ step, seconds, barSteps = 16, swing = 0 }: Frame) {
  const t = step % barSteps
  return seconds / (gridTime(t + 1, barSteps, swing) - gridTime(t, barSteps, swing))
}

function travel(p: Patch, lane: number, tick: number, seconds: number) {
  if (p.freeze) return 0
  const mode = p['mode' + lane]
  const hz = p['hz' + lane]!
  const cycles = mode ? tick * seconds * (mode === 1 ? Math.abs(hz) : hz) : tick / period(p, lane)
  return p['reverse' + lane] ? -cycles : cycles
}

// Retain the cycle number for repeatable sample-and-hold, including a reverse crossing of zero.
const memory = (cycles: number) => wrap(cycles / 65536) * 65536
export function phase(p: Patch, lane: number, tick: number, seconds: number) {
  return memory(travel(p, lane, tick, seconds) + p['phase' + lane]!)
}

/** A free-running lane keeps its position when the host changes tempo. Feed every
 * tick in order. The result is the cycles to add to each lane in Hz mode. */
export function carry(shift: readonly number[] = lanes.map(() => 0), last = 0) {
  return (p: Patch, tick: number, seconds: number) => {
    if (last && last !== seconds) {
      shift = shift.map((n, i) => n + travel(p, i, tick, last) - travel(p, i, tick, seconds))
    }
    last = seconds
    return shift
  }
}
export function shifted(p: Patch, shift: readonly number[]) {
  const values: Patch = {}
  for (const i of lanes)
    if (p['mode' + i] && shift[i]) values['phase' + i] = memory(p['phase' + i]! + shift[i]!)
  return { ...p, ...values }
}

/** Preserve all four positions through a rate edit, reversal, freeze or thaw. */
export function retime(p: Patch, edit: Patch, tick: number, seconds: number) {
  const next = { ...p, ...edit }
  const values = { ...edit }
  for (const i of lanes) {
    const delta = travel(p, i, tick, seconds) - travel(next, i, tick, seconds)
    if (delta) values['phase' + i] = memory(p['phase' + i]! + delta)
  }
  return values
}

export function resizeWindow(p: Patch, key: 'low' | 'high', band: number): Patch {
  const low = Math.min(p.low!, p.high!)
  const high = Math.max(p.low!, p.high!)
  const at = Math.round(band)
  if (!p.link) return key === 'low' ? { low: clamp(at, 0, high), high } : { low, high: clamp(at, low, 31) }
  const move = clamp(at - (key === 'low' ? low : high), -low, 31 - high)
  return { low: low + move, high: high + move }
}

export function oscillator(shape: number, cycles: number, lane: number) {
  const x = wrap(cycles)
  switch (shape) {
    case 1:
      return 1 - 4 * Math.abs(x - 0.5)
    case 2:
      return 2 * x - 1
    case 3:
      return x < 0.5 ? 1 : -1
    case 4: {
      const n = Math.imul(Math.floor(cycles) + 997 * lane, 0x45d9f3b)
      return Math.imul(n ^ (n >>> 16), 0x45d9f3b) / 2147483648
    }
    default:
      return Math.sin(tau * x)
  }
}

/** Depth covers that fraction of a destination's full travel, centered on the saved value. */
export function motion(p: Patch, tick: number, seconds: number) {
  let offset = p.offset! / 100
  let invert = p.invert! / 100
  let gravity = p.gravity! / 100
  const signals = []
  for (let i = 1; i <= 3; i++) {
    const signal = oscillator(p['shape' + i]!, phase(p, i, tick, seconds), i)
    signals.push(signal)
    const amount = (signal * p['depth' + i]!) / 100
    const mask = p['route' + i]!
    if (mask & 1) offset += amount / 2
    if (mask & 2) invert += amount
    if (mask & 4) gravity += amount
  }
  return {
    position: wrap(phase(p, 0, tick, seconds) + offset),
    invert: clamp(invert, -1, 1),
    gravity: clamp(gravity, -1, 1),
    signals,
  }
}

export function influence(p: Patch, band: number) {
  const low = Math.min(p.low!, p.high!)
  const high = Math.max(p.low!, p.high!)
  const distance = Math.min(low ? band - low + 0.5 : 32, high < 31 ? high - band + 0.5 : 32)
  if (!p.slope) return distance < 0 ? 0 : 1
  const mix = clamp(0.5 + distance / p.slope)
  return mix * mix * (3 - 2 * mix)
}

/** Two coupled travelling waves. Agility controls spatial smoothing, Release controls audio slew. */
export function levels(p: Patch, tick: number, seconds: number) {
  const { position, invert, gravity } = motion(p, tick, seconds)
  const angle = position * tau
  const ripple = p.ripple! / 100
  const scan = p.scan! / 100
  const raw = centers.map((_, i) => {
    const x = i / 31
    const carrier = tau * p.multiply! * x
    const bend = Math.sin(tau * x * (1 + 3 * scan) + angle)
    const swell = Math.sin(carrier - angle + ripple * (1.7 * bend + 0.4 * Math.sin(2 * angle)))
    const wake = Math.cos(carrier * (0.5 + scan) + 2 * angle)
    return swell + 0.42 * ripple * (wake - swell)
  })
  const stiffness = (1 - p.agility! / 100) / 3
  return raw.map((sample, i) => {
    const smooth = sample + stiffness * ((raw[i - 1] ?? sample) + (raw[i + 1] ?? sample) - 2 * sample)
    const moving = clamp(0.5 + smooth * invert * 0.62 + gravity)
    const edge = i < (p.low! + p.high!) / 2 || p.equal ? p.floor! / 100 : p.ceiling! / 100
    return edge + (moving - edge) * influence(p, i)
  })
}

export function stereo(p: Patch, band: number) {
  const pan = [0, 0.21, 0.55, 0.96][p.spread!]!
  const width = centers[band]! < p.bass! || pan === 0 ? 0 : p.width! / 100
  return { width, pan: band % 2 ? pan : -pan }
}

const soundFields = dials.map(d => d.key).filter(key => !['display', 'page', 'link'].includes(key))

export function createShoal(ctx: BaseAudioContext, output: AudioNode): Processor {
  const nodes: AudioNode[] = []
  function bus(count: number) {
    const gain = ctx.createGain()
    gain.channelCountMode = 'explicit'
    gain.channelCount = count
    nodes.push(gain)
    return gain
  }
  const input = bus(2)
  const middle = bus(1)
  middle.connect(output)
  const sides = [-1, 1].map(() => {
    const side = ctx.createStereoPanner()
    side.connect(output)
    nodes.push(side)
    return side
  })
  const bank = centers.map((frequency, i) => {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = Math.min(ctx.sampleRate * 0.46, frequency)
    filter.Q.value = 5.4
    const side = ctx.createGain()
    const mono = ctx.createGain()
    side.gain.value = mono.gain.value = 0
    input.connect(filter)
    filter.connect(side).connect(sides[i % 2]!)
    filter.connect(mono).connect(middle)
    nodes.push(filter, side, mono)
    return {
      side: side.gain,
      mono: mono.gain,
      active: frequency <= ctx.sampleRate * 0.46,
      lastSide: 0,
      lastMono: 0,
    }
  })

  // Retain only the scheduler's lookahead so a hand edit replaces already queued targets.
  const queue: (Frame & { shift: readonly number[] })[] = []
  let follow = carry()
  let previous: Patch | undefined
  // What Freeze holds, with the lanes where they stood.
  let still: Patch | undefined
  const paint = (p: Patch, time: number, tick: number, seconds: number) => {
    const gains = levels(p, tick, seconds)
    const slew = 0.004 + p.release! / 1000
    for (let i = 0; i < bank.length; i++) {
      const band = bank[i]!
      if (!band.active) continue
      const { width } = stereo(p, i)
      // Parallel biquads overlap. Leave headroom for coincident peaks and panning.
      const level = 0.39 * gains[i]!
      const side = level * width
      const mono = level * (1 - width)
      if (band.lastMono !== mono) band.mono.setTargetAtTime(mono, time, slew)
      if (band.lastSide !== side) band.side.setTargetAtTime(side, time, slew)
      band.lastMono = mono
      band.lastSide = side
    }
  }
  function trace(p: Patch, frame: Frame, start: number) {
    const { time, step, seconds } = frame
    // Sample at least six times per active cycle, even at the fastest triplet setting.
    const straight = straightRate(frame)
    let parts = Math.ceil(seconds * 48)
    for (const i of lanes) {
      if (i && !(p['route' + i] && p['depth' + i])) continue
      parts = Math.max(parts, Math.ceil(6 * Math.abs(travel(p, i, 1, seconds))))
    }
    for (let i = 0; i < parts; i++) {
      const at = time + (seconds * i) / parts
      const tick = step + i / parts
      if (at >= start) paint(p, at, tick, elapsedRate(tick, straight, frame.barSteps, frame.swing))
    }
  }
  function prune() {
    while (queue.length > 1 && queue[1]!.time <= ctx.currentTime) queue.shift()
  }
  return {
    input,
    update(p, _root, tempo) {
      if (previous && soundFields.every(k => previous![k] === p[k])) return
      previous = { ...p }
      const now = ctx.currentTime
      prune()
      for (const band of bank) {
        band.mono.cancelScheduledValues(now)
        band.side.cancelScheduledValues(now)
        band.lastMono = band.lastSide = -1
      }
      sides.forEach((node, i) => {
        node.pan.setTargetAtTime(stereo(p, i).pan, now, 0.01)
      })
      const point = queue[0]
      const seconds = point?.seconds ?? 15 / tempo
      const tick = point ? Math.max(0, point.step + (now - point.time) / seconds) : 0
      const rate = point ? elapsedRate(tick, straightRate(point), point.barSteps, point.swing) : seconds
      const shown = point ? shifted(p, point.shift) : p
      paint(shown, now, tick, rate)
      still = p.freeze ? shown : undefined
      if (!p.freeze) for (const frame of queue) trace(shifted(p, frame.shift), frame, now)
    },
    pulse(p, { late = 0, ...frame }) {
      prune()
      const { time, seconds } = frame
      const tick = frame.step + late / seconds
      const straight = straightRate(frame)
      const elapsed = gridTime(tick, frame.barSteps ?? 16, frame.swing ?? 0)
      const point = { ...frame, time: time - late, shift: follow(p, elapsed, straight) }
      queue.push(point)
      if (p.freeze) return
      const moved = shifted(p, point.shift)
      // Come in on the place the step has reached.
      if (late) paint(moved, time, tick, elapsedRate(tick, straight, frame.barSteps, frame.swing))
      trace(moved, point, time)
    },
    cancelPulses(from) {
      while (queue.length && queue.at(-1)!.time >= from) queue.pop()
      // The lanes go on from the last pulse that is left.
      const last = queue.at(-1)
      if (last) follow = carry(last.shift, straightRate(last))
      for (const band of bank) {
        band.mono.cancelScheduledValues(from)
        band.side.cancelScheduledValues(from)
        band.lastMono = band.lastSide = -1
      }
      // No pulse paints a frozen color again. When the effect comes in, this can be at
      // the same moment as the update before it, whose gains are then gone as well. A
      // frozen color is the same at any tick.
      if (still) paint(still, from, 0, 1)
    },
    close() {
      queue.length = 0
      for (const node of nodes) node.disconnect()
    },
  }
}

export const device: Module = {
  id: 'shoal',
  title: 'Shoal Patrol',
  kind: 'effect',
  accent: '#67ead6',
  help: 'Drag across the sonar to shift the wave. Freeze a color, move its frequency window or steer it with the three LFOs. Return blends the filtered signal with the playing strip.',
  dials,
  presets: [
    {
      name: 'Flying fish',
      patch: {
        ...defaults,
        multiply: 6.1,
        ripple: 72,
        rate0: 5,
        triplet0: 1,
        low: 7,
        high: 30,
        depth1: 11,
        depth2: 65,
        shape2: 3,
        rate2: 4,
        release: 12,
        display: 1,
      },
    },
    {
      name: 'Kelp forest',
      patch: {
        ...defaults,
        mode0: 1,
        hz0: 0.09,
        reverse0: 1,
        multiply: 1.55,
        scan: 80,
        ripple: 86,
        agility: 24,
        release: 135,
        depth1: 47,
        depth3: 35,
        shape3: 4,
        rate3: 6,
        low: 0,
        high: 20,
        slope: 6,
        spread: 2,
        width: 70,
        link: 1,
      },
    },
    {
      name: 'Amber glass',
      patch: {
        ...defaults,
        freeze: 1,
        phase0: 0.45,
        multiply: 4.7,
        invert: -94,
        low: 8,
        high: 25,
        link: 1,
        slope: 1,
        floor: 9,
        ceiling: 9,
        equal: 1,
        spread: 1,
        bass: 260,
      },
    },
  ],
  create: createShoal,
}
