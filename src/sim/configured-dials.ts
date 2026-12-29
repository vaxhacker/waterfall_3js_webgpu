import { defineDials } from '@waterfallsim/sdk/parameters/dials'

interface DialSpec {
  default?: number
  label: string
  min: number
  max?: number
  step: number
  unit: string
  help: string
}

export function readDial(key: string, spec: DialSpec, inherited?: number, limit?: number) {
  if (!spec || typeof spec !== 'object' || ('default' in spec) === (inherited !== undefined))
    throw Error(`Missing or conflicting dial default: ${key}`)
  if (('max' in spec) === (limit !== undefined))
    throw Error(`Missing or conflicting dial maximum: ${key}`)
  const { label, min, step, unit, help } = spec
  const value = inherited ?? spec.default
  const max = limit ?? spec.max
  const fields = 7 - Number(inherited !== undefined) - Number(limit !== undefined)
  if (Object.keys(spec).length !== fields || value === undefined || max === undefined ||
      ![value, min, max, step].every(Number.isFinite) ||
      min >= max || value < min || value > max || step <= 0 || step > max - min ||
      typeof label !== 'string' || !label.trim() || typeof help !== 'string' || !help.trim() ||
      typeof unit !== 'string')
    throw Error(`Invalid dial configuration: ${key}`)
  return [value, label, min, max, step, unit, help] as const
}

// Mixer strips share templates. Their field order belongs to saved links.
// A selector can take its inclusive maximum from its model list.
export function configuredDials<K extends string>(
  specs: Record<K, DialSpec>,
  order: readonly K[],
  limits: Partial<Record<K, number>> = {},
) {
  const entries = {} as Record<K, ReturnType<typeof readDial>>
  for (const key of order) {
    if (Object.hasOwn(entries, key)) throw Error(`Repeated dial configuration: ${key}`)
    entries[key] = readDial(key, specs[key], undefined, limits[key])
  }
  for (const key of Object.keys(specs))
    if (!Object.hasOwn(entries, key)) throw Error(`Unknown dial configuration: ${key}`)
  return defineDials(entries)
}
