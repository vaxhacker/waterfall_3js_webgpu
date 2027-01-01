import { glueCell } from '@waterfallsim/studio/scene/glue-cell'
import { glueAttack, glueRelease, glueVoice } from '@waterfallsim/studio/scene/glue-models'
import { glue, glueKeys, type GlueDesign } from '@waterfallsim/studio/scene/glue-design'
import { meterFeed } from '@waterfallsim/studio/scene/worklet-meter'

export interface GlueMeter {
  reduction: number
  match: number
  input: number
}

/** Use the same dependency list for direct DSP tests and the serialized
 * worklet. No imports survive Function.toString() in the standalone page. */
export function glueKernel(rate: number) {
  return stereoGlue(rate, glueCell, glueAttack, glueRelease, glueVoice)
}

function stereoGlue(rate: number, create: typeof glueCell, rise: typeof glueAttack, fall: typeof glueRelease, voice: typeof glueVoice) {
  const db = Math.LN10 / 20
  const smooth = -Math.expm1(-1000 / (rate * 6))
  const fadeFrames = Math.max(1, Math.round(.012 * rate))
  let active = create(rate, rise, fall), spare = create(rate, rise, fall)
  let fading = 0, color = 0, range = 0, started = false
  let lowL = 0, lowR = 0
  let dryPower = 0, wetPower = 0, matched = 0, blend = 0, trim = 1
  const meter: GlueMeter = { reduction: 0, match: 0, input: 0 }

  function process(
    s: GlueDesign,
    external: number,
    left: Float32Array,
    right: Float32Array,
    deltaL: Float32Array,
    deltaR: Float32Array,
    detectorL: Float32Array = left,
    detectorR: Float32Array = right,
  ) {
    const self = s.audioGlueSource === 0
    const mix = !(s.audioGlueBypass >= .5) && (self || external >= 0) ? s.audioGlueMix / 100 : 0
    // The 8 ms AudioParam glide approaches zero asymptotically. Below
    // 1/1000 of a dial step, bypass and discard only the two filter states.
    // Otherwise even a long quiet passage can retain the previous bass note.
    const lowPass = s.audioGlueHPF >= .001 ? -Math.expm1((-2 * Math.PI * s.audioGlueHPF) / rate) : 0
    if (!lowPass) lowL = lowR = 0
    const match = matched * (s.audioGlueMatch / 100)
    const makeup = Math.exp(db * (s.audioGlueMakeup + match))
    const model = voice(s.audioGlueModel ?? 0, s.audioGlueMachine)
    const tint = (s.audioGlueColor ?? 55) / 100
    if (!started) {
      // A new studio may already have an edited circuit. Don't play a
      // fragment of Clean before the first transient of that scene.
      active.reset(model, 0)
      range = s.audioGlueRange
      color = tint
      started = true
    }
    // Never restart an audible fade. At the next free block boundary the
    // latest request wins, even if automation moved across six positions.
    if (!fading && active.model !== model) {
      spare.reset(model, active.reduction)
      fading = fadeFrames
    }
    active.configure(s)
    if (fading) spare.configure(s)
    let before = 0, after = 0
    for (let i = 0; i < left.length; i++) {
      const l = left[i]!, r = right[i]!
      // Only the key sees the low cut. It may be ahead of the program by
      // 1 or 10 ms. Never send its samples to the output or color stage.
      const keyL = detectorL[i]!, keyR = detectorR[i]!
      if (lowPass) {
        lowL += lowPass * (keyL - lowL)
        lowR += lowPass * (keyR - lowR)
      }
      const key = self
        ? Math.max(Math.abs(keyL - lowL), Math.abs(keyR - lowR))
        : Math.max(0, external)
      range += (s.audioGlueRange - range) * smooth
      color += (tint - color) * smooth
      active.process(l, r, key, self, range, color)
      const energy = l * l + r * r
      before += energy
      trim += (makeup - trim) * smooth
      blend += (mix - blend) * smooth
      // The uninterrupted dry conductor reaches the final safety limiter.
      // Emit the difference only. Keep the old order of operations for
      // Clean, including the power estimate used by the next block.
      if (!fading && active.model === 0) {
        after += energy * active.gain * active.gain
        const delta = blend * (active.gain * trim - 1)
        deltaL[i] = l * delta
        deltaR[i] = r * delta
        continue
      }
      let wetL = active.left, wetR = active.right
      if (fading) {
        spare.process(l, r, key, self, range, color)
        // These paths are correlated. Complementary weights preserve unity
        // where equal-power weights would give a 3 dB bump in the middle.
        fading--
        const x = 1 - fading / fadeFrames
        const w = x * x * (3 - 2 * x)
        wetL += w * (spare.left - wetL)
        wetR += w * (spare.right - wetR)
        if (!fading) {
          const previous = active
          active = spare
          spare = previous
        }
      }
      // Measure the actual colored signal. Using the envelope gain alone
      // misses power lost to saturation and would bias A/B comparisons.
      after += wetL * wetL + wetR * wetR
      deltaL[i] = blend * (wetL * trim - l)
      deltaR[i] = blend * (wetR * trim - r)
    }
    const alpha = -Math.expm1(-left.length / rate)
    dryPower += (before / left.length - dryPower) * alpha
    wetPower += (after / left.length - wetPower) * alpha
    // These are mean squared amplitudes, so their ratio takes 10 log10. Measuring
    // before makeup keeps the correction from cancelling its own estimate.
    const correction = wetPower > 1e-9 ? 10 * Math.log10(dryPower / wetPower) : 0
    matched += (Math.max(0, Math.min(6, correction)) - matched) * -Math.expm1(-left.length / (0.18 * rate))
    meter.reduction = active.reduction
    meter.match = match
    meter.input = active.input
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

function register(make: typeof stereoGlue, create: typeof glueCell, rise: typeof glueAttack, fall: typeof glueRelease,
  voice: typeof glueVoice, feed: typeof meterFeed, name: string, descriptors: Descriptor[]) {
  class Glue extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return descriptors
    }
    private readonly dsp = make(sampleRate, create, rise, fall, voice)
    private readonly settings = {} as GlueDesign
    private silence?: Float32Array
    private readonly meter: ReturnType<typeof feed>
    constructor(options?: { processorOptions?: { live: boolean } }) {
      super()
      this.meter = feed(this.port, sampleRate, 20, options?.processorOptions?.live)
    }
    process(input: Float32Array[][], output: Float32Array[][], params: Record<string, Float32Array>) {
      if (this.meter.closed) return false
      const key = input[1]
      const size = output[0]![0]!.length
      // The detector must follow hits and release even between program notes.
      if ((!input[0]?.[0] || (key && !key[0])) && this.silence?.length !== size)
        this.silence = new Float32Array(size)
      const l = input[0]?.[0] ?? this.silence!, r = input[0]?.[1]
      for (let i = 0; i < descriptors.length - 1; i++) {
        const key = descriptors[i]!.name as keyof GlueDesign
        this.settings[key] = params[key]![0]!
      }
      // A connected strip can have no active sources between hits. Web Audio
      // then sends zero channels. Only a one-input processor follows program.
      const a = key ? key[0] ?? this.silence! : l
      this.dsp.process(this.settings, params.detector![0]!, l, r ?? l, output[0]![0]!, output[0]![1]!,
        a, key ? key[1] ?? a : r ?? l)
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
  return `(${register.toString()})(${stereoGlue.toString()}, ${glueCell.toString()},
    ${glueAttack.toString()}, ${glueRelease.toString()}, ${glueVoice.toString()}, ${meterFeed.toString()}, '${processorName}', ${JSON.stringify(descriptors)})`
}
