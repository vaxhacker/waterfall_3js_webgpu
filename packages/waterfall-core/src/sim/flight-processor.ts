import { triode } from '@waterfallsim/studio/audio/triode'
import { delayLine } from '@waterfallsim/studio/audio/delay-line'
import { crossover } from '@waterfallsim/studio/audio/crossover'
import { softRail } from '@waterfallsim/studio/audio/headroom'
import { colorKernel, type ColorFrame } from '@waterfallsim/studio/scene/color-kernel'
import { echoBeats, flightSteps } from '@waterfallsim/studio/scene/flight-design'
import { flightKernel } from '@waterfallsim/studio/scene/flight-kernel'
import { halfBand, baseHalfBand as narrow, upperHalfBand as wide } from '@waterfallsim/studio/scene/half-band'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

// Step, opening, cutoff, gain reduction, cursor, fill, faults, changeover.
// The last two rings hold input and output in the same order.
export const flightReadings = 8 + 2 * 128
export const makeFlight = (rate: number, first: ColorFrame) => flightKernel(rate, first,
  colorKernel, triode, delayLine, crossover, softRail, halfBand, narrow, wide, echoBeats, flightSteps, flightReadings)

export function flightSource(name: string) {
  const make = [colorKernel, triode, delayLine, crossover, softRail, halfBand].map(fn => fn.toString()).join(',')
  const taps = [narrow, wide].map(row => `new Float64Array(${JSON.stringify([...row])})`).join(',')
  return volumeStripProcessor(name, `((...args) => (rate, first) => (${flightKernel.toString()})(rate, first, ...args))(
    ${make}, ${taps}, ${JSON.stringify(echoBeats)}, ${JSON.stringify(flightSteps)}, ${flightReadings})`)
}
