import type { BindingHost, BindingView, Profile } from '@waterfallsim/studio/controls/profiles'
import { bindingCommand, bindingChoices, BindingLine } from '@waterfallsim/studio/ui/lisp-bindings'
import { placeAt } from '@waterfallsim/studio/ui/lisp-place'
import { documentation, examples, topics } from '@waterfallsim/studio/ui/lisp-help'
import { appNotes } from '@waterfallsim/studio/ui/app-notes'
import { called, compileTour, components, customLayout, librarySource, makePanel, nameOf, nativeApp, scenesCalled, studioSyntax, transport, type Clock, type Playback } from '@waterfallsim/studio/ui/lisp-studio'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { sources, type LoggedEvent } from '@waterfallsim/studio/scene/event-log'
import { isEmpty, isList, isName, Lisp, Name, Presented, read, show, steps, TakenName, UnknownName, words, type Spend, type Value } from '@waterfallsim/studio/scene/lisp'
import { copyValues } from '@waterfallsim/studio/scene/frames'
import { applyPatch, patchView } from '@waterfallsim/studio/scene/recipe'
import { sceneCatalog, sceneFilter, type Scene } from '@waterfallsim/studio/scene/scene-search'
import { controls, preset, presets, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { appDirectory, findApps, canEmbed, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { choices, isChoice, searchSettings, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Line } from '@waterfallsim/studio/ui/command-log'
import { completion, nothingNext, type Candidate, type Completion } from '@waterfallsim/studio/ui/completion'
import type { EditedScene } from '@waterfallsim/studio/ui/edit-history-controller'
import { clockTime, findEvents } from '@waterfallsim/studio/ui/event-words'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { describeMade, yours } from '@waterfallsim/studio/ui/lisp-describe'
import { hint } from '@waterfallsim/studio/ui/lisp-hints'
import { accepts, allFields, asValue, fieldNamed, isNumber, isToggle, lispName, reading, settingCall, usable, valueWords } from '@waterfallsim/studio/ui/lisp-names'
import { completeThing, hintThing, shownThing, things, useThing, valueInPart, type Alias, type Bench } from '@waterfallsim/studio/ui/lisp-things'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import type { Glide } from '@waterfallsim/studio/ui/setting-glides'
import { sheetRows } from '@waterfallsim/studio/ui/sheet-rows'
import { sceneName, stepWords } from '@waterfallsim/studio/ui/step-words'
import { idleIn } from '@waterfallsim/studio/ui/why-idle'
export { accepts, fieldNamed, lispName } from '@waterfallsim/studio/ui/lisp-names'

/** What the listener asks of the simulator, in this order. */
export interface Answer {
  readonly bindings?: Profile
  readonly showBinding?: BindingView
  readonly lines: readonly Line[]
  readonly visit: number | undefined
  readonly patch: Partial<Settings>
  readonly glides: ReadonlyMap<Parameter, Glide>
  /** Apps to open, or to close. */
  readonly windows: ReadonlyMap<AppId, boolean>
  /** A step of the history to go to, as the History window asks for it. */
  readonly travel: { readonly event: 'history-go' | 'history-move'; readonly detail: number } | undefined
  readonly playback?: Playback | undefined
  readonly focusPanel?: number | undefined
  readonly bye: boolean
}
/** What a line can read of the app, besides the settings. */
export interface AppView {
  readonly bindings?: BindingHost['read'] | undefined
  readonly clock?: Clock | undefined
  readonly tours?: (() => Tour[]) | undefined
  readonly instances?: ReadonlyMap<number, string>
  readonly instance?: Map<string, Value> | undefined
  /** Why HDR can't be turned on, when it can't. */
  readonly noHdr?: string | undefined
  readonly openApps?: ReadonlySet<AppId>
  /** Oldest first. */
  readonly events?: readonly LoggedEvent[]
  readonly history?: EditHistory | undefined
  /** What is changing the scene by itself. */
  readonly moving?: EditedScene['moving']
}

/** A direct read can supply a control, a command can supply a listing, and
 * a part such as (lfo 'a :moves) explicitly returns plain data. */
type View = { field: Field } | { lines: readonly Line[] } | 'data'

let spelled: readonly string[] | undefined
/** Every name the prompt can finish, except the ones people made. */
const fixedNames = () => spelled ??= [...Object.keys(commands), ...Object.keys(things), ...words, ...allFields().map(lispName)].sort((a, b) => a.localeCompare(b, 'en'))

const commands: Record<string, string> = Object.fromEntries(Object.entries(examples).filter(([key]) =>
  !words.includes(key) && !Object.hasOwn(things, key) && !['lists', 'loops', 'conditions'].includes(key)))
const openEvents = { text: `(open ${show(appDirectory.events.title)})`, fill: '(open "events")' }
const help: readonly Line[] = [
  { fill: '(flow)', text: '(flow)', note: 'Read a setting' },
  { fill: '(flow 18)', text: '(flow 18)', note: 'Change it' },
  { fill: '(flow 18 :over 4)', text: '(flow 18 :over 4)', note: 'Get there in 4 seconds' },
  // (connect) tells about (disconnect) too.
  ...Object.entries(things).filter(([name]) => name !== 'disconnect').map(([, { example, note }]) => ({ fill: example, text: example, note })),
  { fill: '(find "fog")', text: '(find "fog")', note: 'Look for settings' },
  { fill: '(scenes "rain")', text: '(scenes "rain")', note: 'Look for scenes' },
  { fill: '(scene "lamp street")', text: '(scene "lamp street")', note: 'Load a scene' },
  { fill: '(help "topics")', text: '(help "topics")', note: 'Browse apps, layouts, controllers, scopes, tours, sound and language. Try (help "embed").' },
  { ...openEvents, note: 'Open an app. Also (close), (events), (history), (undo) and (redo)' },
  { fill: '(defun storm () (rain 90) (wind 3))', text: '(defun storm () (rain 90) (wind 3))', note: `Your own. (storm) runs it, (describe 'storm) shows it` },
]
const most = 12

/** A question back, with answers to click. Like any failure it stops the line. */
class Choice extends Error {
  constructor(readonly lines: readonly Line[]) {
    super('Which one?')
  }
}
const titleOf = (id: AppId) => appDirectory[id].title
const sceneLine = ({ index, name, description }: Pick<Scene, 'index' | 'name' | 'description'>): Line =>
  ({ text: name, note: description, fill: `(scene ${show(name)})`, shown: { kind: 'scene', index } })
/** For the exact name of a scene, as (scenes) returns it. */
function sceneCalled(name: Value): Line | undefined {
  const index = typeof name === 'string' ? presets.findIndex((scene) => scene.name === name) : -1
  const scene = presets[index]
  return scene && sceneLine({ ...scene, index })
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
const nameText = (value: Value) => isName(value) ? value.text : typeof value === 'string' ? value : ''
/** Each event or step of the history that a line looks through. */
const row = 5
const identical = (a: unknown, b: unknown) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))

/** Settings, scenes and your own functions in one Lisp. Running a line changes
 * nothing by itself. It returns everything to do at once, or only a complaint. */
export class SceneLisp {
  /** The scene before the line, and as the line has made it so far. */
  private base: Settings = preset(0)
  private work: Settings = this.base
  /** Settings the line changed itself. Some of them change others. */
  private readonly asked = new Set<Field>()
  /** What a thing changed that is no setting, such as connections, and the lines that tell. */
  private readonly altered = new Set<keyof Settings>()
  private readonly told = new Map<string, (scene: Settings) => Line>()
  /** Settings that were changed under a thing's name for them. */
  private readonly aliases = new Map<Field, Alias>()
  private glides = new Map<Parameter, Glide>()
  private visit: number | undefined
  private windows = new Map<AppId, boolean>()
  private readonly library = new Map<string, Value>()
  private playback: Answer['playback']
  private focusPanel: Answer['focusPanel']
  private bindings: BindingLine | undefined
  nextCue() { this.lisp.nextCue() }
  endTour() { this.lisp.endTour() }
  private travel: Answer['travel']
  private lines: Line[] = []
  /** What a command lists, shown only when it is the whole command. */
  private listing: Line[] = []
  /** Counts changes, to tell whether a form made one. */
  private changes = 0
  private leaving = false
  /** The line as it was read, for a hint about a word in it. */
  private program: readonly Value[] = []
  private saved: ReadonlyMap<string, string> = new Map()
  private app: AppView = {}
  private readonly lisp: Lisp<View> = new Lisp<View>((name) => {
    const command = Object.hasOwn(commands, name)
    if (command || Object.hasOwn(things, name)) return (args, spend) => {
      this.listing = []
      const value = command ? this.command(name, args, spend) : this.thing(name, args, spend)
      return new Presented(value, command || this.listing.length ? { lines: this.listing } : 'data')
    }
    const field = fieldNamed(name)
    if (field) return (args, spend) => new Presented(this.setting(field, args, spend), args.length ? 'data' : { field })
  }, (name) => !!fieldNamed(name) || (Object.hasOwn(things, name) && !things[name]?.use), (name) => !!fieldNamed(name),
    (name, args) => studioSyntax(name, args, this.library, this.lisp.written))

  /** Called while the submission can still be rolled back. */
  constructor(private readonly persist?: (before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>, written: ReadonlySet<string>) => void) {}

  /** Functions and globals people made, as text that makes them again. */
  get sources() {
    return this.saved
  }
  restore(sources: Iterable<string>) {
    // Before there was (defvar), what people made with (setq) was global.
    for (const source of sources) {
      // A damaged entry may fail after making one of several definitions.
      // Keep the earlier entries intact, then continue with the next one.
      const undo = this.lisp.state.map(snapshot)
      try {
        const program = read(source.replace(/^\(setq /, '(defvar '))
        const first = program[0]
        if (first && isList(first) && ['defapp', 'deftour'].includes(nameOf(first[0])))
          studioSyntax(nameOf(first[0]), first.slice(1), this.library, this.lisp.written, true)
        else this.lisp.restore(program)
      }
      catch { for (const putBack of undo) putBack() }
    }
    this.saved = this.sourcesWithLibrary()
  }
  private sourcesWithLibrary() {
    const sources = new Map(this.lisp.sources)
    for (const [key, value] of this.library) sources.set(key, librarySource(key, value))
    return sources
  }
  /** What can't be written down, or not be made again from that, fails the line. */
  private save() {
    const sources = this.sourcesWithLibrary()
    for (const [name, source] of sources) {
      if (this.saved.get(name) === source || this.library.has(name)) continue
      try { new Lisp(() => undefined).restore(read(source)) } catch { throw Error(`${name.replace(/^\w+ /, '')} got too big to save.`) }
    }
    this.persist?.(this.saved, sources, this.lisp.written)
    this.saved = sources
  }
  /** Another scene is on the screen, so the names of the last one go. */
  leave() {
    this.lisp.leave()
  }

  run(text: string, settings: Settings, app: AppView = {}): Answer {
    this.base = this.work = settings
    this.app = app
    this.lisp.context(app.instance, !!app.clock?.tour)
    this.bindings = app.bindings ? new BindingLine(app.bindings()) : undefined
    this.playback = this.focusPanel = undefined
    const rollbackLibrary = snapshot(this.library)
    this.startAfresh()
    this.glides = new Map()
    this.visit = this.travel = undefined
    this.windows = new Map()
    this.lines = []
    this.listing = []
    this.leaving = false
    const undo = this.lisp.state.map(snapshot)
    try {
      let result: Line | undefined, panel: readonly Line[] | undefined
      let { changes } = this
      this.program = this.bare(read(text)).map((form) => this.named(form))
      this.lisp.run(this.program, (_, value, view) => {
        result = undefined
        // A function can edit the scene and still return a panel.
        panel = view === undefined ? this.panel(value) : undefined
        if (view && view !== 'data') {
          if ('lines' in view) this.lines.push(...view.lines)
          else result = this.reading(view.field)
        } else if (!panel && changes === this.changes) {
          result = { text: isName(value) ? value.text.toUpperCase() : show(value) }
        }
        changes = this.changes
      })
      const { glides, visit, windows, travel, leaving } = this
      if (this.playback && (visit !== undefined || travel || this.asked.size || this.altered.size || glides.size))
        throw Error('Use playback commands on a separate line from scene edits.')
      if (travel && (this.asked.size || this.altered.size || glides.size || visit !== undefined)) throw Error('Going through the history needs a line without other changes to the scene.')
      const every = [...new Set<Field>([...this.asked, ...glides.keys()])]
      // A copy of a whole LFO or channel sets a lot that was so already.
      const other = every.length > most ? every.filter((key) => this.now(key) !== this.base[key]) : []
      const changed = other.length ? other : every, idle = idleIn(this.outcome)
      for (const line of this.told.values()) this.lines.push(line(this.work))
      this.lines.push(...changed.slice(0, most).map((key): Line => {
        const glide = isNumber(key) ? glides.get(key) : undefined, alias = this.aliases.get(key), now = this.now(key)
        const note = [glide && `in ${glide.seconds} s`, idle(key)].filter(Boolean).join('. ')
        return { text: alias ? `${alias.name} ${alias.words(now)}` : reading(key, now), ...(note && { note }) }
      }))
      if (changed.length > most) this.lines.push({ text: `and ${changed.length - most} more` })
      // One line need not say it again. A panel shows all of its controls.
      if (!leaving && panel) this.lines.push(...panel)
      if (!leaving && result && !this.lines.some(({ text: line }) => line === result?.text)) this.lines.push(result)
      const patch = this.patch()
      this.save()
      return { lines: this.lines, patch, glides, visit, windows, travel, bye: leaving, playback: this.playback, focusPanel: this.focusPanel,
        ...(this.bindings?.profile && { bindings: this.bindings.profile }),
        ...(this.bindings?.view && { showBinding: this.bindings.view }) }
    } catch (error) {
      for (const putBack of undo) putBack()
      rollbackLibrary()
      return { lines: this.complaint(error), patch: {}, glides: new Map(), visit: undefined, windows: new Map(), travel: undefined, bye: false }
    } finally {
      this.lisp.context()
    }
  }
  /** The scene once everything has come to where it goes. */
  private get outcome(): Settings {
    return this.glides.size ? { ...this.work, ...Object.fromEntries([...this.glides].map(([key, { to }]) => [key, to])) } : this.work
  }
  /** Nothing is asked of this scene yet. */
  private startAfresh() {
    this.asked.clear()
    this.altered.clear()
    this.aliases.clear()
    this.told.clear()
  }
  /** One change for the whole line. A liquid brings its own viscosity, so when
   * the order mattered this spells out everything that came of it. */
  private patch(): Partial<Settings> {
    const { base, work } = this
    // A connection that was taken away and put back is no change.
    const altered = [...this.altered].filter((key) => !identical(base[key], work[key]))
    const asked: Partial<Settings> = Object.fromEntries([...this.asked, ...altered].map((key) => [key, work[key]]))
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
  /** (describe storm) means (describe 'storm), because it is about the name. */
  private named(form: Value): Value {
    const [head, what, ...more] = isList(form) ? form : []
    return isName(head) && ['describe', 'help', 'scope', 'source'].includes(head.text) && isName(what) && !more.length && !this.lisp.runs(head.text) ? [head, [new Name('quote'), what]] : form
  }
  private reading(key: Field): Line {
    return { text: reading(key, this.now(key)), shown: { kind: 'setting', field: key } }
  }
  /** A list of nothing but settings, scenes, LFOs and channels shows what it
   * names, so a function can return a small panel: '(flow mist (lfo a)). */
  private panel(value: Value): readonly Line[] | undefined {
    const scene = sceneCalled(value)
    if (scene) return [scene]
    if (!isList(value) || !value.length) return undefined
    const lines: Line[] = []
    // A mixed list is data even if its first twelve entries look like controls.
    for (const item of value) {
      const line = this.line(item)
      if (!line) return undefined
      if (lines.length < most) lines.push(line)
    }
    return value.length > most ? [...lines, { text: `and ${value.length - most} more` }] : lines
  }
  private line(item: Value): Line | undefined {
    if (isList(item) && item.length > 2) return undefined
    const [kind = null, who] = isList(item) ? item : [item]
    const scene = isList(item) ? undefined : sceneCalled(kind)
    if (scene) return scene
    const key = who === undefined && nameText(kind) ? fieldNamed(nameText(kind)) : undefined
    // (find) writes names as they stand here. "Rain" is what (weather) says, and no name.
    if (key && (isName(kind) || kind === lispName(key))) return this.reading(key)
    // In a list that is quoted already, (lfo 'a) has a quote of its own.
    if (who === undefined) return undefined
    const one = isList(who) && who.length === 2 && isName(who[0]) && who[0].text === 'quote' ? who[1] ?? null : who
    const shown = shownThing(nameText(kind), nameText(one))
    return shown && { text: show(item), shown }
  }
  private complaint(error: unknown): Line[] {
    if (error instanceof Choice) return [...error.lines]
    if (error instanceof TakenName) return [{ wrong: true, text: error.message, ...(!error.instead.includes('…') && { fill: error.instead }) }]
    const elsewhere = error instanceof UnknownName && hint(error, this.program, (name) => !!fieldNamed(name))
    if (elsewhere) return [elsewhere]
    if (error instanceof UnknownName && error.use === 'function') {
      const near = searchSettings(error.text.replaceAll('-', ' '), this.base).filter(usable).slice(0, 5)
      return [{ wrong: true, text: near.length ? `${error.message} Is it one of these?` : `${error.message} Try (find "${error.text}") or (help).` }, ...near.map((key) => this.about(key))]
    }
    return [{ wrong: true, text: error instanceof RangeError ? 'That calls itself too many times.' : error instanceof Error ? error.message : String(error) }]
  }
  private about(key: Field): Line {
    return { text: lispName(key), note: `${settingLabel(key)}, ${valueWords(key, this.now(key))}`, fill: `(${lispName(key)} ` }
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
    return asValue(key, this.now(key))
  }
  private set(key: Field, value: Value, seconds: number, alias?: Alias) {
    const name = alias?.name ?? lispName(key)
    const wrong = () => Error(`${name} takes ${accepts(key)}. Nothing changed.`)
    let next: unknown
    if (isToggle(key)) {
      const on = value === true || value === 1
      if (!on && !isEmpty(value) && value !== 0) throw wrong()
      next = isNumber(key) ? Number(on) : on
    } else if (isNumber(key)) {
      const [, low, high] = controls[key]
      if (typeof value !== 'number') throw wrong()
      // Three steps of 0.1 from 23.7 end a hair beside 24, and mean 24.
      const meant = [low, high].find((end) => Math.abs(value - end) < (high - low) * 1e-9) ?? value
      if (!(meant >= low && meant <= high)) throw wrong()
      next = meant
    } else if (isChoice(key)) {
      const said = isName(value) ? value.text : value
      next = typeof said === 'string' ? choices[key][1].find((option) => option.toLowerCase() === said.toLowerCase()) : undefined
    }
    if (key === 'hdr' && next === true && this.app.noHdr) throw Error(`${this.app.noHdr} Nothing changed.`)
    let read: Partial<Settings>
    try {
      // Check only the field at the prompt. A saved tour also fills in older defaults.
      read = readAppPatch({ [key]: next }, new Set([key]))
    } catch { throw wrong() }
    const to = read[key]
    if (to === undefined) throw wrong()
    if (isNumber(key)) this.glides.delete(key)
    if (alias) this.aliases.set(key, alias)
    else this.aliases.delete(key)
    this.changes++
    if (seconds) {
      if (!isNumber(key) || typeof to !== 'number') throw Error(`${name} can’t move gradually. Leave out :over.`)
      this.glides.set(key, { to, seconds })
      return
    }
    const made = patchView(this.work, { [key]: to })
    for (const other of this.glides.keys()) if (made[other] !== this.work[other]) this.glides.delete(other)
    this.write(made)
    this.asked.add(key)
  }

  /** Make one private copy on the first edit of each scene. A failed line
   * can discard it without changing the caller's scene or a preset. */
  private write(patch: Partial<Settings>) {
    if (this.work === this.base) this.work = copyValues(this.base)
    Object.assign(this.work, patch)
  }

  private thing(kind: string, args: readonly Value[], spend: Spend): Value {
    spend(costly)
    const bench: Bench = {
      spend,
      scene: () => this.work,
      read: (key) => valueInPart(key, this.now(key)),
      write: (key, value, seconds, alias) => {
        spend(costly)
        this.set(key, value, seconds, alias)
      },
      alter: (patch) => {
        this.write(patch)
        for (const key of Object.keys(patch) as (keyof Settings)[]) this.altered.add(key)
        this.changes++
      },
      tell: (about, line) => this.told.set(about, line),
      list: (lines) => { this.listing = [...lines] },
    }
    return useThing(kind, args, bench)
  }

  private command(name: string, args: readonly Value[], spend: Spend): Value {
    if (bindingCommand(name)) {
      spend(name === 'binding-targets' ? costly * 20 : costly)
      if (!this.bindings) throw Error('The controller profile is unavailable here.')
      const before = this.bindings.profile
      const result = this.bindings.run(name, args, this.work, this.listing)
      if (before !== this.bindings.profile) this.changes++
      return result
    }
    const [first] = args
    const limit = ['bye', 'undo', 'redo', 'pause', 'resume', 'next', 'previous', 'stop', 'instances'].includes(name) ? 0 : 1
    if (args.length > limit) throw Error(`(${name}) takes ${limit ? 'one value' : 'no values'}. Try ${commands[name]}.`)
    spend(costly)
    const words = () => {
      if (typeof first === 'string' && first.trim()) return first
      if (isName(first)) return first.text
      throw Error(`Put what you are looking for in quotes: ${commands[name]}`)
    }
    if (transport.includes(name)) {
      const { clock } = this.app
      if (name === 'tour' && first === undefined) {
        const note = !clock?.tour ? '' : clock.cue < 0 ? 'Entering first scene'
          : `Cue ${clock.cue + 1} · ${clock.time.toFixed(1)} s`
        this.listing.push({ text: clock?.tour?.name ?? 'No tour playing.', note })
        return clock?.tour?.name ?? null
      }
      if (this.playback) throw Error('Use one playback command per line.')
      if (name === 'edit-tour' || ((name === 'tour' || name === 'play') && first !== undefined)) {
        const query = words().toLowerCase(), own = this.library.get('deftour ' + query)
        const matches = own ? [] : called(this.app.tours?.() ?? [], tour => tour.name, query)
        const tour = matches.length === 1 ? matches[0] : undefined
        if (!own && !tour) throw Error('Choose a title with (tours).')
        this.playback = { action: name, tour: own ? compileTour(query, own) : tour! }
      } else {
        if (!clock?.tour) throw Error('Start a tour with (tour "The Grand Tour").')
        if (name === 'seek' && (typeof first !== 'number' || first < 0)) throw Error('Seek takes seconds from zero.')
        this.playback = { action: name === 'play' ? 'resume' : name, ...(typeof first === 'number' && { seconds: first }) }
      }
      this.listing.push({ text: name, note: this.playback.tour?.name ?? clock?.tour?.name ?? '' })
      return null
    }
    if (components.includes(name) || name === 'defapp' || name === 'deftour') throw Error('Use that form directly.')
    switch (name) {
      case 'help': {
        if (first === undefined) {
          this.listing.push(...help, ...yours(this.lisp))
          for (const prefix of ['defapp ', 'deftour ']) {
            const picks = this.definitions(prefix, '').map(text => ({ text, fill: "(source '" + text + ')' }))
            if (picks.length) this.listing.push({ text: prefix.trim(), picks })
          }
        } else {
          const topic = words().toLowerCase()
          const found = fieldNamed(topic) || this.lisp.holds(topic) || this.lisp.runs(topic) ? this.describe(topic) : documentation(topic)
          if (found.length) this.listing.push(...found)
          else if (this.lisp.has(topic)) this.listing.push(...this.describe(topic))
          else this.listing.push({ text: 'No matching topic. Browse all topics.', fill: '(help "topics")' })
        }
        return null
      }
      case 'vars': case 'scope': {
        const target = name === 'scope' ? words().toLowerCase() : undefined
        const entries = name === 'vars' ? this.lisp.variables(first === undefined ? undefined : words()) :
          this.lisp.variables().filter(v => v.name === target).slice(0, 1)
        for (const { name: own, level } of entries) this.listing.push({ text: own, note: level, fill: "(describe '" + own + ')' })
        if (!entries.length) this.listing.push({ text: 'No matching bindings.' })
        return name === 'vars' ? entries.map(v => new Name(v.name)) : entries[0] ? new Name(entries[0].level) : null
      }
      case 'source': case 'forget-app': case 'forget-tour': {
        const id = words().toLowerCase()
        const keys = ['defapp ' + id, 'deftour ' + id].filter(key => this.library.has(key) && (name === 'source' || key.startsWith(name === 'forget-app' ? 'defapp ' : 'deftour ')))
        if (!keys.length) throw Error('Choose a definition with (apps) or (tours).')
        const sources = keys.map(key => librarySource(key, this.library.get(key)!))
        if (name === 'source') for (const text of sources) this.listing.push({ text, fill: text })
        else {
          for (const key of keys) this.library.delete(key)
          this.listing.push({ text: 'Forgot ' + id })
        }
        return sources
      }
      case 'instances': case 'focus-app': {
        const all = this.app.instances ?? new Map<number, string>()
        if (name !== 'instances') {
          if (typeof first !== 'number' || !all.has(first)) throw Error('Choose a panel number from (instances).')
          this.focusPanel = first
        }
        for (const [id, title] of all) this.listing.push({ text: id + ' · ' + title, fill: '(focus-app ' + id + ')' })
        if (!all.size) this.listing.push({ text: 'No mounted panels.' })
        return [...all.keys()]
      }
      case 'apps': case 'describe-app': {
        const query = first === undefined && name === 'apps' ? '' : words()
        const ids = name === 'apps' ? findApps(query).ids : customLayout(this.library, query.toLowerCase()) !== undefined ? [] : [nativeApp(query)!]
        const lines = ids.map(id => () => {
          const action = canEmbed(id) ? 'embed' : 'open'
          return { text: titleOf(id), note: appNotes[id].use, fill: '(' + action + ' ' + show(id) + ')' }
        })
        const custom = name === 'describe-app' && Object.hasOwn(appDirectory, query.toLowerCase())
          ? [] : this.definitions('defapp ', query)
        this.list([...custom.map(title => () => Object.hasOwn(appDirectory, title)
          ? { text: title, note: 'Rename this saved layout in its source', fill: `(source '${title})` }
          : { text: title, fill: `(embed ${show(title)})` }), ...lines], 'apps')
        return [...custom, ...ids.map(titleOf)]
      }
      case 'embed': {
        const value = first && isList(first) ? first : [new Name('embed'), words()]
        return this.displayPanel(value)
      }
      case 'tours': {
        const filter = first === undefined ? '' : words().toLowerCase()
        const names = [...this.definitions('deftour ', filter), ...(this.app.tours?.() ?? []).map(t => t.name).filter(t => t.toLowerCase().includes(filter))]
        this.list(names.map(text => () => ({ text, fill: '(tour ' + show(text) + ')' })), 'tours')
        return names
      }
      case 'describe': {
        const lines = this.describe(words().toLowerCase())
        for (const { text, fill } of lines) spend((fill ?? text).length)
        this.lines.push(...lines)
        return null
      }
      case 'bye':
        this.leaving = true
        return null
      case 'find': {
        const found = searchSettings(words(), this.base).filter(usable)
        this.list(found.map((key) => () => ({ ...this.about(key), shown: { kind: 'setting', field: key } })), 'settings')
        return found.map(lispName)
      }
      case 'scenes': {
        const found = first === undefined ? sceneCatalog() : sceneCatalog().filter(sceneFilter(words()))
        this.list(found.map((scene) => () => sceneLine(scene)), 'scenes')
        return found.map((scene) => scene.name)
      }
      case 'scene': return this.scene(first === undefined ? undefined : words())
      case 'open': case 'close':
        if (name === 'open' && first !== undefined && customLayout(this.library, words().toLowerCase()) !== undefined)
          throw Error('Use (embed ' + show(words()) + ') for a saved layout.')
        return this.window(name, first === undefined ? undefined : words())
      case 'events': return this.events(first === undefined ? '' : words(), spend)
      case 'history': return typeof first === 'number' ? this.go(first) : this.steps(first === undefined ? '' : words(), spend)
      case 'undo': case 'redo': return this.move(name)
      case 'forget': {
        const own = isName(first) || typeof first === 'string' ? (isName(first) ? first.text : first.toLowerCase()) : ''
        if (!this.lisp.forget(own)) throw Error(`You have nothing by that name to forget. It looks like ${commands[name]}`)
        this.lines.push({ text: `Forgot ${own}.` })
        return null
      }
      default: throw Error('Unknown command ' + name)
    }
  }
  /** Everything a name stands for. What people made is first. */
  private describe(name: string): Line[] {
    const made = describeMade(this.lisp, name)
    if (this.lisp.runs(name)) return made
    const key = fieldNamed(name)
    if (key) {
      const now = this.now(key)
      const all = isChoice(key) && choices[key][1].length <= most ? choices[key][1].map(show).join(', ') : accepts(key)
      return [...made, { text: reading(key, now), note: settingLabel(key), fill: settingCall(key, now) }, { text: `Takes ${all}`, note: pathFor(key, this.work) }]
    }
    if (Object.hasOwn(commands, name)) return [...made, { text: commands[name] ?? name, note: 'A command', fill: commands[name] ?? name }]
    const thing = Object.hasOwn(things, name) ? things[name] : undefined
    if (thing) return [...made, { text: thing.example, note: thing.note, fill: thing.example }]
    if (words.includes(name)) return [...made, { text: name, note: 'Part of the language' }]
    if (made.length) return made
    throw this.lisp.missing(name, new UnknownName(name))
  }
  private list(found: readonly (() => Line)[], kind: string) {
    this.listing.push(...found.slice(0, most).map((line) => line()))
    if (!found.length) this.listing.push({ text: `No ${kind} match.` })
    else if (found.length > most) this.listing.push({ text: `${most} of ${found.length} ${kind}. Add a word to narrow it down.` })
  }
  /** The only one found. Several are a question back. */
  private one<T>(found: readonly T[], wanted: string, kind: string, line: (item: T) => Line): T | undefined {
    if (found.length < 2) return found[0]
    this.listing = [{ text: `${found.length} ${kind} fit ${show(wanted)}. Which one?` }]
    this.list(found.map((item) => () => line(item)), kind)
    throw new Choice(this.listing)
  }
  private definitions(prefix: string, query: string) {
    return [...this.library.keys()].filter(n => n.startsWith(prefix)).map(n => n.slice(prefix.length)).filter(n => n.includes(query.toLowerCase()))
  }
  private displayPanel(value: Value) {
    const panel = makePanel(value, name => customLayout(this.library, name))
    this.listing.push({ text: panel.title, shown: { kind: 'panel', panel, state: new Map() } })
    return value
  }
  private window(name: 'open' | 'close', wanted: string | undefined): Value {
    const openApps = new Set(this.app.openApps)
    for (const [id, open] of this.windows) {
      if (open) openApps.add(id)
      else openApps.delete(id)
    }
    if (this.leaving) openApps.delete('lisp')
    const all = name === 'close' ? [...openApps] : findApps().ids
    const line = (id: AppId): Line => ({ text: titleOf(id), note: appDirectory[id].group, fill: `(${name} ${show(id)})` })
    if (wanted === undefined) {
      this.list(all.map((id) => () => line(id)), 'apps')
      return all.map(titleOf)
    }
    // Some titles are hard to type, so the short name in the code works too.
    const byId = all.filter((id) => id === wanted.trim().toLowerCase())
    const found = byId.length ? byId : called(all, titleOf, wanted)
    const only = this.one(found.length ? found : findApps(wanted).ids.filter((id) => all.includes(id)), wanted, 'apps', line)
    if (!only) throw Error(name === 'open' ? `No app is called ${show(wanted)}. (open) lists them.` : `No open window is called ${show(wanted)}. (close) lists them.`)
    // Closing the window with the prompt is the same as leaving it.
    if (only === 'lisp') this.leaving = name === 'close'
    if (name === 'close' && (only === 'lisp' || !this.app.openApps?.has(only))) this.windows.delete(only)
    else this.windows.set(only, name === 'open')
    this.changes++
    this.lines.push({ text: titleOf(only), note: name === 'open' ? 'opens' : 'closes' })
    return titleOf(only)
  }
  /** Newest first, as in the Event Viewer. */
  private events(wanted: string, spend: Spend): Value {
    const { events = [] } = this.app
    spend(events.length * row)
    const source = sources.find((name) => name.toLowerCase() === wanted.trim().toLowerCase())
    const found = findEvents(events, source ? { source, query: '' } : { source: '', query: wanted }).reverse()
    this.list(found.map(({ at, level, source: from, message }) => () => ({ text: `${clockTime(at)}  ${message}`, note: level === 'Information' ? from : `${from}, ${level}` })), 'events')
    if (found.length) this.listing.push({ ...openEvents, note: 'See them with their details' })
    return found.map(({ at, level, source: from, message }) => [clockTime(at), level, from, message])
  }
  private get past() {
    if (!this.app.history) throw Error('The history starts with the scene.')
    return this.app.history
  }
  private steps(wanted: string, spend: Spend): Value {
    spend(this.past.size * row)
    const rows = sheetRows(this.past, wanted).sort((a, b) => b.step - a.step)
    this.list(rows.map(({ step, name, before, after, state }) => () => {
      const note = [name, before && after && `${before} → ${after}`, state].filter(Boolean).join(', ')
      return { text: `(history ${step})`, note, fill: `(history ${step})` }
    }), 'steps')
    return rows.map(({ step, name, before, after }) => [step, name, before, after])
  }
  private leap(travel: NonNullable<Answer['travel']>, line: Line): Value {
    if (this.travel) throw Error('One step of the history at a time.')
    this.travel = travel
    this.changes++
    this.lines.push(line)
    return null
  }
  private go(id: number): Value {
    const step = this.past.step(id)
    if (!step && id !== 0) throw Error(`There is no step ${id}. (history) lists them.`)
    return this.leap({ event: 'history-go', detail: id }, step ? { text: stepWords(step).name, note: stepWords(step).effect } : { text: 'Session began' })
  }
  private move(name: 'undo' | 'redo'): Value {
    const { past, app: { moving } } = this
    if (moving && (name === 'redo' || moving === 'score')) throw Error(`There is no (${name}) while a ${moving === 'score' ? 'scored test' : moving} is running.`)
    // Undo ends a tour or a morph, whatever the last step was.
    if (moving) return this.leap({ event: 'history-move', detail: -1 }, { text: `Undo the ${moving}`, note: `back to ${sceneName(past.line.visit)}` })
    const id = name === 'redo' ? past.ahead() : past.back() === undefined ? undefined : past.line.at
    const step = past.step(id ?? -1)
    if (!step) throw Error(`Nothing to ${name}.`)
    const { name: title, effect } = stepWords(step)
    return this.leap({ event: 'history-move', detail: name === 'undo' ? -1 : 1 }, { text: `${name === 'undo' ? 'Undo' : 'Redo'} ${title}`, note: effect })
  }
  private scene(wanted: string | undefined): Value {
    if (wanted === undefined) throw Error(`Name a scene: ${commands.scene}`)
    const only = this.one(scenesCalled(wanted), wanted, 'scenes', sceneLine)
    if (!only) throw Error(`No scene is called ${show(wanted)}. Try (scenes ${show(wanted)}).`)
    this.visit = only.index
    this.base = this.work = preset(only.index, this.base)
    this.startAfresh()
    this.glides.clear()
    this.leave()
    this.changes++
    this.lines.push({ text: only.name, note: only.description })
    return only.name
  }

  /** What can come next at the caret. */
  complete(line: string, caret: number, settings: Settings, app: AppView = {}): Completion {
    const place = placeAt(line, caret)
    if (!place || (!place.text && /^[-+.]?\d/.test(place.typed))) return nothingNext
    const { text, marked, nested, quoted, typed, to } = place
    const [head, ...args] = quoted ? [] : place.before
    const space = /^[\s)]/.test(line.slice(to)) ? '' : ' '
    const close = text === 'closed' ? '' : '"'
    const own = this.lisp.runs(head ?? '')
    const next = own ? undefined : completeThing(place, settings, space)
    if (next) return next
    const described = (head === 'describe' || head === 'scope') && !args.length
    if (!text && (!head || marked || described)) {
      const names = head === 'forget' ? this.own() : [...this.own(nested && !described), ...this.names(settings)]
      return completion(place, names, '', space)
    }
    const key = own ? undefined : fieldNamed(head ?? '')
    if (!text && args.length === 1 && key && isNumber(key) && !isToggle(key) && ':over'.startsWith(typed)) return completion(place, [{ text: ':over', note: () => 'then a time in seconds' }], '', space)
    if (!own && head && app.bindings && bindingCommand(head)) {
      const choices = bindingChoices(head, args, app.bindings, settings, typed)
      if (choices[0]) {
        const bare = choices[0].text.startsWith(':') || args.at(-1) === ':enabled'
        return completion(place, choices, text || bare ? '' : '"', bare ? space : close)
      }
    }
    const texts = args.length || own ? [] : this.texts(head ?? '', key, app)
    const open = text ? '' : '"'
    const found = completion(place, texts, open, close)
    if (found.options.length && (head === 'embed' || head === 'describe-app' || head === 'open' || head === 'close')) {
      // Match and display titles. Only a chosen native app puts its permanent ID
      // in the program. A shared prefix still completes part of a title.
      const ids = new Map(texts.map(item => [item.text, item.id]))
      const options = found.options.map(option => {
        const id = ids.get(option.text)
        return id ? { ...option, insert: open + id + close } : option
      })
      return { ...found, options, agreed: found.agreed && options.length === 1 ? options[0]!.insert : found.agreed }
    }
    // A variable can stand anywhere, but only once someone starts to type it.
    return text || found.options.length || !typed ? found : completion(place, this.own().filter(({ text }) => this.lisp.holds(text)), '', space)
  }
  /** What people made. After a ( only functions fit. */
  private own(functionsOnly = false): Candidate[] {
    const { functions, globalNames, localNames } = this.lisp
    return [
      ...[...functions.keys()].map((text) => ({ text, note: () => 'yours' })),
      ...[...localNames, ...globalNames].filter((name) => !functions.has(name) && (!functionsOnly || this.lisp.runs(name))).map((text) => ({ text, note: () => 'yours' })),
    ]
  }
  private names(settings: Settings): Candidate[] {
    return fixedNames().filter((text) => !this.lisp.runs(text)).map((text) => {
      const key = fieldNamed(text)
      return key ? { text, note: () => valueWords(key, settings[key]), words: settingLabel(key) } : { text, note: () => commands[text] ?? things[text]?.example ?? '' }
    })
  }
  /** What goes in quotes after a name. */
  private texts(head: string, key: Field | undefined, { openApps, tours }: AppView): (Candidate & { id?: AppId })[] {
    if (key) return isChoice(key) ? choices[key][1].map((text) => ({ text })) : []
    if (head === 'events') return sources.map((text) => ({ text }))
    if (head === 'help') return [...topics, ...allFields().map(lispName)].map(text => ({ text }))
    if (head === 'tour' || head === 'play' || head === 'edit-tour') return [...this.definitions('deftour ', ''), ...(tours?.() ?? []).map(t => t.name)].map(text => ({ text }))
    if (head === 'source') return [...this.definitions('defapp ', ''), ...this.definitions('deftour ', '')].map(text => ({ text }))
    if (head === 'embed' || head === 'describe-app') return [
      ...this.definitions('defapp ', '').filter(text => !Object.hasOwn(appDirectory, text)).map(text => ({ text })),
      ...findApps().ids.filter(id => head === 'describe-app' || canEmbed(id)).map(id => ({ id, text: titleOf(id), words: id })),
    ]
    if (head === 'open' || head === 'close') {
      const ids = head === 'close' ? [...openApps ?? []] : findApps().ids
      return ids.map(id => ({ id, text: titleOf(id), note: () => appDirectory[id].group, words: `${id} ${appDirectory[id].group}` }))
    }
    if (head !== 'scene') return []
    return sceneCatalog().map(({ name, description }) => ({ text: show(name).slice(1, -1), note: () => description, words: description }))
  }
  /** What fits after a whole name. */
  hint(line: string, settings: Settings) {
    const place = placeAt(line, line.length)
    if (!place || place.typed || place.text) return ''
    const [head = '', ...args] = place.quoted ? [] : place.before
    if (this.lisp.runs(head)) return ''
    if (bindingCommand(head)) return commands[head] ?? ''
    const key = args.length ? undefined : fieldNamed(head)
    if (key) return `${valueWords(key, settings[key])} now, takes ${accepts(key)}`
    return hintThing(place, settings)
  }
}
