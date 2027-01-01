import {
  doubleRateOutput, doubleRateSection, isLinearPhase, masterCorrection, masterKernel, naturalEngine,
  sectionCoefficients, type MasterSection,
} from '@waterfallsim/sdk/audio/mastering'
import { masteringProcessor, masteringSource } from '@waterfallsim/sdk/audio/mastering-worklet'
import { audioModule } from '@waterfallsim/sdk/audio/module'

const install = audioModule(masteringSource)
const installed = new WeakSet<BaseAudioContext>()

// The first edit is synchronous even in offline contexts. Load once on
// demand for subsequent edits, never interrupt a filter already ringing.
export function prepareMinimum(ctx: BaseAudioContext) {
  if (ctx.audioWorklet && !installed.has(ctx))
    return install(ctx).then(() => { installed.add(ctx) }, () => {})
}

// The renderer has no mixer addresses or UI state. The EQ graph warms
// and swaps whole lanes. Both minimum-phase paths use the same coefficients.
export function masteringLane(
  source: AudioNode, sections: readonly MasterSection[], engine: number, doubled: boolean,
  channels: number, nodes: AudioNode[],
) {
  const ctx = source.context
  const rate = ctx.sampleRate
  function connect(input: AudioNode, stage: AudioNode, output = 0) {
    // A short stereo source can finish before the filter tail. Keep both ears.
    stage.channelCountMode = 'explicit'
    stage.channelCount = channels
    nodes.push(stage)
    return input.connect(stage, output)
  }
  function convolve(input: AudioNode, taps: Float32Array, output = 0) {
    const buffer = ctx.createBuffer(1, taps.length, rate)
    buffer.getChannelData(0).set(taps)
    const stage = ctx.createConvolver()
    stage.normalize = false
    stage.buffer = buffer
    return connect(input, stage, output)
  }
  function combine(left: AudioNode, right?: AudioNode, divisor = 1) {
    const node = ctx.createGain()
    node.gain.value = 1 / divisor
    right?.connect(node)
    return connect(left, node)
  }
  function decimate(even: AudioNode, odd?: AudioNode) {
    const taps = doubleRateOutput(rate)
    const direct = convolve(even, taps.even)
    return odd ? combine(direct, convolve(odd, taps.odd, odd === even ? 1 : 0)) : direct
  }

  // Some engines estimate an IIR's tail using a unit impulse and a
  // 16-bit silence threshold. A narrow 20 Hz notch can fall below that
  // while still ringing. An exact power-of-two pair buys 20 more bits
  // in that estimate without a permanent silent source or a net gain.
  const scale = 2 ** 20
  function recursive(input: AudioNode, b: number[], a: number[]) {
    return connect(input, ctx.createIIRFilter(b.map(v => v * scale), a))
  }
  function native() {
    let even = source
    let odd: AudioNode | undefined
    for (const [i, section] of sections.entries()) {
      if (!doubled) {
        const [b0, b1, b2, a0, a1, a2] = coefficients()[i]!
        even = combine(recursive(even, [b0, b1, b2], [a0, a1, a2]), undefined, scale)
        continue
      }
      const { even: e, odd: o, feedback: a } = doubleRateSection(section, rate, engine)
      // Infinitesimal automation can round a bell to exact unity. Web
      // Audio rejects an all-zero feedforward vector, so omit that edge.
      const crossed = o.some(v => v !== 0)
      const u = recursive(even, e, a)
      const v = odd && crossed ? recursive(odd, [0, ...o], a) : undefined
      const x = crossed ? recursive(even, o, a) : undefined
      const y = odd ? recursive(odd, e, a) : undefined
      even = combine(u, v, scale)
      odd = x ? combine(x, y, scale) : y && combine(y, undefined, scale)
    }
    return doubled ? decimate(even, odd) : even
  }

  // Natural phase needs the same filters twice. Fit them once.
  let fitted: ReturnType<typeof sectionCoefficients>[] | undefined
  const coefficients = () => fitted ??= sections.map(point => sectionCoefficients(point, rate, engine, doubled))
  let processor: AudioWorkletNode | undefined
  function render() {
    if (isLinearPhase(engine)) return convolve(source, masterKernel(sections, rate, engine, doubled))
    if (!sections.length || !installed.has(ctx)) return native()
    try {
      processor = new AudioWorkletNode(ctx, masteringProcessor, {
        processorOptions: { sections: coefficients(), doubled },
        numberOfOutputs: doubled ? 2 : 1,
        outputChannelCount: doubled ? [channels, channels] : [channels],
        channelCount: channels, channelCountMode: 'explicit',
      })
    } catch {
      return native()
    }
    connect(source, processor)
    return doubled ? decimate(processor, processor) : processor
  }
  // One short filter completes the phase of the whole cascade.
  const end = render()
  return {
    end: engine === naturalEngine ? convolve(end, masterCorrection(sections, rate, coefficients())) : end,
    update() {},
    close() {
      processor?.port.postMessage('close')
      processor?.port.close()
    },
  }
}
