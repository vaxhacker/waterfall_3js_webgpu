import { applySceneOutput, type FeedbackFrame } from '@waterfallsim/studio/controls/controllers/scene-output'
import type { Lab } from '@waterfallsim/studio/runtime'
import { fallsHalf, lip, poolFlow } from '@waterfallsim/studio/scene/pool-flow'
import { LIP } from '@waterfallsim/studio/scene/nappe'
import { flash } from '@waterfallsim/studio/scene/thermal'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { RGB, SenseInput, SenseOptions, SenseOutput } from '@waterfallsim/studio/controls/sense-types'

const amber: RGB = [255, 117, 8], green: RGB = [14, 202, 75], red: RGB = [236, 14, 12]
const neutral: RGB = [36, 107, 145], white: RGB = [240, 242, 255]
const clamp = (n: number) => Math.min(1, Math.max(0, n))

/** Find the largest color group in the shared sensor readback. No frame or
 * pixel buffers leave this call. Keep very dark scenes visible on the pad. */
export function dominantColor(rgba: Uint8Array): RGB {
  const bins = new Uint16Array(512)
  let peak = 0, selected = 0
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const bin = ((rgba[i] ?? 0) >> 5) * 64 + ((rgba[i + 1] ?? 0) >> 5) * 8 + ((rgba[i + 2] ?? 0) >> 5)
    const count = (bins[bin] ?? 0) + 1
    bins[bin] = count
    if (count > peak) { selected = bin; peak = count }
  }
  return [16 + (selected >> 6) * 32, 16 + ((selected >> 3) & 7) * 32, 16 + (selected & 7) * 32]
}

/** Approximate the falling sheet from the same lip, landing and width as
 * the foam. Sample the real horizontal current at the viewer's position. */
function water(lab: Lab, s: Settings) {
  const { sim, camera } = lab, { x, y, z } = camera.camera.position
  const { dive } = camera
  const surface = dive.active ? dive.surface : sim.poolLevel(s, x, z)
  const nearWater = clamp(1 - (y - surface) / 2)
  const flow = poolFlow(s, sim.transit, sim.time)
  const { vx, vz } = flow.velocity(x, z)
  const facing = camera.camera.matrixWorld.elements
  const against = nearWater * (vx * facing[8] + vz * facing[10])
  const floor = Math.max(-s.depth, sim.terrain?.bedHeight(x, z) ?? -s.depth)
  const bottom = nearWater && y - floor < .45
  const boundary = (dive.active || lab.pilot) && Math.abs(surface - y) < .32
  const fall = clamp(1 - y / LIP), travel = Math.sqrt(fall)
  const land = flow.land(0)
  const across = Math.max(0, Math.abs(x - lip.x - (land.x - lip.x) * travel) - fallsHalf(s)(fall))
  const distance = Math.hypot(across, z - lip.z - (land.z - lip.z) * travel, Math.max(0, y - LIP, surface - y))
  const spray = clamp(1 - distance / 1.1) * clamp(s.flow / 6) * (1 - s.freeze / 100)
  return { spray, left: Math.max(bottom || boundary ? 2 : 0, Math.round(2 * clamp(-against / 2))),
    right: Math.max(boundary ? 2 : 0, Math.round(2 * clamp(against / 2))) }
}

export function triggerFeel(options: SenseOptions, input: SenseInput | undefined, pilot: boolean, zoom: number,
  waterLeft: number, waterRight: number): SenseOutput {
  const mode = pilot ? 'Default' : options.triggers
  const force = options.resistance
  if (!force) return { left: 0, right: 0 }
  const pressure = mode === 'Pour' ? Math.round(3 * (input?.right ?? 0)) : 0
  const result: SenseOutput = {
    left: Math.min(8, force + Math.max(zoom < 0 ? 2 : 0, waterLeft)),
    right: Math.min(8, force + Math.max(zoom > 0 ? 2 : 0, waterRight, pressure)),
  }
  if (mode === 'Photo') result.rightStop = 4
  if (mode === 'Tools' || mode === 'Speed') result.leftStop = result.rightStop = mode === 'Tools' ? 5 : 7
  return result
}

export class SenseFeedback {
  private color = neutral
  private impact = 0
  private beat = -1
  private next = 0
  private loading = false
  private readyUntil = 0
  private readonly stone = (energy: number) => { this.impact = Math.max(this.impact, clamp(energy)) }
  private readonly colors = (pixels: Uint8Array) => { this.color = dominantColor(pixels) }

  reset(lab: Lab) {
    if (lab.onColors === this.colors) delete lab.onColors
    if (lab.chain.onStoneContact === this.stone) delete lab.chain.onStoneContact
    this.color = neutral
    this.impact = this.next = this.readyUntil = 0
    this.loading = false
    this.beat = -1
  }

  // Reuse the same callbacks on every visit. Nothing is registered until an
  // actual device is connected, and neither observer changes a sensor route.
  frame(lab: Lab, now: number, options: SenseOptions, input: SenseInput | undefined, zoom: number, recording: boolean) {
    if (options.lights) lab.onColors = this.colors
    else if (lab.onColors === this.colors) delete lab.onColors
    if (options.vibration) lab.chain.onStoneContact = this.stone
    else if (lab.chain.onStoneContact === this.stone) delete lab.chain.onStoneContact
    if (this.loading !== lab.switching) {
      this.loading = lab.switching
      this.readyUntil = now + 550
      this.next = this.impact = 0
    }
    if (now < this.next && !this.impact) return
    this.next = now + 32
    const { sim, pilot, camera } = lab
    const live = lab.glance
    const active = !sim.paused && !this.loading
    const state = active && (options.resistance || options.vibration) ? water(lab, live) : undefined
    const output: FeedbackFrame = triggerFeel(options, input, !!pilot, zoom, state?.left ?? 0, state?.right ?? 0)
    if (options.lights) {
      const lightning = active && !camera.reducedMotion && live.lightning && flash(live, sim.time).power > .15
      output.light = recording ? red : this.loading ? amber : now < this.readyUntil ? green : lightning ? white : this.color
    }
    if (active && options.vibration) {
      const level = options.vibration / 100
      const beat = Math.floor((lab.audio.readTick(live) ?? sim.signalTime * live.audioTempo / 15) / 4)
      const pulse = options.beat && beat > this.beat && this.beat >= 0
      this.beat = beat
      output.impact = level * this.impact
      output.beat = pulse ? level * .55 : 0
      output.strong = Math.max(output.impact, output.beat)
      output.weak = level * (state?.spray ?? 0) * (.6 + .25 * Math.sin(49 * sim.time) + .15 * Math.sin(97 * sim.time))
    }
    if (active) applySceneOutput(output, live, recording || now < this.readyUntil)
    this.impact = 0
    return output
  }
}
