import type { Parameter } from './settings'

/** Who moves a setting. Only one of these does at a time, the strongest first.
 * What a weaker one wanted for it waits.
 *
 * LFOs and sound are not in the list. They add to the value the driver set,
 * and wait on a setting while the hand holds its control. */
export const drivers = [
  /** Someone has hold of the control. */
  'hand',
  /** A move that someone started: a macro now, a glide later. */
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
  readonly value: number | undefined
}
/** Sent by a control when a hold starts and when it ends. */
export interface SettingHold {
  readonly key: Parameter
  readonly hold: Hold
}

/** The settings that are held at this moment. */
export class Drivers {
  private readonly holds = new Map<Parameter, { by: Driver; hold: Hold; from: number | undefined; at: number }>()

  /** `at` is where the setting is now. It stays there until the hold moves. */
  take(by: Driver, { key, hold }: SettingHold, at: number) {
    this.holds.set(key, { by, hold, from: hold.value, at })
  }
  /** What someone stronger holds, with the values it is held at. */
  above(driver: Driver): ReadonlyMap<Parameter, number> | undefined {
    if (!this.holds.size) return
    const held = new Map<Parameter, number>()
    for (const [key, { by, hold: { value }, from, at }] of this.holds) {
      if (value === undefined) this.holds.delete(key)
      else if (drivers.indexOf(by) < drivers.indexOf(driver)) held.set(key, value === from ? at : value)
    }
    return held.size ? held : undefined
  }
}
