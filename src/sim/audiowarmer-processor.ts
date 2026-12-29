/** AUDIOWARMER on the audio thread, and the text that brings it there. */
import { triode } from '@waterfallsim/studio/audio/triode'
import { oxide } from '@waterfallsim/studio/audio/oxide'
import { bandBend } from '@waterfallsim/studio/scene/audiowarmer-bands'
import { halfBand, baseHalfBand as narrow, upperHalfBand as wide } from '@waterfallsim/studio/scene/half-band'
import { squeeze, type WarmFrame } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { diodePair, warmStage } from '@waterfallsim/studio/scene/audiowarmer-color'
import { warmKernel } from '@waterfallsim/studio/scene/audiowarmer-kernel'
import { stripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

/** The kernel with all it needs, for a test or a measurement. */
export const makeWarmth = (rate: number, first: WarmFrame) => warmKernel(rate, first, squeeze, halfBand, narrow, wide, warmStage, diodePair(), bandBend, triode, oxide)

export const warmProcessor = 'cascade-audiowarmer'
// Bind the table once when the browser registers the module, shared by every strip.
export const warmSource = () => stripProcessor(warmProcessor, `((stage, pair) => (rate, first) => (${warmKernel.toString()})(rate, first,
  ${squeeze.toString()}, ${halfBand.toString()},
  new Float64Array(${JSON.stringify([...narrow])}), new Float64Array(${JSON.stringify([...wide])}), stage, pair,
  ${bandBend.toString()}, ${triode.toString()}, ${oxide.toString()}))(
  ${warmStage.toString()}, new Float64Array(${JSON.stringify([...diodePair()])}))`)
