/** A small Lisp. It knows numbers, text, lists and functions, and nothing about
 * waterfalls. A `World` supplies every other name. */
export class Name {
  constructor(readonly text: string) {}
}
export interface Lambda {
  readonly params: readonly string[]
  readonly body: readonly Value[]
  readonly scope: Scope | undefined
}
export type Value = number | string | true | null | Name | Lambda | readonly Value[]
/** Functions that come from outside. Undefined means there is no such name. */
export type World = (name: string) => ((args: readonly Value[]) => Value) | undefined
interface Scope {
  readonly values: Map<string, Value>
  readonly above: Scope | undefined
}

export const isList = (value: Value): value is readonly Value[] => Array.isArray(value)
export const isName = (value: Value | undefined): value is Name => value instanceof Name
/** The empty list and nil are the same thing, as in any Lisp. */
const truth = (value: Value) => value !== null && !(isList(value) && !value.length)

const quoted = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"`
/** Text that reads back as the same value. */
export function show(value: Value): string {
  if (value === null || (isList(value) && !value.length)) return 'nil'
  if (value === true) return 't'
  if (typeof value === 'number') return String(Number(value.toPrecision(12)))
  if (typeof value === 'string') return quoted(value)
  if (isName(value)) return value.text
  if (isList(value)) return `(${value.map(show).join(' ')})`
  return `(lambda (${value.params.join(' ')}) ${value.body.map(show).join(' ')})`
}

const token = /\s+|;[^\n]*|("(?:\\[\s\S]|[^"\\])*"?)|([()'])|([^\s()'";]+)/g
/** Every form in the text. Parentheses still open at the end close themselves. */
export function read(text: string): Value[] {
  const top: Value[] = []
  const open: { list: Value[]; quotes: number }[] = [{ list: top, quotes: 0 }]
  let quotes = 0
  const add = (value: Value, marks: number) => {
    let form = value
    for (let i = 0; i < marks; i++) form = [new Name('quote'), form]
    open.at(-1)!.list.push(form)
  }
  const close = () => {
    const { list, quotes: marks } = open.pop()!
    add(list, marks)
  }
  for (const [, string, mark, word] of text.matchAll(token)) {
    if (mark === "'") quotes++
    else if (mark === '(') {
      open.push({ list: [], quotes })
      quotes = 0
    } else if (mark === ')') {
      if (open.length === 1) throw Error('There is one ) too many.')
      close()
    } else if (string !== undefined || word !== undefined) {
      add(string !== undefined ? string.replace(/^"|(?<!\\)"$/g, '').replace(/\\([\s\S])/g, '$1') : atom(word!), quotes)
      quotes = 0
    }
  }
  while (open.length > 1) close()
  return top
}
function atom(word: string): Value {
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(word)) return Number(word)
  const name = word.toLowerCase()
  return name === 'nil' ? null : name === 't' ? true : new Name(name)
}

const numbers = (name: string, args: readonly Value[], least = 1) => {
  if (args.length < least) throw Error(`(${name}) needs ${least === 1 ? 'a number' : `${least} numbers`}.`)
  return args.map((value) => {
    if (typeof value === 'number') return value
    throw Error(`(${name}) works on numbers, not ${show(value)}.`)
  })
}
const listOf = (name: string, value: Value | undefined) => {
  if (value === null) return []
  if (value !== undefined && isList(value)) return value
  throw Error(`(${name}) needs a list.`)
}
const fold = (name: string, step: (a: number, b: number) => number) => (args: readonly Value[]) => numbers(name, args).reduce(step)
const inOrder = (name: string, test: (a: number, b: number) => boolean) => (args: readonly Value[]) =>
  numbers(name, args, 2).every((n, i, all) => !i || test(all[i - 1]!, n)) || null
const same = (a: Value | undefined, b: Value | undefined) => show(a ?? null) === show(b ?? null)

const builtins: Record<string, (args: readonly Value[]) => Value> = {
  '+': (args) => args.length ? fold('+', (a, b) => a + b)(args) : 0,
  '*': (args) => args.length ? fold('*', (a, b) => a * b)(args) : 1,
  '-': (args) => args.length === 1 ? -numbers('-', args)[0]! : fold('-', (a, b) => a - b)(args),
  '/': (args) => {
    const all = numbers('/', args, 2)
    if (all.slice(1).includes(0)) throw Error('That divides by zero.')
    return all.reduce((a, b) => a / b)
  },
  min: fold('min', Math.min),
  max: fold('max', Math.max),
  '<': inOrder('<', (a, b) => a < b),
  '>': inOrder('>', (a, b) => a > b),
  '=': inOrder('=', (a, b) => a === b),
  equal: ([a, b]) => same(a, b) || null,
  not: ([value = null]) => truth(value) ? null : true,
  /** A whole number below n, or any number below a fraction such as 2.5. */
  random: (args) => {
    const [n] = numbers('random', args) as [number]
    return Number.isInteger(n) ? Math.floor(Math.random() * n) : Math.random() * n
  },
  list: (args) => args,
  length: ([list]) => listOf('length', list).length,
  car: ([list]) => listOf('car', list)[0] ?? null,
  cdr: ([list]) => listOf('cdr', list).slice(1),
  cons: ([first = null, rest]) => [first, ...listOf('cons', rest)],
  nth: ([n = null, list]) => listOf('nth', list)[numbers('nth', [n])[0]!] ?? null,
}
const forms = ['quote', 'if', 'let', 'progn', 'dotimes', 'setq', 'lambda', 'defun'] as const
type Form = typeof forms[number]
/** The names that belong to the language. */
export const words: readonly string[] = [...forms, ...Object.keys(builtins)]

const steps = 100_000
const depth = 200

export class Lisp {
  readonly functions = new Map<string, Lambda>()
  private readonly globals: Scope = { values: new Map(), above: undefined }
  private left = 0
  private deep = 0
  constructor(private readonly world: World) {}

  /** The value of the last form. */
  run(program: readonly Value[]): Value {
    this.left = steps
    this.deep = 0
    return this.each(program, this.globals)
  }
  has(name: string) {
    return this.functions.has(name) || words.includes(name) || !!this.world(name)
  }
  holds(name: string) {
    return this.globals.values.has(name)
  }
  define(name: string, params: Value | undefined, body: readonly Value[]) {
    if (words.includes(name) || this.world(name)) throw Error(`${name} already means something. Pick another name.`)
    this.functions.set(name, this.lambda(params, body, undefined))
  }

  private each(body: readonly Value[], scope: Scope): Value {
    let last: Value = null
    for (const form of body) last = this.value(form, scope)
    return last
  }
  private lambda(params: Value | undefined, body: readonly Value[], scope: Scope | undefined): Lambda {
    const names = listOf('defun', params ?? undefined)
    if (!names.every(isName)) throw Error('The names it takes go in parentheses, such as (defun rush (n) (flow n)).')
    return { params: names.map((name) => name.text), body, scope }
  }
  private find(name: string, scope: Scope | undefined): Scope | undefined {
    for (let at = scope; at; at = at.above) if (at.values.has(name)) return at
  }
  private value(form: Value, scope: Scope): Value {
    if (--this.left < 0) throw Error('That was still going after 100,000 steps, so I stopped it.')
    if (isName(form)) {
      if (form.text.startsWith(':')) return form
      const home = this.find(form.text, scope)
      if (home) return home.values.get(form.text)!
      throw Error(this.has(form.text) ? `${form.text} goes in parentheses: (${form.text})` : `${form.text} has no value.`)
    }
    if (!isList(form) || !form.length) return form
    if (++this.deep > depth) throw Error('That calls itself too many times.')
    try {
      const [head, ...rest] = form
      if (isName(head) && (forms as readonly string[]).includes(head.text)) return this.special(head.text as Form, rest, scope)
      const args = () => rest.map((item) => this.value(item, scope))
      if (!isName(head)) return this.apply(this.value(head!, scope), args(), 'It')
      const { text } = head
      const local = this.find(text, scope)?.values.get(text)
      const lambda = local && typeof local === 'object' && 'params' in local ? local : this.functions.get(text)
      if (lambda) return this.apply(lambda, args(), `(${text})`)
      const call = Object.hasOwn(builtins, text) ? builtins[text] : this.world(text)
      if (!call) throw new UnknownName(text)
      return call(args())
    } finally {
      this.deep--
    }
  }
  private apply(fn: Value, args: readonly Value[], title: string): Value {
    if (!fn || typeof fn !== 'object' || !('params' in fn)) throw Error(`${show(fn)} is not a function.`)
    const { params, body, scope } = fn
    if (args.length !== params.length) throw Error(`${title} takes ${params.length || 'no'} value${params.length === 1 ? '' : 's'}, not ${args.length}.`)
    return this.each(body, { values: new Map(params.map((name, i) => [name, args[i]!])), above: scope ?? this.globals })
  }
  private special(form: Form, rest: readonly Value[], scope: Scope): Value {
    const [first = null, second = null, ...more] = rest
    switch (form) {
      case 'quote': return first
      case 'progn': return this.each(rest, scope)
      case 'if': return this.value(truth(this.value(first, scope)) ? second : more[0] ?? null, scope)
      case 'lambda': return this.lambda(first, rest.slice(1), scope)
      case 'let': {
        const values = new Map(listOf('let', first).map((pair) => {
          const [name, value = null] = isList(pair) ? pair : [pair]
          if (!isName(name)) throw Error('(let) looks like (let ((n 5)) (flow n)).')
          return [name.text, this.value(value, scope)]
        }))
        return this.each(rest.slice(1), { values, above: scope })
      }
      case 'dotimes': {
        const [name, count = null] = listOf('dotimes', first)
        if (!isName(name)) throw Error('(dotimes) looks like (dotimes (i 5) …).')
        const [times] = numbers('dotimes', [this.value(count, scope)]) as [number]
        for (let i = 0; i < times; i++) this.each(rest.slice(1), { values: new Map([[name.text, i]]), above: scope })
        return null
      }
      case 'setq': {
        if (!isName(first)) throw Error('(setq) looks like (setq n 5).')
        const value = this.value(second, scope)
        ;(this.find(first.text, scope) ?? this.globals).values.set(first.text, value)
        return value
      }
      case 'defun':
        if (!isName(first) || rest.length < 3) throw Error('(defun) looks like (defun storm () (rain 90) (wind 3)).')
        this.define(first.text, second, more)
        return first
    }
  }
}

export class UnknownName extends Error {
  constructor(readonly text: string) {
    super(`There is no ${text}.`)
  }
}
