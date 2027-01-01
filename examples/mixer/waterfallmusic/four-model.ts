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
export const valves = ['Off', '12AX7', '12AU7']
export function makeConfig() {
  return {
    delay: [0, 0, 0, 0, 0],
    a: 0,
    b: 1,
    loop: true,
    speed: 1,
    dir: 1,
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
    drive: 0.58,
    wow: 0.22,
    tube: 0,
    heat: 8,
    stock: 0,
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
  data?: Float32Array[]
  bank?: FourStrip[]
  cfg?: FourConfig
  seek?: number
  run?: boolean
  print?: boolean
  tail?: boolean
}
export type FourMessage = FourMeter | { pcm: Float32Array[] } | { end: true } | { done: true }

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
