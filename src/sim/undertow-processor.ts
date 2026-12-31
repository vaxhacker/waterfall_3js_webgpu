import { baseHalfBand, halfBand, upperHalfBand } from '@waterfallsim/studio/scene/half-band'
import { towFactor, towSplits, type UndertowFrame } from '@waterfallsim/studio/scene/undertow-design'
import { towCurve, undertowKernel } from '@waterfallsim/studio/scene/undertow-kernel'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

// Band peaks, gate openings and the processed stereo levels before protection.
export const undertowReadings = 10
export const makeUndertow = (rate: number, first: UndertowFrame) =>
  undertowKernel(rate, first, halfBand, baseHalfBand, upperHalfBand, towSplits, towCurve, towFactor)

export function undertowSource(name: string) {
  return volumeStripProcessor(name, `(rate, first) => (${undertowKernel.toString()})(rate, first,
    ${halfBand.toString()}, new Float64Array(${JSON.stringify([...baseHalfBand])}),
    new Float64Array(${JSON.stringify([...upperHalfBand])}), ${towSplits.toString()},
    ${towCurve.toString()}, ${towFactor.toString()})`)
}
