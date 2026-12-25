/**
 * Small typed versions of what the language leaves loose: the keys and
 * entries of an object whose keys are known, and a check that a switch covers
 * everything. They build a new list on each call, so keep the result instead
 * of calling them once per frame.
 */

type Key<T> = Extract<keyof T, string>

/** The keys of an object that holds nothing besides the keys in its type. */
export const keysOf = <T extends object>(object: T) => Object.keys(object) as Key<T>[]

/** The entries of an object that holds nothing besides the keys in its type. */
export const entriesOf = <T extends object>(object: T) =>
  Object.entries(object) as { [K in Key<T>]: [K, T[K]] }[Key<T>][]

/** The same keys, in the same order, each with a new value. */
export const mapValues = <T extends object, V>(
  object: T,
  value: (value: T[Key<T>], key: Key<T>) => V,
) =>
  Object.fromEntries(entriesOf(object).map(([key, old]) => [key, value(old, key)])) as Record<
    Key<T>,
    V
  >

/** Ends a switch. It does not compile while a case is missing. */
export function unreachable(value: never): never {
  throw Error(`Not handled: ${String(value)}`)
}
