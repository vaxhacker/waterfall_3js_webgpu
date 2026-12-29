import type { TekherDesign } from '@waterfallsim/studio/scene/tekher-design'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

// Imported scenes can carry fractional dial values. Both clocks count
// whole sixteenths, including the offset from the start of the score.
function counters(s: TekherDesign) {
  return { a: Math.round(s.audioTekherA), b: Math.round(s.audioTekherB), shift: Math.round(s.audioTekherShift) }
}

/** Both counters address absolute sixteenths. Seeking or re-opening a
 * voice mid-cue needs no random generator history and never resets A. */
export function nextCollision(s: TekherDesign, from: number) {
  if (s.audioTekherLoop) {
    const loop = frozenSteps(s.audioTekherLoop)
    for (let k = from; k < from + loop.length; k++) {
      const hit = loop[k % loop.length]!
      if (hit.bass && hit.accent && hit.count > 0) return k
    }
    return undefined
  }
  const { a, b, shift } = counters(s)
  // A meeting requires ka = shift + jb for integers k and j. This is possible
  // exactly when gcd(a,b) divides shift. Periods 6 and 8 never meet with an odd
  // shift. The pattern repeats every ab/gcd(a,b) steps, so scanning ab is enough.
  const end = from + a * b
  for (let k = Math.ceil(from / a) * a; k < end; k += a)
    if ((k - shift) % b === 0) return k
  return undefined
}

// Independent draws for each decision, so moving Gate cannot reshuffle
// the fills, the pan or the timbres of hits which still pass.
function draw(step: number, seed: number, lane: number) {
  let x = Math.imul(step, 0x9e3779b1) ^ Math.imul(seed + 1, 0x1b873593) ^ Math.imul(lane, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function freshStep(s: TekherDesign, step: number) {
  const { a: periodA, b: periodB, shift } = counters(s)
  const a = step % periodA
  const b = ((step - shift) % periodB + periodB) % periodB
  const bass = a === 0
  const accent = b === 0
  const seed = s.audioTekherSeed
  // A changing fill density follows the two independent counter phases
  // and a slower, seeded contour over groups of four sixteenths.
  const near = Math.max(a / periodA, b / periodB)
  const density = (0.13 + 0.56 * near + 0.31 * draw(step >> 2, seed, 1)) * s.audioTekherFills
  const candidate = bass || accent || 100 * draw(step, seed, 2) < density
  // The gate draws on lane 4, roll length on lane 5 and pan on lane 7. Muting an
  // earlier cluster consumes no draw needed at a later step.
  const roll = 100 * draw(step, seed, 3) < s.audioTekherRoll
  const count = !candidate ? 0 : 100 * draw(step, seed, 4) >= s.audioTekherGate ? -1
    : roll ? 2 + Math.floor(3 * draw(step, seed, 5)) : 1
  return { step, bass, accent, count }
}

export type TekherStep = ReturnType<typeof freshStep> & { seed?: number }
const lengthOf = (s: TekherDesign) => Math.round(s.audioTekherLength)
const reuse = (s: TekherDesign, step: number) =>
  draw(step, s.audioTekherSeed, 9) * 100 < s.audioTekherMemory

// One frozen cell stores the original random address plus the gate decision.
// Index by absolute phase so pressing Freeze halfway through a bar continues
// on the next cell. The sound controls and root can still be played live.
export function readTekherLoop(text: unknown): TekherStep[] {
  if (text === '') return []
  if (typeof text !== 'string' || text.length > 800) throw Error('Invalid BAD MATH loop')
  const cells = text.split(',')
  if (cells.length > 32) throw Error('Invalid BAD MATH length')
  return cells.map(cell => {
    if (!/^[0-9]{1,10}:[0-9]{1,3}:[0-9]{1,2}$/.test(cell)) throw Error('Invalid BAD MATH step')
    const [step, seed, bits] = cell.split(':').map(Number) as [number, number, number]
    if (bits >= 24) throw Error('Invalid BAD MATH gate')
    return { step, seed, bass: !!(bits & 1), accent: !!(bits & 2), count: (bits >> 2) - 1 }
  })
}

// A held strip can be drawn every frame and used by multiple drum hits.
// Keep just the last decoded pattern. Never mutate its cells.
let lastLoop = ''
let held: TekherStep[] = []
function frozenSteps(text: string) {
  if (text !== lastLoop) {
    held = readTekherLoop(text).map(cell => Object.freeze(cell))
    lastLoop = text
  }
  return held
}

export function tekherLoopLength(s: TekherDesign) {
  return s.audioTekherLoop ? frozenSteps(s.audioTekherLoop).length : lengthOf(s)
}

export type MemoryCell = { at: number; event: TekherStep; seed: number }

export function freezeTekher(s: TekherDesign, heard: readonly MemoryCell[] = []) {
  const length = lengthOf(s)
  const cells = Array.from({ length }, (_, at) =>
    ({ at, event: tekherStep(s, at), seed: s.audioTekherSeed }))
  for (const cell of heard.slice(-length)) cells[cell.at % length] = cell
  return cells.map(({ event: e, seed }) =>
    [e.step, Math.round(e.seed ?? seed), 4 * (e.count + 1) + Number(e.bass) + 2 * Number(e.accent)].join(':')
  ).join(',')
}

export function tekherStep(s: TekherDesign, step: number, prior?: MemoryCell): TekherStep {
  if (s.audioTekherLoop) {
    const loop = frozenSteps(s.audioTekherLoop)
    return loop[step % loop.length]!
  }
  if (!s.audioTekherMemory) return freshStep(s, step)
  const length = lengthOf(s)
  if (prior && prior.at === step - length && reuse(s, step))
    return { ...prior.event, seed: prior.event.seed ?? prior.seed }
  // Restore a seeded run on seek, also used by the silent preview. Cap
  // the backwards search for nearly locked, very long running patches.
  if (s.audioTekherMemory >= 100) step %= length
  else for (let i = 0; i < 1024 && step >= length && reuse(s, step); i++) step -= length
  return freshStep(s, step)
}

/** Physical target of the B modulator, shared by the patch and the synth.
 * FM and bend use percent, decay uses ms and pitch uses semitones. */
export function tekherAccent(s: TekherDesign) {
  const depth = s.audioTekherDepth / 100
  switch (s.audioTekherRoute) {
    case 0: return clamp(s.audioTekherFM / 100 + depth) * 100
    case 1: return clamp(s.audioTekherBend / 100 + depth) * 100
    case 2: return Math.min(850, s.audioTekherDecay * 2 ** (depth * 2))
    default: return 24 * depth
  }
}

export function tekherTone(s: TekherDesign & { audioRoot: number }, event: TekherStep) {
  const { step, bass, accent } = event
  const seed = event.seed ?? s.audioTekherSeed
  const route = accent ? s.audioTekherRoute : -1
  const target = accent ? tekherAccent(s) : 0
  const delta = draw(step, seed, 6)
  const sharp = s.audioTekherSnap / 100
  const fm = (route === 0 ? target : s.audioTekherFM) / 100
  const bend = (route === 1 ? target : s.audioTekherBend) / 100
  const decay = 0.001 * (route === 2 ? target : s.audioTekherDecay)
  const pitch = route === 3 ? 2 ** (target / 12) : 1
  const base = bass ? 0.5 : accent ? 1.5 + Math.floor(3 * delta) * 0.5 : 4 + Math.floor(9 * delta)
  return {
    hz: Math.min(3600, Math.max(25, s.audioRoot * base * pitch)),
    ratio: bass ? (accent ? 5.07 : 2 + 0.15 * delta) : 1.4 + 3.2 * delta,
    index: fm * (bass ? 3.5 : 6.1),
    sweep: bend * (bass ? 5.4 : 1.7),
    snap: sharp,
    length: decay * (bass ? 1 : (accent ? 0.72 : 0.34) * (0.63 + 0.37 * delta)),
    pan: (2 * draw(step, seed, 7) - 1) * (bass ? 0.11 : 0.78),
    drive: (bass ? (accent ? 1.24 : 0.95) : accent ? 0.6 : 0.3) * (0.76 + 0.24 * delta),
    noise: draw(step, seed, 8) * 4294967296,
  }
}
export type TekherTone = ReturnType<typeof tekherTone>

/** Write a whole cluster into one short-lived buffer. The final strike
 * keeps the full tail. Earlier hits must finish inside their subdivisions. */
export function writeBurst(samples: Float32Array, rate: number, tone: TekherTone, count: number, gap: number) {
  let random = tone.noise
  const attack = (0.0004 + 0.006 * (1 - tone.snap) ** 2) * rate
  const bendRate = Math.exp(-1 / (rate * 0.014))
  const snapRate = Math.exp(-1 / (rate * 0.006))
  for (let hit = 0; hit < count; hit++) {
    const start = gap * hit
    const size = hit + 1 < count ? Math.min(gap, Math.round(rate * tone.length)) : samples.length - start
    const hz = tone.hz * 2 ** (hit * 0.14)
    const mod = Math.min(0.17 * rate, tone.ratio * hz)
    // Rearranging the upper limit gives hz + (depth + 1) × mod ≤ .43 × rate when
    // there is room for a positive index. This budgets space for the stronger
    // sidebands. Phase modulation can still produce higher orders.
    const depth = Math.min(tone.index, Math.max(0, (0.43 * rate - hz) / mod - 1))
    const sweep = Math.min(tone.sweep, 0.35 * rate / hz - 1)
    const carrierStep = 2 * Math.PI * hz / rate
    const modStep = 2 * Math.PI * mod / rate
    // After size multiplications the envelope factor is exp(−5.5) ≈ .0041
    // regardless of cluster spacing. The separate 32-sample taper lands exactly at
    // zero on the last sample of each hit.
    const release = Math.exp(-5.5 / size)
    const rise = Math.min(attack, size * 0.14)
    let phase = 0, oldNoise = 0, bend = 1, snap = 1
    let amplitude = tone.drive * 0.82 ** hit
    for (let i = 0; i < size; i++) {
      random = (Math.imul(1664525, random) + 1013904223) | 0
      const noise = random / 2147483648
      // Subtracting .82 of the previous noise sample gives gain .18 for a constant
      // input and 1.82 for alternating signs. The attack noise is weighted toward
      // the top of the band.
      const tick = (noise - oldNoise * 0.82) * snap * tone.snap * 0.46
      const body = Math.sin(phase + depth * (0.13 + 0.87 * bend) * Math.sin(i * modStep))
      const window = Math.min(1, i / rise, (size - i - 1) / 32)
      samples[start + i] = amplitude * window * (body + tick)
      phase += carrierStep * (1 + sweep * bend)
      oldNoise = noise
      bend *= bendRate
      snap *= snapRate
      amplitude *= release
    }
  }
}
