/** A small Lisp. It knows numbers, text, lists and functions, and nothing about
 * waterfalls. A `World` supplies every other name. */
export class Name {
  constructor(readonly text: string) {}
}
/** Two values joined by (cons 1 2), where the second is not a list. */
export class Pair {
  constructor(readonly car: Value, readonly cdr: Value) {}
}
export interface Lambda {
  readonly params: readonly string[]
  readonly body: readonly Value[]
  /** What it remembers from where it was made. */
  readonly scope: Scope | undefined
}
export type Value = number | string | true | null | Name | Pair | Lambda | readonly Value[]
/** The last thing a function has to do. It is handed back instead of worked
 * out inside, so a function that ends by calling itself can go on for as long
 * as it likes. */
class Rest {
  constructor(readonly form: Value, readonly scope: Scope) {}
}
/** Counts work against the limit of a line. */
export type Spend = (steps: number) => void
type Work = (args: readonly Value[], spend: Spend) => Value
/** Functions that come from outside. Undefined means there is no such name. */
export type World = (name: string) => Work | undefined
interface Scope {
  readonly values: Map<string, Value>
  readonly above: Scope | undefined
}

export const isList = (value: Value): value is readonly Value[] => Array.isArray(value)
export const isName = (value: Value | undefined): value is Name => value instanceof Name
export const isLambda = (value: Value | undefined): value is Lambda => !!value && typeof value === 'object' && 'params' in value
/** A function as people type it, after (defun name or (lambda. */
export const asTyped = ({ params, body }: Lambda): readonly [readonly Value[], ...Value[]] => [params.map((name) => new Name(name)), ...body]
/** A list can hold itself many times over, so each is looked into once. */
export function holdsLambda(value: Value, seen = new Set<Value>()): boolean {
  if (isLambda(value)) return true
  if (seen.has(value) || !(isList(value) || value instanceof Pair)) return false
  seen.add(value)
  return isList(value) ? value.some((item) => holdsLambda(item, seen)) : holdsLambda(value.car, seen) || holdsLambda(value.cdr, seen)
}
/** The empty list and nil are the same thing, as in any Lisp. */
const truth = (value: Value) => value !== null && !(isList(value) && !value.length)

const longest = 10_000
/** Whether a name is one of a fixed few. */
const among = <T extends string>(names: readonly T[], name: string): name is T => (names as readonly string[]).includes(name)
const quoted = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"`
/** Text that reads back as the same value. A list can hold itself many times
 * over, so there is an end to what is written out. */
export function show(value: Value): string {
  let left = longest
  const text = (item: Value) => {
    if (--left < 0) throw Error('That is too long to write out.')
    return written(item, text)
  }
  return text(value)
}
function written(value: Value, show: (value: Value) => string): string {
  if (value === null || (isList(value) && !value.length)) return 'nil'
  if (value === true) return 't'
  if (typeof value === 'number') return String(Number(value.toPrecision(12)))
  if (typeof value === 'string') return quoted(value)
  if (isName(value)) return value.text
  if (isList(value)) return `(${value.map(show).join(' ')})`
  if (value instanceof Pair) {
    const parts = [show(value.car)]
    let { cdr } = value
    for (; cdr instanceof Pair; cdr = cdr.cdr) parts.push(show(cdr.car))
    return `(${parts.join(' ')} . ${show(cdr)})`
  }
  return `(lambda (${value.params.join(' ')}) ${value.body.map(show).join(' ')})`
}

const token = /\s+|;[^\n]*|"((?:\\[\s\S]|[^"\\])*)"?|([()]|#?')|([^\s()'";]+)/g
/** A list still being read, with the quote marks before it. */
interface Open {
  readonly list: Value[]
  readonly marks: readonly string[]
  readonly outer: Open | undefined
}
/** Every form in the text. Parentheses still open at the end close themselves. */
export function read(text: string): Value[] {
  const top: Value[] = []
  let open: Open = { list: top, marks: [], outer: undefined }
  let marks: string[] = []
  const add = (value: Value, before: readonly string[]) => {
    open.list.push(before.reduce<Value>((form, mark) => [new Name(mark), form], value))
    marks = []
  }
  const close = (outer: Open) => {
    const { list, marks: before } = open
    open = outer
    add(joined(list), before)
  }
  for (const [, string, mark, word] of text.matchAll(token)) {
    if (mark === "'") marks.unshift('quote')
    else if (mark === "#'") marks.unshift('function')
    else if (mark === '(') {
      open = { list: [], marks, outer: open }
      marks = []
    } else if (mark === ')') {
      if (!open.outer) throw Error('There is one ) too many.')
      close(open.outer)
    } else if (string !== undefined) add(string.replace(/\\([\s\S])/g, '$1'), marks)
    else if (word !== undefined) add(atom(word), marks)
  }
  while (open.outer) close(open.outer)
  return top
}
/** Where the caret is: the word or text it is in, and what stands before it in
 * the same parentheses. */
export interface Place {
  readonly from: number
  readonly to: number
  /** The part of it before the caret. */
  readonly typed: string
  /** Set inside quotes. Text at the end of a line may still be open. */
  readonly text: 'open' | 'closed' | undefined
  /** After ' or #', where a name is meant and not its value. */
  readonly marked: boolean
  readonly before: readonly string[]
  readonly nested: boolean
  /** The parentheses around these, outermost first. */
  readonly outer: readonly Around[]
}
/** What stands before a list, in the parentheses around it. */
export interface Around {
  readonly before: readonly string[]
  /** The list has a ' and is no call. */
  readonly quoted: boolean
}
/** Undefined inside a comment. */
export function placeAt(source: string, caret: number): Place | undefined {
  const outer: Around[] = []
  let before: string[] = []
  let marked = false
  const here = (from: number, to: number, text?: Place['text']): Place =>
    ({ from, to, typed: source.slice(from, caret), text, marked, before, nested: outer.length > 0, outer })
  for (const { 0: all, 1: string, 2: mark, 3: word, index } of source.matchAll(token)) {
    if (index >= caret) break
    const end = index + all.length
    if (string !== undefined) {
      const closed = all.length === string.length + 2
      if (!closed || caret < end) return here(index + 1, closed ? end - 1 : caret, closed ? 'closed' : 'open')
      before.push(all)
    } else if (word !== undefined) {
      if (caret <= end) return here(index, end)
      before.push(word)
    } else if (mark === '(') {
      outer.push({ before, quoted: marked })
      before = []
    } else if (mark === ')') before = [...outer.pop()?.before ?? [], '()']
    else if (all.startsWith(';') && caret <= end) return undefined
    marked = !!mark?.endsWith("'")
  }
  return here(caret, caret)
}
/** (1 . 2) is a pair. (1 . (2 3)) is the list (1 2 3). */
function joined(list: readonly Value[]): Value {
  const dot = list.findIndex((item) => isName(item) && item.text === '.')
  if (dot < 0) return list
  if (dot === 0 || dot !== list.length - 2) throw Error('A dot goes before the last value, as in (1 . 2).')
  return list.slice(0, dot).reduceRight<Value>((rest, first) => cons(first, rest), list.at(-1) ?? null)
}
function atom(word: string): Value {
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(word)) return Number(word)
  const name = word.toLowerCase()
  return name === 'nil' ? null : name === 't' ? true : new Name(name)
}

const number = (name: string, value: Value | undefined) => {
  if (typeof value === 'number') return value
  throw Error(value === undefined ? `(${name}) needs a number.` : `(${name}) works on numbers, not ${show(value)}.`)
}
const numbers = (name: string, args: readonly Value[], least = 1) => {
  if (args.length < least) throw Error(`(${name}) needs ${least === 1 ? 'a number' : `${least} numbers`}.`)
  return args.map((value) => number(name, value))
}
const listOf = (name: string, value: Value | undefined) => {
  if (value === null) return []
  if (value !== undefined && isList(value)) return value
  throw Error(`(${name}) needs a list.`)
}
/** Joining a list to itself doubles it, so lists have a longest length. */
const grown = (list: readonly Value[]) => {
  if (list.length > longest) throw Error('That list is too long.')
  return list
}
function cons(first: Value, rest: Value): Value {
  if (rest === null) return [first]
  return isList(rest) ? grown([first, ...rest]) : new Pair(first, rest)
}
const car = (name: string, value: Value | undefined) => value instanceof Pair ? value.car : listOf(name, value)[0] ?? null
const cdr = (name: string, value: Value | undefined) => value instanceof Pair ? value.cdr : listOf(name, value).slice(1)
/** cadr is the car of the cdr, and so on up to three letters. */
const paths = ['a', 'd'].flatMap((x) => ['a', 'd'].flatMap((y) => [x + y, `a${x}${y}`, `d${x}${y}`]))
const single = (name: string, work: (n: number) => number) => ([n]: readonly Value[]) => work(number(name, n))
const fold = (name: string, step: (a: number, b: number) => number) => (args: readonly Value[]) => numbers(name, args).reduce((a, b) => step(a, b))
const yes = (test: boolean) => test || null
const inOrder = (name: string, test: (a: number, b: number) => boolean) => (args: readonly Value[]) =>
  {
    const all = numbers(name, args, 2)
    return yes(all.slice(1).every((n, i) => test(all[i] ?? n, n)))
  }
const isEmpty = (value: Value) => value === null || (isList(value) && !value.length)
const rounded = (n: number) => Number(n.toPrecision(12))
function same(a: Value, b: Value, spend: Spend): boolean {
  spend(1)
  if (a === b) return true
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b)
  if (typeof a === 'number' && typeof b === 'number') return rounded(a) === rounded(b)
  if (isName(a) && isName(b)) return a.text === b.text
  if (a instanceof Pair && b instanceof Pair) return same(a.car, b.car, spend) && same(a.cdr, b.cdr, spend)
  return isList(a) && isList(b) && a.length === b.length && a.every((item, i) => same(item, b[i] ?? null, spend))
}

const builtins: Record<string, Work> = {
  '+': (args) => args.length ? fold('+', (a, b) => a + b)(args) : 0,
  '*': (args) => args.length ? fold('*', (a, b) => a * b)(args) : 1,
  '-': (args) => args.length === 1 ? -number('-', args[0]) : fold('-', (a, b) => a - b)(args),
  '/': (args) => {
    const all = numbers('/', args, 2)
    if (all.slice(1).includes(0)) throw Error('That divides by zero.')
    return all.reduce((a, b) => a / b)
  },
  min: fold('min', Math.min),
  max: fold('max', Math.max),
  '<': inOrder('<', (a, b) => a < b),
  '>': inOrder('>', (a, b) => a > b),
  '<=': inOrder('<=', (a, b) => a <= b),
  '>=': inOrder('>=', (a, b) => a >= b),
  '=': inOrder('=', (a, b) => a === b),
  '1+': single('1+', (n) => n + 1),
  '1-': single('1-', (n) => n - 1),
  abs: single('abs', Math.abs),
  floor: single('floor', Math.floor),
  round: single('round', Math.round),
  mod: ([left, right]) => {
    const a = number('mod', left)
    const b = number('mod', right)
    if (!b) throw Error('That divides by zero.')
    return a - b * Math.floor(a / b)
  },
  eq: ([a = null, b = null], spend) => yes(same(a, b, spend)),
  equal: ([a = null, b = null], spend) => yes(same(a, b, spend)),
  not: ([value = null]) => yes(!truth(value)),
  null: ([value = null]) => yes(!truth(value)),
  atom: ([value = null]) => yes(!truth(value) || !(isList(value) || value instanceof Pair)),
  listp: ([value = null]) => yes(value === null || isList(value) || value instanceof Pair),
  consp: ([value = null]) => yes(truth(value) && (isList(value) || value instanceof Pair)),
  numberp: ([value]) => yes(typeof value === 'number'),
  stringp: ([value]) => yes(typeof value === 'string'),
  /** A whole number below n, or any number below a fraction such as 2.5. */
  random: ([below]) => {
    const n = number('random', below)
    return Number.isInteger(n) ? Math.floor(Math.random() * n) : Math.random() * n
  },
  list: (args) => args,
  length: ([list]) => listOf('length', list).length,
  car: ([list]) => car('car', list),
  cdr: ([list]) => cdr('cdr', list),
  ...Object.fromEntries(paths.map((path) => [`c${path}r`, ([list = null]: readonly Value[]) =>
    [...path].reduceRight<Value>((value, letter) => (letter === 'a' ? car : cdr)(`c${path}r`, value), list)])),
  first: ([list]) => car('first', list),
  rest: ([list]) => cdr('rest', list),
  last: ([list]) => listOf('last', list).slice(-1),
  cons: ([first = null, rest = null]) => cons(first, rest),
  append: (args) => grown(([] as Value[]).concat(...args.map((list) => listOf('append', list)))),
  reverse: ([list]) => [...listOf('reverse', list)].reverse(),
  member: ([item = null, list], spend) => {
    const all = listOf('member', list)
    const at = all.findIndex((value) => same(value, item, spend))
    return at < 0 ? null : all.slice(at)
  },
  assoc: ([key = null, list], spend) => listOf('assoc', list).find((entry) => truth(entry) && same(car('assoc', entry), key, spend)) ?? null,
  nth: ([n, list]) => listOf('nth', list)[number('nth', n)] ?? null,
}
/** The most values these can use. The others take any number. */
const most: ReadonlyMap<string, number> = new Map([
  ...['1+', '1-', 'abs', 'floor', 'round', 'not', 'null', 'atom', 'listp', 'consp', 'numberp', 'stringp', 'random', 'length',
    'car', 'cdr', 'first', 'rest', 'last', 'reverse', ...paths.map((path) => `c${path}r`)].map((name) => [name, 1] as const),
  ...['mod', 'eq', 'equal', 'cons', 'member', 'assoc', 'nth'].map((name) => [name, 2] as const),
])
const takes = (title: string, count: number, given: number) => Error(`${title} takes ${count || 'no'} value${count === 1 ? '' : 's'}, not ${given}.`)
/** These run a function they are given, by name or as a (lambda). */
const callers = ['funcall', 'apply', 'mapcar', 'reduce', 'remove-if', 'remove-if-not'] as const
type Caller = typeof callers[number]
const forms = ['quote', 'function', 'if', 'cond', 'when', 'unless', 'and', 'or', 'let', 'let*', 'progn', 'dotimes', 'dolist', 'setq', 'defvar', 'lambda', 'defun'] as const
type Form = typeof forms[number]
/** The names that belong to the language. */
export const words: readonly string[] = [...forms, ...callers, ...Object.keys(builtins)]

/** What one line may do: about 30 ms of plain work. */
export const steps = 300_000
const tooLong = `That was still going after ${steps.toLocaleString('en')} steps, so I stopped it.`
const depth = 1000

export class Lisp {
  readonly functions = new Map<string, Lambda>()
  private readonly globals: Scope = { values: new Map(), above: undefined }
  private readonly locals: Scope = { values: new Map(), above: this.globals }
  /** Locals of scenes before this one, to say where they went. */
  private readonly gone = new Map<string, Value>()
  private restoring = false
  private left = 0
  private deep = 0
  constructor(private readonly world: World) {}

  /** The value of the last form. `after` hears about each one in turn. */
  run(program: readonly Value[], after?: (form: Value, value: Value) => void): Value {
    this.left = steps
    this.deep = 0
    let last: Value = null
    for (const form of program) {
      last = this.value(form, this.locals)
      after?.(form, last)
    }
    return last
  }
  /** Make again what was saved. A name that has come to mean something since
   * stays theirs, until they forget it. */
  restore(program: readonly Value[]) {
    this.restoring = true
    try { this.run(program) } finally { this.restoring = false }
  }
  /** What (defvar) made. */
  get globalNames(): readonly string[] {
    return [...this.globals.values.keys()]
  }
  /** What (setq) made at the prompt, for this scene. */
  get localNames(): readonly string[] {
    return [...this.locals.values.keys()]
  }
  /** Another scene is here, and the locals go with the last one. */
  leave() {
    for (const [name, value] of this.locals.values) this.gone.set(name, value)
    this.locals.values.clear()
  }
  /** Whether there was anything by that name. */
  forget(name: string) {
    return [this.functions, this.globals.values, this.locals.values].map((names) => names.delete(name)).includes(true)
  }
  /** Everything a line can change, for putting it back. A function can wait in
   * a list, or in what another function remembers. */
  get state(): readonly Map<string, unknown>[] {
    const all = new Set<Map<string, Value>>(), seen = new Set<Value>()
    const left: Value[] = [...this.functions.values()]
    const look = (values: Map<string, Value>) => {
      if (all.has(values)) return
      all.add(values)
      for (const value of values.values()) left.push(value)
    }
    look(this.globals.values)
    look(this.locals.values)
    for (let value = left.pop(); value !== undefined; value = left.pop()) {
      if (!value || typeof value !== 'object' || seen.has(value)) continue
      seen.add(value)
      if (isLambda(value)) for (let at = value.scope; at; at = at.above) look(at.values)
      else if (isList(value)) for (const item of value) left.push(item)
      else if (value instanceof Pair) left.push(value.car, value.cdr)
    }
    return [this.functions, this.gone, ...all]
  }
  /** Text that makes every function and global again, by name. The names say
   * setq because that made globals once. */
  get sources(): ReadonlyMap<string, string> {
    const all = new Map<string, string>()
    for (const [name, made] of this.functions) all.set(`defun ${name}`, this.source(name, made))
    for (const [name, value] of this.globals.values) try { all.set(`setq ${name}`, `(defvar ${name} ${this.again(value)})`) } catch { /* It can't be written down. */ }
    return all
  }
  /** Functions from one (let) share what it holds, so each is written down
   * with the others. */
  private source(name: string, made: Lambda) {
    const all = made.scope === this.locals ? [[name, made] as const]
      : [...new Map(this.functions).set(name, made)].filter(([, { scope }]) => scope === made.scope)
    return this.remembering(all.map(([, one]) => one), all.map(([own, { params, body }]) => `(defun ${own} (${params.join(' ')}) ${body.map(show).join(' ')})`).join(' '))
  }
  private again(value: Value, inside: readonly Lambda[] = []): string {
    if (isLambda(value)) return this.remembering([value], show(value), inside)
    if (holdsLambda(value)) return this.remade(value, inside)
    return (value && typeof value === 'object' ? "'" : '') + show(value)
  }
  /** A list with functions in it is built again. A quote would leave only their text. */
  private remade(value: Value, inside: readonly Lambda[]): string {
    let left = longest
    const text = (item: Value): string => {
      if (--left < 0) throw Error('That is too long to write out.')
      if (item instanceof Pair) return `(cons ${text(item.car)} ${text(item.cdr)})`
      return isList(item) ? `(list ${item.map(text).join(' ')})` : this.again(item, inside)
    }
    return text(value)
  }
  /** Puts the text of functions from one place into a (let) with the values
   * they remember. */
  private remembering(made: readonly Lambda[], text: string, inside: readonly Lambda[] = []): string {
    if (made.some((one) => inside.includes(one))) throw Error('That function remembers itself, so it can’t be saved. Use (defun).')
    const used = new Set<string>()
    for (const { params, body } of made) {
      const look = (value: Value) => {
        if (isName(value)) { if (!params.includes(value.text)) used.add(value.text) }
        else if (isList(value)) value.forEach(look)
      }
      body.forEach(look)
    }
    const kept: string[] = []
    for (let at = made[0]?.scope; at && at !== this.locals; at = at.above)
      for (const [name, value] of at.values) if (used.delete(name)) kept.push(`(${name} ${this.again(value, [...inside, ...made])})`)
    return kept.length ? `(let (${kept.join(' ')}) ${text})` : text
  }
  private readonly spend: Spend = (count) => {
    this.left -= count
    if (this.left < 0) throw Error(tooLong)
  }
  has(name: string) {
    return this.functions.has(name) || words.includes(name) || !!this.world(name)
  }
  holds(name: string) {
    return !!this.find(name, this.locals)
  }
  /** Whether a call by that name runs something people made. */
  runs(name: string) {
    return this.functions.has(name) || isLambda(this.find(name, this.locals)?.values.get(name))
  }
  /** What a name stands for at the prompt, and whether it does in every scene. */
  kept(name: string) {
    const home = this.find(name, this.locals)
    const value = home?.values.get(name)
    return value === undefined ? undefined : { value, everywhere: home === this.globals }
  }
  /** The (let)s a function was made in, from the inside out. */
  around({ scope }: Lambda): readonly ReadonlyMap<string, Value>[] {
    const all: ReadonlyMap<string, Value>[] = []
    for (let at = scope; at && at !== this.locals; at = at.above) all.push(at.values)
    return all
  }
  private define(name: string, params: Value | undefined, body: readonly Value[], scope: Scope) {
    if (words.includes(name) || (!this.restoring && !this.functions.has(name) && this.world(name))) throw Error(`${name} already means something. Pick another name.`)
    const made = this.lambda(params, body, scope)
    // It is saved as text, so it has to fit.
    this.source(name, made)
    this.functions.set(name, made)
  }
  /** Why a name means nothing here. It may have gone with its scene. */
  missing(name: string, otherwise: Error) {
    const last = this.gone.get(name)
    if (last === undefined) return otherwise
    let text = '…'
    try { text = this.again(last) } catch { /* It can't be written down. */ }
    return Error(`${name} belonged to the last scene. (defvar ${name} ${text.length > 60 ? '…' : text}) keeps it.`)
  }

  /** Every form in turn. The last one is left to do. */
  private body(forms: readonly Value[], scope: Scope): Value | Rest {
    if (!forms.length) return null
    for (const form of forms.slice(0, -1)) this.value(form, scope)
    return new Rest(forms.at(-1) ?? null, scope)
  }
  private finish(step: Value | Rest): Value {
    return step instanceof Rest ? this.value(step.form, step.scope) : step
  }
  private lambda(params: Value | undefined, body: readonly Value[], scope: Scope | undefined): Lambda {
    const names = listOf('defun', params)
    if (!names.every(isName)) throw Error('The names it takes go in parentheses, such as (defun rush (n) (flow n)).')
    return { params: names.map((name) => name.text), body, scope }
  }
  private find(name: string, scope: Scope | undefined): Scope | undefined {
    for (let at = scope; at; at = at.above) if (at.values.has(name)) return at
  }
  private value(start: Value, home: Scope): Value {
    if (++this.deep > depth) throw Error('That calls itself too many times.')
    try {
      let step = this.step(start, home)
      while (step instanceof Rest) step = this.step(step.form, step.scope)
      return step
    } finally {
      this.deep--
    }
  }
  private step(form: Value, scope: Scope): Value | Rest {
    this.spend(1)
    if (isName(form)) {
      if (form.text.startsWith(':')) return form
      const home = this.find(form.text, scope)
      if (home) return home.values.get(form.text) ?? null
      throw this.missing(form.text, this.has(form.text) ? Error(`${form.text} goes in parentheses: (${form.text})`) : new UnknownName(form.text, 'value'))
    }
    if (!isList(form) || !form.length) return form
    const [head = null, ...rest] = form
    if (isName(head) && among(forms, head.text)) return this.special(head.text, rest, scope)
    const args = () => rest.map((item) => this.value(item, scope))
    if (!isName(head)) return this.apply(this.value(head, scope), args(), 'It')
    const { text } = head
    const local = this.find(text, scope)?.values.get(text)
    if (isLambda(local)) return this.apply(local, args(), `(${text})`)
    if (!this.has(text)) throw this.missing(text, new UnknownName(text))
    return this.call(text, args())
  }
  private call(name: string, args: readonly Value[]): Value | Rest {
    const made = this.functions.get(name)
    if (made) return this.apply(made, args, `(${name})`)
    if (among(callers, name)) return this.pass(name, args)
    const work = Object.hasOwn(builtins, name) ? builtins[name] : this.world(name)
    const count = most.get(name)
    if (count !== undefined && args.length > count) throw takes(`(${name})`, count, args.length)
    if (work) {
      const value = work(args, this.spend)
      // Copying a long list is work too.
      if (isList(value)) this.spend(value.length >> 6)
      return value
    }
    throw among(forms, name) ? Error(`${name} can’t be passed along like a function.`) : new UnknownName(name)
  }
  private pass(name: Caller, [fn = null, ...rest]: readonly Value[]): Value | Rest {
    if (name === 'funcall') return this.apply(fn, rest, 'It')
    if (name === 'apply') return this.apply(fn, [...rest.slice(0, -1), ...listOf(name, rest.at(-1))], 'It')
    const run = (...args: readonly Value[]) => {
      this.spend(1)
      return this.finish(this.apply(fn, args, 'It'))
    }
    const [list = [], ...others] = rest.map((item) => listOf(name, item))
    switch (name) {
      case 'mapcar': return list.slice(0, Math.min(list.length, ...others.map((other) => other.length))).map((item, i) => run(item, ...others.map((other) => other[i] ?? null)))
      case 'reduce': return list.length ? list.reduce((all, item) => run(all, item)) : null
      default: return list.filter((item) => truth(run(item)) === (name === 'remove-if-not'))
    }
  }
  private apply(fn: Value, args: readonly Value[], title: string): Value | Rest {
    if (isName(fn)) return this.call(fn.text, args)
    if (!isLambda(fn)) throw Error(`${show(fn)} is not a function.`)
    const { params, body, scope } = fn
    if (args.length !== params.length) throw takes(title, params.length, args.length)
    return this.body(body, { values: new Map(params.map((name, i) => [name, args[i] ?? null])), above: scope ?? this.locals })
  }
  private special(form: Form, rest: readonly Value[], scope: Scope): Value | Rest {
    const [first = null, second = null, ...more] = rest
    switch (form) {
      case 'quote': return first
      case 'progn': return this.body(rest, scope)
      case 'if':
        if (rest.length > 3) throw Error('(if) looks like (if (< n 2) "yes" "no").')
        return new Rest(truth(this.value(first, scope)) ? second : more[0] ?? null, scope)
      case 'function': return isName(first) ? first : this.value(first, scope)
      case 'when': return truth(this.value(first, scope)) ? this.body(rest.slice(1), scope) : null
      case 'unless': return truth(this.value(first, scope)) ? null : this.body(rest.slice(1), scope)
      case 'and': case 'or': {
        if (!rest.length) return form === 'and' || null
        for (const item of rest.slice(0, -1)) {
          const value = this.value(item, scope)
          if (truth(value) === (form === 'or')) return value
        }
        return new Rest(rest.at(-1) ?? null, scope)
      }
      case 'cond': {
        for (const clause of rest) {
          const [test = null, ...body] = listOf('cond', clause)
          const found = this.value(test, scope)
          if (truth(found)) return body.length ? this.body(body, scope) : found
        }
        return null
      }
      case 'lambda':
        if (!rest.length) throw Error('(lambda) looks like (lambda (n) (* n 2)).')
        return this.lambda(first, rest.slice(1), scope)
      case 'let': case 'let*': {
        if (isName(first)) throw new UnknownName(first.text, 'let')
        // In let* each value can use the ones before it.
        const inner: Scope = { values: new Map(), above: scope }
        const values = listOf(form, first).map((pair): [string, Value] => {
          const [name, value = null] = isList(pair) ? pair : [pair]
          if (!isName(name)) throw Error(`(${form}) looks like (${form} ((n 5)) (flow n)).`)
          const found = this.value(value, form === 'let' ? scope : inner)
          if (form === 'let*') inner.values.set(name.text, found)
          return [name.text, found]
        })
        for (const [name, value] of values) inner.values.set(name, value)
        return this.body(rest.slice(1), inner)
      }
      case 'dolist': {
        const [name, list = null] = listOf('dolist', first)
        if (!isName(name)) throw Error('(dolist) looks like (dolist (x (list 1 2 3)) …).')
        for (const item of listOf('dolist', this.value(list, scope))) {
          this.spend(1)
          this.finish(this.body(rest.slice(1), { values: new Map([[name.text, item]]), above: scope }))
        }
        return null
      }
      case 'dotimes': {
        const [name, count = null] = listOf('dotimes', first)
        if (!isName(name)) throw Error('(dotimes) looks like (dotimes (i 5) …).')
        const times = number('dotimes', this.value(count, scope))
        for (let i = 0; i < times; i++) {
          this.spend(1)
          this.finish(this.body(rest.slice(1), { values: new Map([[name.text, i]]), above: scope }))
        }
        return null
      }
      case 'setq': {
        // (setq a 1 b 2) sets both, one after the other. (setq a) alone is nil.
        if (rest.length > 1 && rest.length % 2) throw Error('(setq) looks like (setq n 5).')
        let value: Value = null
        for (let i = 0; i < (rest.length || 1); i += 2) {
          const name = rest[i]
          if (!isName(name)) throw Error('(setq) looks like (setq n 5).')
          value = this.value(rest[i + 1] ?? null, scope)
          ;(this.find(name.text, scope) ?? this.locals).values.set(name.text, value)
        }
        return value
      }
      case 'defvar': {
        if (!isName(first) || rest.length !== 2) throw Error('(defvar) looks like (defvar calm 4).')
        this.globals.values.set(first.text, this.value(second, scope))
        this.locals.values.delete(first.text)
        return first
      }
      case 'defun':
        if (!isName(first) || rest.length < 3) throw Error('(defun) looks like (defun storm () (rain 90) (wind 3)).')
        this.define(first.text, second, more, scope)
        return first
    }
  }
}

const unknown = {
  function: (name: string) => `There is no ${name}.`,
  value: (name: string) => `${name} has no value.`,
  let: () => '(let) looks like (let ((n 5)) (flow n)).',
}
/** A name that stands for nothing here, and where it stood: called, read, or
 * where (let) has its values. */
export class UnknownName extends Error {
  constructor(readonly text: string, readonly use: keyof typeof unknown = 'function') {
    super(unknown[use](text))
  }
}
