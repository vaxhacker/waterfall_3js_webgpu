// Numeric properties use the same defaults, domains and hints as WaterfallSim.
// No DOM or Waterfall setting registry is required.
export { defineDials, extendDials, logarithmicDial } from '@waterfallsim/sdk/parameters/dials'

export interface DialBank<K extends string> {
  controls: Record<K, readonly [string, number, number, number, string]>
  defaults: Record<K, number>
  advice: Record<K, string>
}

/** Feed rangeField or rangeInput the authored value, with edits owned by the host. */
export function dialOptions<K extends string>(
  bank: DialBank<K>, key: K, value: number, change: (next: number) => void,
) {
  const [label, min, max, step, unit] = bank.controls[key]
  return { label, min, max, step, unit, tip: bank.advice[key], value, change }
}

/** Check a partial edit atomically. Preserve valid values between UI steps. */
export function readDialPatch<K extends string>(bank: DialBank<K>, input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected a dial patch')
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
