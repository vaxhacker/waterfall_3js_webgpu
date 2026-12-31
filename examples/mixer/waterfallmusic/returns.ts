import {
  checkedSends,
  directOutputs,
  mixerBuses,
  mixKey,
  noReturns,
  reachesChannel,
  type Bus,
  type ReturnOutput,
  type ReturnSends,
  type SendModes,
  type StripFeeds,
  type StripReturns,
  type Submix,
} from '@waterfallsim/studio/scene/mixer'
import type { ChannelId } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { returnSendTop } from '@waterfallsim/studio/scene/return-loop'
import { channelName, channelNumbers } from '@waterfallmusic/sdk/sequence'

export const returnIds = ['A', 'B', 'C', 'D'] as const
export type ReturnId = (typeof returnIds)[number]
/** Studio has settings for two returns. C and D borrow a spare audio strip,
 * with its effects, pan, level and meter, so they add no settings. */
export const studioReturns = { A: 'TapeA', B: 'TapeB' } as const
export type StudioReturnId = keyof typeof studioReturns
export type LentId = Exclude<ReturnId, StudioReturnId>
export const isStudioReturn = (id: ReturnId): id is StudioReturnId => Object.hasOwn(studioReturns, id)
export const isReturnId = (id: string): id is ReturnId => returnIds.some(letter => letter === id)

/** Levels in dB by sender. A strip without an entry is closed. A return without
 * one has its send switched off, and an entry of −60 is switched on but closed. */
type Sends = Readonly<Partial<Record<Bus | ReturnId, number>>>
/** `to` is there when the return does not play into Main. */
export type LentReturn = Readonly<{ strip: Bus; mode: 'pre' | 'post'; to?: ReturnOutput; sends: Sends }>
/** What A or B holds beyond the settings of the scene: a name, an output and
 * the sends of returns. Null once it has been removed. */
export type StudioLane = Readonly<{ name?: string; to?: ReturnOutput; sends?: Sends }>
/** A song without this has plain A and B. */
export type ReturnLanes = Readonly<
  Partial<Record<StudioReturnId, StudioLane | null> & Record<LentId, LentReturn>>
>
export const plainReturns: ReturnLanes = Object.freeze({})

/** Where all sends to a return start: ahead of pan, mute and level, or after them. */
export type ReturnMode = LentReturn['mode']
/** The modes of A and B. C and D keep theirs in their lane. */
export type StudioModes = Readonly<Record<(typeof studioReturns)[StudioReturnId], ReturnMode>>
export const postSends: StudioModes = Object.freeze({ TapeA: 'post', TapeB: 'post' })
/** The mixer knows one more mode, which WaterfallSim uses. A song has only these two. */
export function readStudioModes(value: unknown): StudioModes {
  const { TapeA, TapeB } = checkedSends(value as SendModes)
  if (TapeA === 'legacy' || TapeB === 'legacy') throw TypeError('Invalid A/B send modes')
  return Object.freeze({ TapeA, TapeB })
}

// The first strips belong to tracks. WF-33 plays its own strip, and PAN•FORD
// has its own way around the master. Take the last strip first.
export const spareStrips: readonly Bus[] = mixerBuses
  .slice(channelNumbers.length)
  .map(bus => bus.id)
  .filter(id => id !== 'Wf33' && id !== 'PanFord')
  .reverse()

const slots: readonly Bus[] = mixerBuses.map(bus => bus.id)

/** Strips have the range and steps of a send to A or B. A return stops at 0 dB,
 * where its own feedback cannot grow without an effect that adds level. */
export function checkedSend(db: number, from?: Bus | ReturnId) {
  const top = from && isReturnId(from) ? returnSendTop : 6
  const level = Math.round(db * 10) / 10
  if (typeof db !== 'number' || !(db >= -60 && db <= top) || Math.abs(db - level) > 1e-6)
    throw RangeError(`Expected a send level from -60 to ${top} dB in steps of 0.1`)
  return level
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
/** All of `needed`, and nothing beyond them but `optional`. */
function shaped(value: unknown, needed: readonly string[], optional: readonly string[]) {
  return (
    isRecord(value) &&
    needed.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => needed.includes(key) || optional.includes(key))
  )
}

/** Closed sends drop out and strips come in mixer order, so equal returns save the same bytes. */
export function readReturns(value: unknown): ReturnLanes {
  if (!isRecord(value)) throw TypeError('Invalid returns')
  if (Object.keys(value).some(id => !isReturnId(id))) throw TypeError('Expected returns A to D')
  const input = value as ReturnLanes
  const strips = (['C', 'D'] as const).flatMap(id => (input[id]?.strip ? [input[id].strip] : []))
  if (new Set(strips).size !== strips.length) throw TypeError('Two returns share a strip')
  const here = (id: ReturnId) => (isStudioReturn(id) ? input[id] !== null : !!input[id])
  const isStrip = (id: string) => slots.includes(id as Bus) && !strips.includes(id as Bus)

  function readSends(id: ReturnId, sends: Sends) {
    const levels = [...slots, ...returnIds]
      .filter(from => Object.hasOwn(sends, from))
      .map(from => [from, checkedSend(sends[from]!, from)] as const)
      .filter(([from, db]) => isReturnId(from) || db > -60)
    const known = (from: string) => (isReturnId(from) ? here(from) : !isStudioReturn(id) && isStrip(from))
    if (!Object.keys(sends).every(known)) throw TypeError('Invalid send to return ' + id)
    return Object.freeze(Object.fromEntries(levels)) as Sends
  }

  const lanes = returnIds.flatMap((id): [ReturnId, StudioLane | LentReturn | null][] => {
    if (!Object.hasOwn(input, id)) return []
    const lane = input[id]
    if (isStudioReturn(id) && lane === null) return [[id, null]]
    const valid = isStudioReturn(id)
      ? shaped(lane, [], ['name', 'to', 'sends'])
      : shaped(lane, ['strip', 'mode', 'sends'], ['to'])
    if (!valid || !lane) throw TypeError('Invalid return ' + id)
    const { to, sends = {} } = lane
    if (!isRecord(sends) || (to !== undefined && to !== 'sends' && !isStrip(to)))
      throw TypeError('Invalid return ' + id)
    const route = to === undefined ? {} : { to }
    const levels = readSends(id, sends)
    if ('strip' in lane) {
      const { strip, mode } = lane
      if (!spareStrips.includes(strip) || (mode !== 'pre' && mode !== 'post'))
        throw TypeError('Invalid return ' + id)
      return [[id, Object.freeze({ strip, mode, ...route, sends: levels })]]
    }
    const name = channelName((lane as StudioLane).name ?? '')
    const own = {
      ...(name ? { name } : {}),
      ...route,
      ...(Object.keys(levels).length ? { sends: levels } : {}),
    }
    // Plain A and B stay out of the song.
    return Object.keys(own).length ? [[id, Object.freeze(own)]] : []
  })
  return lanes.length ? Object.freeze(Object.fromEntries(lanes)) : plainReturns
}

/** The returns in this song, in order. */
export const openReturns = (lanes: ReturnLanes): ReturnId[] =>
  returnIds.filter(id => (isStudioReturn(id) ? lanes[id] !== null : lanes[id]))

/** The return that borrows this strip. */
export const returnOn = (lanes: ReturnLanes, strip: Bus): LentId | undefined =>
  (['C', 'D'] as const).find(id => lanes[id]?.strip === strip)

/** The mixer channel with the effects, pan, level and meter of a return. */
export function returnChannelOf(lanes: ReturnLanes, id: ReturnId): ChannelId | undefined {
  return isStudioReturn(id) ? (lanes[id] === null ? undefined : studioReturns[id]) : lanes[id]?.strip
}

/** Change what one sender gives to several returns. For a strip −60 closes the
 * send. Without a level the send of a return is switched off. The levels that
 * strips send to A and B are settings of the scene and not part of this. */
export function withSends(
  lanes: ReturnLanes,
  from: Bus | ReturnId,
  levels: Partial<Record<ReturnId, number | undefined>>,
) {
  const next: Record<string, unknown> = { ...lanes }
  for (const id of Object.keys(levels) as ReturnId[]) {
    if (lanes[id] === null || (!isStudioReturn(id) && !lanes[id])) continue
    const { [from]: _, ...sends } = lanes[id]?.sends ?? {}
    next[id] = { ...lanes[id], sends: levels[id] === undefined ? sends : { ...sends, [from]: levels[id] } }
  }
  return readReturns(next)
}

/** The levels that one sender has here, by return. */
export function sendsFrom(lanes: ReturnLanes, from: Bus | ReturnId): Partial<Record<ReturnId, number>> {
  return Object.fromEntries(
    returnIds.flatMap(id => {
      const db = lanes[id]?.sends?.[from]
      return db === undefined ? [] : [[id, db]]
    }),
  )
}

/** The routing that live playback and export hand to the shared mixer. */
export function returnGraph(lanes: ReturnLanes): StripReturns {
  if (lanes === plainReturns) return noReturns
  const entries = openReturns(lanes).flatMap((id): [ChannelId, ReturnSends][] => {
    const { to, sends = {} } = lanes[id] ?? {}
    const levels = Object.fromEntries(
      (Object.entries(sends) as [Bus | ReturnId, number][])
        .filter(([, db]) => db > -60)
        .map(([from, db]) => [isReturnId(from) ? returnChannelOf(lanes, from)! : from, db]),
    )
    const route = to === undefined ? {} : { to }
    if (isStudioReturn(id))
      return to || Object.keys(levels).length ? [[studioReturns[id], { levels, ...route }]] : []
    const { strip, mode } = lanes[id]!
    return [[strip, { mode, levels, ...route }]]
  })
  // No entry means the usual Studio return, even on an otherwise empty mixer.
  for (const id of ['A', 'B'] as const)
    if (lanes[id] === null) entries.push([studioReturns[id], { removed: true, levels: {} }])
  return entries.length ? Object.fromEntries(entries) : noReturns
}

/** What a strip or a return sends to a return, in dB. Strips keep their levels
 * for A and B among the settings, and those for C and D in the lane. */
export function sendLevel(lanes: ReturnLanes, settings: Settings, from: Bus | ReturnId, to: ReturnId) {
  return isStudioReturn(to) && !isReturnId(from)
    ? settings[mixKey(from, studioReturns[to])]
    : (lanes[to]?.sends?.[from] ?? -60)
}

/** Can sound get from one channel to another, through strips, sends and the
 * outputs of returns? What a return sends on does not count. */
export function canReach(
  from: ChannelId,
  to: ChannelId,
  {
    lanes,
    paths,
    feeds,
    settings,
  }: { lanes: ReturnLanes; paths: Submix; feeds: StripFeeds; settings: Settings },
) {
  const graph = returnGraph(lanes)
  const open = (bus: Bus) =>
    openReturns(lanes)
      .filter(id => sendLevel(lanes, settings, bus, id) > -60)
      .map(id => returnChannelOf(lanes, id)!)
  return reachesChannel(from, to, id => directOutputs(id, paths, feeds, graph, open))
}
