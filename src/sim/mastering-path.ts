import { masterCoefficients, masterKernel, type MasterSection } from '../audio/mastering'

// The rendering backend knows nothing about mixer addresses or the editor.
// Each lane builds one calibrated impulse for all bands, or a true recursive
// cascade for the zero-lookahead mode. Mono kernels also preserve stereo.
export function masteringLane(
  source: AudioNode, sections: readonly MasterSection[], engine: number, doubled: boolean,
  channels: number, nodes: AudioNode[],
) {
  const ctx = source.context
  let end = source
  if (engine === 1 && !doubled) {
    for (const section of sections) {
      const [b0, b1, b2, a0, a1, a2] = masterCoefficients(section, ctx.sampleRate)
      const stage = ctx.createIIRFilter([b0, b1, b2], [a0, a1, a2])
      stage.channelCountMode = 'explicit'
      stage.channelCount = channels
      nodes.push(stage)
      end = end.connect(stage)
    }
  } else {
    const taps = masterKernel(sections, ctx.sampleRate, engine, doubled)
    const buffer = ctx.createBuffer(1, taps.length, ctx.sampleRate)
    buffer.getChannelData(0).set(taps)
    const stage = ctx.createConvolver()
    stage.channelCountMode = 'explicit'
    stage.channelCount = channels
    stage.normalize = false
    stage.buffer = buffer
    nodes.push(stage)
    end = end.connect(stage)
  }
  // Native IIR coefficients and impulse buffers are immutable. A changed
  // response is primed beside the old path before the graph crossfades.
  return { end, update() {} }
}
