import { eqRenderEnd, watchEQProcessor } from '@waterfallsim/sdk/audio/eq/moving-path'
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
    return { even, odd }
  }

  // Natural phase needs the same filters twice. Fit them once.
  let fitted: ReturnType<typeof sectionCoefficients>[] | undefined
  const coefficients = () => fitted ??= sections.map(point => sectionCoefficients(point, rate, engine, doubled))
  let stop: (() => void) | undefined
  const renderEnd = eqRenderEnd(ctx)
  const live = !('startRendering' in ctx)
  function worklet() {
    if (!sections.length || !installed.has(ctx)) return
    try {
      return new AudioWorkletNode(ctx, masteringProcessor, {
        processorOptions: { sections: coefficients(), doubled, renderEnd },
        numberOfOutputs: doubled ? 2 : 1,
        outputChannelCount: doubled ? [channels, channels] : [channels],
        channelCount: channels, channelCountMode: 'explicit',
      })
    } catch { return }
  }
  function render() {
    if (isLinearPhase(engine)) return convolve(source, masterKernel(sections, rate, engine, doubled))
    const processor = worklet()
    const { even, odd } = processor ? { even: processor, odd: doubled ? processor : undefined } : native()
    // Leave both decimation filters and the Natural correction in place
    // across a swap. At 1× a single junction keeps the lane's fader wired.
    const taps = doubled ? doubleRateOutput(rate) : undefined
    const direct = taps ? convolve(even, taps.even) : processor && live ? connect(processor, ctx.createGain()) : even
    const crossed = taps && odd ? convolve(odd, taps.odd, processor ? 1 : 0) : undefined
    if (processor) {
      stop = watchEQProcessor(ctx, processor, () => {
        if (!live) return
        // A processorerror leaves every output silent. Replace only this
        // fixed cascade, preserving the upstream Mid/Side or L/R encoding.
        // Build the native filters only on failure, never in parallel.
        let replacement: ReturnType<typeof native>
        try {
          replacement = native()
        } catch {
          // Without native IIR support the even input still has the
          // correct delay. The odd phase of an unfiltered lane is zero.
          replacement = { even: source, odd: undefined }
        }
        processor.disconnect()
        source.disconnect(processor)
        replacement.even.connect(direct)
        if (crossed) replacement.odd?.connect(crossed)
        stop?.()
      })
      connect(source, processor)
      if (renderEnd) {
        // A disconnected Master during stem export still owes a report.
        const sink = ctx.createGain()
        sink.gain.value = 0
        connect(processor, sink).connect(ctx.destination)
      }
    }
    return crossed ? combine(direct, crossed) : direct
  }
  // One short filter completes the phase of the whole cascade.
  const end = render()
  return {
    end: engine === naturalEngine ? convolve(end, masterCorrection(sections, rate, coefficients())) : end,
    update() {},
    close() { stop?.() },
  }
}
