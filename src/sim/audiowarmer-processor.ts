/** AUDIOWARMER on the audio thread, and the text that brings it there. */
import { halfBand, halfBandWeights } from './half-band'
import { squeeze, type WarmFrame } from './audiowarmer-design'
import { diodePair, warmStage } from './audiowarmer-color'
import { warmKernel } from './audiowarmer-kernel'
import { stripProcessor } from './strip-worklet'

/** From the rate of the sound to twice that, close to the edge of hearing. */
const narrow = halfBandWeights(8, .025)
/** From there up, where there is more room. */
const wide = halfBandWeights(4, .2)

/** The kernel with all it needs, for a test or a measurement. */
export const makeWarmth = (rate: number, first: WarmFrame) => warmKernel(rate, first, squeeze, halfBand, narrow, wide, warmStage, diodePair())

export const warmProcessor = 'cascade-audiowarmer'
// Bind the table once when the browser registers the module, shared by every strip.
export const warmSource = () => stripProcessor(warmProcessor, `((stage, pair) => (rate, first) => (${warmKernel.toString()})(rate, first,
  ${squeeze.toString()}, ${halfBand.toString()},
  new Float64Array(${JSON.stringify([...narrow])}), new Float64Array(${JSON.stringify([...wide])}), stage, pair))(
  ${warmStage.toString()}, new Float64Array(${JSON.stringify([...diodePair()])}))`)
