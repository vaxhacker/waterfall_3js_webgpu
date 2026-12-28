/**
 * The drawn waves of the WF-33: one cycle each, computed from a list of
 * harmonics. There are no recordings.
 */
export const tableNames = ['Voices', 'Strings', 'Breath', 'Digital', 'Square', 'Bird', 'Gong', 'Pond', 'Pulse'] as const
export type TableName = (typeof tableNames)[number]

/** A power of two. */
export const tableSize = 1024
/** Highest harmonic of each copy of a wave. A high note reads a copy with few
 * harmonics, so none of them folds back below the limit of hearing. */
export const tableHarmonics = Array.from({ length: 18 }, (_, i) => Math.round(400 * 2 ** (-i / 2)))

const bell = (hz: number, center: number, width: number) => Math.exp(-(((hz - center) / width) ** 2))
// Brine uses the relative strengths of the first 24 harmonics of four
// single tones. The oscillator supplies phase and pitch. Roll the top off
// gently as the notes climb. See docs/audio/WATERFALL-33.md for sources.
const spectrum = (...levels: number[]) => (k: number, hz: number) =>
  (levels[k - 1] ?? 0) / 100 / (1 + (hz / 6500) ** 4)

/** Strength of harmonic `k`, which lies at `hz`. */
const recipes: Record<TableName, (k: number, hz: number) => number> = {
  Bird: spectrum(69, 59, 3, 3, 100, 3, 3, 3, 2, 22, 2, 2, 3, 3, 27, 2, 2, 2, 2, 10, 2, 2, 2, 2),
  Gong: spectrum(51, 100, 2, 94, 2, 3, 2, 3, 2, 44, 1, 2, 1, 1, 1, 2, 0, 1),
  Pond: spectrum(100, 14, 10, 30, 2, 1, 3, 1, 1, 1, 1, 0, 0, 0, 0, 1),
  Pulse: spectrum(88, 100, 94, 91, 54, 63, 22, 34, 14, 16, 5, 17, 6, 21, 6, 23, 5, 15, 12, 11, 6, 4, 4, 12),
  Voices: (k, hz) =>
    (0.05 + bell(hz, 620, 190) + 0.55 * bell(hz, 1080, 200) + 0.26 * bell(hz, 2650, 330) + 0.12 * bell(hz, 3500, 500)) / k ** 0.5,
  Strings: (k, hz) => (1 + 0.8 * bell(hz, 2400, 1500)) / k / (1 + (hz / 9000) ** 4),
  Breath: (k, hz) => (k === 1 ? 1 : 0.32 / k ** 1.4) + (k % 2 ? 0 : 0.05 * bell(hz, 3200, 1800)),
  Digital: (k, hz) => ((k <= 2 ? 0.8 : 0) + 0.5 * bell(k, 7, 1.6) + 0.35 * bell(k, 12, 1.4) + 0.12 / k) / (1 + (hz / 8000) ** 4),
  Square: (k, hz) => (k % 2 ? 1 / k : 0.02 / k) / (1 + (hz / 7000) ** 2),
}

/** One cycle for a picture, from 0 to 1, with all harmonics starting together.
 * It sounds the same as the table and shows its shape more plainly. */
export function wf33Drawing(name: TableName, at: number) {
  let sum = 0
  for (let k = 1; k <= 24; k++) sum += recipes[name](k, 220 * k) * Math.sin(2 * Math.PI * k * at)
  return sum
}

const cache = new Map<TableName, readonly Float32Array[]>()
/** All copies of one wave, from the richest to the plainest. Each has one more
 * sample at the end, equal to the first, for reading between two of them. */
export function wf33Table(name: TableName) {
  const kept = cache.get(name)
  if (kept) return kept
  const sine = Float64Array.from({ length: tableSize }, (_, i) => Math.sin((2 * Math.PI * i) / tableSize))
  const strength = recipes[name]
  const copies = tableHarmonics.map((top) => {
    // The note this copy is mostly read at. It puts the formants in their place.
    const note = 17000 / top
    // Half a cycle later odd harmonics are upside down and even ones the same.
    // So half of the samples are enough, kept in two sums.
    const half = tableSize / 2
    const sums = [new Float64Array(half), new Float64Array(half)] as const
    let power = 0
    for (let k = 1; k <= top; k++) {
      const gain = strength(k, k * note)
      power += gain * gain
      // Spread starts keep the peak low. The ear hears no difference.
      const start = Math.round((tableSize * k * k * 0.618) % tableSize)
      const sum = sums[(k % 2) as 0 | 1]
      for (let i = 0; i < half; i++) sum[i] = sum[i]! + gain * sine[(k * i + start) & (tableSize - 1)]!
    }
    // All copies of all waves are equally loud.
    // Different integer harmonics are orthogonal over all 1024 samples. Cross
    // terms vanish and each sinusoid contributes gain²/2. All 162 tables measured
    // .5 RMS over one period, though individual peaks reached 1.23. The repeated
    // endpoint is outside that period.
    const scale = 0.5 / Math.sqrt(power / 2)
    const [even, odd] = sums
    const cycle = new Float32Array(tableSize + 1)
    for (let i = 0; i < half; i++) {
      cycle[i] = (even[i]! + odd[i]!) * scale
      cycle[i + half] = (even[i]! - odd[i]!) * scale
    }
    cycle[tableSize] = cycle[0]!
    return cycle
  })
  cache.set(name, copies)
  return copies
}
