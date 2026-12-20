import type { DisplayPass } from './reconstruction'
import { DeviceBudget } from '../sim/device-budget'
import { incomingDimensions } from '../sim/performance'
import { CameraRig } from '../sim/camera'
import { Simulation } from '../sim/dynamics'
import { advanceLive, liveSettings } from '../sim/modulation'
import { morph, type SlideFrame } from '../sim/slides'
import type { Settings } from '../sim/settings'
import { landscapes } from './cache'
import type { Renderer } from './renderer'
import type { LandscapeData } from './preparation'

const stationary = new Set<string>()

// Keep the arriving camera, physics, and GPU wave grid when the transition
// ends. Each stage has private clocks and writable buffers. Immutable data
// such as meshes, noise and pipelines is shared across the renderer family.
export class Stage {
  constructor(private readonly budget = new DeviceBudget()) {}
  camera = new CameraRig()
  sim = new Simulation()
  renderer?: Renderer
  private incoming: Stage | null = null
  private planned: Settings | undefined
  get arriving() {
    return this.incoming
  }
  get preparing() {
    return !!this.planned
  }
  private image: GPUTexture | null = null
  private blendBudget = 1
  private effect: SlideFrame | undefined
  private blend: SlideFrame | null = null
  private reversed: boolean | undefined
  private pendingPartner: (() => boolean) | undefined
  get waitingForPartner() {
    return !this.incoming && !!this.pendingPartner?.()
  }
  get scrubbing() {
    return this.reversed !== undefined
  }
  get blending() {
    return this.blend !== null && (!this.scrubbing || (this.blend.progress > 0 && this.blend.progress < 1))
  }
  attach(renderer: Renderer) {
    this.renderer = renderer
    this.sim.terrain = renderer.terrain
  }
  private arrival(target: Settings, staged = false, prepared?: LandscapeData) {
    const next = new Stage(this.budget)
    next.attach(this.renderer!.partner(this.budget.render(target), staged, prepared))
    next.camera.frame(target)
    next.camera.reducedMotion = this.camera.reducedMotion
    this.incoming = next
    return next
  }
  // Prepare the next cue in advance without starting its physics or camera.
  prepare(target: Settings, blending: boolean, remaining: number, dt: number, source?: Settings) {
    if (!this.renderer || this.blend) return
    if (this.planned !== target) {
      this.cancel()
      this.planned = target
      landscapes.prefetch(target)
      this.renderer.prefetch(target)
    }
    if (!this.incoming) {
      if (!landscapes.has(target)) return
      this.arrival(target, true).renderer!.warm(this.budget.render(target), blending)
      // Interpolating from no vines or a dry mud flat can change the
      // outgoing mesh too. Give the actual destination first priority.
      if (blending && source) {
        const midway = morph(source, target, 0.5, false)
        if (!this.renderer.matches(midway)) landscapes.prefetch(midway)
      }
    }
    const frames = Math.max(1, Math.floor((remaining - 0.3) / Math.max(1 / 45, dt)))
    this.incoming?.renderer?.stageUpload(frames)
  }
  cancel() {
    this.planned = undefined
    this.pendingPartner = undefined
    if (this.reversed && this.incoming?.renderer) this.renderer?.takeTargets(this.incoming.renderer)
    this.incoming?.destroy()
    this.incoming = null
    this.effect = undefined
    this.blend = null
    this.reversed = undefined
    this.image?.destroy()
    this.image = null
  }
  destroy() {
    this.cancel()
    this.renderer?.destroy()
  }
  // The nearer scene receives camera moves, tool input and the detector. Crossing
  // centre exchanges ownership of the two live stages, never their contents.
  // The shader still composites in its original order, even on a reversal.
  scrub(frame: SlideFrame, replace?: 'active' | 'other') {
    if (!this.renderer) return
    if (!this.scrubbing) this.cancel()
    else if (this.reversed !== frame.incoming) {
      const other = this.incoming ?? this.arrival(frame.settings)
      other.sim.paused = this.sim.paused
      // The detector follows the active simulation, even when a manual
      // pointer event swaps the stages between two animation frames.
      if (this.sim.waterInput) other.sim.waterInput = this.sim.waterInput
      else delete other.sim.waterInput
      delete this.sim.waterInput
      const { camera, sim, renderer } = this
      this.camera = other.camera
      this.sim = other.sim
      this.renderer = other.renderer!
      other.camera = camera
      other.sim = sim
      other.renderer = renderer
    }
    this.reversed = frame.incoming
    const endpoint = frame.progress === 0 || frame.progress === 1
    if (replace === 'other' && endpoint && this.incoming && !this.incoming.renderer!.matches(frame.target)) {
      this.incoming.destroy()
      this.incoming = null
    }
    const stage = replace === 'active' ? this : this.incoming
    if (replace && stage) {
      stage.sim.clear()
      stage.renderer?.clear()
      stage.camera.frame(replace === 'active' ? frame.settings : frame.target)
    }
    if (!this.incoming && endpoint) {
      // Opening the strip never blocks on building a hidden landscape.
      this.blend = frame
      this.pendingPartner = landscapes.request(frame.target)
      this.renderer.prefetch(frame.target)
    } else this.transition(frame)
  }
  transition(frame: SlideFrame, prepared?: LandscapeData) {
    if (!this.renderer) return
    if (this.planned && this.planned !== frame.target) this.cancel()
    const effect =
      !frame.complete &&
      (frame.mode === 'Cut' ||
        frame.mode === 'Fade' ||
        frame.mode === 'Bitshift' ||
        frame.mode === 'Ring mod')
        ? frame
        : undefined
    if (frame.swap) {
      if (this.incoming?.renderer) {
        this.incoming.renderer.takeTargets(this.renderer)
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
      if (!this.incoming) this.arrival(frame.target, false, prepared)
      this.blend = frame
    }
    this.effect = effect
  }
  // A paused A/B strip still receives animation callbacks. Warm its hidden
  // endpoint without advancing either clock or submitting any draws.
  warmHidden() {
    const frame = this.blend
    if (!frame || this.blending) return
    if (!this.incoming && landscapes.has(frame.target))
      this.arrival(frame.target, true).renderer!.warm(this.budget.render(frame.target), true)
    this.incoming?.renderer?.stageUpload(16)
  }
  draw(
    destination: GPUTexture,
    settings: Settings,
    steps: number,
    dt: number,
    offset: number,
    budgetScale = 1,
    display?: DisplayPass,
  ) {
    const output = display?.image ?? destination
    const renderer = this.renderer!
    settings = this.budget.render(settings)
    const frame = this.blend
    const next = this.incoming
    if (frame && next && this.blending) {
      // Lock the governor's budget for each automatic transition. Long
      // A/B sessions, display resizes and captures can change resolution.
      if (!this.image || this.scrubbing || budgetScale === 1) this.blendBudget = budgetScale
      const [width, height] = incomingDimensions(output.width, output.height, this.blendBudget)
      if (this.image && (this.image.width !== width || this.image.height !== height)) {
        this.image.destroy()
        this.image = null
      }
      this.image ??= renderer.compositeTarget(output.width, output.height, this.blendBudget)
      const elapsed = this.sim.paused ? 0 : Math.min(0.1, dt)
      if (this.scrubbing) next.sim.paused = this.sim.paused
      const state = this.budget.render(liveSettings(frame.target, next.sim))
      next.renderer!.syncTerrain(state, next.sim)
      const budget = advanceLive(next.sim, elapsed, frame.target, state)
      next.camera.advance(elapsed, state, stationary)
      next.camera.update(destination.width / destination.height, state.fov, offset, state)
      const mix = {
        image: this.image,
        shape: frame.shape,
        progress: frame.progress * (frame.mode === 'Cascade morph' ? -1 : 1),
      }
      // A floating point intermediate must still use the final display range.
      if (this.reversed) {
        renderer.render(this.image, this.camera, this.sim, settings, steps, undefined, output.format)
        next.renderer!.render(
          output,
          next.camera,
          next.sim,
          state,
          budget,
          mix,
          output.format,
          undefined,
          display,
        )
      } else {
        next.renderer!.render(this.image, next.camera, next.sim, state, budget, undefined, output.format)
        renderer.render(
          output,
          this.camera,
          this.sim,
          settings,
          steps,
          mix,
          output.format,
          undefined,
          display,
        )
      }
    } else
      renderer.render(
        output,
        this.camera,
        this.sim,
        settings,
        steps,
        undefined,
        output.format,
        this.effect,
        display,
      )
  }
}
