import { routeBits } from '@waterfallsim/studio/scene/lfo-sources'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'

// Each route maps a dimensionless source to the destination's own units.
// An SC source range uses percent of the envelope before depth. An LFO
// uses bipolar travel. Neither accepts raw sample levels or loudness.
export type RouteUnits = { source: 'bipolar' | 'envelope'; unit: string }

export function routeDestination(key: Parameter) {
  const [, min, max, step, unit = ''] = controls[key]
  return { min, max, step, unit: unit.trim() }
}

export function routeUnits(key: Parameter, bit: number): RouteUnits {
  if (!routeBits.includes(bit)) throw Error('Invalid route input')
  return { source: bit === 16 ? 'envelope' : 'bipolar', unit: routeDestination(key).unit }
}

/** Existing files store a key and a source bit, which already identify
 * both ends. Check any declared units at connection time, before copying
 * the wiring. Keep the saved representation and audio loop unchanged. */
export function checkRouteUnits(key: Parameter, bit: number, units: RouteUnits | undefined) {
  if (units === undefined) return
  const expected = routeUnits(key, bit)
  // Earlier clients received the exact display suffix, including its leading space.
  const legacy = controls[key][4] ?? ''
  if (!units || units.source !== expected.source || (units.unit !== expected.unit && units.unit !== legacy))
    throw Error(`Incompatible route units for ${key}. Expected ${expected.source} input and ${expected.unit || 'unitless'} endpoints.`)
}
