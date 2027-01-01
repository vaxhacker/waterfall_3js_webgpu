// Share the studio's processor and parameter definitions. The host owns the
// audio context, both connections and the lifetime of each EQ instance.
import { movingFields, outputEQControls, outputEQDefaults, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

export {
  bands,
  autoThreshold,
  bandFields,
  bandID,
  createEqualizer,
  eqCurve,
  eqDelay,
  eqPlan,
  movingFields,
  eqRecipes,
  inputEQDefaults,
  inputEQControls,
  inputEQAdvice,
  toneCurve,
  eqKey,
  eqModes,
  eqPoints,
  eqPresets,
  filterChoices,
  slopeQ,
  hasGain,
  hasQ,
  outputEQAdvice,
  outputEQDefaults,
  type EQBus,
  type EQField,
  type EQLane,
  type EQScope,
  type EQSolo,
  type TonePoint,
} from '@waterfallsim/sdk/audio/eq/bands'
export { outputEQControls, type Tuning }
export { plotCurve, plotFrequencies, plotX, plotY, plotPoints } from '@waterfallsim/sdk/audio/eq/plot'

export type OutputEQSettings = Tuning<'audio'>
export interface EQSetup {
  kind: 'waterfall.eq'
  schema: 1
  values: OutputEQSettings
  implementationVersion?: string
}

const keys = Object.keys(outputEQControls) as (keyof OutputEQSettings)[]
const movingKeys = new Set(keys.filter(key => movingFields.some(field => key.endsWith(field))))

const firmKeys = new Set(keys.filter(key => key.endsWith('Firm')))

function record(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Only read a record's own data. Inherited fields and getters cannot supply missing values.
function field(record: object, key: string): unknown {
  return Object.getOwnPropertyDescriptor(record, key)?.value
}

function checkedValues(input: unknown, allowOlder = false): OutputEQSettings {
  if (!record(input)) throw new TypeError('Expected a complete set of output EQ values')
  // Original schema 1 files predate TIDEGLASS, later ones predate bands that
  // move. Accept only those exact field sets, never a partially written pair
  // or a new setup missing a band.
  const still = allowOlder && ![...movingKeys].some(key => Object.hasOwn(input, key))
  const classic = still && !Object.hasOwn(input, 'audioEqEngine') && !Object.hasOwn(input, 'audioEqOversample')
  const smooth = allowOlder && ![...firmKeys].some(key => Object.hasOwn(input, key))
  const omitted = still ? movingKeys.size : smooth ? firmKeys.size : 0
  if (Reflect.ownKeys(input).length !== keys.length - omitted - (classic ? 2 : 0))
    throw new TypeError('Expected a complete set of output EQ values')

  const values = {} as OutputEQSettings
  for (const key of keys) {
    const older = classic && (key === 'audioEqEngine' || key === 'audioEqOversample') ||
      still && movingKeys.has(key) || smooth && firmKeys.has(key)
    const value = older ? outputEQDefaults[key] : field(input, key)
    const [, min, max] = outputEQControls[key]
    // Slider steps guide gestures. Only choices and switches require whole codes.
    const discrete = /(?:Mode|Bypass|Adaptive|Engine|Oversample|Type|On|Spectral|Firm)$/.test(key)
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max ||
        (discrete && !Number.isInteger(value)))
      throw new TypeError(`Invalid EQ value for ${key}`)
    values[key] = value
  }
  return values
}

/** Validate an entire parsed setup before the host replaces any settings. */
export function readEQSetup(input: unknown): OutputEQSettings {
  if (!record(input) || field(input, 'kind') !== 'waterfall.eq' || field(input, 'schema') !== 1)
    throw new TypeError('Expected a waterfall.eq setup with schema 1')
  if (Object.hasOwn(input, 'implementationVersion') && typeof field(input, 'implementationVersion') !== 'string')
    throw new TypeError('Invalid EQ implementation version')
  return checkedValues(field(input, 'values'), true)
}

/** Take a detached snapshot of both authored curves, including disabled bands. */
export function writeEQSetup(values: OutputEQSettings): EQSetup {
  return { kind: 'waterfall.eq', schema: 1, values: checkedValues(values) }
}
