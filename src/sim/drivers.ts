import { isMacro, macroKeys, type MacroKey } from '@waterfallsim/studio/scene/macro-dials'
import { pictureMix, readsPicture } from '@waterfallsim/studio/scene/octopus'
import { patchView } from '@waterfallsim/studio/scene/recipe'
import { slideHolds } from '@waterfallsim/studio/scene/rock-slide'
import { pictureTarget } from '@waterfallsim/studio/scene/scene-detectors'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

/** Who moves a setting. Only one of these does at a time, the strongest first.
 * What a weaker one wanted for it waits.
 *
 * LFOs and sound are not in the list. They add to the value the driver set,
 * and wait on a setting while the hand holds its control. */
export const drivers = [
  /** Someone has hold of the control. */
  'hand',
  /** A move that someone started: a macro or a glide. */
  'move',
  /** A scene change or a morph. Outside a tour an edit still ends it. */
  'scene',
  /** The tour that plays. It has every setting that nobody took from it, and
   * its next scene takes those back. See `SlideTrack.take`. */
  'tour',
] as const
export type Driver = (typeof drivers)[number]

/** A hand releases when it has no value. A move can be away for part of a frame. */
export interface Hold {
  readonly signal?: AbortSignal | undefined
  /** Only the same active press may follow the playing tour. */
  carry?(visit: object): void
  /** A glide can return with its original scene before the next animation frame. */
  readonly pending?: boolean
  readonly value: number | undefined
  /** It was moved, and not only pressed. */
  readonly moved: boolean
}
/** Sent by a control when a hold starts and when it ends. */
export interface SettingHold {
  readonly key: Parameter
  readonly hold: Hold
}

/** A setting that someone holds. */
export interface Held {
  /** Its value in this scene. Once it is moved, that is what the scene says and
   * nothing else. Before that it stands where an LFO had it at the press.
   * Settling a fader excludes routes that will keep playing afterward. */
  valueIn(scene: Settings, settling?: boolean): number
  /** Its value before the first move. */
  before(scene: Settings, settling?: boolean): number
  /** The same press before the picture detector, for restricted arms. */
  beforePicture?(scene: Settings): number | undefined
}

// An arm that cannot use the picture detector still hears the other
// oscillators. Retain their combined reading beside this transient sample,
// never as a saved scene value or another sample of the detector.
const cleanInputs = new WeakMap<Settings, number>()
export function holdInput(frame: Settings, base: Settings, held: Held | undefined, value: number | undefined) {
  const clean = held ? held.beforePicture?.(base) : value
  if (clean !== undefined) cleanInputs.set(frame, clean)
  else cleanInputs.delete(frame)
  return clean
}

/** Rebuild only the motion a tour is about to remove. Pin the rock's
 * width before replaying any fader, whether it receives or drives an arm. */
export function macroStopPositions(base: Settings, live: Settings, keys: readonly MacroKey[], held?: ReadonlyMap<Parameter, Held>) {
  const positions: Partial<Settings> = {}
  for (const key of keys) positions[key] = held?.get(key)?.valueIn(base) ?? live[key]
  if (slideHolds('lip', base)) positions.lip = base.lip
  return positions
}

// A macro tour removes the fader routes when it stops. A direct route on
// its child (or on the input of a held arm) keeps playing. Remember the
// contribution of the faders alone, even when the final reading clips.
// Replay the edit once on press, without another poll of the input.
function macroPivot(base: Settings, live: Settings, key: Parameter) {
  if (isMacro(key) || !(base.routes?.[key] ||
    (base.octopus?.targets.some(t => t.key === key) && (base.octopus.mix || base.routes[base.octopus.source])))) return live[key]
  const keys = macroKeys.filter(fader => base.routes[fader])
  return keys.length ? patchView(base, macroStopPositions(base, live, keys))[key] : base[key]
}

/** The settings that are held at this moment. Two controls can hold the same
 * one. It is free when both let go. */
export class Drivers {
  private readonly holds = new Map<Hold, { by: Driver; key: Parameter; held: Held; from: number; visit: object | undefined }>()

  /** `base` is the scene now, and `live` the same with its LFOs, as on screen. */
  take(by: Driver, { key, hold }: SettingHold, base: Settings, live: Settings, visit?: object) {
    if (hold.value === undefined || hold.signal?.aborted) {
      this.holds.delete(hold)
      return
    }
    const at = live[key]
    const prior = this.above('move', visit)?.get(key)
    const pivot = prior?.valueIn(base, true) ?? macroPivot(base, live, key)
    const before = (scene: Settings, settling = false): number =>
      scene[key] !== entry.from ? scene[key] : settling ? pivot : at
    const held: Held = {
      before,
      valueIn: (scene, settling) => hold.moved ? scene[key] : before(scene, settling),
    }
    const entry = { by, key, held, from: base[key], visit }
    // A held visual dial can become the input later. If it did not yet
    // have arms, there was no separate sample before the picture detector.
    const source = base.octopus?.source
    const input = cleanInputs.get(live)
    const fromArm = base.octopus?.targets.some(t => t.key === key) &&
      (base.octopus.mix ? pictureMix(base) :
        input === undefined ? readsPicture(base, source) : input !== live[source])
    const pictured = pictureTarget(key) && (readsPicture(base, key) || fromArm)
    const clean = prior?.beforePicture?.(base) ?? (key === source ? input : undefined) ?? (pictured ? base[key] : at)
    // A second hand can inherit this press after its picture cable is
    // gone, before the dial becomes the input. Playback asks only for its source.
    held.beforePicture = scene => !hold.moved && scene[key] === entry.from ? clean : undefined
    this.holds.set(hold, entry)
    // A cached panel can disconnect before its release event reaches the shell.
    hold.signal?.addEventListener('abort', () => {
      if (this.holds.get(hold) === entry) this.holds.delete(hold)
    }, { once: true })
  }
  /** Stopping the real tour writes new pivots without moving the hand.
   * Computing the same scene for undo history must leave the press alone. */
  stopped(base: Settings, next: Settings) {
    for (const [hold, entry] of this.holds) {
      const { key, from } = entry
      if (!hold.moved && from === base[key] && next[key] === entry.held.before(base, true)) entry.from = next[key]
    }
  }
  /** A slider pressed before a cue change still belongs to the playing
   * scene when the tour ends. An unrelated A/B hand stays on its own deck. */
  carryHands(from: object, to: object) {
    for (const [hold, entry] of this.holds) {
      if (entry.by !== 'hand' || entry.visit !== from) continue
      entry.visit = to
      hold.carry?.(to)
    }
  }
  /** A single tour can span visits. An A/B mix instead has two
   * independent performances, even with the same preset on both decks. */
  above(driver: Driver, visit?: object): ReadonlyMap<Parameter, Held> | undefined {
    if (!this.holds.size) return
    const above = new Map<Parameter, Held>()
    for (const [hold, { by, key, held, visit: owner }] of this.holds) {
      if (hold.value === undefined) {
        if (!hold.pending) this.holds.delete(hold)
        continue
      }
      if ((!visit || visit === owner) && drivers.indexOf(by) < drivers.indexOf(driver)) above.set(key, held)
    }
    return above.size ? above : undefined
  }
}
