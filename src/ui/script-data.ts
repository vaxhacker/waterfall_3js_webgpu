import { Fields, type Value as ScriptValue, type Spend } from '@waterfallsim/studio/scene/waterfall-script'
export type { Spend }

/** The sound editors exchange only plain data. Setting names and route
 * descriptors are strings. Switches keep their boolean values. */
export type Value = string | number | boolean | null | Value[]
export function sourceText(value: Value): string { return JSON.stringify(value) }
export const show = (value: Value): string => typeof value === 'string' && value.startsWith(':') ? value : sourceText(value)

/** Adapt a final options object to the alternating field/value arrays used by
 * the audio editor. A missing setting must never become a request to clear. */
export function soundOptions(args: ScriptValue[], spend: Spend) {
  const data = (value: ScriptValue): Value => {
    spend(1)
    if (typeof value === 'number' || typeof value === 'boolean') return value
    if (typeof value === 'string') {
      spend(value.length)
      return value
    }
    if (Array.isArray(value)) return value.map(data)
    throw Error('Expected a setting value.')
  }
  const values: Value[] = []
  for (const [index, arg] of args.entries()) {
    if (arg instanceof Fields) {
      if (!arg.entries.size || index !== args.length - 1) throw Error('Put a nonempty options object last.')
      for (const [key, value] of arg.entries) {
        values.push(`:${key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`, data(value))
      }
    } else values.push(data(arg))
  }
  return values
}
