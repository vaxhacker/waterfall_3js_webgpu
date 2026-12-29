import type { Settings } from '@waterfallsim/studio/scene/settings'

type Waste = Pick<Settings, 'scum' | 'flocSize' | 'flocTravel' | 'sludge' | 'wasteGlow' | 'wasteFlecks' | 'wastePulse' | 'wasteRate'>
type Glow = readonly [glow: number, flecks: number, depth: number]

/** The base pulse rate is capped in real seconds, including at double speed. */
const fastest = 2.9
/** A larger time jump starts a new clock, as when seeking through a tour. */
const leap = .3
// Smooth fast modulation over 1.2 seconds, then fade back to the requested levels.
const ease = 1.2, back = 2, closePeaks = .36

/** Control changes can add peaks between pulses. Track the combined brightness
 * of the glow, flecks and pulse before shading an individual pixel. */
class CalmGlow {
  private seconds = 0
  private changed = -Infinity
  private peaks: readonly number[] = []
  private rising = false
  private extreme = 0
  private share = 0
  private slow: Glow = [0, 0, 0]
  private shown: Glow = this.slow
  private previous?: Glow

  follow(now: Glow, wave: number, step: number): Glow {
    const moved = !this.previous || this.previous.some((value, i) => value !== now[i])
    // Repainting the same paused picture must keep any attenuation. A hand
    // moving a brightness control in a pause gets its new value immediately.
    if (!step) {
      if (!moved) return this.shown
      this.peaks = []
      this.rising = false
      this.extreme = brightness(now, wave)
      this.share = 0
      this.changed = -Infinity
      this.previous = now
      this.shown = now
      return now
    }
    this.previous = now
    this.seconds += step
    if (moved) this.changed = this.seconds
    const modulated = this.seconds - this.changed < 1
    const recent = this.peaks.at(-2)
    // Ease the controls after two nearby peaks. The pulse itself keeps time.
    if (modulated && recent !== undefined && this.seconds - recent < closePeaks) {
      if (this.share < 1) this.slow = this.shown
      this.share = 1
    } else this.share = Math.max(0, this.share - step / back)
    if (this.share) {
      const near = 1 - Math.exp(-step / ease)
      this.slow = this.each(i => this.slow[i] + (now[i] - this.slow[i]) * near)
      now = this.each(i => now[i] + (this.slow[i] - now[i]) * this.share)
    }
    this.shown = this.limit(now, wave, modulated || this.share > 0)
    return this.shown
  }

  private each(value: (i: 0 | 1 | 2) => number): Glow { return [value(0), value(1), value(2)] }

  private limit(now: Glow, wave: number, modulated: boolean): Glow {
    const light = brightness(now, wave)
    if (this.rising ? light < this.extreme : light > this.extreme) {
      // Ignore changes of direction smaller than a tenth of the brighter value.
      if (Math.abs(light - this.extreme) <= .1 * Math.max(light, this.extreme)) return now
      const oldest = this.peaks.at(-3)
      if (this.rising) this.peaks = [...this.peaks, this.seconds].slice(-3)
      else if (modulated && oldest !== undefined && this.seconds - oldest < 1) {
        // Base pulse and modulation can still reinforce one another. Hold the
        // trough until the earliest of the three peaks is a second old.
        return [now[0] * this.extreme / light, now[1], now[2]]
      }
      this.rising = !this.rising
    }
    this.extreme = light
    return now
  }
}

function brightness([glow, flecks, depth]: Glow, wave: number) {
  return glow * (1 + flecks) * (1 - depth * wave)
}

/**
 * The shaders multiply the pulse rate and scum travel by the age of the scene.
 * Keep that exact calculation for steady controls. After an edit, offset the
 * product so the new speed starts from the previous phase and position.
 */
export class EffluentClock {
  private before: { time: number, rate: number, travel: number, size: number } | undefined
  private pulses = 0
  private way = 0
  private glow = new CalmGlow()
  /** How far the light is in its pulse, from 0 to 1. TOXIC reads it too. */
  turn = 0

  /** The settings for the picture at this time of the scene. The shaders multiply
   * the frequency and the travel by that time. A time that somebody set, for
   * another scene or a place in a tour, starts both anew. */
  tick(time: number, s: Waste & Pick<Settings, 'timeScale'>): Waste {
    const { before } = this, { flocTravel: travel, flocSize: size } = s
    const rate = Math.min(s.wasteRate, fastest / s.timeScale), step = time - (before?.time ?? -Infinity), anew = step < 0 || step > leap
    if (!before || anew) {
      this.pulses = this.way = 0
      this.glow = new CalmGlow()
    } else {
      if (rate !== before.rate) this.pulses += (before.rate - rate) * before.time
      // Larger clumps grow away from the falls and stay where they are there.
      if (travel !== before.travel || size !== before.size)
        this.way = (before.travel * before.time + this.way) * size / before.size - travel * before.time
    }
    this.before = { time, rate, travel, size }
    const turns = rate * time + this.pulses
    this.turn = turns - Math.floor(turns)
    const wave = .5 - .5 * Math.cos(2 * Math.PI * this.turn)
    const [wasteGlow, wasteFlecks, wastePulse] = this.glow.follow(
      [s.wasteGlow, s.wasteFlecks, s.wastePulse], wave, anew ? 0 : step / s.timeScale)
    return {
      scum: s.scum, sludge: s.sludge, flocSize: size, wasteGlow, wasteFlecks, wastePulse,
      flocTravel: this.way ? travel + this.way / time : travel,
      wasteRate: this.pulses ? this.turn / time : rate,
    }
  }
  fork() {
    return Object.assign(new EffluentClock(), this, { glow: Object.assign(new CalmGlow(), this.glow) })
  }
}
