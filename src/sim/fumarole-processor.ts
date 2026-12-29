/** FUMAR0LE on the audio thread, and the text that brings it there. */
import { filterCircuit } from '@waterfallsim/studio/audio/filter-circuit'
import { emptyVent, shapeVent, sweepLengths } from '@waterfallsim/studio/scene/fumarole-design'
import { ventKernel, type VentMessage } from '@waterfallsim/studio/scene/fumarole-kernel'
import { halfBand, baseHalfBand } from '@waterfallsim/studio/scene/half-band'
import { stripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

/** Stops 80 dB of what lies above the hearing range, and passes 20 kHz. */
export const ventWeights = baseHalfBand
const lengths = sweepLengths.map(([, steps]) => steps)

/** The kernel with all it needs, for a test or a measurement. */
export const makeVents = (rate: number, first: VentMessage) =>
  ventKernel(rate, first, lengths, shapeVent, emptyVent, halfBand, ventWeights, filterCircuit)

export const ventProcessor = 'cascade-fumar0le'
export const ventSource = () => stripProcessor(ventProcessor, `(rate, first) => (${ventKernel.toString()})(rate, first,
  ${JSON.stringify(lengths)}, ${shapeVent.toString()}, ${emptyVent.toString()}, ${halfBand.toString()},
  new Float64Array(${JSON.stringify([...ventWeights])}), ${filterCircuit.toString()})`)
