import { devices, ownerRole, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import { studioModulator, studioModulators } from '@waterfallmusic/sdk/studio-routes'
import type { MusicProject } from '@waterfallmusic/sdk/project'

export interface Placement {
  readonly id: number
  readonly key: string
  readonly track: number
  /** Studio modulators have no power switch in their patch. */
  readonly off?: true
}

export interface DeviceList {
  readonly next: number
  readonly placed: readonly Placement[]
}

export const rackKey = (id: string) => `constellation:${id}`

// These sat on a track as pattern instruments before they had a channel. A song
// from then still opens with its patterns. No new one is placed this way.
const formerPatterns = new Set([
  'floodbell',
  'eightings',
  'foldwater',
  'facets',
  'mouthriver',
  'confluence',
  'ripplewell',
  'watershed',
  'rainradarbox',
  'junglegymbox',
  'notemotelbox',
  'glaciermill',
])

// Only devices without an existing channel field need a saved identity.
const models = new Map(
  Object.entries(devices)
    .filter(([id]) => ownerRole(id) || formerPatterns.has(id))
    .map(([id, { kind }]) => [rackKey(id), { id, kind }]),
)

function kindOf(row: Placement) {
  return models.get(row.key)?.kind ?? 'modulator'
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

/** Validate against the file's actual layout, before any legacy track repair. */
export function readDevices(value: unknown, tracks: readonly number[], rack: Rack): DeviceList {
  if (!record(value, ['next', 'placed'])) throw TypeError('Invalid device list.')
  const { next, placed } = value
  if (
    !positive(next) ||
    !Array.isArray(placed) ||
    !placed.length ||
    placed.length > models.size + studioModulators.length
  )
    throw TypeError('Invalid device list.')
  const ids = new Set<number>()
  const keys = new Set<string>()
  const rows: Placement[] = []
  for (const item of placed) {
    const fields = ['id', 'key', 'track']
    if (!record(item, fields) && !record(item, [...fields, 'off']))
      throw TypeError('Invalid device placement.')
    const { id, key, track, off } = item
    if (typeof key !== 'string') throw TypeError('Invalid device model.')
    const model = models.get(key)
    const studio = studioModulator(key)
    if (
      !positive(id) ||
      id >= next ||
      ids.has(id) ||
      (!studio && (!model || !placeable(rack, model.id))) ||
      (Object.hasOwn(item, 'off') && (!studio || off !== true)) ||
      keys.has(key) ||
      typeof track !== 'number' ||
      !tracks.includes(track)
    )
      throw TypeError('Invalid device placement.')
    ids.add(id)
    keys.add(key)
    rows.push(Object.freeze({ id, key, track, ...(off === true && { off: true as const }) }))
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
  get saved() {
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

  restore(list?: DeviceList) {
    this.state = list ? readDevices(list, this.project.tracks.midi, this.project.constellation) : empty
    this.visit = ++session
    this.local.clear()
    this.change()
  }

  private write(placed: readonly Placement[], next = this.state.next) {
    this.state = placed.length
      ? readDevices({ next, placed }, this.project.tracks.midi, this.project.constellation)
      : Object.freeze({ next, placed: empty.placed })
    this.change()
  }

  /** Replacing the entire rack can remove a patch along with its device, or
   * give a former pattern instrument a channel. */
  retain(rack: Rack) {
    const keep = this.placed.filter(({ key }) => {
      const model = models.get(key)
      return !model || placeable(rack, model.id)
    })
    if (keep.length !== this.placed.length) this.write(keep)
  }

  place(key: string, track: number, enable?: () => void) {
    const previous = this.find(key)
    const { next } = this.state
    if (!previous) {
      if (next === Number.MAX_SAFE_INTEGER) throw RangeError('No device numbers left.')
      enable?.()
    }
    const row = previous ? { ...previous, track } : { id: next, key, track }
    this.write([...this.placed.filter(d => d.key !== key), row], previous ? next : next + 1)
  }

  bypass(row: Placement, off: boolean) {
    if (!studioModulator(row.key)) throw RangeError('Use the device power switch.')
    this.write(
      this.placed.map(d => {
        if (d.id !== row.id) return d
        const { id, key, track } = d
        return { id, key, track, ...(off && { off: true as const }) }
      }),
    )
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
    const index = this.placed.findIndex(d => d.id === placement.id && d.track === placement.track)
    const row = this.placed[index]
    if (!row || row.key !== placement.key) throw RangeError('No such placement')
    this.write(this.placed.toSpliced(index, 1))
    return () => {
      const model = models.get(row.key)
      if (this.find(row.key) || (model && !placeable(this.project.constellation, model.id))) return false
      this.write(this.placed.toSpliced(index, 0, row))
      return true
    }
  }
}
