import { asTyped, FunctionName, holdsFunction, isLambda, isList, isName, Name, Pair, remembered, type Lambda, type Lisp, type Value } from '../sim/lisp'
import { layout } from '../sim/lisp-layout'
import type { Line } from './command-log'

const name = (text: string) => new Name(text)
/** Something people made, and the word that makes it. */
interface Made {
  readonly own: string
  readonly by: 'defun' | 'defvar' | 'setq'
  readonly value: Value
}
function everything(lisp: Lisp): readonly Made[] {
  const kept = (by: Made['by'], names: readonly string[]) => names.map((own): Made => ({ own, by, value: lisp.kept(own)?.value ?? null }))
  return [...[...lisp.functions].map(([own, value]): Made => ({ own, by: 'defun', value })), ...kept('defvar', lisp.globalNames), ...kept('setq', lisp.localNames)]
}
/** The functions in a value, without the ones they remember. */
function functionsIn(value: Value, seen = new Set<Value>()): readonly Lambda[] {
  if (isLambda(value)) return [value]
  if (seen.has(value) || !holdsFunction(value)) return []
  seen.add(value)
  return itemsOf(value).flatMap((item) => functionsIn(item, seen))
}
const itemsOf = (value: Value) => value instanceof Pair ? [value.car, value.cdr] : isList(value) ? value : []
const lambda = (made: Lambda): Value => [name('lambda'), ...asTyped(made)]

/** Writes what people made as forms that make it again, the way it is now. */
class Maker {
  private left = 1000
  constructor(private readonly lisp: Lisp) {}

  /** The names a function remembers, and the (let) each of them is in. */
  remembers(made: Lambda) {
    const lets = this.lisp.around(made)
    return remembered(made).flatMap(([home, names]) => lets.includes(home) ? names.map((own) => [own, home] as const) : [])
  }
  /** The one (let) that each function in a value remembers something from. */
  home(value: Value) {
    const [first, ...more] = functionsIn(value).flatMap((made) => {
      const homes = this.remembers(made).map(([, home]) => home)
      return homes.length ? homes : [undefined]
    })
    return more.every((other) => other === first) ? first : undefined
  }
  /** Forms in a (let) with what these functions remember. */
  around(functions: readonly Lambda[], forms: readonly Value[]): Value {
    const names = new Map(functions.flatMap((made) => this.remembers(made)))
    const values = [...names].map(([own, home]) => [name(own), this.value(home.get(own) ?? null)])
    return values.length ? [name('let'), values, ...forms] : forms[0] ?? null
  }
  value(value: Value): Value {
    return this.home(value) ? this.around(functionsIn(value), [this.form(value, lambda)]) : this.form(value, (made) => this.around([made], [lambda(made)]))
  }
  /** The form that makes a value. A quote would leave only the text of the
   * functions in it. */
  private form(value: Value, write: (made: Lambda) => Value): Value {
    if (!this.left--) throw Error('What it remembers can’t be written out.')
    if (isLambda(value)) return write(value)
    if (value instanceof FunctionName) return [name('function'), value.name]
    if (holdsFunction(value)) return [name(value instanceof Pair ? 'cons' : 'list'), ...itemsOf(value).map((item) => this.form(item, write))]
    const itself = !value || typeof value !== 'object' || (isName(value) && value.text.startsWith(':'))
    return itself ? value : [name('quote'), value]
  }
  /** What was made in one (let) shares it, so it comes back together. A (setq)
   * stays out, because in there it could set a name of the (let). */
  definition(it: Made, all: readonly Made[]): Value {
    const home = it.by === 'setq' ? undefined : this.home(it.value)
    if (!home && it.by !== 'defun') return [name(it.by), name(it.own), this.value(it.value)]
    const group = home ? all.filter(({ by, value }) => by !== 'setq' && this.home(value) === home) : [it]
    return this.around(group.flatMap(({ value }) => functionsIn(value)), group.map(({ own, by, value }) =>
      by === 'defun' && isLambda(value) ? [name(by), name(own), ...asTyped(value)] : [name(by), name(own), this.form(value, lambda)]))
  }
}

/** More lines than this of a variable are only at the prompt. */
const longest = 12
function cut(text: string) {
  const lines = text.split('\n')
  return lines.length > longest ? [...lines.slice(0, longest - 1), '…'].join('\n') : text
}
/** What someone made by this name, as text that makes it again. */
export function describeMade(lisp: Lisp, wanted: string): Line[] {
  const all = everything(lisp)
  return all.filter(({ own }) => own === wanted).flatMap((it): Line[] => {
    const maker = new Maker(lisp)
    const fill = layout(maker.definition(it, all))
    const remembers = functionsIn(it.value).some((made) => maker.remembers(made).length)
    return [
      it.by === 'defun' ? { text: fill, fill } : { text: cut(fill), fill, note: it.by === 'defvar' ? 'in every scene' : 'only in this scene or tour' },
      ...(remembers ? [{ text: 'Typed again, it starts from these values in a (let) of its own.' }] : []),
    ]
  })
}
/** The names someone made. A click asks what each one is. */
export function yours({ functions, globalNames, localNames }: Lisp): Line[] {
  const pick = (own: string) => ({ text: own, fill: `(describe '${own})` })
  return [
    { text: 'Yours in every scene:', picks: [...[...functions.keys()].map((own) => ({ ...pick(own), text: `(${own})` })), ...globalNames.map(pick)] },
    { text: 'In this scene or tour:', picks: localNames.map(pick) },
  ].filter(({ picks }) => picks.length)
}
