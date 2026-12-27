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
}

/** The settings that are held at this moment. Two controls can hold the same
 * one. It is free when both let go. */
export class Drivers {
  private readonly holds = new Map<Hold, { by: Driver; key: Parameter; held: Held; visit: object | undefined }>()

  /** `base` is the scene now, and `live` the same with its LFOs, as on screen. */
  take(by: Driver, { key, hold }: SettingHold, base: Settings, live: Settings, visit?: object) {
    if (hold.value === undefined || hold.signal?.aborted) {
      this.holds.delete(hold)
      return
    }
    const from = base[key], at = live[key]
    const valueIn = (scene: Settings) => (hold.moved || scene[key] !== from ? scene[key] : at)
    const before = (scene: Settings) => (scene[key] !== from ? scene[key] : at)
    const entry = { by, key, held: { valueIn, before }, visit }
    this.holds.set(hold, entry)
    // A cached panel can disconnect before its release event reaches the shell.
    hold.signal?.addEventListener('abort', () => {
      if (this.holds.get(hold) === entry) this.holds.delete(hold)
    }, { once: true })
  }
  /** A single tour can span visits. An A/B mix instead has two
   * independent performances, even with the same preset on both decks. */
  above(driver: Driver, visit?: object): ReadonlyMap<Parameter, Held> | undefined {
    if (!this.holds.size) return
    const above = new Map<Parameter, Held>()
    for (const [hold, { by, key, held, visit: owner }] of this.holds) {
      if (hold.value === undefined) this.holds.delete(hold)
      else if ((!visit || visit === owner) && drivers.indexOf(by) < drivers.indexOf(driver)) above.set(key, held)
    }
    return above.size ? above : undefined
  }
}
