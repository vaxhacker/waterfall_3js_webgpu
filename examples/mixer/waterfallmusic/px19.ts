import { divisions, steps, target, valueAt } from '@waterfallsim/studio/scene/px24'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

export const px19Divisions = divisions
export const px19Steps = steps
export const px19MappingLimit = 64

const voiceTargets = new Set<unknown>([
  'audioWf33Bright',
  'audioWf33X',
  'audioWf33Y',
  'audioWf33Chorus',
  'audioWf33Width',
] satisfies Parameter[])

export function px19VoiceTarget(key: unknown): key is Parameter {
  return voiceTargets.has(key)
}

export function px19Target(key: unknown): key is Parameter {
  return px19VoiceTarget(key) || target(key)
}

export interface Px19Mapping {
  key: string
  low: number
  high: number
  division: number
  length: number
  glide: number
  muted: boolean
  values: number[]
}

export interface Px19Program {
  on: boolean
  mappings: Px19Mapping[]
}

export function defaultPx19(): Px19Program {
  return { on: true, mappings: [] }
}

function number(value: unknown, min: number, max: number, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw RangeError('Invalid PX19 ' + field)
  return value
}

/** A saved program owns its arrays. Validate every mapping before installing any. */
export function readPx19(input: unknown): Px19Program {
  const program = input as Partial<Px19Program> | null
  if (!program || typeof program.on !== 'boolean' || !Array.isArray(program.mappings))
    throw TypeError('Invalid PX19 program')
  if (program.mappings.length > px19MappingLimit) throw RangeError('Too many PX19 mappings')

  const keys = new Set<string>()
  const mappings = Array.from(program.mappings, (mapping): Px19Mapping => {
    if (!mapping || !px19Target(mapping.key)) throw RangeError('Invalid PX19 destination')
    if (keys.has(mapping.key)) throw RangeError('Duplicate PX19 destination')
    keys.add(mapping.key)
    if (
      typeof mapping.muted !== 'boolean' ||
      !px19Divisions.some(division => mapping.division === division) ||
      !Number.isInteger(mapping.length) ||
      !Array.isArray(mapping.values) ||
      mapping.values.length !== px19Steps
    )
      throw TypeError('Invalid PX19 mapping')

    const [, min, max] = controls[mapping.key]
    return {
      key: mapping.key,
      low: number(mapping.low, min, max, 'range'),
      high: number(mapping.high, min, max, 'range'),
      division: mapping.division,
      length: number(mapping.length, 1, px19Steps, 'length'),
      glide: number(mapping.glide, 0, 100, 'glide'),
      muted: mapping.muted,
      values: Array.from(mapping.values, value => number(value, 0, 100, 'step value')),
    }
  })
  return { on: program.on, mappings }
}

/** Fractional steps from a straight song position measured in quarter notes. */
export function px19Position(division: number, quarters: number) {
  const phase = quarters * division
  if (!Number.isFinite(phase) || phase <= 0) return 0
  const nearest = Math.round(phase)
  return Math.abs(phase - nearest) < 1e-8 ? nearest : phase
}

function known(mapping: Px19Mapping): mapping is Px19Mapping & { key: Parameter } {
  return px19Target(mapping.key)
}

/** Apply only active mappings to the sampled frame. The host owns the saved settings. */
export function px19Frame(
  program: Px19Program,
  base: Settings,
  out: Settings,
  quarters: number,
  available?: (key: Parameter) => boolean,
) {
  if (!program.on) return
  for (const mapping of program.mappings) {
    if (mapping.muted || !known(mapping) || !Number.isFinite(base[mapping.key])) continue
    if (available && !available(mapping.key)) continue
    const phase = px19Position(mapping.division, quarters)
    out[mapping.key] = valueAt(mapping, phase)
  }
}
