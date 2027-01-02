import type { BindingHost, BindingView, Profile } from '@waterfallsim/studio/controls/profiles'
import { operations, publicResult, SimulatorCall } from '@waterfallsim/studio/ui/script-automation'
import { bindingCommand, BindingLine } from '@waterfallsim/studio/ui/script-bindings'
import { documentation, examples } from '@waterfallsim/studio/ui/script-help'
import { scriptCompletion, scriptHint } from '@waterfallsim/studio/ui/script-prompt'
import { appNotes } from '@waterfallsim/studio/ui/app-notes'
import { called, components, makePanel, nativeApp, scenesCalled, transport, type Clock, type Playback, type StudioHost } from '@waterfallsim/studio/ui/script-studio'
import { Diagnostic, display, Fields, Part, WaterfallScript, type Host, type ScriptFunction, type Value as Result } from '@waterfallsim/studio/scene/waterfall-script'
import { soundOptions, show, type Spend, type Value } from '@waterfallsim/studio/ui/script-data'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { sources, type LoggedEvent } from '@waterfallsim/studio/scene/event-log'
import { copyValues } from '@waterfallsim/studio/scene/frames'
import { applyPatch, patchView } from '@waterfallsim/studio/scene/recipe'
import { sceneCatalog, sceneFilter, type Scene } from '@waterfallsim/studio/scene/scene-search'
import { controls, preset, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { appDirectory, findApps, canEmbed, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { choices, isChoice, searchSettings, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Line } from '@waterfallsim/studio/ui/script-shown'
import type { EditedScene } from '@waterfallsim/studio/ui/edit-history-controller'
import { clockTime, findEvents } from '@waterfallsim/studio/ui/event-words'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { accepts, asValue, fieldNamed, isNonNumeric, isToggle, reading, settingCall, usable, valueWords } from '@waterfallsim/studio/ui/script-names'
import { things, useThing, valueInPart, type Alias, type Bench } from '@waterfallsim/studio/ui/script-things'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import type { Glide } from '@waterfallsim/studio/ui/setting-glides'
import { sheetRows } from '@waterfallsim/studio/ui/sheet-rows'
import { sceneName, stepWords } from '@waterfallsim/studio/ui/step-words'
import { idleIn } from '@waterfallsim/studio/ui/why-idle'
/** What the listener asks of the simulator, in this order. */
export interface Answer {
  readonly value?: unknown
  /** A deferred simulator reply replaces the last line of its own entry. */
  readonly pending?: Promise<Line>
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
  readonly errorOffset?: number
  readonly clear?: boolean
  readonly reset?: boolean
  readonly bye: boolean
}
/** What a line can read of the app, besides the settings. */
export interface AppView {
  /** SDK sessions return only data and do not have a window to mount a panel in. */
  readonly headless?: boolean
  readonly automation?: StudioHost['automation']
  readonly bindings?: BindingHost['read'] | undefined
  readonly clock?: Clock | undefined
  readonly tours?: (() => Tour[]) | undefined
  readonly instances?: ReadonlyMap<number, string>
  /** Why HDR can't be turned on, when it can't. */
  readonly noHdr?: string | undefined
  readonly openApps?: ReadonlySet<AppId>
  /** Oldest first. */
  readonly events?: readonly LoggedEvent[]
  readonly history?: EditHistory | undefined
  /** What is changing the scene by itself. */
  readonly moving?: EditedScene['moving']
}

const most = 12
const costly = 500
const openEvents = { text: 'open("events")', fill: 'open("events")' }
const commandName = (name: string) => name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())
const field = (name: string) => fieldNamed(name) === name ? fieldNamed(name) : undefined
const quote = (value: string) => JSON.stringify(value)
function text(value: Result) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Expected a nonempty string in quotes.')
  return value
}
/** A question back, with answers to click. Like any failure it stops the line. */
class Choice extends Error {
  constructor(readonly lines: readonly Line[]) {
    super('Which one?')
  }
}
const titleOf = (id: AppId) => appDirectory[id].title
const sceneLine = ({ index, name, description }: Pick<Scene, 'index' | 'name' | 'description'>): Line =>
  ({ text: name, note: description, fill: `scene(${quote(name)})`, shown: { kind: 'scene', index } })
/** Each event or step of the history that a line looks through. */
const row = 5
const identical = (a: unknown, b: unknown) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))

/** A page owns the bindings. Each submission gets a fresh staging area.
 * Commit the language and the simulator requests only after both succeed. */
export class SceneScript {
  private readonly language = new WaterfallScript()
  private callbacks = new WeakSet<ScriptFunction>()
  leave() { this.callbacks = new WeakSet() }
  nextCue() { this.leave() }
  endTour() { this.leave() }

  run(source: string, settings: Settings, app: AppView = {}, callback?: ScriptFunction): Answer {
    const request = new Submission(this.language, settings, app)
    try {
      if (callback && !this.callbacks.has(callback)) throw Error('This panel belongs to a previous visit.')
      const answer = this.language.run(source, request, value => request.finish(value, !!callback), callback)
      if (answer.clear || answer.reset || answer.visit !== undefined) this.leave()
      if (answer.reset) this.language.reset()
      if (!answer.clear && !answer.reset) for (const action of request.actions) this.callbacks.add(action)
      return answer
    } catch (error) {
      const diagnostic = error instanceof Diagnostic ? error : undefined
      const reason = diagnostic?.reason
      const lines = reason instanceof Choice ? reason.lines :
        [{ wrong: true, text: error instanceof Error ? error.message : 'Could not run that input.' }]
      return { lines, errorOffset: diagnostic?.offset ?? 0, patch: {}, glides: new Map(), visit: undefined, windows: new Map(), travel: undefined, bye: false }
    }
  }
  complete(line: string, caret: number, settings: Settings, app: AppView = {}) {
    return scriptCompletion(line, caret, settings, app, this.language.names)
  }
  hint(line: string, settings: Settings) { return scriptHint(line, settings) }
}

class Submission implements Host {
  private readonly simulator: SimulatorCall
  readonly actions: ScriptFunction[] = []
  private clear = false
  private reset = false
  private presented = false
  private base: Settings
  private work: Settings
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
  private playback: Answer['playback']
  private focusPanel: Answer['focusPanel']
  private bindings: BindingLine | undefined
  private travel: Answer['travel']
  private lines: Line[] = []
  /** What a command lists, shown only when it is the whole command. */
  private listing: Line[] = []
  private leaving = false

  constructor(private readonly language: WaterfallScript, settings: Settings, private readonly app: AppView) {
    this.simulator = new SimulatorCall(app.automation)
    this.base = this.work = settings
    this.bindings = app.bindings ? new BindingLine(app.bindings()) : undefined
  }

  beginStatement() {
    if (this.simulator.pending) throw Error('Put the simulator action last.')
    this.presented = false
  }
  knows(name: string) { return Object.hasOwn(examples, name) || !!field(name) }

  call(name: string, args: Result[], spend: Spend, direct: boolean): Result {
    if (this.simulator.pending) throw Error('Use one simulator action at the end of the submission.')
    const id = commandName(name)
    const tool = operations.get(name)
    this.listing = []
    spend(80)
    let result: Result
    if (tool) {
      result = this.simulator.call(tool, args, spend, direct)
    } else if (id === 'print') {
      const parts = args.map(item => {
        const s = typeof item === 'string' ? item : display(item)
        spend(s.length)
        return s
      })
      this.lines.push({ text: parts.join(' ') })
    } else if (components.includes(id) || id === 'embed') {
      result = new Part(id, args)
      // Validate even an intermediate component, so button("Go", flow(17))
      // cannot silently commit its eager write.
      makePanel(result)
    } else if (id === 'set' && args[0] instanceof Fields) {
      if (args.length !== 1 || !args[0].entries.size) throw Error('Use set({ flow: 12, rain: 20 }).')
      for (const [key, value] of args[0].entries) this.setting(key, [value], spend)
    } else if (id === 'get' || id === 'set') {
      if (id === 'get' ? args.length !== 1 : args.length < 2) throw Error(`Try ${examples[name]}.`)
      result = this.setting(text(args[0]), args.slice(1), spend)
    } else if (Object.hasOwn(things, name)) {
      const data = this.thing(name, soundOptions(args, spend), spend)
      result = (id === 'connect' || id === 'disconnect') && data === null ? undefined : data
    } else if (bindingCommand(name)) {
      spend(name === 'bindingTargets' ? 8000 : costly)
      if (!this.bindings) throw Error('The controller profile is unavailable here.')
      result = this.bindings.run(name, args, this.work, this.listing)
    } else if (Object.hasOwn(examples, name)) {
      spend(['find', 'scene', 'scenes', 'apps', 'describe-app', 'open', 'close'].includes(id) ? 5000 : costly)
      result = this.command(id, args, spend)
    } else result = this.setting(name, args, spend)
    if (direct) {
      this.presented = ['scene','open','close'].includes(id) || !!this.listing.length || this.asked.size > 0 || this.glides.size > 0 || this.told.size > 0
      this.lines.push(...this.listing.slice(0, 48))
    }
    if (this.lines.length > 100) throw Error('Too much output. Use a narrower search or fewer calls.')
    return result
  }

  finish(result: Result, fromButton: boolean): Answer {
    const { glides, visit, windows, travel, leaving } = this
    if (this.app.headless && (result instanceof Part || leaving || this.focusPanel !== undefined))
      throw Error('This command needs the WaterfallScript window.')
    const editing = this.asked.size || this.altered.size || glides.size || visit !== undefined ||
      windows.size || travel || this.playback || this.bindings?.profile || this.bindings?.view
    if (this.simulator.pending && (editing || this.focusPanel !== undefined || this.clear || leaving || result !== undefined))
      throw Error('Run a simulator action separately from other edits and results.')
    if (editing) this.app.automation?.beforeEdit()
    if (this.playback && (visit !== undefined || travel || this.asked.size || this.altered.size || glides.size))
      throw Error('Use playback commands on a separate line from scene edits.')
    if (travel && (this.asked.size || this.altered.size || glides.size || visit !== undefined)) throw Error('Going through the history needs a line without other changes to the scene.')
    const every = [...new Set<Field>([...this.asked, ...glides.keys()])]
    // A copy of a whole LFO or channel sets a lot that was so already.
    const other = every.length > most ? every.filter((key) => this.now(key) !== this.base[key]) : []
    const changed = other.length ? other : every, idle = idleIn(this.outcome)
    for (const line of this.told.values()) this.lines.push(line(this.work))
    this.lines.push(...changed.slice(0, most).map((key): Line => {
      const glide = !isNonNumeric(key) ? glides.get(key) : undefined, alias = this.aliases.get(key), now = this.now(key)
      const note = [glide && `in ${glide.seconds} s`, idle(key)].filter(Boolean).join('. ')
      return { text: alias ? `${alias.name} ${alias.words(now)}` : reading(key, now), ...(note && { note }) }
    }))
    if (changed.length > most) this.lines.push({ text: `and ${changed.length - most} more` })
    if (result instanceof Part) {
      const panel = makePanel(result)
      const collect = (part: typeof panel) => {
        if (part.kind === 'button') this.actions.push(part.action)
        if (part.kind === 'layout') part.children.forEach(collect)
      }
      collect(panel)
      this.lines.push({ text: panel.title, shown: { kind: 'panel', panel } })
    } else if (!this.presented && result !== undefined) {
      // A button like () => flow(17) already reports the value with its unit.
      const only = fromButton && changed.length === 1 ? changed[0] : undefined
      if (!only || result !== asValue(only, this.now(only))) this.lines.push({ text: display(result) })
    }
    if (!this.lines.length && !leaving && !this.simulator.pending) this.lines.push({ text: 'OK' })
    const reserved = this.simulator.pending ? 8192 : 0
    if (this.lines.reduce((size, line) => size + line.text.length + (line.note?.length ?? 0), reserved) > 16_384)
      throw Error('Too much output. Inspect a smaller part of it.')
    const patch = this.asked.size || this.altered.size ? this.patch() : {}
    const pending = this.simulator.commit(this.lines)
    return { lines: this.lines, patch, glides, visit, windows, travel, bye: leaving, playback: this.playback,
      ...(this.app.headless && { value: this.simulator.pending ? this.simulator.reply : publicResult(result) }),
      ...(pending && { pending }),
      clear: this.clear, reset: this.reset, focusPanel: this.focusPanel,
      ...(this.bindings?.profile && { bindings: this.bindings.profile }),
      ...(this.bindings?.view && { showBinding: this.bindings.view }) }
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

  private about(key: Field): Line {
    return { text: key, note: `${settingLabel(key)}, ${valueWords(key, this.now(key))}`, fill: settingCall(key, this.now(key)) }
  }
  /** The value a line has given a setting so far, before anything moves. */
  private now(key: Field): unknown {
    return (!isNonNumeric(key) ? this.glides.get(key)?.to : undefined) ?? this.work[key]
  }
  private setting(name: string, args: Result[], spend: Spend): Result {
    const key = fieldNamed(name)
    if (!key) throw Error(`Unknown setting ${name}. Try find(${quote(name)}).`)
    if (args.length) {
      const [value, seconds = 0] = args
      if (args.length > 2 || (args.length === 2 && args[1] === undefined) || typeof seconds !== 'number' || seconds < 0 || seconds > 600)
        throw Error('Use a value and an optional glide time from 0 to 600 seconds.')
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean')
        throw Error(`${key} takes ${accepts(key)}.`)
      spend(costly)
      this.set(key, value, seconds)
    } else this.listing.push({ text: reading(key, this.now(key)), shown: { kind: 'setting', field: key } })
    return asValue(key, this.now(key))
  }
  private set(key: Field, value: Value, seconds: number, alias?: Alias) {
    const name = alias?.name ?? key
    const wrong = () => Error(`${name} takes ${accepts(key)}. Nothing changed.`)
    let next: unknown
    if (isToggle(key)) {
      const on = value === true || value === 1
      if (!on && value !== false && value !== 0) throw wrong()
      next = !isNonNumeric(key) ? Number(on) : on
    } else if (!isNonNumeric(key)) {
      const [, low, high] = controls[key]
      if (typeof value !== 'number') throw wrong()
      // Three steps of 0.1 from 23.7 end a hair beside 24, and mean 24.
      const meant = [low, high].find((end) => Math.abs(value - end) < (high - low) * 1e-9) ?? value
      if (!(meant >= low && meant <= high)) throw wrong()
      next = meant
    } else if (isChoice(key)) {
      const said = value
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
    if (!isNonNumeric(key)) this.glides.delete(key)
    if (alias) this.aliases.set(key, alias)
    else this.aliases.delete(key)
    if (seconds) {
      if (isNonNumeric(key) || typeof to !== 'number') throw Error(`${name} can’t move gradually. Leave out the time.`)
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
      },
      tell: (about, line) => this.told.set(about, line),
      list: (lines) => { this.listing = [...lines] },
    }
    return useThing(kind, args, bench)
  }

  private command(name: string, args: Result[], spend: Spend): Result {
    const [first] = args, words = () => text(first)
    if (args.length && first === undefined) throw Error('An argument is undefined.')
    const limit = ['clear', 'reset', 'vars', 'bye', 'undo', 'redo', 'pause', 'resume', 'next', 'previous', 'stop', 'instances'].includes(name) ? 0 : 1
    if (args.length > limit) throw Error(`${name} takes ${limit ? 'one argument' : 'no arguments'}.`)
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
        const query = words()
        const matches = called(this.app.tours?.() ?? [], tour => tour.name, query)
        if (matches.length !== 1) throw Error('Choose a title with tours().')
        this.playback = { action: name, tour: matches[0]! }
      } else {
        if (!clock?.tour) throw Error('Start a tour with tour("The Grand Tour").')
        if (name === 'seek' && (typeof first !== 'number' || first < 0)) throw Error('Seek takes seconds from zero.')
        this.playback = { action: name === 'play' ? 'resume' : name, ...(typeof first === 'number' && { seconds: first }) }
      }
      this.listing.push({ text: name, note: this.playback.tour?.name ?? clock?.tour?.name ?? '' })
      return undefined
    }
    switch (name) {
      case 'help': case 'describe': case 'source': {
        const topic = first === undefined && name === 'help' ? '' : words()
        const own = this.language.source(topic), key = fieldNamed(topic)
        if (own) this.listing.push({ text: own, fill: own })
        else if (name === 'source') throw Error('Choose a name from vars().')
        else if (key) {
          const all = isChoice(key) && choices[key][1].length <= most ? choices[key][1].map(show).join(', ') : accepts(key)
          this.listing.push(this.about(key), { text: `Takes ${all}`, note: pathFor(key, this.work) })
        } else this.listing.push(...documentation(topic))
        return undefined
      }
      case 'clear': case 'reset':
        this.clear = true
        this.reset = name === 'reset' || this.reset
        return undefined
      case 'forget':
        if (!this.language.forget(words())) throw Error('Choose a name from vars().')
        return undefined
      case 'vars': {
        const names = this.language.names.filter(name => name !== '_')
        this.list(names.map(key => () => ({ text: key, fill: `source(${quote(key)})` })), 'bindings')
        return names
      }
      case 'instances': case 'focus-app': {
        const all = this.app.instances ?? new Map<number, string>()
        if (name === 'focus-app') {
          if (typeof first !== 'number' || !all.has(first)) throw Error('Choose a panel number from instances().')
          this.focusPanel = first
        }
        for (const [id, title] of all) this.listing.push({ text: id + ' · ' + title, fill: `focusApp(${id})` })
        if (!all.size) this.listing.push({ text: 'No mounted panels.' })
        return [...all.keys()]
      }
      case 'apps': case 'describe-app': {
        const query = first === undefined && name === 'apps' ? '' : words()
        const ids = name === 'apps' ? findApps(query).ids : [nativeApp(query)!]
        this.list(ids.map(id => () => {
          const action = canEmbed(id) ? 'embed' : 'open'
          return { text: titleOf(id), note: appNotes[id].use, fill: `${action}(${quote(id)})` }
        }), 'apps')
        return ids.map(titleOf)
      }
      case 'tours': {
        const filter = first === undefined ? '' : words().toLowerCase()
        const names = (this.app.tours?.() ?? []).map(t => t.name).filter(t => t.toLowerCase().includes(filter))
        this.list(names.map(text => () => ({ text, fill: `tour(${quote(text)})` })), 'tours')
        return names
      }
      case 'bye':
        this.leaving = true
        return undefined
      case 'find': {
        const found = searchSettings(words(), this.base).filter(usable)
        this.list(found.map((key) => () => ({ ...this.about(key), shown: { kind: 'setting', field: key } })), 'settings')
        return found.length > 4096 ? found.slice(0, most) : found
      }
      case 'scenes': {
        const found = first === undefined ? sceneCatalog() : sceneCatalog().filter(sceneFilter(words()))
        this.list(found.map((scene) => () => sceneLine(scene)), 'scenes')
        return found.map((scene) => scene.name)
      }
      case 'scene': return this.scene(words())
      case 'open': case 'close': return this.window(name, first === undefined ? undefined : words())
      case 'events': return this.events(first === undefined ? '' : words(), spend)
      case 'history': return typeof first === 'number' ? this.go(first) : this.steps(first === undefined ? '' : words(), spend)
      case 'undo': case 'redo': return this.move(name)
      default: throw Error('Unknown command ' + name)
    }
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
  private window(name: 'open' | 'close', wanted: string | undefined): Result {
    const openApps = new Set(this.app.openApps)
    for (const [id, open] of this.windows) {
      if (open) openApps.add(id)
      else openApps.delete(id)
    }
    if (this.leaving) openApps.delete('waterfallscript')
    const all = name === 'close' ? [...openApps] : findApps().ids
    const line = (id: AppId): Line => ({ text: titleOf(id), note: appDirectory[id].group, fill: `${name}(${show(id)})` })
    if (wanted === undefined) {
      this.list(all.map((id) => () => line(id)), 'apps')
      return all.map(titleOf)
    }
    // Some titles are hard to type, so the short name in the code works too.
    const byId = all.filter((id) => id === wanted.trim().toLowerCase())
    const found = byId.length ? byId : called(all, titleOf, wanted)
    const only = this.one(found.length ? found : findApps(wanted).ids.filter((id) => all.includes(id)), wanted, 'apps', line)
    if (!only) throw Error(name === 'open' ? `No app is called ${show(wanted)}. open() lists them.` : `No open window is called ${show(wanted)}. close() lists them.`)
    // Closing the window with the prompt is the same as leaving it.
    if (only === 'waterfallscript') this.leaving = name === 'close'
    if (name === 'close' && (only === 'waterfallscript' || !this.app.openApps?.has(only))) this.windows.delete(only)
    else this.windows.set(only, name === 'open')
    this.lines.push({ text: titleOf(only), note: name === 'open' ? 'opens' : 'closes' })
    return titleOf(only)
  }
  /** Newest first, as in the Event Viewer. */
  private events(wanted: string, spend: Spend): Result {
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
  private steps(wanted: string, spend: Spend): Result {
    spend(this.past.size * row)
    const rows = sheetRows(this.past, wanted).sort((a, b) => b.step - a.step)
    this.list(rows.map(({ step, name, before, after, state }) => () => {
      const note = [name, before && after && `${before} → ${after}`, state].filter(Boolean).join(', ')
      return { text: `history(${step})`, note, fill: `history(${step})` }
    }), 'steps')
    return rows.map(({ step, name, before, after }) => [step, name, before, after])
  }
  private leap(travel: NonNullable<Answer['travel']>, line: Line): Result {
    if (this.travel) throw Error('One step of the history at a time.')
    this.travel = travel
    this.lines.push(line)
    return undefined
  }
  private go(id: number): Result {
    const step = this.past.step(id)
    if (!step && id !== 0) throw Error(`There is no step ${id}. history() lists them.`)
    return this.leap({ event: 'history-go', detail: id }, step ? { text: stepWords(step).name, note: stepWords(step).effect } : { text: 'Session began' })
  }
  private move(name: 'undo' | 'redo'): Result {
    const { past, app: { moving } } = this
    if (moving && (name === 'redo' || moving === 'score')) throw Error(`There is no ${name}() while a ${moving === 'score' ? 'scored test' : moving} is running.`)
    // Undo ends a tour or a morph, whatever the last step was.
    if (moving) return this.leap({ event: 'history-move', detail: -1 }, { text: `Undo the ${moving}`, note: `back to ${sceneName(past.line.visit)}` })
    const id = name === 'redo' ? past.ahead() : past.back() === undefined ? undefined : past.line.at
    const step = past.step(id ?? -1)
    if (!step) throw Error(`Nothing to ${name}.`)
    const { name: title, effect } = stepWords(step)
    return this.leap({ event: 'history-move', detail: name === 'undo' ? -1 : 1 }, { text: `${name === 'undo' ? 'Undo' : 'Redo'} ${title}`, note: effect })
  }
  private scene(wanted: string | undefined): Result {
    if (wanted === undefined) throw Error(`Name a scene: ${examples.scene}`)
    const only = this.one(scenesCalled(wanted), wanted, 'scenes', sceneLine)
    if (!only) throw Error(`No scene is called ${show(wanted)}. Try scenes(${show(wanted)}).`)
    this.visit = only.index
    this.base = this.work = preset(only.index, this.base)
    this.startAfresh()
    this.glides.clear()
    this.lines.push({ text: only.name, note: only.description })
    return only.name
  }

}
