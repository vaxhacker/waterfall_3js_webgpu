import { asTyped, FunctionName, holdsFunction, isLambda, isList, isName, Name, Pair, type Lambda, type Lisp, type Value } from '@waterfallsim/studio/scene/lisp'
import { layout } from '@waterfallsim/studio/scene/lisp-layout'
import type { Line } from '@waterfallsim/studio/ui/command-log'

const name = (text: string) => new Name(text)
/** Something people made, and the word that makes it. */
interface Made {
  readonly own: string
  readonly by: 'defun' | 'defvar' | 'setq'
  readonly level?: string
  readonly value: Value
}
function everything(lisp: Lisp): readonly Made[] {
  const all = [...lisp.functions].map(([own, value]): Made => ({ own, by: 'defun', value }))
  const seen = new Set<string>()
  for (const { name: own, level } of lisp.variables()) {
    if (seen.has(own)) continue
    seen.add(own)
    all.push({ own, level, by: level === ':global' ? 'defvar' : 'setq', value: lisp.kept(own)?.value ?? null })
  }
  return all
}
/** A binding belongs to a particular invocation, even when several
 * invocations used the same parameter name. */
interface Binding {
  readonly value: Value
  word: Name
  readonly calls: Set<Name>
  uses: number
}
const itemsOf = (value: Value) => value instanceof Pair ? [value.car, value.cdr] : isList(value) ? value : []

/** Rebuild a group of definitions with one editable binding for each
 * variable they share. A captured function can itself share variables. */
class Maker {
  private readonly homes = new Map<ReadonlyMap<string, Value>, Map<string, Binding>>()
  private readonly seen = new Map<Lambda, Map<Name, Binding | undefined>>()
  private readonly captured = new Map<Value, ReadonlySet<Binding>>()
  constructor(private readonly lisp: Lisp) {}

  /** Keep the actual references, so a rename leaves quoted names and
   * parameters of inner functions alone. */
  private references(made: Lambda) {
    const known = this.seen.get(made)
    if (known) return known
    const refs = new Map<Name, Binding | undefined>()
    this.lisp.references(made, (word, home, namedCall) => {
      if (!home) {
        refs.set(word, undefined)
        return
      }
      const bindings = this.homes.get(home) ?? new Map<string, Binding>()
      this.homes.set(home, bindings)
      const binding = bindings.get(word.text) ?? { word, value: home.get(word.text) ?? null, calls: new Set<Name>(), uses: 0 }
      if (namedCall) binding.calls.add(word)
      bindings.set(word.text, binding)
      refs.set(word, binding)
    })
    this.seen.set(made, refs)
    return refs
  }
  /** Include indirect users, as when a mixer strip calls a reader which
   * closes over the same channel id as a selector. */
  private bindings(value: Value) {
    const known = this.captured.get(value)
    if (known) return known
    const all = new Set<Binding>(), pending = new Set<Value>([value])
    for (const item of pending) {
      if (isLambda(item)) {
        for (const ref of this.references(item).values()) if (ref && !all.has(ref)) {
          all.add(ref)
          pending.add(ref.value)
        }
      } else for (const part of itemsOf(item)) if (part && typeof part === 'object') pending.add(part)
    }
    this.captured.set(value, all)
    return all
  }
  /** Follow shared bindings in either direction, including functions
   * that only live in the current scene. */
  private group(it: Made, all: readonly Made[]) {
    if (!this.bindings(it.value).size) return [it]
    const users = new Map<Binding, Made[]>(), group = new Set([it])
    for (const each of all) for (const ref of this.bindings(each.value)) {
      const names = users.get(ref) ?? []
      names.push(each)
      users.set(ref, names)
    }
    for (const each of group) for (const ref of this.bindings(each.value)) {
      for (const other of users.get(ref) ?? []) group.add(other)
      users.delete(ref)
    }
    return all.filter((each) => group.has(each))
  }

  /** Bind the inputs of a closure before making it. When two scopes use
   * the same name, pick a fresh spelling unused anywhere in the code. */
  private order(group: readonly Made[]) {
    const ordered = new Map<Binding, number>(), active = new Set<Binding>()
    const taken = new Set<string>(), words = new Set<string>(), calls = new Set(['list', 'cons'])
    // A setq inside the shared let must still write to the scene, even
    // when a captured variable originally had the same name.
    for (const { by, own } of group) if (by === 'setq') taken.add(own)
    const reserve = (item: Value) => {
      if (isName(item)) words.add(item.text)
      if (isList(item)) for (const part of item) reserve(part)
    }
    let left = 1000
    const spend = (size: number) => {
      left -= size
      if (left < 0) throw Error('What it remembers can’t be written out.')
    }
    const visit = (value: Value) => {
      spend(1)
      if (value instanceof FunctionName) taken.add(value.name.text)
      else if (isLambda(value)) {
        reserve(asTyped(value))
        const inputs = new Set<Binding>()
        for (const [word, ref] of this.references(value)) {
          if (ref) {
            inputs.add(ref)
            if (ref.calls.has(word)) calls.add(word.text)
          } else taken.add(word.text)
        }
        for (const ref of inputs) {
          if (active.has(ref)) throw Error('What it remembers can’t be written out.')
          ref.uses++
          // A shared initializer is emitted once. Count its expanded size
          // against the same limit on later visits without walking it again.
          const size = ordered.get(ref)
          if (size !== undefined) spend(size)
          else {
            const before = left
            active.add(ref)
            visit(ref.value)
            active.delete(ref)
            ordered.set(ref, before - left)
          }
        }
      } else if (holdsFunction(value)) for (const item of itemsOf(value)) visit(item)
    }
    for (const it of group) visit(it.value)
    const shared = [...ordered.keys()].filter((ref) => ref.uses > 1)
    for (const ref of shared) {
      const original = ref.word.text
      if (taken.has(original) || (calls.has(original) && (isLambda(ref.value) || ref.value instanceof FunctionName))) {
        let i = 2
        while (taken.has(`${original}-${i}`) || words.has(`${original}-${i}`)) i++
        ref.word = name(`${original}-${i}`)
      }
      taken.add(ref.word.text)
    }
    return { shared, remembers: !!ordered.size }
  }
  private around(bindings: readonly Binding[], forms: Value[], sequential = false): Value {
    if (!bindings.length) return forms[0] ?? null
    const pairs = bindings.map(({ word, value }) => [word, this.form(value)])
    return [name(sequential ? 'let*' : 'let'), pairs, ...forms]
  }
  /** Variables used by just one function can stay right beside it. In
   * particular two counters can each keep their own variable called n. */
  private code(made: Lambda, head: Name[]): Value {
    const refs = this.references(made)
    const edit = (form: Value): Value => {
      if (isList(form)) return form.map(edit)
      if (!isName(form)) return form
      const ref = refs.get(form)
      return ref && !ref.calls.has(form) ? ref.word : form
    }
    const own = [...new Set(refs.values())].filter((ref): ref is Binding => ref?.uses === 1)
    return this.around(own, [[...head, ...asTyped(made).map(edit)]])
  }
  private form(value: Value): Value {
    if (isLambda(value)) return this.code(value, [name('lambda')])
    if (value instanceof FunctionName) return [name('function'), value.name]
    if (holdsFunction(value)) return [name(value instanceof Pair ? 'cons' : 'list'), ...itemsOf(value).map((item) => this.form(item))]
    const itself = !value || typeof value !== 'object' || (isName(value) && value.text.startsWith(':'))
    return itself ? value : [name('quote'), value]
  }
  definition(it: Made, all: readonly Made[]) {
    const group = this.group(it, all)
    const { shared, remembers } = this.order(group)
    const sequential = shared.some(({ value }) => [...this.bindings(value)].some((ref) => ref.uses > 1))
    const forms = group.map(({ own, by, value, level }) => {
      if (by === 'defun' && isLambda(value)) return this.code(value, [name(by), name(own)])
      if (level && level !== ':global' && level !== ':scene')
        return [name('defvar'), name(own), this.form(value), name(':scope'), name(level)]
      return [name(by), name(own), this.form(value)]
    })
    return { code: this.around(shared, forms, sequential), remembers }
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
    const { code, remembers } = new Maker(lisp).definition(it, all)
    const fill = layout(code)
    return [
      it.by === 'defun' ? { text: fill, fill } : { text: cut(fill), fill, note: it.level ?? ':global' },
      ...(remembers ? [{ text: 'Typed again, it starts from these values in a (let) of its own.' }] : []),
    ]
  })
}
/** The names someone made. A click asks what each one is. */
export function yours(lisp: Lisp): Line[] {
  const pick = (own: string) => ({ text: own, fill: `(describe '${own})` })
  const groups = new Map<string, ReturnType<typeof pick>[]>([
    [':global', [...lisp.functions.keys()].map(own => ({ ...pick(own), text: `(${own})` }))],
  ])
  for (const { name, level } of lisp.variables()) {
    if (!groups.has(level)) groups.set(level, [])
    groups.get(level)!.push(pick(name))
  }
  return [...groups].filter(([, picks]) => picks.length).map(([text, picks]) => ({ text, picks }))
}
