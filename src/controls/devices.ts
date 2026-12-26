import { defaults, isCommand, route, Router, shapes, validTarget, type Route, type Routes, type Target } from './bindings'

const storageKey = 'waterfallsim.bindings.v2'
const legacyKey = 'waterfallsim.bindings.v1'
const buttons = ['A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle', 'LB', 'RB', 'LT', 'RT',
  'Back', 'Start', 'L3 · Left click', 'R3 · Right click', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Guide']
const axes = ['Left stick ←→', 'Left stick ↑↓', 'Right stick ←→', 'Right stick ↑↓']
const validSource = (id: string) => /^(?:(?:pad|raw):(?:b\d+|a\d+[-+])|key:(?:arrow(?:up|down|left|right)|shift|shift\+[rpc]|[^?\p{C}]))$/u.test(id)
export function sourceLabel(id: string) {
  const code = id.slice(4)
  if (id.startsWith('key:arrow')) return `Arrow${code.slice(5, 6).toUpperCase()}${code.slice(6)}`
  if (id.startsWith('key:')) return code === ' ' ? 'Space' : code === 'shift' ? 'Shift' : code.toUpperCase().replace('SHIFT+', 'Shift + ')
  const standard = id.startsWith('pad:')
  if (code.startsWith('b')) return (standard && buttons[+code.slice(1)]) || `Button ${code.slice(1)}`
  const axis = +code.slice(1, -1)
  const name = standard && axes[axis]
  return name ? name.slice(0, -2) + name.at(code.endsWith('-') ? -2 : -1) : `Axis ${axis} ${code.at(-1)}`
}
export function keySource(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  const key = e.key.toLowerCase()
  const id = `key:${e.shiftKey && /^[rpc]$/.test(key) ? 'shift+' : ''}${key}`
  return validSource(id) ? id : undefined
}

export function padLevels(pad: Gamepad, deadZone: number) {
  const prefix = pad.mapping === 'standard' ? 'pad:' : 'raw:'
  const values = new Map<string, number>()
  pad.buttons.forEach(({ value, pressed }, i) => {
    const amount = value || Number(pressed)
    if (amount > .02) values.set(`${prefix}b${i}`, amount)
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

function readRoute(data: unknown): Route | undefined {
  if (!data || typeof data !== 'object') return
  const { target, amount, shape, attack, release, mode } = data as Route
  if (typeof target !== 'string' || !validTarget(target) || !shapes.includes(shape) ||
      !Number.isInteger(amount) || amount < (isCommand(target) ? 1 : 0) || amount > 100 ||
      ![attack, release].every(ms => Number.isInteger(ms) && ms >= 0 && ms <= 4000) ||
      (mode !== 'Hold' && mode !== 'Adjust')) return
  return { target, amount, shape, attack, release, mode }
}

function readRoutes(data: unknown, legacy: boolean): Routes | undefined {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return
  const valid: Routes = {}
  for (const [id, set] of Object.entries(data)) {
    if (!validSource(id)) return
    if (legacy) {
      if (typeof set !== 'string' || !validTarget(set)) return
      // v1 only offered permanent slider edits at full rate.
      valid[id] = [route(set, /^[+-]/.test(set) ? { mode: 'Adjust', amount: 100 } : {})]
      continue
    }
    if (!Array.isArray(set) || !set.length) return
    const links: Route[] = []
    for (const item of set) {
      const link = readRoute(item)
      if (!link || links.some(current => current.target === link.target)) return
      links.push(link)
    }
    valid[id] = links
  }
  return valid
}

export class Devices extends Router {
  deadZone = .16
  enabled = true
  status = 'Press a button to connect a gamepad'
  saved = true
  revision = 0
  learn: ((source: string) => void) | undefined
  private readonly down = new Map<string, string>()
  private readonly seen = new Map<number, { name: string; blocked: Set<string>; held: Map<string,number> }>()
  private padSources = new Set<string>()
  // Show the actual position even while a held control waits for neutral.
  readonly physical = new Map<string, number>()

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
    try {
      const current = localStorage.getItem(storageKey)
      const raw = current ?? localStorage.getItem(legacyKey)
      if (!raw) return
      const { routes, deadZone, enabled } = JSON.parse(raw)
      const valid = readRoutes(routes, !current)
      if (!valid) return
      delete this.shortcuts
      this.routes = valid
      this.revision++
      if (typeof deadZone === 'number' && deadZone >= .05 && deadZone <= .5) this.deadZone = deadZone
      this.enabled = enabled !== false
    } catch { this.saved = false }
  }
  save() {
    this.revision++
    delete this.shortcuts
    this.clear()
    const { routes, deadZone, enabled } = this
    try {
      localStorage.setItem(storageKey, JSON.stringify({ routes, deadZone, enabled }))
      this.saved = true
    } catch { this.saved = false }
  }
  bind(id: string, links: readonly Route[], movedFrom?: string) {
    if (movedFrom && id !== movedFrom) delete this.routes[movedFrom]
    if (links.length) this.routes[id] = links.map(link => ({ ...link }))
    else delete this.routes[id]
    this.save()
  }
  reset() {
    this.routes = { ...defaults }
    this.deadZone = .16
    this.enabled = true
    this.save()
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
  poll(pads: readonly (Gamepad | null)[]) {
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
        connection = { name: pad.id, blocked: new Set(values.keys()), held: values }
        this.seen.set(pad.index, connection)
      }
      connection.held = values
      const { blocked } = connection
      for (const id of blocked) if (!values.has(id)) blocked.delete(id)
      for (const [id, level] of values) {
        this.physical.set(id, Math.max(this.physical.get(id) ?? 0, level))
        if (!blocked.has(id)) next.set(id, Math.max(next.get(id) ?? 0, level))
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
