/**
 * How loud a sound comes in. A window that switches an instrument on, or gives
 * it one of its ready-made sounds, asks here, so it sits right with what
 * already plays. Scenes, tours and links bring their own levels and never do.
 *
 * `arrival-levels.json` says how loud each sound is by itself at full level.
 * `npm run sound-levels` measures it again.
 */
import measured from './arrival-levels.json'
import { busGain, mixerBuses, mixKey } from './mixer'
import type { Settings } from './settings'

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
export function arrival(s: Settings, key: Source, sound?: string) {
  const most = full(key, sound)
  if (most === undefined) return 50
  const target = Math.min(loudest, Math.max(quietest, playing(s, key) - under)) + (lift[key] ?? 0)
  return Math.min(top, Math.max(1, Math.round(100 * 10 ** ((target - most) / 20))))
}

/** Levels that came from here and that nobody has touched since. */
const given = new Map<string, number>()
/** Silent until somebody turns it up. An LFO or a hand on its level decides for itself. */
export const silent = (s: Settings, key: Source) => !s[key] && !s.routes[key]

/** A ready-made sound, with its level if the instrument was silent or still has
 * the one it came in with. A level that a scene or a hand has set stays. */
export function arrive(s: Settings, key: Source, sound: string, patch: Partial<Settings>, wake = silent(s, key)): Partial<Settings> {
  if (!wake && (s.routes[key] || given.get(key) !== s[key])) return patch
  const level = arrival(s, key, sound)
  given.set(key, level)
  return { ...patch, [key]: level }
}
/** An edit that sets one of these levels to something else makes it that hand's own. */
export function levelsTaken(patch: Partial<Settings>) {
  for (const [key, level] of given) if (key in patch && patch[key as Source] !== level) given.delete(key)
}
/** Another scene brings its own levels. */
export const forgetArrivals = () => given.clear()
