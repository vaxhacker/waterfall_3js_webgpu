import { ExplorerKeys } from './explorer-keys'
import { AppBindings, type FocusedApp } from './app-bindings'
import { Router, type Route, type Target } from './bindings'
import { keySource, padChannels, sourceLabel } from './input-names'
import { defaultDeadZone, defaultProfile, readRoutes, type BindingState, type Profile } from './profiles'
export { keySource, sourceLabel } from './input-names'

const storageKey = 'waterfallsim.bindings.v2'
const legacyKey = 'waterfallsim.bindings.v1'

function storedProfile() {
  const current = localStorage.getItem(storageKey)
  const raw = current ?? localStorage.getItem(legacyKey) ?? null
  return { raw, legacy: current == null && raw !== null }
}

export function padLevels(pad: Gamepad, deadZone: number) {
  const prefix = pad.mapping === 'standard' ? 'pad:' : 'raw:'
  const values = new Map<string, number>()
  pad.buttons.forEach(({ value, pressed }, i) => {
    const amount = value || Number(pressed)
    if (amount > 0) values.set(`${prefix}b${i}`, amount)
  })
  // A standard stick is a single vector. Keep its angle across the dead
  // zone and cap diagonal travel at the same speed as straight travel.
  pad.axes.forEach((value, i) => {
    if (!value) return
    const size = pad.mapping === 'standard' && i < 4 ? Math.hypot(value, pad.axes[i ^ 1] ?? 0) : Math.abs(value)
    if (size <= deadZone) return
    const amount = Math.abs(value) / size * (Math.min(1, size) - deadZone) / (1 - deadZone)
    values.set(`${prefix}a${i}${value < 0 ? '-' : '+'}`, amount)
  })
  return values
}

// A stick can roll from X to Y without passing through neutral. Arm the
// whole stick together, and both signs of each unpaired axis together.
function controlFor(id: string) {
  if (id[4] !== 'a') return id
  const axis = Number(id.slice(5, -1))
  if (id.startsWith('pad:') && axis < 4) return axis < 2 ? 'left' : 'right'
  return id.slice(0, -1)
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
  deadZone = defaultDeadZone
  enabled = true
  status = 'Press a button to connect a gamepad'
  saveState: 'defaults' | 'saved' | 'unavailable' | 'unreadable' | 'changed' = 'defaults'
  private baseline: ReturnType<typeof storedProfile> = { raw: null, legacy: false }
  get saved() { return this.saveState === 'saved' }
  revision = 0
  learn: ((source: string) => void) | undefined
  private readonly down = new Map<string, string>()
  private readonly seen = new Map<number, { name: string; channels: string[]; blocked: Set<string>; held: Map<string,number> }>()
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
      const { routes, deadZone, enabled, explorer, apps } = JSON.parse(raw)
      const valid = readRoutes(routes, legacy)
      if (!valid) throw Error('Invalid bindings')
      delete this.shortcuts
      this.explorer.restore(explorer)
      this.apps.restore(apps)
      this.routes = valid
      this.revision++
      if (typeof deadZone === 'number' && deadZone >= .05 && deadZone <= .5) this.deadZone = deadZone
      this.enabled = enabled !== false
      this.saveState = 'saved'
    } catch { this.saveState = 'unreadable' }
  }
  save() {
    this.revision++
    delete this.shortcuts
    this.clear()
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
      const raw = JSON.stringify({ routes, deadZone, enabled, explorer: this.explorer.layout, apps: this.apps.layout })
      localStorage.setItem(storageKey, raw)
      this.baseline = { raw, legacy: false }
      this.saveState = 'saved'
    } catch { this.saveState = 'unavailable' }
  }
  bind(id: string, links: readonly Route[], movedFrom?: string) {
    if (movedFrom && id !== movedFrom) delete this.routes[movedFrom]
    if (links.length) this.routes[id] = links.map(link => ({ ...link }))
    else delete this.routes[id]
    this.save()
  }
  state(): BindingState {
    const { routes, deadZone, enabled, revision, saved, testing, monitor } = this
    const { seen, unavailable } = enabled && monitor ? monitor.device : this
    const routing = monitor && { app: monitor.app, assignments: new Map(monitor.assignments) }
    return { routes, deadZone, enabled, revision, saved, testing, unavailable, ...(routing && { routing }),
      learning: !!this.learn, connected: seen.size, channels: [...seen.values()].flatMap(pad => pad.channels) }
  }
  install({ routes, deadZone, enabled }: Profile) {
    this.routes = routes
    this.deadZone = deadZone
    this.enabled = enabled
    this.save()
  }
  reset() {
    // The editor confirms before replacing both keyboard and gamepad routes.
    this.saveState = 'defaults'
    this.explorer.reset()
    this.apps.restore(undefined)
    this.install(defaultProfile())
  }
  override clear() {
    super.clear()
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

  /** Standard pads share a layout. Unmapped devices get a separate bank
   * of numbered channels. Never fire a button held on connect or refocus. */
  poll(pads: readonly (Gamepad | null)[], focused?: FocusedApp) {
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
      for (const id of connection.held.keys()) unplugged.add(id)
    }
    const next = new Map<string, number>()
    const names = []
    for (const pad of pads) {
      if (!pad?.connected) continue
      names.push(pad.id)
      const values = padLevels(pad, this.deadZone)
      let connection = this.seen.get(pad.index)
      if (!connection) {
        connection = {
          name: pad.id, channels: padChannels(pad.mapping === 'standard', pad.buttons.length, pad.axes.length),
          blocked: new Set([...values.keys()].map(controlFor)), held: values,
        }
        this.seen.set(pad.index, connection)
      }
      connection.held = values
      const { blocked } = connection
      if (blocked.size) {
        const held = new Set([...values.keys()].map(controlFor))
        for (const control of blocked) if (!held.has(control)) blocked.delete(control)
      }
      for (const [id, level] of values) {
        this.physical.set(id, Math.max(this.physical.get(id) ?? 0, level))
        if (!blocked.size || !blocked.has(controlFor(id))) next.set(id, Math.max(next.get(id) ?? 0, level))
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
      const action = focused && this.apps.lookup(focused.scope, id)
      if (!action || !focused) this.sample(id, level)
      else if (level < .3) this.triggered.delete(id)
      else if (level >= .55 && !this.triggered.has(id)) {
        this.triggered.add(id)
        if (focused.enabled()) focused.handlers[action]?.()
      }
    }
  }
}
