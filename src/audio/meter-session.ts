import { amplitudeDb, powerDb } from '@waterfallsim/sdk/audio/decibels'
import type { EarBlock, MeterBlock } from '@waterfallsim/studio/audio/meter-kernel'

export { amplitudeDb }
const loudness = (power: number) => powerDb(power) - .691
const over = (peak: number, level: number) => Number.isFinite(peak - level) ? peak - level : NaN
const channels = [0, 1] as const

// Store actual energy sums, using hundredths of a LU only for membership
// at the moving gate and percentile boundaries. Memory is constant per session.
export class LoudnessDistribution {
  private readonly count = new Float64Array(10001)
  private readonly sum = new Float64Array(this.count.length)
  private power = 0
  private size = 0
  private end = 0
  gate = -70
  integrated = -Infinity
  range = NaN
  add(power: number, relative: number, percentiles = false) {
    const value = loudness(power)
    if (value < -70) return
    const i = Math.min(this.count.length - 1, Math.round((value + 70) * 100))
    this.count[i] = this.count[i]! + 1
    this.sum[i] = this.sum[i]! + power
    this.end = Math.max(this.end, i)
    this.power += power
    this.size++
    this.gate = relative ? Math.max(-70, loudness(this.power / this.size) - relative) : -70
    const first = Math.round((this.gate + 70) * 100)
    let energy = 0, n = 0
    for (let j = first; j <= this.end; j++) {
      energy += this.sum[j]!
      n += this.count[j]!
    }
    this.integrated = loudness(energy / n)
    if (!percentiles) return
    // Raising the gate can leave a single short-term block again.
    if (n < 2) {
      this.range = NaN
      return
    }
    const low = Math.round(.1 * (n - 1)), high = Math.round(.95 * (n - 1))
    let below = 0, from = -1
    for (let j = first; j <= this.end; j++) {
      below += this.count[j]!
      if (below > low && from < 0) from = j
      if (below > high) {
        this.range = (j - from) / 100
        break
      }
    }
  }
  histogram() {
    const bins = new Float64Array(101)
    for (let j = Math.round((this.gate + 70) * 100); j <= this.end; j++) {
      const bin = Math.round(j / 100)
      bins[bin] = bins[bin]! + this.count[j]!
    }
    return bins
  }
}

// Voiced speech candidate, deliberately conservative. Look for a periodic,
// varying mid signal with an ordinary vocal pitch. Sustained music can pass
// this test too. Manual marking is available for known dialogue passages.
export function voiced(x: Float32Array) {
  let sum = 0, squares = 0, crosses = 0
  for (let i = 0; i < x.length; i++) {
    sum += x[i]!
    squares += x[i]! ** 2
    if (i && x[i]! * x[i - 1]! < 0) crosses++
  }
  const mean = sum / x.length
  if (squares / x.length - mean * mean < 1e-7 || crosses < 5 || crosses > 140) return false
  for (let lag = 20; lag <= 110; lag += 2) {
    let a = 0, b = 0, c = 0
    for (let i = lag; i < x.length; i++) {
      const u = x[i]! - mean, v = x[i - lag]! - mean
      a += u * u
      b += v * v
      c += u * v
    }
    if (c > .55 * Math.sqrt(a * b)) return true
  }
  return false
}

export interface MeterOptions {
  peak: 'sample' | 'truePeak' | 'ppm1' | 'ppm2'
  average: 'rms' | 'vu'
  aes17: boolean
  gate: number
  psr: 'TP 3s' | 'SP 3s' | 'TP decay' | 'SP decay'
  hold: number
  fallout: number
  latch: boolean
  dialogue: 'Off' | 'Estimate' | 'Mark'
}
// The processor reuses its block. Snapshot both modes once so changing
// modes can read three seconds of levels without converting them again.
function windowEar(ear: EarBlock) {
  return { power: ear.power, rms: amplitudeDb(ear.rms), vu: amplitudeDb(ear.vu) }
}
type Slice = {
  frames: number, powerK: number, rawTrue: number, rawPeak: number, speech: boolean,
  ears: [ReturnType<typeof windowEar>, ReturnType<typeof windowEar>],
}
type EarReading = {
  peak: number, held: number, bar: number, mean: number, rms: number, short: number, integrated: number,
  crest: number, span: number, maxPeak: number, maxMean: number, min: number, max: number,
  sp: number, tp: number,
}
export type MeterFrame = {
  time: number, ears: [EarReading, EarReading], correlation: number, balance: number,
  delta: number, overallShort: number, overall: number,
}
export type LoudFrame = {
  time: number, momentary: number, short: number, integrated: number, tp: number, maxTP: number,
  maxM: number, maxS: number, range: number, psr: number, minPSR: number, plr: number,
  speech: boolean, dialogue: number, speechTime: number, gate: number, open: boolean,
}

function ballistics() {
  let peak = -Infinity, mean = -Infinity, bar = -Infinity, held = -Infinity
  // Retain the next-highest transient when the previous maximum expires.
  // Otherwise one overshoot at the onset can hide the whole sustained tail.
  const recent: { time:number, db:number }[] = []
  return {
    clear() { peak = mean = held = bar = -Infinity; recent.length = 0 },
    follow(at: number, p: number, m: number, options: MeterOptions) {
      peak = Math.max(p, peak)
      mean = Math.max(m, mean)
      bar = Math.max(p, bar - options.fallout / 20)
      while (recent.length && recent[0]!.time <= at - options.hold) recent.shift()
      while (recent.length && recent.at(-1)!.db <= p) recent.pop()
      recent.push({ time:at, db:p })
      held = options.latch ? Math.max(p,held) : Math.max(bar,recent[0]!.db)
      return { bar, held, maxPeak: peak, maxMean: mean }
    },
  }
}

export class MeterSession {
  readonly history: MeterFrame[] = []
  readonly loud: LoudFrame[] = []
  private readonly holds = [ballistics(), ballistics()] as const
  private readonly energy: [number, number] = [0, 0]
  private frames = 0
  private ticks = 0
  private readonly recent: Slice[] = []
  private readonly programme: Slice[] = []
  private integrated = new LoudnessDistribution()
  private dialogue: LoudnessDistribution | undefined
  private range = new LoudnessDistribution()
  private count = 0
  private speechTime = 0
  private decay = -Infinity
  scope = new Float32Array(0) as Float32Array
  constructor(private readonly levels: 'history' | 'current' = 'history') {}
  get current() { return this.history.at(-1) }
  get latest() { return this.loud.at(-1) }
  distribution() { return this.range.histogram() }
  clearPeaks() {
    for (const hold of this.holds) hold.clear()
    // Paused inputs may never deliver another block. Replace the current
    // reading so any frozen snapshot can keep its original frame.
    const frame = this.current
    if (!frame) return
    const clear = (ear: EarReading) => ({ ...ear, held: -Infinity, bar: ear.peak, maxPeak: -Infinity, maxMean: -Infinity })
    this.history[this.history.length - 1] = { ...frame, ears: [clear(frame.ears[0]), clear(frame.ears[1])] }
  }
  clearLevels() {
    for (const hold of this.holds) hold.clear()
    this.history.length = this.recent.length = this.frames = this.ticks = 0
    this.energy.fill(0)
  }
  clearLoudness() {
    this.programme.length = this.loud.length = this.count = this.speechTime = 0
    this.integrated = new LoudnessDistribution()
    this.dialogue = undefined
    this.range = new LoudnessDistribution()
    this.decay = -Infinity
  }
  push(b: MeterBlock, options: MeterOptions, process = true, mark = false) {
    const speech = options.dialogue === 'Mark' ? mark : options.dialogue === 'Estimate' && voiced(b.voice)
    const row: Slice = { frames: b.frames, powerK: b.powerK, rawPeak: b.rawPeak, rawTrue: b.rawTrue,
      ears: [windowEar(b.ears[0]), windowEar(b.ears[1])], speech }
    this.scope = b.scope
    this.recent.push(row)
    if (this.recent.length > 60) this.recent.shift()
    this.frames += b.frames
    const time = ++this.ticks / 20
    const offset = options.aes17 ? 10 * Math.log10(2) : 0
    const peak = Math.max(b.ll, b.rr)
    const correlation = b.ll && b.rr ? Math.max(-1, Math.min(1, b.lr / Math.sqrt(b.ll * b.rr))) : NaN
    const balance = peak ? (b.rr - b.ll) / (b.rr + b.ll) : NaN
    const energy: number[] = []
    const ears = channels.map(i => {
      const ear = b.ears[i]
      this.energy[i] += ear.power
      let power = 0, n = 0, low = Infinity, high = -Infinity
      for (const part of this.recent) {
        const level = part.ears[i][options.average]
        if (level > -120) {
          low = Math.min(low, level)
          high = Math.max(high, level)
        }
        power += part.ears[i].power
        n += part.frames
      }
      energy.push(power / n)
      const rms = row.ears[i].rms + offset
      const mean = options.average === 'vu' ? row.ears[i].vu : rms
      const peak = amplitudeDb(ear[options.peak])
      return { peak, mean, rms, ...this.holds[i].follow(time, peak, mean, options),
        short: this.recent.length < 60 ? NaN : powerDb(power / n) + offset,
        integrated: powerDb(this.energy[i] / this.frames) + offset,
        crest: over(peak, mean), span: over(high, low), min: ear.min, max: ear.max,
        sp: amplitudeDb(ear.sample), tp: amplitudeDb(ear.truePeak) }
    }) as [EarReading, EarReading]
    const frame = { time, ears, correlation, balance, delta: ears[1].integrated - ears[0].integrated,
      overallShort: this.recent.length < 60 ? NaN : powerDb((energy[0]! + energy[1]!) / 2) + offset,
      overall: powerDb((this.energy[0] + this.energy[1]) / (2 * this.frames)) + offset }
    if (this.levels === 'current') this.history[0] = frame
    else {
      this.history.push(frame)
      if (this.history.length > 2400) this.history.shift()
    }
    if (process) this.measure(row, options)
  }
  private measure(row: Slice, options: MeterOptions) {
    this.programme.push(row)
    if (this.programme.length > 60) this.programme.shift()
    const time = ++this.count / 20, prior = this.latest
    const tp = amplitudeDb(row.rawTrue), maxTP = Math.max(tp, prior?.maxTP ?? -Infinity)
    const detector = options.psr.startsWith('TP') ? 'rawTrue' : 'rawPeak'
    this.decay = Math.max(amplitudeDb(row[detector]), this.decay - .5 / 20)
    let power = 0, n = 0, peak = 0, voices = 0, moment = NaN
    for (let i = this.programme.length - 1; i >= 0; i--) {
      const entry = this.programme[i]!
      n += entry.frames
      power += entry.powerK
      peak = Math.max(peak, entry[detector])
      if (entry.speech) voices++
      if (i === this.programme.length - 8) {
        moment = power / n
        if (this.count % 2 === 0) {
          this.integrated.add(moment, options.gate)
          if (voices >= 4) {
            this.dialogue ??= new LoudnessDistribution()
            this.dialogue.add(moment, options.gate)
          }
        }
      }
    }
    const full = this.programme.length === 60
    if (full && this.count % 2 === 0) this.range.add(power / n, 20, true)
    const momentary = loudness(moment), short = full ? loudness(power / n) : -Infinity
    const psr = over(options.psr.endsWith('decay') ? this.decay : amplitudeDb(peak), short)
    const integrated = this.integrated.integrated
    if (row.speech) this.speechTime += .05
    this.loud.push({ time, tp, maxTP, momentary, short, integrated, psr, speech: row.speech,
      speechTime: this.speechTime, dialogue: this.dialogue?.integrated ?? -Infinity,
      maxM: Math.max(prior?.maxM ?? -Infinity, momentary), maxS: Math.max(prior?.maxS ?? -Infinity, short),
      gate: this.integrated.gate, open: momentary >= this.integrated.gate,
      minPSR: Math.min(prior?.minPSR ?? Infinity, Number.isFinite(psr) && short >= -70 ? psr : Infinity),
      range: this.range.range, plr: over(maxTP, integrated) })
    if (this.loud.length > 2400) this.loud.shift()
  }
}
