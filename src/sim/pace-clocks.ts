import type { Settings } from '@waterfallsim/studio/scene/settings'
import { shroomRpm } from '@waterfallsim/studio/scene/shroom-traits'
import { boiling } from '@waterfallsim/studio/scene/thermal'
import { whirlField } from '@waterfallsim/studio/scene/whirlpool'

type Shifts<Name extends string> = Readonly<Record<Name, number>>

/** Patterns whose speed is a setting. The place of one is that speed times the time
 * of the scene, and at the smallest move of the setting that product alone would put
 * it somewhere else, further away the longer the scene was open. So each goes on from
 * where it is, and this holds how far it is from that product: nothing in a scene that
 * nobody touches. `paces` tells how far each of them goes in a second. */
export class PaceClocks<Name extends string> {
  private before?: { pace: Shifts<Name>, time: number, apart: Shifts<Name> }
  /** `gap` is the longest time between two calls of `follow`. */
  constructor(private readonly paces: (s: Settings) => Shifts<Name>, private readonly gap = .1) {}
  /** A time that somebody set, for another scene or a loaded file, starts them anew. */
  apart(s: Settings, time: number): Shifts<Name> {
    const { before } = this, pace = this.paces(s), last = before && Math.abs(time - before.time) <= this.gap ? before : undefined
    return Object.fromEntries((Object.keys(pace) as Name[]).map(name =>
      [name, last ? last.apart[name] - (pace[name] - last.pace[name]) * last.time : 0])) as Shifts<Name>
  }
  follow(s: Settings, time: number) {
    this.before = { apart: this.apart(s, time), pace: this.paces(s), time }
  }
  fork() {
    return Object.assign(new PaceClocks(this.paces), this)
  }
}

/** The patterns of the picture. The order is that of the names in common.wgsl. */
export const patternPace = (s: Settings) => {
  const wind = s.breeze * s.pi / Math.PI
  return {
    sway: wind,
    gusts: wind / s.gustPeriod,
    // The foam arms of the whirlpool turn, in radians.
    arms: whirlField(s).speed * .24 / s.whirlRadius,
    // The glow of mushrooms, the picture effects, the marbling of two liquids, bent
    // space in rounds and the drops from icicles.
    glow: s.capGlow,
    demo: s.demoRate,
    marbling: s.mixSpeed,
    bends: s.rate * s.pi / Math.PI,
    // They fall faster under more gravity.
    drips: s.iceDrip * Math.sqrt(s.gravity / 9.81),
    // Sway, stripes, color and the direction of the light on a mushroom cap.
    dance: s.shroomTempo,
    drift: s.capDrift * shroomRpm,
    cycle: s.capCycle * shroomRpm,
    band: Math.sign(s.glowTravel),
  }
}
type Pattern = keyof ReturnType<typeof patternPace>
export type PatternShifts = Shifts<Pattern>
export type PatternClocks = PaceClocks<Pattern>
/** The bubbles over hot springs and lava vents, which the processor places itself. */
export const ventPace = (s: Settings) => ({ vents: boiling(s).frequency })

/** Turns of the field and cycles of the packet clock. Speeds can be
 * modulated even when the picture is paused or a control is bypassed. */
export const videoPace = (s: Settings) => ({ field: s.rackRoll * .0055, packets: s.scramble })
