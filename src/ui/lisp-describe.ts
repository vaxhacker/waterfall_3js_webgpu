import { asTyped, holdsLambda, isLambda, isList, isName, Name, Pair, type Lambda, type Lisp, type Value } from '../sim/lisp'
import { layout } from '../sim/lisp-layout'
import type { Line } from './command-log'

const name = (text: string) => new Name(text)
const list = new Intl.ListFormat('en')
type Home = ReadonlyMap<string, Value>
/** Names that functions remember, and the (let) each of them is in. */
type Remembered = ReadonlyMap<string, Home>
/** Something people made, and the word that makes it. */
interface Made {
  readonly name: string
  readonly by: 'defun' | 'defvar' | 'setq'
  readonly value: Value
}
/** How to write a function that is a value. */
type Write = (made: Lambda) => Value

function everything(lisp: Lisp): Made[] {
  const kept = (all: readonly string[], by: Made['by']) => all.map((own): Made => ({ name: own, by, value: lisp.kept(own)?.value ?? null }))
  return [...[...lisp.functions].map(([own, value]): Made => ({ name: own, by: 'defun', value })), ...kept(lisp.globalNames, 'defvar'), ...kept(lisp.localNames, 'setq')]
}
/** Every name in some forms. */
function mentioned(forms: readonly Value[], found = new Set<string>()) {
  for (const form of forms) {
    if (isName(form)) found.add(form.text)
    else if (isList(form)) mentioned(form, found)
  }
  return found
}
/** The functions in a value, without the ones they remember. */
function functionsIn(value: Value): readonly Lambda[] {
  const found: Lambda[] = [], seen = new Set<Value>(), left = [value]
  for (let next = left.pop(); next !== undefined; next = left.pop()) {
    if (isLambda(next)) found.push(next)
    if (seen.has(next) || !(isList(next) || next instanceof Pair)) continue
    seen.add(next)
    for (const item of isList(next) ? next : [next.car, next.cdr]) left.push(item)
  }
  return found
}
/** The names a function uses that it doesn't take as values itself. */
function free(made: Lambda) {
  const [takes, ...body] = asTyped(made)
  const all = mentioned([takes, ...body])
  for (const each of takes) {
    const own = isList(each) ? each[0] : each
    if (isName(own)) all.delete(own.text)
  }
  return all
}
function remembers(lisp: Lisp, made: Lambda): Remembered {
  const homes = lisp.around(made)
  if (!homes.length) return new Map()
  return new Map([...free(made)].flatMap((each) => {
    const home = homes.find((values) => values.has(each))
    return home ? [[each, home] as const] : []
  }))
}
/** Calls back for every name a value remembers, also through the functions it
 * remembers. */
function reach(lisp: Lisp, value: Value, found: (name: string, home: Home) => void, seen = new Set<Lambda>()) {
  for (const made of functionsIn(value)) {
    if (seen.has(made)) continue
    seen.add(made)
    for (const [each, home] of remembers(lisp, made)) {
      found(each, home)
      reach(lisp, home.get(each) ?? null, found, seen)
    }
  }
}

const lambda: Write = (made) => [name('lambda'), ...asTyped(made)]
/** The form that makes a value. A quote would leave only the text of the
 * functions in it. */
function rebuilt(value: Value, write: Write): Value {
  if (isLambda(value)) return write(value)
  if (holdsLambda(value)) {
    const build = (item: Value): Value => item instanceof Pair ? [name('cons'), build(item.car), build(item.cdr)]
      : isList(item) ? [name('list'), ...item.map(build)] : rebuilt(item, write)
    return build(value)
  }
  // As every answer shows it: 0.3, and not 0.30000000000000004.
  if (typeof value === 'number') return Number(value.toPrecision(12))
  const itself = !value || typeof value !== 'object' || (isName(value) && value.text.startsWith(':'))
  return itself ? value : [name('quote'), value]
}
const definition = ({ name: own, by, value }: Made, write: Write): Value =>
  by === 'defun' && isLambda(value) ? [name('defun'), name(own), ...asTyped(value)] : [name(by), name(own), rebuilt(value, write)]

/** Writes functions down with a (let) around them for what they remember. */
class Copy {
  /** Each name it wrote down, to tell what was shared before. */
  readonly copied = new Map<Home, Set<string>>()
  /** Names that were shared and got two copies. */
  readonly parted = new Set<string>()
  private readonly open = new Set<Lambda>()
  private left = 1000
  constructor(private readonly lisp: Lisp) {}

  let(all: Remembered, forms: readonly Value[]): Value {
    const values = [...all].map(([each, home]): Value => {
      const copied = this.copied.get(home) ?? new Set<string>()
      if (copied.has(each)) this.parted.add(each)
      this.copied.set(home, copied.add(each))
      return [name(each), rebuilt(home.get(each) ?? null, this.alone)]
    })
    return [name('let'), values, ...forms]
  }
  /** The names a value remembers from the same place as something copied. */
  shared(value: Value): readonly string[] {
    const names: string[] = []
    reach(this.lisp, value, (own, home) => { if (this.copied.get(home)?.has(own)) names.push(own) })
    return names
  }
  /** A function with a (let) of its own. */
  readonly alone: Write = (made) => {
    if (this.open.has(made) || !this.left--) throw Error('It can’t be written down.')
    this.open.add(made)
    const all = remembers(this.lisp, made)
    const form = all.size ? this.let(all, [lambda(made)]) : lambda(made)
    this.open.delete(made)
    return form
  }
}
/** Everything that uses the same names in the same (let), and those names.
 * Undefined if one (let) can't hold them all. */
function together(lisp: Lisp, it: Made, all: readonly Made[]) {
  const group = new Set([it]), shared = new Map<string, Home>()
  const uses = ({ value }: Made) => functionsIn(value).flatMap((made) => [...remembers(lisp, made)])
  for (const each of group) {
    for (const [own, home] of uses(each)) {
      if ((shared.get(own) ?? home) !== home) return undefined
      shared.set(own, home)
    }
    if (shared.size) for (const other of all) if (!group.has(other) && uses(other).some(([own, home]) => shared.get(own) === home)) group.add(other)
  }
  // A name one of them finds elsewhere would now be the one in the (let).
  const taken = [...group].some(({ name: own, by, value }) => (by === 'setq' && shared.has(own)) ||
    functionsIn(value).some((made) => { const own = remembers(lisp, made); return [...free(made)].some((each) => shared.has(each) && !own.has(each)) }))
  return taken ? undefined : { group: all.filter((each) => group.has(each)), shared }
}

/** More lines than this of a variable are only at the prompt. */
const longest = 12
const cut = (text: string) => {
  const lines = text.split('\n')
  return lines.length > longest ? [...lines.slice(0, longest - 1), '…'].join('\n') : text
}

/** The text that makes it again, with everything that shares its (let) where
 * that is possible, and one line about what it remembers. */
function written(lisp: Lisp, it: Made, all: readonly Made[]): Line[] {
  const copy = new Copy(lisp)
  const { group, shared } = together(lisp, it, all) ?? { group: [it], shared: it.by === 'defun' && isLambda(it.value) ? remembers(lisp, it.value) : new Map<string, Home>() }
  const forms = group.map((each) => definition(each, shared.size ? lambda : copy.alone))
  const text = layout(shared.size ? copy.let(shared, forms) : forms[0] ?? null)
  // Something else can still use the (let) that this was made in.
  const others = copy.copied.size ? all.filter((each) => !group.includes(each)).map((each) => ({ name: each.name, names: copy.shared(each.value) })).filter((each) => each.names.length) : []
  const lost = new Set([...copy.parted, ...others.flatMap((each) => each.names)])
  const names = [...shared.keys()]
  const about = lost.size ? `Typed again, it no longer shares ${list.format(lost)}${others.length ? ` with ${list.format(others.map((each) => each.name))}` : ''}.`
    : names.length ? `${group.length > 1 ? 'They share' : 'It remembers'} ${list.format(names)}, shown as ${names.length > 1 ? 'they are' : 'it is'} now.` : undefined
  return [{ text: it.by === 'defun' ? text : cut(text), fill: text }, ...(about ? [{ text: about }] : [])]
}
/** What someone made by this name, as text that makes it again the way it is
 * now, and what to know before changing it. */
export function describeMade(lisp: Lisp, wanted: string): Line[] {
  const all = everything(lisp)
  return all.filter((each) => each.name === wanted).flatMap((it): Line[] => {
    const where = it.by === 'defun' ? undefined : it.by === 'defvar' ? 'in every scene' : 'only in this scene or tour'
    let lines: Line[]
    try { lines = written(lisp, it, all) } catch {
      lines = [{ text: cut(layout(definition(it, lambda))) }, { text: 'What it remembers can’t be written out, so this is only to read.' }]
    }
    return lines.map((line, i) => i || !where ? line : { ...line, note: where })
  })
}
/** The names someone made. A click asks what each one is. */
export function yours({ functions, globalNames, localNames }: Lisp): Line[] {
  const pick = (own: string, text = own) => ({ text, fill: `(describe '${own})` })
  const everywhere = [...[...functions.keys()].map((own) => pick(own, `(${own})`)), ...globalNames.map((own) => pick(own))]
  return [
    ...(everywhere.length ? [{ text: 'Yours in every scene:', picks: everywhere }] : []),
    ...(localNames.length ? [{ text: 'Only in this scene or tour:', picks: localNames.map((own) => pick(own)) }] : []),
  ]
}
