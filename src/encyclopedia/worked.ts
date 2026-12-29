import { high, low, sayFigure, type Fall, type Section } from '@waterfallsim/studio/encyclopedia/entry'
import { fallTime, freeSpeed, freeTime, warming } from '@waterfallsim/studio/encyclopedia/models/falling'
import { megawatts } from '@waterfallsim/studio/encyclopedia/models/power'

/** Falls the free-fall sum says nothing about. */
const other = /fossil|diverted|drowned|rapid|cataract|channel|cascade|chute|seep|undersea|made by people|slot/i
const leap = /plunge|curtain|ribbon/i
const round = (value: number, digits: number) => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const span = (from: number, to: number, digits: number, unit: string) =>
  `${round(from, digits)}${round(from, digits) === round(to, digits) ? '' : `–${round(to, digits)}`} ${unit}`

/** The height water drops in one go, when the article gives one. */
export function leapOf(fall: Fall) {
  if (other.test(fall.kind)) return
  return fall.drop ?? (leap.test(fall.kind) && !/tiered|two steps/i.test(fall.kind) ? fall.height : undefined)
}
/** The sums of the falling and power diagrams, done for one real fall. */
export function workedFor(fall: Fall): Section | undefined {
  const drop = leapOf(fall)
  if (drop === undefined) return
  const [least, most] = [low(drop), high(drop)]
  const fast = span(freeSpeed(least), freeSpeed(most), 0, 'm/s')
  const text = [
    `Water that met no air would come down ${sayFigure(drop, 'm')} in ${span(freeTime(least), freeTime(most), 1, 'seconds')} and land at ${fast}, or ${span(freeSpeed(least) * 3.6, freeSpeed(most) * 3.6, 0, 'km/h')}. Air changes that for all but the thickest sheets. A single 3 mm drop would need ${span(fallTime(least, 3), fallTime(most, 3), 0, 'seconds')} and would land at 7.9 m/s. See [Falling water](falling).`,
    `If all of that energy ended as heat, the water would be ${span(warming(least), warming(most), 2, '°C')} warmer at the foot.`,
  ]
  // Some articles work out their power at length already.
  if (fall.flow !== undefined && !fall.technical?.some(({ formula }) => formula === 'power')) text.push(`At ${sayFigure(fall.flow, 'm³/s')} the water carries ${power(megawatts(low(fall.flow), least, 1), megawatts(high(fall.flow), most, 1))} down that drop. A [power station](hydropower) could draw no more than that from it, less about a tenth lost in the machines.`)
  return { title: 'Worked for this fall', formula: 'free-fall', text }
}
const power = (from: number, to: number) => from >= 10 ? span(from, to, 0, 'MW') : from >= 1 ? span(from, to, 1, 'MW') : span(from * 1000, to * 1000, 0, 'kW')
