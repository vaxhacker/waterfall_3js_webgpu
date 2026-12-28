/**
 * Encode one flat dictionary of local factories and JSON defaults as a
 * JavaScript expression. Both the live host and the isolated processor
 * destructure the same names. Adding a dependency cannot reorder another.
 *
 * For a factory that has imports of its own, pass its closed expression in
 * the second argument. Never supply user input as source. Ordinary values
 * go through JSON.stringify so they remain data in the worklet.
 */
export function workletBindings<T extends Record<string, unknown>>(
  parts: T, expressions?: Partial<Record<keyof T, string>>,
) {
  const fields = Object.entries(parts).map(([key, value]) => {
    const source = expressions?.[key] ?? (typeof value === 'function' ? value.toString() : JSON.stringify(value))
    return JSON.stringify(key) + ':' + source
  })
  return '{' + fields.join(',') + '}'
}
