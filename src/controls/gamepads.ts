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
export function controlFor(id: string) {
  if (id[4] !== 'a') return id
  const axis = Number(id.slice(5, -1))
  if (id.startsWith('pad:') && axis < 4) return axis < 2 ? 'left' : 'right'
  return id.slice(0, -1)
}

/** Per-pad state shared by the SDK sampler and the Studio device router.
 * A held control must return to neutral after connection or reassignment. */
export class PadConnection {
  readonly name: string
  readonly channels: string[]
  readonly blocked = new Set<string>()
  constructor(pad: PadSnapshot, public held: Map<string, number>) {
    this.name = pad.id
    this.channels = padChannels(pad.mapping === 'standard', pad.buttons.length, pad.axes.length)
    this.rearm()
  }
  rearm(select?: (source: string) => boolean) {
    for (const id of this.held.keys()) if (!select || select(id)) this.blocked.add(controlFor(id))
  }
  update(values: Map<string, number>) {
    this.held = values
    if (!this.blocked.size) return
    const held = new Set([...values.keys()].map(controlFor))
    for (const control of this.blocked) if (!held.has(control)) this.blocked.delete(control)
  }
}

/** Supply one snapshot per frame. The host owns polling and dispatch. */
export class GamepadSampler {
  private readonly seen = new Map<number, PadConnection>()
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
    for (const connection of this.seen.values()) connection.rearm(select)
  }

  /** Preview displays physical readings without dispatch, even on exit while
   * controls are held. The dead zone is a fraction of full stick travel. */
  sample(pads: readonly (PadSnapshot | null)[], { deadZone = 0, preview = false }:
    { deadZone?: number; preview?: boolean } = {}): GamepadFrame {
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
        connection = new PadConnection(pad, values)
        this.seen.set(pad.index, connection)
      } else connection.update(values)
      if (preview) connection.rearm()
      const { blocked } = connection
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
