/** Pre and post address a PX track. Channel addresses the combined strip after its MIDI effects. */
export type TapStage = 'pre' | 'post' | 'channel' | 'channel-pre'
export interface MidiFeed {
  source: number
  stage: TapStage
  onStrip?: true
}
/** Paired edges in seconds from the beginning of the current pattern. */
export interface TapNote {
  releaseVelocity?: number
  start: number
  end: number
  note: number
  velocity: number
}
/** Monitored notes enter ahead of every device, even when PX moves. */
export const rollInput = '@input'
/** One note of a piano roll. `late` is there when it was a delayed step that sounds
 * past the end of its pattern. It counts the turns of the roll before the first one
 * with this note, because by then its step has not played yet. */
export interface TakeNote {
  releaseVelocity?: number
  bend?: number
  pressure?: number
  timbre?: number
  curves?: Partial<Record<'bend' | 'pressure' | 'timbre', number[]>>
  at: number
  length: number
  note: number
  velocity: number
  late?: number
  /** Source of a note printed into a legacy take. */
  source?: string
}
/** The notes a track has of its own, from the piano roll. They repeat after `length`.
 * Times are straight sixteenths. */
export interface MidiTake {
  length: number
  notes: TakeNote[]
  active: boolean
  /** A device adds its notes here. Older active takes replaced the track input. */
  position?: { after: number; rank?: number; bypass?: boolean }
  /** Free-running sources copied into a legacy take on its first edit. */
  captured?: string[]
}
export interface TrackRouting {
  /** Post-device MIDI to another channel before its instrument. */
  to?: number
  feed?: MidiFeed
  take?: MidiTake
}

function fields(value: unknown, keys: string[], optional = false) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) return false
  const own = Reflect.ownKeys(value)
  return (
    (optional || own.length === keys.length) &&
    own.every(key => typeof key === 'string' && keys.includes(key))
  )
}

function list(values: unknown, limit: number) {
  if (!Array.isArray(values) || values.length > limit) return false
  // Sparse arrays would silently skip a track or note during map.
  if (Reflect.ownKeys(values).length !== values.length + 1) return false
  for (let i = 0; i < values.length; i++) if (!Object.hasOwn(values, i)) return false
  return true
}

function integer(value: number, min: number, max: number) {
  return Number.isInteger(value) && value >= min && value <= max
}

function readFeed(feed: MidiFeed, count: number): MidiFeed {
  if (!fields(feed, ['source', 'stage', ...(feed?.onStrip === true ? ['onStrip'] : [])]))
    throw TypeError('Invalid MIDI input')
  const { source, stage } = feed
  if (!integer(source, 1, count)) throw RangeError('Unknown MIDI source')
  if (stage !== 'pre' && stage !== 'post' && stage !== 'channel' && stage !== 'channel-pre')
    throw RangeError('Unknown MIDI tap')
  return { source, stage, ...(feed.onStrip ? { onStrip: true } : {}) }
}

/** The most notes one track can hold, 256 in each of 16 bars. All 16 tracks full, with the
 * points below, fit in a song file. `songByteLimit` in documents.ts has the sum, so
 * count again there before raising one of them. */
export const mostNotes = 16 * 256
/** The most points in all curves of one track, and in one curve. */
export const mostPoints = 16384
export const mostCurve = 1025
/** The latest first turn of a note. Sixteen tracks that listen to each other and
 * delay by the most, 626 ms each, are late by 200 of the shortest bars, 50 ms. */
export const latestTurn = 256

function readTake(take: MidiTake): MidiTake {
  if (!fields(take, ['length', 'notes', 'active', 'captured', 'position'], true))
    throw TypeError('Invalid track notes')
  const { length, notes, active, captured, position } = take
  if (
    Object.hasOwn(take, 'position') &&
    (!position ||
      !fields(position, ['after', 'rank', 'bypass'], true) ||
      !integer(position.after, 0, 1024) ||
      (Object.hasOwn(position, 'rank') && !integer(position.rank!, 0, 1024)) ||
      (Object.hasOwn(position, 'bypass') && typeof position.bypass !== 'boolean') ||
      Object.hasOwn(take, 'captured'))
  )
    throw TypeError('Invalid piano roll position')
  if (
    Object.hasOwn(take, 'captured') &&
    (!captured ||
      !list(captured, 64) ||
      new Set(captured).size !== captured.length ||
      !captured.every(id => typeof id === 'string' && /^[a-z][a-z0-9]{0,63}$/.test(id)))
  )
    throw TypeError('Invalid captured MIDI sources')
  // A cycle can span 16 bars of 24 steps each.
  if (!integer(length, 1, 24 * 16)) throw RangeError('Invalid length of the track notes')
  if (typeof active !== 'boolean') throw TypeError('Invalid switch of the track notes')
  if (!list(notes, mostNotes)) throw RangeError(`A track holds up to ${mostNotes} notes`)
  // Keep rich expression bounded, even when sixteen rolls play together.
  let points = 0
  const axes = ['bend', 'pressure', 'timbre'] as const
  const valid = (axis: string, n: number) =>
    Number.isFinite(n) && (axis === 'bend' ? Math.abs(n) <= 128 : n >= 0 && n <= 127)
  const copy = notes.map(hit => {
    const delayed = !!hit && Object.hasOwn(hit, 'late')
    if (
      !fields(
        hit,
        ['at', 'length', 'note', 'velocity', 'late', 'source', 'releaseVelocity', ...axes, 'curves'],
        true,
      )
    )
      throw TypeError('Invalid track note')
    const { at, length: duration, note, velocity, late } = hit
    if (
      Object.hasOwn(hit, 'source') &&
      (position || (hit.source !== rollInput && (!hit.source || !captured?.includes(hit.source))))
    )
      throw TypeError('Invalid roll note source')
    if (Object.hasOwn(hit, 'releaseVelocity') && !integer(hit.releaseVelocity!, 0, 127))
      throw RangeError('Invalid release velocity')
    for (const axis of axes)
      if (Object.hasOwn(hit, axis) && !valid(axis, hit[axis]!)) throw RangeError('Invalid note expression')
    const curves: TakeNote['curves'] = {}
    if (Object.hasOwn(hit, 'curves')) {
      if (!fields(hit.curves, [...axes], true)) throw TypeError('Invalid expression curves')
      for (const axis of axes) {
        if (!Object.hasOwn(hit.curves!, axis)) continue
        const line = hit.curves![axis]!
        if (!list(line, mostCurve) || !line.length || !line.every(v => valid(axis, v)))
          throw RangeError('Invalid expression curve')
        points += line.length
        if (points > mostPoints) throw RangeError(`A roll holds up to ${mostPoints} expression points`)
        curves[axis] = [...line]
      }
    }
    if (delayed && !integer(late!, 1, latestTurn)) throw RangeError('Invalid first turn of a track note')
    if (!integer(note, 0, 127) || !integer(velocity, 1, 127))
      throw RangeError('Invalid MIDI note or velocity')
    // Allow a round-trip through seconds to miss the last edge by a few floating point units.
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(duration) ||
      at < 0 ||
      at >= length ||
      at + duration <= at ||
      at + duration > length + 4 * Number.EPSILON * length
    )
      throw RangeError('A note must start and end inside its loop')
    return { ...hit, length: Math.min(duration, length - at), ...(hit.curves && { curves }) }
  })
  return {
    length,
    notes: copy,
    active,
    ...(position && { position: { ...position } }),
    ...(captured && { captured: [...captured] }),
  }
}

/** A route that would play into itself. The path starts and ends at the same place. */
export class RoutingCycle extends RangeError {
  constructor(readonly path: readonly string[]) {
    super('MIDI routing cycle · ' + path.join(' → '))
  }
}

/** Check the complete candidate before publishing an edit. */
export function validateRouting(
  routes: readonly TrackRouting[],
  channels: readonly number[],
  layers: readonly (readonly number[])[] = [],
): TrackRouting[] {
  if (!Array.isArray(channels) || !channels.length || !list(channels, channels.length))
    throw TypeError('Invalid MIDI channel assignments')
  const count = channels.length
  if (!list(routes, count) || routes.length !== count) throw TypeError('Expected one MIDI route per track')

  const outputs = new Map<string, string[]>()
  function connect(from: string, to: string) {
    const targets = outputs.get(from)
    if (targets) targets.push(to)
    else outputs.set(from, [to])
  }
  const result = routes.map((route, index) => {
    if (!fields(route, ['feed', 'take', 'to'], true)) throw TypeError('Invalid MIDI track routing')
    const channel = channels[index]!
    if (!integer(channel, 1, count)) throw RangeError('Unknown MIDI channel')
    const track = 'Track ' + (index + 1)
    connect(track, 'Channel ' + channel)
    for (const layer of layers[index] ?? []) {
      if (!integer(layer, 1, count)) throw RangeError('Unknown MIDI channel')
      connect(track, 'Channel ' + layer)
    }
    const copy: TrackRouting = {}
    if (Object.hasOwn(route, 'to')) {
      if (!integer(route.to!, 1, count)) throw RangeError('Unknown MIDI destination')
      copy.to = route.to!
      connect('Channel ' + (index + 1), 'Channel ' + route.to)
    }
    if (Object.hasOwn(route, 'feed')) {
      const feed = readFeed(route.feed!, count)
      const fromChannel = feed.stage === 'channel' || feed.stage === 'channel-pre'
      if (feed.onStrip) connect(track, 'Channel ' + (index + 1))
      connect((fromChannel ? 'Channel ' : 'Track ') + feed.source, track)
      copy.feed = feed
    }
    if (Object.hasOwn(route, 'take')) copy.take = readTake(route.take!)
    return copy
  })

  const done = new Set<string>()
  const path: string[] = []
  function visit(node: string) {
    if (done.has(node)) return
    const start = path.indexOf(node)
    if (start !== -1) throw new RoutingCycle([...path.slice(start), node])
    path.push(node)
    for (const next of outputs.get(node) ?? []) visit(next)
    path.pop()
    done.add(node)
  }
  for (const node of outputs.keys()) visit(node)
  return result
}
