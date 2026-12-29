import { padChannels } from '@waterfallsim/sdk/input/names'

/** A browser Gamepad or a host-provided reading of the same controls. */
export interface PadSnapshot {
  readonly id: string
  readonly index: number
  readonly connected: boolean
  readonly mapping: string
  readonly buttons: readonly { readonly value: number; readonly pressed: boolean }[]
  readonly axes: readonly number[]
}

export interface GamepadFrame {
  readonly names: readonly string[]
  /** Active sources after connection, focus and preview blocking. */
  readonly levels: ReadonlyMap<string, number>
  /** A disconnect can end a held action immediately instead of fading it. */
  readonly released: ReadonlyMap<string, 'release' | 'disconnect'>
}

// Some drivers identify a DualSense but leave its mapping blank. Only infer
// axes from a centered pair of sticks and, if present, two released triggers.
// Keep numbered inputs available for Learn and existing custom routes.
function sonyAxes(pad: PadSnapshot, zone: number) {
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

export function padLevels(pad: Pick<PadSnapshot, 'mapping' | 'axes' | 'buttons'>, deadZone = 0) {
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

interface Connection {
  name: string
  channels: string[]
  blocked: Set<string>
  held: Map<string, number>
  axes?: number[]
}

export interface GamepadOptions {
  deadZone?: number
  preview?: boolean
  /** Map unclaimed raw DualSense axes after the sticks have centered.
   * Omit this callback while learning raw input assignments. */
  dualSenseAxisAvailable?: ((source: string) => boolean) | undefined
  /** Reserve triggers handled by a separate HID stream until release. */
  blockDualSenseTriggersFrom?: 6 | 7 | undefined
}

/** Supply one snapshot per frame. The host owns polling and dispatch. */
export class GamepadSampler {
  private readonly seen = new Map<number, Connection>()
  private readonly readings = new Map<string, number>()
  private active = new Map<string, number>()
  private disposed = false

  get connected() { return this.seen.size }
  get channels() { return [...this.seen.values()].flatMap(pad => pad.channels) }
  /** Live display, including held controls waiting for neutral. */
  get physical(): ReadonlyMap<string, number> { return this.readings }
  get levels(): ReadonlyMap<string, number> { return this.active }

  /** On a focus change, block previously held controls until they return to
   * neutral. A predicate can restrict this to sources whose meaning changed. */
  rearm(select?: (source: string) => boolean) {
    for (const { held, blocked } of this.seen.values()) for (const id of held.keys()) {
      if (!select || select(id)) blocked.add(controlFor(id))
    }
  }

  /** Preview displays physical readings without dispatch, even on exit while
   * controls are held. The dead zone is a fraction of full stick travel. */
  sample(pads: readonly (PadSnapshot | null)[], options: GamepadOptions = {}): GamepadFrame {
    const { deadZone = 0, preview = false, dualSenseAxisAvailable, blockDualSenseTriggersFrom } = options
    if (this.disposed) throw Error('Gamepad sampler is disposed')
    if (!(deadZone >= 0 && deadZone < 1)) throw new RangeError('Expected a dead zone in [0, 1)')
    this.readings.clear()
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
      const values = padLevels(pad, deadZone)
      let connection = this.seen.get(pad.index)
      if (!connection) {
        connection = {
          name: pad.id, channels: padChannels(pad.mapping === 'standard', pad.buttons.length, pad.axes.length),
          blocked: new Set([...values.keys()].map(controlFor)), held: values,
        }
        this.seen.set(pad.index, connection)
      }
      if (!pad.mapping && dualSenseAxisAvailable) {
        const axes = connection.axes ?? sonyAxes(pad, deadZone)
        if (axes) {
          const justMapped = !connection.axes
          connection.axes = axes
          for (const [i, axis] of axes.entries()) {
            const negative = `raw:a${axis}-`, positive = `raw:a${axis}+`
            if (!dualSenseAxisAvailable(negative) || !dualSenseAxisAvailable(positive)) continue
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
            } else axisLevel(values, `pad:a${i}`, value, pad.axes[axes[i ^ 1] ?? i] ?? 0, deadZone)
          }
        }
      }
      const { blocked } = connection
      // Keep these physical inputs visible, but block their normal routes
      // until release, even if the HID stream drops in the middle of a pull.
      if (blockDualSenseTriggersFrom && /DualSense|^Wireless Controller$|054c.*(?:0ce6|0df2)/i.test(pad.id)) {
        for (let button = blockDualSenseTriggersFrom; button <= 7; button++) {
          blocked.add(`pad:b${button}`)
          blocked.add(`raw:b${button}`)
          const axis = connection.axes?.[button - 2]
          if (axis !== undefined) blocked.add(`raw:a${axis}`)
        }
      }
      connection.held = values
      if (preview) for (const id of values.keys()) blocked.add(controlFor(id))
      if (blocked.size) {
        const held = new Set([...values.keys()].map(controlFor))
        for (const control of blocked) if (!held.has(control)) blocked.delete(control)
      }
      for (const [id, level] of values) {
        this.readings.set(id, Math.max(this.readings.get(id) ?? 0, level))
        if (!blocked.size || !blocked.has(controlFor(id))) next.set(id, Math.max(next.get(id) ?? 0, level))
      }
    }
    const released = new Map<string, 'release' | 'disconnect'>()
    for (const id of this.active.keys()) if (!next.has(id)) {
      released.set(id, unplugged.has(id) ? 'disconnect' : 'release')
    }
    this.active = next
    return { names, levels: next, released }
  }

  /** Return active sources for release. The next sample reconnects each pad. */
  reset() {
    const released = [...this.active.keys()]
    this.seen.clear()
    this.readings.clear()
    this.active = new Map()
    return released
  }

  dispose() {
    this.disposed = true
    return this.reset()
  }
}
