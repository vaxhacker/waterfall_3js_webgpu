import { gainWindow } from '@waterfallsim/studio/audio/gain-window'
import { createLimiterProgram } from '@waterfallsim/studio/audio/limiter-program'
import { studioCatch } from '@waterfallsim/studio/audio/studio-catch'
import { guardKnee, outputGuardCurve } from '@waterfallsim/studio/audio/output-guard'
import { peakInterpolator, type PeakFactor } from '@waterfallsim/studio/audio/true-peak'

export const limiterAlgorithms = ['Classic', 'Adaptive', 'Punch', 'Studio'] as const
export interface PeakSettings {
  /** Studio takes the cut of its main attack off what the catch still has to do.
   * Otherwise a held peak is cut by both. */
  countMainCut?: boolean
  /** Let the program envelope recover sooner in a quiet stereo gap. */
  recoverInGaps?: boolean
  gainDb: number
  ceilingDb: number
  kneeDb: number
  releaseMs: number
  holdMs: number
  algorithm: typeof limiterAlgorithms[number]
  factor: PeakFactor
  bypass: boolean
  recoveryMs?: number
  levelDb?: number
  attackMs?: number
  link?: number
  order?: number
  enhance?: number
  masking?: number
  safe?: boolean
  transient?: number
  trimDb?: number
  match?: boolean
  meterFactor?: PeakFactor
  pre?: boolean
}

/** The display and the real-time gain computer use the same transfer.
 * The allowance is extra headroom for peaks between the measured phases.
 * Different reconstruction filters can still produce different peaks. */
export function peakCurve() {
  const db = Math.LN10 / 20
  let knee = 0, edge = 1, margin = 1, reserve = 0
  function configure(kneeDb: number, factor: PeakFactor, ahead = 32, afterCatch = false) {
    knee = kneeDb * db
    edge = Math.exp(-knee / 2)
    reserve = factor === 1 ? 0 : factor === 2 ? 2 : factor === 4 ? .6 : .18
    // A 64-tap estimate needs 32 future samples. With a shorter delay
    // keep extra room for the high frequencies the shorter FIR rolls off.
    // After transient shaping, a clipped edge can excite both the short
    // filter and the between-phase error. Budget both when the catch
    // leaves fewer than 32 frames for final reconstruction.
    if (factor > 1) {
      const missing = Math.max(0, 32 - ahead)
      reserve = afterCatch ? reserve + .1 * missing : Math.max(reserve, .18 + .08 * missing)
    }
    margin = Math.exp(-db * reserve)
  }
  function gain(peak: number, ceiling: number) {
    const roof = ceiling * margin
    // The quadratic in log gain meets unity and the hard ceiling
    // tangentially. Outside the knee no logarithm is needed.
    if (knee > 0 && peak > roof * edge && peak * edge < roof) {
      const over = Math.log(peak / roof) + .5 * knee
      return Math.exp(-over * over / (2 * knee))
    }
    return peak > roof ? roof / peak : 1
  }
  return { configure, gain, get reserveDb() { return reserve } }
}

export function limiterReadings() {
  return {
    input: 0, left: 0, right: 0, reduction: 0, factor: 1, meterFactor: 1,
    guardLeft: 0, guardRight: 0, levelDb: 0, mainDb: 0, catchLDb: 0, catchRDb: 0,
    correctionDb: 0, enhancementDb: 0, exposureDb: -120, rmsL: 0, rmsR: 0,
  }
}

export const limiterParts = {
  interpolate: peakInterpolator, curve: peakCurve, window: gainWindow, program: createLimiterProgram,
  catch: studioCatch, readings: limiterReadings, guard: outputGuardCurve, knee: guardKnee,
}

// Both paths finish on the same frame. Keep
// every channel, history and filter alive through parameter changes.
// A 13 ms hold spans half a cycle at 40 Hz and keeps bass from buzzing.
//
// Return both finished samples. A single Clean board can put five +24 dB
// bells on one note. With trim, a quarter-scale input can arrive here at
// a million. The spacing of adjacent Floats there is .0625. A correction
// on a parallel dry wire loses a whole −36 dBFS note (.01585) in rounding.
export function createPeakLimiter(
  rate: number, immediate = true, seconds = .0015, parts = limiterParts, peakModule?: WebAssembly.Module,
) {
  const bank = parts.interpolate(), curve = parts.curve()
  const readL = bank.channel(), readR = bank.channel()
  const db = Math.LN10 / 20
  const slew = -Math.expm1(-1 / (0.008 * rate))
  const fall = Math.exp(-1 / (0.28 * rate))
  const ahead = Math.round(seconds * rate)
  // A short meter filter rolls off close to Nyquist. Also inspect a longer
  // reconstruction while there is time to act on its central interval.
  // No future sample is borrowed and neither filter touches the audio.
  const long = ahead > 12 ? parts.interpolate(Math.min(64, 2 * ahead)) : undefined
  const maxHold = Math.round(.05 * rate)
  const size = 2 ** Math.ceil(Math.log2(ahead + maxHold + 2)), mask = size - 1
  // Keep the drive in doubles. A valid Float32 input can exceed the range
  // of that format once the input gain is applied, before attenuation.
  const delayL = new Float64Array(size), delayR = new Float64Array(size)
  const { minimum, attack } = parts.window(ahead, maxHold)
  // Where time allows, reach full attenuation six samples before the
  // interpolated peak. At 8 kHz all 12 frames go to reconstruction.
  const support = (long ?? bank).taps / 2 + 6
  const classic = attack(ahead), precise = attack(Math.max(0, ahead - support))
  const meter = parts.readings()
  const program = parts.program(rate)
  const catchL = parts.catch(rate, ahead, parts), catchR = parts.catch(rate, ahead, parts)
  const stage = {
    levelDb: 0, attackMs: 2, releaseMs: 120, kneeDb: 0, link: .8, order: 2,
    enhance: 0, masking: .75, safe: true,
  }
  // The blend travels with the input. A hot switch can start a cold path
  // without fading any of its initially empty delay into the live signal.
  const morph = new Float64Array(size)
  let studio = 0, started = false, trim = 1, switched = 0
  let leftCut = 0, rightCut = 0, extra = 0
  const inputMeterL = bank.channel(), inputMeterR = bank.channel()
  const postL = bank.channel(), postR = bank.channel()
  // A meter can reuse an earlier peak only while the last taps match.
  // Fill each history independently so a change can diverge on the next frame.
  let inputAligned = 0, guardAligned = 0
  const table = parts.guard(parts.knee)
  // Mirror the fixed Web Audio WaveShaper for the post-guard readout.
  // Never apply this table a second time to the actual output.
  function guard(x: number) {
    if (Math.abs(x) <= parts.knee) return x
    const index = (Math.min(1, Math.abs(x)) + 1) * 2048
    const at = Math.min(4095, Math.floor(index))
    return Math.sign(x) * (table[at]! + (index - at) * (table[at + 1]! - table[at]!))
  }
  const rms = -Math.expm1(-1 / (.6 * rate))
  let powerL = 0, powerR = 0, pre = false
  const dbCut = (cut: number) => -Math.log(Math.max(1e-8, 1 - cut)) / db
  const integrate = -Math.expm1(-1 / (.06 * rate))
  const step = 1 / Math.max(1, ahead)
  let density = 0, focus = 0
  let gain = 1, ceiling = 1, recovered = 1, blend = 0, reduction = 0
  let frame = 0
  // The general limiter can be created without a module. Passing one
  // commits this instance to the two linked SIMD FIRs for its lifetime.
  // Gain, lookahead and meters use their usual code in both configurations.
  function makeDetector() {
    if (peakModule === undefined) return
    if (bank.taps !== 24 || long?.taps !== 64 || size < 64)
      throw Error('SIMD limiter requires the 24 and 64 tap filters.')
    const { memory, run } = new WebAssembly.Instance(peakModule).exports
    if (!(memory instanceof WebAssembly.Memory) || memory.buffer.byteLength !== 65536 ||
      typeof run !== 'function' || run.length !== 1)
      throw Error('Invalid SIMD limiter module.')
    // Byte offsets match tools/peak-wasm/generate.mjs. The two channels
    // share an interleaved plane and produce one linked peak per filter.
    const samples = new Float64Array(memory.buffer, 1024, 256)
    new Float64Array(memory.buffer, 4096, 72).set(bank.quarters)
    new Float64Array(memory.buffer, 5120, 192).set(long.quarters)
    const peaks = new Float64Array(memory.buffer, 8192, 128)
    const guards = new Float64Array(memory.buffer, 9216, 128)
    return { samples, run, peaks, guards }
  }
  const detector = makeDetector()
  // Allocate only the detectors this instance actually runs. The meter
  // and protection filters have separate histories.
  const inputL = detector ? undefined : bank.channel(), inputR = detector ? undefined : bank.channel()
  const guardL = detector ? undefined : long?.channel(), guardR = detector ? undefined : long?.channel()
  let fault: Error | undefined
  function process(
    s: PeakSettings, left: Float32Array, right: Float32Array,
    outputL: Float32Array, outputR: Float32Array,
  ) {
    if (fault) throw fault
    if (detector && (s.algorithm === 'Studio' || s.factor !== 4 || left.length > 128 ||
      left.length !== right.length || outputL.length < left.length || outputR.length < right.length))
      throw Error('SIMD limiter requires linked 4× stereo blocks of up to 128 frames.')
    const target = Math.exp(s.gainDb * db)
    const output = Math.exp(((s.trimDb ?? 0) - (s.match ? s.gainDb : 0)) * db)
    const limit = Math.exp(s.ceilingDb * db)
    const selected = +(s.algorithm === 'Studio')
    const mode = s.transient ?? 2
    const recon = s.meterFactor ?? s.factor
    if (selected || started) {
      started = true
      stage.levelDb = s.levelDb ?? 0
      stage.attackMs = s.attackMs ?? 2
      stage.releaseMs = s.releaseMs
      stage.kneeDb = s.kneeDb
      stage.link = s.link ?? .8
      stage.order = s.order ?? 2
      stage.enhance = s.enhance ?? 0
      stage.masking = s.masking ?? .75
      stage.safe = s.safe ?? true
      program.configure(stage, s.recoverInGaps)
      const quality = !selected && !studio && frame >= switched ? 1 : s.factor
      catchL.configure(quality, s.recoveryMs ?? 3)
      catchR.configure(quality, s.recoveryMs ?? 3)
    }
    const release = -Math.expm1(-1000 / (s.releaseMs * rate))
    const on = s.bypass ? 0 : 1
    const hold = Math.min(maxHold, Math.max(0, Math.round(.001 * s.holdMs * rate)))
    const factor = s.factor
    const oversampled = factor > 1 ? 1 : 0
    meter.factor = factor
    if (pre !== !!s.pre) {
      pre = !!s.pre
      meter.input = 0
    }
    if (meter.meterFactor !== recon) {
      meter.meterFactor = recon
      meter.guardLeft = meter.guardRight = 0
      meter.input = meter.left = meter.right = 0
    }
    curve.configure(s.kneeDb, factor, ahead)
    const quick = -Math.expm1(-3000 / (s.releaseMs * rate))
    const slow = -Math.expm1(-500 / (s.releaseMs * rate))
    if (immediate) {
      studio = selected
      trim = output
      focus = oversampled
      blend = on
      gain = target
      ceiling = limit
      immediate = false
    }
    // At 1× a peak is just the sample magnitude. Only the last full delay
    // can be read after a quality change at the next block boundary.
    // The two linked detectors warm together for the longer filter.
    const meterStart = recon === 1 ? left.length - bank.taps : 0
    const detectorStart = factor === 1 ? left.length - (long ?? bank).taps : 0
    if (detector) {
      // Preview the same slew without committing any limiter state.
      const { samples, peaks, guards } = detector
      let drive = gain
      for (let i = 0; i < left.length; i++) {
        drive += (target - drive) * slew
        const l = left[i]!, r = right[i]!
        // A short write must not reuse a perfectly finite peak from the last call.
        peaks[i] = guards[i] = NaN
        samples[2 * i] = drive * (Number.isFinite(l) ? l : 0)
        samples[2 * i + 1] = drive * (Number.isFinite(r) ? r : 0)
      }
      try {
        detector.run(left.length)
        // Both FIRs include the undelayed pair. Validate the entire block
        // before advancing either the gain computer or the meter.
        for (let i = 0; i < left.length; i++) {
          const peak = peaks[i]!, guard = guards[i]!
          const floor = Math.max(Math.abs(samples[2 * i]!), Math.abs(samples[2 * i + 1]!))
          if (!Number.isFinite(peak) || !Number.isFinite(guard) || peak < floor || guard < floor)
            throw Error('Invalid or incomplete peaks.')
        }
      } catch (cause) {
        // A trap may already have advanced private history. Only a new
        // instance can be trusted. Never replay this block on a second DSP.
        fault = new Error('SIMD limiter stopped. ' + String(cause), { cause })
        throw fault
      }
    }
    const linked = detector
    for (let i = 0; i < left.length; i++, frame++) {
      gain += (target - gain) * slew
      ceiling += (limit - ceiling) * slew
      trim += (output - trim) * slew
      // Reserve space when matching negative input gain. Negative trim
      // only lowers the result. The working ceiling can never increase.
      const roof = ceiling / Math.max(1, trim)
      blend += (on - blend) * slew
      if (Math.abs(on - blend) < 1e-6) blend = on
      // One broken source mustn't wedge the linked detector or either
      // peak hold for every scene that follows. Keep the good ear.
      const a = left[i] ?? 0, b = right[i] ?? a
      const l = Number.isFinite(a) ? a : 0, r = Number.isFinite(b) ? b : 0
      const drivenL = gain * l, drivenR = gain * r
      // During a settled Studio pass keep the linked detector's history
      // current, but spend its phase convolutions only during a transition.
      // A change back to linked has a full lookahead to prepare the result.
      const linkedFactor = selected && studio === 1 && frame >= switched ? 1 : factor
      const peak = linked ? linked.peaks[i]!
        : i < detectorStart ? Math.max(Math.abs(drivenL), Math.abs(drivenR))
        : Math.max(inputL!(drivenL, linkedFactor), inputR!(drivenR, linkedFactor))
      const protection = linked ? Math.max(peak, linked.guards[i]!) : i >= detectorStart && guardL && guardR
        ? Math.max(peak, guardL(drivenL, linkedFactor), guardR(drivenR, linkedFactor)) : peak
      const want = curve.gain(protection, roof)
      const lowest = minimum(want, hold)
      // Track overload independently of Hold, even in Classic. Adaptive
      // opens quickly after an isolated strike and gently after a loud bed.
      // Punch restores the first part of a deep cut quickly, then coasts
      // back to unity. No algorithm can release through the held ceiling.
      density += ((want < 1 ? 1 : 0) - density) * integrate
      let speed = release
      if (s.algorithm === 'Adaptive') speed = quick + (slow - quick) * Math.min(1, 4 * density)
      if (s.algorithm === 'Punch') speed = slow + (quick - slow) * (1 - recovered)
      recovered = Math.min(lowest, recovered + (lowest - recovered) * speed)
      if (recovered > 0.9999999) recovered = lowest
      // Every gain in this average already knows about the sample it is for.
      const normal = classic(recovered), fast = precise(recovered)
      // Crossfade only the envelopes. Rebuilding or moving the delay on
      // a live quality edit would skip samples or double a transient.
      if (focus !== oversampled) focus += Math.max(-step, Math.min(step, oversampled - focus))
      const attenuation = (1 - focus) * normal + focus * fast
      delayL[frame & mask] = drivenL
      delayR[frame & mask] = drivenR
      const read = (frame - ahead) & mask
      let outL = attenuation * delayL[read]!, outR = attenuation * delayR[read]!
      let cut = 1 - attenuation
      if (started) {
        if (studio !== selected) switched = frame + ahead + 1
        studio += Math.max(-step, Math.min(step, selected - studio))
        morph[frame & mask] = studio
        const mix = morph[read]!
        program.tick(drivenL, drivenR, roof)
        const a = catchL.tick(program.left, roof, mode, hold, s.countMainCut ? program.mainL : undefined, program.steadyL)
        const b = catchR.tick(program.right, roof, mode, hold, s.countMainCut ? program.mainR : undefined, program.steadyR)
        outL = outL * (1 - mix) + mix * a
        outR = outR * (1 - mix) + mix * b
        const gainL = delayL[read] ? Math.abs(a / delayL[read]!) : 1
        const gainR = delayR[read] ? Math.abs(b / delayR[read]!) : 1
        cut = cut * (1 - mix) + mix * (1 - Math.min(1, gainL, gainR))
        meter.levelDb = Math.max(program.levelDb, meter.levelDb * fall)
        meter.mainDb = Math.max(program.mainDb, meter.mainDb * fall)
        meter.enhancementDb = Math.max(program.enhancementDb, meter.enhancementDb * fall)
        meter.exposureDb = Math.max(program.exposureDb, meter.exposureDb - 36 / rate)
        leftCut = Math.max(1 - catchL.catchGain, leftCut * fall)
        rightCut = Math.max(1 - catchR.catchGain, rightCut * fall)
        extra = Math.max(1 - Math.min(catchL.correction, catchR.correction), extra * fall)
      }
      // Multiply each side of the fade first. Even within the worklet
      // dry + (wet − dry) can round to zero at full blend.
      // At 48 kHz with Peak guard (−6 dBFS), an impulse of 1 at frame
      // 127 gives silence there and +.501 at frame 199. Keep rendering
      // through the next block even if that block has no input.
      outputL[i] = (1 - blend) * l + blend * outL * trim
      outputR[i] = (1 - blend) * r + blend * outR * trim
      const x = outputL[i]!, y = outputR[i]!
      const gl = guard(x), gr = guard(y)
      if (i < meterStart) {
        meter.input = Math.max(Math.abs(pre ? l : drivenL), Math.abs(pre ? r : drivenR), meter.input * fall)
        meter.left = Math.max(Math.abs(x), meter.left * fall)
        meter.right = Math.max(Math.abs(y), meter.right * fall)
        meter.guardLeft = Math.max(Math.abs(gl), meter.guardLeft * fall)
        meter.guardRight = Math.max(Math.abs(gr), meter.guardRight * fall)
      } else {
        if (pre) inputAligned = frame + bank.taps
        const follow = frame >= inputAligned && linkedFactor === recon
        const measure = follow ? 1 : recon
        const inL = inputMeterL(pre ? l : drivenL, measure), inR = inputMeterR(pre ? r : drivenR, measure)
        meter.input = Math.max(follow ? peak : Math.max(inL, inR), meter.input * fall)
        const levelL = readL(x, recon), levelR = readR(y, recon)
        meter.left = Math.max(levelL, meter.left * fall)
        meter.right = Math.max(levelR, meter.right * fall)
        if (gl !== x || gr !== y) guardAligned = frame + bank.taps
        const linear = frame >= guardAligned
        const afterL = postL(gl, linear ? 1 : recon), afterR = postR(gr, linear ? 1 : recon)
        meter.guardLeft = Math.max(linear ? levelL : afterL, meter.guardLeft * fall)
        meter.guardRight = Math.max(linear ? levelR : afterR, meter.guardRight * fall)
      }
      powerL += (gl * gl - powerL) * rms
      powerR += (gr * gr - powerR) * rms
      reduction = Math.max(cut, reduction * fall)
    }
    meter.reduction = dbCut(reduction)
    meter.catchLDb = dbCut(leftCut)
    meter.catchRDb = dbCut(rightCut)
    meter.correctionDb = dbCut(extra)
    meter.rmsL = Math.sqrt(powerL)
    meter.rmsR = Math.sqrt(powerR)
  }
  return { process, meter, latencyFrames: ahead }
}
