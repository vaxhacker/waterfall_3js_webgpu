import { ExplorerKeys } from '@waterfallsim/studio/controls/explorer-keys'
import { AppBindings, type FocusedApp } from '@waterfallsim/studio/controls/app-bindings'
import { Router, route, type Route, type Target } from '@waterfallsim/studio/controls/bindings'
import { GamepadSampler, keySource, sourceLabel } from '@waterfallsim/sdk/input'
import { DualSenseTriggers } from '@waterfallsim/studio/controls/dualsense'
import { sensePreferences } from '@waterfallsim/studio/controls/sense-types'
import { SenseEffects } from '@waterfallsim/studio/controls/sense-effects'
import { defaultDeadZone, defaultProfile, readRoutes, type BindingState, type Profile } from '@waterfallsim/studio/controls/profiles'
export { keySource, padLevels, sourceLabel } from '@waterfallsim/sdk/input'

const storageKey = 'waterfallsim.bindings.v2'
const legacyKey = 'waterfallsim.bindings.v1'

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
  private readonly down = new Map<string, string>()
  private readonly pads = new GamepadSampler()
  readonly physical = this.pads.physical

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
  zoomLimit(radius: number) {
    // Only add a stop at the end of zoom travel if the trigger still zooms.
    const zoom = (button: string, target: Target) => !this.monitor &&
      this.routes[button]?.some(link => link.target === target && link.amount)
    return radius >= 33 && zoom('pad:b6', 'farther') ? -1 :
      radius <= .6 && zoom('pad:b7', 'closer') ? 1 : 0
  }
  feedback(radius: number, blocked: boolean) {
    const zoom = this.sense.triggers === 'Default' ? this.zoomLimit(radius) : 0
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
      const { routes, deadZone, enabled, explorer, apps, pitchLayout, sense } = JSON.parse(raw)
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
      this.sense = sensePreferences(sense)
      this.triggers.setStrength(this.sense.resistance)
      this.routes = valid
      this.revision++
      if (typeof deadZone === 'number' && deadZone >= .05 && deadZone <= .5) this.deadZone = deadZone
      this.enabled = enabled !== false
      this.saveState = 'saved'
    } catch { this.saveState = 'unreadable' }
  }
  save() {
    if (!this.enabled) {
      this.effects.stop()
      void this.triggers.disconnect()
    }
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
      const raw = JSON.stringify({ routes, deadZone, enabled, explorer: this.explorer.layout, apps: this.apps.layout, pitchLayout: true, sense: this.sense })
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
    const { pads, unavailable } = enabled && monitor ? monitor.device : this
    const routing = monitor && { app: monitor.app, assignments: new Map(monitor.assignments) }
    return { routes, deadZone, enabled, revision, saved, testing, unavailable, ...(routing && { routing }),
      learning: !!this.learn, connected: pads.connected, channels: pads.channels }
  }
  install({ routes, deadZone, enabled }: Profile) {
    this.routes = routes
    this.deadZone = deadZone
    this.enabled = enabled
    this.save()
  }
  reset() {
    void this.triggers.disconnect()
    this.sense = sensePreferences()
    this.triggers.setStrength(this.sense.resistance)
    this.effects.clear()
    // The editor confirms before replacing both keyboard and gamepad routes.
    this.saveState = 'defaults'
    this.explorer.reset()
    this.apps.restore(undefined)
    this.install(defaultProfile())
  }
  override clear() {
    super.clear()
    this.down.clear()
    this.pads.reset()
    this.triggered.clear()
    this.focused = undefined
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

  get hasPad() { return this.pads.connected > 0 }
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
  poll(pads: readonly (Gamepad | null)[], focused?: FocusedApp, assignments?: ReadonlyMap<string, string>) {
    if (this.testing || this.learn) focused = undefined
    if (this.focused !== focused) {
      // A held button cannot change meaning mid-press. Leave unrelated
      // channels alone, including the other stick and keyboard movement.
      this.pads.rearm(id => !!((this.focused && this.apps.lookup(this.focused.scope, id)) ||
        (focused && this.apps.lookup(focused.scope, id))))
      this.triggered.clear()
      this.focused = focused
    }
    if (!this.hasPad && !pads.some(pad => pad?.connected)) {
      this.status = 'Press a button to connect a gamepad'
      return
    }
    const triggers = this.triggers.connected && !this.testing && !this.learn &&
      this.sense.triggers !== 'Default' && this.triggers.input
    const { names, levels: next, released } = this.pads.sample(pads, {
      deadZone: this.deadZone,
      dualSenseAxisAvailable: this.learn ? undefined : id => !this.routes[id] && !assignments?.has(id),
      blockDualSenseTriggersFrom: triggers
        ? this.sense.triggers === 'Tools' || this.sense.triggers === 'Speed' ? 6 : 7
        : undefined,
    })
    this.status = names.join(' · ') || 'Press a button to connect a gamepad'
    for (const [id, reason] of released) {
      this.triggered.delete(id)
      if (reason === 'disconnect') this.disconnect(id)
      else this.sample(id, 0)
    }
    if (this.learn) {
      let strongest = ''
      for (const [id, level] of next) if (level >= .6 && level > (next.get(strongest) ?? 0)) strongest = id
      if (strongest) this.learn(strongest)
      return
    }
    for (const [id, level] of next) {
      if (!this.pads.levels.has(id)) break // A command cleared the controls, e.g. a dialog opened.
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
