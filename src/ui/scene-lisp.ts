import { readTourPatch } from '../sim/config'
import { isName, Lisp, read, show, UnknownName, words, type Value } from '../sim/lisp'
import { sceneCatalog, sceneFilter } from '../sim/scene-search'
import { controls, preset, type Parameter, type Settings } from '../sim/settings'
import { choices, isChoice, searchSettings, settingLabel } from './catalog'
import type { Field } from './fields'
import { displayValue } from './parameter-help'
import { known } from './setting-finder'

/** One line of an answer. `fill` is what a click puts at the prompt. */
export interface Line {
  readonly text: string
  readonly note?: string
  readonly fill?: string
  readonly wrong?: true
}
export interface Glide {
  readonly to: number
  readonly seconds: number
}
/** What the listener asks of the simulator, in this order. */
export interface Answer {
  readonly lines: readonly Line[]
  readonly visit: number | undefined
  readonly patch: Partial<Settings>
  readonly glides: ReadonlyMap<Parameter, Glide>
  readonly bye: boolean
}

/** rockHeight is rock-height at the prompt. Either works. */
export const lispName = (key: string) => key.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()
const plain = (name: string) => name.replaceAll('-', '').toLowerCase()
let fields: Map<string, Field> | undefined
export function fieldNamed(name: string) {
  fields ??= new Map(Object.keys(preset(0)).filter(known).map((key) => [plain(key), key]))
  return fields.get(plain(name))
}
const isNumber = (key: Field): key is Parameter => Object.hasOwn(controls, key)
const reading = (key: Field, value: unknown) =>
  `${lispName(key)} ${displayValue(key, typeof value === 'number' ? Number(value.toPrecision(6)) : value)}`
/** What a setting accepts, for the hint at the prompt and for a refusal. */
export function accepts(key: Field) {
  if (isNumber(key)) return `${controls[key][1]} to ${displayValue(key, controls[key][2])}`
  if (isChoice(key)) {
    const all = choices[key][1].map((name) => `"${name}"`)
    return all.slice(0, 4).join(', ') + (all.length > 4 ? ` and ${all.length - 4} more` : '')
  }
  return 't or nil'
}

const commands: Record<string, string> = {
  scene: '(scene "lamp street")',
  scenes: '(scenes "rain")',
  find: '(find "fog")',
  undo: '(undo)',
  forget: "(forget 'storm)",
  help: '(help)',
  bye: '(bye)',
}
const help: readonly Line[] = [
  { fill: '(flow)', text: '(flow)', note: 'Read a setting' },
  { fill: '(flow 18)', text: '(flow 18)', note: 'Change it' },
  { fill: '(flow 18 :over 4)', text: '(flow 18 :over 4)', note: 'Get there in 4 seconds' },
  { fill: '(find "fog")', text: '(find "fog")', note: 'Look for settings' },
  { fill: '(scenes "rain")', text: '(scenes "rain")', note: 'Look for scenes' },
  { fill: '(scene "lamp street")', text: '(scene "lamp street")', note: 'Load a scene' },
  { fill: '(defun storm () (rain 90) (wind 3))', text: '(defun storm () (rain 90) (wind 3))', note: 'Make your own, then run (storm)' },
  { fill: '(undo)', text: '(undo)', note: 'Take back the last change' },
]
const most = 12

/** Settings, scenes and your own functions in one Lisp. Running a line changes
 * nothing by itself. It returns everything to do at once, or only a complaint. */
export class SceneLisp {
  private settings!: Settings
  private lines: Line[] = []
  private visit: number | undefined
  private patch: Partial<Record<Field, unknown>> = {}
  private glides = new Map<Parameter, Glide>()
  private readonly history: Partial<Settings>[] = []
  /** Settings this line only puts back. */
  private readonly putBack = new Set<string>()
  private leaving = false
  private readonly lisp = new Lisp((name) => {
    if (Object.hasOwn(commands, name)) return (args) => this.command(name, args)
    const key = fieldNamed(name)
    return key && ((args) => this.setting(key, args))
  })

  /** Functions people made, as text that defines them again. */
  get sources() {
    return [...this.lisp.functions].map(([name, { params, body }]) => `(defun ${name} (${params.join(' ')}) ${body.map(show).join(' ')})`)
  }
  restore(sources: readonly string[]) {
    for (const source of sources) try { this.lisp.run(read(source)) } catch { /* An older name may now be a setting. */ }
  }
  /** Values from another scene must not come back in this one. */
  forgetChanges() {
    this.history.length = 0
  }

  run(text: string, settings: Settings): Answer {
    this.settings = settings
    this.lines = []
    this.visit = undefined
    this.patch = {}
    this.glides = new Map()
    this.putBack.clear()
    this.leaving = false
    const history = [...this.history]
    const functions = [...this.lisp.functions]
    try {
      const program = this.bare(read(text))
      const value = this.lisp.run(program)
      const { patch, glides, visit } = this
      const keys = [...Object.keys(patch), ...glides.keys()] as Field[]
      if (visit !== undefined) this.forgetChanges()
      else {
        const changed = keys.filter((key) => !this.putBack.has(key))
        if (changed.length) this.history.push(Object.fromEntries(changed.map((key) => [key, settings[key]])))
      }
      const changes = keys.map((key): Line => {
        const glide = glides.get(key as Parameter)
        return { text: reading(key, glide ? glide.to : patch[key]), ...(glide && { note: `in ${glide.seconds} s` }) }
      })
      this.lines.push(...changes.slice(0, most))
      if (changes.length > most) this.lines.push({ text: `and ${changes.length - most} more` })
      if (!this.lines.length && !this.leaving) this.lines.push({ text: this.answer(program.at(-1), value) })
      return { lines: this.lines, patch: patch as Partial<Settings>, glides, visit, bye: this.leaving }
    } catch (error) {
      this.history.splice(0, Infinity, ...history)
      this.lisp.functions.clear()
      for (const [name, made] of functions) this.lisp.functions.set(name, made)
      return { lines: this.complaint(error), patch: {}, glides: new Map(), visit: undefined, bye: false }
    }
  }

  /** `flow 18` means (flow 18). */
  private bare(program: Value[]): Value[] {
    const [head, ...rest] = program
    if (!isName(head) || this.lisp.holds(head.text)) return program
    return this.lisp.has(head.text) || rest.length ? [program] : program
  }
  private answer(form: Value | undefined, value: Value) {
    const key = Array.isArray(form) && form.length === 1 && isName(form[0]) ? fieldNamed(form[0].text) : undefined
    if (key && !this.lisp.functions.has((form as [{ text: string }])[0].text)) return reading(key, this.now(key))
    return isName(value) ? value.text.toUpperCase() : show(value)
  }
  private complaint(error: unknown): Line[] {
    if (error instanceof UnknownName) {
      const near = searchSettings(error.text.replaceAll('-', ' '), this.settings).filter(known).slice(0, 5)
      return [{ wrong: true, text: near.length ? `${error.message} Is it one of these?` : `${error.message} Try (find "${error.text}") or (help).` }, ...near.map((key) => this.about(key))]
    }
    return [{ wrong: true, text: error instanceof RangeError ? 'That calls itself too many times.' : (error as Error).message }]
  }
  private about(key: Field): Line {
    return { text: lispName(key), note: `${settingLabel(key)}, ${displayValue(key, this.now(key))}`, fill: `(${lispName(key)} ` }
  }

  /** The value a line has given a setting so far, before anything moves. */
  private now(key: Field): unknown {
    return this.glides.get(key as Parameter)?.to ?? this.patch[key] ?? this.settings[key]
  }
  private setting(key: Field, args: readonly Value[]): Value {
    const name = lispName(key)
    const [value, over, seconds, ...extra] = args
    if (value !== undefined) {
      if (over !== undefined && !(isName(over) && over.text === ':over' && typeof seconds === 'number' && seconds >= 0 && seconds <= 600 && !extra.length))
        throw Error(`After the value there can only be a time in seconds, up to 600: (${name} ${show(value)} :over 4)`)
      this.set(key, value, typeof seconds === 'number' ? seconds : 0)
    }
    const now = this.now(key)
    return now === false || now === undefined ? null : now as Value
  }
  private set(key: Field, value: Value, seconds: number) {
    const name = lispName(key)
    const wrong = () => Error(`${name} takes ${accepts(key)}. Nothing changed.`)
    let next: unknown = value
    if (isNumber(key)) {
      const [, low, high] = controls[key]
      if (typeof value !== 'number' || !(value >= low && value <= high)) throw wrong()
    } else if (isChoice(key)) {
      const said = isName(value) ? value.text : value
      next = typeof said === 'string' ? choices[key][1].find((option) => option.toLowerCase() === said.toLowerCase()) : undefined
    } else next = value === null ? false : value
    try {
      next = readTourPatch({ $mix: 1, [key]: next })[key]
    } catch { throw wrong() }
    if (next === undefined) throw wrong()
    this.glides.delete(key as Parameter)
    delete this.patch[key]
    this.putBack.delete(key)
    if (seconds && isNumber(key)) this.glides.set(key, { to: next as number, seconds })
    else if (seconds) throw Error(`${name} can’t move gradually. Leave out :over.`)
    else this.patch[key] = next
  }

  private command(name: string, args: readonly Value[]): Value {
    const [first] = args
    const words = () => {
      if (typeof first === 'string' && first.trim()) return first
      if (isName(first)) return first.text
      throw Error(`Put what you are looking for in quotes: ${commands[name]}`)
    }
    switch (name) {
      case 'help': {
        const own = [...this.lisp.functions.keys()]
        this.lines.push(...help)
        if (own.length) this.lines.push({ text: `Yours: ${own.map((item) => `(${item})`).join(' ')}` })
        return null
      }
      case 'bye':
        this.leaving = true
        return null
      case 'find': {
        const found = searchSettings(words(), this.settings).filter(known)
        this.list(found.map((key) => () => this.about(key)), 'settings')
        return found.map(lispName)
      }
      case 'scenes': {
        const found = first === undefined ? sceneCatalog() : sceneCatalog().filter(sceneFilter(words()))
        this.list(found.map(({ name: title, description }) => () => ({ text: title, note: description, fill: `(scene ${show(title)})` })), 'scenes')
        return found.map((scene) => scene.name)
      }
      case 'scene': return this.scene(first === undefined ? undefined : words())
      case 'undo': {
        const before = this.visit === undefined ? this.history.pop() : undefined
        if (!before) throw Error('There is nothing to undo.')
        for (const [key, value] of Object.entries(before)) {
          this.glides.delete(key as Parameter)
          this.patch[key as Field] = value
          this.putBack.add(key)
        }
        return null
      }
      default: {
        const own = isName(first) || typeof first === 'string' ? (isName(first) ? first.text : first.toLowerCase()) : ''
        if (!this.lisp.functions.delete(own)) throw Error(`You have no function to forget by that name. It looks like ${commands[name]}`)
        this.lines.push({ text: `Forgot ${own}.` })
        return null
      }
    }
  }
  private list(found: readonly (() => Line)[], kind: string) {
    this.lines.push(...found.slice(0, most).map((line) => line()))
    if (!found.length) this.lines.push({ text: `No ${kind} match.` })
    else if (found.length > most) this.lines.push({ text: `${most} of ${found.length} ${kind}. Add a word to narrow it down.` })
  }
  private scene(wanted: string | undefined): Value {
    if (wanted === undefined) throw Error(`Name a scene: ${commands.scene}`)
    const all = sceneCatalog()
    const name = wanted.trim().toLowerCase()
    const exact = all.find((scene) => scene.name.toLowerCase() === name)
    // Whole words first, so "gate" does not stop at Agate.
    const named = all.filter((scene) => ` ${scene.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(` ${name} `))
    const found = exact ? [exact] : named.length ? named : all.filter((scene) => scene.name.toLowerCase().includes(name))
    const [only] = found
    if (!only) throw Error(`No scene is called ${show(wanted)}. Try (scenes ${show(wanted)}).`)
    if (found.length > 1) {
      this.lines.push({ text: `${found.length} scenes have ${show(wanted)} in their name. Which one?` })
      this.list(found.map(({ name: title, description }) => () => ({ text: title, note: description, fill: `(scene ${show(title)})` })), 'scenes')
      return null
    }
    this.visit = only.index
    this.settings = preset(only.index, this.settings)
    this.patch = {}
    this.glides.clear()
    this.lines.push({ text: only.name, note: only.description })
    return only.name
  }

  /** The rest of the name being typed, and what fits after a whole one. */
  suggest(text: string, settings: Settings): { rest: string; hint: string } {
    const inQuotes = (text.match(/"/g)?.length ?? 0) % 2 === 1
    const typed = /(?:^\s*|[('\s])([^\s()'"]+)$/.exec(text)?.[1]?.toLowerCase()
    if (inQuotes) return { rest: '', hint: '' }
    if (typed && /[a-z]/.test(typed) && !typed.startsWith(':') && /(?:^\s*|\(\s*|')[^\s()'"]+$/.test(text)) {
      if (this.lisp.has(typed)) return { rest: '', hint: '' }
      fieldNamed('')
      const names = [...this.lisp.functions.keys(), ...Object.keys(commands), ...words, ...[...fields!.values()].map(lispName)]
      let best: string | undefined
      for (const name of names) if (name.startsWith(typed) && (!best || name.length < best.length)) best = name
      return { rest: best?.slice(typed.length) ?? '', hint: '' }
    }
    const key = fieldNamed(/(?:^\s*|\(\s*)([a-z][^\s()'"]*)\s+$/i.exec(text)?.[1] ?? '')
    return { rest: '', hint: key ? `${displayValue(key, settings[key])} now, takes ${accepts(key)}` : '' }
  }
}
