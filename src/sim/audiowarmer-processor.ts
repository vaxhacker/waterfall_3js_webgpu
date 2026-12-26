/** AUDIOWARMER on the audio thread, and the text that brings it there. */
import { halfBand, halfBandWeights } from './half-band'
import { squeeze, type WarmFrame } from './audiowarmer-design'
import { warmKernel } from './audiowarmer-kernel'
import { stripProcessor } from './strip-worklet'

/** From the rate of the sound to twice that, close to the edge of hearing. */
const narrow = halfBandWeights(8, .025)
/** From there up, where there is more room. */
const wide = halfBandWeights(4, .2)

/** The kernel with all it needs, for a test or a measurement. */
export const makeWarmth = (rate: number, first: WarmFrame) => warmKernel(rate, first, squeeze, halfBand, narrow, wide)

export const warmProcessor = 'cascade-audiowarmer'
export const warmSource = () => stripProcessor(warmProcessor, `(rate, first) => (${warmKernel.toString()})(rate, first,
  ${squeeze.toString()}, ${halfBand.toString()},
  new Float64Array(${JSON.stringify([...narrow])}), new Float64Array(${JSON.stringify([...wide])}))`)
