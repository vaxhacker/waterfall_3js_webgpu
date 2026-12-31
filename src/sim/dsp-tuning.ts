import { defineDials, readDialPatch, type DialBank } from '@waterfallsim/sdk/parameters'

/** Calibration is separate from automation and song settings. Step is a UI
 * increment. A file or a numeric edit keeps the full precision of a number. */
export type DspParameter = Readonly<{
  label: string
  unit: string
  initial: number
  min: number
  max: number
  step: number
  tip: string
}>
export type DspGroups = Readonly<Record<string, Readonly<{
  label: string
  parameters: Readonly<Record<string, DspParameter>>
}>>>
export type DspValues<G extends DspGroups = DspGroups> = {
  readonly [K in keyof G]: { readonly [P in keyof G[K]['parameters']]: number }
}
export type DspChanges<G extends DspGroups> = {
  [K in keyof G]?: Partial<DspValues<G>[K]>
}

export function parameter(
  label: string, unit: string, initial: number, min: number, max: number, step: number, tip: string,
): DspParameter {
  if (![initial, min, max, step].every(Number.isFinite) || min >= max || initial < min || initial > max || step <= 0)
    throw RangeError('Invalid parameter range for ' + label)
  return Object.freeze({ label, unit, initial, min, max, step, tip })
}

function fields(value: unknown, keys: object, path: string, complete: boolean) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw TypeError('Expected an object at ' + path)
  for (const key of Reflect.ownKeys(value)) {
    const property = Object.getOwnPropertyDescriptor(value, key)!
    if (typeof key !== 'string' || !Object.hasOwn(keys, key) || !('value' in property))
      throw RangeError('Unknown parameter ' + path + '.' + String(key))
  }
  if (complete) for (const key of Object.keys(keys))
    if (!Object.hasOwn(value, key)) throw RangeError('Missing parameter ' + path + '.' + key)
  return value as Record<string, unknown>
}

/** Resolve sparse edits at construction, before any audio starts. Files store
 * complete snapshots so changing the factory tuning cannot change an old file. */
export function defineTuning<G extends DspGroups>(id: string, version: number, groups: G) {
  if (!id || !Number.isSafeInteger(version) || version < 1 || !Object.keys(groups).length)
    throw RangeError('Invalid tuning schema')
  // Reuse the SDK's dial validation. Each bank also works directly with
  // dialOptions and extendDials in hosts that do not use the tuning editor.
  const banks = Object.fromEntries(Object.entries(groups).map(([name, group]) => {
    const entries = Object.entries(group.parameters).map(([key, field]) => {
      const { label, unit, initial, min, max, step, tip } = Object.freeze(field)
      return [key, [initial, label, min, max, step, unit, tip] as const] as const
    })
    const bank = defineDials(Object.fromEntries(entries))
    for (const control of Object.values(bank.controls)) Object.freeze(control)
    Object.freeze(bank.controls)
    Object.freeze(bank.defaults)
    Object.freeze(bank.advice)
    Object.freeze(group.parameters)
    Object.freeze(group)
    return [name, Object.freeze(bank)]
  })) as { readonly [K in keyof G]: DialBank<keyof G[K]['parameters'] & string> }
  Object.freeze(groups)
  Object.freeze(banks)
  function resolve(input: unknown, complete: boolean): DspValues<G> {
    const data = fields(input, groups, id, complete)
    let stock = true
    const snapshot = Object.fromEntries(Object.entries(groups).map(([name, group]) => {
      const path = id + '.' + name
      const edits = fields(Object.hasOwn(data, name) ? data[name] : {}, group.parameters, path, complete)
      const bank = banks[name]!
      try {
        const patch = readDialPatch(bank, edits)
        if (Object.keys(patch).every(key => patch[key] === bank.defaults[key])) return [name, bank.defaults]
        stock = false
        return [name, Object.freeze({ ...bank.defaults, ...patch })]
      } catch (error) {
        throw RangeError(path + ' · ' + (error instanceof Error ? error.message : 'Invalid dial value'))
      }
    }))
    // Keep a stable identity for an untouched or completely reset profile.
    return stock ? defaults : Object.freeze(snapshot) as DspValues<G>
  }
  const defaults = Object.freeze(Object.fromEntries(
    Object.keys(groups).map(name => [name, banks[name]!.defaults]),
  )) as DspValues<G>
  const create = (changes?: DspChanges<G>) => changes === undefined ? defaults : resolve(changes, false)
  function read(text: string) {
    const doc = fields(JSON.parse(text), { id, version, values: null }, 'profile', true)
    if (doc.id !== id || doc.version !== version) throw RangeError('Expected ' + id + ' profile v' + version)
    return resolve(doc.values, true)
  }
  const write = (changes?: DspChanges<G>) => JSON.stringify({ id, version, values: create(changes) }, null, 2)
  return Object.freeze({ id, version, groups, banks, defaults, create, read, write })
}
