import { isList, isName, sourceText, type Value } from '@waterfallsim/studio/scene/lisp'

/** Lines this long fit beside the prompt in its usual window, and in an answer on a phone. */
export const narrow = 36
/** However deep a form goes, its lines keep some room. */
const deepest = 24

/** What stands in these goes under them, a little further in. */
const holders = ['defvar', 'lambda', 'let', 'let*', 'dotimes', 'dolist', 'when', 'unless']
/** How many items stay on the first line of a form that is too long for one,
 * and how far the others go in. */
function shape([head]: readonly Value[], column: number): readonly [stay: number, indent: number] {
  // Clauses of a (cond) and values of a (let) stand under each other.
  if (!isName(head)) return [1, 1]
  if (head.text === 'defun') return [3, 2]
  const under = head.text.length + 2
  return holders.includes(head.text) ? [2, 2] : column + under > narrow / 2 ? [1, 2] : [2, under]
}
/** 'a stands for (quote a), and #'a for (function a). */
function marked(form: readonly Value[]): readonly [mark: string, form: Value] | undefined {
  const [head, inner = null] = form
  if (!isName(head) || form.length !== 2) return undefined
  return head.text === 'quote' ? ["'", inner] : head.text === 'function' ? ["#'", inner] : undefined
}
/** A form on one line, as people type it. */
export function oneLine(form: Value): string {
  if (!isList(form)) return sourceText(form)
  const quote = marked(form)
  return quote ? quote[0] + oneLine(quote[1]) : `(${form.map(oneLine).join(' ')})`
}
const isKeyword = (value: Value) => isName(value) && value.text.startsWith(':')
/** The form from this column on, where `after` more characters close what is around it. */
function lay(form: Value, column: number, after: number): string {
  const short = oneLine(form)
  if (!isList(form) || !form.length || column + short.length + after <= narrow) return short
  const quote = marked(form)
  if (quote) return quote[0] + lay(quote[1], column + quote[0].length, after)
  const [stay, indent] = shape(form, column)
  let text = '('
  /** The column that comes next. Text in quotes can have lines of its own. */
  const at = () => text.includes('\n') ? text.length - text.lastIndexOf('\n') - 1 : column + text.length
  for (const [i, item] of form.entries()) {
    const closing = i === form.length - 1 ? after + 1 : 0
    const before = form[i - 1] ?? null
    // Names and numbers fill the line, and a keyword keeps its value.
    const fits = !isList(item) && !isList(before) && !isKeyword(item) && at() + 1 + sourceText(item).length + closing <= narrow
    if (i) text += i < stay || fits || isKeyword(before) ? ' ' : `\n${' '.repeat(Math.min(column + indent, deepest))}`
    text += lay(item, at(), closing)
  }
  return `${text})`
}
/** A form as text that reads back as the same form, broken into short lines. */
export function layout(form: Value) {
  // A list can hold itself many times over. This one says so when it does.
  sourceText(form)
  return lay(form, 0, 0)
}
