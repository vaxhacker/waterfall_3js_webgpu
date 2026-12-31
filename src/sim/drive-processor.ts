/** Drive on the audio thread: the plain one, or the one at a higher rate. */
import { colorKernel, type ColorFrame } from '@waterfallsim/studio/scene/color-kernel'
import { driveKernel } from '@waterfallsim/studio/scene/drive-kernel'
import { baseHalfBand, halfBand, upperHalfBand } from '@waterfallsim/studio/scene/half-band'
import { towFactor } from '@waterfallsim/studio/scene/undertow-design'

/** The kernel that the audio thread would take, for a test or a measurement. */
export const makeDrive = (rate: number, first: ColorFrame) => first.extraOversampling
  ? driveKernel(rate, first, halfBand, baseHalfBand, upperHalfBand, towFactor)
  : colorKernel(rate, first, 'Drive')

export const driveSource = () => `(rate, first) => first.extraOversampling
  ? (${driveKernel.toString()})(rate, first, ${halfBand.toString()},
    new Float64Array(${JSON.stringify([...baseHalfBand])}), new Float64Array(${JSON.stringify([...upperHalfBand])}),
    ${towFactor.toString()})
  : (${colorKernel.toString()})(rate, first, 'Drive')`
