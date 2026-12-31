// Numeric properties use the same defaults, domains and hints as WaterfallSim.
// No DOM or Waterfall setting registry is required.
export { defineDials, extendDials, logarithmicDial } from '@waterfallmusic/sdk/constellation/dials'

export interface DialBank<K extends string> {
  controls: Record<K, readonly [string, number, number, number, string]>
  defaults: Record<K, number>
  advice: Record<K, string>
}

/** Feed rangeField or rangeInput the authored value, with edits owned by the host. */
export function dialOptions<K extends string>(
  bank: DialBank<K>,
  key: K,
  value: number,
  change: (next: number) => void,
) {
  const [label, min, max, step, unit] = bank.controls[key]
  return { label, min, max, step, unit, tip: bank.advice[key], value, change }
}

/** Check a partial edit atomically. Preserve valid values between UI steps. */
export function readDialPatch<K extends string>(bank: DialBank<K>, input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new TypeError('Expected a dial patch')
  const patch: Partial<Record<K, number>> = {}
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== 'string' || !Object.hasOwn(bank.controls, key)) throw new TypeError('Unknown dial')
    const value = Object.getOwnPropertyDescriptor(input, key)?.value
    const [, min, max] = bank.controls[key as K]
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
      throw new RangeError(`Invalid dial value for ${key}`)
    patch[key as K] = value
  }
  return patch
}

/** A device patch is a complete, portable snapshot. Hidden fields can hold
 * sequencer data and have the same validation rules as visible controls. */
export type DevicePatch = Record<string, number>
export interface DeviceDial {
  key: string
  label: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  display?: (value: number) => string
  choices?: string[]
  /** Mount beside the input or track, ahead of the performance controls. */
  sourceMenu?: boolean
  hidden?: boolean
  /** Consumed when editing or creating a patch, outside the playback clock. */
  actionOnly?: boolean
  /** Value to restore when reading a patch predating this control. */
  legacyValue?: number
  /** Came after songs were first saved without it. A song leaves it out while it
   * holds its legacyValue, so that saving an older song does not change the file. */
  added?: true
}
export interface DeviceDefinition {
  id: string
  dials: readonly DeviceDial[]
  presets: readonly { name: string; patch: DevicePatch }[]
}

// Slots follow the WaterfallMusic pad maps. GM percussion uses the same roles.
const gm = [36, 38, 39, 37, 42, 46, 82, 49, 45, 50, 64, 56, 35, 40, 75, 51]
export function drumPad(note: number, linear = false) {
  const slot = linear ? note - 36 : gm.indexOf(note)
  return slot >= 0 && slot < 16 ? slot : (((note - 36) % 16) + 16) % 16
}

/** A straight sixteenth-note event shared by the MIDI and self-playing hosts.
 * The host supplies transport, tuning, swing and the receiving instrument. */
export interface Pulse {
  at: number
  length: number
  note: number
  velocity: number
  padOverride?: number
}
export type PulseGenerator = (patch: DevicePatch, length: number, input?: readonly Pulse[]) => Pulse[]
export interface PulsePattern extends DeviceDefinition {
  title: string
  help: string
  accent: string
  kind: 'instrument'
  patterns: false
  /** Controls that only affect incoming attacks in an editing host. */
  inputOnly?: readonly string[]
  routable?: readonly string[]
  dials: DeviceDial[]
  presets: { name: string; patch: DevicePatch }[]
}

export function deviceDefaults(spec: DeviceDefinition): DevicePatch {
  return Object.fromEntries(spec.dials.map(d => [d.key, d.value]))
}

/** Take a defensive copy without invoking getters. Fractional automation can
 * land between UI ticks. Choice indexes and integer fields stay discrete. */
export function readDevicePatch(spec: DeviceDefinition, input: unknown): DevicePatch {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).length !==
      spec.dials.length -
        spec.dials.filter(d => d.legacyValue !== undefined && !Object.hasOwn(input, d.key)).length
  )
    throw TypeError('Incomplete ' + spec.id)
  const checked: DevicePatch = {}
  for (const d of spec.dials) {
    const descriptor = Object.getOwnPropertyDescriptor(input, d.key)
    const value = descriptor ? descriptor.value : d.legacyValue
    if (
      !Number.isFinite(value) ||
      value < d.min ||
      value > d.max ||
      (Number.isInteger(d.step) && !Number.isInteger(value))
    )
      throw RangeError('Invalid ' + spec.id + ' control ' + d.label)
    Object.defineProperty(checked, d.key, { value, writable: true, configurable: true, enumerable: true })
  }
  return checked
}

/** Resolve partial factory programs against defaults, never the last program. */
export function deviceProgram(spec: DeviceDefinition, index: number): DevicePatch {
  if (!Number.isInteger(index) || index < 0 || index >= spec.presets.length)
    throw RangeError('Unknown program')
  return readDevicePatch(spec, { ...deviceDefaults(spec), ...spec.presets[index]!.patch })
}

// Optional local kit names are compile-time metadata. The sequencer can run
// headlessly without importing the audio engine or the private recordings.
declare const WATERFALL_KIT_NAMES: string[]
const kitNames: string[] = typeof WATERFALL_KIT_NAMES === 'undefined' ? [] : WATERFALL_KIT_NAMES
export function kitDials(original: string, names = kitNames): DeviceDial[] {
  return names.length
    ? [
        {
          key: 'voiceKit',
          sourceMenu: true,
          label: 'Drum kit',
          min: 0,
          max: names.length,
          value: 1,
          step: 1,
          choices: [original, ...names],
          legacyValue: 0,
        },
      ]
    : []
}
/** Bind each factory groove to a local kit without changing the supplied patches. */
export function kitPrograms<T extends { name: string; patch: Record<string, number> }>(
  programs: T[],
  names = kitNames,
) {
  return programs.map((program, i) =>
    names.length ? { ...program, patch: { ...program.patch, voiceKit: 1 + (i % names.length) } } : program,
  )
}

/** Metadata only. A step generator can select the host's pitched one-shot
 * receiver while remaining usable as a headless MIDI source. */
declare const WATERFALL_REEL_NAMES: string[]
export function pitchedDials(): DeviceDial[] {
  const choices = typeof WATERFALL_REEL_NAMES === 'undefined' ? [] : WATERFALL_REEL_NAMES
  if (!choices.length) return []
  return [
    {
      key: 'pitchedSource',
      label: 'Voice',
      sourceMenu: true,
      min: 0,
      max: choices.length,
      step: 1,
      choices: ['Track MIDI', ...choices],
      value: 1,
      legacyValue: 0,
    },
  ]
}
