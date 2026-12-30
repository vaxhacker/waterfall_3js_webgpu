import { baseHalfBand, halfBand } from '@waterfallsim/studio/scene/half-band'
import { towSplits, type UndertowFrame } from '@waterfallsim/studio/scene/undertow-design'
import { towCurve, undertowKernel } from '@waterfallsim/studio/scene/undertow-kernel'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

// Band peaks, gate openings, stereo levels before protection and four Strike envelopes.
export const undertowReadings = 14
export const makeUndertow = (rate: number, first: UndertowFrame) =>
  undertowKernel(rate, first, halfBand, baseHalfBand, towSplits, towCurve)

export function undertowSource(name: string) {
  return volumeStripProcessor(name, `(rate, first) => (${undertowKernel.toString()})(rate, first,
    ${halfBand.toString()}, new Float64Array(${JSON.stringify([...baseHalfBand])}), ${towSplits.toString()}, ${towCurve.toString()})`)
}
