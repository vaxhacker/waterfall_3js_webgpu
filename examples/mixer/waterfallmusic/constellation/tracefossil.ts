import { kitNames, legoweltHit, padCard, sampleNames } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const frames = 2048
// Preserve the saved waveform indices. Tuned kits have their own sounds in
// these three positions, so the menu names the recording it actually reads.
const hitSlots = kitNames.flatMap((_, kit) => [0, 1, 4].map(pad => kit * 16 + pad))
export const waves = [
  'Pluck',
  'Ripple',
  'Swell',
  'Imprint',
  ...hitSlots.map(slot => sampleNames[padCard(slot)]!),
]
export const periods = [
  '1/16',
  '1/8',
  '1/4',
  '3/8',
  '1/2',
  '3/4',
  '1 bar',
  '2 bars',
  '4 bars',
  '8 bars',
  'Free',
]
const ticks = [1, 2, 4, 6, 8, 12, 16, 32, 64, 128]
export const steps = [0, 2, 3, 4, 6, 8, 12, 16, 24, 32]
const wrap = (x: number) => (x - Math.floor(x)) % 1
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const words = Array.from({ length: frames / 4 }, (_, i) => 'w' + i)
const bank = [0, 1, 2].map(shape =>
  Object.freeze(
    Array.from({ length: frames }, (_, i) => {
      const t = i / frames
      const angle = 2 * Math.PI * t
      if (shape === 0) {
        const ring = angle * 9 + 0.8 * Math.sin(angle * 2)
        return (
          Math.exp(-1.7 * t) *
          (0.74 * Math.sin(ring) + 0.22 * Math.sin(ring * 2.04) + 0.14 * Math.cos(ring * 3))
        )
      }
      if (shape === 1)
        return 0.62 * Math.sin(3 * angle) + 0.24 * Math.sin(7 * angle) + 0.14 * Math.cos(13 * angle)
      return 0.84 * Math.sin(angle - 0.65 * Math.sin(angle)) + 0.13 * Math.sin(4 * angle)
    }),
  ),
)

/** Store four signed 12-bit points per exact JS integer. Long clips retain the
 * largest excursion in each bin, including its sign. The bus needs no binning. */
export function imprint(audio: Float32Array): Patch {
  if (!audio.length) throw new Error('Empty recording.')
  const signal = new Float32Array(frames)
  const stride = audio.length / frames
  let peak = 0
  for (let i = 0; i < frames; i++) {
    const x = i * stride
    const a = Math.floor(x)
    let v = audio[a]!
    if (stride < 1) v += ((audio[a + 1] ?? v) - v) * (x - a)
    else
      for (let j = a + 1; j < Math.floor((i + 1) * stride); j++)
        if (Math.abs(audio[j]!) > Math.abs(v)) v = audio[j]!
    signal[i] = v
    peak = Math.max(peak, Math.abs(v))
  }
  if (!Number.isFinite(peak) || peak < 1e-6) throw new Error('No signal in this recording.')
  const patch: Patch = { wave: 3, stored: 1, zoom: 0, start: 0 }
  for (let i = 0; i < words.length; i++) {
    let word = 0
    for (let j = 3; j >= 0; j--) word = word * 4096 + 2047 + Math.round((2047 * signal[i * 4 + j]!) / peak)
    patch[words[i]!] = word
  }
  return patch
}

// Capture the exact same peak-preserving window as a recording, once per card.
const cards: Patch[] = []
export function source(p: Patch, index: number) {
  if (p.wave! >= 4) {
    const card = p.wave! - 4
    const slot = hitSlots[card]!
    p = cards[card] ??= imprint(legoweltHit(slot).signal)
  }
  if (p.wave === 3 && p.stored) {
    const bits = p[words[index >> 2]!]!
    const sample = Math.floor(bits / 4096 ** (index % 4)) % 4096
    return Math.min(1, (sample - 2047) / 2047)
  }
  return (bank[p.wave!] ?? bank[0])![index]!
}

export function fragment(p: Patch) {
  const length = Math.round(frames / 2 ** p.zoom!)
  return { start: Math.min(frames - length, p.start!), length }
}

export function resize(p: Patch, zoom: number) {
  const { start, length } = fragment(p)
  const size = Math.round(frames / 2 ** zoom)
  return { zoom, start: Math.max(0, Math.min(frames - size, Math.round(start + (length - size) / 2))) }
}

export function rate(p: Patch, barSteps = 16) {
  if (p.period! >= 6 && p.period! <= 9) return 1 / (barSteps * 2 ** (p.period! - 6))
  const span = ticks[p.period!]
  return span ? 1 / span : p.free! / 4
}

export function position(p: Patch, tick: number, barSteps = 16) {
  return wrap(p.origin! + (p.hold ? 0 : tick * rate(p, barSteps)))
}

/** Preserve the reader position on transport edits without keeping a clock. */
export function retime(p: Patch, tick: number, edit: Patch, at?: number, barSteps = 16): Patch {
  const next = { ...p, ...edit }
  return {
    ...edit,
    origin: wrap((at ?? position(p, tick, barSteps)) - (next.hold ? 0 : tick * rate(next, barSteps))),
  }
}

export function address(p: Patch, phase: number, output = 0) {
  const count = steps[p.steps!]!
  const t = count ? Math.floor(phase * count) / count : phase
  // A continuous piecewise linear warp moves the midpoint without changing period.
  const midpoint = 0.5 + 0.0045 * p.skew!
  const u = t <= midpoint ? (0.5 * t) / midpoint : 0.5 + (0.5 * (t - midpoint)) / (1 - midpoint)
  return wrap(u + (p.phase! + output * p.spread!) / 360)
}

export function swingAt(p: Patch, phase: number, output = 0) {
  const { start, length } = fragment(p)
  const x = address(p, phase, output) * length
  const index = Math.floor(x)
  const f = x - index
  function read(i: number) {
    return source(p, start + ((i + length) % length))
  }
  // Triangular smoothing within the fragment, including its circular seam.
  const radius = Math.ceil((p.smooth! ** 2 * length) / 80000)
  let sum = 0
  for (let i = -radius; i <= radius; i++) {
    const y = read(index + i)
    const v = y + f * (read(index + i + 1) - y)
    sum += v * (radius + 1 - Math.abs(i))
  }
  return (sum / (radius + 1) ** 2) * p.scale! + p.offset! / 100
}

export function valueAt(p: Patch, phase: number, output: number, target = 0.5) {
  return clamp((p.relative ? target : 0.5) + swingAt(p, phase, output) / 2)
}

// Synchronous, read-only meter events. Each mounted face listens only for its
// own patch. No audio or playback state is retained in the engine.
const input = new EventTarget()
export function listen(publish: (p: Patch, samples: Float32Array) => void, signal: AbortSignal) {
  input.addEventListener(
    'window',
    event => {
      const { p, samples } = (event as CustomEvent<{ p: Patch; samples: Float32Array }>).detail
      publish(p, samples)
    },
    { signal },
  )
}

export function modulate(
  p: Patch,
  tick: number,
  index: number,
  samples?: Float32Array,
  target = 0.5,
  _attack?: unknown,
  barSteps = 16,
) {
  if (samples) input.dispatchEvent(new CustomEvent('window', { detail: { p, samples } }))
  return valueAt(p, position(p, tick, barSteps), index, target)
}

const internal = (key: string, label: string, value = 0, max = 1, step = 1): Dial => ({
  key,
  label,
  value,
  min: 0,
  max,
  step,
  hidden: true,
})
const dials: Dial[] = [
  internal('wave', 'Waveform', 0, waves.length - 1),
  internal('stored', 'Imprint present'),
  internal('zoom', 'Zoom', 1.5, 7, 0.01),
  internal('start', 'First sample', 80, frames - 16),
  internal('period', 'Period', 7, periods.length - 1),
  { ...internal('free', 'Free rate', 0.123, 1, 0.001), min: 0.001 },
  internal('origin', 'Reader offset', 0, 1, 0.000001),
  internal('hold', 'Hold'),
  internal('relative', 'Relative modulation', 1),
  { key: 'scale', label: 'Scale', min: 0, max: 4, step: 0.01, value: 1.15, unit: '×' },
  { key: 'smooth', label: 'Smooth', min: 0, max: 100, step: 1, value: 22, unit: '%' },
  { key: 'offset', label: 'Offset', min: -100, max: 100, step: 1, value: 0, unit: '%' },
  { key: 'phase', label: 'Phase', min: 0, max: 359, step: 1, value: 0, unit: '°' },
  { key: 'skew', label: 'Skew', min: -100, max: 100, step: 1, value: 0, unit: '%' },
  {
    key: 'steps',
    label: 'Steps',
    min: 0,
    max: steps.length - 1,
    step: 1,
    value: 0,
    choices: steps.map(count => (count ? String(count) : 'Off')),
  },
  { key: 'spread', label: 'Spread', min: -180, max: 180, step: 1, value: 0, unit: '°' },
  ...words.map((key, i) => internal(key, 'Imprint block ' + (i + 1), 0, 2 ** 48 - 1)),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export const device: Module = {
  id: 'tracefossil',
  title: 'Fossil Record Co.',
  accent: '#ffc67a',
  kind: 'modulator',
  sense: true,
  help: 'A signed waveform turns in a loop. Capture stores the source strip during mapped playback. Mod follows each dial. Map centers on half range.',
  dials,
  modulate,
  presets: [
    { name: 'Amber strings', patch: { ...initial } },
    {
      name: 'Shell steps',
      patch: {
        ...initial,
        wave: 1,
        zoom: 0.7,
        start: 603,
        scale: 0.94,
        skew: 31,
        period: 6,
        steps: 7,
        spread: 90,
        relative: 0,
        phase: 24,
      },
    },
    {
      name: 'Deep time',
      patch: {
        ...initial,
        wave: 2,
        zoom: 0,
        start: 0,
        scale: 0.79,
        skew: -24,
        period: 10,
        free: 0.043,
        smooth: 91,
        phase: 54,
        spread: -60,
      },
    },
    {
      name: 'Needle skip',
      patch: {
        ...initial,
        zoom: 2.77,
        start: 30,
        scale: 1.22,
        skew: 70,
        period: 3,
        smooth: 6,
        offset: -8,
        phase: 170,
        spread: 180,
      },
    },
  ],
}
