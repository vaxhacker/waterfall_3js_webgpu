import { triode } from '../audio/triode'
import { delayLine } from '../audio/delay-line'
import { crossover } from '../audio/crossover'
import { softRail } from '../audio/headroom'
import { colorKernel, type ColorFrame } from './color-kernel'
import { echoBeats, flightSteps } from './flight-design'
import { flightKernel } from './flight-kernel'
import { halfBand, baseHalfBand as narrow, upperHalfBand as wide } from './half-band'
import { volumeStripProcessor } from './strip-worklet'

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
