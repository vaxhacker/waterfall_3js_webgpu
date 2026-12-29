import { videoPace } from '@waterfallsim/studio/scene/pace-clocks'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { bashActive, rackActive } from '@waterfallsim/studio/scene/video-rack'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'

// A recirculating signal belongs to one renderer. A/B, preview and film must
// never record over each other. Repainting a paused frame can't run the loop.
export class VideoMemory {
  texture: GPUTexture | undefined
  private time = -Infinity
  private record = false
  prepare(device: GPUDevice, w: number, h: number, time: number, active: boolean, hold = false) {
    const old = this.texture
    if (old && (!active || old.width !== w || old.height !== h || time < this.time)) this.destroy()
    if (active && !this.texture)
      this.texture = device.createTexture({
        label: 'Video return',
        size: [w, h],
        format: FLOAT,
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
    // A frozen return still needs one seed frame. prepare reports whether the pass can
    // sample an earlier capture, while record decides whether capture may replace it
    // after drawing. The first draw can write but cannot read.
    this.record = active && time > this.time && (!hold || !Number.isFinite(this.time))
    return active && Number.isFinite(this.time)
  }
  capture(cmd: GPUCommandEncoder, texture: GPUTexture, time: number) {
    if (!this.texture || !this.record) return
    cmd.copyTextureToTexture({ texture }, { texture: this.texture }, [texture.width, texture.height])
    this.time = time
  }
  destroy() {
    this.texture?.destroy()
    this.texture = undefined
    this.time = -Infinity
  }
}

// One strip per pair of sweeps. Extra samples above this count add noise
// to the trace without resolving more of the source.
export const scanSegments = 480

export function videoUniforms(
  s: Settings,
  digitalHistory: boolean,
  analogHistory: boolean,
  sim?: Pick<Simulation, 'videoPaces'>,
  time = 0,
  delayed = false,
) {
  const speed = videoPace(s)
  const shifts = sim?.videoPaces.apart(s, time)
  // Keep phase continuous when a dial moves. The vertical scan repeats every turn, but
  // dataBusFS hashes the integer packet number to choose a new pattern of broken
  // blocks. Wrapping both here would freeze the pattern.
  const field = speed.field * time + (shifts?.field ?? 0)
  const packets = speed.packets * time + (shifts?.packets ?? 0)
  const rack = rackActive(s)
  // Globals reads eight vec4s from videoPass through rescan. The rack sends phase
  // in radians and gains as fractions. Bypassing an individual rack section zeroes
  // its contribution while Settings keeps the dial values.
  return [
    +bashActive(s),
    +(rack || delayed),
    +digitalHistory,
    +analogHistory,
    s.bashSort,
    s.bashBus,
    Math.round(s.bashPlane),
    s.bashDither,
    s.bashHold,
    s.bashMosh,
    field - Math.floor(field),
    packets,
    Math.round(s.rackVoice),
    Math.round(s.rackWire),
    s.rackMix * 0.01,
    s.rackSeed,
    s.rackSyncOff ? 0 : s.rackBend * 0.01,
    s.rackSyncOff ? 0 : s.rackRoll * 0.01,
    s.rackAirOff ? 0 : s.rackSnow * 0.01,
    s.rackAirOff ? 0 : s.rackGhost * 0.01,
    s.rackColorOff ? 0 : s.rackBleed * 0.01,
    s.rackColorOff ? 0 : (s.rackPhase * Math.PI) / 180,
    s.rackFoldOff ? 0 : s.rackFold * 0.01,
    s.rackFoldOff ? 0 : s.rackEdge * 0.01,
    s.rackPatternOff ? 0 : s.rackCarrier * 0.01,
    s.rackPitch,
    s.rackLoopOff ? 0 : s.rackReturn * 0.01,
    s.rackSpin * 0.01,
    s.rackRiftOff ? 0 : s.rackLift * 0.01,
    Math.round(s.rackLines),
    +s.rackFreeze,
    scanSegments,
  ]
}
