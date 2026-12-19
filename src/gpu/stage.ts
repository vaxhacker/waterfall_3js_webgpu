import { airState } from '../sim/environment'
import { CameraRig } from '../sim/camera'
import { Simulation } from '../sim/dynamics'
import { modulate } from '../sim/modulation'
import type { SlideFrame } from '../sim/slides'
import type { Settings } from '../sim/settings'
import type { Renderer } from './renderer'

const stationary = new Set<string>()

// Keep the arriving camera, physics, and GPU wave grid when the transition
// ends. Only the material atlas and immutable GPU pipelines are shared.
export class Stage {
  camera = new CameraRig()
  sim = new Simulation()
  renderer?: Renderer
  private incoming: Stage | null = null
  private image: GPUTexture | null = null
  private effect: SlideFrame | undefined
  private blend: SlideFrame | null = null
  get blending() {
    return this.blend !== null
  }
  attach(renderer: Renderer) {
    this.renderer = renderer
    this.sim.terrain = renderer.terrain
  }
  cancel() {
    this.incoming?.destroy()
    this.incoming = null
    this.effect = undefined
    this.blend = null
    this.image?.destroy()
    this.image = null
  }
  destroy() {
    this.cancel()
    this.renderer?.destroy()
  }
  transition(frame: SlideFrame) {
    if (!this.renderer) return
    this.effect =
      !frame.complete && (frame.mode === 'Cut' || frame.mode === 'Bitshift' || frame.mode === 'Ring mod')
        ? frame
        : undefined
    if (frame.swap) {
      if (this.incoming?.renderer) {
        this.renderer.destroy()
        this.camera = this.incoming.camera
        this.sim = this.incoming.sim
        this.renderer = this.incoming.renderer
        this.incoming = null
        this.cancel()
      } else {
        this.sim.clear()
        this.renderer.clear()
        this.camera.frame(frame.target)
      }
    } else if (frame.mode === 'Soft morph' || frame.mode === 'Cascade morph') {
      if (!this.incoming) {
        const next = new Stage()
        next.attach(this.renderer.partner(frame.target))
        next.camera.frame(frame.target)
        next.camera.reducedMotion = this.camera.reducedMotion
        this.incoming = next
      }
      this.blend = frame
    }
  }
  draw(output: GPUTexture, settings: Settings, steps: number, dt: number, offset: number, budgetScale = 1) {
    const renderer = this.renderer!
    const frame = this.blend
    const next = this.incoming
    if (frame && next) {
      if (
        this.image &&
        Math.abs(this.image.width * output.height - this.image.height * output.width) >
          Math.max(output.width, output.height)
      ) {
        this.image.destroy()
        this.image = null
      }
      this.image ??= renderer.compositeTarget(output.width, output.height, budgetScale)
      const elapsed = this.sim.paused ? 0 : Math.min(0.1, dt)
      const state = airState(modulate(frame.target, next.sim.signalTime), next.sim.time)
      const budget = next.sim.advance(elapsed, state)
      next.camera.advance(elapsed, state, stationary)
      next.camera.update(output.width / output.height, state.fov, offset, state)
      // A floating point intermediate must still use the final display range.
      next.renderer!.render(this.image, next.camera, next.sim, state, budget, undefined, output.format)
      renderer.render(output, this.camera, this.sim, settings, steps, {
        image: this.image,
        shape: frame.shape,
        progress: frame.progress * (frame.mode === 'Cascade morph' ? -1 : 1),
      })
    } else
      renderer.render(output, this.camera, this.sim, settings, steps, undefined, output.format, this.effect)
  }
}
