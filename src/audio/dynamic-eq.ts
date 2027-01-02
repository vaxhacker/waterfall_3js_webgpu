import { requiredAudioKernel, kernelNode, prepareAudioKernel } from '@waterfallsim/sdk/audio/kernel'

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
  /** Leave it out of an update to keep the last one. A new band needs one. */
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
  /** With a manual threshold, move one dB per dB until the range runs out. */
  firm?: boolean
  /** Seconds. */
  attack: number
  release: number
}
/** Mode 0 links both ears, 1 works on Mid and Side, 2 on Left and Right. In
 * modes 1 and 2 the output holds the two lanes, not yet decoded. */
export interface DynamicSetup {
  mode: number
  lanes: readonly [readonly (DynamicBand | undefined)[], readonly (DynamicBand | undefined)[]]
}
/** What a band has heard, for the same band in another kernel. */
export interface DynamicPast {
  /** Its movement up and down in dB, before and after its attack. */
  up: number
  down: number
  rise: number
  fall: number
  /** Previous movement still gliding back after a Range edit, before Scale. */
  excess?: number
  /** Its range, as far as 30 dB allow, the one before, and how much of that is left. */
  span: number
  was: number
  opening: number
  /** Where the range before would still hold it, in dB. */
  prior: number
  /** The level that Auto has learned, for how many frames, and the loudest moment. */
  learned: number
  seed: number
  loud: number
  /** Where its trigger listened, how damped that filter was, and its state. */
  hz: number
  damping: number
  memory: Float64Array
  /** The terms of its filters at rest and now, and what is ringing in them. */
  filters: { still: Float64Array; terms: Float64Array; state: Float64Array } | undefined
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
 * at each of the gains it is given. They run outward from a quarter of a
 * decibel, first the cuts, then the boosts. A steep band takes tens of
 * milliseconds for all of them, so ask only for the gains that it can reach. */
export function dynamicTable(sections: number, design: (section: number, gains: readonly number[]) => readonly Terms[], low = -reach, high = reach): DynamicTable {
  const half = reach * perDb, stride = sections * 5
  const rows = new Float64Array((2 * half + 1) * stride)
  for (const [side, far] of [[-1, -low], [1, high]] as const) {
    // The filter reads four neighbors, all on one side of 0 dB, and 0 itself needs three on both.
    const length = Math.min(half, Math.max(0, Math.ceil(far * perDb)) + 3)
    const gains = Array.from({ length }, (_, i) => side * (i + 1) / perDb)
    for (let k = 0; k < sections; k++) {
      for (const [n, terms] of design(k, gains).entries()) rows.set(terms, (half + side * (n + 1)) * stride + 5 * k)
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

/** A kernel as it was, by lane and place, and whether it was at rest after a silence. */
export interface DynamicState {
  asleep: boolean
  lanes: readonly (readonly (DynamicPast | undefined)[])[]
}

// Generated from tools/eq-wasm/kernel.wat. The offline player and the SDK
// have no binary loader. Compile once on the host while the worklet loads.
const eqBytes = 'AGFzbQEAAAABFwNgA39/fABgAX8AYAl/f3x8fHx8fHwAAwQDAAECBQQBAQICBxACBm1lbW9yeQIAA3J1bgACCu8JA60DAwV8Bn8HeyACRAAAAAAAAD5AoEQAAAAAAAAQQKIhAyADqyEIIAhB8AFGBEBB7wEhCAtBAEH4ACAIQfgASRshCiAIQQFrIQkgCSAKSARAIAohCQsgCSAKQfUAaksEQCAKQfUAaiEJCyADIAm4oSEEIAREAAAAAAAA8D+hIQUgBEQAAAAAAAAAQKEhBiAERAAAAAAAAAhAoSEHIAWaIAaiIAeiRAAAAAAAABhAo/0UIQ4gBCAGoiAHokQAAAAAAADgP6L9FCEPIASaIAWiIAeiRAAAAAAAAOA/ov0UIRAgBCAFoiAGokQAAAAAAAAYQKP9FCERIAkgAWwhCyAIIAFsIQwgACABaiENA0AgDiAL/QAEgED98gEhEiASIA8gCyABav0ABIBA/fIB/fABIRIgEiAQIAsgAUECbGr9AASAQP3yAf3wASESIBIgESALIAFBA2xq/QAEgED98gH98AEhEiAM/QAEgEAhEyAMIAFq/QAEgEAhFCAAIBMgFP32ASATIBT99wEgEv32Af33Af0LBAAgC0EQaiELIAxBEGohDCAAQRBqIgAgDUkNAAsLkgICAn8EfANAIAErA5AeIQMgASsDmB4hBCABKwOQISADoyEFIAErA6AhIAErA6AeoyEGIAIgAzkDgCQgAkQAAAAAAADwP0QAAAAAAADwPyADIAMgBKCioKM5A4gkIAIgBjkDkCQgAiAGIAErA5ghIAWiIAShojkDmCQgAiAGIAUgBaJEAAAAAAAA8D+hojkDoCQgASsDgCEhAyABKwOIISEEIAErA4AeIAOjIQUgAiADOQOoJCACRAAAAAAAAPA/RAAAAAAAAPA/IAMgAyAEoKKgozkDsCQgAiABKwOIHiAFoiAEoTkDuCQgAiAFIAWiRAAAAAAAAPA/oTkDwCQgAkHIAGohAiABQShqIgEgAEkNAAsLqQQDBX8DfAZ7IAFBKGwhCSABQcAAbCEKRAAAAAAAAPh/IRBEAAAAAAAA+H8hDgNAIAIgBiAEIAKhoqAhAiADIAYgBSADoaKgIQMgAiALKwMAIAOioCEPIAIgEGIgDiAPYnIEQCACIBBiBEAgAiEQQYAeIAkgByAIIAKkpRAACyAPIQ5BgCEgCSAHIAggD6SlEAAgCRABCyALIAv9XQOACP1XA4AQASERQQAhDEEAIQ0DQCAM/QAEgBkhEiAM/QAEkBkhEyAN/QoDgCQhFCASIBQgESAT/fEB/fIB/fABIA39CgOIJP3yASEVIBMgFCAV/fIB/fABIRYgDCAVIBX98AEgEv3xAf0LBIAZIAwgFiAW/fABIBP98QH9CwSQGSAN/QoDkCQgEf3yASAN/QoDmCQgFf3yAf3wASAN/QoDoCQgFv3yAf3wASERIAz9AASgGSESIAz9AASwGSETIA39CgOoJCEUIBIgFCARIBP98QH98gH98AEgDf0KA7Ak/fIBIRUgEyAUIBX98gH98AEhFiAMIBUgFf3wASAS/fEB/QsEoBkgDCAWIBb98AEgE/3xAf0LBLAZIBEgDf0KA7gkIBX98gEgDf0KA8AkIBb98gH98AH98AEhESANQcgAaiENIAxBwABqIgwgCkkNAAsgCyAR/VsDgAgAIAsgEf1bA4AQASALQQhqIgsgAEEIbEkNAAtBgBggAjkDAEGIGCADOQMAQZAYIA45AwAL'

export function prepareEQ() {
  return prepareAudioKernel(eqBytes, undefined, 'Dynamic EQ')
}

export function dynamicNode(ctx: BaseAudioContext, options: AudioWorkletNodeOptions) {
  const compiled = requiredAudioKernel(eqBytes, 'Dynamic EQ')
  return kernelNode(ctx, dynamicProcessor, options, { eqModule: compiled })
}

// Serialized once per AudioWorkletGlobalScope. All its processors execute
// serially. Borrow the same 128 KiB scratch even across stacked EQs, but
// never store a band's history there between calls. Offsets below are bytes.
function eqBlock(module: WebAssembly.Module) {
  try {
    const { memory, run } = new WebAssembly.Instance(module).exports
    if (!(memory instanceof WebAssembly.Memory) || typeof run !== 'function' || memory.buffer.byteLength !== 131072) throw Error('Invalid EQ kernel')
    const data = memory.buffer
    const moves = new Float64Array(data, 0, 128)
    const left = new Float64Array(data, 1024, 128), right = new Float64Array(data, 2048, 128)
    const final = new Float64Array(data, 3072, 3), pairs = new Float64Array(data, 3200, 64)
    const rows = new Float64Array(data, 8192, 241 * 40)
    // Make exact-length views here. A short quantum must not allocate a
    // subarray in process(). Only the first 'frames' samples are consumed.
    const curves = Array.from({ length: 9 }, (_, n) => ({
      still: new Float64Array(data, 3840, 5 * n), terms: new Float64Array(data, 4224, 5 * n),
    }))
    return (
      table: DynamicTable, frames: number, movement: Float64Array, sound: readonly Float64Array[],
      gain: number, scale: number, toGain: number, toScale: number, glide: number,
      still: Float64Array, terms: Float64Array, state: Float64Array,
    ) => {
      const { sections, low, high } = table
      const curve = curves[sections]
      if (!curve || !sections || table.rows.length !== 241 * sections * 5 ||
        !(low >= -30 && high <= 30 && low <= high)) throw Error('Invalid EQ kernel table')
      const count = 4 * sections, stereo = sound.length > 1
      rows.set(table.rows)
      moves.set(movement)
      left.set(sound[0]!)
      if (stereo) right.set(sound[1]!)
      for (let i = 0; i < count; i++) {
        pairs[2 * i] = state[i]!
        pairs[2 * i + 1] = stereo ? state[count + i]! : 0
      }
      run(frames, sections, gain, scale, toGain, toScale, glide, low, high)
      still.set(curve.still)
      terms.set(curve.terms)
      for (let i = 0; i < count; i++) {
        state[i] = pairs[2 * i]!
        if (stereo) state[count + i] = pairs[2 * i + 1]!
      }
      sound[0]!.set(left)
      if (stereo) sound[1]!.set(right)
      return final
    }
  } catch (cause) {
    throw new Error('Dynamic EQ WebAssembly setup failed', { cause })
  }
}

/** Runs in the worklet from its own source text, so it only uses what is
 * declared inside. No allocation except when an edit arrives. */
export function dynamicKernel(rate: number, setup: DynamicSetup, past?: DynamicState, accelerate?: ReturnType<typeof eqBlock>) {
  const steps = 4, half = 30 * steps, size = 128
  const coefficient = (seconds: number) => -Math.expm1(-1 / (rate * seconds))
  // Gain and Scale go as fast here as in the filters of Classic. If the still
  // band and its movement did not travel together, both could be up at once.
  const glide = coefficient(.018)
  const blendFrames = Math.ceil(.02 * rate)
  // Filters hand over at that speed too, and finish in a straight line after
  // about 50 ms, so that a fast drag never piles them up.
  const finish = 1 / (.09 * rate)
  const follow = coefficient(2)
  // The largest change of a term in one edit that its filter follows, as a logarithm.
  const slide = Math.log(1.25)
  const finite = (x: number | undefined) => x !== undefined && Number.isFinite(x) ? x : 0

  /** Read all sections of a table at one gain. */
  function look({ sections, rows, low, high }: DynamicTable, db: number, into: Float64Array) {
    const stride = 5 * sections, u = (Math.max(low, Math.min(high, db)) + 30) * steps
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
      into[i] = Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi),
        a * rows[j]! + b * rows[j + stride]! + c * rows[j + 2 * stride]! + d * rows[j + 3 * stride]!))
    }
  }

  /** The filters of one band, from its gain at rest to its gain now. */
  function shaper(first: DynamicTable, ears: number, restGain: number, restScale: number) {
    let table = first
    const { sections } = table, stride = 5 * sections
    // One set of terms at rest, one for this sample, and where a blend began.
    const still = new Float64Array(stride), terms = new Float64Array(stride)
    const stillFrom = new Float64Array(stride), from = new Float64Array(stride)
    // What the loop below needs of each section, see tune().
    const use = new Float64Array(9 * sections)
    const state = new Float64Array(4 * sections * ears)
    let gain = restGain, scale = restScale, toGain = gain, toScale = scale
    let blend = 0, tuned = NaN, rested = NaN, db = gain
    // How much of the movement it plays, and where that goes. Filters that
    // leave hold on to the movement they had.
    let share = 1, toShare = 1, held: number | undefined
    function tune(calm: number, now: number) {
      db = now
      if (calm === rested && now === tuned && !blend) return
      if (calm !== rested || blend) look(table, calm, still)
      look(table, now, terms)
      if (blend) {
        const old = blend / blendFrames
        for (let i = 0; i < stride; i++) {
          still[i] = still[i]! + (stillFrom[i]! - still[i]!) * old
          terms[i] = terms[i]! + (from[i]! - terms[i]!) * old
        }
      }
      // The last frame of a blend still holds a trace of the old curve.
      rested = blend ? NaN : calm
      tuned = blend ? NaN : now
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
    // A new curve blends from this one, also before the first sound.
    tune(gain, gain)

    const trial = new Float64Array(stride)
    const close = (a: Float64Array, b: Float64Array) => {
      for (let i = 0; i < stride; i++) if (Math.abs(Math.log(a[i]! / b[i]!)) > slide) return false
      return true
    }
    return {
      /** Whether the terms can slide over to another table, by a quarter at most.
       * Halfway between two far ones the places and the top gain no longer belong
       * together, and that filter can be louder than both. A narrow one that
       * opens far would also let out everything it has stored. */
      near(next: DynamicTable) {
        if (next === table) return true
        // A table that ends before its gain now answers with its last row.
        if (next.sections !== sections) return false
        for (const [at, now] of [[gain, still], [db, terms]] as const) {
          look(next, at, trial)
          if (!close(trial, now)) return false
        }
        return true
      },
      get table() { return table },
      get filters() { return { still, terms, state } },
      /** Start with the movement and the ringing of filters like these in another
       * kernel. A narrow cut in the bass takes a tenth of a second to build up. */
      adopt(past: NonNullable<DynamicPast['filters']>, moved: number, extra: number) {
        if (past.terms.length !== stride || past.state.length !== state.length) return 0
        // Keep the last of the glide aboard only when both curves agree exactly.
        // A smaller Range in another band must never inherit this much gain.
        if (extra) {
          tune(gain, gain + (moved + extra) * scale)
          if (still.every((v, i) => v === past.still[i]) && terms.every((v, i) => v === past.terms[i])) {
            state.set(past.state)
            return extra
          }
        }
        tune(gain, gain + moved * scale)
        if (close(still, past.still) && close(terms, past.terms)) state.set(past.state)
        return 0
      },
      slide(next: DynamicTable) {
        if (next === table) return
        // Extending the same curve after a Range edit needs no new blend.
        // Blending it would mask the current glide from adopt() on a rebuild.
        const old = table
        table = next
        if (next.low <= old.low && next.high >= old.high && (next.low < old.low || next.high > old.high)) {
          // Include all five coefficients of each filled row, even zeroes.
          // dynamicTable includes three extra rows on each side for interpolation.
          let i = Math.max(0, half - 3 - Math.max(0, Math.ceil(-old.low * steps))) * stride
          const end = Math.min(2 * half + 1, half + 4 + Math.max(0, Math.ceil(old.high * steps))) * stride
          while (i < end && old.rows[i] === next.rows[i]) i++
          if (i === end) return
        }
        from.set(terms)
        stillFrom.set(still)
        blend = blendFrames
      },
      aim(nextGain: number, nextScale: number) {
        toGain = nextGain
        toScale = nextScale
      },
      /** Take over the movement bit by bit, or give it up. */
      open() { share = 0 },
      leave(moved: number) {
        toShare = 0
        held = moved * scale
      },
      get gone() { return !toShare && !share },
      get settled() {
        if (blend || share !== toShare) return false
        for (let i = 0; i < state.length; i++) if (Math.abs(state[i]!) > 1e-30) return false
        return true
      },
      rest() {
        state.fill(0)
        blend = 0
        tuned = rested = NaN
        share = toShare
        gain = toGain
        scale = toScale
      },
      run(moves: Float64Array, sound: readonly Float64Array[], frames: number) {
        // A curve handoff may need two tables, or a held gain as the
        // departing filter closes. Run that transition in the reference
        // loop. Ordinary detector motion and gain/scale glides use SIMD.
        if (accelerate && !blend && share === 1 && toShare === 1) {
          const end = accelerate(table, frames, moves, sound, gain, scale, toGain, toScale, glide, still, terms, state)
          gain = end[0]!
          scale = end[1]!
          db = end[2]!
          // Rebuild the transition coefficients after a Wasm block,
          // even at a stationary gain.
          tuned = rested = NaN
          return
        }
        for (let n = 0; n < frames; n++) {
          gain += glide * (toGain - gain)
          scale += glide * (toScale - scale)
          const left = toShare - share
          if (left) share = Math.abs(left) <= finish ? toShare : share + Math.sign(left) * Math.max(finish, glide * Math.abs(left))
          tune(gain, gain + (held ?? moves[n]! * scale) * share)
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

  /** One band. It listens without a break, whatever happens to its filters. */
  function strip(first: DynamicBand, ears: number, before?: DynamicPast) {
    if (!first.table) throw RangeError('A new band needs its table')
    type Shaper = ReturnType<typeof shaper>
    let band = first, voice: Shaper | undefined = shaper(first.table, ears, band.gain * band.scale, band.scale)
    // Filters that an edit has replaced, on their way to 0 dB.
    let leaving: Shaper[] = []
    // Two filter states and two estimates of power per ear. Leave the
    // second estimate primed when switching away from the firmer response.
    const memory = new Float64Array(4 * ears), moves = new Float64Array(size)
    let power = 0, baseline = -300, seed = 0, threshold = -300, level = -300
    let up = 0, down = 0, rise = 0, fall = 0
    // Movement beyond the range, after an edit made it smaller. It glides out.
    let excess = 0
    let loud = 0, fade = 0
    let rms = 0, attack = 0, release = 0, seedFrames = 0, span = 0
    // A range that a dial opens further fades over from the one before, however
    // fast the attack, for another band may still be on its way back. The attack
    // runs meanwhile, so the slower of the two decides. What the old range
    // allowed is there as fast as ever, and lets go as slowly.
    let opening = 0, was = 0, prior = 0
    function configure() {
      rms = coefficient(Math.max(.002, 1 / band.hz))
      attack = coefficient(band.attack)
      release = coefficient(band.release)
      // Down by 4 dB in the half cycle between two peaks, twice as fast as the level.
      fade = Math.exp(-band.hz / rate)
      seedFrames = Math.ceil(rate * Math.max(.01, 2 / band.hz))
      const last = span
      span = Math.max(-30 - band.gain, Math.min(30 - band.gain, band.range))
      // It cannot be further out than it can go now.
      const most = Math.max(0, span), least = Math.max(0, -span)
      up = Math.min(up, most)
      rise = Math.min(rise, most)
      down = Math.min(down, least)
      fall = Math.min(fall, least)
      if (span === last) return
      if (!opening) {
        was = last
        prior = last > 0 ? up : -down
      }
      if (span * last <= 0) {
        was = prior = 0
        opening = span ? 1 : 0
      } else if (Math.abs(span) > Math.abs(last)) opening = 1 - (1 - opening) * (last - was) / (span - was)
      // What sticks out of a smaller range glides back, see excess.
      else if (Math.abs(was) >= Math.abs(span)) opening = 0
    }
    /** A wider band hears more of what a narrow one had stored up. */
    function widen(damping: number) {
      const width = damping / band.trigger[1]
      if (width < 1) for (let j = 0; j < memory.length; j++) if (j % 4 < 2) memory[j] = memory[j]! * width
    }
    /** A band that goes elsewhere takes along only what it can hear from there.
     * The level of a loud treble would open it in the quiet bass. */
    function move(hz: number) {
      if (hz === band.hz) return
      const [g, k, direct, middle, bottom] = band.trigger
      const s = Math.tan(Math.PI * Math.min(.49, hz / rate)) / g, real = 1 - s * s
      const heard = Math.hypot(direct * real + bottom, (direct * k + middle) * s) / Math.hypot(real, k * s)
      // The steps of a drag stay within 3 dB.
      if (heard * heard < .5) for (let j = 0; j < memory.length; j++) memory[j] = memory[j]! * (j % 4 < 2 ? heard : heard * heard)
    }
    if (before) {
      ;({ up, down, rise, fall, seed, loud, span, was, opening, prior, learned: baseline } = before)
      // Linked ears and single lanes do not hear the same.
      if (before.memory.length === memory.length) {
        memory.set(before.memory)
        widen(before.damping)
        move(before.hz)
      }
    }
    configure()
    // Beside bands that play already a new one opens from nothing.
    if (!playing) opening = 0
    if (before?.filters) {
      const extra = before.span === span && before.hz === band.hz ? before.excess ?? 0 : 0
      excess = voice.adopt(before.filters, rise - fall, extra)
    }

    // Run each ear with its four delay values in locals. The movement
    // buffer can hold the linked detector power until detect consumes it.
    function trigger(input: Float64Array, j: number, frames: number, firm: boolean) {
      const [g, k, direct, middle, bottom] = band.trigger
      const divisor = 1 + g * (g + k)
      let a = memory[j]!, b = memory[j + 1]!, mean = memory[j + 2]!, smooth = memory[j + 3]!
      for (let n = 0; n < frames; n++) {
        // The same section as the bands, or a dragged frequency would leave
        // the energy of the old filter ringing in the new one.
        const x = input[n]!
        const mid = (a + g * (x - b)) / divisor, low = b + g * mid
        a = 2 * mid - a
        b = 2 * low - b
        const y = direct * x + middle * mid + bottom * low
        const next = mean + rms * (y * y - mean)
        mean = next > 1e-30 ? next : 0
        // A sine's squared amplitude ripples at twice its frequency. The
        // peak hold would catch that ripple and drive the steeper knee too far.
        const settled = firm ? smooth + rms * (next - smooth) : next
        smooth = settled > 1e-30 ? settled : 0
        moves[n] = j ? Math.max(moves[n]!, smooth) : smooth
      }
      memory[j] = a
      memory[j + 1] = b
      memory[j + 2] = mean
      memory[j + 3] = smooth
    }

    // The manual knee widens with travel. At its edges the parabola meets
    // silence and the 1 dB/dB line with matching slopes. Its midpoint is W/8.
    // Domine, serva tangentes pares. Inside the bend, width ⍺ and level ⍵
    // give the unsigned travel in dB in APL as {((⍵+⍺÷2)*2)÷2×⍺}.
    const knee = (range: number) => 3.94 + .04666 * range * range
    function firmTarget(range: number, over: number, width: number) {
      const halfWidth = width / 2
      if (over <= -halfWidth) return 0
      const travel = over >= halfWidth ? over : (over + halfWidth) ** 2 / (2 * width)
      return range < 0 ? Math.max(range, -travel) : Math.min(range, travel)
    }
    // The original 6 dB knee into 3:1, easing into the full range.
    function easedTarget(range: number, over: number) {
      if (over <= -3 || !range) return 0
      const travel = over < 3 ? (over + 3) * (over + 3) / 12 : over
      return -range * Math.expm1(-2 * travel / (3 * Math.abs(range)))
    }
    // Hold the detector in local numbers while the block runs. Only the
    // last sample needs to leave its history for a reading or the next block.
    function detect(one: Float64Array, two: Float64Array, frames: number) {
      const fixed = band.threshold, auto = fixed === undefined
      const firm = !!band.firm && !auto
      trigger(one, 0, frames, firm)
      if (ears > 1) trigger(two, 4, frames, firm)
      // Mind the old range, matey. During a drag it still has its own knee.
      const width = firm ? knee(span) : 0, oldWidth = firm ? knee(was) : 0
      let powerNow = power, levelNow = level, loudNow = loud, learnedFrames = seed
      let learnedDb = baseline, thresholdNow = threshold, openingNow = opening, priorNow = prior
      let boostPeak = up, cutPeak = down, boostNow = rise, cutNow = fall
      let remaining = excess
      for (let n = 0; n < frames; n++) {
        if (remaining) remaining = Math.abs(remaining) > 1e-6 ? remaining * (1 - glide) : 0
        const left = one[n]!, right = two[n]!
        if (openingNow) openingNow = openingNow > 1e-6 ? openingNow * (1 - glide) : 0
        powerNow = moves[n]!
        // A full-scale sine has a mean square of one half.
        levelNow = 10 * Math.log10(Math.max(1e-30, 2 * powerNow))
        const audible = levelNow > -90
        // A narrow band rings on after its sound has ended. That is not a new level
        // to learn, and it shows as a band louder than everything it hears.
        loudNow = Math.max(Math.abs(left), Math.abs(right), loudNow * fade)
        if (audible && loudNow * loudNow >= powerNow) {
          if (learnedFrames < seedFrames) {
            learnedDb = Math.max(levelNow, learnedDb)
            learnedFrames++
          } else learnedDb += follow * (levelNow - learnedDb)
        }
        thresholdNow = auto ? learnedDb + 3 : fixed
        const over = levelNow - thresholdNow
        const active = !auto || (learnedFrames && audible)
        const target = firm ? firmTarget(span, over, width) : active ? easedTarget(span, over) : 0
        // Boost and cut have their own memory. A range that changes sign while
        // the band is out cannot jump straight to the other side.
        const boost = Math.max(0, target), cut = Math.max(0, -target)
        boostPeak = Math.max(boost, boostPeak + release * (boost - boostPeak))
        cutPeak = Math.max(cut, cutPeak + release * (cut - cutPeak))
        if (openingNow) {
          const old = firm ? firmTarget(was, over, oldWidth) : active ? easedTarget(was, over) : 0
          priorNow = Math.abs(old) >= Math.abs(priorNow) ? old : priorNow + release * (old - priorNow)
        }
        const high = boostPeak + openingNow * (Math.max(0, priorNow) - boostPeak)
        const low = cutPeak + openingNow * (Math.max(0, -priorNow) - cutPeak)
        boostNow = Math.min(boostNow + attack * (boostPeak - boostNow), Math.max(boostNow, high))
        cutNow = Math.min(cutNow + attack * (cutPeak - cutNow), Math.max(cutNow, low))
        moves[n] = boostNow - cutNow + remaining
      }
      power = powerNow
      level = levelNow
      loud = loudNow
      seed = learnedFrames
      baseline = learnedDb
      threshold = thresholdNow
      opening = openingNow
      prior = priorNow
      up = boostPeak
      down = cutPeak
      rise = boostNow
      fall = cutNow
      excess = remaining
    }

    /** The filters give up their movement right where they are. */
    function leave(moved = rise - fall + excess) {
      if (!voice) return
      voice.leave(moved)
      leaving.push(voice)
      voice = undefined
    }
    return {
      leave: () => leave(),
      get gone() { return !voice && !leaving.length },
      set(next: DynamicBand) {
        const moved = rise - fall + excess, { hz, trigger: [, damping] } = band
        band = next
        widen(damping)
        move(hz)
        configure()
        const gain = next.gain * next.scale, table = next.table ?? voice?.table
        if (!table) return
        if (voice?.near(table)) {
          voice.slide(table)
          voice.aim(gain, next.scale)
          excess = moved - (rise - fall)
        } else {
          // Too far to slide. New filters take over at the new place, with no more
          // movement than the band can have there.
          leave(moved)
          excess = 0
          voice = shaper(table, ears, gain, next.scale)
          voice.open()
        }
      },
      read: () => [(rise - fall + excess) * band.scale, level, threshold] as DynamicReading,
      state: (): DynamicPast => ({
        up, down, rise, fall, span, was, opening, prior, learned: baseline, seed, loud, excess,
        hz: band.hz, damping: band.trigger[1], memory, filters: voice?.filters,
      }),
      get resting() {
        return power <= 1e-24 && rise <= 1e-6 && fall <= 1e-6 && !excess && !leaving.length && !!voice?.settled
      },
      rest() {
        memory.fill(0)
        power = up = down = rise = fall = excess = loud = 0
        opening = 0
        level = -300
        leaving = []
        voice?.rest()
      },
      /** `heard` is the untouched lane, `sound` the output of the band before. */
      run(heard: readonly Float64Array[], sound: readonly Float64Array[], frames: number) {
        detect(heard[0]!, heard[ears - 1]!, frames)
        voice?.run(moves, sound, frames)
        if (!leaving.length) return
        for (const old of leaving) old.run(moves, sound, frames)
        leaving = leaving.filter(old => !old.gone)
      },
    }
  }

  const linked = !setup.mode
  type Strip = ReturnType<typeof strip>
  // Whether bands are heard already. In silence a new range is simply open.
  let playing = !!past && !past.asleep
  // With a past the bands carry on where another kernel is.
  const lanes = setup.lanes.map((bands, lane) => Array.from(bands, (band, i) => band && strip(band, linked ? 2 : 1, past?.lanes[lane]?.[i])))
  // Bands that no longer move, until their last movement has faded.
  let ending: { lane: number; place: number; band: Strip }[] = []
  const heard = [new Float64Array(size), new Float64Array(size)]
  const sound = [new Float64Array(size), new Float64Array(size)]
  const inputs = linked ? [heard] : heard.map(lane => [lane]), outputs = linked ? [sound] : sound.map(lane => [lane])
  let awake = playing
  playing = true
  return {
    /** New settings. A band keeps its history by its place in the list, and an
     * empty place has no movement. Another mode needs a new kernel. */
    update(next: DynamicSetup) {
      if (next.mode !== setup.mode) throw RangeError('Another mode')
      for (const [lane, bands] of lanes.entries()) {
        const wanted = next.lanes[lane]!
        for (let i = 0; i < Math.max(bands.length, wanted.length); i++) {
          const band = wanted[i], old = bands[i]
          if (band && old) old.set(band)
          else if (band) {
            // One that was here before has not listened since. It begins anew
            // while its old filters are still on their way out.
            bands[i] = strip(band, linked ? 2 : 1)
          } else if (old) {
            old.leave()
            ending.push({ lane, place: i, band: old })
            bands[i] = undefined
          }
        }
      }
      // Nothing sounds, so there is no old curve to blend from.
      if (!awake) {
        ending = []
        for (const bands of lanes) for (const band of bands) band?.rest()
      }
    },
    /** For each lane and place what it has heard so far. Copy it before the next sound. */
    state: () => ({ asleep: !awake, lanes: lanes.map(bands => Array.from(bands, band => band?.state())) }),
    /** One reading for each place, first those of one lane, then of the other. */
    read: () => lanes.flatMap(bands => Array.from(bands, band => band?.read())),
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
          const bands = lanes[i]!
          for (let place = 0; place < bands.length; place++) {
            const band = bands[place]
            // At its old place it still gets the sound that its filters know.
            for (const old of ending) if (old.lane === i && old.place === place) old.band.run(inputs[i]!, outputs[i]!, frames)
            band?.run(inputs[i]!, outputs[i]!, frames)
          }
        }
        if (ending.length) ending = ending.filter(({ band }) => !band.gone)
        for (let ear = 0; ear < output.length; ear++) {
          for (let n = 0; n < frames; n++) output[ear]![start + n] = sound[ear]![n]!
        }
        if (quiet && !ending.length && lanes.every(bands => bands.every(band => !band || band.resting))) {
          for (const bands of lanes) for (const band of bands) band?.rest()
          awake = false
        }
      }
    },
  }
}

export function dynamicSource() {
  return `
  const kernel = ${dynamicKernel.toString()}
  const makeBlock = ${eqBlock.toString()}
  let block
  // Every processor of a page can see the others here. A new one takes over
  // what the bands of the one before have heard, without a break.
  const kernels = new Map()
  registerProcessor('${dynamicProcessor}', class extends AudioWorkletProcessor {
    constructor({processorOptions}) {
      super()
      const { setup, id, after, eqModule } = processorOptions
      // Every node must receive its module, even if another node has
      // already initialized the shared scratch in this worklet scope.
      if (!eqModule) throw new Error('Dynamic EQ WebAssembly module missing')
      if (!block) block = makeBlock(eqModule)
      else {
        // A worker receives a clone of the module, so object identity cannot
        // identify the program. Check its interface before borrowing the
        // scope's scratch. This runs only at setup, never on a sample block.
        const fields = WebAssembly.Module.exports(eqModule)
        if (!fields.some(f => f.kind === 'memory' && f.name === 'memory') ||
            !fields.some(f => f.kind === 'function' && f.name === 'run') ||
            WebAssembly.Module.imports(eqModule).length)
          throw new Error('Dynamic EQ WebAssembly module incompatible')
      }
      this.midSide = setup.mode === 1
      this.failed = false
      this.renderEnd = processorOptions.renderEnd
      this.kernel = kernel(sampleRate, setup, kernels.get(after)?.state(), block)
      if (id) kernels.set(id, this.kernel)
      this.open = true
      this.watched = false
      this.due = 0
      this.port.onmessage = ({data}) => {
        if (data === 'close') {
          this.open = false
          kernels.delete(id)
          if (this.renderEnd && !this.failed) this.finish()
        } else if (this.failed) return
        else if (typeof data === 'boolean') this.watched = data
        else this.kernel.update(data)
      }
    }
    // Offline only. The same port carries failures, so closing a path
    // cannot overtake an earlier fault while the page is busy.
    finish() {
      this.renderEnd = 0
      this.port.postMessage('finished')
    }
    process(inputs, outputs) {
      if (!this.open) return false
      if (!this.failed) {
        try {
          this.kernel.process(inputs[0], outputs[0])
          if (this.watched && currentTime >= this.due) {
            this.due = currentTime + .04
            this.port.postMessage(this.kernel.read())
          }
          if (this.renderEnd && currentFrame + outputs[0][0].length >= this.renderEnd) this.finish()
          return true
        } catch {
          this.failed = true
          this.port.postMessage('failed')
        }
      }
      // A failed wet processor must never emit the unprocessed signal.
      for (const channel of outputs[0]) channel.fill(0)
      return false
    }
  })`
}
