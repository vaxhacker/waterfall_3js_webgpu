/** Bands that move with their own level. The still EQ keeps every band at rest,
 * whatever its engine. Here each one adds only its change: the filter at the
 * gain of this sample, after the inverse of the filter at rest. With no
 * movement the two cancel and the sound passes untouched.
 * Everything that needs a filter design is prepared first and sent as a table. */
type Biquad = readonly [number, number, number, number, number, number]
type Three<T> = readonly [T, T, T]
type Terms = readonly [number, number, number, number, number]

export const dynamicProcessor = 'cascade-dynamic-eq'
/** Gain steps in a table. The filter interpolates between them. */
const perDb = 4
const reach = 30

export interface DynamicTable {
  sections: number
  /** Five terms a section, for gains from -30 to 30 dB. */
  rows: Float64Array
  /** The gains that are filled in. */
  low: number
  high: number
}
export interface DynamicBand {
  /** Leave it out of an update to keep the last one. */
  table: DynamicTable | undefined
  /** What the band listens to, with a peak of one, from sectionTerms. */
  trigger: Terms
  hz: number
  /** The resting gain and how far it can move, before the scale. */
  gain: number
  range: number
  scale: number
  /** In dB, where a full-scale sine reads 0. Undefined follows the level. */
  threshold: number | undefined
  /** Seconds. */
  attack: number
  release: number
}
/** Mode 0 links both ears, 1 works on Mid and Side, 2 on Left and Right. In
 * modes 1 and 2 the output holds the two lanes, not yet decoded. */
export interface DynamicSetup {
  mode: number
  lanes: readonly [readonly DynamicBand[], readonly DynamicBand[]]
}
/** One reading for each band: its movement in dB, its level and its threshold. */
export type DynamicReading = Three<number>

/** Rewrite a biquad for the trapezoidal section of filter-circuit.ts. Put
 * z⁻¹ = (1 - s) / (1 + s) into it, then scale s until the pole sits at one.
 * The state can then follow a moving gain, where a biquad's would click. */
export function sectionTerms([b0, b1, b2, a0, a1, a2]: Biquad): Terms {
  const h = a0 - a1 + a2, m = 2 * (a0 - a2), l = a0 + a1 + a2
  if (!(h > 0 && m > 0 && l > 0)) throw RangeError('Unstable section')
  const root = Math.sqrt(h * l), direct = (b0 - b1 + b2) / h
  return [Math.sqrt(l / h), m / root, direct, (2 * (b0 - b2) - direct * m) / root, (b0 + b1 + b2) / l - direct]
}

/** `design` returns one band's sections at a gain in dB, never at 0. Eight
 * steep sections cost a tenth of a millisecond for each gain, so ask only for
 * the gains that the band can reach. */
export function dynamicTable(design: (db: number) => readonly Biquad[], low = -reach, high = reach): DynamicTable {
  const half = reach * perDb
  const sections = design(-reach).length, stride = sections * 5
  const rows = new Float64Array((2 * half + 1) * stride)
  // The filter reads four neighbors, all on one side of 0 dB, and 0 itself needs three on both.
  const wanted = (i: number) => Math.abs(i - half) <= 3 || (i >= half + low * perDb - 3 && i <= half + high * perDb + 3)
  for (let i = 0; i <= 2 * half; i++) {
    if (i === half || !wanted(i)) continue
    const bank = design((i - half) / perDb)
    if (bank.length !== sections) throw RangeError('A band changed its number of sections')
    for (const [k, section] of bank.entries()) rows.set(sectionTerms(section), i * stride + 5 * k)
  }
  // At 0 dB the poles and zeros cancel and a fit has nothing to hold on to.
  // Carry the poles through from both sides and pass the sound unchanged.
  // Adaptive Q bends there, so extend each side by itself.
  for (let j = 0; j < stride; j += 5) {
    const center = half * stride + j
    rows[center + 2] = 1
    for (const p of [center, center + 1]) {
      const pair = (steps: number) => (rows[p - steps * stride]! + rows[p + steps * stride]!) / 2
      const limit = 3 * (pair(1) - pair(2)) + pair(3)
      rows[p] = limit > 0 ? limit : pair(1)
    }
  }
  return { sections, rows, low, high }
}

/** Runs in the worklet from its own source text, so it only uses what is
 * declared inside. No allocation once every band has its table. */
export function dynamicKernel(rate: number, setup: DynamicSetup) {
  const steps = 4, half = 30 * steps, size = 128
  const coefficient = (seconds: number) => -Math.expm1(-1 / (rate * seconds))
  // Long enough to hide a dragged dial, short against any attack.
  const glide = coefficient(.005)
  const blendFrames = Math.ceil(.005 * rate)
  const follow = coefficient(2)
  const finite = (x: number | undefined) => x !== undefined && Number.isFinite(x) ? x : 0

  function strip(first: DynamicBand, ears: number) {
    let band = first, table = first.table!
    const { sections } = table, stride = 5 * sections
    // One set of terms at rest, one for this sample, and where a blend began.
    const still = new Float64Array(stride), terms = new Float64Array(stride)
    const stillFrom = new Float64Array(stride), from = new Float64Array(stride)
    // The inverse of the filter at rest, with the divisor of each section.
    const undo = new Float64Array(stride), open = new Float64Array(sections), solve = new Float64Array(sections)
    const state = new Float64Array(4 * sections * ears), memory = new Float64Array(3 * ears)
    let blend = 0, tuned = NaN, rested = NaN
    let gain = band.gain * band.scale, scale = band.scale
    let power = 0, baseline = -300, seed = 0, threshold = -300, level = -300
    let up = 0, down = 0, rise = 0, fall = 0
    let loud = 0, fade = 0
    let rms = 0, attack = 0, release = 0, seedFrames = 0, span = 0
    function configure() {
      rms = coefficient(Math.max(.002, 1 / band.hz))
      attack = coefficient(band.attack)
      release = coefficient(band.release)
      // Down by 4 dB in the half cycle between two peaks, twice as fast as the level.
      fade = Math.exp(-band.hz / rate)
      seedFrames = Math.ceil(rate * Math.max(.01, 2 / band.hz))
      span = Math.max(-30 - band.gain, Math.min(30 - band.gain, band.range))
    }
    configure()

    /** Read the sections at one gain from the table. */
    function look(db: number, into: Float64Array, before: Float64Array) {
      const { rows, low, high } = table
      const u = (Math.max(low, Math.min(high, db)) + 30) * steps
      const index = Math.min(2 * half - 1, Math.floor(u))
      // Four neighboring gains, never across 0 dB, where the slope can break.
      const origin = index < half ? 0 : half
      const start = Math.min(origin + half - 3, Math.max(origin, index - 1))
      const t = u - start
      const a = -(t - 1) * (t - 2) * (t - 3) / 6, b = t * (t - 2) * (t - 3) / 2
      const c = -t * (t - 1) * (t - 3) / 2, d = t * (t - 1) * (t - 2) / 6
      const base = start * stride
      for (let i = 0; i < stride; i++) {
        const j = base + i
        let v = a * rows[j]! + b * rows[j + stride]! + c * rows[j + 2 * stride]! + d * rows[j + 3 * stride]!
        // The first two terms set the pole. Inside their neighbors both stay
        // positive, and then no movement can add energy to the state.
        if (i % 5 < 2) {
          const lo = rows[index * stride + i]!, hi = rows[(index + 1) * stride + i]!
          v = Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), v))
        }
        into[i] = blend ? v + (before[i]! - v) * blend / blendFrames : v
      }
    }
    function tune(db: number) {
      if (db === tuned && !blend) return
      // The last frame of a blend still holds a trace of the old curve.
      tuned = blend ? NaN : db
      look(db, terms, from)
      for (let i = 0; i < sections; i++) {
        const g = terms[5 * i]!
        solve[i] = 1 / (1 + g * (g + terms[5 * i + 1]!))
      }
    }
    /** Turn the filter at rest over: its zeros become the poles. */
    function settle(db: number) {
      if (db === rested && !blend) return
      rested = blend ? NaN : db
      look(db, still, stillFrom)
      for (let i = 0; i < sections; i++) {
        const j = 5 * i, g = still[j]!, k = still[j + 1]!, top = still[j + 2]!
        // The numerator is top s² + side s + base.
        const side = top * k + still[j + 3]!, base = top + still[j + 4]!
        const turn = Math.sqrt(base / top), poles = side / Math.sqrt(top * base)
        undo[j] = g * turn
        undo[j + 1] = poles
        undo[j + 2] = 1 / top
        undo[j + 3] = k * turn / base - poles / top
        undo[j + 4] = 1 / base - 1 / top
        open[i] = 1 / (1 + undo[j]! * (undo[j]! + poles))
      }
    }

    function trigger(x: number, j: number) {
      // The same section as the bands, or a dragged frequency would leave the
      // energy of the old filter ringing in the new one.
      const [g, k, direct, middle, bottom] = band.trigger
      const a = memory[j]!, b = memory[j + 1]!
      const mid = (a + g * (x - b)) / (1 + g * (g + k)), low = b + g * mid
      memory[j] = 2 * mid - a
      memory[j + 1] = 2 * low - b
      const y = direct * x + middle * mid + bottom * low
      const next = memory[j + 2]! + rms * (y * y - memory[j + 2]!)
      memory[j + 2] = next > 1e-30 ? next : 0
      return memory[j + 2]!
    }

    function movement(left: number, right: number) {
      power = trigger(left, 0)
      if (ears > 1) power = Math.max(power, trigger(right, 3))
      // A full-scale sine has a mean square of one half.
      level = 10 * Math.log10(Math.max(1e-30, 2 * power))
      const audible = level > -90
      // A narrow band rings on after its sound has ended. That is not a new level
      // to learn, and it shows as a band louder than everything it hears.
      loud = Math.max(Math.abs(left), Math.abs(right), loud * fade)
      if (audible && loud * loud >= power) {
        if (seed < seedFrames) {
          baseline = Math.max(level, baseline)
          seed++
        } else baseline += follow * (level - baseline)
      }
      const auto = band.threshold === undefined
      threshold = auto ? baseline + 3 : band.threshold!
      const over = level - threshold
      // A 6 dB knee into 3:1, easing into the full range.
      const excess = over < 3 ? (over + 3) * (over + 3) / 12 : over
      const target = span && over > -3 && (!auto || (seed && audible))
        ? -span * Math.expm1(-2 * excess / (3 * Math.abs(span))) : 0
      // Boost and cut have their own memory. A range that changes sign while
      // the band is out cannot jump straight to the other side.
      const boost = Math.max(0, target), cut = Math.max(0, -target)
      up = Math.max(boost, up + release * (boost - up))
      down = Math.max(cut, down + release * (cut - down))
      rise += attack * (up - rise)
      fall += attack * (down - fall)
      return rise - fall
    }

    // A new curve blends from this one, also before the first sound.
    settle(gain)
    tune(gain)

    return {
      fits: (next: DynamicBand) => !next.table || next.table.sections === sections,
      set(next: DynamicBand) {
        if (next.table) {
          table = next.table
          from.set(terms)
          stillFrom.set(still)
          blend = blendFrames
        }
        // A wider band hears more of what the narrow one had stored up.
        const width = band.trigger[3] / next.trigger[3]
        if (width < 1) for (let j = 0; j < memory.length; j++) if (j % 3 < 2) memory[j] = memory[j]! * width
        band = next
        configure()
      },
      read: () => [(rise - fall) * scale, level, threshold] as DynamicReading,
      get resting() {
        if (power > 1e-24 || rise > 1e-6 || fall > 1e-6 || blend) return false
        for (let i = 0; i < state.length; i++) if (Math.abs(state[i]!) > 1e-30) return false
        return true
      },
      rest() {
        state.fill(0)
        memory.fill(0)
        power = up = down = rise = fall = loud = blend = 0
        tuned = rested = NaN
        level = -300
        scale = band.scale
        gain = band.gain * scale
      },
      /** `heard` is the untouched lane, `sound` the output of the band before. */
      run(heard: readonly Float64Array[], sound: readonly Float64Array[], frames: number) {
        const one = heard[0]!, two = heard[ears - 1]!
        for (let n = 0; n < frames; n++) {
          const moved = movement(one[n]!, two[n]!)
          gain += glide * (band.gain * band.scale - gain)
          scale += glide * (band.scale - scale)
          settle(gain)
          tune(gain + moved * scale)
          if (blend) blend--
          for (let ear = 0; ear < ears; ear++) {
            let x = sound[ear]![n]!, j = 4 * sections * ear
            for (let i = 0; i < sections; i++, j += 4) {
              const k = 5 * i
              let g = undo[k]!, a = state[j]!, b = state[j + 1]!
              let mid = (a + g * (x - b)) * open[i]!, low = b + g * mid
              state[j] = 2 * mid - a
              state[j + 1] = 2 * low - b
              x = undo[k + 2]! * x + undo[k + 3]! * mid + undo[k + 4]! * low
              g = terms[k]!
              a = state[j + 2]!
              b = state[j + 3]!
              mid = (a + g * (x - b)) * solve[i]!
              low = b + g * mid
              state[j + 2] = 2 * mid - a
              state[j + 3] = 2 * low - b
              x = terms[k + 2]! * x + terms[k + 3]! * mid + terms[k + 4]! * low
            }
            sound[ear]![n] = x
          }
        }
      },
    }
  }

  const linked = !setup.mode
  const lanes = setup.lanes.map(bands => bands.map(band => strip(band, linked ? 2 : 1)))
  const heard = [new Float64Array(size), new Float64Array(size)]
  const sound = [new Float64Array(size), new Float64Array(size)]
  const inputs = linked ? [heard] : heard.map(lane => [lane]), outputs = linked ? [sound] : sound.map(lane => [lane])
  const every = lanes.flat()
  let awake = false
  return {
    /** The same bands with new settings. Anything else needs a new kernel. */
    update(next: DynamicSetup) {
      if (next.mode !== setup.mode || next.lanes.some((bands, i) => bands.length !== lanes[i]!.length ||
        bands.some((band, k) => !lanes[i]![k]!.fits(band)))) throw RangeError('Different moving bands')
      for (const [i, bands] of next.lanes.entries()) for (const [k, band] of bands.entries()) {
        lanes[i]![k]!.set(band)
        // Nothing sounds, so there is no old curve to blend from.
        if (!awake) lanes[i]![k]!.rest()
      }
    },
    read: () => every.map(band => band.read()),
    process(input: readonly Float32Array[] | undefined, output: readonly Float32Array[]) {
      const left = input?.[0], right = input?.[1] ?? left
      const length = output[0]?.length ?? 0
      for (let start = 0; start < length; start += size) {
        const frames = Math.min(size, length - start)
        let quiet = true
        for (let n = 0; n < frames; n++) {
          const l = finite(left?.[start + n]), r = finite(right?.[start + n])
          if (l || r) quiet = false
          heard[0]![n] = sound[0]![n] = setup.mode === 1 ? (l + r) / 2 : l
          heard[1]![n] = sound[1]![n] = setup.mode === 1 ? (l - r) / 2 : r
        }
        if (quiet && !awake) {
          for (const channel of output) channel.fill(0, start, start + frames)
          continue
        }
        awake = true
        for (let i = 0; i < lanes.length; i++) {
          if (linked && i) break
          for (const band of lanes[i]!) band.run(inputs[i]!, outputs[i]!, frames)
        }
        for (let ear = 0; ear < output.length; ear++) {
          for (let n = 0; n < frames; n++) output[ear]![start + n] = sound[ear]![n]!
        }
        if (quiet && every.every(band => band.resting)) {
          for (const band of every) band.rest()
          awake = false
        }
      }
    },
  }
}

export function dynamicSource() {
  return `
  const kernel = ${dynamicKernel.toString()}
  registerProcessor('${dynamicProcessor}', class extends AudioWorkletProcessor {
    constructor({processorOptions}) {
      super()
      this.kernel = kernel(sampleRate, processorOptions.setup)
      this.open = true
      this.watched = false
      this.due = 0
      this.port.onmessage = ({data}) => {
        if (data === 'close') this.open = false
        else if (typeof data === 'boolean') this.watched = data
        else this.kernel.update(data)
      }
    }
    process(inputs, outputs) {
      if (!this.open) return false
      this.kernel.process(inputs[0], outputs[0])
      if (this.watched && currentTime >= this.due) {
        this.due = currentTime + .04
        this.port.postMessage(this.kernel.read())
      }
      return true
    }
  })`
}
