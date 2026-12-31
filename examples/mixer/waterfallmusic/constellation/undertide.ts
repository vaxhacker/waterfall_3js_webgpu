import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const reels = ['Chime', 'Reed', 'Rain', 'Wire', 'Hollow', 'Glass']
export const modes = ['Forward', 'Reverse', 'Stretch', 'Freeze']
const slots = Array.from({ length: 16 }, (_, i) => i)
const cycles = 64
const samples = 256 * cycles
const tau = 2 * Math.PI

// Six short original recordings synthesized in cycle space. There is no reference
// frequency stored here. Reading a tape at the clock's root sets the pitch.
function makeTape(source: number, continuous: boolean) {
  const tape = new Float32Array(samples)
  let noise = 817 + source
  for (let i = 0; i < samples; i++) {
    const x = (i * cycles) / samples
    const a = x * tau
    const beat = (x % 16) / 16
    const e = Math.exp(-4 * beat)
    noise = (Math.imul(1664525, noise) + 1013904223) | 0
    const hiss = noise / 2147483648
    const s = Math.sin(a)
    let y: number
    switch (source) {
      case 0:
        y = (s + e * Math.sin(a * 2.75) + 0.4 * e * Math.sin(a * 5)) * (0.32 + 0.42 * e)
        break
      case 1:
        y = 0.64 * Math.sin(a + (1.3 + Math.sin(a / 32)) * Math.sin(2 * a)) + 0.18 * s
        break
      case 2:
        y = 0.8 * hiss * Math.exp(-9 * ((x % 8) / 8)) + 0.38 * Math.sin(a * 2) * (0.5 + e)
        break
      case 3:
        y = 0.48 * s + 0.34 * Math.sin(a * 1.015625) + 0.18 * e * Math.sin(6 * a)
        break
      case 4:
        y = 0.76 * Math.sin(a + 4 * (1 - e)) * (0.42 + e) + 0.08 * hiss * e
        break
      default:
        y = 0.38 * s + 0.35 * Math.sin(3 * a + 2 * Math.cos(a / 16)) + 0.22 * Math.sin(4.5 * a)
    }
    // Each tape already spans an integral number of oscillator cycles.
    const boundary = continuous ? 1 : Math.min(1, (samples - i) / 96, i / 96)
    tape[i] = Math.max(-1, Math.min(1, y)) * boundary
  }
  return tape
}

// Generated lazily for the scope and voice kernel. No transport or patch state is shared.
const tapes = new Map<number, Float32Array>()
function tapeFor(source: number, continuous = false) {
  const key = continuous ? source + reels.length : source
  if (!tapes.has(key)) tapes.set(key, makeTape(source, continuous))
  return tapes.get(key)!
}

export function contour(source: number) {
  const tape = tapeFor(source)
  return Array.from({ length: 128 }, (_, i) => {
    let peak = 0
    for (let j = i * 128; j < (i + 1) * 128; j++) peak = Math.max(peak, Math.abs(tape[j]!))
    return peak
  })
}

// Two packed 16-bit rows per state keep the complete 16 x 16 graph editable in saved patches.
export const row = (from: number, to: number) => `links${from}_${to >> 3}`
export function weight(p: Patch, from: number, to: number) {
  return (p[row(from, to)]! >> (2 * (to % 8))) & 3
}

function next(p: Patch, from: number, step: number) {
  let total = 0
  for (let i = 0; i < p.count!; i++) total += weight(p, from, i)
  if (total === 0) return from
  let n = Math.imul(step + 1, 747796405) ^ Math.imul(p.seed! + 83 * from, 2891336453)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  let pick = (((n ^ (n >>> 16)) >>> 0) / 4294967296) * total
  for (let i = 0; i < p.count!; i++) {
    pick -= weight(p, from, i)
    if (pick < 0) return i
  }
  return from
}

// Reconstruct only the current 32-step phrase, so seeks and offline renders
// agree with the display even when the device was activated in mid-phrase.
export function position(p: Patch, tick: number) {
  const step = Math.max(0, Math.floor(tick))
  if (p.lock) {
    const index = step % 8
    const packed = p[index < 4 ? 'low' : 'high']!
    const state = ((packed >> (4 * (index % 4))) & 15) % p.count!
    let age = 0
    while (age < 7 && !(p.attacks! & (1 << ((index + 8 - age) % 8)))) age++
    return { state, age }
  }
  if (p.trigger === 3) return { state: Math.min(p.edit!, p.count! - 1), age: step % 4 }
  let at = step - (step % 32)
  let state = 0
  while (true) {
    const span = p.trigger === 0 ? p[`stay${state}`]! : p.trigger === 1 ? 1 : 2
    if (at + span > step) return { state, age: step - at }
    at += span
    state = next(p, state, at)
  }
}

export function capture(p: Patch, tick: number): Patch {
  const first = Math.max(0, Math.floor(tick) - 7)
  const result: Patch = { lock: 1, low: 0, high: 0, attacks: 0 }
  for (let i = first; i < first + 8; i++) {
    const { state, age } = position(p, i)
    const key = i % 8 < 4 ? 'low' : 'high'
    result[key] = result[key]! | (state << (4 * (i % 4)))
    if (age === 0 || i === first) result.attacks = result.attacks! | (1 << (i % 8))
  }
  return result
}

function read(tape: Float32Array, x: number) {
  const i = Math.floor(x)
  const a = tape[i & (samples - 1)]!
  return a + (tape[(i + 1) & (samples - 1)]! - a) * (x - i)
}

const create: NonNullable<Module['create']> = (ctx, output) => {
  const active = new Set<AudioBufferSourceNode>()
  let elapsed = 0
  let lastStep = -2
  let lastState = -1
  let through = 0
  return {
    // Patch changes are consumed on the next transport pulse.
    update() {},
    pulse(p, { step, time, seconds, root }) {
      const { state, age } = position(p, step)
      const kind = p[`reel${state}`]!
      const tape = tapeFor(kind, !!p.soundVersion)
      const offset = (p[`cut${state}`]! * samples) / 100
      const speed = 256 * root * 2 ** (p[`pitch${state}`]! / 12)
      const mode = p[`mode${state}`]!
      const fold = p[`fold${state}`]! / 100
      const grain = p.grain! / 1000
      const pan = Math.sin(state * 2.4) * 0.46
      const left = Math.sqrt(1 - pan)
      const right = Math.sqrt(1 + pan)
      const hz = ctx.sampleRate
      // A swung pulse comes late and ends with its pair. A held state plays on
      // through the gap instead of dropping out.
      const joined = step === lastStep + 1
      const late = joined ? Math.max(0, Math.min(seconds / 2, time - through)) : 0
      const held = joined && age > 0 && state === lastState
      const start = held ? time - late : time
      const span = held ? seconds : seconds - late
      const frames = Math.max(2, Math.round(span * hz))
      const fade = Math.max(1, Math.min(Math.floor(frames / 3), Math.round((p.fade! * hz) / 1000)))
      const tap = Math.round(Math.round(seconds * hz) * 1.5)
      const tail = p.echo! / 100
      const out = ctx.createBuffer(2, frames + fade + (tail ? tap * 2 : 0), hz)
      const l = out.getChannelData(0)
      const r = out.getChannelData(1)
      if (!held) elapsed = age * seconds
      for (let i = 0; i < frames + fade; i++) {
        const t = elapsed + i / hz
        let y: number
        if (mode < 2) {
          y = read(tape, offset + t * speed * (mode ? -1 : 1))
        } else {
          // Two overlapping raised-cosine windows. Stretch advances the anchor
          // between grains. Freeze reuses the same patch of tape at full pitch.
          const hop = grain * 0.5
          const local = t % hop
          const origin = mode === 2 ? (t - local) * 0.25 : 0
          const older = mode === 2 ? hop * 0.25 : 0
          const w = 0.5 - 0.5 * Math.cos((tau * local) / grain)
          const a = read(tape, offset + (origin + local) * speed)
          const b = read(tape, offset + (origin - older + local + hop) * speed)
          y = w * a + (1 - w) * b
        }
        const shaped = y + fold * (Math.sin(y * (1 + 6 * fold)) - y)
        const env = Math.min(1, i / fade, (frames + fade - i) / fade)
        const v = 0.19 * shaped * env
        l[i] = l[i]! + v * left
        r[i] = r[i]! + v * right
        if (tail) {
          r[i + tap] = r[i + tap]! + v * tail * 0.55
          l[i + 2 * tap] = l[i + 2 * tap]! + v * tail * 0.32
        }
      }
      elapsed += span
      through = start + span
      lastStep = step
      lastState = state
      const player = ctx.createBufferSource()
      player.buffer = out
      player.connect(output)
      active.add(player)
      player.onended = () => {
        active.delete(player)
        player.disconnect()
      }
      player.start(start)
    },
    close() {
      for (const player of active) {
        player.onended = null
        player.stop()
        player.disconnect()
      }
      active.clear()
    },
  }
}

const hidden = (key: string, max: number, value = 0, min = 0): Dial => ({
  key,
  label: key,
  min,
  max,
  step: 1,
  value,
  hidden: true,
})

function initialRow(from: number, bank: number) {
  let bits = 0
  for (let j = 0; j < 8; j++) {
    const to = j + bank * 8
    const n = to === (from + 1) % 16 ? 3 : to === (from + 3) % 8 ? 2 : to === 0 || to === from ? 1 : 0
    bits |= n << (2 * j)
  }
  return bits
}

export const device: Module = {
  id: 'undertide',
  title: 'Undertide',
  kind: 'instrument',
  accent: '#da95f8',
  tone: ['grain', 'fade', 'echo'],
  help: 'Weighted transitions between tape slices create shifting phrases with an eight-step memory.',
  dials: [
    soundVersion,
    { key: 'count', label: 'States', min: 2, max: 16, step: 1, value: 8 },
    {
      key: 'trigger',
      label: 'Change state',
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: ['Per state', '1/16', '1/8', 'Solo selected'],
    },
    { key: 'grain', label: 'Grain', min: 12, max: 150, step: 1, value: 66, unit: 'ms' },
    { key: 'fade', label: 'Crossfade', min: 2, max: 35, step: 1, value: 9, unit: 'ms' },
    { key: 'echo', label: 'Echo', min: 0, max: 100, step: 1, value: 38, unit: '%' },
    { key: 'seed', label: 'Path seed', min: 1, max: 999, step: 1, value: 75 },
    hidden('edit', 15),
    hidden('lock', 1),
    hidden('low', 65535),
    hidden('high', 65535),
    hidden('attacks', 255),
    ...slots.flatMap(i => [
      hidden(`reel${i}`, 5, i % 6),
      hidden(`cut${i}`, 99, (i * 23) % 100),
      hidden(`pitch${i}`, 24, [0, 7, 12, 3, -5, 10, 0, 15][i % 8]!, -12),
      hidden(`stay${i}`, 8, [3, 1, 1, 2][i % 4]!, 1),
      hidden(`mode${i}`, 3, [0, 2, 1, 0, 3][i % 5]!),
      hidden(`fold${i}`, 100, (i * 7) % 54),
      hidden(row(i, 0), 65535, initialRow(i, 0)),
      hidden(row(i, 8), 65535, initialRow(i, 1)),
    ]),
  ],
  presets: [
    { name: 'Shallow bells', patch: { count: 8, echo: 38, seed: 75, fade: 9, grain: 66 } },
    {
      name: 'Salt crystals',
      patch: {
        count: 5,
        trigger: 1,
        seed: 273,
        echo: 58,
        grain: 23,
        fade: 4,
        reel0: 5,
        mode0: 2,
        pitch0: 12,
        fold1: 66,
        mode3: 3,
      },
    },
    {
      name: 'Sunken hull',
      patch: {
        count: 4,
        seed: 19,
        echo: 67,
        grain: 114,
        fade: 28,
        reel0: 3,
        reel1: 4,
        pitch1: -5,
        mode0: 3,
        mode3: 1,
        stay0: 7,
        stay1: 4,
        stay3: 5,
      },
    },
  ],
  create,
}
