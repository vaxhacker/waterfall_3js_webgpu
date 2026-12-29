import { token, tooMany } from '@waterfallsim/studio/scene/lisp-parens'

/** A small Lisp. It knows numbers, text, lists and functions, and nothing about
 * waterfalls. A `World` supplies every other name. */
export class Name {
  constructor(readonly text: string) {}
}
/** A reference such as #'flow is callable in a parameter or variable.
 * The quoted name 'flow stays data until explicitly passed to funcall. */
export class FunctionName {
  constructor(readonly name: Name) {}
}
/** Two values joined by (cons 1 2), where the second is not a list. */
export class Pair {
  constructor(readonly car: Value, readonly cdr: Value) {}
}
export interface Lambda {
  readonly params: readonly string[]
  /** For the last of them, what they are when nothing is given. */
  readonly defaults: readonly Value[]
  readonly body: readonly Value[]
  /** What it remembers from where it was made. */
  readonly scope: Scope | undefined
  /** It comes from a save, maybe of a version with fewer rules. */
  readonly saved?: boolean
}
export type Value = number | string | true | null | Name | FunctionName | Pair | Lambda | readonly Value[]
/** The last thing a function has to do. It is handed back instead of worked
 * out inside, so a function that ends by calling itself can go on for as long
 * as it likes. */
class Rest {
  constructor(readonly form: Value, readonly scope: Scope) {}
}
/** Counts work against the limit of a line. */
export type Spend = (steps: number) => void
/** A world may offer a way to display a result. Only the listener sees
 * this view. Calculations, bindings and saved definitions get the value. */
export class Presented<View> {
  constructor(readonly value: Value, readonly view: View) {}
}
type Result<View> = Value | Presented<View>
type Step<View> = Result<View> | Rest
const plain = (result: Result<unknown>): Value => result instanceof Presented ? result.value : result
type Work<View = never> = (args: readonly Value[], spend: Spend) => Result<View>
/** Functions that come from outside. Undefined means there is no such name. */
export type World<View = unknown> = (name: string) => Work<View> | undefined
type Values = Map<string, Value>
interface Scope {
  readonly values: Values
  readonly above: Scope | undefined
  /** In here a saved function runs. */
  readonly saved?: boolean | undefined
}

export const isList = (value: Value): value is readonly Value[] => Array.isArray(value)
export const isName = (value: Value | undefined): value is Name => value instanceof Name
export const isLambda = (value: Value | undefined): value is Lambda => !!value && typeof value === 'object' && 'params' in value
const callable = (value: Value | undefined) => value instanceof FunctionName || isLambda(value)
/** A function as people type it, after (defun name or (lambda. */
export function asTyped({ params, defaults, body }: Lambda): readonly [readonly Value[], ...Value[]] {
  const needed = params.length - defaults.length
  const names = params.map((text, i): Value => {
    const otherwise = defaults[i - needed] ?? null
    return otherwise === null ? new Name(text) : [new Name(text), otherwise]
  })
  return [defaults.length ? [...names.slice(0, needed), new Name('&optional'), ...names.slice(needed)] : names, ...body]
}
/** A list can hold itself many times over, so each is looked into once. */
export function holdsFunction(value: Value, seen = new Set<Value>()): boolean {
  if (callable(value)) return true
  if (seen.has(value) || !(isList(value) || value instanceof Pair)) return false
  seen.add(value)
  return isList(value) ? value.some((item) => holdsFunction(item, seen)) : holdsFunction(value.car, seen) || holdsFunction(value.cdr, seen)
}
/** The empty list and nil are the same thing, as in any Lisp. */
export const isEmpty = (value: Value) => value === null || (isList(value) && !value.length)
const truth = (value: Value) => !isEmpty(value)

const longest = 10_000
/** Whether a name is one of a fixed few. */
const among = <T extends string>(names: readonly T[], name: string): name is T => (names as readonly string[]).includes(name)
const quoted = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"`
/** A list can hold itself many times over, so there is an end to what is written out. */
function upTo(most: number): Spend {
  let left = most
  return (count) => {
    left -= count
    if (left < 0) throw Error('That is too long to write out.')
  }
}
/** Display answers concisely. Code that will be read again needs every digit. */
export const show = (value: Value) => printValue(value, false)
export const sourceText = (value: Value) => printValue(value, true)
function printValue(value: Value, exact: boolean): string {
  const spend = upTo(longest)
  const text = (item: Value) => {
    spend(1)
    return written(item, text, exact)
  }
  return text(value)
}
/** The text of a function after (defun name or (lambda. */
function code(made: Lambda, show: (value: Value) => string): string {
  const [params, ...body] = asTyped(made)
  return `(${params.map(show).join(' ')}) ${body.map(show).join(' ')}`
}
function written(value: Value, show: (value: Value) => string, exact: boolean): string {
  if (value === null) return 'nil'
  if (value === true) return 't'
  if (typeof value === 'number') return String(exact ? value : rounded(value))
  if (typeof value === 'string') return quoted(value)
  if (isName(value)) return value.text
  if (value instanceof FunctionName) return `#'${value.name.text}`
  if (isList(value)) return value.length ? `(${value.map(show).join(' ')})` : 'nil'
  if (value instanceof Pair) {
    const parts = [show(value.car)]
    let { cdr } = value
    for (; cdr instanceof Pair; cdr = cdr.cdr) parts.push(show(cdr.car))
    return `(${parts.join(' ')} . ${show(cdr)})`
  }
  return `(lambda ${code(value, show)})`
}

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
  const complete = () => {
    if (marks.length) throw Error(marks[0] === 'function' ? "Put a function after #'." : "Put a name or a value after '.")
  }
  const close = (outer: Open) => {
    complete()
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
      if (!open.outer) throw Error(tooMany(text))
      close(open.outer)
    } else if (string !== undefined) add(string.replace(/\\([\s\S])/g, '$1'), marks)
    else if (word !== undefined) add(atom(word), marks)
  }
  complete()
  while (open.outer) close(open.outer)
  return top
}
/** (1 . 2) is a pair. (1 . (2 3)) is the list (1 2 3). */
function joined(list: readonly Value[]): Value {
  const dot = list.findIndex((item) => isName(item) && item.text === '.')
  if (dot < 0) return list
  if (dot === 0 || dot !== list.length - 2) throw Error('A dot goes before the last value, as in (1 . 2).')
  return list.slice(0, dot).reduceRight<Value>((rest, first) => cons(first, rest), list.at(-1) ?? null)
}
function finite(n: number) {
  if (!Number.isFinite(n)) throw Error('That number is too big.')
  return n
}
function atom(word: string): Value {
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(word)) return finite(Number(word))
  const name = word.toLowerCase()
  return name === 'nil' ? null : name === 't' ? true : new Name(name)
}

/** A switch reads as t or nil. In a sum, or with = and <, it is 1 or 0. */
const number = (name: string, value: Value | undefined) => {
  if (typeof value === 'number') return value
  if (value === true) return 1
  if (value !== undefined && isEmpty(value)) return 0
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
const rounded = (n: number) => Number(n.toPrecision(12))
function same(a: Value, b: Value, spend: Spend): boolean {
  spend(1)
  if (a === b) return true
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b)
  if (typeof a === 'number' && typeof b === 'number') return rounded(a) === rounded(b)
  if (isName(a) && isName(b)) return a.text === b.text
  if (a instanceof FunctionName && b instanceof FunctionName) return a.name.text === b.name.text
  if (a instanceof Pair && b instanceof Pair) return same(a.car, b.car, spend) && same(a.cdr, b.cdr, spend)
  if (isLambda(a) && isLambda(b)) return alike(a, b, spend)
  return isList(a) && isList(b) && a.length === b.length && a.every((item, i) => same(item, b[i] ?? null, spend))
}
/** Visit only names a function needs from outside its own bindings. The same
 * lexical rules apply when checking assignments and when saving closures. */
function freeNames(params: readonly Value[], body: readonly Value[], use: (word: Name, assigned?: Value, called?: boolean) => void) {
  const own = new Set<string>()
  function within(bindings: Value, forms: readonly Value[], sequential: boolean) {
    const added: string[] = []
    const bind = (name: Value | undefined) => {
      if (!isName(name) || name.text === '&optional' || own.has(name.text)) return
      own.add(name.text)
      added.push(name.text)
    }
    const pairs = isList(bindings) ? bindings : []
    // In a plain let no initializer sees its siblings. A default argument
    // and a let* initializer can see only the earlier names.
    for (const pair of pairs) {
      if (isList(pair)) look(pair[1] ?? null)
      if (sequential) bind(isList(pair) ? pair[0] : pair)
    }
    if (!sequential) for (const pair of pairs) bind(isList(pair) ? pair[0] : pair)
    for (const form of forms) look(form)
    for (const name of added) own.delete(name)
  }
  function look(form: Value, called = false) {
    if (isName(form) && !own.has(form.text)) use(form, undefined, called)
    if (!isList(form)) return
    const [head, first = null, second = null] = form
    const word = isName(head) ? head.text : ''
    switch (word) {
      case 'quote': return
      case 'cond':
        // Each clause starts with a test, even when that test is itself a name.
        for (const clause of form.slice(1)) if (isList(clause)) for (const item of clause) look(item)
        return
      case 'function': return look(first, true)
      case 'if': case 'when': case 'unless': case 'progn': case 'and': case 'or':
        for (const item of form.slice(1)) look(item)
        return
      case 'lambda': return within(first, form.slice(2), true)
      case 'defun': return within(second, form.slice(3), true)
      case 'let': case 'let*': return within(first, form.slice(2), word === 'let*')
      case 'dolist': case 'dotimes': return within([first], form.slice(2), false)
      case 'defvar': return look(second)
      case 'setq': case 'setf':
        // Like incf and decf, a setf that already holds a function can be called.
        if (word === 'setf') look(head ?? null, true)
        for (let i = 1; i < form.length; i += 2) {
          const place = form[i], value = form[i + 1] ?? null
          if (isName(place)) {
            if (!own.has(place.text)) use(place, value)
          } else look(place ?? null)
          look(value)
        }
        return
    }
    for (let i = 0; i < form.length; i++) look(form[i] ?? null, i === 0)
  }
  within(params, body, true)
}
/** The variables a function uses from around it, by scope, from the inside out. */
export function remembered(made: Lambda, end?: Scope): (readonly [Values, readonly string[]])[] {
  const { scope } = made, used = new Set<string>()
  freeNames(asTyped(made)[0], made.body, (word) => used.add(word.text))
  const found: (readonly [Values, readonly string[]])[] = []
  for (let at = scope; at && at !== end; at = at.above) {
    const names = [...at.values.keys()].filter((name) => used.delete(name))
    if (names.length) found.push([at.values, names])
  }
  return found
}
/** A function never changes, only the variables it remembers do. So two are the
 * same when they read the same and share those, as after a reload. */
function alike(a: Lambda, b: Lambda, spend: Spend): boolean {
  if (a.params.join(' ') !== b.params.join(' ') || !same(a.defaults, b.defaults, spend) || !same(a.body, b.body, spend)) return false
  const [ours, theirs] = [remembered(a), remembered(b)]
  return ours.length === theirs.length && ours.every(([values], i) => values === theirs[i]?.[0])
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
/** These functions always take the same number of arguments. */
const arity: ReadonlyMap<string, number> = new Map([
  ...['1+', '1-', 'abs', 'floor', 'round', 'not', 'null', 'atom', 'listp', 'consp', 'numberp', 'stringp', 'random', 'length',
    'car', 'cdr', 'first', 'rest', 'last', 'reverse', ...paths.map((path) => `c${path}r`)].map((name) => [name, 1] as const),
  ...['mod', 'eq', 'equal', 'cons', 'member', 'assoc', 'nth', 'reduce', 'remove-if', 'remove-if-not'].map((name) => [name, 2] as const),
])
const takes = (title: string, most: number, given: number, least = most) =>
  Error(`${title} takes ${least === most ? most || 'no' : least ? `${least} to ${most}` : `up to ${most}`} value${most === 1 ? '' : 's'}, not ${given}.`)
/** These run a function they are given, by name or as a (lambda). */
const callers = ['funcall', 'apply', 'mapcar', 'reduce', 'remove-if', 'remove-if-not'] as const
type Caller = typeof callers[number]
const forms = ['quote', 'function', 'if', 'cond', 'when', 'unless', 'and', 'or', 'let', 'let*', 'progn', 'dotimes', 'dolist', 'setq', 'setf', 'incf', 'decf', 'defvar', 'lambda', 'defun'] as const
type Form = typeof forms[number]
/** These came later. What people had made by such a name stays theirs, until they forget it. */
const later: readonly string[] = ['setf', 'incf', 'decf']
const examples = { setf: '(setf (flow) 18)', incf: '(incf (flow) 2)', decf: '(decf (flow) 2)' } as const
/** The names that belong to the language. */
export const words: readonly string[] = [...forms, ...callers, ...Object.keys(builtins)]

/** What one line may do: about 30 ms of plain work. */
export const steps = 300_000
const tooLong = `That was still going after ${steps.toLocaleString('en')} steps, so I stopped it.`
const depth = 1000

/** Writes functions and values as text that makes them again.
 *
 * Every function and global is saved apart, because another tab may forget or
 * replace one of them. Those that share a variable say so with a mark:
 * (let (:k3f9x2 (n 3)) …) makes n in the scope of that mark, and every text with
 * the mark means the same scope. */
class Writer {
  /** The text that last said what a variable holds. */
  readonly said = new Map<Values, Map<string, string>>()
  private readonly marks: Map<Values, string>
  private name = ''
  /** Everything together ends at about what a browser keeps for a page. */
  private readonly spend = upTo(steps)
  constructor(private readonly locals: Scope, private readonly shared: Map<string, Values>) {
    this.marks = new Map([...shared].map(([mark, values]) => [values, mark]))
  }
  defun(name: string, made: Lambda) {
    this.name = `defun ${name}`
    return this.around(made, `(defun ${name} ${code(made, sourceText)})`)
  }
  defvar(name: string, value: Value) {
    this.name = `defvar ${name}`
    return `(defvar ${name} ${this.value(value)})`
  }
  value(value: Value): string {
    if (isLambda(value)) return this.around(value, sourceText(value))
    if (value instanceof FunctionName) return this.count(sourceText(value))
    if (!holdsFunction(value)) return this.count((value && typeof value === 'object' ? "'" : '') + sourceText(value))
    // A list with functions in it is built again. A quote would leave only their text.
    const spend = upTo(longest)
    const text = (item: Value): string => {
      spend(1)
      if (item instanceof Pair) return `(cons ${text(item.car)} ${text(item.cdr)})`
      return isList(item) ? `(list ${item.map(text).join(' ')})` : this.value(item)
    }
    return text(value)
  }
  private count(text: string) {
    this.spend(1 + (text.length >> 4))
    return text
  }
  /** Puts a function into a (let) with the variables it remembers. */
  private around(made: Lambda, text: string): string {
    this.count(text)
    const own: string[] = [], shared: string[] = []
    for (const [values, names] of remembered(made, this.locals)) {
      const pairs = names.filter((name) => this.isNew(values, name)).map((name) => `(${name} ${this.value(values.get(name) ?? null)})`)
      const mark = this.marks.get(values)
      if (mark) shared.unshift(mark, ...pairs)
      else own.push(...pairs)
    }
    return own.length + shared.length ? `(let (${[...own, ...shared].join(' ')}) ${text})` : text
  }
  /** Whether this text has yet to say what a variable holds. A second one that
   * uses it, or a second place in this one, gives its scope a mark. */
  private isNew(values: Values, name: string) {
    const said = this.said.get(values) ?? new Map<string, string>()
    this.said.set(values, said)
    const last = said.get(name)
    if (last !== undefined && !this.marks.has(values)) this.mark(values)
    said.set(name, this.name)
    return last !== this.name
  }
  private mark(values: Values) {
    // Another tab makes marks too, so they are not counted up.
    const mark = `:${Math.random().toString(36).slice(2, 8)}`
    this.marks.set(values, mark)
    this.shared.set(mark, values)
  }
}
/** What a Writer wrote, without what the variables hold. This stays the same
 * until someone makes the function or global anew. */
export function outline(source: string): string {
  const bare = (form: Value): Value => {
    const [head, ...rest] = isList(form) ? form : []
    if (!isName(head) || !['defvar', 'list', 'cons', 'let'].includes(head.text)) return form
    return [head, ...rest.map((item, i) => head.text === 'let' && !i ? listOf('let', item).filter(isName) : bare(item))]
  }
  return JSON.stringify(read(source).map(bare))
}

export class Lisp<View = unknown> {
  readonly functions = new Map<string, Lambda>()
  /** Explicit writes count even if a different tab removed the same value. */
  readonly written = new Set<string>()
  private readonly globals: Scope = { values: new Map(), above: undefined }
  // Keep these frames stable. Closures refer to the frames, even when a new
  // cue or scene has replaced their contents. Only globals go to storage.
  private readonly session: Scope = { values: new Map(), above: this.globals }
  private readonly tour: Scope = { values: new Map(), above: this.session }
  private readonly scene: Scope = { values: new Map(), above: this.tour }
  private readonly locals: Scope = { values: new Map(), above: this.scene }
  private touring = false
  private app: Scope | undefined
  private get frames() {
    return new Map<string, Scope>([
      ...(this.app ? [[':app', this.app] as const] : []),
      [':cue', this.locals], [':scene', this.scene],
      [':tour', this.tour], [':session', this.session], [':global', this.globals],
    ])
  }
  context(values?: Map<string, Value>, touring = false) {
    this.touring = touring
    this.app = values ? { values, above: undefined } : undefined
  }
  variables(level?: string) {
    if (level && !this.frames.has(level)) throw Error('That scope is unavailable here. Try (help "scopes").')
    return [...this.frames].flatMap(([key, frame]) => level && key !== level ? [] :
      [...frame.values.keys()].map(name => ({ name, level: key })))
  }
  nextCue() {
    this.locals.values.clear()
    this.scene.values.clear()
  }
  endTour() {
    for (const [name, value] of this.tour.values) this.gone.set(name, value)
    this.tour.values.clear()
    this.locals.values.clear()
  }
  /** Locals of scenes before this one, to say where they went. */
  private readonly gone = new Map<string, Value>()
  /** Scopes that several saved functions or globals use, by their mark. */
  private readonly shared = new Map<string, Values>()
  private restoring = false
  private left = 0
  private deep = 0
  /** `isPlace` tells which names of the world (setf) can change. `isTaken` tells
   * which of them make no new variable, because (setq flow 18) means (flow 18). */
  constructor(private readonly world: World<View>, private readonly isPlace: (name: string) => boolean = () => false,
    private readonly isTaken: (name: string) => boolean = () => false,
    private readonly syntax?: (name: string, args: readonly Value[]) => Value | undefined) {}

  /** The value of the last form. `after` hears about each one in turn. */
  run(program: readonly Value[], after?: (form: Value, value: Value, view: View | undefined) => void): Value {
    this.left = steps
    this.deep = 0
    this.written.clear()
    let last: Value = null
    for (const form of program) {
      const result = this.evaluate(form, this.locals)
      last = plain(result)
      after?.(form, last, result instanceof Presented ? result.view : undefined)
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
    return [...new Set(this.variables().filter(v => v.level !== ':global').map(v => v.name))]
  }
  /** Another scene is here, and the locals go with the last one. */
  leave() {
    for (const frame of [this.locals, this.scene, this.tour])
      for (const [name, value] of frame.values) this.gone.set(name, value)
    this.touring = false
    this.nextCue()
    this.endTour()
  }
  /** Whether there was anything by that name. */
  forget(name: string) {
    const frame = this.find(name, this.locals)
    return frame ? frame.values.delete(name) : this.functions.delete(name)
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
    for (const frame of this.frames.values()) look(frame.values)
    for (let value = left.pop(); value !== undefined; value = left.pop()) {
      if (!value || typeof value !== 'object' || seen.has(value)) continue
      seen.add(value)
      if (isLambda(value)) for (let at = value.scope; at; at = at.above) look(at.values)
      else if (isList(value)) for (const item of value) left.push(item)
      else if (value instanceof Pair) left.push(value.car, value.cdr)
    }
    return [this.functions, this.gone, this.shared, ...all]
  }
  /** Text that makes each of them again. */
  get sources(): ReadonlyMap<string, string> {
    const { size } = this.shared
    const writer = new Writer(this.locals, this.shared)
    const all = new Map<string, string>()
    for (const [name, made] of this.functions) all.set(`defun ${name}`, writer.defun(name, made))
    for (const [name, value] of this.globals.values) all.set(`setq ${name}`, writer.defvar(name, value))
    // Only now is it known which scopes need a mark. If there are new ones,
    // everything is written once more with them.
    if (this.shared.size > size) return this.sources
    // A mark goes with the last text that had it.
    for (const [mark, values] of this.shared) if (!writer.said.has(values)) this.shared.delete(mark)
    return all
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
    return !!this.made(name, this.locals)
  }
  /** What a name stands for at the prompt. */
  kept(name: string) {
    const value = this.find(name, this.locals)?.values.get(name)
    return value === undefined ? undefined : { value }
  }
  /** Resolve each free reference to the binding its closure keeps. Globals
   * and scene names stay outside any (let) when editing the definition. */
  references(made: Lambda, visit: (word: Name, home: ReadonlyMap<string, Value> | undefined, namedCall: boolean) => void) {
    freeNames(asTyped(made)[0], made.body, (word, _, called) => {
      const at = this.find(word.text, made.scope)
      const home = !at || [...this.frames.values()].includes(at) ? undefined : at?.values
      // In (list list) a number named list supplies the argument, while
      // the operator still calls the built-in. A lambda supplies both.
      const namedCall = !!(called && home && !callable(home.get(word.text)) && this.has(word.text))
      visit(word, home, namedCall)
    })
  }
  /** Keywords always evaluate to themselves. A variable bound to one
   * could never be read back. Keep accepting existing saves. */
  private checkName(name: string) {
    if (name.startsWith(':') && !this.restoring) throw Error(`${name} is a keyword. Choose a name without the colon.`)
  }
  private define(name: string, params: Value | undefined, body: readonly Value[], scope: Scope) {
    this.checkName(name)
    const theirs = this.restoring || this.functions.has(name)
    if (theirs ? words.includes(name) && !later.includes(name) : this.has(name)) throw Error(`${name} already means something. Pick another name.`)
    this.functions.set(name, this.lambda(params, body, scope))
    this.written.add(`defun ${name}`)
  }
  /** Why a name means nothing here. It may have gone with its scene. */
  missing(name: string, otherwise: Error) {
    const last = this.gone.get(name)
    if (last === undefined) return otherwise
    const shared = new Map<string, Values>()
    let text = '…'
    try { text = new Writer(this.locals, shared).value(last) } catch { /* It can't be written down. */ }
    // Marks are for saves only.
    return Error(`${name} belonged to the last scene. (defvar ${name} ${text.length > 60 || shared.size ? '…' : text}) keeps it.`)
  }

  /** Every form in turn. The last one is left to do. */
  private body(forms: readonly Value[], scope: Scope): Value | Rest {
    if (!forms.length) return null
    for (const form of forms.slice(0, -1)) this.value(form, scope)
    return new Rest(forms.at(-1) ?? null, scope)
  }
  private finish(step: Step<View>): Value {
    return step instanceof Rest ? this.value(step.form, step.scope) : plain(step)
  }
  private lambda(params: Value | undefined, body: readonly Value[], scope: Scope | undefined): Lambda {
    const names: string[] = [], defaults: Value[] = []
    let optional = false
    for (const item of listOf('defun', params)) {
      const [name, otherwise = null, ...more] = optional && isList(item) ? item : [item]
      if (!isName(name) || more.length) throw Error(optional ? 'After &optional goes a name, or a name and its value, such as (defun rush (n &optional (m 2)) (flow (* n m))).'
        : 'The names it takes go in parentheses, such as (defun rush (n) (flow n)).')
      if (name.text === '&optional' && !optional) optional = true
      // Older versions took any such word for a name.
      else if (name.text.startsWith('&') && !this.restoring) throw Error(`${name.text} can’t go there. A function can have one &optional, such as (defun rush (n &optional (m 2)) (flow (* n m))).`)
      else {
        this.checkName(name.text)
        names.push(name.text)
        if (optional) defaults.push(otherwise)
      }
    }
    if (!this.trusts(scope)) freeNames(listOf('defun', params), body, ({ text: name }, assigned) => {
      if (assigned !== undefined && this.isTaken(name) && !this.find(name, scope)) throw new TakenName(name, assigned, true)
    })
    return { params: names, defaults, body, scope, ...(this.restoring && { saved: true }) }
  }
  private find(name: string, scope: Scope | undefined): Scope | undefined {
    for (let at = scope; at; at = at.above) {
      if (at === this.locals && this.app?.values.has(name)) return this.app
      if (at.values.has(name)) return at
    }
  }
  /** Gives a variable a value, and makes it when there is none by that name. */
  private assign(name: string, value: Value, scope: Scope, temporary = false) {
    this.checkName(name)
    const home = this.find(name, scope)
    if (!home && this.isTaken(name) && !this.trusts(scope)) throw new TakenName(name, value)
    const target = !home || (temporary && home === this.globals) ? this.app ?? (this.touring ? this.tour : this.scene) : home
    target.values.set(name, value)
    if (target === this.globals) this.written.add(`setq ${name}`)
    return value
  }
  /** What people saved goes on as it was made. */
  private trusts(scope: Scope | undefined) {
    for (let at = scope; at; at = at.above) if (at.saved) return true
    return this.restoring
  }
  private value(form: Value, scope: Scope): Value {
    return plain(this.evaluate(form, scope))
  }
  /** Follow tail calls without dropping the view offered by the final call. */
  private evaluate(start: Value, home: Scope): Result<View> {
    if (++this.deep > depth) throw Error('That calls itself too many times.')
    try {
      let step = this.step(start, home)
      while (step instanceof Rest) step = this.step(step.form, step.scope)
      return step
    } finally {
      this.deep--
    }
  }
  private step(form: Value, scope: Scope): Step<View> {
    this.spend(1)
    if (isName(form)) {
      if (form.text.startsWith(':')) return form
      const home = this.find(form.text, scope)
      if (home) return home.values.get(form.text) ?? null
      throw this.missing(form.text, this.has(form.text) ? Error(`${form.text} goes in parentheses: (${form.text})`) : new UnknownName(form.text, 'value', form))
    }
    if (!isList(form) || !form.length) return form
    const [head = null, ...rest] = form
    if (isName(head) && among(forms, head.text) && !(later.includes(head.text) && this.made(head.text, scope))) return this.special(head.text, rest, scope)
    const args = () => rest.map((item) => this.value(item, scope))
    if (!isName(head)) return this.apply(this.value(head, scope), args(), 'It')
    const { text } = head
    const own = this.made(text, scope)
    if (own) return this.apply(own, args(), `(${text})`)
    // Expand host syntax in tail position, just like a branch of (if).
    const expansion = this.syntax?.(text, rest)
    if (expansion !== undefined) {
      this.spend(steps / 1000)
      return new Rest(expansion, scope)
    }
    if (!this.has(text)) throw this.missing(text, new UnknownName(text, 'function', head))
    return this.call(head, text === 'eq' || text === 'equal' ? this.compared(rest, args()) : args())
  }
  /** What (eq) gets. A switch that is compared with a number counts as 1 or 0,
   * because it once was one: (eq (audio-mix-drone-mute) 1). */
  private compared(asked: readonly Value[], values: readonly Value[]) {
    return values.map((value, i) => {
      const form = asked[i] ?? null, reads = isList(form) && form.length === 1 && isName(form[0] ?? null) && this.isTaken((form[0] as Name).text)
      return reads && (value === true || value === null) && typeof values[1 - i] === 'number' ? Number(value) : value
    })
  }
  /** The function people made by that name: in a variable, or with (defun). */
  private made(name: string, scope: Scope): Lambda | FunctionName | undefined {
    // What was saved is put together by the language itself, whatever they call (list).
    const held = this.restoring ? undefined : this.find(name, scope)?.values.get(name)
    return callable(held) ? held : this.functions.get(name)
  }
  /** Changes what a place holds: a name, or a call such as (flow) that takes the
   * new value last. What stands in the call is worked out once. */
  private change(form: 'setf' | 'incf' | 'decf', place: Value, scope: Scope, next: (now: () => Value) => Value): Value {
    if (isName(place) && !place.text.startsWith(':')) {
      return this.assign(place.text, next(() => this.value(place, scope)), scope)
    }
    const [head = null, ...rest] = isList(place) ? place : []
    const name = isName(head) ? head.text : ''
    if (!name || (this.has(name) && !this.made(name, scope) && !this.isPlace(name)))
      throw Error(`(${form}) can’t change ${name ? `(${name})` : isList(place) ? 'that' : show(place)}. It takes a name or a setting, as in ${examples[form]}.`)
    const args = rest.map((item) => this.value(item, scope))
    const run = (...more: readonly Value[]) => this.value([head, ...[...args, ...more].map((item) => [new Name('quote'), item])], scope)
    const value = next(() => run())
    run(value)
    return value
  }
  private call(head: Name, args: readonly Value[]): Step<View> {
    const name = head.text
    const made = this.functions.get(name)
    if (made) return this.apply(made, args, `(${name})`)
    const count = arity.get(name)
    if (count !== undefined && args.length !== count) throw takes(`(${name})`, count, args.length)
    if (among(callers, name)) return this.pass(name, args)
    const work = Object.hasOwn(builtins, name) ? builtins[name] : this.world(name)
    if (work) {
      const result = work(args, this.spend)
      // Copying a long list is work too.
      const value = plain(result)
      // An overflow in a list would otherwise be saved as the symbol infinity.
      if (typeof value === 'number') finite(value)
      if (isList(value)) this.spend(value.length >> 6)
      return result
    }
    throw among(forms, name) ? Error(`${name} can’t be passed along like a function.`) : new UnknownName(name, 'function', head)
  }
  private pass(name: Caller, [fn = null, ...rest]: readonly Value[]): Step<View> {
    if (name === 'funcall') return this.apply(fn, rest, 'It')
    if (!rest.length) throw Error(`(${name}) needs a function and a list.`)
    if (name === 'apply') return this.apply(fn, [...rest.slice(0, -1), ...listOf(name, rest.at(-1))], 'It')
    // Even an empty input list must not turn a non-function into a valid call.
    if (!isName(fn) && !callable(fn)) throw Error(`${show(fn)} is not a function.`)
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
  private apply(fn: Value, args: readonly Value[], title: string): Step<View> {
    if (fn instanceof FunctionName) return this.call(fn.name, args)
    if (isName(fn)) return this.call(fn, args)
    if (!isLambda(fn)) throw Error(`${show(fn)} is not a function.`)
    const { params, defaults, body, scope, saved } = fn
    const needed = params.length - defaults.length
    if (args.length < needed || args.length > params.length) throw takes(title, params.length, args.length, needed)
    let inner: Scope = { values: new Map(), above: scope ?? this.locals, saved }
    // A closure made by a default must not see parameters bound afterwards.
    for (const [i, name] of params.entries()) {
      if (i < args.length) inner.values.set(name, args[i] ?? null)
      else {
        const value = this.value(defaults[i - needed] ?? null, inner)
        inner = { values: new Map([[name, value]]), above: inner }
      }
    }
    return this.body(body, inner)
  }
  private special(form: Form, rest: readonly Value[], scope: Scope): Step<View> {
    const [first = null, second = null, ...more] = rest
    switch (form) {
      case 'quote':
        if (rest.length !== 1) throw takes('(quote)', 1, rest.length)
        return first
      case 'progn': return this.body(rest, scope)
      case 'if':
        if (rest.length < 2 || rest.length > 3) throw Error('(if) looks like (if (< n 2) "yes" "no").')
        return new Rest(truth(this.value(first, scope)) ? second : more[0] ?? null, scope)
      case 'function': {
        if (rest.length !== 1) throw takes('(function)', 1, rest.length)
        if (isName(first)) return this.made(first.text, scope) ?? new FunctionName(first)
        const fn = this.value(first, scope)
        if (!callable(fn)) throw Error(`${show(fn)} is not a function.`)
        return fn
      }
      case 'when': case 'unless':
        if (!rest.length) throw Error(`(${form}) needs a test.`)
        return truth(this.value(first, scope)) === (form === 'when') ? this.body(rest.slice(1), scope) : null
      case 'and': case 'or': {
        if (!rest.length) return form === 'and' || null
        for (const item of rest.slice(0, -1)) {
          const result = this.evaluate(item, scope)
          if (truth(plain(result)) === (form === 'or')) return result
        }
        return new Rest(rest.at(-1) ?? null, scope)
      }
      case 'cond': {
        for (const clause of rest) {
          const [test = null, ...body] = listOf('cond', clause)
          const found = this.evaluate(test, scope)
          if (truth(plain(found))) return body.length ? this.body(body, scope) : found
        }
        return null
      }
      case 'lambda':
        if (!rest.length) throw Error('(lambda) looks like (lambda (n) (* n 2)).')
        return this.lambda(first, rest.slice(1), scope)
      case 'let': case 'let*': {
        if (isName(first)) throw new UnknownName(first.text, 'let')
        const found: [Values, string, Value][] = []
        const own: Values = new Map()
        let values = own, above = scope
        for (const pair of listOf(form, first)) {
          const [name, value = null, ...extra] = isList(pair) ? pair : [pair]
          if (!isName(name) || extra.length) throw Error(`(${form}) looks like (${form} ((n 5)) (flow n)).`)
          if (form === 'let' && this.restoring && pair === name && name.text.startsWith(':')) {
            // A mark: what comes after it belongs to a scope that others share (see Writer).
            values = this.shared.get(name.text) ?? new Map()
            this.shared.set(name.text, values)
            above = { values, above }
            continue
          }
          // Bare marks in text copied from a save are inert at the prompt.
          if (pair !== name) this.checkName(name.text)
          // A let* is nested lets. Each initializer sees only the earlier
          // bindings. A closure made there keeps that exact environment.
          if (form === 'let*') {
            const made = this.value(value, above)
            above = { values: new Map([[name.text, made]]), above }
          } else found.push([values, name.text, this.value(value, scope)])
        }
        if (form === 'let*') return this.body(rest.slice(1), above)
        // When saves of two tabs differ, the oldest one is right: both tabs know it
        // and write it anew with every change.
        for (const [home, name, value] of found) if (!this.restoring || !home.has(name)) home.set(name, value)
        return this.body(rest.slice(1), { values: own, above })
      }
      case 'dolist': {
        const [name, list, ...extra] = listOf('dolist', first)
        if (!isName(name) || list === undefined || extra.length) throw Error('(dolist) looks like (dolist (x (list 1 2 3)) …).')
        this.checkName(name.text)
        for (const item of listOf('dolist', this.value(list, scope))) {
          this.spend(1)
          this.finish(this.body(rest.slice(1), { values: new Map([[name.text, item]]), above: scope }))
        }
        return null
      }
      case 'dotimes': {
        const [name, count, ...extra] = listOf('dotimes', first)
        if (!isName(name) || count === undefined || extra.length) throw Error('(dotimes) looks like (dotimes (i 5) …).')
        this.checkName(name.text)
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
          value = this.assign(name.text, this.value(rest[i + 1] ?? null, scope), scope, true)
        }
        return value
      }
      case 'setf': {
        if (!rest.length || rest.length % 2) throw Error(`(setf) looks like ${examples.setf}.`)
        let value: Value = null
        for (let i = 0; i < rest.length; i += 2) value = this.change(form, rest[i] ?? null, scope, () => this.value(rest[i + 1] ?? null, scope))
        return value
      }
      case 'incf': case 'decf': {
        if (!rest.length || rest.length > 2) throw Error(`(${form}) looks like ${examples[form]}.`)
        return this.change(form, first, scope, (now) => {
          const by = rest.length > 1 ? number(form, this.value(second, scope)) : 1
          return finite(number(form, now()) + (form === 'incf' ? by : -by))
        })
      }
      case 'defvar': {
        if (!isName(first) || (rest.length !== 2 && !(rest.length === 4 && isName(more[0]) && more[0].text === ':scope' && isName(more[1]))))
          throw Error('(defvar) looks like (defvar calm 4).')
        const level = isName(more[1]) ? more[1].text : ':global'
        const frame = this.frames.get(level)
        if (!frame || (!this.touring && (level === ':tour' || level === ':cue'))) throw Error('That scope is unavailable here. Try (help "scopes").')
        this.checkName(first.text)
        frame.values.set(first.text, this.value(second, scope))
        if (frame !== this.globals) return first
        // The storage keys still say setq, from when it made globals.
        this.written.add(`setq ${first.text}`)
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
  constructor(readonly text: string, readonly use: keyof typeof unknown = 'function', readonly token?: Name) {
    super(unknown[use](text))
  }
}
/** (setq flow 18), where flow is no variable but something to change. */
export class TakenName extends Error {
  readonly instead: string
  /** `isForm` when the value is still to be worked out, such as (+ n 1). */
  constructor(name: string, value: Value, isForm = false) {
    let text = '…'
    try { text = (isList(value) && value.length && !isForm ? "'" : '') + sourceText(value) } catch { /* It is too long to write out. */ }
    const instead = `(${name} ${text.length > 40 ? '…' : text})`
    super(`${name} is a setting. Type ${instead}.`)
    this.instead = instead
  }
}
