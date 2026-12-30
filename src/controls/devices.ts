import { controlFor, padLevels } from '@waterfallsim/sdk/input/gamepads'
export { padLevels } from '@waterfallsim/sdk/input/gamepads'
import { ExplorerKeys } from '@waterfallsim/studio/controls/explorer-keys'
import { AppBindings, type FocusedApp } from '@waterfallsim/studio/controls/app-bindings'
import { Router, route, type Route, type Target } from '@waterfallsim/studio/controls/bindings'
import { ControllerPorts } from '@waterfallsim/studio/controls/controllers/ports'
import { PadBook, copyProgram, tuneLevels, type Program } from '@waterfallsim/studio/controls/controllers/profiles'
import { keySource, padChannels, padSource, plainInput, sourceLabel } from '@waterfallsim/sdk/input/names'
import { DualSenseTriggers } from '@waterfallsim/studio/controls/dualsense'
import { sensePreferences } from '@waterfallsim/studio/controls/sense-types'
import { SenseEffects } from '@waterfallsim/studio/controls/sense-effects'
import { defaultDeadZone, defaultProfile, readRoutes, type BindingState, type Profile } from '@waterfallsim/studio/controls/profiles'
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

function storedProfile() {
  const current = localStorage.getItem(storageKey)
  const raw = current ?? localStorage.getItem(legacyKey) ?? null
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

export class Devices extends Router {
  readonly explorer = new ExplorerKeys()
  readonly apps = new AppBindings()
  private focused: FocusedApp | undefined
  private readonly triggered = new Set<string>()
  readonly ports = new ControllerPorts()
  book = new PadBook()
  readonly triggers = new DualSenseTriggers()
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
  inputId(id: string, port?: number) {
    return port !== undefined && this.book.slots.has(port) && padSource(id) ? `${id}|${port}` : id
  }
  override links(source: string) {
    const end = source.lastIndexOf('|')
    if (end < 0 || !padSource(source)) return super.links(source)
    return this.book.slots.get(Number(source.slice(end + 1)))?.routes[source.slice(0, end)]
  }
  padSnapshot(port: number) {
    const levels = new Map(this.padReadings(port))
    const snapshot = this.snapshot()
    for (const [id, value] of snapshot) {
      const key = plainInput(id)
      if (padSource(key) && this.inputId(key, port) === id && (this.book.slots.has(port) || this.testing))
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
    const slotted = this.book.slots.has(port)
    const suffix = `|${port}`
    for (const source of this.activeInputs()) {
      if (!padSource(source)) continue
      if (slotted) {
        if (!source.endsWith(suffix)) continue
      } else {
        // The first override detaches this pad from the shared layout.
        // Cut its envelope only if no other armed pad owns the signal.
        if (!connection?.held.has(source) || !this.padSources.has(source)) continue
        if ([...this.seen].some(([other, pad]) => other !== port && !this.book.slots.has(other) &&
            pad.held.has(source) && !pad.blocked.has(controlFor(source)))) continue
      }
      this.triggered.delete(source)
      this.disconnect(source)
      this.padSources.delete(source)
    }
    this.ports.connected.get(port)?.stop()
  }
  setProgram(port: number | undefined, value: Program) {
    const next = copyProgram(value)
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
      stored = storedProfile()
    } catch {
      this.saveState = 'unavailable'
      return
    }
    const { raw, legacy } = stored
    if (raw === null) return
    this.baseline = stored
    try {
      const { routes, deadZone, enabled, explorer, apps, pitchLayout, sense, controllers } = JSON.parse(raw)
      const book = PadBook.read(controllers)
      const valid = readRoutes(routes, legacy)
      if (!valid) throw Error('Invalid bindings')
      // Before pitch was available, the factory D-pad used only left/right.
      // Preserve a customized pad and any later explicit unbinds.
      if (!pitchLayout && !valid['pad:b12'] && !valid['pad:b13'] &&
          valid['pad:b14']?.[0]?.target === 'previous' && valid['pad:b15']?.[0]?.target === 'next') {
        valid['pad:b12'] = [route('pitchUp')]
        valid['pad:b13'] = [route('pitchDown')]
      }
      delete this.shortcuts
      this.explorer.restore(explorer)
      this.apps.restore(apps)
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
      this.effects.stop()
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
      const stored = storedProfile()
      if (stored.raw !== this.baseline.raw || stored.legacy !== this.baseline.legacy) {
        this.saveState = 'changed'
        return
      }
      const raw = JSON.stringify({ routes, deadZone, enabled, explorer: this.explorer.layout, apps: this.apps.layout, pitchLayout: true, sense: this.sense, controllers:this.book })
      localStorage.setItem(storageKey, raw)
      this.baseline = { raw, legacy: false }
      this.saveState = 'saved'
    } catch { this.saveState = 'unavailable' }
  }
  bind(id: string, links: readonly Route[], movedFrom?: string, port?: number) {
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
      learning: !!this.learn, connected: seen.size, channels: [...seen.values()].flatMap(pad => pad.channels) }
  }
  install({ routes, deadZone, enabled, resetControllers }: Profile) {
    if (resetControllers) this.resetControllers()
    this.routes = routes
    this.deadZone = deadZone
    this.enabled = enabled
    this.save()
  }
  private resetControllers() {
    this.ports.sync([])
    const next = new PadBook()
    for (const [name, p] of this.book.saved) next.saved.set(name, p)
    this.book = next
    void this.triggers.disconnect()
    this.sense = sensePreferences()
    this.triggers.setStrength(this.sense.resistance)
  }
  reset() {
    this.resetControllers()
    this.effects.clear()
    // The editor confirms before replacing both keyboard and gamepad routes.
    this.saveState = 'defaults'
    this.explorer.reset()
    this.apps.restore(undefined)
    this.install(defaultProfile())
  }
  override clear() {
    super.clear()
    this.ports.pause()
    this.down.clear()
    this.seen.clear()
    this.padSources.clear()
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
            // A focused shortcut can own a raw input learned before this
            // fallback mapping. Keep its standard alias disarmed through
            // a focus change until the physical control returns to neutral.
            const raw = value < 0 ? negative : positive
            const claimed = focused && values.has(raw) && this.apps.lookup(focused.scope, raw)
            if (i >= 6) {
              const first = i === 6 ? 14 : 12
              if ((justMapped || claimed) && value) {
                connection.blocked.add(`pad:b${first}`)
                connection.blocked.add(`pad:b${first + 1}`)
              }
              if (Math.abs(value) === 1) values.set(`pad:b${value < 0 ? first : first + 1}`, 1)
            } else if (i >= 4) {
              if (claimed) connection.blocked.add(`pad:b${i + 2}`)
              if (value > -.95) values.set(`pad:b${i + 2}`, (value + 1) / 2)
            } else {
              if (claimed) connection.blocked.add(controlFor(`pad:a${i}+`))
              axisLevel(values, `pad:a${i}`, value, pad.axes[axes[i ^ 1] ?? i] ?? 0, zone)
            }
          }
        }
      }
      // Learn measures physical travel. A low gain can put even a full
      // throw below its threshold, and a high gain can falsely arm a nudge.
      if (!this.learn) tuneLevels(values, setup?.tune ?? this.book.base.tune)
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
      if (strongest) this.learn(strongest)
      return
    }
    for (const [id, level] of next) {
      if (!this.padSources.has(id)) break // A command cleared the controls, e.g. a dialog opened.
      const action = focused && this.apps.lookup(focused.scope, plainInput(id))
      if (!action || !focused) this.sample(id, level)
      else if (level < .3) this.triggered.delete(id)
      else if (level >= .55 && !this.triggered.has(id)) {
        this.triggered.add(id)
        if (focused.enabled()) focused.handlers[action]?.()
      }
    }
  }
}
