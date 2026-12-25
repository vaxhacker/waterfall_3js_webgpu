/**
 * How loud a sound comes in. A window that switches an instrument on, or gives
 * it one of its ready-made sounds, asks here, so it sits right with what
 * already plays. Scenes, tours and links bring their own levels and never do.
 *
 * `arrival-levels.json` says how loud each sound is by itself at full level.
 * `npm run sound-levels` measures it again.
 */
import { landedShare } from './boil-away'
import { hasMacroRoute } from './macro-dials'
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
  const landed = landedShare(s)
  let sum = 0
  for (const { id, sources } of mixerBuses) {
    if (s[mixKey(id, 'Mute')] >= .5) continue
    const fader = busGain(s[mixKey(id, 'Dry')]) ** 2
    for (const key of sources) {
      const most = key === without ? undefined : full(key)
      // The recording, roar and spray follow the liquid that survives the fall.
      const share = key === 'audioRoar' || key === 'audioSpray' || key === 'audioField' ? landed : 1
      if (most !== undefined) sum += share * fader * power(most) * (s[key] / 100) ** 2
    }
  }
  return loudness(sum)
}

/** The minimum gain that would seat this sound, before the two faders. */
function gainNeeded(s: Settings, key: Source, sound: string, rest: number) {
  const known = levels[key]
  if (!known) return
  // An unnamed patch could be the loudest of them.
  const most = (sound && known[sound]) || Math.max(...Object.values(known))
  const target = Math.min(loudest, Math.max(quietest, rest - under)) + (lift[key] ?? 0)
  return target - most
}
const stripOf = (key: Source) => mixerBuses.find(({ sources }) => (sources as readonly Source[]).includes(key))
const volume = (db: number, dry: number) => Math.min(top, Math.max(1, Math.round(100 * busGain(db - Math.max(0, dry)))))

/** Instrument fader only, for an existing channel balance. */
export function arrival(s: Settings, key: Source, sound = '') {
  const strip = stripOf(key), needed = gainNeeded(s, key, sound, playing(s, key))
  return !strip || needed === undefined ? 50 : volume(needed, s[mixKey(strip.id, 'Dry')])
}

/** Every level that came from here in this scene, so that Undo can go back to one. */
const given = new Map<string, Set<number>>()
/** What a hand gave it last. */
const taken = new Map<string, number>()
/** The pick that is on its way into the scene. */
const coming = new Map<string, number>()
function give(key: string, level: number) {
  given.set(key, (given.get(key) ?? new Set()).add(level))
  taken.delete(key)
  coming.set(key, level)
}
const automatic = (key: string, value: number) => given.get(key)?.has(value) && taken.get(key) !== value
const mapped = (s: Settings, key: Source | ReturnType<typeof mixKey>) =>
  !!s.routes[key] || hasMacroRoute(s, target => target === key)
/** Silent until somebody turns it up. An LFO or a hand on its level decides for itself. */
export const silent = (s: Settings, key: Source) => !s[key] && !mapped(s, key)

/** Use a little of an untouched, dedicated strip's direct gain for a measured
 * sound that would hit the stop. Never raise a send or a second instrument.
 * Keep the hard attacks out of the last few dB. In an already full mix, give
 * back 3 dB for each LU over −17, and above −15 leave the channel at unity. */
function trim(key: Source, needed: number, rest: number) {
  const room = Math.min(key === 'audioTekher' ? 2 : key === 'audioSankyoku' ? 4 : 6, -3 * (rest + 15))
  if (volume(needed, 0) < top) return 0
  return Math.max(0, Math.floor(10 * Math.min(room, needed - 20 * Math.log10(.75))) / 10)
}

/** A ready-made sound, with its level if the instrument was silent or still has
 * the one it came in with. A level that a scene or a hand has set stays. */
export function arrive(s: Settings, key: Source, sound: string, patch: Partial<Settings>, wake = silent(s, key)): Partial<Settings> {
  if (!wake && (mapped(s, key) || !automatic(key, s[key]))) return patch
  const strip = stripOf(key), rest = playing(s, key), needed = gainNeeded(s, key, sound, rest)
  if (!strip || needed === undefined) return { ...patch, [key]: 50 }
  coming.clear()
  const dry = mixKey(strip.id, 'Dry')
  let db = s[dry]
  if (key !== 'audioPanFord' && strip.sources.length === 1 && !(dry in patch) && !mapped(s, dry) && !mapped(s, key) &&
      (automatic(dry, db) || (!db && !taken.has(dry)))) {
    // Recompute from unity, so repeated picks never ratchet up. An unknown
    // sound drops any earlier automatic boost before its fader is chosen.
    db = sound && levels[key]?.[sound] !== undefined ? trim(key, needed, rest) : 0
    give(dry, db)
    if (db !== s[dry]) patch = { ...patch, [dry]: db }
  }
  const level = volume(needed, db)
  give(key, level)
  return { ...patch, [key]: level }
}
/** An edit that sets one of these levels to something else makes it that hand's own. */
export function levelsTaken(patch: Partial<Settings>) {
  for (const [key, value] of Object.entries(patch)) {
    if ((given.has(key) || (key.startsWith('audioMix') && key.endsWith('Dry'))) &&
        typeof value === 'number' && coming.get(key) !== value) taken.set(key, value)
  }
  coming.clear()
}
/** Another scene brings its own levels. */
export const forgetArrivals = () => {
  given.clear()
  taken.clear()
  coming.clear()
}
