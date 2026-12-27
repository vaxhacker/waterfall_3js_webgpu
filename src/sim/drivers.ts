import type { Parameter, Settings } from './settings'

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

/** Lasts for as long as it has a value, so nothing can stay held by mistake. */
export interface Hold {
  readonly signal?: AbortSignal | undefined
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
   * nothing else. Before that it stands where an LFO had it at the press. */
  valueIn(scene: Settings): number
  /** Its value before the first move. */
  before(scene: Settings): number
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

/** The settings that are held at this moment. Two controls can hold the same
 * one. It is free when both let go. */
export class Drivers {
  private readonly holds = new Map<Hold, { by: Driver; key: Parameter; held: Held }>()

  /** `base` is the scene now, and `live` the same with its LFOs, as on screen. */
  take(by: Driver, { key, hold }: SettingHold, base: Settings, live: Settings) {
    if (hold.value === undefined) {
      this.holds.delete(hold)
      return
    }
    const from = base[key], at = live[key]
    const valueIn = (scene: Settings) => (hold.moved || scene[key] !== from ? scene[key] : at)
    const before = (scene: Settings) => (scene[key] !== from ? scene[key] : at)
    const clean = cleanInputs.get(live)
    const held: Held = { valueIn, before }
    if (clean !== undefined && key === base.octopus.source) {
      held.beforePicture = scene => !hold.moved && scene[key] === from && scene.octopus.source === key ? clean : undefined
    }
    this.holds.set(hold, { by, key, held })
  }
  /** What someone stronger holds. */
  above(driver: Driver): ReadonlyMap<Parameter, Held> | undefined {
    if (!this.holds.size) return
    const above = new Map<Parameter, Held>()
    for (const [hold, { by, key, held }] of this.holds) {
      if (hold.value === undefined) this.holds.delete(hold)
      else if (drivers.indexOf(by) < drivers.indexOf(driver)) above.set(key, held)
    }
    return above.size ? above : undefined
  }
}
