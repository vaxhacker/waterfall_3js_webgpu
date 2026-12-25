import { isList, isName, Name, read, type UnknownName, type Value } from '../sim/lisp'
import { layout, oneLine } from '../sim/lisp-layout'
import type { Line } from './command-log'

type Test = (name: string) => boolean
/** What a word from another Lisp is here. Only names that mean nothing come
 * this far, so a setting, a variable or a function people made always wins. */
interface Word {
  readonly say: string
  /** The same thing under its name here. */
  readonly same?: Value
  /** The call as it is written here, or undefined if it can't be. */
  readonly here?: (args: readonly Value[], isSetting: Test) => Value | undefined
  /** What a click puts at the prompt when the line itself can't be corrected. */
  readonly fill?: string
}
const same = (text: string): Word => ({ say: `Here that is ${text}.`, same: read(text)[0] ?? null })
const defvar = (what: Value | undefined, value: Value | undefined) =>
  isName(what) && value !== undefined ? [new Name('defvar'), what, value] : undefined
/** (define x 4) or (define (rush n) …). */
function defined([what = null, ...body]: readonly Value[]): Value | undefined {
  if (!isList(what)) return body.length === 1 ? defvar(what, body[0]) : undefined
  const [own = null, ...takes] = what
  return isName(own) && takes.every(isName) && body.length ? [new Name('defun'), own, takes, ...body] : undefined
}
const bye: Word = { say: '(bye) closes the window.', fill: '(bye)' }
const prints: Word = { say: 'An answer prints itself, and (list a b) shows several.' }
const repeats: Word = { say: 'To repeat something there is (dotimes (i 5) …), or (dolist (x l) …) for a list.' }
const counter = '(let ((n 0)) (defun next () (setq n (+ n 1))))'
const words: ReadonlyMap<string, Word> = new Map([
  ['quit', bye],
  ['exit', bye],
  ['print', prints],
  ['format', prints],
  ['display', prints],
  ['eql', same('eq')],
  ['begin', same('progn')],
  ['#t', same('t')],
  ['#f', same('nil')],
  // CL can add a line about it.
  ['defparameter', { say: 'Here that is (defvar calm 4).', here: ([what, value]) => defvar(what, value) }],
  ['define', { say: 'Here that is (defvar calm 4), or (defun rush (n) (flow n)).', here: defined }],
  // (setf flow 18) is refused.
  ['set!', { say: 'Here that is (setf x 5).', here: ([what = null, value, ...more], isSetting) =>
    value === undefined || more.length ? undefined : [new Name('setf'), isName(what) && isSetting(what.text) ? [what] : what, value] }],
  ['track', same('channel')],
  ['loop', repeats],
  ['let loop', repeats],
  ['let over', { say: `Here is one: ${counter}. Then (next) counts.`, fill: counter }],
  ['defmacro', { say: '(defun) makes a function of your own, and macros don’t exist here.' }],
])
/** Every word with a hint. */
export const foreignWords: readonly string[] = [...words.keys()]

const is = (value: Value | undefined, text: string) => isName(value) && value.text === text
/** The same form with a word as it is here. */
function translated(form: Value, wanted: string, word: Word, isSetting: Test, token: Name | undefined): Value {
  // The same spelling may also be a binding or quoted data. Only the name
  // that actually failed is changed, including a function passed to mapcar.
  if (form === token && word.same !== undefined) return word.same
  if (!isList(form)) return form
  const items = form.map((item) => translated(item, wanted, word, isSetting, token))
  return (form[0] === token && is(items[0], wanted) ? word.here?.(items.slice(1), isSetting) : undefined) ?? items
}
/** What to type here for a word that other Lisps have. A click puts the whole
 * line at the prompt, with that word as it is here. */
export function hint({ text, use, token }: UnknownName, program: readonly Value[], isSetting: Test): Line | undefined {
  const wanted = use === 'let' ? `let ${text}` : text
  const word = words.get(wanted)
  if (!word) return undefined
  try {
    const line = program.map((form) => translated(form, wanted, word, isSetting, token))
    const corrected = line.map(layout).join('\n')
    const changed = corrected !== program.map(layout).join('\n')
    const at = program.findIndex((form) => token && (isList(form) ? form[0] : form) === token)
    const own = changed && at >= 0 ? oneLine(line[at] ?? null) : ''
    const say = own && own.length <= 60 ? `Here that is ${own}.` : word.say
    // Further in, the line alone doesn't tell which word it is.
    const which = at < 0 && use !== 'let' ? `There is no ${wanted}. ` : ''
    const fill = changed ? corrected : word.fill
    return { wrong: true, text: which + say, ...(fill !== undefined && { fill }) }
  } catch { return undefined /* The line is too long to look through. */ }
}
