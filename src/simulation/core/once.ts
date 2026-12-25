/** Do a piece of work the first time its result is read, and keep it. The
 * catalogs hold hundreds of scenes and tours. Start should not build them all. */
export function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined
  return () => {
    made ??= { value: make() }
    return made.value
  }
}
