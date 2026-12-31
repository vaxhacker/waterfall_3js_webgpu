import { mixerBuses, noReturns, type Bus, type StripReturns } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'

export const returnIds = ['A', 'B', 'C', 'D'] as const
export type ReturnId = (typeof returnIds)[number]
/** Studio has settings for two returns. C and D borrow a spare audio strip,
 * with its effects, pan, level and meter, so they add no settings. */
export const studioReturns = { A: 'TapeA', B: 'TapeB' } as const
export type StudioReturnId = keyof typeof studioReturns
export type LentId = Exclude<ReturnId, StudioReturnId>
export const isStudioReturn = (id: ReturnId): id is StudioReturnId => Object.hasOwn(studioReturns, id)

/** Levels are in dB for the strips that send. A strip without an entry is closed. */
export type LentReturn = Readonly<{
  strip: Bus
  mode: 'pre' | 'post'
  sends: Readonly<Partial<Record<Bus, number>>>
}>
export type LentReturns = Readonly<Partial<Record<LentId, LentReturn>>>
export const noneLent: LentReturns = Object.freeze({})

// The first strips belong to tracks. WF-33 plays its own strip, and PAN•FORD
// has its own way around the master. Take the last strip first.
export const spareStrips: readonly Bus[] = mixerBuses
  .slice(channelNumbers.length)
  .map(bus => bus.id)
  .filter(id => id !== 'Wf33' && id !== 'PanFord')
  .reverse()

const slots: readonly Bus[] = mixerBuses.map(bus => bus.id)

/** The same range and steps as a send to A or B. */
export function checkedSend(db: number) {
  const level = Math.round(db * 10) / 10
  if (typeof db !== 'number' || !(db >= -60 && db <= 6) || Math.abs(db - level) > 1e-6)
    throw RangeError('Expected a send level from -60 to 6 dB in steps of 0.1')
  return level
}

const exactly = (value: unknown, keys: readonly string[]) =>
  !!value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key))

/** Closed sends drop out and strips come in mixer order, so equal returns save the same bytes. */
export function readReturns(value: unknown): LentReturns {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Invalid returns')
  const input = value as LentReturns
  const ids = returnIds.filter((id): id is LentId => !isStudioReturn(id) && Object.hasOwn(input, id))
  if (ids.length !== Object.keys(input).length) throw TypeError('Expected return C or D')
  const strips = ids.map(id => input[id]?.strip)
  if (new Set(strips).size !== strips.length) throw TypeError('Two returns share a strip')
  const lent = ids.map(id => {
    const { strip, mode, sends } = input[id] ?? ({} as Partial<LentReturn>)
    if (
      !exactly(input[id], ['strip', 'mode', 'sends']) ||
      !strip ||
      !spareStrips.includes(strip) ||
      (mode !== 'pre' && mode !== 'post') ||
      !sends ||
      typeof sends !== 'object' ||
      Object.keys(sends).some(from => !slots.includes(from as Bus) || strips.includes(from as Bus))
    )
      throw TypeError('Invalid return ' + id)
    const levels = slots
      .filter(from => Object.hasOwn(sends, from))
      .map(from => [from, checkedSend(sends[from]!)] as const)
      .filter(([, db]) => db > -60)
    return [id, Object.freeze({ strip, mode, sends: Object.freeze(Object.fromEntries(levels)) })] as const
  })
  return lent.length ? Object.freeze(Object.fromEntries(lent)) : noneLent
}

export function returnOn(lent: LentReturns, strip: Bus) {
  return (Object.keys(lent) as LentId[]).find(id => lent[id]!.strip === strip)
}

/** Change one strip's send to several returns. −60 closes it. */
export function withSends(lent: LentReturns, from: Bus, levels: Partial<Record<LentId, number>>) {
  const next = { ...lent }
  for (const id of Object.keys(levels) as LentId[]) {
    const lane = next[id]
    if (lane) next[id] = { ...lane, sends: { ...lane.sends, [from]: levels[id]! } }
  }
  return readReturns(next)
}

export function sendsFrom(lent: LentReturns, from: Bus): Partial<Record<LentId, number>> {
  const ids = (Object.keys(lent) as LentId[]).filter(id => lent[id]!.sends[from] !== undefined)
  return Object.fromEntries(ids.map(id => [id, lent[id]!.sends[from]!]))
}

/** The routing that live playback and export hand to the shared mixer. */
export function returnGraph(lent: LentReturns): StripReturns {
  const lanes = Object.values(lent)
  if (!lanes.length) return noReturns
  return Object.fromEntries(lanes.map(({ strip, mode, sends }) => [strip, { mode, levels: sends }]))
}
