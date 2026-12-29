import { baseHalfBand, halfBand } from './half-band'
import { towSplits, type UndertowFrame } from './undertow-design'
import { towCurve, undertowKernel } from './undertow-kernel'
import { volumeStripProcessor } from './strip-worklet'

// Band peaks, gate openings and the processed stereo levels before protection.
export const undertowReadings = 10
export const makeUndertow = (rate: number, first: UndertowFrame) =>
  undertowKernel(rate, first, halfBand, baseHalfBand, towSplits, towCurve)

export function undertowSource(name: string) {
  return volumeStripProcessor(name, `(rate, first) => (${undertowKernel.toString()})(rate, first,
    ${halfBand.toString()}, new Float64Array(${JSON.stringify([...baseHalfBand])}), ${towSplits.toString()}, ${towCurve.toString()})`)
}
