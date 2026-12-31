/** Bands that move with their own level. The still EQ keeps every band at rest,
 * whatever its engine. Here each one adds only its change: the filter at the
 * gain of this sample over the filter at rest. One section takes the zeros
 * from rest to now, another the poles. With no movement each has its zeros on
 * its poles and passes the sound bit for bit, also while a dial turns.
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
  /** Five terms a section from section-fit.ts, for gains from -30 to 30 dB. */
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

/** `design` returns one section of a band, as five terms from section-fit.ts,
 * at each of the gains it is given. They run from the largest boost or cut
 * down to a quarter of a decibel. A steep band takes tens of milliseconds for
 * all of them, so ask only for the gains that it can reach. */
export function dynamicTable(sections: number, design: (section: number, gains: readonly number[]) => readonly Terms[], low = -reach, high = reach): DynamicTable {
  const half = reach * perDb, stride = sections * 5
  const rows = new Float64Array((2 * half + 1) * stride)
  // The filter reads four neighbors, all on one side of 0 dB, and 0 itself needs three on both.
  const wanted = (i: number) => Math.abs(i - half) <= 3 || (i >= half + low * perDb - 3 && i <= half + high * perDb + 3)
  for (const side of [-1, 1]) {
    const steps = Array.from({ length: half }, (_, i) => half + side * (half - i)).filter(wanted)
    const gains = steps.map(i => (i - half) / perDb)
    for (let k = 0; k < sections; k++) {
      for (const [n, terms] of design(k, gains).entries()) rows.set(terms, steps[n]! * stride + 5 * k)
    }
  }
  // At 0 dB the poles and zeros cancel and a fit has nothing to hold on to.
  // Carry both through from the two sides, where they meet.
  // Adaptive Q bends there, so extend each side by itself.
  for (let j = 0; j < stride; j += 5) {
    const center = half * stride + j
    rows[center + 4] = 1
    for (const p of [center, center + 1]) {
      const pair = (steps: number) => (rows[p - steps * stride]! + rows[p + steps * stride]! +
        rows[p + 2 - steps * stride]! + rows[p + 2 + steps * stride]!) / 4
      const limit = 3 * (pair(1) - pair(2)) + pair(3)
      rows[p] = rows[p + 2] = limit > 0 ? limit : pair(1)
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
    // What the loop below needs of each section, see combine().
    const use = new Float64Array(9 * sections)
    // How wide both parts of each section were at the last frame of a blend.
    const widths = new Float64Array(2 * sections)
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
        const j = base + i, lo = rows[index * stride + i]!, hi = rows[(index + 1) * stride + i]!
        // Between its neighbors every term stays positive. That keeps the
        // filter and its inverse stable, and no movement can add energy.
        const v = Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi),
          a * rows[j]! + b * rows[j + stride]! + c * rows[j + 2 * stride]! + d * rows[j + 3 * stride]!))
        into[i] = blend ? v + (before[i]! - v) * blend / blendFrames : v
      }
    }
    /** A narrow band stores far more than it lets out. When an edit widens it,
     * that would come out as a click. Let go of it as fast as the band opens.
     * The second state also holds the sound below the band. It only has too
     * much of it while the band rings, at a damping under a half. */
    function loosen(at: number, before: number, now: number) {
      if (now <= before) return
      const deep = Math.min(.5, before) / Math.min(.5, now)
      for (let ear = 0; ear < ears; ear++) {
        const j = at + 4 * sections * ear
        state[j] = state[j]! * before / now
        state[j + 1] = state[j + 1]! * deep
      }
    }
    function tune(calm: number, db: number) {
      if (calm === rested && db === tuned && !blend) return
      if (blend) for (let i = 0; i < sections; i++) {
        widths[2 * i] = still[5 * i + 3]!
        widths[2 * i + 1] = terms[5 * i + 1]!
      }
      if (calm !== rested || blend) look(calm, still, stillFrom)
      look(db, terms, from)
      if (blend) for (let i = 0; i < sections; i++) {
        loosen(4 * i, widths[2 * i]!, still[5 * i + 3]!)
        loosen(4 * i + 2, widths[2 * i + 1]!, terms[5 * i + 1]!)
      }
      // The last frame of a blend still holds a trace of the old curve.
      rested = blend ? NaN : calm
      tuned = blend ? NaN : db
      for (let i = 0; i < sections; i++) {
        const j = 5 * i, k = 9 * i
        // From the zeros at rest to the zeros now. Its own poles are the first,
        // so its state only ever loses energy.
        let place = still[j + 2]!, damping = still[j + 3]!, ratio = terms[j + 2]! / place
        const top = terms[j + 4]! / still[j + 4]!
        use[k] = place
        use[k + 1] = 1 / (1 + place * (place + damping))
        use[k + 2] = top
        use[k + 3] = top * (terms[j + 3]! * ratio - damping)
        use[k + 4] = top * (ratio * ratio - 1)
        // From the poles now, where the poles at rest are its zeros.
        place = terms[j]!
        damping = terms[j + 1]!
        ratio = still[j]! / place
        use[k + 5] = place
        use[k + 6] = 1 / (1 + place * (place + damping))
        use[k + 7] = still[j + 1]! * ratio - damping
        use[k + 8] = ratio * ratio - 1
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
    tune(gain, gain)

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
          tune(gain, gain + moved * scale)
          if (blend) blend--
          for (let ear = 0; ear < ears; ear++) {
            let x = sound[ear]![n]!, j = 4 * sections * ear
            for (let i = 0; i < sections; i++, j += 4) {
              const k = 9 * i
              let g = use[k]!, a = state[j]!, b = state[j + 1]!
              let mid = (a + g * (x - b)) * use[k + 1]!, low = b + g * mid
              state[j] = 2 * mid - a
              state[j + 1] = 2 * low - b
              x = use[k + 2]! * x + use[k + 3]! * mid + use[k + 4]! * low
              g = use[k + 5]!
              a = state[j + 2]!
              b = state[j + 3]!
              mid = (a + g * (x - b)) * use[k + 6]!
              low = b + g * mid
              state[j + 2] = 2 * mid - a
              state[j + 3] = 2 * low - b
              x += use[k + 7]! * mid + use[k + 8]! * low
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
