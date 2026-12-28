import { glue, glueKeys, type GlueDesign } from './glue-design'
import { meterFeed } from './worklet-meter'

export interface GlueMeter {
  reduction: number
  match: number
  input: number
}

/** The complete stereo kernel is self-contained so the exact same code
 * runs in the worklet, the offline single-file build and the DSP tests. */
export function glueKernel(rate: number) {
  const db = Math.LN10 / 20
  // The remaining gap after n samples is exp(−n/(rate·ms/1000)) times the initial
  // gap. With a 10 ms attack, 6 dB of requested reduction reaches 6(1−1/e) ≈ 3.79
  // dB in 480 frames at 48 kHz. expm1 retains precision on small steps.
  const coefficient = (ms: number) => -Math.expm1(-1000 / (rate * ms))
  const smooth = coefficient(6)
  const peakFall = 1 - coefficient(12)
  const build = coefficient(185)
  const relax = coefficient(690)
  let lowL = 0, lowR = 0, peak = 0, reduction = 0, sustained = 0
  let dryPower = 0, wetPower = 0, matched = 0, blend = 0, trim = 1
  // Level-sensing and amplifier memory belong to this linked stereo pair.
  let meanSquare = 0, longRelease = 0, previousL = 0, previousR = 0
  let amp = 0, color = 0
  const switchStep = 1 / (.004 * rate)
  function transfer(x: number, id: number) {
    const u = x * color
    const bent = x / Math.sqrt(1 + u * u)
    if (id === 1) return bent
    if (id === 2) return bent * (1 - .28 * Math.abs(u) / (1 + Math.abs(u)))
    if (id === 3) return x / Math.sqrt(1 + .25 * u * u)
    // The asymmetry is bounded even when makeup drives the stage hard.
    if (id === 4) return bent * (1 + .19 * color * bent)
    if (id === 5) return Math.tanh(u) / color
    return bent * (1 + .32 * color * bent - .13 * (color * bent) ** 2)
  }
  let dcL = 0, dcR = 0
  const blockDC = coefficient(25)
  let range: number | undefined
  const meter: GlueMeter = { reduction: 0, match: 0, input: 0 }

  function process(
    s: GlueDesign,
    external: number,
    left: Float32Array,
    right: Float32Array,
    deltaL: Float32Array,
    deltaR: Float32Array,
    detectorL:Float32Array = left,
    detectorR:Float32Array = right,
  ) {
    const self = s.audioGlueSource === 0
    const mix = !(s.audioGlueBypass >= .5) && (self || external >= 0) ? s.audioGlueMix / 100 : 0
    const lowPass = -Math.expm1((-2 * Math.PI * s.audioGlueHPF) / rate)
    const circuit = Math.round(s.audioGlueMachine ?? 0)
    const rms = coefficient(circuit === 1 ? 7 : circuit === 2 ? 2 : circuit === 3 ? 12 : 4)
    const sense = circuit === 1 ? 1 : circuit === 2 ? .32 : circuit === 3 ? .7 : circuit === 5 ? .46 : circuit === 6 ? .18 : 0
    const attackMs = circuit === 4 ? Math.min(.8, Math.max(.02, s.audioGlueAttack * .2))
      : circuit === 6 ? .07 + s.audioGlueAttack * .48 : s.audioGlueAttack
    const attack = coefficient(attackMs)
    const memory = coefficient(1000)
    const drive = (s.audioGlueColor ?? 0) * .01 * (circuit === 6 ? 2.4 : circuit === 4 ? 1.7 : .95)
    const releasePeak = circuit === 4 || circuit === 6 ? 1 - coefficient(1.1) : peakFall
    const release = coefficient(s.audioGlueRelease)
    const fast = coefficient(0.28 * s.audioGlueRelease)
    const slow = coefficient(3 * s.audioGlueRelease)
    const auto = s.audioGlueAuto / 100
    const slope = 1 - 1 / s.audioGlueRatio
    const knee = s.audioGlueKnee * (circuit === 1 ? 1.6 : circuit === 2 ? .35 : circuit === 6 ? 1 / Math.sqrt(s.audioGlueRatio) : 1)
    const half = knee * 0.5
    const match = matched * (s.audioGlueMatch / 100)
    const makeup = Math.exp(db * (s.audioGlueMakeup + match))
    // The clamp below follows this limit at once, so a move of it has to glide.
    range ??= s.audioGlueRange
    let before = 0, after = 0
    for (let i = 0; i < left.length; i++) {
      const l = left[i]!, r = right[i]!
      // The filter only touches the detector. Link the two channels with
      // the louder instantaneous peak. Anti-phase material cannot vanish.
      const keyL = detectorL[i]!, keyR = detectorR[i]!
      lowL += lowPass * (keyL - lowL)
      lowR += lowPass * (keyR - lowR)
      const instant = self ? Math.max(Math.abs(lowPass ? keyL - lowL : keyL), Math.abs(lowPass ? keyR - lowR : keyR)) : Math.max(0, external)
      peak = self ? Math.max(peak * releasePeak, instant) : instant
      meanSquare += rms * (instant * instant - meanSquare)
      const detector = sense ? peak + sense * (Math.sqrt(meanSquare) - peak) : peak
      const over = Math.log(Math.max(1e-8, detector)) / db - s.audioGlueThreshold
      // For knee width W, (over + W/2)²/(2W) has slope 0 at −W/2 and 1 at +W/2. It
      // joins both lines smoothly. Right at threshold the excess is W/8, so an 8
      // dB knee at 4:1 already takes off .75 dB once settled. The outer cases also
      // handle W=0.
      const excess = over <= -half ? 0 : over >= half ? over : (over + half) ** 2 / (2 * knee)
      range += (s.audioGlueRange - range) * smooth
      // A feedback detector sees the already attenuated signal. Integrate
      // the error in dB so the equilibrium ratio still matches the dial.
      const feedback = self && circuit === 4
      const target = Math.min(range, feedback
        ? Math.max(0, (s.audioGlueRatio - 1) * (excess - reduction)) : slope * excess)
      // A brief drum strike sees the fast return. Sustained pressure
      // charges a second memory that gradually favours the slow return.
      const load = Math.min(1, target / 1.5)
      sustained += (load - sustained) * (load > sustained ? build : relax)
      let recovery = release + auto * (fast + (slow - fast) * sustained - release)
      let rise = attack
      if (circuit === 1) rise = Math.min(1, attack * (1 + Math.max(0, excess - reduction) * .19))
      if (circuit === 2) recovery = release * (1.7 - .9 * sustained)
      if (circuit === 3) rise = attack + (1 - attack) * Math.min(.3, Math.max(0, instant - detector) * .45)
      if (circuit === 5) {
        longRelease += (target - longRelease) * (target > longRelease ? build : memory)
        recovery = release + auto * (fast + (slow - fast) * Math.min(1, longRelease / Math.max(.1, reduction)) - release)
      }
      if (circuit === 6) recovery *= .65 + .75 * reduction / (reduction + 4)
      if (feedback) rise = Math.min(rise, 1 / s.audioGlueRatio)
      reduction += (target - reduction) * (target > reduction ? rise : recovery)
      reduction = Math.min(reduction, range)
      const compressed = Math.exp(-db * reduction)
      const energy = l * l + r * r
      before += energy
      trim += (makeup - trim) * smooth
      blend += (mix - blend) * smooth
      // The dry conductor remains connected through the final safety
      // limiter. Send only the difference, aligned to the same sample.
      if (amp !== circuit) {
        color = Math.max(0, color - switchStep * 2.4)
        if (!color) amp = circuit
      } else color += smooth * ((amp ? drive : 0) - color)
      if (color > 1e-5) {
        // Midpoint evaluation softens the high-order products of the
        // line amplifier. Keep the dry signal at its original sample.
        const a = l * compressed, b = r * compressed
        const x = (a + previousL) / 2, y = (b + previousR) / 2
        const u = .5 * (transfer(a, amp) + transfer(x, amp) + a - x)
        const v = .5 * (transfer(b, amp) + transfer(y, amp) + b - y)
        dcL += blockDC * (u - a - dcL)
        dcR += blockDC * (v - b - dcR)
        after += (u - dcL) ** 2 + (v - dcR) ** 2
        deltaL[i] = blend * ((u - dcL) * trim - l)
        deltaR[i] = blend * ((v - dcR) * trim - r)
      } else if (Math.abs(dcL) + Math.abs(dcR) > 1e-9) {
        // The color fade can finish well before the 25 ms DC blocker.
        // Continue its natural release until it is below the noise floor.
        dcL -= blockDC * dcL
        dcR -= blockDC * dcR
        const u = l * compressed - dcL, v = r * compressed - dcR
        after += u * u + v * v
        deltaL[i] = blend * (u * trim - l)
        deltaR[i] = blend * (v * trim - r)
      } else {
        dcL = dcR = 0
        after += energy * compressed * compressed
        const delta = blend * (compressed * trim - 1)
        deltaL[i] = l * delta
        deltaR[i] = r * delta
      }
      previousL = l * compressed
      previousR = r * compressed
    }
    const alpha = -Math.expm1(-left.length / rate)
    dryPower += (before / left.length - dryPower) * alpha
    wetPower += (after / left.length - wetPower) * alpha
    // These are mean squared amplitudes, so their ratio takes 10 log10. Measuring
    // before makeup keeps the correction from cancelling its own estimate.
    const correction = wetPower > 1e-9 ? 10 * Math.log10(dryPower / wetPower) : 0
    matched += (Math.max(0, Math.min(6, correction)) - matched) * -Math.expm1(-left.length / (0.18 * rate))
    meter.reduction = reduction
    meter.match = match
    meter.input = peak
  }
  return { process, meter }
}

// AudioWorkletGlobalScope has its own globals outside the main DOM lib.
declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, implementation: typeof AudioWorkletProcessor): void

type Descriptor = {
  name: string
  minValue: number
  maxValue: number
  defaultValue: number
  automationRate: 'k-rate'
}

function register(make: typeof glueKernel, feed: typeof meterFeed, name: string, descriptors: Descriptor[]) {
  class Glue extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return descriptors
    }
    private readonly dsp = make(sampleRate)
    private readonly settings = {} as GlueDesign
    private readonly meter: ReturnType<typeof feed>
    constructor(options?: { processorOptions?: { live: boolean } }) {
      super()
      this.meter = feed(this.port, sampleRate, 20, options?.processorOptions?.live)
    }
    process(input: Float32Array[][], output: Float32Array[][], params: Record<string, Float32Array>) {
      if (this.meter.closed) return false
      const l = input[0]?.[0], r = input[0]?.[1]
      if (!l) return true
      for (let i = 0; i < descriptors.length - 1; i++) {
        const key = descriptors[i]!.name as keyof GlueDesign
        this.settings[key] = params[key]![0]!
      }
      const key = input[1]
      this.dsp.process(this.settings, params.detector![0]!, l, r ?? l, output[0]![0]!, output[0]![1]!,
        key?.[0] ?? l, key?.[1] ?? key?.[0] ?? r ?? l)
      this.meter.update(l.length, this.dsp.meter)
      return true
    }
  }
  registerProcessor(name, Glue)
}

export const processorName = 'cascade-bus-glue'
export function processorSource() {
  const descriptors: Descriptor[] = glueKeys.map((name) => ({
    name, minValue: glue.controls[name][1], maxValue: glue.controls[name][2],
    defaultValue: glue.defaults[name], automationRate: 'k-rate',
  }))
  // A negative key is disconnected. A connected, silent input is zero.
  descriptors.push({ name: 'detector', minValue: -1, maxValue: 1, defaultValue: -1, automationRate: 'k-rate' })
  return `(${register.toString()})(${glueKernel.toString()}, ${meterFeed.toString()}, '${processorName}', ${JSON.stringify(descriptors)})`
}
