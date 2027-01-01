/** Tape distance is stored in milliseconds at normal speed. Offsets are additive. */
export const RATE = 48_000
export const BLOCK = 128
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const db = (level: number) => 20 * Math.log10(Math.max(level, 1e-8))
export const labels = ['01', '02', '03', '04', 'Reverb', 'Parallel', 'Stereo']
export const parts = ['Track 1', 'Track 2', 'Track 3', 'Track 4', 'Return A', 'Return B', 'Master']
export const eqNames = ['Off', '424 MkIII', '414 MkII', 'Modern']
export const compNames = [
  'Off',
  'Clean',
  'Opto',
  'FET',
  'VCA',
  'Vari-Mu',
  'Vintage tube',
  'Diode bridge',
  '160A',
  '3630',
  'DL241',
  '1176',
  'G Bus',
  'Distressor',
]
export const tapes = ['None', 'A800', 'A80', 'ATR-102', '38', '424', 'PCM-R500']
// The first four stock IDs retain the original deck and oxide response.
export const tapeStocks = ['Machine default', 'Original', 'Ferric', 'High output', 'Studio', 'Warm']
export const studioStock = 4
export const warmStock = 5
export const nominalDrive = 0.58
export const valves = ['Off', '12AX7', '12AU7']
export function makeConfig() {
  return {
    delay: [0, 0, 0, 0, 0],
    speed: 1,
    hand: null as number | null,
    tension: 1,
    solo: 0,
    mods: true,
    motor: false,
    sag: 0.58,
    selector: false,
    rate: 4,
    rep: false,
    repeat: 95,
    ladder: false,
    freq: 0.71,
    res: 0.67,
    sub: false,
    od: false,
    grind: 16,
  }
}
export type FourConfig = ReturnType<typeof makeConfig>
function preset(i: number, v: boolean) {
  return {
    eq: v && i < 4 ? 1 : 3,
    lo: 0,
    mid: 0,
    hi: 0,
    lf: 100,
    mf: 1000,
    hf: 10000,
    q: 0.9,
    comp: i === 5 ? 0 : i === 6 ? 4 : 2,
    sq: 0,
    ratio: 3,
    attack: 12,
    tape: i === 6 && v ? 5 : 0,
    drive: nominalDrive,
    wow: 0.22,
    tube: 0,
    heat: 8,
    stock: studioStock,
    bias: 0,
    wear: 0,
    sag: 35,
    cathode: 100,
    decay: 0.72,
    tone: 0.42,
    push: 12,
    algo: 'Punch' as 'Punch' | 'Adaptive' | 'Classic',
    ceiling: -9,
    release: 75,
    fx: 0,
    pan: [-0.56, 0.45, -0.19, 0.55, 0, 0, 0][i]!,
    level: [0.88, 0.77, 0.85, 0.73, 0.8, 0.18, 0.87][i]!,
    mute: false,
    a: [0.06, 0.1, 0.36, 0.14, 0, 0, 0][i]!,
    b: [0, 0.66, 0, 0, 0, 0, 0][i]!,
  }
}

export type FourStrip = ReturnType<typeof preset> & { saveda?: number; savedb?: number }
export type FourMix = Pick<FourStrip, 'level' | 'pan' | 'mute' | 'a' | 'b'>
export function makeBank(vintage: boolean): FourStrip[] {
  return labels.map((_, i) => preset(i, vintage))
}
export interface FourMeter {
  t: number
  v: number
  lag: number[]
  picked: number
  rms: number[]
  peak: number[]
  tp: number
  bar: number[]
  gr: number[]
  limit: number
  parallel: number
}
export interface FourCommand {
  /** Echoed on readings so a late worklet block cannot undo a transport change. */
  turn?: number
  data?: Float32Array[]
  edits?: TapeEdit[]
  bank?: FourStrip[]
  /** A single channel on the same ordered port as cassette loads and bank changes. */
  strip?: { index: number; settings: FourMix | FourStrip }
  cfg?: FourConfig
  seek?: number
  run?: boolean
}

/** Frame indices, inclusive start and exclusive end, in the original recording. */
export interface TapeMark {
  lane: number
  start: number
  end: number
}
export interface TapeEdit {
  lane: number
  start: number
  samples: Float32Array
}

// Keep the strip clocks and effects running. Only send the edited ranges to the
// worklet. Check every range before touching any channel, including on Undo.
export function writeTape(data: Float32Array[], edits: TapeEdit[]) {
  for (const { lane, start, samples } of edits)
    if (!data[lane] || !Number.isInteger(start) || start < 0 || start + samples.length > data[lane]!.length)
      throw RangeError('The clip extends past the end of this tape.')
  for (const { lane, start, samples } of edits) data[lane]!.set(samples, start)
}

export function previousTape(data: Float32Array[], edits: TapeEdit[]) {
  return edits.map(({ lane, start, samples }) => ({
    lane,
    start,
    samples: data[lane]!.slice(start, start + samples.length),
  }))
}

// Fade the new sound inside each cut. Punch blends into the old take.
// Overdub blends the added layer into silence before summing.
function spliceEdges(samples: Float32Array, start: number, length: number, background?: Float32Array) {
  const fade = Math.min(Math.round(RATE * 0.005), Math.floor((samples.length - 1) / 2))
  for (let i = 0; i < fade; i++) {
    const wet = (1 - Math.cos((Math.PI * i) / fade)) / 2
    const j = samples.length - i - 1
    if (start > 0) samples[i] = samples[i]! * wet + (background?.[start + i] ?? 0) * (1 - wet)
    if (start + samples.length < length)
      samples[j] = samples[j]! * wet + (background?.[start + j] ?? 0) * (1 - wet)
  }
}

/** Match song and tape time. A mark isolates one lane. With no marks use
 * the full take on every routed lane. Keep floating point mix headroom. */
export function overdub(data: Float32Array[], input: Float32Array[], mark?: TapeMark) {
  const edits: TapeEdit[] = []
  for (const [lane, source] of input.entries()) {
    if (mark && mark.lane !== lane) continue
    const target = data[lane]!
    const start = mark?.start ?? 0
    const end = Math.min(mark && mark.end > start ? mark.end : target.length, source.length)
    const range = source.subarray(start, end)
    if (!range.some(x => Math.abs(x) > 1e-7)) continue
    const samples = range.slice()
    if (mark) spliceEdges(samples, start, target.length)
    for (let j = 0; j < samples.length; j++) samples[j] = samples[j]! + target[start + j]!
    edits.push({ lane, start, samples })
  }
  return edits
}
/** Replace only the selected source-time span. Crossfades live inside the
 * mark, so Undo and all samples outside it stay bit-exact. */
export function punch(data: Float32Array[], input: Float32Array[], mark: TapeMark): TapeEdit[] {
  const { lane, start, end } = mark
  const source = input[lane]
  const target = data[lane]
  if (
    !source ||
    !target ||
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end <= start ||
    end > source.length ||
    end > target.length
  )
    return []
  const samples = source.slice(start, end)
  if (!samples.some(x => Math.abs(x) > 1e-7) || !samples.every(Number.isFinite)) return []
  spliceEdges(samples, start, target.length, target)
  return [{ lane, start, samples }]
}

export type FourMessage = (FourMeter | { end: true }) & { turn: number }

// Low and high shelves with an optional swept bell. The plot and the
// processing strip use the same normalized coefficients.
export function coefs(s: FourStrip): number[][] {
  if (!s.eq) return []
  const gains = [s.lo, s.mid, s.hi]
  const hz = [s.lf, s.mf, s.hf]
  return [0, 1, 2]
    .filter(j => s.eq !== 2 || j !== 1)
    .map(j => {
      const A = 10 ** (gains[j]! / 40)
      const w = (2 * Math.PI * hz[j]!) / RATE
      const C = Math.cos(w)
      const al = Math.sin(w) / (2 * s.q)
      const p = A + 1,
        m = A - 1,
        k = Math.sqrt(2 * A) * Math.sin(w)
      const z =
        j === 1
          ? [1 + al * A, -2 * C, 1 - al * A, 1 + al / A, -2 * C, 1 - al / A]
          : j === 0
            ? [
                A * (p - m * C + k),
                2 * A * (m - p * C),
                A * (p - m * C - k),
                p + m * C + k,
                -2 * (m + p * C),
                p + m * C - k,
              ]
            : [
                A * (p + m * C + k),
                -2 * A * (m + p * C),
                A * (p + m * C - k),
                p - m * C + k,
                2 * (m - p * C),
                p - m * C - k,
              ]
      return z.filter((_, i) => i !== 3).map(x => x / z[3]!)
    })
}
