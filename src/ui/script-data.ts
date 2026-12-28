import { Fields, type Value as ScriptValue, type Spend } from '../sim/waterfall-script'
export type { Spend }

/** Data exchanged with the routing and controller editors. A keyword names a
 * part or option. It never looks up or executes a script binding. */
export class Name {
  constructor(readonly text: string) {}
}
export type Value = string | number | true | null | Name | readonly Value[]
export const isName = (item: Value | undefined): item is Name => item instanceof Name
export const isList = (item: Value): item is readonly Value[] => Array.isArray(item)
export const isEmpty = (item: Value) => item === null
export function output(value: Value): ScriptValue {
  return isList(value) ? value.map(output) : isName(value) ? value.text : value ?? false
}
export function sourceText(value: Value): string { return JSON.stringify(output(value)) }
export const show = (value: Value): string => isName(value) ? value.text : sourceText(value)

export function options(args: ScriptValue[], spend: Spend, keywords: boolean, allowEnd = false) {
  const data = (value: ScriptValue): Value => {
    spend(1)
    if (typeof value === 'number' || value === true) return value
    if (typeof value === 'string') {
      spend(value.length)
      return keywords && value.startsWith(':') ? new Name(value) : value
    }
    if (Array.isArray(value) && keywords) return value.map(data)
    if (value === false) return null
    throw Error('Expected a setting value.')
  }
  const values: Value[] = []
  for (const [index, arg] of args.entries()) {
    if (arg instanceof Fields) {
      if (!arg.entries.size || index !== args.length - 1) throw Error('Put a nonempty options object last.')
      for (const [key, value] of arg.entries) {
        values.push(new Name(':' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())), data(value))
      }
    } else if (allowEnd && index === 1 && arg === null) values.push(null)
    else values.push(data(arg))
  }
  return values
}
