/**
 * How loud a sound comes in. A window that switches an instrument on, or gives
 * it one of its ready-made sounds, asks here, so it sits right with what
 * already plays. Scenes, tours and links bring their own levels and never do.
 *
 * `arrival-levels.json` says how loud each sound is by itself at full level.
 * `npm run sound-levels` measures it again.
 */
import measured from './arrival-levels.json'
import { automated } from './macros'
import { busGain, mixerBuses, mixKey, type Strip } from './mixer'
import type { Parameter, Settings } from './settings'

export type Source = (typeof mixerBuses)[number]['sources'][number]
const levels: Partial<Record<Source, Readonly<Record<string, number>>>> = measured

/** This much under all that plays, in LU: where the scenes have their leading instruments. */
const under = 5
/** Alone it comes in at the lower one. However much plays, never above the other. */
const quietest = -29, loudest = -25
/** The meter hears a deep sine louder than an ear does. The scenes have this one higher as well. */
const lift: Partial<Record<Source, number>> = { audioPanFord: 6 }
/** The quietest sounds would need all of the fader. This leaves some to turn up. */
const top = 80

const power = (loudness: number) => 10 ** (loudness / 10)
const loudness = (sum: number) => 10 * Math.log10(sum)
/** At full level. A sound that somebody changed is taken for the usual one. */
const full = (key: Source, sound = '') => levels[key]?.[sound] ?? levels[key]?.['']

/** All that plays without this instrument, in LUFS. Solo is only for listening closer. */
export function playing(s: Settings, without?: Source) {
  let sum = 0
  for (const { id, sources } of mixerBuses) {
    if (s[mixKey(id, 'Mute')] >= .5) continue
    const fader = busGain(s[mixKey(id, 'Dry')]) ** 2
    for (const key of sources) {
      const most = key === without ? undefined : full(key)
      if (most !== undefined) sum += fader * power(most) * (s[key] / 100) ** 2
    }
  }
  return loudness(sum)
}

/** The level at which this sound sits right with the others. */
export function arrival(s: Settings, key: Source, sound = '') {
  const known = levels[key], strip = mixerBuses.find(({ sources }) => (sources as readonly Source[]).includes(key))
  if (!known || !strip) return 50
  // Without a name it could be the loudest of them. A strip that is turned up must not add to it.
  const most = ((sound && known[sound]) || Math.max(...Object.values(known))) + Math.max(0, s[mixKey(strip.id, 'Dry')])
  const rest = playing(s, key)
  const target = Math.min(loudest, Math.max(quietest, rest - under)) + (lift[key] ?? 0)
  const ideal = 100 * 10 ** ((target - most) / 20)
  // In a full mix, rounding down can bury the new part 14 LU below
  // the others. Round the same target up by at most one fader step.
  const nearest = Math.round(ideal)
  const level = most + 20 * Math.log10(nearest / 100) <= rest - 14 ? Math.ceil(ideal) : nearest
  return Math.min(top, Math.max(1, level))
}

// A visit can outlive its window and move to either A/B side. An equal
// number on the other deck might be an authored level, never an automatic one.
type Switch = { level: number; muted: boolean }
class Levels {
  readonly switches = new Map<Parameter, Switch>()
  readonly given = new Map<Source, Set<number>>()
  readonly taken = new Map<Source, number>()
  readonly parked = new WeakMap<Settings, Map<Strip, Partial<Settings>>>()
  parkedAt: Settings | undefined
  coming: Source | undefined
}
const visits = new WeakMap<object, Levels>()
const preview = {}

function historyFor(owner: object) {
  let history = visits.get(owner)
  if (!history) {
    history = new Levels()
    visits.set(owner, history)
  }
  return history
}

// An instrument switch can mute a modulated level. Keep that fact tied to
// the same visit as the parked strip, even across Undo and a closed window.
export function setSavedSwitch(owner: object, key: Parameter, state: Switch | undefined) {
  if (state) historyFor(owner).switches.set(key, state)
  else visits.get(owner)?.switches.delete(key)
}
export const savedSwitch = (owner: object, key: Parameter) => visits.get(owner)?.switches.get(key)

/** Mixer, standalone channels and inline strips share explicit power
 * changes for this visit only. Two visits can reuse the exact same frame.
 * A normal level edit that happens to reach zero never parks a source. */
export function sourcePower(base: Settings, strip: Strip, enabled: boolean, owner: object = preview): Partial<Settings> {
  const history = historyFor(owner)
  const { parked } = history
  const { sources } = strip
  if (enabled) return parked.get(base)?.get(strip) ?? arrive(base, sources[0], '', {}, true, owner)
  if (sources.some(key => base[key] > 0)) {
    const bank = parked.get(base) ?? new Map<Strip, Partial<Settings>>()
    bank.set(strip, Object.fromEntries(sources.map(key => [key, base[key]])))
    parked.set(base, bank)
    if (owner !== preview) history.parkedAt = base
  }
  return Object.fromEntries(sources.map(key => [key, 0]))
}

/** Follow immutable edits even when a linked window skips drawing them.
 * A level raised by another editor ends the power-off interval. */
export function copyParkedLevels(before: Settings | undefined, after: Settings, owner: object = preview) {
  const parked = visits.get(owner)?.parked
  if (!before || !parked || parked.has(after)) return
  const bank = parked.get(before)
  if (!bank) return
  const quiet = new Map<Strip, Partial<Settings>>()
  for (const [strip, levels] of bank) {
    if (!strip.sources.some(key => after[key] > 0)) quiet.set(strip, levels)
  }
  if (quiet.size) parked.set(after, quiet)
}

// A strip or its entire rack can be unmounted for many edits. Keep the
// quiet frame with its visit until the last parked strip is sounding again.
// Standalone previews lack a visit and use their own explicit frame pair.
export function followParkedLevels(owner: object, frame: Settings) {
  const history = visits.get(owner)
  if (!history) return
  for (const key of history.switches.keys()) if (frame[key]) history.switches.delete(key)
  if (!history.parkedAt || history.parkedAt === frame) return
  copyParkedLevels(history.parkedAt, frame, owner)
  history.parkedAt = history.parked.has(frame) ? frame : undefined
}

/** Undo can rebuild the same loaded scene under a new token. */
export function carryArrivals(before: object, after: object) {
  const history = visits.get(before)
  if (history) visits.set(after, history)
}

/** Silent until somebody turns it up. An LFO or a hand on its level decides for itself. */
export const silent = (s: Settings, key: Source) => !s[key] && !automated(s, key)

/** A ready-made sound, with its level if the instrument was silent or still has
 * the one it came in with. A level that a scene or a hand has set stays. */
export function arrive(s: Settings, key: Source, sound: string, patch: Partial<Settings>, wake = silent(s, key), owner: object = preview): Partial<Settings> {
  const history = historyFor(owner)
  const { given, taken } = history
  if (!wake && (automated(s, key) || !given.get(key)?.has(s[key]) || taken.get(key) === s[key])) return patch
  const level = arrival(s, key, sound)
  given.set(key, (given.get(key) ?? new Set()).add(level))
  taken.delete(key)
  history.coming = key
  return { ...patch, [key]: level }
}
/** An edit that sets one of these levels to something else makes it that hand's own. */
export function levelsTaken(patch: Partial<Settings>, owner: object = preview) {
  const history = visits.get(owner)
  if (!history) return
  for (const key of history.given.keys()) {
    const level = patch[key]
    if (level !== undefined && key !== history.coming) history.taken.set(key, level)
  }
  history.coming = undefined
}

/** A standalone preview has no scene token to retire. */
export const forgetArrivals = () => visits.delete(preview)
