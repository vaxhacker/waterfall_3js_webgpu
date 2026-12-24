import { isList, isName, Name, read, show, type UnknownName, type Value } from '../sim/lisp'
import { layout, oneLine } from '../sim/lisp-layout'
import type { Line } from './command-log'

const name = (text: string) => new Name(text)

/** What a word from another Lisp is here. Only names that mean nothing come
 * this far, so a setting, a variable or a function people made always wins. */
interface Word {
  /** The same call as it is written here, where there is one. */
  readonly here?: (args: readonly Value[], isSetting: (name: string) => boolean) => Value | undefined
  /** The answer when there is none, and what a click on it puts at the prompt. */
  readonly say?: string
  readonly fill?: string
}
/** The same thing under another name. */
const renamed: Readonly<Record<string, string>> = {
  defvar: 'defparameter defconstant def',
  setq: 'set!',
  progn: 'begin',
  lambda: 'fn',
  eq: 'eql eqv? eq?',
  equal: 'equalp equal? string=',
  null: 'null?',
  consp: 'pair?',
  listp: 'list?',
  numberp: 'number?',
  stringp: 'string?',
  mapcar: 'mapc for-each',
  find: 'apropos',
  t: 'true on #t else',
  nil: 'false off #f',
}
const names: ReadonlyMap<string, Value> = new Map(Object.entries(renamed)
  .flatMap(([here, others]) => others.split(' ').map((other) => [other, read(here)[0] ?? null] as const)))

const counter = '(let ((n 0)) (defun next () (setq n (+ n 1))))'
/** (define x 4), (define (rush n) …) or (define rush (lambda (n) …)). */
function defined([what = null, ...rest]: readonly Value[]): Value | undefined {
  const [value] = rest
  if (value === undefined) return undefined
  if (isList(what)) return isName(what[0]) ? [name('defun'), what[0], what.slice(1), ...rest] : undefined
  const made = isList(value) && isName(value[0]) && value[0].text === 'lambda' && value.length > 2
  return made ? [name('defun'), what, ...value.slice(1)] : [name('defvar'), what, value]
}
/** In Scheme (set! flow 18) could be a setting too. Here that is (flow 18). */
const assigned: Word['here'] = (args, isSetting) => {
  const [what, value] = args
  return isName(what) && value !== undefined && isSetting(what.text) ? [what, value] : [name('setq'), ...args]
}
const said: readonly (readonly [words: string, Word])[] = [
  ['quit exit', { say: '(bye) closes the window.', fill: '(bye)' }],
  ['print prin1 princ format display write', { say: 'An answer prints itself, and (list a b) shows several.' }],
  ['define', { here: defined, say: 'Here that is (defvar calm 4), or (defun rush (n) (flow n)).' }],
  ['set!', { here: assigned }],
  ['zerop zero?', { here: ([n]) => n === undefined ? undefined : [name('='), n, 0], say: 'Here that is (= n 0).' }],
  ['case', { say: 'Here that is (cond ((eq x 1) "one") (t "more")).' }],
  ['loop do while for', { say: 'To repeat something there is (dotimes (i 5) …), or (dolist (x l) …) for a list.' }],
  ['labels flet letrec', { say: 'A function gets a name of its own with (defun).' }],
  ['defmacro define-syntax', { say: '(defun) makes a function of your own, and macros don’t exist here.' }],
  ['defclass defstruct defmethod make-instance', { say: `A function in a (let) can remember things instead: ${counter}.`, fill: counter }],
  ['load', { say: '(scene "lamp street") loads a scene.', fill: '(scene "lamp street")' }],
  ['sleep', { say: 'Nothing waits here, but (flow 18 :over 4) takes 4 seconds.', fill: '(flow 18 :over 4)' }],
]
const words: ReadonlyMap<string, Word> = new Map([
  ...[...names].map(([word, same]): [string, Word] => [word, { here: (args) => [same, ...args] }]),
  ...said.flatMap(([all, word]) => all.split(' ').map((one): [string, Word] => [one, word])),
])
/** Every word with a hint. */
export const foreignWords: readonly string[] = [...words.keys()]

/** The first form in the line that passes. */
function called(forms: readonly Value[], test: (form: readonly Value[]) => boolean): readonly Value[] | undefined {
  for (const form of forms) {
    if (!isList(form)) continue
    const found = test(form) ? form : called(form, test)
    if (found) return found
  }
  return undefined
}
const is = (value: Value | undefined, text: string) => isName(value) && value.text === text
/** The same form with a word as it is here. */
function translated(form: Value, word: string, here: (args: readonly Value[]) => Value | undefined): Value {
  const same = names.get(word)
  if (is(form, word) && same !== undefined) return same
  if (!isList(form)) return form
  const [head, ...args] = form.map((item, i) => i ? translated(item, word, here) : item)
  if (head === undefined) return form
  return (is(head, word) ? here(args) : undefined) ?? [is(head, word) ? head : translated(head, word, here), ...args]
}
function oddLet(program: readonly Value[], { text, message }: UnknownName): Line {
  if (text === 'over') return { wrong: true, text: `Here is one: ${counter}. Then (next) counts.`, fill: counter }
  const [, , values] = called(program, ([head, first]) => is(head, 'let') && is(first, text)) ?? []
  // Scheme can give a (let) a name, to go round again.
  return { wrong: true, text: values && isList(values) ? 'A loop with a name is a function here: (defun down (n) (when (> n 0) (down (- n 1)))).' : message }
}
function wordHint({ text: wanted }: UnknownName, program: readonly Value[], isSetting: (name: string) => boolean): Line | undefined {
  const word = words.get(wanted)
  if (!word) return undefined
  const { say = '', fill } = word
  const here = (args: readonly Value[]) => word.here?.(args, isSetting)
  const form = called(program, ([head]) => is(head, wanted))
  const own = form && here(form.slice(1))
  const short = own && oneLine(own, 60)
  const same = names.get(wanted)
  const text = short ? `Here that is ${short}.`
    : same !== undefined ? `${wanted} is ${show(same)} here.`
    // Deep in a function, so the line alone doesn't tell which word it is.
    : form || is(program[0], wanted) ? say : `There is no ${wanted}. ${say}`
  const before = program.map(layout).join('\n')
  const after = program.map((each) => layout(translated(each, wanted, here))).join('\n')
  const put = after === before ? fill : after
  return { wrong: true, text, ...(put !== undefined && { fill: put }) }
}
/** What to type here for a word that other Lisps have. A click puts the whole
 * line at the prompt, with that word as it is here. */
export function hint(error: UnknownName, program: readonly Value[], isSetting: (name: string) => boolean): Line | undefined {
  try {
    return error.use === 'let' ? oddLet(program, error) : wordHint(error, program, isSetting)
  } catch { return undefined /* The line is too long to look through. */ }
}
