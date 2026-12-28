import { ExplorerKeys } from './explorer-keys'
import { DualSenseTriggers } from './dualsense'
import { sensePreferences } from './sense-types'
import { SenseEffects } from './sense-effects'
import { Router, route, type Route, type Target } from './bindings'
import { padChannels, shiftedKeys, sourceLabel, validSource } from './input-names'
import { defaultDeadZone, defaultProfile, readRoutes, type BindingState, type Profile } from './profiles'
export { sourceLabel } from './input-names'

const storageKey = 'waterfallsim.bindings.v2'
const legacyKey = 'waterfallsim.bindings.v1'
export function keySource(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  const key = e.key.toLowerCase()
  const shifted = `shift+${key}`
  const id = `key:${e.shiftKey && shiftedKeys.includes(shifted) ? shifted : key}`
  return validSource(id) ? id : undefined
}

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
    const partner = pad.mapping === 'standard' && i < 4 ? pad.axes[i ^ 1] ?? 0 : 0
    axisLevel(values, `${prefix}a${i}`, value, partner, deadZone)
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

export class Devices extends Router {
  readonly explorer = new ExplorerKeys()
  readonly triggers = new DualSenseTriggers()
  sense = sensePreferences()
  readonly effects = new SenseEffects()
  deadZone = defaultDeadZone
  enabled = true
  status = 'Press a button to connect a gamepad'
  saveState: 'defaults' | 'saved' | 'unavailable' | 'unreadable' = 'defaults'
  get saved() { return this.saveState === 'saved' }
  revision = 0
  learn: ((source: string) => void) | undefined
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
    let current: string | null, raw: string | null
    try {
      current = localStorage.getItem(storageKey)
      raw = current ?? localStorage.getItem(legacyKey)
    } catch {
      this.saveState = 'unavailable'
      return
    }
    if (raw == null) return
    try {
      const { routes, deadZone, enabled, explorer, pitchLayout, sense } = JSON.parse(raw)
      const valid = readRoutes(routes, current == null)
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
      localStorage.setItem(storageKey, JSON.stringify({ routes, deadZone, enabled, explorer: this.explorer.layout, pitchLayout: true, sense: this.sense }))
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
    void this.triggers.disconnect()
    this.sense = sensePreferences()
    this.triggers.setStrength(this.sense.resistance)
    this.effects.clear()
    // The editor confirms before replacing both keyboard and gamepad routes.
    this.saveState = 'defaults'
    this.explorer.reset()
    this.install(defaultProfile())
  }
  override clear() {
    super.clear()
    this.down.clear()
    this.seen.clear()
    this.padSources.clear()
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
  poll(pads: readonly (Gamepad | null)[], assignments?: ReadonlyMap<string, string>) {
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
      if (!pad.mapping && !this.learn) {
        const axes = connection.axes ?? sonyAxes(pad, this.deadZone)
        if (axes) {
          const justMapped = !connection.axes
          connection.axes = axes
          for (const [i, axis] of axes.entries()) {
            const negative = `raw:a${axis}-`, positive = `raw:a${axis}+`
            if (this.routes[negative] || this.routes[positive] ||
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
            } else axisLevel(values, `pad:a${i}`, value, pad.axes[axes[i ^ 1] ?? i] ?? 0, this.deadZone)
          }
        }
      }
      const { blocked } = connection
      // Keep these physical inputs visible, but block their normal routes
      // until release, even if the HID stream drops in the middle of a pull.
      if (this.triggers.connected && !this.testing && !this.learn && this.sense.triggers !== 'Default' &&
          /DualSense|^Wireless Controller$|054c.*(?:0ce6|0df2)/i.test(pad.id) && this.triggers.input) {
        const first = this.sense.triggers === 'Tools' || this.sense.triggers === 'Speed' ? 6 : 7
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
        if (!blocked.size || !blocked.has(controlFor(id))) next.set(id, Math.max(next.get(id) ?? 0, level))
      }
    }
    this.status = names.join(' · ') || 'Press a button to connect a gamepad'
    // Release only this adapter's channels. Other devices can keep playing.
    for (const id of this.padSources) if (!next.has(id)) {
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
      this.sample(id, level)
    }
  }
}
