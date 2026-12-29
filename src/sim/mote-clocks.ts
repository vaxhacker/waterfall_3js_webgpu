import type { Settings } from '@waterfallsim/studio/scene/settings'

/** What carries the particles of the air on. The order is that of the names in motes.wgsl. */
const clocks = ['fog', 'mist', 'ash', 'pollen', 'wind', 'flutter', 'embers', 'bursts', 'foil', 'tumble', 'flies', 'blinks', 'jet', 'puffs'] as const
export type MoteShifts = Readonly<Record<(typeof clocks)[number], number>>

/** How far each of them goes in a second. */
const motePace = (s: Settings): MoteShifts => {
  const fall = Math.sqrt(s.gravity / 9.81)
  return {
    fog: s.fogSpeed, mist: 1 / s.mistLife, ash: s.ashFall * fall, pollen: s.pollenFall * fall, wind: s.wind * s.moteWind, flutter: s.ashFlutter,
    embers: 1 / s.emberLife, bursts: s.emberBurst, foil: s.glitterFall * fall / s.glitterHeight, tumble: s.glitterSpin,
    flies: s.flySpeed, blinks: s.flyBlink, jet: 1 / s.fogJetLife, puffs: s.fogHz,
  }
}
const from = (value: (clock: (typeof clocks)[number]) => number) => Object.fromEntries(clocks.map(clock => [clock, value(clock)])) as MoteShifts
export const evenMotes = from(() => 0)

/** The place of a particle is its pace times the time of the scene, and at the
 * smallest move of a speed or a lifetime that product alone would put every one
 * of them somewhere else. So each goes on from where it is, and this holds how
 * far it is from that product: nothing in a scene that nobody touches. The same
 * for the waves of the pool is SwellClock in ripples.ts. */
export class MoteClocks {
  private before?: { pace: MoteShifts, time: number, apart: MoteShifts }
  /** A time that somebody set, for another scene or a loaded file, starts them anew. */
  apart(s: Settings, time: number): MoteShifts {
    const { before } = this
    if (!before || Math.abs(time - before.time) > .1) return evenMotes
    const pace = motePace(s)
    return from(clock => before.apart[clock] - (pace[clock] - before.pace[clock]) * before.time)
  }
  follow(s: Settings, time: number) {
    this.before = { apart: this.apart(s, time), pace: motePace(s), time }
  }
  uniforms(s: Settings, time: number) {
    return [...Object.values(this.apart(s, time)), 0, 0]
  }
  fork() {
    return Object.assign(new MoteClocks(), this)
  }
}
