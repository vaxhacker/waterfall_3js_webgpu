import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import { gestureAt, pulseSpan } from '@waterfallmusic/sdk/constellation/pulse-queue'
import { bufferNotes, strikeStore } from '@waterfallmusic/sdk/constellation/voices'

export type Well = 'a' | 'b'
export const seeds = 16
export const cells = 64
export const projections = ['Real', 'Absolute', 'Density']
export const potentials = ['Open', 'Barrier', 'Well', 'Lattice', 'Slope']
export const intervals = [-12, -5, 0, 3, 5, 7, 10, 12, 14, 19]
const tau = Math.PI * 2
const slices = 32

export function sketch(well: Well, levels: number[]): Patch {
  return Object.fromEntries(
    levels.map((level, i) => [well + i, Math.max(-100, Math.min(100, Math.round(level))) + 0]),
  )
}

export function seed(well: Well, type: 'sine' | 'packet' | 'twin'): Patch {
  return sketch(
    well,
    Array.from({ length: seeds }, (_, i) => {
      const angle = (i * tau) / seeds
      if (type === 'packet') return 100 * Math.cos(2 * angle) * Math.exp(-(((i - 4) / 2.8) ** 2))
      if (type === 'twin') return 70 * Math.sin(angle) + 30 * Math.sin(3 * angle + 0.9)
      return 100 * Math.sin(angle)
    }),
  )
}

export function potential(mode: number, x: number, center: number): number {
  const d = x - center
  const z = d - Math.round(d)
  if (mode === 1 || mode === 2) return (mode === 1 ? 1 : -1) * Math.exp(-((z * 11) ** 2))
  if (mode === 3) return Math.cos(tau * 4 * z)
  if (mode === 4) return 2 * z
  return 0
}

// A periodic lattice. Exact two-site rotations on alternating bonds form a
// norm-preserving split step for i ψ' = −Δψ + Vψ. Each bond keeps its mean
// and rotates its complex difference. The two diagonals are half steps.
function field(patch: Patch, well: Well) {
  const real = new Float64Array(cells)
  const imag = new Float64Array(cells)
  const cos = new Float64Array(cells)
  const sin = new Float64Array(cells)
  const dt = (patch[`${well}speed`] ?? 0) * 0.006
  const mode = patch[`${well}field`] ?? 0
  const center = (patch[`${well}center`] ?? 50) / 100
  const height = (patch[`${well}depth`] ?? 0) / 100
  for (let i = 0; i < cells; i++) {
    const x = (i * seeds) / cells
    const k = Math.floor(x)
    const y = (patch[well + k] ?? 0) * (1 - x + k) + (patch[well + ((k + 1) % seeds)] ?? 0) * (x - k)
    real[i] = y / 100
    const angle = (potential(mode, i / cells, center) * height * dt) / 2
    cos[i] = Math.cos(angle)
    sin[i] = Math.sin(angle)
  }

  const diagonal = () => {
    for (let i = 0; i < cells; i++) {
      const a = real[i] ?? 0
      const b = imag[i] ?? 0
      const c = cos[i] ?? 0
      const s = sin[i] ?? 0
      real[i] = a * c + b * s
      imag[i] = b * c - a * s
    }
  }
  const rotate = (first: number, angle: number) => {
    const c = (Math.cos(2 * angle) - 1) * 0.5
    const s = Math.sin(2 * angle) * 0.5
    for (let i = first; i < cells; i += 2) {
      const j = (i + 1) % cells
      const a = real[i] ?? 0
      const b = imag[i] ?? 0
      const u = real[j] ?? 0
      const v = imag[j] ?? 0
      const dr = (a - u) * c + (b - v) * s
      const di = (b - v) * c - (a - u) * s
      real[i] = a + dr
      imag[i] = b + di
      real[j] = u - dr
      imag[j] = v - di
    }
  }
  return {
    real,
    imag,
    advance() {
      if (dt === 0) return
      diagonal()
      rotate(0, dt / 2)
      rotate(1, dt)
      rotate(0, dt / 2)
      diagonal()
    },
  }
}

function project(state: ReturnType<typeof field>, mode: number) {
  const table = new Float32Array(cells)
  let total = 0
  for (let i = 0; i < cells; i++) {
    const a = state.real[i] ?? 0
    const b = state.imag[i] ?? 0
    const y = mode === 0 ? a : mode === 1 ? Math.abs(a) : a * a + b * b
    table[i] = y
    total += y
  }
  // Remove DC from rectified and density projections, then bound headroom.
  const mean = total / cells
  let peak = 0.48
  for (const n of table) peak = Math.max(peak, Math.abs(n - mean))
  for (let i = 0; i < cells; i++) table[i] = ((table[i] ?? 0) - mean) / peak
  return table
}

export function snapshot(patch: Patch, well: Well, phase: number) {
  const state = field(patch, well)
  const index = Math.round(Math.min(1, Math.max(0, phase)) * slices)
  for (let i = 0; i < index; i++) state.advance()
  return project(state, patch[`${well}view`] ?? 0)
}

/** Reshape the projected cycle before band limiting and interpolation.
 * A positive bend narrows the peaks. Negative values widen them. Mirror
 * the amplitude grid around a true zero so silent wells stay silent. */
export function contour(patch: Patch, table: Float32Array) {
  const steps = patch.steps ?? 0
  const peaks = patch.peaks ?? 0
  if (!steps && !peaks) return table
  const slope = 2 ** ((3 * peaks) / 100)
  const result = new Float32Array(table.length)
  let sum = 0
  for (let i = 0; i < table.length; i++) {
    const x = table[i]!
    const magnitude = Math.abs(x)
    const y = magnitude / (slope + (1 - slope) * magnitude)
    const rounded = steps ? Math.round(y * steps) / steps : y
    result[i] = Math.sign(x) * rounded
    sum += result[i]!
  }
  // An asymmetric packet can acquire DC during either nonlinear operation.
  const mean = sum / result.length
  let peak = 1
  for (const v of result) peak = Math.max(peak, Math.abs(v - mean))
  for (let i = 0; i < result.length; i++) result[i] = (result[i]! - mean) / peak
  return result
}

function at(table: Float32Array, x: number) {
  const k = Math.floor(x)
  const i = k % cells
  const a = table[i] ?? 0
  return a + ((table[(i + 1) % cells] ?? 0) - a) * (x - k)
}

// High notes can place upper table bins above Nyquist. Apply a circular
// low-pass kernel with a short cosine taper before interpolating those notes.
function bandLimit(frequency: number, rate: number) {
  const cutoff = Math.min(cells / 2, rate / (2 * frequency))
  if (cutoff === cells / 2) return (table: Float32Array) => table
  const kernel = Float64Array.from({ length: cells }, (_, i) => {
    let sum = 1
    for (let k = 1; k < cutoff; k++) {
      const weight = k < 0.8 * cutoff ? 1 : 0.5 - 0.5 * Math.cos(5 * Math.PI * (1 - k / cutoff))
      sum += 2 * weight * Math.cos((tau * k * i) / cells)
    }
    return sum / cells
  })
  return (table: Float32Array) => {
    const smooth = new Float32Array(cells)
    let peak = 1
    for (let i = 0; i < cells; i++) {
      let sum = 0
      for (let j = 0; j < cells; j++) {
        sum += (table[j] ?? 0) * (kernel[(i + cells - j) % cells] ?? 0)
      }
      smooth[i] = sum
      peak = Math.max(peak, Math.abs(sum))
    }
    if (peak > 1) for (let i = 0; i < cells; i++) smooth[i] = (smooth[i] ?? 0) / peak
    return smooth
  }
}

function addVoice(
  out: Float32Array,
  patch: Patch,
  well: Well,
  frequency: number,
  rate: number,
  gain: number,
  fm = 0,
  previousGain = 1,
  movement?: readonly Motion[],
) {
  if (gain === 0) return
  const state = field(patch, well)
  const mode = patch[`${well}view`] ?? 0
  // Reserve bandwidth for the carrier's highest instantaneous frequency.
  const ceiling = movement ? Math.max(...movement.map(m => m.ratio * (1 + (fm ? m.fm : 0)))) : 1 + fm
  const limit = bandLimit(frequency * ceiling, rate)
  const cycle = (i: number) => limit(contour(movement?.[i]?.patch ?? patch, project(state, mode)))
  let current = cycle(0)
  let phase = 0
  const increment = (cells * frequency) / rate
  for (let n = 1, i = 0; n <= slices; n++) {
    state.advance()
    const next = cycle(n)
    const from = movement?.[n - 1],
      to = movement?.[n]
    const pitch = from?.ratio ?? 1
    const rise = (to?.ratio ?? 1) - pitch
    const depth = fm ? (from?.fm ?? fm) : 0
    const change = fm ? (to?.fm ?? fm) - depth : 0
    const end = Math.floor((n * out.length) / slices)
    const start = i
    for (; i < end; i++) {
      const fade = (i - start) / (end - start)
      const previous = out[i]!
      const x = fm || movement ? phase : i * increment
      const y = at(current, x) * (1 - fade) + at(next, x) * fade
      if (fm || movement)
        phase += increment * (pitch + rise * fade) * (1 + (depth + change * fade) * previous)
      out[i] = previous * previousGain + y * gain
    }
    current = next
  }
}

/** Optional expression at note onset, local to this render. Pressure is
 * normalized 0..1. Slide and bend are bipolar −1..1. Depths are signed
 * changes in the corresponding control units at full deflection. */
export type Articulation = { pressure?: number; slide?: number; bend?: number }
type Depths = Partial<Record<'fm' | 'peaks' | 'steps', number>>
export type ExpressionMap = { pressure?: Depths; slide?: Depths; bendRange?: number }
const standardMap: ExpressionMap = { pressure: { fm: 100 }, slide: { peaks: 100 }, bendRange: 2 }
const bounded = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : 0

export function articulate(
  patch: Patch,
  input: Articulation,
  map: ExpressionMap = standardMap,
): { bend: number; patch: Patch } {
  const pressure = bounded(input.pressure ?? 0, 0, 1)
  const slide = bounded(input.slide ?? 0, -1, 1)
  const bend = bounded(input.bend ?? 0, -1, 1) * bounded(map.bendRange ?? 0, -48, 48)
  const adjust = (key: keyof Depths, min: number, max: number) =>
    bounded(
      (patch[key] ?? 0) + pressure * (map.pressure?.[key] ?? 0) + slide * (map.slide?.[key] ?? 0),
      min,
      max,
    )
  return {
    bend,
    patch: {
      ...patch,
      fm: adjust('fm', 0, 100),
      peaks: adjust('peaks', -100, 100),
      steps: Math.round(adjust('steps', 0, 16)),
    },
  }
}

type Motion = { patch: Patch; ratio: number; fm: number }

// Sample all expression axes at the same 32 boundaries as the evolving
// tables. Interpolate pitch and FM continuously, without resetting phase.
function motion(patch: Patch, frame: Frame, duration: number): Motion[] | undefined {
  const g = frame.gesture
  if (!g || (g.bend === undefined && g.timbre === undefined && g.pressure === undefined && !g.curves)) return
  const span = Math.max(0.001, g.seconds ?? duration)
  return Array.from({ length: slices + 1 }, (_, i) => {
    const phase = (duration * i) / (slices * span)
    const timbre = gestureAt(g, 'timbre', phase) ?? 64
    const input = {
      pressure: (gestureAt(g, 'pressure', phase) ?? 0) / 127,
      slide: (timbre - 64) / (timbre < 64 ? 64 : 63),
    }
    const point = articulate(patch, input).patch
    const bend = bounded(gestureAt(g, 'bend', phase) ?? 0, -48, 48)
    return { patch: point, ratio: 2 ** (bend / 12), fm: point.fm! / 100 }
  })
}

export function renderNote(
  out: Float32Array,
  initial: Patch,
  frame: Frame,
  rate: number,
  expression?: Articulation,
  map?: ExpressionMap,
) {
  out.fill(0)
  const voice = expression ? articulate(initial, expression, map) : undefined
  const patch = voice?.patch ?? initial
  const bend = voice?.bend ?? 0
  const period = patch.pulse ?? 4
  const step = Math.floor(frame.step / period) % 8
  const note = intervals[patch[`note${step}`] ?? 2] ?? 0
  const balance = (patch.mix ?? 50) / 100
  const hz = frame.root * 2 ** ((note + bend) / 12)
  const upper = hz * 2 ** ((patch.interval ?? 0) / 12)
  const movement = expression ? undefined : motion(patch, frame, out.length / rate)
  const fm = movement ? Math.max(...movement.map(m => m.fm)) : (patch.fm ?? 0) / 100
  if (fm && balance < 1) {
    // Reuse the note buffer for the evolving B signal. Its audible mix is
    // applied only after it has advanced A, so B can modulate at zero mix.
    addVoice(out, patch, 'b', upper, rate, 1, 0, 1, movement)
    addVoice(out, patch, 'a', hz, rate, 1 - balance, fm, balance, movement)
  } else {
    addVoice(out, patch, 'a', hz, rate, 1 - balance, 0, 1, movement)
    addVoice(out, patch, 'b', upper, rate, balance, 0, 1, movement)
  }
  const attack = Math.max(1, (out.length * (patch.attack ?? 10)) / 100)
  for (let i = 0; i < out.length; i++) {
    const env = i < attack ? i / attack : Math.max(0, (out.length - 1 - i) / (out.length - attack))
    out[i] = (out[i] ?? 0) * 0.2 * env * (2 - env)
  }
}

function melody(values: number[]): Patch {
  return Object.fromEntries(values.map((value, i) => [`note${i}`, value]))
}

const defaults: Patch = {
  ...seed('a', 'twin'),
  ...seed('b', 'packet'),
  ...melody([2, 5, 3, 7, 6, 5, 1, 3]),
  afield: 2,
  acenter: 33,
  adepth: 48,
  aspeed: 42,
  aview: 0,
  bfield: 3,
  bcenter: 72,
  bdepth: 37,
  bspeed: 23,
  bview: 2,
  pulse: 4,
  span: 120,
  attack: 11,
  mix: 34,
  interval: 7,
  steps: 0,
  peaks: 0,
  fm: 0,
}

/** The phrase resting on its root, for notes that bring their own pitch. */
const level = melody(Array<number>(8).fill(intervals.indexOf(0)))

function dial(key: string, label: string, min: number, max: number, hidden = false): Dial {
  return { key, label, min, max, hidden, value: defaults[key] ?? 0, step: 1 }
}

const strikeLength = (context: BaseAudioContext, patch: Patch, frame: Frame) =>
  Math.max(
    2,
    Math.round(
      Math.min(5, (pulseSpan(frame, patch.pulse ?? 4) * (patch.span ?? 100)) / 100) * context.sampleRate,
    ),
  )

function render(context: BaseAudioContext, patch: Patch, frame: Frame, length: number) {
  const buffer = context.createBuffer(1, length, context.sampleRate)
  renderNote(buffer.getChannelData(0), patch, frame, context.sampleRate)
  return buffer
}

const strikes = strikeStore()
/** What a note of a channel plays. Note 45 is the shared root. Whole
 * sample counts and matching expression let a key reuse its strike. */
function noteStrike(context: BaseAudioContext, base: Patch, frame: Frame, note: number) {
  const patch = { ...base, ...level }
  const root = frame.root * 2 ** ((note - 45) / 12)
  const length = strikeLength(context, patch, frame)
  const g = frame.gesture
  const touch = g && JSON.stringify([g.bend, g.timbre, g.pressure, g.curves, g.seconds])
  const key = [context.sampleRate, length, root, touch, ...device.dials.map(d => patch[d.key])].join()
  return {
    missing: !strikes.has(key),
    get: () => strikes.get(key, () => render(context, patch, { ...frame, root }, length)),
  }
}

function controls(well: Well) {
  const label = well.toUpperCase()
  return [
    dial(`${well}speed`, `${label} evolve`, 0, 100),
    dial(`${well}depth`, `${label} strength`, 0, 100),
    dial(`${well}center`, `${label} position`, 0, 100),
    dial(`${well}field`, `${label} potential`, 0, potentials.length - 1, true),
    dial(`${well}view`, `${label} projection`, 0, projections.length - 1, true),
    ...Array.from({ length: seeds }, (_, i) => dial(well + i, `${label} seed ${i + 1}`, -100, 100, true)),
  ]
}

export const device: Module = {
  id: 'ripplewell',
  title: 'Ripple Well',
  kind: 'instrument',
  midi: true,
  accent: '#ffb951',
  tone: [
    'mix',
    'attack',
    'aspeed',
    'adepth',
    'acenter',
    'bspeed',
    'bdepth',
    'bcenter',
    'steps',
    'peaks',
    'fm',
  ],
  help: 'Two evolving waves color an eight-step phrase. Shape their peaks and amplitude levels. B can modulate the frequency of A even when its own mix is down.',
  dials: [
    dial('mix', 'A / B mix', 0, 100),
    dial('interval', 'B interval', -12, 12),
    dial('pulse', 'Pulse', 1, 8),
    { ...dial('span', 'Length', 15, 170), unit: '%' },
    { ...dial('attack', 'Attack', 1, 50), unit: '%' },
    ...controls('a'),
    ...controls('b'),
    ...Array.from({ length: 8 }, (_, i) => dial(`note${i}`, `Pitch ${i + 1}`, 0, intervals.length - 1, true)),
    {
      ...dial('steps', 'Amplitude steps', 0, 16),
      display: n => (n ? 2 * n + 1 + ' levels' : 'Off'),
    },
    {
      ...dial('peaks', 'Peak shape', -100, 100),
      display: n => (n ? Math.abs(n) + (n < 0 ? '% wide' : '% narrow') : 'Natural'),
    },
    { ...dial('fm', 'B → A FM', 0, 100), unit: '%' },
  ],
  presets: [
    { name: 'Amber pools', patch: defaults },
    {
      name: 'Wire lattice',
      patch: {
        ...defaults,
        ...seed('a', 'packet'),
        ...seed('b', 'sine'),
        ...melody([0, 2, 0, 3, 5, 0, 3, 1]),
        afield: 3,
        adepth: 76,
        aspeed: 87,
        aview: 1,
        bfield: 1,
        bview: 0,
        bspeed: 50,
        pulse: 2,
        span: 82,
        attack: 2,
        mix: 58,
        interval: 0,
      },
    },
    {
      name: 'Violet shelf',
      patch: {
        ...defaults,
        ...seed('a', 'sine'),
        ...seed('b', 'twin'),
        ...melody([2, 4, 6, 3, 5, 7, 8, 5]),
        afield: 4,
        adepth: 31,
        aspeed: 27,
        bfield: 2,
        bview: 1,
        bspeed: 12,
        pulse: 8,
        span: 160,
        attack: 35,
        mix: 55,
        interval: -12,
      },
    },
  ],
  prepare(context, patch, frame, note, ask) {
    const { missing, get } = noteStrike(context, patch, frame, note)
    if (missing && !ask) get()
    return missing
  },
  create(context, output) {
    const voices = new Set<AudioBufferSourceNode>()
    const notes = bufferNotes(context, output)

    function strike(patch: Patch, frame: Frame) {
      const source = context.createBufferSource()
      source.buffer = render(context, patch, frame, strikeLength(context, patch, frame))
      source.connect(output)
      source.onended = () => {
        source.disconnect()
        voices.delete(source)
      }
      voices.add(source)
      source.start(frame.time)
    }
    return {
      /** Note 45 is the shared root. Pulse and Length set how long it rings. */
      trigger(patch, frame, note, velocity) {
        if (!Number.isInteger(note) || note < 0 || note > 127) return
        if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
        const source = context.createBufferSource()
        const buffer = noteStrike(context, patch, frame, note).get()
        source.buffer = buffer
        notes.play(source, { at: frame.time, seconds: buffer.duration, velocity })
      },
      recall: notes.recall,
      update() {
        // Each strike snapshots the modulated patch supplied by the transport.
      },
      pulse(patch, frame) {
        if (frame.step % (patch.pulse ?? 4) === 0) strike(patch, frame)
      },
      close() {
        for (const source of voices) {
          source.onended = null
          source.stop()
          source.disconnect()
        }
        notes.close()
        voices.clear()
      },
    }
  },
}
