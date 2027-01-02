import { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { controlFor, padLevels } from '@waterfallsim/sdk/input/gamepads'
export { padLevels } from '@waterfallsim/sdk/input/gamepads'
import { ExplorerKeys } from '@waterfallsim/studio/controls/explorer-keys'
import { AppBindings, type FocusedApp } from '@waterfallsim/studio/controls/app-bindings'
import { Router, route, shapes, isNote, hostKeys, type Command, type ControllerTargets, type HostKey, type NoteTarget, type Routes, type Route, type Target } from '@waterfallsim/studio/controls/bindings'
import { ControllerPorts } from '@waterfallsim/studio/controls/controllers/ports'
import type { Factory } from '@waterfallsim/studio/controls/controllers/presets'
import { PadBook, readProgram, copyProgram, tuneLevels, type Program } from '@waterfallsim/studio/controls/controllers/profiles'
import { keySource, midiSource, padChannels, padSource, plainInput, sourceLabel } from '@waterfallsim/sdk/input/names'
import { DualSenseTriggers } from '@waterfallsim/studio/controls/dualsense'
import { sensePreferences } from '@waterfallsim/studio/controls/sense-types'
import { mixFeedback } from '@waterfallsim/studio/controls/controllers/outputs'
import type { FeedbackFrame } from '@waterfallsim/studio/controls/controllers/scene-output'
import type { SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import { ControllerTake, SenseEffects } from '@waterfallsim/studio/controls/sense-effects'
import { editProfile, bindingFields, batchLimit, defaultDeadZone, defaultProfile, readRoutes, type BindingState, type Profile } from '@waterfallsim/studio/controls/profiles'
export { keySource, sourceLabel } from '@waterfallsim/sdk/input/names'

const storageKey = 'waterfallsim.bindings.v2'
const legacyKey = 'waterfallsim.bindings.v1'

// Some drivers identify a DualSense but leave its mapping blank. Only infer
// axes from a centered pair of sticks and, if present, two released triggers.
// Keep numbered inputs available for Learn and existing custom routes.
function sonyAxes(pad: Gamepad, zone: number) {
  if (pad.mapping || !/DualSense|054c.*(?:0ce6|0df2)/i.test(pad.id)) return
  const a = pad.axes
  const centered = (x: number, y: number) => Math.hypot(a[x] ?? 1, a[y] ?? 1) <= zone
  const released = (n: number) => (a[n] ?? 0) < -.95
  if (!centered(0, 1)) return
  if (a.length === 4 && centered(2, 3)) return [0, 1, 2, 3]
  if (released(3) && released(4) && centered(2, 5)) return [0, 1, 2, 5, 3, 4]
  if (released(2) && released(5) && centered(3, 4)) {
    // Raw evdev layout. The two hat axes follow the sticks and triggers.
    return a.length === 8 ? [0, 1, 3, 4, 2, 5, 6, 7] : [0, 1, 3, 4, 2, 5]
  }
  return
}

function axisLevel(values: Map<string, number>, key: string, value: number, partner: number, deadZone: number) {
  if (!value) return
  const size = Math.hypot(value, partner)
  if (size <= deadZone) return
  const amount = Math.abs(value) / size * (Math.min(1, size) - deadZone) / (1 - deadZone)
  values.set(key + (value < 0 ? '-' : '+'), amount)
}

function storedProfile(key: string) {
  const current = localStorage.getItem(key)
  const raw = current ?? (key === storageKey ? localStorage.getItem(legacyKey) : null) ?? null
  return { raw, legacy: current == null && raw !== null }
}

export interface InputMonitor {
  readonly device: Devices
  readonly assignments: ReadonlyMap<string, string>
}

/** Exclusive modes supply their own adapter and command semantics. The
 * dispatcher owns polling, release, Learn and Test across all adapters. */
export interface InputOwner {
  app: string
  controls: InputMonitor
  active: () => boolean
  key: (event: KeyboardEvent) => boolean
  suspend: () => void
  update: (dt: number, pads: readonly (Gamepad | null)[], enabled: boolean, zone: number) => void
}

/** Public per-host routing contract. All bindings, saved programs and learned
 * routes are validated against the same catalog, including offline ports. */
export interface ControllerHost extends ControllerTargets {
  namespace: string
  /** Discard these former commands only when reading a saved profile. */
  retiredCommands?: readonly HostKey[]
  /** Enable the Explorer shortcut editor in a standalone desktop with Explorer. */
  explorerShortcuts?: boolean
  /** Set false for hosts that accept gamepad input and sound cues without driving motors. */
  haptics?: boolean
  defaults: Routes
  presets: readonly Factory[]
  motionHint?: string
  motion?(input: SenseInput, sense: SenseOptions, offsets: Map<HostKey, number>, port?: number): void
  /** Live instrument expression also needs neutral frames on release. */
  expression?(input: SenseInput | undefined, sense: SenseOptions, port?: number): void
  feedback?(sense: SenseOptions): FeedbackFrame
  /** A note returns the release of that specific voice, even in unison. */
  playNote?(target: NoteTarget, velocity: number, port?: number, midiPort?: number): () => void
  /** Commands with a separate latch on each pad, like octave switches. */
  perPad?(target: Target): boolean
  stopNotes?(): void
  /** As with a note, a mapped MIDI input names its own port. */
  invoke(id: HostKey, port?: number, midiPort?: number): void
  read(id: HostKey): number
  apply(changes: ReadonlyMap<HostKey, number>, offsets: ReadonlyMap<HostKey, number>): void
}

function checkHost(host: ControllerHost) {
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(host.namespace) || host.namespace === 'waterfallsim')
    throw Error('Choose a unique controller namespace')
  if (host.notes && (!host.playNote || Object.keys(host.notes).some(id => !/^note:(?:0|[1-9]\d?|1[01]\d|12[0-7])$/.test(id))))
    throw Error('Note destinations need a player and a pitch from 0 to 127')
  const keys = [...Object.keys(host.commands), ...Object.keys(host.dials)]
  if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !/^@[a-z][a-z0-9.-]*$/i.test(key)))
    throw Error('Controller IDs must be unique and start with @')
  for (const { min, max, step, title } of Object.values(host.dials)) {
    if (!title || ![min, max, step].every(Number.isFinite) || min >= max || step <= 0)
      throw Error('Invalid controller dial')
  }
  if (!readRoutes(host.defaults, false, host) || !host.presets.length) throw Error('Invalid controller defaults')
  for (const preset of host.presets) readProgram(preset, host)
}

const padPort = (source: string) => padSource(source) && source.includes('|')
  ? Number(source.slice(source.lastIndexOf('|') + 1)) : undefined

export class Devices extends Router {
  readonly host: ControllerHost | undefined
  private get storage() { return this.host ? this.host.namespace + '.bindings.v1' : storageKey }

  constructor(handler: ControllerHost | ((action: Command) => void)) {
    const host = typeof handler === 'function' ? undefined : handler
    super(typeof handler === 'function' ? handler : () => { throw Error('Unexpected scene command') },
      (id, source) => host?.invoke(id, padPort(source), midiSource(source)?.port),
      host?.playNote && ((target, velocity, source) => host.playNote!(target, velocity, padPort(source), midiSource(source)?.port)))
    this.host = host
    this.ports = new ControllerPorts(host?.haptics)
    this.triggers = new DualSenseTriggers(host?.haptics)
    if (host) {
      checkHost(host)
      this.routes = readRoutes(host.defaults, false, host)!
      this.book.base = this.initialProgram(host)
    }
  }

  private initialProgram(host: ControllerHost) {
    const { title, tip, tune, sense, zone } = host.presets[0]!
    this.sense = sensePreferences(sense)
    this.deadZone = zone
    this.triggers.setStrength(this.sense.resistance)
    return { title, tip, tune: { ...tune }, edited: false }
  }

  /** JSON-safe discovery. Exclude raw identifiers, input streams and browser handles. */
  describe() {
    const host = this.host
    if (!host) throw Error('This controller has no external host')
    return structuredClone({
      namespace: host.namespace, commands: host.commands, dials: host.dials,
      ...(host.notes && { notes: host.notes }),
      bindingSchema: { actions: bindingFields, batchLimit, modes: ['Hold', 'Adjust', 'Absolute'], shapes,
        command: '@id', increase: '+@id', decrease: '-@id', attackMs: [0, 4000], releaseMs: [0, 4000],
        thresholdPercent: [1, 100], amountPercent: [0, 100], deadZonePercent: [5, 50] },
      values: Object.fromEntries(hostKeys(host.dials).map(id => [id, host.read(id)])),
      enabled: this.enabled, deadZone: this.deadZone, revision: this.revision,
      routes: this.routes, saved: this.saved, testing: this.testing, learning: !!this.learn,
      midi: this.midi.describe().map(({port, icon, connected, enabled}) => ({port, icon, connected, enabled})),
      presets: host.presets, controllers: this.book.toJSON(), sense: this.sense,
      connected: [...this.ports.connected].map(([port, item]) => ({ port, model: item.model, feedback: item.mode })),
    })
  }

  /** Validate a batch before applying any edits. A stale client must re-read. */
  editBindings(edits: readonly unknown[], revision = this.revision) {
    if (revision !== this.revision) throw Error('Bindings changed. Read the current revision.')
    if (!edits.length || edits.length > batchLimit) throw RangeError('Invalid binding batch size')
    let next: Profile = { routes: this.routes, enabled: this.enabled, deadZone: this.deadZone }
    for (const edit of edits) next = editProfile(next, edit, this.host)
    this.install(next)
  }

  readonly hostTake = new ControllerTake<HostKey>()
  get take() { return this.host ? this.hostTake : this.effects }
  private held = false

  get controllerBusy() {
    return this.ports.connected.size > 0 || this.held || this.take.recording || this.take.playing || this.triggers.connected || this.ports.active
  }
  /** Feed a frame after polling, including while playback is paused. */
  advanceHost(dt: number) {
    const host = this.host
    if (!host) throw Error('Use a ControllerHost to advance external controls')
    const { changes, offsets } = this.advanceControls(dt, host, id => host.read(id))
    const blocked = this.testing || !!this.learn
    const { sense, tune } = this.hidProgram
    const input = this.triggers.input
    if (host.expression)
      host.expression(blocked ? undefined : input, sense, input ? this.ports.motionPort : undefined)
    if (!blocked) {
      if (input && host.motion) host.motion(input, sense, offsets, this.ports.motionPort)
      this.hostTake.perform(offsets, new Map(), dt)
    } else {
      changes.clear()
      offsets.clear()
    }
    if (this.held || offsets.size || changes.size) host.apply(changes, offsets)
    this.held = !!(offsets.size || changes.size)
    this.triggers.update(blocked, 0)
    if (blocked) { this.ports.pause(); return }
    if (!this.ports.active && !this.triggers.connected) return
    const frame = host.feedback?.(sense)
    if (frame) {
      this.ports.play(frame, performance.now(), this.book, this.sense, this.triggers.connected)
      if (this.triggers.connected) this.triggers.output(mixFeedback(frame, sense, tune))
    }
  }

  readonly explorer = new ExplorerKeys()
  readonly apps = new AppBindings()
  private focused: FocusedApp | undefined
  private readonly triggered = new Set<string>()
  readonly midi = new MidiInputs(id => { this.triggered.delete(id); this.disconnect(id) }, () => this.save(true))
  readonly ports: ControllerPorts
  book = new PadBook()
  readonly triggers: DualSenseTriggers
  sense = sensePreferences()
  readonly effects = new SenseEffects()
  deadZone = defaultDeadZone
  enabled = true
  status = 'Press a button to connect a gamepad'
  saveState: 'defaults' | 'saved' | 'unavailable' | 'unreadable' | 'changed' = 'defaults'
  private baseline: ReturnType<typeof storedProfile> = { raw: null, legacy: false }
  get saved() { return this.saveState === 'saved' }
  revision = 0
  learn: ((source: string) => void) | undefined
  learnPort: number | undefined
  private readonly down = new Map<string, string>()
  private readonly seen = new Map<number, {
    name: string; channels: string[]; blocked: Set<string>; held: Map<string,number>; axes?: number[]
  }>()
  private padSources = new Set<string>()
  // Show the actual position even while a held control waits for neutral.
  readonly physical = new Map<string, number>()

  // Only the instrument in control polls the pad. Displays can borrow its
  // readings without feeding its buttons to the scene router a second time.
  delegate?: InputMonitor & { app: string }
  get monitor() { return this.testing || this.learn ? undefined : this.delegate }

  private exclusive?: { owner: InputOwner }
  get owner() {
    const current = this.exclusive
    if (current && !current.owner.active()) this.releaseOwner(current)
    return this.exclusive?.owner
  }
  acquire(owner: InputOwner) {
    if (this.owner) return
    this.clear()
    const entry = { owner }
    this.exclusive = entry
    const { device, assignments } = owner.controls
    this.delegate = { app: owner.app, device, assignments }
    return () => this.releaseOwner(entry)
  }
  private releaseOwner(entry: { owner: InputOwner }) {
    if (this.exclusive !== entry) return
    delete this.exclusive
    delete this.delegate
    entry.owner.suspend()
    this.clear()
  }
  program(port?: number): Program {
    return (port === undefined ? undefined : this.book.slots.get(port)) ??
      { ...this.book.base, zone:this.deadZone, routes:this.routes, sense:this.sense }
  }
  get hidProgram() { return this.program(this.ports.hidPort) }
  // Keep shared faders and shortcuts aggregated, but a shared note layout
  // must behave like a separate copy on each connected controller.
  private readonly sharedVoices = new Map<string, readonly Route[]>()
  inputId(id: string, port?: number) {
    if (port === undefined || !padSource(id)) return id
    if (this.book.slots.has(port) || this.host?.notes &&
        this.routes[id]?.some(({ target }) => isNote(target) || this.host!.perPad?.(target)))
      return `${id}|${port}`
    return id
  }
  /** The shared editor follows the strongest player using this layout. */
  displayId(id: string, port?: number) {
    if (port !== undefined || !this.host?.notes || !padSource(id)) return this.inputId(id, port)
    let best = id
    for (const i of this.seen.keys()) if (!this.book.slots.has(i)) {
      const source = this.inputId(id, i)
      if (this.level(source) > this.level(best)) best = source
    }
    return best
  }
  override links(source: string) {
    const end = source.lastIndexOf('|')
    if (end < 0 || !padSource(source)) return super.links(source)
    const key = source.slice(0, end)
    const slot = this.book.slots.get(Number(source.slice(end + 1)))
    if (slot) return slot.routes[key]
    const links = this.routes[key]
    if (!this.host?.notes || !links) return
    if (!this.sharedVoices.has(source)) this.sharedVoices.set(source, links.map(link => ({ ...link })))
    return this.sharedVoices.get(source)
  }
  padSnapshot(port: number) {
    const levels = new Map(this.padReadings(port))
    const snapshot = this.snapshot()
    for (const [id, value] of snapshot) {
      const key = plainInput(id)
      if (padSource(key) && this.inputId(key, port) === id && (this.book.slots.has(port) || this.host?.notes || this.testing))
        levels.set(key, Math.max(levels.get(key) ?? 0, value))
    }
    return levels
  }
  padReadings(port: number) { return this.seen.get(port)?.held }
  // A layout change must not stop a second player's held controls, or
  // turn a button still down on this pad into a newly assigned command.
  private releaseSlot(port: number) {
    const connection = this.seen.get(port)
    if (connection) for (const id of connection.held.keys()) connection.blocked.add(controlFor(id))
    const suffix = `|${port}`
    for (const source of this.activeInputs()) {
      if (!source.endsWith(suffix) || !padSource(source)) continue
      this.triggered.delete(source)
      this.disconnect(source)
      this.padSources.delete(source)
      this.sharedVoices.delete(source)
    }
    this.ports.connected.get(port)?.stop()
  }
  setProgram(port: number | undefined, value: Program) {
    const next = copyProgram(value)
    if (this.host) readProgram(next, this.host)
    if (port === undefined) {
      for (const id of Object.keys(this.routes)) if (padSource(id)) delete this.routes[id]
      Object.assign(this.routes, next.routes)
      this.book.base = { title:next.title, tip:next.tip, tune:next.tune, edited:next.edited }
      this.deadZone = next.zone
      this.sense = next.sense
    } else {
      this.releaseSlot(port)
      this.book.slots.set(port, next)
    }
    const strength = this.hidProgram.sense.resistance
    if (this.triggers.strength !== strength) this.triggers.setStrength(strength)
    this.save(port !== undefined)
  }
  editProgram(port: number | undefined, adjust: (value: Program) => void) {
    const current = this.program(port)
    const program = { ...current, tune:{ ...current.tune }, sense:{ ...current.sense }, edited:true }
    adjust(program)
    if (port !== undefined && !this.book.slots.has(port)) return this.setProgram(port, program)
    if (port === undefined) {
      this.book.base.edited = true
      this.book.base.tune = program.tune
      this.deadZone = program.zone
      this.sense = program.sense
    } else this.book.slots.set(port, program)
    if (this.hidProgram.sense.resistance !== this.triggers.strength) this.triggers.setStrength(this.hidProgram.sense.resistance)
    this.save(true)
  }
  removeProgram(port: number) {
    this.releaseSlot(port)
    this.book.slots.delete(port)
    this.ports.closeSound(port)
    if (this.ports.hidPort === port) {
      void this.triggers.disconnect()
      this.ports.hidPort = undefined
    }
    this.save(true)
  }
  zoomLimit(radius: number) {
    // Only add a stop at the end of zoom travel if the trigger still zooms.
    const zoom = (button: string, target: Target) => !this.monitor &&
      this.hidProgram.routes[button]?.some(link => link.target === target && link.amount)
    return radius >= 33 && zoom('pad:b6', 'farther') ? -1 :
      radius <= .6 && zoom('pad:b7', 'closer') ? 1 : 0
  }
  feedback(radius: number, blocked: boolean) {
    const zoom = this.hidProgram.sense.triggers === 'Default' ? this.zoomLimit(radius) : 0
    this.triggers.update(blocked || this.testing || !!this.learn, zoom)
    return zoom
  }

  private shortcuts?: Map<Target, string>
  shortcut(target: Target) {
    if (!this.shortcuts) {
      this.shortcuts = new Map()
      for (const [id, links] of Object.entries(this.routes)) {
        if (!id.startsWith('key:')) continue
        for (const { target, amount } of links) if (amount && !this.shortcuts.has(target))
          this.shortcuts.set(target, sourceLabel(id).replace('Shift + ', 'Shift+'))
      }
    }
    return this.shortcuts.get(target) ?? ''
  }
  hint(action: Target, title: string) {
    const key = this.shortcut(action)
    return key ? `${title} (${key})` : title
  }
  prompt(action: Target, effect: string) {
    const key = this.shortcut(action)
    return key ? ` · ${key} ${effect}` : ''
  }

  restore() {
    let stored: ReturnType<typeof storedProfile>
    try {
      stored = storedProfile(this.storage)
    } catch {
      this.saveState = 'unavailable'
      return
    }
    const { raw, legacy } = stored
    if (raw === null) return
    this.baseline = stored
    try {
      const { routes, deadZone, enabled, explorer, apps, pitchLayout, sense, controllers, midi } = JSON.parse(raw)
      // Check the old layout in full, including individual ports and saved presets.
      // Removed commands never enter the live catalog or become available to Bind.
      const host = this.host
      const retired = new Set<string>(host?.retiredCommands?.filter(id => !Object.hasOwn(host.commands, id)))
      const targets = host && retired.size ? {
        // Keep live note destinations while validating old shortcuts.
        ...host,
        commands: { ...host.commands, ...Object.fromEntries([...retired].map(id => [id, ''])) },
      } : host
      const book = PadBook.read(controllers, targets)
      const valid = readRoutes(routes, legacy, targets)
      if (!valid) throw Error('Invalid bindings')
      if (retired.size) {
        const prune = (layout: Routes) => {
          for (const [id, links] of Object.entries(layout)) {
            const kept = links.filter(link => !retired.has(link.target))
            if (kept.length) layout[id] = kept
            else delete layout[id]
          }
        }
        prune(valid)
        for (const program of [...book.slots.values(), ...book.saved.values()]) prune(program.routes)
      }
      // Before pitch was available, the factory D-pad used only left/right.
      // Preserve a customized pad and any later explicit unbinds.
      if (!this.host && !pitchLayout && !valid['pad:b12'] && !valid['pad:b13'] &&
          valid['pad:b14']?.[0]?.target === 'previous' && valid['pad:b15']?.[0]?.target === 'next') {
        valid['pad:b12'] = [route('pitchUp')]
        valid['pad:b13'] = [route('pitchDown')]
      }
      delete this.shortcuts
      this.explorer.restore(explorer)
      this.apps.restore(apps)
      this.midi.restore(midi)
      this.book = book
      this.sense = sensePreferences(sense)
      this.triggers.setStrength(this.hidProgram.sense.resistance)
      this.routes = valid
      this.revision++
      if (typeof deadZone === 'number' && deadZone >= .05 && deadZone <= .5) this.deadZone = deadZone
      this.enabled = enabled !== false
      this.saveState = 'saved'
    } catch { this.saveState = 'unreadable' }
  }
  save(keepInputs = false) {
    if (!this.enabled) {
      this.ports.sync([])
      this.take.stop()
      void this.triggers.disconnect()
    }
    this.revision++
    delete this.shortcuts
    if (!keepInputs) this.clear()
    // Keep edits playable without replacing a profile we could not read.
    if (this.saveState === 'unreadable') return
    const { routes, deadZone, enabled } = this
    try {
      // A profile includes every shortcut. A stale tab (or one that had
      // to start with defaults) cannot safely replace the whole layout.
      const stored = storedProfile(this.storage)
      if (stored.raw !== this.baseline.raw || stored.legacy !== this.baseline.legacy) {
        this.saveState = 'changed'
        return
      }
      const raw = JSON.stringify({ routes, deadZone, enabled, explorer: this.explorer.layout, apps: this.apps.layout, pitchLayout: true, sense: this.sense, controllers:this.book, ...(this.midi.describe().length && { midi: this.midi.serialize() }) })
      localStorage.setItem(this.storage, raw)
      this.baseline = { raw, legacy: false }
      this.saveState = 'saved'
    } catch { this.saveState = 'unavailable' }
  }
  bind(id: string, links: readonly Route[], movedFrom?: string, port?: number) {
    if (this.host && links.length && !readRoutes({ [id]: links }, false, this.host)) throw Error('Invalid controller binding')
    if (port !== undefined) {
      if (!padSource(id) || (movedFrom && !padSource(movedFrom))) return
      this.releaseSlot(port)
      if (!this.book.slots.has(port)) this.book.slots.set(port, copyProgram(this.program()))
    }
    const slot = port === undefined ? undefined : this.book.slots.get(port)
    const routes = slot?.routes ?? this.routes
    if (padSource(id)) (slot ?? this.book.base).edited = true
    if (movedFrom && id !== movedFrom) delete routes[movedFrom]
    if (links.length) routes[id] = links.map(link => ({ ...link }))
    else delete routes[id]
    this.save(port !== undefined)
  }
  state(): BindingState {
    const { routes, deadZone, enabled, revision, saved, testing, monitor } = this
    const { seen, unavailable } = enabled && monitor ? monitor.device : this
    const routing = monitor && { app: monitor.app, assignments: new Map(monitor.assignments) }
    return { routes, deadZone, enabled, revision, saved, testing, unavailable, ...(routing && { routing }),
      learning: !!this.learn, connected: seen.size, channels: [...[...seen.values()].flatMap(pad => pad.channels),
        ...this.midi.sources()] }
  }
  install({ routes, deadZone, enabled }: Profile) {
    if (this.host && !readRoutes(routes, false, this.host)) throw Error('Invalid controller routes')
    this.routes = routes
    this.deadZone = deadZone
    this.enabled = enabled
    this.save()
  }
  reset() {
    this.ports.sync([])
    const next = new PadBook()
    for (const [name, p] of this.book.saved) next.saved.set(name, p)
    this.book = next
    void this.triggers.disconnect()
    this.sense = sensePreferences()
    this.triggers.setStrength(this.sense.resistance)
    this.take.clear()
    // The editor confirms before replacing both keyboard and gamepad routes.
    this.saveState = 'defaults'
    this.explorer.reset()
    this.apps.restore(undefined)
    const profile = defaultProfile()
    if (this.host) {
      this.book.base = this.initialProgram(this.host)
      this.install({ ...profile, deadZone: this.deadZone, routes: readRoutes(this.host.defaults, false, this.host)! })
    } else this.install(profile)
  }
  override clear() {
    this.midi.clear()
    super.clear()
    if (this.host) {
      this.host.stopNotes?.()
      this.hostTake.stop()
      if (this.held) this.host.apply(new Map(), new Map())
      this.held = false
      this.triggers.update(true, 0)
    }
    this.ports.pause()
    this.down.clear()
    this.seen.clear()
    this.padSources.clear()
    this.sharedVoices.clear()
    this.triggered.clear()
    this.focused = undefined
    this.physical.clear()
    if (!this.unavailable) this.status = 'Press a button to connect a gamepad'
  }
  press(e: KeyboardEvent) {
    const id = keySource(e)
    if (!id) return false
    const links = this.routes[id]
    if (!e.repeat) {
      // A fresh down is an edge even if the browser kept the previous up.
      const code = e.code || id
      const previous = this.down.get(code)
      if (previous) this.sample(previous, 0)
      this.down.set(code, id)
      this.sample(id, 1)
    }
    else if (this.down.get(e.code || id) === id) this.repeatStep(id)
    return !!links && id !== 'key:shift'
  }
  release(e: KeyboardEvent) {
    const code = e.code || keySource(e)
    const id = code && this.down.get(code)
    if (!id) return
    this.down.delete(code)
    if (![...this.down.values()].includes(id)) this.sample(id, 0)
  }

  releaseKeys() {
    for (const source of new Set(this.down.values())) this.sample(source, 0)
    this.down.clear()
  }

  get hasPad() { return this.seen.size > 0 }
  private unavailable = false
  gamepads() {
    if (this.unavailable) return
    try {
      if (navigator.getGamepads) return navigator.getGamepads()
    } catch { /* Browser or embedding policy disallows gamepads. */ }
    this.poll([])
    this.status = 'Gamepad access unavailable in this browser'
    this.unavailable = true
    return
  }

  syncOutputs(pads: readonly (Gamepad | null)[]) {
    const hidPort = this.ports.hidPort
    this.ports.sync(pads)
    if (hidPort !== undefined && this.ports.hidPort === undefined) void this.triggers.disconnect()
  }

  /** Standard pads share a layout. Unmapped devices get a separate bank
   * of numbered channels. Never fire a button held on connect or refocus. */
  poll(pads: readonly (Gamepad | null)[], focused?: FocusedApp, assignments?: ReadonlyMap<string, string>) {
    this.syncOutputs(pads)
    if (this.testing || this.learn) focused = undefined
    if (this.focused !== focused) {
      // A held button cannot change meaning mid-press. Leave unrelated
      // channels alone, including the other stick and keyboard movement.
      for (const connection of this.seen.values()) for (const id of connection.held.keys()) {
        if ((this.focused && this.apps.lookup(this.focused.scope, id)) || (focused && this.apps.lookup(focused.scope, id)))
          connection.blocked.add(controlFor(id))
      }
      this.triggered.clear()
      this.focused = focused
    }
    if (!this.seen.size && !pads.some(pad => pad?.connected)) {
      this.status = 'Press a button to connect a gamepad'
      return
    }
    this.physical.clear()
    // Remember which held channels belonged to a lost pad. Another pad
    // still playing the same channel keeps it alive.
    const unplugged = new Set<string>()
    for (const [i, connection] of this.seen) {
      if (pads.some(pad => pad?.connected && pad.index === i && pad.id === connection.name)) continue
      this.seen.delete(i)
      for (const id of connection.held.keys()) unplugged.add(this.inputId(id, i))
    }
    const next = new Map<string, number>()
    const names = []
    for (const pad of pads) {
      if (!pad?.connected) continue
      names.push(pad.id)
      const setup = this.book.slots.get(pad.index)
      const zone = setup?.zone ?? this.deadZone
      const values = padLevels(pad, zone)
      let connection = this.seen.get(pad.index)
      if (!connection) {
        connection = {
          name: pad.id, channels: padChannels(pad.mapping === 'standard', pad.buttons.length, pad.axes.length),
          blocked: new Set([...values.keys()].map(controlFor)), held: values,
        }
        this.seen.set(pad.index, connection)
      }
      if (!pad.mapping && !this.learn) {
        const axes = connection.axes ?? sonyAxes(pad, zone)
        if (axes) {
          const justMapped = !connection.axes
          connection.axes = axes
          for (const [i, axis] of axes.entries()) {
            const negative = `raw:a${axis}-`, positive = `raw:a${axis}+`
            if (this.links(this.inputId(negative, pad.index)) || this.links(this.inputId(positive, pad.index)) ||
                assignments?.has(negative) || assignments?.has(positive)) continue
            const value = pad.axes[axis]
            if (value === undefined) continue
            if (i >= 6) {
              const first = i === 6 ? 14 : 12
              if (justMapped && value) {
                connection.blocked.add(`pad:b${first}`)
                connection.blocked.add(`pad:b${first + 1}`)
              }
              if (Math.abs(value) === 1) values.set(`pad:b${value < 0 ? first : first + 1}`, 1)
            } else if (i >= 4) {
              if (value > -.95) values.set(`pad:b${i + 2}`, (value + 1) / 2)
            } else axisLevel(values, `pad:a${i}`, value, pad.axes[axes[i ^ 1] ?? i] ?? 0, zone)
          }
        }
      }
      tuneLevels(values, setup?.tune ?? this.book.base.tune)
      const { blocked } = connection
      // Keep these physical inputs visible, but block their normal routes
      // until release, even if the HID stream drops in the middle of a pull.
      if (this.triggers.connected && !this.testing && !this.learn && this.hidProgram.sense.triggers !== 'Default' &&
          this.ports.owns(pad.index) && this.triggers.input) {
        const first = this.hidProgram.sense.triggers === 'Tools' || this.hidProgram.sense.triggers === 'Speed' ? 6 : 7
        for (let button = first; button <= 7; button++) {
          blocked.add(`pad:b${button}`)
          blocked.add(`raw:b${button}`)
          const axis = connection.axes?.[button - 2]
          if (axis !== undefined) blocked.add(`raw:a${axis}`)
        }
      }
      connection.held = values
      if (blocked.size) {
        const held = new Set([...values.keys()].map(controlFor))
        for (const control of blocked) if (!held.has(control)) blocked.delete(control)
      }
      for (const [id, level] of values) {
        this.physical.set(id, Math.max(this.physical.get(id) ?? 0, level))
        if (this.learn && this.learnPort !== undefined && pad.index !== this.learnPort) continue
        const source = this.inputId(id, pad.index)
        if (!blocked.has(controlFor(id))) next.set(source, Math.max(next.get(source) ?? 0, level))
      }
    }
    this.status = names.join(' · ') || 'Press a button to connect a gamepad'
    // Release only this adapter's channels. Other devices can keep playing.
    for (const id of this.padSources) if (!next.has(id)) {
      this.triggered.delete(id)
      if (unplugged.has(id)) this.disconnect(id)
      else this.sample(id, 0)
    }
    this.padSources = new Set(next.keys())
    if (this.learn) {
      let strongest = ''
      for (const [id, level] of next) if (level >= .6 && level > (next.get(strongest) ?? 0)) strongest = id
      if (strongest) {
        // Shared voices carry a player's index for playback only. Learning
        // on the shared layout should still edit that layout.
        const port = padPort(strongest)
        this.learn(port !== undefined && !this.book.slots.has(port) ? plainInput(strongest) : strongest)
      }
      return
    }
    for (const [id, level] of next) {
      if (!this.padSources.has(id)) break // A command cleared the controls, e.g. a dialog opened.
      this.controllerInput(id, level, focused)
    }
  }

  /** Both adapters terminate here. Focused commands use identical thresholds.
   * Learn consumes the event before it reaches any mapped output. */
  controllerInput(id: string, level: number, focused?: FocusedApp) {
    if (this.learn) {
      if (level > 0 && this.learnPort === undefined) this.learn(id)
      return
    }
    const action = !this.testing && focused && this.apps.lookup(focused.scope, plainInput(id))
    if (!action || !focused) this.sample(id, level)
    else if (level < .3) this.triggered.delete(id)
    else if (level >= .55 && !this.triggered.has(id)) {
      this.triggered.add(id)
      if (focused.enabled()) focused.handlers[action]?.()
    }
  }

  pollMidi(focused?: FocusedApp) {
    if (this.midi.waiting) this.midi.drain(({ source, level }) => this.controllerInput(source, level, focused))
  }
}
