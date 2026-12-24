import { isList, isName, Name, Pair, show, type Value } from './lisp'

/** Lines this long fit beside the prompt in its usual window, and in an answer on a phone. */
export const narrow = 36
/** However deep a form goes, its lines keep some room. */
const deepest = 24

/** How many items stay on the first line of a form that is too long for one,
 * and how far the others go in. */
const shapes = new Map<string, readonly [stay: number, indent: number]>([
  ['defun', [3, 2]],
  ...['defvar', 'lambda', 'let', 'let*', 'dotimes', 'dolist', 'when', 'unless'].map((name) => [name, [2, 2]] as const),
  ['if', [2, 4]],
  ['progn', [1, 2]],
])
function shape([head]: readonly Value[], column: number): readonly [number, number] {
  // Clauses of a (cond) and values of a (let) stand under each other.
  if (!isName(head)) return [1, 1]
  const under = head.text.length + 2
  return shapes.get(head.text) ?? (column + under > narrow / 2 ? [1, 2] : [2, under])
}

/** 'a stands for (quote a), and #'a for (function a). */
function marked(form: Value): readonly [mark: string, form: Value] | undefined {
  const [head, inner = null, ...more] = isList(form) && form.length > 1 ? form : []
  if (!isName(head) || more.length) return undefined
  return head.text === 'quote' ? ["'", inner] : head.text === 'function' ? ["#'", inner] : undefined
}
/** What stands between the parentheses of a list or a pair. */
function inside(form: Value): readonly Value[] | undefined {
  if (!(form instanceof Pair)) return isList(form) ? form : undefined
  const items: Value[] = []
  let rest: Value = form
  for (; rest instanceof Pair; rest = rest.cdr) items.push(rest.car)
  return [...items, new Name('.'), rest]
}
/** Numbers in full, as someone typed them. */
const single = (value: Value) => typeof value === 'number' && Number.isFinite(value) ? String(value) : show(value)

/** A form on one line, if there is room for it. */
export function oneLine(form: Value, room: number): string | undefined {
  const [mark, held] = marked(form) ?? []
  if (mark !== undefined && held !== undefined) {
    const text = oneLine(held, room - mark.length)
    return text === undefined ? undefined : mark + text
  }
  const items = inside(form)
  if (!items) {
    const text = single(form)
    return text.length > room ? undefined : text
  }
  const texts: string[] = []
  let left = room - 1
  for (const item of items) {
    const text = oneLine(item, left - 1)
    if (text === undefined) return undefined
    texts.push(text)
    left -= text.length + 1
  }
  return `(${texts.join(' ')})`
}

/** Where a form begins, and how many characters close what is around it. */
interface Spot {
  readonly column: number
  readonly after: number
  /** After a quote mark. Values fill the lines there. */
  readonly data: boolean
}
function lay(form: Value, { column, after, data }: Spot): string {
  const short = oneLine(form, narrow - column - after)
  if (short !== undefined) return short
  const [mark, held] = marked(form) ?? []
  if (mark !== undefined && held !== undefined) return mark + lay(held, { column: column + mark.length, after, data: mark === "'" })
  const items = inside(form)
  if (!items?.length) return items ? '()' : single(form)
  const [stay, indent] = data ? [1, 1] : shape(items, column)
  const under = Math.min(column + indent, deepest)
  let text = '('
  let at = column + 1
  for (const [i, item] of items.entries()) {
    const closing = i === items.length - 1 ? after + 1 : 0
    const before = items[i - 1]
    const paired = isName(before) && before.text.startsWith(':')
    const fits = i < stay || paired || (data && oneLine(item, narrow - at - 1 - closing) !== undefined)
    if (i) {
      text += fits ? ' ' : `\n${' '.repeat(under)}`
      at = fits ? at + 1 : under
    }
    const part = lay(item, { column: at, after: closing, data })
    text += part
    at = part.includes('\n') ? part.length - part.lastIndexOf('\n') - 1 : at + part.length
  }
  return `${text})`
}
/** A form as text that reads back as the same form, broken into short lines.
 * Text in quotes keeps its own line breaks. */
export function layout(form: Value) {
  // A list can hold itself many times over. This one says so when it does.
  show(form)
  return lay(form, { column: 0, after: 0, data: false })
}
