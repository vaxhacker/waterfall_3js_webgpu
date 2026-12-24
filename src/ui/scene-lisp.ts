import { readTourPatch } from '../sim/config'
import { isList, isName, Lisp, placeAt, read, show, steps, UnknownName, words, type Spend, type Value } from '../sim/lisp'
import { applyPatch } from '../sim/recipe'
import { sceneCatalog, sceneFilter } from '../sim/scene-search'
import { controls, preset, type Parameter, type Settings } from '../sim/settings'
import { choices, isChoice, searchSettings, settingLabel } from './catalog'
import type { Line } from './command-log'
import { completion, nothingNext, type Candidate, type Completion } from './completion'
import type { Field } from './fields'
import { displayValue } from './parameter-help'
import { known } from './setting-finder'
import type { Glide } from './setting-glides'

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
let named: ReadonlyMap<string, Field> | undefined
/** Boulders are placed in their own window. */
const usable = (key: string): key is Field => known(key) && key !== 'rocks'
const fields = () => named ??= new Map(Object.keys(preset(0)).filter(usable).map((key) => [plain(key), key]))
let spelled: readonly string[] | undefined
/** Every name the prompt can finish, except the ones people made. */
const fixedNames = () => spelled ??= [...Object.keys(commands), ...words, ...[...fields().values()].map(lispName)].sort((a, b) => a.localeCompare(b, 'en'))
export const fieldNamed = (name: string) => fields().get(plain(name))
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
  { fill: '(scene (car (scenes "rain")))', text: '(scene (car (scenes "rain")))', note: 'Load the first one found' },
  { fill: '(defun storm () (rain 90) (wind 3))', text: '(defun storm () (rain 90) (wind 3))', note: 'Make your own, then run (storm)' },
]
const most = 12

/** A question back, with answers to click. Like any failure it stops the line. */
class Choice extends Error {
  constructor(readonly lines: readonly Line[]) {
    super('Which one?')
  }
}
/** Remembers a map, and puts it back when called. */
function snapshot(map: Map<string, unknown>) {
  const was = [...map]
  return () => {
    map.clear()
    for (const [name, value] of was) map.set(name, value)
  }
}
/** Loading, looking up and changing cost more than adding two numbers. One line
 * can do a thousand of them. */
const costly = steps / 1000
const identical = (a: unknown, b: unknown) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))

/** Settings, scenes and your own functions in one Lisp. Running a line changes
 * nothing by itself. It returns everything to do at once, or only a complaint. */
export class SceneLisp {
  /** The scene before the line, and as the line has made it so far. */
  private base: Settings = preset(0)
  private work: Settings = this.base
  /** Settings the line changed itself. Some of them change others. */
  private readonly asked = new Set<Field>()
  private glides = new Map<Parameter, Glide>()
  private visit: number | undefined
  private lines: Line[] = []
  /** What a command lists, shown only when it is the whole command. */
  private listing: Line[] = []
  /** Counts changes, to tell whether a form made one. */
  private changes = 0
  private leaving = false
  private noHdr: string | undefined
  private readonly lisp = new Lisp((name) => {
    if (Object.hasOwn(commands, name)) return (args, spend) => this.command(name, args, spend)
    const key = fieldNamed(name)
    return key && ((args, spend) => this.setting(key, args, spend))
  })

  /** Functions and globals people made, as text that makes them again. */
  get sources() {
    return this.lisp.sources
  }
  restore(sources: Iterable<string>) {
    // Before there was (defvar), what people made with (setq) was global.
    for (const source of sources) try { this.lisp.run(read(source.replace(/^\(setq /, '(defvar '))) } catch { /* An older name may now be a setting. */ }
  }
  /** Another scene is on the screen, so the names of the last one go. */
  leave() {
    this.lisp.leave()
  }

  /** `noHdr` says why HDR can't be turned on, when it can't. */
  run(text: string, settings: Settings, noHdr?: string): Answer {
    this.base = this.work = settings
    this.noHdr = noHdr
    this.asked.clear()
    this.glides = new Map()
    this.visit = undefined
    this.lines = []
    this.listing = []
    this.leaving = false
    const undo = this.lisp.state.map(snapshot)
    try {
      let result: string | undefined
      let { changes } = this
      this.lisp.run(this.bare(read(text)), (form, value) => {
        const [head] = isList(form) ? form : []
        const told = isName(head) && Object.hasOwn(commands, head.text)
        if (told) this.lines.push(...this.listing)
        result = told || changes !== this.changes ? undefined : this.answer(form, value)
        this.listing = []
        changes = this.changes
      })
      const { glides, visit, leaving } = this
      const changed = [...new Set<Field>([...this.asked, ...glides.keys()])].map((key): Line => {
        const glide = isNumber(key) ? glides.get(key) : undefined
        return { text: reading(key, this.now(key)), ...(glide && { note: `in ${glide.seconds} s` }) }
      })
      this.lines.push(...changed.slice(0, most))
      if (changed.length > most) this.lines.push({ text: `and ${changed.length - most} more` })
      if (result !== undefined && !leaving && !this.lines.some(({ text: line }) => line === result)) this.lines.push({ text: result })
      return { lines: this.lines, patch: this.patch(), glides, visit, bye: leaving }
    } catch (error) {
      for (const putBack of undo) putBack()
      return { lines: this.complaint(error), patch: {}, glides: new Map(), visit: undefined, bye: false }
    }
  }
  /** One change for the whole line. A liquid brings its own viscosity, so when
   * the order mattered this spells out everything that came of it. */
  private patch(): Partial<Settings> {
    const { base, work } = this
    const asked: Partial<Settings> = Object.fromEntries([...this.asked].map((key) => [key, work[key]]))
    const alone = applyPatch(base, asked)
    const keys = Object.keys(work) as (keyof Settings)[]
    if (keys.every((key) => identical(alone[key], work[key]))) return asked
    return { ...Object.fromEntries(keys.filter((key) => !identical(base[key], work[key])).map((key) => [key, work[key]])), ...asked }
  }

  /** `flow 18` means (flow 18). */
  private bare(program: Value[]): Value[] {
    const [head, ...rest] = program
    if (!isName(head) || (!rest.length && this.lisp.holds(head.text))) return program
    return this.lisp.has(head.text) || rest.length ? [program] : program
  }
  private answer(form: Value | undefined, value: Value) {
    const [head, ...args] = form && isList(form) ? form : []
    const key = isName(head) && !args.length && !this.lisp.functions.has(head.text) ? fieldNamed(head.text) : undefined
    if (key) return reading(key, this.now(key))
    return isName(value) ? value.text.toUpperCase() : show(value)
  }
  private complaint(error: unknown): Line[] {
    if (error instanceof Choice) return [...error.lines]
    if (error instanceof UnknownName) {
      const near = searchSettings(error.text.replaceAll('-', ' '), this.base).filter(usable).slice(0, 5)
      return [{ wrong: true, text: near.length ? `${error.message} Is it one of these?` : `${error.message} Try (find "${error.text}") or (help).` }, ...near.map((key) => this.about(key))]
    }
    return [{ wrong: true, text: error instanceof RangeError ? 'That calls itself too many times.' : error instanceof Error ? error.message : String(error) }]
  }
  private about(key: Field): Line {
    return { text: lispName(key), note: `${settingLabel(key)}, ${displayValue(key, this.now(key))}`, fill: `(${lispName(key)} ` }
  }

  /** The value a line has given a setting so far, before anything moves. */
  private now(key: Field): unknown {
    return (isNumber(key) ? this.glides.get(key)?.to : undefined) ?? this.work[key]
  }
  private setting(key: Field, args: readonly Value[], spend: Spend): Value {
    const name = lispName(key)
    const [value, over, seconds, ...extra] = args
    if (value !== undefined) {
      if (over !== undefined && !(isName(over) && over.text === ':over' && typeof seconds === 'number' && seconds >= 0 && seconds <= 600 && !extra.length))
        throw Error(`After the value there can only be a time in seconds, up to 600: (${name} ${show(value)} :over 4)`)
      spend(costly)
      this.set(key, value, typeof seconds === 'number' ? seconds : 0)
    }
    const now = this.now(key)
    return typeof now === 'number' || typeof now === 'string' || now === true ? now : null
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
    if (key === 'hdr' && next === true && this.noHdr) throw Error(`${this.noHdr} Nothing changed.`)
    let read: Partial<Settings>
    try {
      read = readTourPatch({ $mix: 1, [key]: next })
    } catch { throw wrong() }
    const to = read[key]
    if (to === undefined) throw wrong()
    if (isNumber(key)) this.glides.delete(key)
    this.changes++
    if (seconds) {
      if (!isNumber(key) || typeof to !== 'number') throw Error(`${name} can’t move gradually. Leave out :over.`)
      this.glides.set(key, { to, seconds })
      return
    }
    const made = applyPatch(this.work, { [key]: to })
    for (const other of this.glides.keys()) if (made[other] !== this.work[other]) this.glides.delete(other)
    this.work = made
    this.asked.add(key)
  }

  private command(name: string, args: readonly Value[], spend: Spend): Value {
    const [first] = args
    spend(costly)
    const words = () => {
      if (typeof first === 'string' && first.trim()) return first
      if (isName(first)) return first.text
      throw Error(`Put what you are looking for in quotes: ${commands[name]}`)
    }
    switch (name) {
      case 'help': {
        const { functions, globalNames, localNames } = this.lisp
        const everywhere = [...[...functions.keys()].map((item) => `(${item})`), ...globalNames]
        this.listing.push(...help)
        if (everywhere.length) this.listing.push({ text: `Yours in every scene: ${everywhere.join(' ')}` })
        if (localNames.length) this.listing.push({ text: `Only in this scene: ${localNames.join(' ')}` })
        return null
      }
      case 'bye':
        this.leaving = true
        return null
      case 'find': {
        const found = searchSettings(words(), this.base).filter(usable)
        this.list(found.map((key) => () => this.about(key)), 'settings')
        return found.map(lispName)
      }
      case 'scenes': {
        const found = first === undefined ? sceneCatalog() : sceneCatalog().filter(sceneFilter(words()))
        this.list(found.map(({ name: title, description }) => () => ({ text: title, note: description, fill: `(scene ${show(title)})` })), 'scenes')
        return found.map((scene) => scene.name)
      }
      case 'scene': return this.scene(first === undefined ? undefined : words())
      default: {
        const own = isName(first) || typeof first === 'string' ? (isName(first) ? first.text : first.toLowerCase()) : ''
        if (!this.lisp.forget(own)) throw Error(`You have nothing by that name to forget. It looks like ${commands[name]}`)
        this.lines.push({ text: `Forgot ${own}.` })
        return null
      }
    }
  }
  private list(found: readonly (() => Line)[], kind: string) {
    this.listing.push(...found.slice(0, most).map((line) => line()))
    if (!found.length) this.listing.push({ text: `No ${kind} match.` })
    else if (found.length > most) this.listing.push({ text: `${most} of ${found.length} ${kind}. Add a word to narrow it down.` })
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
      this.listing = [{ text: `${found.length} scenes have ${show(wanted)} in their name. Which one?` }]
      this.list(found.map(({ name: title, description }) => () => ({ text: title, note: description, fill: `(scene ${show(title)})` })), 'scenes')
      throw new Choice(this.listing)
    }
    this.visit = only.index
    this.base = this.work = preset(only.index, this.base)
    this.asked.clear()
    this.glides.clear()
    this.leave()
    this.changes++
    this.lines.push({ text: only.name, note: only.description })
    return only.name
  }

  /** What can come next at the caret. */
  complete(line: string, caret: number, settings: Settings): Completion {
    const place = placeAt(line, caret)
    if (!place || /^[-+.]?\d/.test(place.typed)) return nothingNext
    const { before: [head, ...args], text, marked, nested, typed, to } = place
    const space = /^[\s)]/.test(line.slice(to)) ? '' : ' '
    const close = text === 'closed' ? '' : '"'
    if (!text && (!head || marked)) {
      const names = head === 'forget' ? this.own() : [...this.own(nested), ...this.names(settings)]
      return completion(place, names, '', space)
    }
    const key = fieldNamed(head ?? '')
    if (!text && args.length === 1 && key && isNumber(key) && ':over'.startsWith(typed)) return completion(place, [{ text: ':over', note: () => 'then a time in seconds' }], '', space)
    const texts = args.length ? [] : this.texts(head ?? '', key)
    const found = completion(place, texts, text ? '' : '"', close)
    // A variable can stand anywhere, but only once someone starts to type it.
    return text || found.options.length || !typed ? found : completion(place, this.own().filter(({ text }) => this.lisp.holds(text)), '', space)
  }
  /** What people made. Functions alone go first in parentheses. */
  private own(called = false): Candidate[] {
    const { functions, globalNames, localNames } = this.lisp
    return [
      ...[...functions.keys()].map((text) => ({ text, note: () => 'yours' })),
      ...called ? [] : [...localNames, ...globalNames].map((text) => ({ text, note: () => 'yours' })),
    ]
  }
  private names(settings: Settings): Candidate[] {
    return fixedNames().map((text) => {
      const key = fieldNamed(text)
      return key ? { text, note: () => displayValue(key, settings[key]), words: settingLabel(key) } : { text, note: () => commands[text] ?? '' }
    })
  }
  /** What goes in quotes after a name. */
  private texts(head: string, key: Field | undefined): Candidate[] {
    if (key) return isChoice(key) ? choices[key][1].map((text) => ({ text })) : []
    if (head !== 'scene') return []
    return sceneCatalog().map(({ name, description }) => ({ text: show(name).slice(1, -1), note: () => description, words: description }))
  }
  /** What fits after a whole name. */
  hint(line: string, settings: Settings) {
    const place = placeAt(line, line.length)
    const key = place && !place.typed && !place.text && place.before.length === 1 ? fieldNamed(place.before[0] ?? '') : undefined
    return key ? `${displayValue(key, settings[key])} now, takes ${accepts(key)}` : ''
  }
}
