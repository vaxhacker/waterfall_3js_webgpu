import { spectrumDepth } from '@waterfallsim/sdk/audio/decibels'

/** Frequencies in Hz. The center leans towards the strongest part. */
export interface CollisionRegion { from: number; to: number; center: number; amount: number }

export interface CollisionView {
  /** 0 to 1 per column, for a glow behind the curve. */
  amount: Float32Array
  /** Low to high, for outlines and labels. */
  regions: CollisionRegion[]
  /** What the regions follow, a slower average of the amount. The next
   * call needs this and the columns that are inside a region. */
  slow: Float32Array
  open: Uint8Array
}

export interface CollisionOptions {
  /** The view from the last call. Without it the result is immediate. */
  previous?: CollisionView | undefined
  /** Time since that call. */
  seconds?: number
}

// Our own choices, not taken from a published rule.
const under = 36 // dB from the strongest column down to where nothing counts
const quiet = -72 // dBFS at 1 kHz, where nothing counts either
const full = 24 // dB above that floor for the whole amount
const apart = 18 // dB between the two where the louder one simply wins
const tilt = 4.5 // dB per octave, so a usual mix weighs the same everywhere
const attack = .12, release = .4 // seconds
const steady = .6 // seconds, for the edges of the regions
const enter = .3, leave = .15 // amounts that open and close a region
const join = 1 / 3 // octaves between two regions drawn as one

type Grid = { lift: Float64Array; reach: Float64Array[] }
const grids = new Map<number, Grid>()
const octaves = Math.log2(1000)

// Glasberg and Moore 1990: the ear hears a band of 24.7 (4.37 kHz + 1) Hz
// as one. Two sounds can only hide each other inside the same band.
function grid(columns: number) {
  let hit = grids.get(columns)
  if (hit) return hit
  const place = (i: number) => (i + .5) / columns * octaves
  const reach = Array.from({ length: columns }, (_, i) => {
    const hz = 20 * 2 ** place(i), band = 24.7 * (4.37 * hz / 1000 + 1)
    const width = Math.log2(1 + band / (2 * hz)) * columns / octaves
    // Loss in dB at each distance, down to nothing at the edge of the band.
    return Float64Array.from({ length: Math.ceil(width) }, (_, j) => 40 * Math.log10(Math.cos(Math.PI / 2 * j / width)))
  })
  hit = { lift: Float64Array.from({ length: columns }, (_, i) => tilt * (place(i) - Math.log2(50))), reach }
  if (grids.size >= 4) grids.delete(grids.keys().next().value!)
  grids.set(columns, hit)
  return hit
}

// The strongest sound that shares a band with each column: how loud it is
// there, tilted, and how loud it is at its own place.
function heard(bins: ArrayLike<number>, { lift, reach }: Grid) {
  const levels = Float64Array.from(lift, (_, i) => bins[i]! > 0 ? (Math.min(1, bins[i]!) - 1) * spectrumDepth : -Infinity)
  const own = new Float64Array(levels.length)
  const here = levels.map((_, i) => {
    let top = -Infinity
    const loss = reach[i]!
    for (let j = 0; j < loss.length; j++) {
      const level = Math.max(levels[i - j] ?? -Infinity, levels[i + j] ?? -Infinity)
      if (level + loss[j]! <= top) continue
      top = level + loss[j]!
      own[i] = level
    }
    return top + lift[i]!
  })
  return { here, own }
}

/** Show where two channels are strong at the same time in the same band.
 * Both take the bins that stereoSpectrum fills, 0 to 1 over 96 dB, with one
 * length. Swapping them gives the same view: it shows the clash, not which
 * channel should give way. Unequal lengths or empty bins count as silence.
 * Nothing passed in is changed. */
export function collisions(
  mine: ArrayLike<number>, theirs: ArrayLike<number>,
  { previous, seconds = 1 / 30 }: CollisionOptions = {},
): CollisionView {
  const columns = mine.length
  const amount = new Float32Array(columns), open = new Uint8Array(columns)
  let slow = amount
  const regions: CollisionRegion[] = []
  if (!columns) return { amount, regions, slow, open }
  if (theirs.length === columns) {
    const shared = grid(columns), first = heard(mine, shared), second = heard(theirs, shared)
    const a = first.here, b = second.here
    let top = -Infinity
    for (let i = 0; i < columns; i++) top = Math.max(top, a[i]!, b[i]!)
    const floor = Math.max(quiet, top - under)
    for (let i = 0; i < columns; i++) {
      const weaker = Math.min(a[i]!, b[i]!)
      if (weaker <= floor) continue
      // Compare the two sounds themselves. The loss on the way to this column
      // is steep, so a step to one side would look like a level difference.
      amount[i] = Math.min(1, (weaker - floor) / full) * Math.max(0, 1 - Math.abs(first.own[i]! - second.own[i]!) / apart)
    }
  }
  const last = previous?.amount.length === columns ? previous : undefined
  if (last) {
    const time = Math.max(0, seconds || 0)
    const rise = 1 - Math.exp(-time / attack), fall = 1 - Math.exp(-time / release)
    const drift = 1 - Math.exp(-time / steady)
    slow = new Float32Array(columns)
    for (let i = 0; i < columns; i++) {
      const before = last.amount[i]!, change = amount[i]! - before
      const next = before + change * (change > 0 ? rise : fall)
      amount[i] = next < .001 ? 0 : next
      slow[i] = last.slow[i]! + (amount[i]! - last.slow[i]!) * drift
    }
  }

  // A region opens at one amount and closes at a lower one, so noise around
  // either limit cannot make it blink. It covers everything above the lower.
  const hz = (column: number) => 20 * 1000 ** (column / columns)
  const spans: { from: number; to: number }[] = []
  for (let i = 0; i < columns; i++) {
    if (slow[i]! < leave) continue
    const from = i
    let keep = false
    for (; i < columns && slow[i]! >= leave; i++) keep ||= slow[i]! >= enter || !!last?.open[i]
    if (!keep) continue
    open.fill(1, from, i)
    const before = spans.at(-1)
    if (before && (from - before.to) * octaves / columns < join) before.to = i
    else spans.push({ from, to: i })
  }
  for (const { from, to } of spans) {
    let peak = 0, sum = 0, weights = 0
    for (let i = from; i < to; i++) {
      const weight = slow[i]! ** 2
      peak = Math.max(peak, slow[i]!)
      sum += weight * (i + .5)
      weights += weight
    }
    regions.push({ from: hz(from), to: hz(to), center: hz(sum / weights), amount: peak })
  }
  return { amount, regions, slow, open }
}
