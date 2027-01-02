/** Tape distance is stored in milliseconds at normal speed. Offsets are additive. */
export const RATE = 48_000
export const BLOCK = 128
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const db = (level: number) => 20 * Math.log10(Math.max(level, 1e-8))
export const labels = ['01', '02', '03', '04', 'Reverb', 'Parallel', 'Stereo']
export const parts = ['Track 1', 'Track 2', 'Track 3', 'Track 4', 'Return A', 'Return B', 'Master']
export const eqNames = ['Off', 'Three band', 'Two band', 'Modern']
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
export const tapes = ['None', 'A800', 'A80', 'ATR-102', '38', 'Cassette', 'PCM-R500']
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
  /** Move a parked read head audibly, without starting the motor. */
  scrub?: { lane: number; from?: number }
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

// The live input, waveform and signal check share one 10 ms envelope. A
// recorder page can start inside an existing bin, so keep its earlier peak.
export const peakStep = RATE / 100
const waveforms = new WeakMap<Float32Array, Float32Array>()
export function appendPeaks(
  trace: Float32Array,
  source: Float32Array,
  offset: number,
  used: number,
  step = peakStep,
) {
  for (let n = 0; n < used; ) {
    const bin = Math.floor((offset + n) / step)
    const end = Math.min(used, Math.max(n + 1, Math.ceil((bin + 1) * step) - offset))
    let high = trace[bin]!
    while (n < end) high = Math.max(high, Math.abs(source[n++]!))
    trace[bin] = high
  }
}

// Align the attack nearest the read head. Limit the search to a small part
// of the cached envelope, regardless of the length of the cassette.
export function magneticDelay(
  lane: number,
  delay: number,
  headMs: number,
  beatMs: number,
  offsets: readonly number[],
  traces: readonly { peaks: Float32Array; source: Float32Array }[],
) {
  const master = lane === 4 ? delay : offsets[4]!
  let distance = 301
  let selected = -1
  let bin = 0
  const attack = (peaks: Float32Array, j: number) => {
    const was = Math.max(peaks[j - 1] ?? 0, peaks[j - 2] ?? 0)
    return (peaks[j] ?? 0) > Math.max(0.04, was * 2.5)
  }
  // Refine only candidate attacks against PCM. A bin boundary alone
  // can be ten milliseconds away from the leading edge of a drum hit.
  const edge = (i: number, j: number) => {
    const { peaks, source } = traces[i]!
    const threshold = peaks[j]! * 0.4
    let n = j * peakStep
    const end = Math.min(n + peakStep, source.length)
    while (n < end && Math.abs(source[n]!) < threshold) n++
    return (n * 1000) / RATE
  }
  for (let i = 0; i < traces.length; i++) {
    if (lane !== 4 && lane !== i) continue
    const offset = master + (lane === 4 ? offsets[i]! : delay)
    const centre = Math.round((headMs - offset) / 10)
    const peaks = traces[i]!.peaks
    for (let j = Math.max(0, centre - 30); j <= centre + 30 && j < peaks.length; j++) {
      const at = j * 10 + offset
      if (Math.abs(at - headMs) >= distance || !attack(peaks, j)) continue
      selected = i
      bin = j
      distance = Math.abs(at - headMs)
    }
  }
  if (selected < 0) return delay
  const hit = edge(selected, bin) + master + (lane === 4 ? offsets[selected]! : delay)
  let delta = beatMs > 0 ? Math.round(hit / beatMs) * beatMs - hit : Infinity
  if (lane !== 4) {
    for (let i = 0; i < traces.length; i++) {
      if (lane === i) continue
      const target = hit - offsets[i]! - master
      const centre = Math.round(target / 10)
      for (let j = centre - 2; j <= centre + 1; j++) {
        if (!attack(traces[i]!.peaks, j)) continue
        const shift = edge(i, j) - target
        if (Math.abs(shift) <= Math.abs(delta)) delta = shift
      }
    }
  }
  return Math.abs(delta) <= 12 ? delay + delta : delay
}

export function tapePeaks(source: Float32Array, recorded?: Float32Array) {
  const cached = waveforms.get(source)
  if (cached) return cached
  const bins = Math.ceil(source.length / peakStep)
  const trace = recorded ? recorded.subarray(0, bins) : new Float32Array(bins)
  if (!recorded) appendPeaks(trace, source, 0, source.length)
  waveforms.set(source, trace)
  return trace
}

// Keep the strip clocks and effects running. Only send the edited ranges to the
// worklet. Check every range before touching any channel, including on Undo.
export function writeTape(data: Float32Array[], edits: TapeEdit[]) {
  for (const { lane, start, samples } of edits)
    if (!data[lane] || !Number.isInteger(start) || start < 0 || start + samples.length > data[lane]!.length)
      throw RangeError('The clip extends past the end of this tape.')
  for (const { lane, start, samples } of edits) {
    const source = data[lane]!
    source.set(samples, start)
    const trace = waveforms.get(source)
    if (!trace) continue
    const first = Math.floor(start / peakStep)
    const last = Math.ceil((start + samples.length) / peakStep)
    const from = first * peakStep
    const range = source.subarray(from, last * peakStep)
    trace.fill(0, first, last)
    appendPeaks(trace, range, from, range.length)
  }
}

export function previousTape(data: Float32Array[], edits: TapeEdit[]) {
  return edits.map(({ lane, start, samples }) => ({
    lane,
    start,
    samples: data[lane]!.slice(start, start + samples.length),
  }))
}

const spliceFrames = Math.round(RATE * 0.005)
// Fade the new sound inside each cut. Punch blends into the old take.
// Overdub blends the added layer into silence before summing.
function spliceEdges(samples: Float32Array, start: number, length: number, background?: Float32Array) {
  const fade = Math.min(spliceFrames, Math.floor((samples.length - 1) / 2))
  for (let i = 0; i < fade; i++) {
    const wet = (1 - Math.cos((Math.PI * i) / fade)) / 2
    const j = samples.length - i - 1
    if (start > 0) samples[i] = samples[i]! * wet + (background?.[start + i] ?? 0) * (1 - wet)
    if (start + samples.length < length)
      samples[j] = samples[j]! * wet + (background?.[start + j] ?? 0) * (1 - wet)
  }
}

/** A longer tape that begins with the old takes. The heads fade whatever reaches the end of a
 * tape, but this end now lies in the middle, and a take can stop anywhere in a wave. So each
 * lane sinks to silence there, whether the new recording goes on with it or not. */
export function longerTape(data: Float32Array[], size: number) {
  return data.map(old => {
    const lane = new Float32Array(size)
    lane.set(old)
    spliceEdges(lane.subarray(0, old.length), 0, size)
    // Appending one note must not rescan the entire cassette. Only the
    // old fade changed. writeTape updates the new material separately.
    const prior = waveforms.get(old)
    if (prior) {
      const trace = new Float32Array(Math.ceil(size / peakStep))
      const keep = Math.max(0, Math.floor((old.length - spliceFrames) / peakStep))
      trace.set(prior.subarray(0, keep))
      const from = keep * peakStep
      appendPeaks(trace, lane.subarray(from, old.length), from, old.length - from)
      waveforms.set(lane, trace)
    }
    return lane
  })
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

/** Lay a copied clip over one lane. A cut can lie anywhere in a wave, so the clip blends
 * into the old take inside its own edges, as a punch does. */
export function paste(data: Float32Array[], clip: Float32Array, lane: number, start: number): TapeEdit[] {
  const samples = clip.slice()
  spliceEdges(samples, start, data[lane]!.length, data[lane])
  return [{ lane, start, samples }]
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

// A live input starts at zero, even when the destination is halfway
// down the tape. Only blend inside the requested cut.
export function liveTapeEdit(
  lane: number,
  start: number,
  source: Float32Array,
  target: Float32Array,
  layer: boolean,
  consume = false,
): TapeEdit {
  // Once the worklet hands off the capture we can blend in that storage.
  // A borrowed clip or a view into the destination must stay intact.
  const range = source.subarray(0, target.length - start)
  const samples = consume && source.buffer !== target.buffer ? range : range.slice()
  spliceEdges(samples, start, target.length, layer ? undefined : target)
  if (layer) {
    for (let i = 0; i < samples.length; i++) {
      samples[i] = samples[i]! + target[start + i]!
      if (!Number.isFinite(samples[i])) throw Error('Invalid overdub sample · tape unchanged')
    }
  }
  return { lane, start, samples }
}

export type FourMessage = (FourMeter | { end: true; t: number }) & { turn: number }
export type FourReply = FourMessage | 'ready' | { failure: string }

// Low and high shelves with an optional swept bell, for the plot and the processing strip.
// Each band is a filter with two stores that adds its high, band and low outputs to the
// sound: 1 + (high·s² + band·s + low) / (s² + k·s + 1), where s = j at the frequency of g.
// A flat band adds nothing, so it leaves every sample as it is.
export function eqBands(s: FourStrip): number[][] {
  if (!s.eq) return []
  const g = (hz: number) => Math.tan((Math.PI * hz) / RATE)
  const [lo, mid, hi] = [s.lo, s.mid, s.hi].map(gain => 10 ** (gain / 40)) as [number, number, number]
  const low = [g(s.lf) / Math.sqrt(lo), Math.SQRT2, 0, Math.SQRT2 * (lo - 1), lo * lo - 1]
  const bell = [g(s.mf), 1 / (mid * s.q), 0, (mid - 1 / mid) / s.q, 0]
  const high = [g(s.hf) * Math.sqrt(hi), Math.SQRT2, hi * hi - 1, Math.SQRT2 * (hi - 1), 0]
  return s.eq === 2 ? [low, high] : [low, bell, high]
}
