// Which track each device of the Constellation rack is on, and in which order.
import { devices, ownerRole, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import type { MusicProject } from '@waterfallmusic/sdk/project'

export interface Placement {
  readonly id: number
  readonly key: string
  readonly track: number
}

export interface DeviceList {
  readonly next: number
  readonly placed: readonly Placement[]
}

export const rackKey = (id: string) => `constellation:${id}`

// Only devices without an existing channel field need a saved identity.
const models = new Map(
  Object.entries(devices)
    .filter(([id]) => ownerRole(id))
    .map(([id, { kind }]) => [rackKey(id), { id, kind }]),
)

function kindOf(row: Placement) {
  return models.get(row.key)?.kind
}

function record(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Reflect.ownKeys(value).length === keys.length &&
    keys.every(key => {
      const field = Object.getOwnPropertyDescriptor(value, key)
      return field?.enumerable && 'value' in field
    })
  )
}

/** A channel says where an instrument is, so a placement cannot say it too. */
const placeable = (rack: Rack, id: string) => !!rack[id] && !rack[id].channel

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n > 0

/** Every row has to name a track of this song and a device that is in its rack. */
export function readDevices(value: unknown, tracks: readonly number[], rack: Rack): DeviceList {
  if (!record(value, ['next', 'placed'])) throw TypeError('Invalid device list.')
  const { next, placed } = value
  if (!positive(next) || !Array.isArray(placed) || !placed.length || placed.length > models.size)
    throw TypeError('Invalid device list.')
  const ids = new Set<number>()
  const keys = new Set<string>()
  const rows: Placement[] = []
  for (const item of placed) {
    if (!record(item, ['id', 'key', 'track'])) throw TypeError('Invalid device placement.')
    const { id, key, track } = item
    if (typeof key !== 'string') throw TypeError('Invalid device model.')
    const model = models.get(key)
    if (
      !positive(id) ||
      id >= next ||
      ids.has(id) ||
      !model ||
      !placeable(rack, model.id) ||
      keys.has(key) ||
      typeof track !== 'number' ||
      !tracks.includes(track)
    )
      throw TypeError('Invalid device placement.')
    ids.add(id)
    keys.add(key)
    rows.push(Object.freeze({ id, key, track }))
  }
  return Object.freeze({ next, placed: Object.freeze(rows) })
}

let session = 0
const empty: DeviceList = Object.freeze({ next: 1, placed: Object.freeze([]) })

/** One ordered list per project. Empty lists keep the counter in memory only. */
export class DeviceOwners {
  private state = empty
  private visit = ++session
  private readonly local = new Map<string, number>()
  constructor(
    private readonly project: MusicProject,
    private readonly change: () => void,
  ) {}

  get placed() {
    return this.state.placed
  }
  get saved(): DeviceList | undefined {
    return this.placed.length ? this.state : undefined
  }
  find(key: string) {
    return this.placed.find(row => row.key === key)
  }
  on(track: number, kind: 'instrument' | 'modulator') {
    return this.placed.filter(d => d.track === track && kindOf(d) === kind)
  }
  channel(id: string) {
    return this.find(rackKey(id))?.track ?? 0
  }

  /** A number in one open song can also be in another. A preset selection
   * follows this instance across moves and undo, within the same visit. */
  programKey(id: number) {
    return `${this.visit}#${id}`
  }

  /** Negative ids distinguish the session-only devices from file identities. */
  sessionId(address: string) {
    const known = this.local.get(address)
    if (known !== undefined) return known
    const id = -1 - this.local.size
    this.local.set(address, id)
    return id
  }

  /** `continuing` keeps this visit, so windows and presets stay with their devices. */
  restore(list?: DeviceList, continuing = false) {
    const state = list ? readDevices(list, this.project.tracks.midi, this.project.constellation) : empty
    if (!continuing) {
      this.visit = ++session
      this.local.clear()
    }
    this.write(state.placed, state.next)
  }

  private write(placed: readonly Placement[], next = this.state.next) {
    this.state = Object.freeze({ next, placed: Object.freeze(placed) })
    this.change()
  }

  /** Replacing the entire rack can remove a patch along with its device, or
   * give it a channel of its own. */
  retain(rack: Rack) {
    const keep = this.placed.filter(({ key }) => placeable(rack, models.get(key)!.id))
    if (keep.length !== this.placed.length) this.write(keep)
  }

  place(key: string, track: number, enable?: () => void) {
    const model = models.get(key)
    if (!model || !this.project.tracks.midi.includes(track)) throw RangeError('Invalid device placement.')
    const previous = this.find(key)
    const { next } = this.state
    if (!previous) {
      if (next === Number.MAX_SAFE_INTEGER) throw RangeError('No device numbers left.')
      enable?.()
    }
    if (!this.project.constellation[model.id]) throw RangeError('Missing device patch.')
    const row = Object.freeze({ id: previous?.id ?? next, key, track })
    this.write([...this.placed.filter(d => d.key !== key), row], previous ? next : next + 1)
  }

  /** Reorder only the positions of peers, leaving other tracks in place. */
  move(row: Placement, index: number) {
    const same = (other: Placement) => other.track === row.track && kindOf(other) === kindOf(row)
    const peers = this.placed.filter(same)
    const from = peers.findIndex(d => d.id === row.id)
    if (from < 0 || !Number.isInteger(index) || !peers[index]) throw RangeError('No such place')
    peers.splice(index, 0, ...peers.splice(from, 1))
    let i = 0
    this.write(this.placed.map(d => (same(d) ? (peers[i++] ?? d) : d)))
  }

  take(placement: Placement) {
    const { placed } = this
    const index = placed.findIndex(d => d.id === placement.id && d.track === placement.track)
    const row = placed[index]
    if (!row || row.key !== placement.key) throw RangeError('No such placement')
    const visit = this.visit
    this.write(placed.toSpliced(index, 1))
    return () => {
      const model = models.get(row.key)!
      if (visit !== this.visit || this.find(row.key) || !this.project.tracks.midi.includes(row.track))
        return false
      if (!placeable(this.project.constellation, model.id)) return false
      this.write(this.placed.toSpliced(index, 0, row))
      return true
    }
  }
}
