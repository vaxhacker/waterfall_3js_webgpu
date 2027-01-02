import { cassetteKernel } from '@waterfallsim/studio/audio/cassette'
import { cassetteModel } from '@waterfallsim/studio/audio/cassette-model'
import { digitalTape } from '@waterfallsim/studio/audio/digital-tape'
import { recorderProfiles } from '@waterfallsim/studio/audio/recorder'
import { tapeRate } from '@waterfallsim/studio/audio/tape-rate'
import { tapeCompander } from '@waterfallsim/studio/audio/tape-compander'
import { tapeHead } from '@waterfallsim/studio/audio/tape-head'
import { tapeElectronics } from '@waterfallsim/studio/audio/tape-electronics'
import { tapeFlange } from '@waterfallsim/studio/audio/tape-flange'
import { triode } from '@waterfallsim/studio/audio/triode'
import { oxide } from '@waterfallsim/studio/audio/oxide'
import type { TapeFrame } from '@waterfallsim/studio/audio/tape-frame'
export { neutralTape, type TapeFrame } from '@waterfallsim/studio/audio/tape-frame'

// Each entry is a factory, never a live signal path. Naming the parts
// makes the same wiring usable in offline code and a serialized worklet.
// Keep the two core stages apart so embedded echo recorders can omit the
// optional electronics and variable-rate machinery entirely.
export const tapeCore = { valve: triode, coating: oxide, recorderProfiles } as const

// At a given sample rate all decks use the same DAT filter banks.
// Remember just the latest factory. It shares only immutable coefficients,
// while every call still creates a new channel with its own clock and audio.
export function shareDigitalFilters(make: typeof digitalTape) {
  let rate = 0, channel: ReturnType<typeof digitalTape> | undefined
  return (host: number) => {
    if (!channel || host !== rate) {
      channel = make(host)
      rate = host
    }
    return channel
  }
}

// Build the fixed tables on the first cassette in this context. Each
// strip keeps its own contact target even when two heads move together.
export function shareCassetteModel(design: typeof cassetteModel) {
  let shared: ReturnType<typeof design> | undefined
  return () => {
    shared ??= design()
    return { ...shared, alignment: shared.newAligner() }
  }
}

export const tapeParts = {
  cassetteKernel, cassetteModel:shareCassetteModel(cassetteModel),
  resampler: tapeRate, compander: tapeCompander, head: tapeHead,
  electronics: tapeElectronics, flange: tapeFlange, digitalTape: shareDigitalFilters(digitalTape),
} as const

export interface TapeOptions {
  /** Wet returns the recorded signal. Insert returns a correction to
   * sum with a connected dry bus. Loop is the fixed 8-frame recorder. */
  mode?: 'wet' | 'insert' | 'loop'
  /** Motor, wear and legacy hiss seed. Keep stable for repeatable renders. */
  seed?: number
  /** Separate hiss and asperity seed. Defaults to the motor seed. */
  stripSeed?: number
  /** Offline sweeps and fixed installations can reserve just one bank.
   * Supply the frame's Quality index (0, 1 or 2). Omit for live switching. */
  fixedQuality?: number
  /** Run the magnetic coating of Economy quality at four times the host rate, not two,
   * so that high notes fold no false tones. The output comes four frames later. At
   * host rates from 80 kHz up it changes nothing. */
  extraOversampling?: boolean
  /** Couple the high frequencies of the wet difference signal without
   * changing the mono sum. The original two low-pass sends are the default. */
  differentialCrosstalk?: boolean
  /** Optional interleaved field/flux pairs for one block on the bench. */
  trace?: Float32Array
  /** Precompiled cassette oversampling kernels for the two quality modes. */
  cassetteModules?: { packet4: WebAssembly.Module; packet8: WebAssembly.Module }
  /** Prepare shared tables and private print-through storage before the first block. */
  prepareCassette?: boolean
  /** Play from the tape by the first sample. Live, the deck fades in over the direct signal. An
   * export has nothing before its first sample, and would print the first hit early and late. */
  engaged?: boolean
}

export interface TapeMeter {
  inputL: number
  inputR: number
  outputL: number
  outputR: number
  peakL: number
  peakR: number
  cents: number
  winding?: number | undefined
  valves?: Float32Array | undefined
}

/**
 * Create one processor per stream, outside the render callback. Supply
 * equally sized left/right input and output planes at the host rate.
 * The default returns the wet stereo signal. A feedback recorder owns
 * its own motion and crossfade, so loop mode starts fully engaged.
 *
 * Factory dependencies are bound once at construction. The inner loops
 * keep local scalars for the duration of a block. Updating captured state
 * on every sample cost more than twice as much in the original bench.
 */
export function createTapeDeck(rate: number, options: TapeOptions = {},
  core = tapeCore, service: typeof tapeParts | null = tapeParts) {
  const { mode = 'wet', seed = 10493, stripSeed = seed, trace, extraOversampling, cassetteModules } = options
  const { valve, coating } = core
  const insert = mode === 'insert', inLoop = mode === 'loop'
  // Direct renderers can feed the deck without the worklet input guard.
  const sample = (x: number) => Number.isFinite(x) ? x : 0
  const parts = inLoop ? null : service
  const geometry = parts?.head(rate), flange = parts?.flange(rate)
  // Recorder voicings change the existing head and motor, never the service
  // routing. The optional digital converter shares its FIR banks across decks,
  // ears and quality levels. The stationary echo recorder omits it entirely.
  const profiles = core.recorderProfiles()
  const digital = parts?.digitalTape(rate)
  const recorderStep = 1 / (.008 * rate)
  let profile = profiles[0]!, machine = 0
  let factor = 2, transition = 1, changing = false, bleedL = 0, bleedR = 0
  let physical = false, reference = false, lift = false, electronics = false
  // The noise reducers and equalizers in use. They start from silence, so a
  // new choice waits for the same short fade as a change of quality.
  const choice = { Encode: 0, Decode: 0, RecEQ: 0, ReproEQ: 0 }
  const choices = Object.keys(choice) as (keyof typeof choice)[]
  // Compare what the switches do, not their numbers. Match encoder with the encoder off
  // decodes nothing, and Match record plays with the same equalizer as the recording.
  function switched(s: TapeFrame) {
    const encode = Math.round(s.Encode || 0), decode = Math.round(s.Decode || 0)
    const record = Math.round(s.RecEQ || 0), play = Math.round(s.ReproEQ || 0)
    return encode !== choice.Encode || record !== choice.RecEQ ||
      (decode === 6 ? encode : decode) !== (choice.Decode === 6 ? choice.Encode : choice.Decode) ||
      (play || record) !== (choice.ReproEQ || choice.RecEQ)
  }
  // A bank that starts from silence during the music fades in once its delay
  // has filled, in this many frames. Before that it would end the fade early.
  let entering = false, filling = 0
  const change = 1 / (.006 * rate)
  const bleedPole = -Math.expm1(-2 * Math.PI * 2400 / rate)
  const differential = options.differentialCrosstalk && !!parts
  const corner = Math.PI * 5300 / rate
  const sideScale = 1 / (1 + corner), sideStep = 2 * corner
  const leakStep = .125 / (.003 * rate)
  let sideState = 0, sideDepth = 0
  const pi = Math.PI
  const db = Math.LN10 / 20
  const gain = (value: number) => Math.exp(value * db)
  const pole = (hz: number) => -Math.expm1(-pi * hz / rate * (2 / factor))
  const smooth = -Math.expm1(-1 / (0.012 * rate))
  const glide = -Math.expm1(-1 / (0.055 * rate))
  const rise = -Math.expm1(-1 / (0.004 * rate))
  const fall = -Math.expm1(-1 / (0.075 * rate))
  const vu = -Math.expm1(-1 / (0.09 * rate))
  const hold = 1 + Math.expm1(-1 / (0.75 * rate))

  // The slowest motor can move a read by 16.18 ms. Add 20 ms for a
  // fully lagging flange and up to 1.25 ms of azimuth skew. The extra
  // 96 frames cover the aligned dry filter and interpolation neighbors.
  // Rounding to a power of two alone is unsafe at custom rates like 56 kHz.
  const period = 2 ** Math.ceil(Math.log2(rate * .038 + 96))
  const mask = period - 1

  function noise(state: number) {
    let x = state | 1
    return () => {
      x ^= x << 13
      x ^= x >>> 17
      x ^= x << 5
      return x / 2147483648
    }
  }
  const motionNoise = noise(seed ^ 0x5227c691)
  const wearNoise = noise(seed ^ 0x1bb58771)

  // Values that both ears share, worked out once for each frame of a block.
  // Timing, sweep and fade are shared. The last two lanes carry the
  // isolated wet contribution for adjacent-track leakage after both passes.
  const lanes = 17
  let shared = new Float64Array(128 * lanes)
  // Filter settings that hold for a whole block.
  const tone = { shelf: 0, record: 0, replay: 0, undo: 1, bass: 0, bassNorm: 0, air: 0, airNorm: 0, noiseLow: 0 }
  const motor = {
    ips: 15, bias: 0, wow: 0, flutter: 0, warble: 0, wowPhase: 0, flutterPhase: 0, drift: 0,
    slip: 0, slipStart: 0, slipEnd: 0, slipRate: 2, delay: 0, lag: 0,
  }
  const level = {
    fade: +inLoop, blend: 0, trim: 1, pre: 0, post: 0, flux: 0, memory: 0, bump: 0, hiss: 0,
    wear: 0, patch: 0, dropout: 0, remaining: 0,
  }
  let first = true
  let engaged = !!options.engaged // Only for the first block.
  let pos = 0

  // Keep Economy's 2x valves, EQ and head response. The coating alone
  // needs a second pass: at 96 kHz a 13 kHz seventh folds to 5 kHz.
  // Four samples per wing suffice because the input is already at 2x.
  const extension = extraOversampling && parts && rate < 80000 ? parts.resampler(2, 4) : undefined
  function channel(salt: number, rightEar: boolean, multiple: number, bank?: ReturnType<typeof tapeRate>) {
    const random = seed ^ salt
    const hz = rate * multiple
    const inputValve = valve(hz), outputValve = valve(hz), originalStock = coating(hz)
    const extra = multiple === 2 ? extension?.channel() : undefined
    const fastStock = extra && coating(2 * hz)
    const stage = parts?.electronics(hz, parts.compander), head = geometry?.channel(), converter = bank?.channel()
    const dat = digital?.()
    const encode = parts?.compander(hz), decode = parts?.compander(hz)
    let digitalMix = -1, cassette = -1, refined = false
    const poleAt = (f: number) => -Math.expm1(-2 * pi * f / hz)
    const dc = poleAt(14), dirt = poleAt(1600), noiseHigh = poleAt(2100)
    const decay = 1 - poleAt(8), fastDecay = Math.sqrt(decay)
    const independent = noise(stripSeed ^ salt), grain = noise(stripSeed ^ salt ^ 0x634851b9)
    const texture = poleAt(4700)
    let roughness = 0, skew = 0
    let connected = false, fresh = true
    const up = new Float64Array(8), even = new Float64Array(8), odd = new Float64Array(8)
    // Only inserts and the offline transfer plot need an aligned dry copy.
    const tape = new Float32Array(period)
    const original = insert || trace && !rightEar ? new Float32Array(period) : null
    const held = {
      mag: 0, low: 0, high: 0, head1: 0, head2: 0, gap1: 0, gap2: 0, valveDC: 0, outputDC: 0,
      lowNoise: 0, smoothNoise: 0, oxide: 0, activity: 0, random: random | 1,
    }

    function process(s: TapeFrame, input: Float32Array, output: Float32Array, starting: boolean) {
      // The cassette has a matched Type II pair unless the engineer selects
      // a service codec. A manual encoder or decoder replaces the pair as a
      // unit to prevent unintentionally cascading two noise reducers.
      const digitalTarget = +(machine === 6)
      const cassetteTarget = +!!(profile.compander && !lift && !reference && !choice.Encode && !choice.Decode)
      if (digitalMix < 0) digitalMix = digitalTarget
      if (cassette < 0) cassette = cassetteTarget
      const wasCassette = cassette
      if (digitalTarget || digitalMix) dat?.set(Math.round(s.Digital ?? 0))
      const circuit = electronics ? stage : undefined
      if (circuit) {
        // A gain that is turned up during a note rises from the level of the note.
        if (!connected && !starting && !fresh) circuit.enter()
        circuit.tune(s, motor.ips, motor.bias, choice)
      }
      connected = !!circuit
      fresh = false
      const headDelay = physical ? geometry!.delay : 0
      const azimuth = physical ? Math.max(0, (rightEar ? 1 : -1) * geometry!.skew) : 0
      if (starting) skew = azimuth
      const inner = !lift && !reference && (!digitalTarget || digitalMix !== 1) ? extra : undefined
      const stock = inner ? fastStock! : originalStock
      const relax = inner ? fastDecay : decay
      // The inner filter's delay is in 2x frames. Match the dry tap in
      // host frames, leaving the motor's variable delay independent.
      const offset = (bank?.delay ?? 7) + headDelay + 1 + (inner ? extension!.delay / 2 : 0)
      const separate = s.Noise >= .5, continuous = s.Noise >= 1.5
      const textureDepth = lift ? 0 : .002 * (s.Asperity || 0)
      const softClip = s.Clip >= .5
      const resistance = (s.ValveBias ?? 100) / 100, reservoir = (s.ValveSag ?? 60) / 100
      inputValve.set(s.TubePre > 0 ? s.RecordValve : 0, s.TubePre, resistance, reservoir)
      outputValve.set(s.TubePost > 0 ? s.PlayValve : 0, s.TubePost, resistance, reservoir)
      stock.set(lift || reference ? 0 : s.Stock ?? 0, s.Bias / 100, Math.min(1, profile.flux * s.Saturation / 100))
      // DAT can park the second filter and coating for an entire song.
      // Never replay their last few frames on the return to analog.
      if (refined !== !!inner) {
        refined = !!inner
        inner?.clear()
        stock.clear()
      }
      // An echo transport starts under its own fade. Start the heads
      // at the new operating point when reusing a previously parked reel.
      if (starting) {
        inputValve.clear()
        outputValve.clear()
        stock.clear()
      }
      const recordTube = inputValve.active, playTube = outputValve.active, magnetic = stock.active
      let {
        mag, low, high, head1, head2, gap1, gap2, valveDC, outputDC,
        lowNoise, smoothNoise, oxide, activity, random: x,
      } = held
      const { shelf, record, replay, undo, bass, bassNorm, air, airNorm, noiseLow } = tone
      const frames = shared
      for (let j = 0, at = 0, p = pos; j < input.length; j++, at += lanes, p = (p + 1) & mask) {
        const pre = frames[at]!, post = frames[at + 1]!, flux = frames[at + 2]!
        const memory = frames[at + 3]!, bump = frames[at + 4]!, hiss = frames[at + 5]!
        const patch = frames[at + 6]!, trim = frames[at + 7]!, blend = frames[at + 8]!
        const fade = frames[at + 9]!, delay = frames[at + 10]!, center = frames[at + 11]!
        const coercion = memory * 0.048
        const dry = sample(input[j]!)
        // Feed the new head before turning down the old one. Fading
        // through the empty DAT delay line makes a notch on live swaps.
        const digitalOut = dat && (digitalTarget || digitalMix) ? dat.tick(dry) : 0
        if (!digitalTarget || dat?.ready) digitalMix += Math.max(-recorderStep, Math.min(recorderStep, digitalTarget - digitalMix))
        cassette += Math.max(-recorderStep, Math.min(recorderStep, cassetteTarget - cassette))
        const gate = Math.min(1, 12000 * Math.abs(dry))
        activity += (gate - activity) * (gate > activity ? rise : fall)
        const i = p & 7
        up[i] = dry
        converter?.push(dry)
        for (let half = 0; half < multiple; half++) {
          // Even polyphase part of a 15-tap half-band FIR. The odd part consists
          // of just the center tap. Two passes add seven base-rate samples.
          const raw = converter ? converter.sample(half) : half ? up[(i - 3) & 7]! : 2 * (-0.00366518318 * (up[i]! + up[(i + 1) & 7]!)
            + 0.01624008616 * (up[(i - 1) & 7]! + up[(i + 2) & 7]!)
            - 0.06866899989 * (up[(i - 2) & 7]! + up[(i + 3) & 7]!)
            + 0.30609409691 * (up[(i - 3) & 7]! + up[(i + 4) & 7]!))
          // Unequal positive and negative compression gives each valve a second
          // harmonic. Small-signal gain stays at unity and a zero setting is linear.
          const sample = circuit ? circuit.input(raw) : raw
          const hot = pre * sample, bent = sample / Math.sqrt(1 + hot * hot)
          const originalPre = bent * (1 + 0.24 * pre * bent)
          const tube = recordTube ? inputValve.tick(sample, originalPre) : originalPre
          valveDC += dc * (tube - valveDC)
          // Encode after the record amplifier. The independent playback
          // detector sees the actual loss, distortion and hiss.
          let signal = tube - valveDC
          if (cassette) signal += cassette * (encode!.tick(signal, 5, .22, false) - signal)
          // Complementary one-pole shelves put more treble onto the coating
          // than comes off it. Hot transients lose brilliance before the bass.
          low += record * (signal - low)
          const emphasized = signal + shelf * (signal - low)
          const field = circuit ? circuit.record(emphasized, physical) : emphasized
          inner?.push(field)
          let saturated = 0
          for (let pass = 0; pass < (inner ? 2 : 1); pass++) {
            const applied = inner ? inner.sample(pass) : field
            // A play operator retains part of the last magnetization until the
            // field moves beyond a narrow band. The two sweep directions differ.
            // Let residual flux relax into silence. A fixed offset would turn
            // wear into audible pulses long after the last note finished.
            mag = Math.max(applied - coercion, Math.min(applied + coercion, mag * relax))
            const stored = applied + memory * (mag - applied)
            const dense = flux * stored
            const softTape = stored / Math.sqrt(1 + dense * dense)
            saturated = lift ? applied : reference ? circuit!.reference(applied)
              : magnetic ? stock.tick(applied, softTape) : softTape
            inner?.store(pass, saturated)
          }
          if (inner) saturated = inner.read()
          // Only a private bench asks for the field versus flux loop.
          // The running worklet never sends samples to the interface.
          if (trace && !rightEar && !half) {
            trace[2 * j] = field
            trace[2 * j + 1] = saturated
          }
          high += replay * (saturated - high)
          const replayed = high + undo * (saturated - high)
          const equalized = circuit ? circuit.playback(replayed) : replayed

          // State-variable filters at the internal rate. The playback
          // head adds a broad bass peak and loses short wavelengths at the gap.
          const hp = (equalized - (1.15 + bass) * head1 - head2) * bassNorm
          const bp = bass * hp + head1
          head1 = bp + bass * hp
          head2 += 2 * bass * bp
          const top = (equalized + 1.15 * bump * bp - (1.48 + air) * gap1 - gap2) * airNorm
          const mid = air * top + gap1
          gap1 = mid + air * top
          const treble = air * mid + gap2
          gap2 = treble + air * mid
          oxide += dirt * (treble - oxide)
          // The 911 fit includes nominal playback loss. Preserve the
          // head bump but omit the original empirical treble rolloff.
          const picked = reference ? equalized + 1.15 * bump * bp : treble
          const playback = lift ? equalized : (picked + patch * (oxide - picked)) * (1 - patch * 0.79)

          // Preserve the old noise sequence, even through zero gain.
          // Continuous explicitly opts into noise on an idle channel.
          x ^= x << 13
          x ^= x >>> 17
          x ^= x << 5
          const white = separate ? independent() : x / 2147483648
          lowNoise += noiseHigh * (white - lowNoise)
          smoothNoise += noiseLow * (white - lowNoise - smoothNoise)
          // Asperity modulates the recorded pattern. Unlike idle hiss,
          // it vanishes at zero flux and follows a decaying note.
          if (textureDepth) roughness += texture * (grain() - roughness)
          let played = lift ? playback : playback * (1 + textureDepth * roughness) +
            hiss * (continuous ? 1 : activity) * smoothNoise
          if (cassette) {
            // Bound an envelope mismatch during fast bias or speed edits.
            const expanded = decode!.tick(played, 5, .22, true)
            const line = expanded / Math.sqrt(1 + expanded * expanded)
            played += cassette * (line - played)
          }
          const warm = post * played, soft = played / Math.sqrt(1 + warm * warm)
          const originalPost = soft * (1 + 0.24 * post * soft)
          const amp = playTube ? outputValve.tick(played, originalPost) : originalPost
          const out = circuit ? circuit.output(amp) : amp
          outputDC += dc * (out - outputDC)
          if (converter) converter.store(half, out - outputDC)
          else if (half) odd[i] = out - outputDC
          else even[i] = out - outputDC
        }
        const filtered = converter ? converter.read() : -0.00366518318 * (even[i]! + even[(i + 1) & 7]!)
          + 0.01624008616 * (even[(i - 1) & 7]! + even[(i + 2) & 7]!)
          - 0.06866899989 * (even[(i - 2) & 7]! + even[(i + 3) & 7]!)
          + 0.30609409691 * (even[(i - 3) & 7]! + even[(i + 4) & 7]!)
          + 0.5 * odd[(i - 4) & 7]!
        tape[p] = physical ? head!.tick(filtered) : filtered
        skew += smooth * (azimuth - skew)
        const fixed = frames[at + 12]!, second = frames[at + 14]!
        const travel = delay + 1 + skew
        let wet = trim * read(tape, p, travel + fixed)
        if (second) wet = (wet + second * trim * read(tape, p, travel + frames[at + 13]!)) / (1 + Math.abs(second))
        if (softClip && Math.abs(wet) > .75) wet = Math.sign(wet) * (.75 + .25 * Math.tanh(4 * (Math.abs(wet) - .75)))
        // DAT replaces the analog signal after all head, flange and valve
        // processing. It crossfades clocks internally, including its aligned
        // dry history. A format edit must never expose the hidden analog leg.
        if (digitalMix && dat) {
          const pcm = trim * digitalOut
          wet = digitalMix === 1 ? pcm : wet + digitalMix * (pcm - wet)
          if (trace && !rightEar) {
            original![p] = dry
            trace[2 * j] = dat.dry(original!, p, mask)
            trace[2 * j + 1] = pcm
          }
        }
        frames[at + (rightEar ? 16 : 15)] = wet
        if (!insert) {
          output[j] = fade * wet
          continue
        }
        // Blend against a copy with the same nominal delay, then subtract
        // the exact input still wired to Output EQ. Bypass needs no worklet.
        original![p] = dry
        // In insert mode, match the nominal transport and filter delays on
        // the dry copy. Subtract the input that is already on the output bus.
        let aligned = read(original!, p, center + offset + fixed)
        if (digitalMix && dat) aligned += digitalMix * (dat.dry(original!, p, mask) - aligned)
        output[j] = fade * (aligned + blend * (wet - aligned) - dry)
      }
      if (!digitalMix && !digitalTarget) dat?.clear()
      if (!cassette && wasCassette) {
        encode!.clear()
        decode!.clear()
      }
      held.mag = mag
      held.low = low
      held.high = high
      held.head1 = head1
      held.head2 = head2
      held.gap1 = gap1
      held.gap2 = gap2
      held.valveDC = valveDC
      held.outputDC = outputDC
      held.lowNoise = lowNoise
      held.smoothNoise = smoothNoise
      held.oxide = oxide
      held.activity = activity
      held.random = x
    }
    function clear() {
      dat?.clear()
      encode?.clear()
      decode?.clear()
      digitalMix = cassette = -1
      connected = false
      fresh = true
      converter?.clear()
      extra?.clear()
      head?.clear()
      stage?.clear()
      roughness = skew = 0
      up.fill(0)
      even.fill(0)
      odd.fill(0)
      tape.fill(0)
      original?.fill(0)
      held.mag = held.low = held.high = held.head1 = held.head2 = held.gap1 = held.gap2 = 0
      held.valveDC = held.outputDC = held.lowNoise = held.smoothNoise = held.oxide = held.activity = 0
    }
    return { process, clear, stage, inputValve, outputValve, faults: () => inputValve.meter.faults + outputValve.meter.faults }
  }

  function read(tape: Float32Array, p: number, distance: number) {
    const whole = Math.floor(distance), f = distance - whole, k = p - whole
    const a = tape[(k + 1) & mask]!, b = tape[k & mask]!
    const c = tape[(k - 1) & mask]!, d = tape[(k - 2) & mask]!
    // Cubic interpolation through the two nearest samples and their neighbors.
    return b + 0.5 * f * (c - a + f * (2*a - 5*b + 4*c - d + f * (3*(b - c) + d - a)))
  }

  // Turn the dials into filter settings, then move every smoothed value and
  // the motor through the block, one frame at a time.
  function advance(s: TapeFrame, length: number) {
    let { ips, bias, wow, flutter, warble, wowPhase, flutterPhase, drift, slip, slipStart, slipEnd, slipRate, delay, lag } = motor
    let { fade, blend, trim, pre, post, flux, memory, bump, hiss, wear, patch, dropout, remaining } = level
    const track = first ? 1 : -Math.expm1(-length / (rate * 0.038))
    ips += track * (s.Speed - ips)
    bias += track * (s.Bias / 100 - bias)
    // While fading out keep the old group delay. Changing the FIR
    // before reaching the wire would drop 16 samples in mid waveform.
    if (!changing && machine !== 6) {
      lift = s.MediumOff >= .5
      physical = !lift && s.Profile >= .5 && !!geometry
      reference = physical && s.Profile >= 1.5
    }
    // A record gain or emphasis that went back to zero leaves after its glide.
    electronics = physical || !!(s.Record || s.Headroom || s.Emphasis) || choices.some(key => choice[key]) ||
      electronics && !!left.stage?.moving
    if (physical) geometry!.tune(ips, s.ReadGap, s.Spacing, s.Thickness, s.Width, s.Azimuth, reference)
    flange?.set(s.Flange, s.Pressure, s.Range, s.Sweep, s.Invert, s.Throw)
    // Four doublings take 1.875 to 30 inches per second, evenly spaced on this scale.
    const speed = Math.log2(ips / 1.875) / 4
    const hz = (29 + 88 * (ips / 30) ** 0.88) * profile.bump
    const cutoff = Math.min(0.46 * rate, (4700 + 16000 * speed ** 1.26) * 2 ** (-0.36 * bias) * profile.gap)
    tone.bass = Math.tan(pi * hz / (factor * rate))
    tone.bassNorm = 1 / (1 + tone.bass * (1.15 + tone.bass))
    tone.air = Math.tan(pi * cutoff / (factor * rate))
    tone.airNorm = 1 / (1 + tone.air * (1.48 + tone.air))
    tone.noiseLow = pole(cutoff * 0.86)
    tone.shelf = s.RecEQ >= .5 || reference || lift ? 0 : (1.25 - 0.62 * speed) * profile.emphasis
    tone.record = pole(2900 + speed * 2400)
    // Inverse of the discrete recording shelf at normal bias.
    tone.replay = tone.record / (1 + tone.shelf * (1 - tone.record))
    tone.undo = (1 - tone.shelf * bias * 0.29) / (1 + tone.shelf)
    const drive = s.Saturation / 100
    const gainIn = (gain(s.TubePre) - 1) * 0.76, gainOut = (gain(s.TubePost) - 1) * 0.76
    const compress = drive * (0.75 + 11 * drive) * (1 - 0.16 * bias) * profile.flux
    const residual = drive * 0.19 * (1 - 0.65 * bias) * profile.remanence
    const gainLow = gain(s.Bump) - 1, gainTape = gain(s.Trim - (machine !== 6 && s.Makeup >= .5 ? s.Record : 0))
    // Keep the reference noise floor fixed in VU as the meter moves.
    const calibration = reference ? gain(s.Reference + 18) * 320 / s.Flux : 1
    const noiseGain = calibration * 0.037 * (s.Hiss / 100) ** 2.5 * Math.sqrt(rate / 48000 * (factor / 2))
    const slow = 0.0029 * ((lift ? 0 : s.Wow) / 100) ** 1.6 * profile.motion
    const fast = 0.00019 * ((lift ? 0 : s.Flutter) / 100) ** 1.5 * profile.motion
    const wander = 0.005 * ((lift ? 0 : s.Warble) / 100) ** 1.55 * profile.motion
    const worn = (lift ? 0 : s.Wear) / 100
    const wowStep = (2 * pi * (0.38 + speed * 0.57)) / rate
    const flutterStep = (2 * pi * (5.2 + speed * 5.7)) / rate
    const on = s.Mix > 0 ? 1 : 0
    const fraction = s.Mix / 100
    if (first) {
      pre = gainIn
      post = gainOut
      flux = compress
      memory = residual
      bump = gainLow
      trim = gainTape
      hiss = noiseGain
      wow = slow
      flutter = fast
      warble = wander
      wear = worn
      blend = fraction
      delay = rate * (wow + flutter + warble)
      if (engaged) fade = on
      first = false
    }
    if (entering) {
      entering = false
      // The longest filter bank has 65 frames, the head 16, the finer coating 4 and the interpolation 2.
      // The motor moves around a mean delay, by at most as much again. A flange can add 20 ms.
      filling = Math.ceil(87 + rate * (2 * (wow + flutter + warble) + (flange?.active ? .02 : 0)))
    }
    if (shared.length < length * lanes) shared = new Float64Array(length * lanes)
    const frames = shared
    for (let i = 0, at = 0; i < length; i++, at += lanes) {
      const waiting = filling > 0
      if (waiting) filling--
      else fade += smooth * (on - fade)
      if (!on && fade < 1e-6) fade = 0
      if (on) blend += smooth * (fraction - blend)
      trim += smooth * (gainTape - trim)
      pre += smooth * (gainIn - pre)
      post += smooth * (gainOut - post)
      flux += smooth * (compress - flux)
      memory += smooth * (residual - memory)
      bump += smooth * (gainLow - bump)
      hiss += smooth * (noiseGain - hiss)
      wear += smooth * (worn - wear)
      if (--remaining <= 0) {
        dropout = dropout ? 0 : 0.64 + 0.35 * wearNoise()
        remaining = rate * (dropout ? 0.049 + 0.034 * wearNoise() : (0.45 + 0.34 * wearNoise()) / (0.36 + wear))
      }
      patch += smooth * (dropout * wear - patch)
      wow += glide * (slow - wow)
      flutter += glide * (fast - flutter)
      warble += glide * (wander - warble)
      wowPhase += wowStep
      flutterPhase += flutterStep
      drift += 1.13 / rate
      slip += slipRate / rate
      if (slip >= 1) {
        slip -= 1
        slipStart = slipEnd
        slipEnd = motionNoise()
        slipRate = 3.7 + 2.1 * motionNoise()
      }
      const bend = slipStart + (slipEnd - slipStart) * slip * slip * (3 - 2 * slip)
      const wheel = Math.sin(wowPhase + 0.3 * Math.sin(drift))
      const roller = Math.sin(flutterPhase + 0.85 * Math.sin(2.39 * wowPhase))
      const center = rate * (wow + flutter + warble)
      const next = center + rate * (wow * wheel + flutter * roller + warble * bend)
      // Lag is the change in delay per frame. Holding it at 1 would reread
      // the same sample indefinitely. Bound the pitch swing on a sudden edit.
      lag = Math.max(-0.09, Math.min(0.09, next - delay))
      delay += lag
      frames[at] = pre
      frames[at + 1] = post
      frames[at + 2] = flux
      frames[at + 3] = memory
      frames[at + 4] = bump
      frames[at + 5] = hiss
      frames[at + 6] = patch
      frames[at + 7] = trim
      frames[at + 8] = blend
      if (!waiting) transition = Math.max(0, Math.min(1, transition + (changing ? -change : change)))
      frames[at + 9] = fade * transition
      if (flange?.active) flange.advance(frames, at + 12)
      else frames[at + 12] = frames[at + 14] = 0
      frames[at + 10] = delay
      frames[at + 11] = center
    }
    motor.ips = ips
    motor.bias = bias
    motor.wow = wow
    motor.flutter = flutter
    motor.warble = warble
    motor.wowPhase = wowPhase
    motor.flutterPhase = flutterPhase
    motor.drift = drift
    motor.slip = slip
    motor.slipStart = slipStart
    motor.slipEnd = slipEnd
    motor.slipRate = slipRate
    motor.delay = delay
    motor.lag = lag
    level.fade = fade
    level.blend = blend
    level.trim = trim
    level.pre = pre
    level.post = post
    level.flux = flux
    level.memory = memory
    level.bump = bump
    level.hiss = hiss
    level.wear = wear
    level.patch = patch
    level.dropout = dropout
    level.remaining = remaining
  }

  // Allocate all histories at construction. No FIR design, channel
  // creation or worklet replacement when changing quality during play.
  function pair(n: number) {
    const bank = n === 2 ? undefined : parts!.resampler(n)
    return { left: channel(0x6ac55493, false, n, bank), right: channel(0x11662ba7, true, n, bank) }
  }
  const multiple = (quality: number) => quality >= 1.5 ? 8 : quality >= .5 ? 4 : 2
  // A plot creates a fresh deck for each test tone. Reserving only the
  // required bank saves two sets of histories and their filter design.
  // Live processors still allocate everything ahead of their first block.
  const locked = !parts ? 2 : options.fixedQuality === undefined ? 0 : multiple(options.fixedQuality)
  const initial = pair(locked || 2)
  const studio = locked ? initial : pair(4)
  const mastering = locked ? initial : pair(8)
  let { left, right } = initial
  const panel = new Float32Array(8)
  const meter: TapeMeter = {
    inputL: 0, inputR: 0, outputL: 0, outputR: 0, peakL: 0, peakR: 0, cents: 0,
    get winding() { return shell?.winding },
    get valves() {
      if (first || machine >= 6 || !(left.inputValve.active || left.outputValve.active)) return undefined
      left.inputValve.probe(right.inputValve.meter, panel)
      return left.outputValve.probe(right.outputValve.meter, panel, 4)
    },
  }
  function reel(s: TapeFrame,l:Float32Array,r:Float32Array,outL:Float32Array,outR:Float32Array,resuming:boolean) {
    profile = profiles[machine] ?? profiles[0]!
    const wanted = locked || multiple(s.Quality)
    // Never run two high-rate DSP paths during a quality change.
    // A second request can reverse the fade before we reach bypass.
    const lifted = s.MediumOff >= .5
    const head = !lifted && s.Profile >= .5 && !!geometry
    // Quality, geometry and alignment belong to the analog path. Keep DAT
    // uninterrupted even when those controls are automated in the background.
    changing = machine !== 6 && (wanted !== factor || lift !== lifted || head !== physical || reference !== (head && s.Profile >= 1.5) ||
      !!parts && switched(s))
    // The noise reduction of the 424 steps aside for any decoder but Off, so keep the number itself.
    if (machine !== 6 && !changing) for (const key of choices) choice[key] = Math.round(s[key] || 0)
    // A cassette parks the valves and coating too, even if the reel
    // comes back at the same quality and head geometry.
    const starting = resuming || inLoop && first || changing && (first || !transition)
    if (starting && changing) {
      factor = wanted
      const next = factor === 8 ? mastering : factor === 4 ? studio : initial
      left = next.left
      right = next.right
      left.clear()
      right.clear()
      electronics = false
      for (const key of choices) choice[key] = Math.round(s[key] || 0)
      // After a cassette the reel starts anew, and its fade has to wait for the delay as well.
      entering ||= !first
      changing = false
    }
    const opening = first || starting
    advance(s, l.length)
    left.process(s, l, outL, starting)
    right.process(s, r, outR, starting)
    // Bleed belongs to the wet side only. Crossfeeding the worklet
    // correction would also leak its negative copy of the dry signal.
    if (differential) {
      // A new filter bank, a lifted head or DAT must not replay a previous side signal.
      if (starting || machine === 6 || lift) sideState = sideDepth = 0
      if (machine !== 6 && !lift && (s.Leak > 0 || sideDepth > 0)) {
        const goal = s.Leak > 0 ? .00125 * Math.min(100, s.Leak) : 0
        let state = sideState, depth = sideDepth
        for (let i = 0, at = 0; i < l.length; i++, at += lanes) {
          depth += Math.max(-leakStep, Math.min(leakStep, goal - depth))
          if (!depth) {
            state = 0
            break
          }
          const wetL = shared[at + 15]!, wetR = shared[at + 16]!
          // Trapezoidal high-pass on L-R. Bound the transfer, preserving
          // the sum even when one of the wet channels reaches full scale.
          const high = sideScale * (wetL - wetR - state)
          state += sideStep * high
          const bound = Math.max(1, Math.abs(wetL), Math.abs(wetR))
          const transfer = Math.max(wetL - bound, -bound - wetR,
            Math.min(high * depth, wetL + bound, bound - wetR))
          const amount = transfer * shared[at + 9]! * (insert ? shared[at + 8]! : 1)
          outL[i]! -= amount
          outR[i]! += amount
        }
        sideState = state
        sideDepth = depth
      }
    } else if (machine !== 6 && !lift && (s.Leak > 0 || sideDepth > 0)) {
      const goal = .001 * s.Leak
      if (opening) sideDepth = goal
      for (let i = 0, at = 0; i < l.length; i++, at += lanes) {
        const rest = goal - sideDepth
        sideDepth = Math.abs(rest) <= leakStep ? goal : sideDepth + Math.sign(rest) * leakStep
        bleedL += bleedPole * (shared[at + 15]! - bleedL)
        bleedR += bleedPole * (shared[at + 16]! - bleedR)
        const mix = sideDepth * shared[at + 9]! * (insert ? shared[at + 8]! : 1)
        outL[i]! += mix * bleedR
        outR[i]! += mix * bleedL
      }
    } else bleedL = bleedR = sideDepth = 0
    pos = (pos + l.length) & mask
  }

  // Keep one pair of wrap rings for the lifetime of a deck that uses
  // cassette. A replacement kernel tracks its own valid range from zero.
  function prepareShell(service: typeof tapeParts) {
    const model = service.cassetteModel()
    model.curves()
    const size = Math.ceil(rate * 6.61) + 2
    const print: [Float32Array, Float32Array] = [new Float32Array(size), new Float32Array(size)]
    return { model, print }
  }
  let prepared = parts && options.prepareCassette ? prepareShell(parts) : undefined
  let shell: ReturnType<typeof cassetteKernel> | undefined
  let standby: ReturnType<typeof cassetteKernel> | undefined
  // Preparation is a hint. AudioParams still decide the activation frame.
  // The standby borrows the rings, but cannot write them until it takes over.
  function primeCassette(mastering: boolean) {
    if (!parts || shell?.mastering === mastering || standby?.mastering === mastering) return
    prepared ??= prepareShell(parts)
    const { model, print } = prepared
    standby = parts.cassetteKernel(rate, model, insert, stripSeed, mastering, trace, cassetteModules, print)
  }
  let lastL=0,lastR=0,fromL=0,fromR=0,cross=0
  function process(s:TapeFrame,l:Float32Array,r:Float32Array,outL:Float32Array,outR:Float32Array) {
    machine=parts?Math.round(s.Machine??0):0
    let { inputL, inputR, outputL, outputR, peakL, peakR } = meter
    for (let i = 0; i < l.length; i++) {
      const a = sample(l[i]!), b = sample(r[i]!)
      inputL += vu * (a * a - inputL)
      inputR += vu * (b * b - inputR)
    }
    // The echo recorder never creates a cassette. Switching formats clears
    // the old history so a previous recording cannot bleed into the next.
    if(parts && machine>=7 && machine<=12){
      const mastering=s.ShellRate>=.5
      if(!shell || shell.mastering!==mastering) {
        // Direct renders and an edit that beats its message use the same factory.
        primeCassette(mastering)
        const next = standby!
        // Monitoring Source bypasses the magnet. Keep the existing delay and
        // any format fade in progress when only the magnetic rate changes.
        const continuous = Math.round(s.ShellMonitor) === 2 && shell?.passSource(next.receiveSource)
        if (!continuous && (shell || !first)) {
          cross = 1
          next.enter()
        } else if (engaged && s.Mix > 0) next.engage()
        shell = next
        standby = undefined
      }
      shell.process(s,l,r,outL,outR)
    }else{
      const resuming = !!shell
      if(shell) {
        shell=undefined
        left.clear()
        right.clear()
        first=true
        level.fade=sideDepth=sideState=bleedL=bleedR=0
        cross=1
        entering=true
      }
      reel(s,l,r,outL,outR,resuming)
    }
    engaged = false
    if(cross===1){fromL=lastL;fromR=lastR}
    for(let i=0;cross>0 && i<l.length;i++){
      outL[i]!+=cross*(fromL-outL[i]!)
      outR[i]!+=cross*(fromR-outR[i]!)
      cross=Math.max(0,cross-recorderStep)
    }
    if(l.length){lastL=outL[l.length-1]!;lastR=outR[l.length-1]!}
    for (let i = 0; i < l.length; i++) {
      const u = insert ? sample(l[i]!) + outL[i]! : outL[i]!, v = insert ? sample(r[i]!) + outR[i]! : outR[i]!
      outputL += vu * (u * u - outputL)
      outputR += vu * (v * v - outputR)
      peakL = Math.max(hold * peakL, Math.abs(u))
      peakR = Math.max(hold * peakR, Math.abs(v))
    }
    meter.inputL = inputL
    meter.inputR = inputR
    meter.outputL = outputL
    meter.outputR = outputR
    meter.peakL = peakL
    meter.peakR = peakR
    // The read position is n − delay[n], so the playback rate is 1 − lag.
    meter.cents = machine === 6 ? 0 : 1200 * Math.log2(Math.max(.01,1 - (shell?.lag ?? motor.lag)))
  }
  // Only the stationary heads in a tape delay can park during playback.
  // They have no independent drift, dropouts, wear, hiss or trim automation.
  function park() {
    if (!inLoop) return
    pos = 0
    first = true
    left.clear()
    right.clear()
    meter.inputL = meter.inputR = meter.outputL = meter.outputR = meter.peakL = meter.peakR = 0
  }
  return { process, meter, park, primeCassette, get faults() { return left.faults() + right.faults() } }
}
