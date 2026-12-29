import { oxide } from '@waterfallsim/studio/audio/oxide'
import { triode } from '@waterfallsim/studio/audio/triode'
import { diodePair, warmStage } from '@waterfallsim/studio/scene/audiowarmer-color'
import { baseHalfBand as narrow, halfBand, upperHalfBand as wide } from '@waterfallsim/studio/scene/half-band'
import { riptideBend, riptideRoutes, type RiptideFrame } from '@waterfallsim/studio/scene/riptide-design'
import { riptideKernel } from '@waterfallsim/studio/scene/riptide-kernel'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

/** Positive and negative excess in threshold units, L/R output peaks,
 * Flatten and limiter reduction in positive dB, makeup dB, L/R tape flux.
 * Valve model, grid mA, B+ V and supply drop V use the strip's valves row. */
export const riptideReadings = 9
export const makeRiptide = (rate: number, first: RiptideFrame) => riptideKernel(rate, first,
  halfBand, narrow, wide, triode, oxide, warmStage, diodePair(), riptideBend, riptideRoutes, riptideReadings)

export function riptideSource(name: string) {
  // Share immutable tables across strips in this context. Each factory call
  // builds a fresh stereo pair of circuits, detectors and resampling filters.
  const table = (data: Float64Array) => `new Float64Array(${JSON.stringify([...data])})`
  return volumeStripProcessor(name, `((...args) => (rate, first) => (${riptideKernel.toString()})(rate, first, ...args))(
    ${halfBand.toString()}, ${table(narrow)}, ${table(wide)}, ${triode.toString()}, ${oxide.toString()},
    ${warmStage.toString()}, ${table(diodePair())}, ${riptideBend.toString()}, ${JSON.stringify(riptideRoutes)}, ${riptideReadings})`)
}
