import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const compressor = defineDials({
  chainCompThreshold: [
    -24,
    'Compressor threshold',
    -80,
    0,
    0.1,
    'dB',
    'Soften mic or tab peaks above this level. Trigger threshold applies later, after compression.',
  ],
  chainCompRatio: [
    3,
    'Compression ratio',
    1,
    20,
    0.1,
    ':1',
    'Set how much to reduce loud peaks. A ratio of 4 to 1 turns each extra 4 dB into about 1 dB.',
  ],
  chainCompKnee: [
    12,
    'Soft knee',
    0,
    40,
    0.1,
    'dB',
    'Raise this to ease into compression near the threshold. Zero starts compression abruptly.',
  ],
  chainCompAttack: [
    8,
    'Compressor attack',
    0,
    500,
    0.1,
    'ms',
    'A fast response catches sharp peaks. A slower one lets drum hits through.',
  ],
  chainCompRelease: [
    180,
    'Compressor release',
    5,
    1000,
    1,
    'ms',
    'How quickly the input recovers after a loud passage. Use a longer release to smooth pumping.',
  ],
  chainCompTrim: [
    -4,
    'Compressor makeup trim',
    -36,
    24,
    0.1,
    'dB',
    'Match the detector meter with compression on and off. This trim follows the browser’s automatic makeup gain.',
  ],
})
export const compressorDefaults = { chainCompress: false, ...compressor.defaults }
type CompressorSettings = typeof compressorDefaults
export const compressorRecipes = {
  'Quiet room': {
    chainCompThreshold: -42,
    chainCompRatio: 2.6,
    chainCompKnee: 19,
    chainCompAttack: 17,
    chainCompRelease: 330,
    chainCompTrim: -5,
  },
  'Even voice': {
    chainCompThreshold: -26,
    chainCompRatio: 3.4,
    chainCompKnee: 16,
    chainCompAttack: 6,
    chainCompRelease: 155,
    chainCompTrim: -4,
  },
  'Drum punch': {
    chainCompThreshold: -24,
    chainCompRatio: 4.3,
    chainCompKnee: 5,
    chainCompAttack: 23,
    chainCompRelease: 91,
    chainCompTrim: -8,
  },
  'Catch peaks': {
    chainCompThreshold: -13,
    chainCompRatio: 17,
    chainCompKnee: 2,
    chainCompAttack: 0.4,
    chainCompRelease: 128,
    chainCompTrim: -7,
  },
  'Slow swell': {
    chainCompThreshold: -32,
    chainCompRatio: 6,
    chainCompKnee: 22,
    chainCompAttack: 42,
    chainCompRelease: 740,
    chainCompTrim: -7,
  },
} satisfies Record<string, typeof compressor.defaults>

// Insert only on an isolated analysis bus. A direct connection during
// bypass avoids the compressor's look-ahead delay and automatic gain.
export function inputCompressor(source: AudioNode, sink?: AudioNode) {
  const ctx = source.context
  const { set } = audioNodes(ctx)
  let dynamics: DynamicsCompressorNode | undefined
  let trim: GainNode | undefined
  let enabled: boolean | undefined

  function update(s: CompressorSettings) {
    const switching = enabled !== s.chainCompress
    if (switching) {
      if (enabled === false && sink) source.disconnect(sink)
      if (enabled && dynamics && trim) {
        source.disconnect(dynamics)
        dynamics.disconnect(trim)
        if (sink) trim.disconnect(sink)
      }
      enabled = s.chainCompress
      // Even a quiet impulse changes timing. At 48 kHz in Chrome it reached this
      // analysis bus immediately in bypass and 288 frames later with compression
      // on. The direct edge avoids that 6 ms lookahead.
      if (!enabled && sink) source.connect(sink)
    }
    if (!enabled) return
    dynamics ??= ctx.createDynamicsCompressor()
    trim ??= ctx.createGain()
    const apply = (parameter: AudioParam, value: number) => {
      if (switching) {
        parameter.cancelScheduledValues(ctx.currentTime)
        parameter.value = value
      }
      set(parameter, value, 0.012)
    }
    apply(dynamics.threshold, s.chainCompThreshold)
    apply(dynamics.ratio, s.chainCompRatio)
    apply(dynamics.knee, s.chainCompKnee)
    apply(dynamics.attack, s.chainCompAttack / 1000)
    apply(dynamics.release, s.chainCompRelease / 1000)
    // Trim follows the compressor's own makeup. At +6 dB it multiplies the
    // compressed samples by 10^(6/20) ≈ 1.995, even for a transient too small to
    // move the reduction meter.
    apply(trim.gain, 10 ** (s.chainCompTrim / 20))
    if (switching) {
      source.connect(dynamics).connect(trim)
      if (sink) trim.connect(sink)
    }
  }
  return {
    update,
    get output() { return enabled && trim ? trim : source },
    get reduction() {
      return enabled && dynamics ? Math.max(0, -dynamics.reduction) : 0
    },
    disconnect() {
      dynamics?.disconnect()
      trim?.disconnect()
    },
  }
}
