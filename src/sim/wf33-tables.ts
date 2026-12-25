/**
 * The drawn waves of the WATERFALL-33: one cycle each, computed from a list of
 * harmonics. The factory recipes use no recordings.
 */
export const tableNames = ['Voices', 'Strings', 'Breath', 'Digital', 'Square'] as const
export type TableName = (typeof tableNames)[number]

/** A power of two. */
export const tableSize = 1024
/** Highest harmonic of each copy of a wave. A high note reads a copy with few
 * harmonics, so none of them folds back below the limit of hearing. */
export const tableHarmonics = Array.from({ length: 18 }, (_, i) => Math.round(400 * 2 ** (-i / 2)))

const bell = (hz: number, center: number, width: number) => Math.exp(-(((hz - center) / width) ** 2))
/** Strength of harmonic `k`, which lies at `hz`. */
const recipes: Record<TableName, (k: number, hz: number) => number> = {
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
  const copies = harmonicTables(recipes[name])
  cache.set(name, copies)
  return copies
}

/** Use the same phase spread, pitch bands and level for a local spectrum. */
export function harmonicTables(strength: (k: number, hz: number) => number) {
  const sine = Float64Array.from({ length: tableSize }, (_, i) => Math.sin((2 * Math.PI * i) / tableSize))
  return tableHarmonics.map((top) => {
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
}
