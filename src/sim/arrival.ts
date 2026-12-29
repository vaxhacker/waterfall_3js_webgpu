import { switchedVoice, voiceEnabled, voicePower, type SwitchedVoice } from '@waterfallsim/studio/scene/voice-power'
/**
 * How loud a sound comes in. A window that switches an instrument on, or gives
 * it one of its ready-made sounds, asks here, so it sits right with what
 * already plays. Scenes, tours and links bring their own levels and never do.
 *
 * `arrival-levels.json` says how loud each sound is by itself at full level.
 * `npm run sound-levels` measures it again.
 */
import measured from './arrival-levels.json'
import { routedDial as automated } from '@waterfallsim/studio/scene/macro-dials'
import { busGain, mixerBuses, mixKey, type Strip } from '@waterfallsim/studio/scene/mixer'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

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
  const presetLevel = sound ? known[sound] : undefined
  const most = (presetLevel ?? Math.max(...Object.values(known))) + Math.max(0, s[mixKey(strip.id, 'Dry')])
  const rest = playing(s, key)
  const target = Math.min(loudest, Math.max(quietest, rest - under)) + (lift[key] ?? 0)
  const ideal = 100 * 10 ** ((target - most) / 20)
  // In a full mix, rounding down can bury the new part 14 LU below
  // the others. Round the same target up by at most one fader step.
  const nearest = Math.round(ideal)
  const level = most + 20 * Math.log10(nearest / 100) <= rest - 14 ? Math.ceil(ideal) : nearest
  const start = Math.min(top, Math.max(1, level))
  // Above the usual water (about −17 LUFS), leave up to 3 dB for
  // unmeasured attacks. Continuous noise also masks quieter parts between
  // notes, so leave it 1 dB of room even with a measured starting level.
  const headroom = presetLevel === undefined ? 3 : key === 'audioNoiseMachine' ? 1 : 0
  if (!headroom || rest <= -17) return start
  const reserve = Math.min(headroom, 2 * (rest + 17))
  return Math.max(1, Math.round(start * 10 ** (-reserve / 20)))
}

// A visit can outlive its window and move to either A/B side. An equal
// number on the other deck might be an authored level, never an automatic one.
type Switch = { level: number }
type Parked = ReadonlyMap<Strip, Partial<Settings>>
type Memory = {
  automatic: ReadonlyMap<Source, number>
  switches: ReadonlyMap<Parameter, Switch>
  parked: Parked
}
const empty: Memory = { automatic: new Map(), switches: new Map(), parked: new Map() }

// Copy only the map a sound edit changes. A history step can then keep
// the three maps by reference, without retaining a scene or its windows.
class Levels {
  memory = empty
  coming: { key: Source; before: Memory } | undefined
  managed = false
  previews?: WeakMap<Settings, Parked>
  followed?: WeakMap<Settings, Memory>
}
const visits = new WeakMap<object, Levels>()
const checkpoints = new WeakMap<object, Memory>()
const powerEdits = new WeakSet<Partial<Settings>>()
const levelUndos = new WeakMap<Partial<Settings>, { owner: object; before: Memory }>()
const preview = {}

function historyFor(owner: object) {
  let history = visits.get(owner)
  if (!history) {
    history = new Levels()
    visits.set(owner, history)
  }
  return history
}

/** Session-local only. Branches, including the root, have distinct step
 * objects. Pruning a step releases its memory along with it. */
export function rememberArrivals(step: object, owner: object = preview) {
  const memory = visits.get(owner)?.memory
  if (memory && (memory.automatic.size || memory.parked.size || memory.switches.size)) checkpoints.set(step, memory)
  else checkpoints.delete(step)
}
export function restoreArrivals(step: object, owner: object = preview) {
  const memory = checkpoints.get(step)
  if (!memory) return void visits.delete(owner)
  const history = new Levels()
  history.managed = true
  history.memory = memory
  visits.set(owner, history)
}

// Remember the source level across Undo and a closed window, independently of Mixer mute.
export function setSavedSwitch(owner: object, key: Parameter, state: Switch | undefined) {
  if (!state && !visits.get(owner)?.memory.switches.has(key)) return
  const history = historyFor(owner)
  const switches = new Map(history.memory.switches)
  if (state) switches.set(key, state)
  else switches.delete(key)
  history.memory = { ...history.memory, switches }
}
export const savedSwitch = (owner: object, key: Parameter) => visits.get(owner)?.memory.switches.get(key)

// Zero is a valid starting point for automation. A switch must distinguish
// an armed source at zero from one the listener explicitly stopped.
function mappedFalls(base: Settings, strip: Strip) {
  return strip.id === 'Falls' && strip.sources.some(key => automated(base, key))
}

export function sourceOn(base: Settings, strip: Strip) {
  const key = strip.sources[0]
  if (switchedVoice(key)) return voiceEnabled(base, key)
  return strip.sources.some(key => base[key] > 0) || (!base.fallsOff && mappedFalls(base, strip))
}

/** The device and its strip must remember the same level, whichever
 * switch the listener uses to resume. No channel settings belong here. */
export function instrumentPower(base: Settings, key: SwitchedVoice, enabled: boolean, owner: object = preview, sound: string | number = ''): Partial<Settings> {
  const patch = voicePower(base, key, enabled)
  if (!enabled) {
    if (voiceEnabled(base, key)) setSavedSwitch(owner, key, { level: base[key] })
    patch[key] = 0
  } else {
    const level = !base[key] && savedSwitch(owner, key)?.level
    if (level) patch[key] = level
    else if (typeof sound === 'string') return arrive(base, key, sound, patch, undefined, owner)
    else if (silent(base, key)) patch[key] = sound
  }
  powerEdits.add(patch)
  return patch
}

/** Mixer, standalone channels and inline strips share explicit power
 * changes for this visit only. Two visits can reuse the exact same frame.
 * A normal level edit that happens to reach zero never parks a source. */
export function sourcePower(base: Settings, strip: Strip, enabled: boolean, owner: object = preview): Partial<Settings> {
  const history = historyFor(owner)
  const bank = history.managed ? history.memory.parked : history.previews?.get(base)
  const { sources } = strip
  const saved = bank?.get(strip)
  const first = sources[0]
  if (switchedVoice(first)) return instrumentPower(base, first, enabled, owner)
  const resume = strip.id === 'Falls' && base.fallsOff
  // Removing the last route while parked can leave no level to restart.
  if (enabled && (!saved || (resume && !sources.some(key => saved[key]) && !mappedFalls(base, strip))))
    return arrive(base, sources[0], '', resume ? { fallsOff: null } : {}, true, owner)
  if (!enabled && sourceOn(base, strip)) {
    const parked = new Map(bank)
    parked.set(strip, Object.fromEntries(sources.map(key => [key, base[key]])))
    history.memory = { ...history.memory, parked }
    if (!history.managed) {
      history.previews ??= new WeakMap()
      history.previews.set(base, parked)
    }
  }
  const patch: Partial<Settings> = enabled ? { ...saved } : Object.fromEntries(sources.map(key => [key, 0]))
  if (enabled && resume) patch.fallsOff = null
  if (!enabled && mappedFalls(base, strip)) patch.fallsOff = true
  // Power restores a balance. It does not turn a fitted level into a manual one.
  powerEdits.add(patch)
  return patch
}

function stillParked(bank: Parked, frame: Settings) {
  let quiet: Map<Strip, Partial<Settings>> | undefined
  for (const strip of bank.keys()) {
    if (strip.sources.some(key => frame[key] > 0)) {
      quiet ??= new Map(bank)
      quiet.delete(strip)
    }
  }
  return quiet ?? bank
}

/** A standalone preview has frame pairs but no shell. Once the shell
 * follows edits itself, a delayed render must never replay an old pair. */
export function copyParkedLevels(before: Settings | undefined, after: Settings, owner: object = preview) {
  const frames = visits.get(owner)?.previews
  if (!before || !frames || frames.has(after)) return
  const bank = frames.get(before)
  if (bank) frames.set(after, stillParked(bank, after))
}

// Follow every authored edit, including multiple changes between paints.
export function followParkedLevels(owner: object, frame: Settings) {
  const history = visits.get(owner)
  if (!history) return
  if (!history.managed) {
    history.managed = true
    delete history.previews
  }
  const { memory } = history
  if (!memory.parked.size && !memory.switches.size) return
  // Repeated renders of the same written settings need no strip scan.
  history.followed ??= new WeakMap()
  if (history.followed.get(frame) === memory) return
  for (const key of memory.switches.keys()) {
    if (frame[key]) setSavedSwitch(owner, key, undefined)
  }
  if (memory.parked.size) {
    const parked = stillParked(memory.parked, frame)
    if (parked !== memory.parked) history.memory = { ...history.memory, parked }
  }
  history.followed.set(frame, history.memory)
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
  const { automatic } = history.memory
  if (!wake && (automated(s, key) || automatic.get(key) !== s[key])) return patch
  const level = arrival(s, key, sound)
  history.coming = { key, before: history.memory }
  history.memory = { ...history.memory, automatic: new Map(automatic).set(key, level) }
  return { ...patch, [key]: level }
}

/** A local Undo can run after edits in other strips. Remember the choices
 * that preceded this preset, even if arrive() has already fitted a level.
 * Bind them to the inverse only when the editor knows what it can restore. */
export function levelUndo(owner: object = preview, patch?: Partial<Settings>) {
  const history = visits.get(owner), choice = history?.coming
  const before = choice && patch?.[choice.key] !== undefined ? choice.before : history?.memory ?? empty
  return (inverse: Partial<Settings>) => {
    levelUndos.set(inverse, { owner, before })
    return inverse
  }
}

function restoreKeys<K, V>(current: ReadonlyMap<K, V>, before: ReadonlyMap<K, V>, affected: (key: K) => boolean) {
  if (current === before) return current
  const result = new Map(current)
  for (const key of current.keys()) if (affected(key)) result.delete(key)
  for (const [key, value] of before) if (affected(key)) result.set(key, value)
  return result
}

/** A hand can claim even a number that an earlier sound also chose. */
export function levelsTaken(patch: Partial<Settings>, owner: object = preview) {
  const undo = levelUndos.get(patch)
  if (undo?.owner === owner) {
    levelUndos.delete(patch)
    const history = historyFor(owner), { memory } = history, { before } = undo
    const affected = (key: Parameter) => patch[key] !== undefined
    history.memory = {
      automatic: restoreKeys(memory.automatic, before.automatic, affected),
      switches: restoreKeys(memory.switches, before.switches, affected),
      parked: restoreKeys(memory.parked, before.parked, strip => strip.sources.some(affected)),
    }
    history.coming = undefined
    return
  }
  const history = visits.get(owner)
  if (!history || powerEdits.has(patch)) return
  const { automatic, switches } = history.memory
  let kept: Map<Source, number> | undefined
  for (const [key, level] of automatic) {
    const value = patch[key]
    if (value === undefined || (value === 0 && switches.has(key))) continue
    if (key !== history.coming?.key || level !== value) {
      kept ??= new Map(automatic)
      kept.delete(key)
    }
  }
  if (kept) history.memory = { ...history.memory, automatic: kept }
  if (history.coming && patch[history.coming.key] !== undefined) history.coming = undefined
}

/** A standalone preview has no scene token to retire. */
export const forgetArrivals = () => visits.delete(preview)
