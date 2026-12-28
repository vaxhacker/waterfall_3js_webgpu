import { controlOwner } from './control-owner'
import { advanceEnvelope, type EnvelopeState, type Follower } from './route-envelope'
import type { Settings, Parameter } from './settings'

type Response = EnvelopeState & { identity: WeakRef<object> | undefined; lane: number; input: number; value: number }
type Bank = Map<Parameter, Response>

// One runtime per playback owner. Temporary frames share it, saved settings
// and the two decks never share mutable state. No banks for bypassed scenes.
const banks = new WeakMap<Settings, Bank>()

export function followRoute(base: Settings, key: Parameter, response: Follower, signal: number,
  depth: number, identity: object | undefined, time: number, interval: number) {
  const owner = controlOwner(base)
  let bank = banks.get(owner)
  if (!bank) {
    bank = new Map()
    banks.set(owner, bank)
  }
  const lane = base.chainLanes[key] ?? 0
  let state = bank.get(key)
  // A live detector includes signed depth. Follow magnitude, then put
  // depth back exactly once so editing polarity doesn't create a tail.
  const input = depth && Number.isFinite(signal) ? Math.abs(signal / depth) : 0
  // Engage at the current level. A draw can lead the last control tick by
  // a fraction of a step. Re-reading that tick must never rewind a tail.
  const changed = identity ? state?.identity?.deref() !== identity : !!state?.identity
  if (!state || changed || state.lane !== lane || time < state.time - interval - 1e-10) {
    // An undo entry can outlive the capture device.
    state = { identity: identity && new WeakRef(identity), lane, input, level: input, time, lastRise: time, value: base[key] }
    bank.set(key, state)
  } else if (time > state.time) {
    state.input = input
    advanceEnvelope(state, response, input, time)
  }
  return state.level * depth
}

/** Record the final slider, including other lanes, macros and manual holds. */
export function publishFollowers(base: Settings, frame: Settings) {
  const bank = banks.get(controlOwner(base))
  if (bank) for (const [key, state] of bank) state.value = frame[key]
}

/** Meter reads never sample a detector or advance a clock. */
export function followerReading(base: Settings, key: Parameter): Readonly<Pick<Response, 'time' | 'input' | 'level' | 'value'>> | undefined {
  return banks.get(controlOwner(base))?.get(key)
}

/** Keep a tail through a live edit, only while the same connection survives. */
export function retuneFollowers(base: Settings, next: Settings) {
  const old = banks.get(controlOwner(base))
  if (!old) return
  const bank: Bank = new Map()
  for (const [key, state] of old) {
    if (next.chainFollowers[key]?.enabled && ((next.routes[key] ?? 0) & 16) &&
        (next.chainLanes[key] ?? 0) === state.lane) bank.set(key, { ...state })
  }
  if (bank.size) banks.set(next, bank)
}
