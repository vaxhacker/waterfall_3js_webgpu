import {branching, BranchSensor} from '@waterfallsim/studio/scene/branches'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { WaterfallPickup } from '@waterfallsim/studio/scene/environmental-water'
import { gustAtOrigin, rainStrikes } from '@waterfallsim/studio/scene/environment'
import { PictureSignals } from '@waterfallsim/studio/scene/picture-signals'
import { landedShare } from '@waterfallsim/studio/scene/boil-away'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { flowIntensity } from '@waterfallsim/studio/scene/deck-level'
import { depthSensor, flowSensor, flockSensor, forgeSensor, isTrigger, sceneSensors, pictureSensors, sensorIndex } from '@waterfallsim/studio/scene/scene-signals'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { flash } from '@waterfallsim/studio/scene/thermal'
import { visiblePatterns } from '@waterfallsim/studio/scene/wet-patterns'

export type EdgeReader = (id: number) => Pick<SceneSensor, 'count' | 'age' | 'hit'> | undefined

export const contactStrike = (s: Settings, contact: number) =>
  contact * (s.senseContacts / 100) * Math.sqrt(1 - s.senseReflections / 100)

function fireLevel(s: Settings, sim: Simulation) {
  const pit = s.fire ? sim.quench.burn * s.firePower * Math.sqrt(s.flame / 1.5) / 3 : 0
  let power = pit ** 2 + (0.25 * sim.hearth.heat) ** 2
  for (let i = 0; i < s.barrelCount; i++) {
    power += (0.4 * sim.drumFires.heat[i]! * s.barrelFlame * s.barrelScale) ** 2
  }
  return Math.sqrt(power)
}

// Every sensor owns a continuous envelope, a one-shot envelope and an
// independent cooldown. All clocks advance on physical simulation ticks.
export class SceneSensor {
  input = 0
  level = 0
  trigger = 0
  // Strength of the discrete strike on this edge. A steady level can also
  // cross threshold, but the first frame of a waterfall is not a contact.
  hit = 0
  count = 0
  age = Infinity
  private high = false

  /** A newly connected bright frame establishes a baseline without firing.
   * While moving a selection, let its existing level continue to follow. */
  prime(value: number, threshold: number, restart: boolean) {
    if (restart) this.silence()
    this.high = value >= threshold
  }

  silence() {
    this.input = this.level = this.trigger = this.hit = 0
    this.age = Infinity
    this.high = false
  }

  sample(s: Settings, dt: number, gain: number, threshold: number, raw: number, hit: number, edges = true) {
    this.input = Math.min(1, gain * raw)
    const time = this.input > this.level ? s.sceneAttack : s.sceneRelease
    // The remaining gap shrinks by exp(−Δt/τ) on every tick. The factors multiply,
    // so three 120 Hz ticks with a 25 ms attack cover 1 − exp(−1) ≈ 63.2% of a step.
    this.level += (this.input - this.level) * -Math.expm1(-1000 * dt / time)
    this.age += dt
    if (this.input < 0.56 * threshold) this.high = false
    const edge = edges && !this.high && this.input >= threshold
    if (edge) this.high = true
    const strike = gain * hit
    if ((edge || strike >= threshold) && this.age + 1e-9 >= s.sceneCooldown / 1000) {
      this.age = 0
      this.hit = strike >= threshold ? Math.min(1, strike) : 0
      this.count = (this.count + 1) >>> 0
      this.trigger = 1
    } else if (this.trigger > 0) {
      // Trigger decay measures time to 5%. After one decay interval the accumulated
      // exponent is −ln(20), leaving 1/20 of the peak regardless of tick rate.
      this.trigger *= Math.exp(-Math.log(20) * 1000 * dt / s.sceneDecay)
      if (this.trigger < 0.0001) this.trigger = 0
    }
  }
}

export const pictureMask = pictureSensors.reduce((mask, row) => mask | (1 << sensorIndex(row.level)), 0)

export class SceneSensors {
  picture?: PictureSignals
  readonly channels = new Array<SceneSensor | undefined>(sceneSensors.length)
  depth = 0
  rainHit = 0
  private branches?: BranchSensor
  private bolt = -1
  private patternRevision = -1
  private mask = 0
  private lastBlow = -Infinity
  immersion = 0
  distance: number | undefined

  arm(mask: number) {
    if (mask === this.mask) return
    if (mask & pictureMask) this.picture ??= new PictureSignals()
    else delete this.picture
    this.mask = mask
    if (this.branches && !(mask & (1 << sensorIndex(26)))) delete this.branches
    for (let i = 0; i < this.channels.length; i++) {
      if (mask & (1 << i)) this.channels[i] ??= new SceneSensor()
      else this.channels[i] = undefined
    }
  }
  read(id: number) {
    const sensor = this.channels[sensorIndex(id)]
    return isTrigger(id) ? sensor?.trigger : sensor?.level
  }
  trigger(id: number) {
    return isTrigger(id) ? this.channels[sensorIndex(id)] : undefined
  }

  sample(s: Settings, dt: number, sim: Simulation, water: WaterfallPickup | undefined, contact: number) {
    const gain = 10 ** (s.sceneGain / 20)
    const threshold = 10 ** (s.sceneThreshold / 20)
    this.depth = s.sceneDepth / 100
    this.picture?.sample(s, dt, gain, threshold, this.channels)
    const [crest, impact, spray, rain, wind, bolt, fire] = this.channels
    const flock = this.channels[sensorIndex(flockSensor.level)]
    if (flock) {
      // Sample the same flight lanes as birdVS. Crossing a boundary is an
      // event, even when another bird is already in the listening area.
      // Eight birds at spacing 1 give a span of 32. At flight 1 the pattern
      // repeats every 32/4 = 8 s, including for times before zero.
      const span = 24 + s.birds * s.spacing
      const speed = 4 * s.flight
      let level = 0, hit = 0
      for (let i = 0; i < Math.round(s.birds); i++) {
        const turn = (sim.time * speed + 9.2 - i * 1.27 * s.spacing) / span
        const x = (turn - Math.floor(turn)) * span - 11
        level = Math.max(level, 1 - Math.abs(x) / 5)
        if (x >= -5 && x - dt * speed < -5) hit = 1
      }
      flock.sample(s, dt, gain, threshold, level, hit, false)
    }
    this.channels[sensorIndex(depthSensor.level)]?.sample(s, dt, gain, threshold, this.immersion, 0)
    const flow = this.channels[sensorIndex(flowSensor.level)]
    if (flow) {
      const amount = riverFlow(s) * (1 - s.freeze / 100) * landedShare(s)
      flow.sample(s, dt, gain, threshold, flowIntensity(amount, this.distance ?? s.frameRadius), 0)
    }
    const forge = this.channels[sensorIndex(forgeSensor.level)]
    if (forge) {
      if (s.oreForge && s.tideWheel && s.tideDrive) {
        const { age } = sim.forge.read(s, sim.time)
        // Time and age advance together between blows, leaving their difference
        // fixed. The raw input falls to 1/e in 1/12 s, ten ticks at 120 Hz.
        const at = sim.time - age
        const struck = age < dt && Math.abs(at - this.lastBlow) > 1e-6
        this.lastBlow = at
        forge.sample(s, dt, gain, threshold, Math.exp(-age * 12), struck ? 1 : 0, false)
      } else forge.silence()
    }
    const pattern = this.channels[sensorIndex(24)]
    if (pattern) {
      if (this.patternRevision !== sim.patterns.revision) {
        pattern.silence()
        this.patternRevision = sim.patterns.revision
      }
      const amount = s.patternMix / 100
      const hit = sim.patterns.takeStrike()
      if (visiblePatterns(s)) pattern.sample(s, dt, gain, threshold, amount * sim.patterns.coverage, amount * hit, false)
      else pattern.silence()
    }
    // Independent Water uses the same room, contacts and local trims.
    // The main Waterfall pickup slider only blends the main input.
    if (water?.lanes) {
      const [lip, pool, air] = water.lanes
      crest?.sample(s, dt, gain, threshold, 2 * lip.scene, 0)
      const strike = contactStrike(s, contact)
      impact?.sample(s, dt, gain, threshold, 2 * pool.scene, strike)
      spray?.sample(s, dt, gain, threshold, 2 * air.scene, 0)
    }
    // All precipitation feeds the follower and discrete real strikes feed the
    // trigger. A rain setting under a clear sky produces neither.
    rain?.sample(s, dt, gain, threshold, rainStrikes(s, 1) / 170, this.rainHit, false)
    this.rainHit = 0
    wind?.sample(s, dt, gain, threshold, Math.abs(s.wind * gustAtOrigin(s, sim.time, sim.paces.apart(s, sim.time).gusts)) / 4, 0)
    if (bolt) {
      const light = flash(s, sim.time)
      const struck = light.id !== this.bolt && light.age <= dt + 1e-9
      bolt.sample(s, dt, gain, threshold, light.power, struck ? s.lightning / 100 : 0, false)
      this.bolt = light.id
    }
    fire?.sample(s, dt, gain, threshold, fireLevel(s, sim), 0)
    const branch = this.channels[sensorIndex(26)]
    if (branch && branching(s) && sim.terrain?.branches?.length) {
      this.branches ??= new BranchSensor()
      if (!this.branches.sample(s, sim, dt)) branch.silence()
      branch.sample(s, dt, gain, threshold, this.branches.level, this.branches.hit, false)
    } else if (this.branches) {
      delete this.branches
      branch?.silence()
    }
    const pigment = this.channels[sensorIndex(28)]
    if (pigment) {
      if (s.dyeEnabled && s.riverEnabled && !s.dyeHold && s.freeze < 100 && sim.dye.rows.length)
        pigment.sample(s, dt, gain, threshold, sim.dye.level, sim.dye.hit, false)
      else pigment.silence()
    }
  }
}
