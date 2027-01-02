import { visibleReveal } from '@waterfallsim/studio/scene/zone-effects'
import type { Exposure } from '@waterfallsim/studio/scene/photo'
import type { DisplayPass } from '@waterfallsim/studio/graphics/reconstruction'
import { DeviceBudget } from '@waterfallsim/studio/scene/device-budget'
import { incomingDimensions } from '@waterfallsim/studio/scene/performance'
import type { Frame as CameraFrame } from '@waterfallsim/studio/scene/pathfinder'
import { CameraRig } from '@waterfallsim/studio/scene/camera'
import { Simulation } from '@waterfallsim/studio/scene/dynamics'
import {
  advanceLive,
  liveSettings,
  renderSettings,
  type ChainDetector,
} from '@waterfallsim/studio/scene/modulation'
import { alignShots, cleanMix } from '@waterfallsim/studio/scene/match-cut'
import {
  morph,
  morphHints,
  isBlend,
  type SlideFrame,
  type Transition,
} from '@waterfallsim/studio/scene/slides'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import {
  videoEffectDials,
  videoEffectsActive,
  videoEffectsBetween,
} from '@waterfallsim/studio/scene/video-effects'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import { halfway, landscapes } from '@waterfallsim/studio/graphics/cache'
import { fieldKey } from '@waterfallsim/studio/graphics/field'
import type { Renderer } from '@waterfallsim/studio/graphics/renderer'
import { shadeProgram } from '@waterfallsim/studio/graphics/program-fade'
import { SwitcherPass } from '@waterfallsim/studio/graphics/switcher'
import { isLayer } from '@waterfallsim/studio/scene/switcher'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'

const stationary = new Set<string>()
/** A mesh that someone waits for goes up in so many pictures, each a few milliseconds longer. */
const uploads = 3

/** The second scene stays inside or over the first at the far end of the fader. */
const layered = ({ coverage, switcher }: SlideFrame) =>
  coverage !== undefined || (!!switcher && isLayer(switcher.name))

// The envelope distinguishes an already warm scene from one not checked yet.
type PreparedEffects = { job: ReturnType<Renderer['prefetch']> }

// Keep the arriving camera, physics, and GPU wave grid when the transition
// ends. Each stage has private clocks and writable buffers. Immutable data
// such as meshes, noise and pipelines is shared across the renderer family.
export class Stage {
  /** Keep scored runs comparable regardless of the last live frame. */
  scored = false
  fixedRays = false
  constructor(private readonly budget = new DeviceBudget()) {}
  incomingPose: CameraFrame | undefined
  camera = new CameraRig()
  sim = new Simulation()
  // Both visible worlds read the same detector. Only the active simulation
  // owns the pickup or advances its delay lines. Thumbnails stay independent.
  detector?: ChainDetector
  get arrivingSettings() {
    return this.blending ? this.blend?.target : undefined
  }
  renderer?: Renderer
  private incoming: Stage | null = null
  private planned: Settings | undefined
  /** Whether both worlds are drawn on the way to the planned one. */
  private meets = false
  /** The last landscape that a blend waited for. */
  private sought = ''
  get arriving() {
    return this.incoming
  }
  get preparing() {
    return !!this.planned
  }
  /** The next scene is ready, and the one on screen goes on alone until then. */
  get staged() {
    return this.preparing && !this.blend && !!this.incoming && !this.incoming.renderer?.uploading
  }
  private image: GPUTexture | null = null
  /** The other finished picture and the pass that joins the two, for the TOASTER. */
  private near: GPUTexture | undefined
  private switcher?: SwitcherPass | undefined
  private blendBudget = 1
  private matchLevel = 0
  private effect: SlideFrame | undefined
  private blend: SlideFrame | null = null
  private reversed: boolean | undefined
  private pendingPartner: (() => boolean) | undefined
  get waitingForPartner() {
    return !this.incoming && !!this.pendingPartner?.()
  }
  /** The end where a mix stays while its other deck cannot be shown. */
  get waitsAt() {
    return this.waitingForPartner ? this.blend?.progress : undefined
  }
  get progress() {
    return this.blend?.progress
  }
  /** The other deck of the mix would come forward. */
  crosses(incoming: boolean) {
    return this.scrubbing && this.reversed !== incoming
  }
  get scrubbing() {
    return this.reversed !== undefined
  }
  /** Nothing but one scene is on screen. */
  get single() {
    return !this.blending && !this.effect
  }
  get blending() {
    return (
      this.blend !== null &&
      (!this.scrubbing || (this.blend.progress > 0 && (layered(this.blend) || this.blend.progress < 1)))
    )
  }
  attach(renderer: Renderer) {
    this.renderer = renderer
    this.sim.terrain = renderer.terrain
    // An interrupted mix or tour can already have two running simulations.
    if (this.incoming && this.blend)
      this.incoming.attach(renderer.partner(this.budget.render(this.blend.target)))
  }
  /** Retire the device's resources without resetting the camera, simulation
   * or transition. Preparations for a future cue belong to the old device. */
  releaseGraphics() {
    this.asked = this.planned = this.pendingPartner = undefined
    this.image?.destroy()
    this.image = null
    this.releaseSwitcher()
    delete this.shutter
    this.incoming?.releaseGraphics()
    if (!this.blend) this.incoming = null
    this.renderer?.destroy()
    delete this.renderer
  }
  private arrival(target: Settings, staged = false, prepared?: LandscapeData) {
    const next = new Stage(this.budget)
    next.attach(this.renderer!.partner(this.budget.render(target), staged, prepared))
    next.camera.frame(target)
    next.camera.reducedMotion = this.camera.reducedMotion
    this.incoming = next
    return next
  }
  /** Between a stain on plain falls and clean white water lies stained white
   * water, which neither end draws. Choices change over halfway. */
  compileBetween(source: Settings, target: Settings) {
    if (!stainActive(source) && !stainActive(target)) return
    for (const at of [0.25, 0.75])
      void this.renderer?.compileScene(this.budget.render(morph(source, target, at, false)), true)
  }
  // Prepare the next cue in advance without starting its physics or camera.
  prepare(
    target: Settings,
    blending: boolean,
    remaining: number,
    dt: number,
    source?: Settings,
    waterReveal = 0,
    blends = blending && source && this.planned !== target ? this.along(source, target) : [],
  ) {
    if (!this.renderer || this.blend) return
    let effects: PreparedEffects | undefined
    if (this.planned !== target) {
      this.cancel()
      this.planned = target
      this.meets = blending
      // The next stop of a tour is chosen, not guessed. Phones build it too.
      landscapes.prefetch(target, true)
      effects = {
        job: this.renderer.prefetch(
          this.budget.render(target),
          true,
          (landscapes.compact ? [] : blends).map(s => this.budget.render(s)),
        ),
      }
      if (blending && source) this.compileBetween(source, target)
      if (blending && source && waterReveal) this.renderer.prepareWaterReveal(this.budget.render(source))
    }
    if (!this.incoming) {
      if (!landscapes.has(target)) return effects
      // A cut or fade swaps the world in place. On a phone, hold a second
      // one only for a morph, which draws both.
      if (landscapes.compact && !blending) return effects
      this.arrival(target, true).renderer!.warm(this.budget.render(target), blending)
      // Give the actual destination first priority.
      if (blending && source) this.prefetchMidway(source, target)
    }
    const frames = Math.max(1, Math.floor((remaining - 0.3) / Math.max(1 / 45, dt)))
    this.incoming?.renderer?.stageUpload(frames)
    this.incoming?.renderer?.growAhead(this.budget.render(target))
    return effects
  }
  // Interpolating from no vines or a dry mud flat can change the outgoing
  // mesh too.
  private prefetchMidway(source: Settings, target: Settings) {
    const midway = morph(source, target, 0.5, false)
    if (!this.renderer!.matches(midway)) landscapes.prefetch(midway)
  }
  /** The pictures of a blend on the way to a scene. Its own settings stay there,
   * and only those of the scene that leaves change. */
  private along(source: Settings, target: Settings, cascade = false) {
    return [target, ...morphHints(source, target, halfway, cascade)]
  }
  /** What the scene that someone waits for still lacks. */
  private asked:
    | { target: Settings; missing: (() => boolean) | undefined; steps: number; failed: boolean }
    | undefined
  /** Someone waited in this frame, so it says little about the speed of the scene. */
  awaited = false
  /** An effect of the scene that was waited for does not compile, tried twice. */
  get refused() {
    return !!this.asked?.failed
  }
  /** Whether the scene on screen has to play on before it can go over into this
   * one. Its land, its effects and what a blend draws on the way are asked for
   * once. Then its mesh goes up, a little in each frame. */
  awaits(target: Settings, mode: Transition, source: Settings, waterReveal = 0) {
    const { renderer } = this,
      blending = isBlend(mode)
    if (!renderer) return false
    const known = this.asked?.target === target
    if (!known) this.asked = undefined
    const blends =
      known || !blending
        ? []
        : mode === 'Match' || mode === 'Video transition'
          ? [target]
          : this.along(source, target, mode === 'Cascade morph')
    const effects = this.prepare(
      target,
      blending,
      0.31 + (this.asked?.steps ?? uploads) / 45,
      1 / 60,
      mode === 'Video transition' ? undefined : source,
      waterReveal,
      blends,
    )
    this.asked ??= this.ask(target, blends, renderer, effects)
    const { asked } = this
    if (this.incoming && asked.steps > 1) asked.steps--
    this.awaited = !!asked.missing?.() || !!this.incoming?.renderer?.uploading
    return this.awaited
  }
  private ask(target: Settings, blends: readonly Settings[], renderer: Renderer, first?: PreparedEffects) {
    const asked: NonNullable<typeof this.asked> = {
      target,
      missing: undefined,
      steps: uploads,
      failed: false,
    }
    // A next scene that stands already is not asked for again. A phone has room
    // for one land at a time, and that place belongs to the way there.
    const between = landscapes.compact
      ? []
      : blends.filter(s => !renderer.matches(s) && fieldKey(s) !== fieldKey(target))
    asked.missing = landscapes.requestScene(target, {
      blends,
      effects: () => {
        // A manual press just inspected this exact blend in prepare(). Reuse
        // that result once. A retry or a previously staged tour checks afresh.
        if (first) {
          const { job } = first
          first = undefined
          return job
        }
        return renderer.prefetch(
          this.budget.render(target),
          true,
          blends.map(s => this.budget.render(s)),
        )
      },
      lands: this.incoming?.renderer?.matches(target) ? between : [target, ...between],
      stands: s => !!this.incoming?.renderer?.matches(s),
      failed: () => {
        asked.failed = true
      },
    })
    return asked
  }
  /** An edit of the rock on screen is built first, and can take the place of
   * the next scene in the queue or in memory. Ask for that one again after it.
   * A blend also needs the edited rock with what the next scene adds to it. */
  replan(source: Settings) {
    if (!this.planned) return
    if (!this.incoming) landscapes.prefetch(this.planned, true)
    else if (this.meets && !this.blend) this.prefetchMidway(source, this.planned)
  }
  /** Rock was edited and a blend is to go on from there. This gives a wait for
   * the next landscape that it needs and nobody has built: the one on screen,
   * the next scene, then the one between them. One that the worker cannot
   * build is asked for only once, and then the page builds it as ever. */
  lacking(shown: Settings, from: Settings, to: Settings) {
    const { renderer } = this
    if (!renderer) return
    // A phone has room for one landscape. Hand it to the next scene before
    // another one takes its place.
    if (!this.incoming && landscapes.has(to)) this.prepare(to, true, 0, 1, shown)
    const midway = morph(from, to, 0.5, false)
    const needed = [
      !renderer.matches(shown) && shown,
      !this.incoming?.renderer?.matches(to) && to,
      !renderer.matches(midway) && midway,
    ].find(settings => settings && !landscapes.has(settings))
    const key = needed ? fieldKey(needed) : ''
    const again = key === this.sought
    this.sought = again ? '' : key
    return needed && !again ? landscapes.request(needed) : undefined
  }
  /** Someone changed a setting on the way there. It is still the same scene.
   * With its first branches it needs other land, and is drawn as it was until
   * that is built. */
  retarget(target: Settings) {
    if (this.asked && this.asked.target === this.planned) this.asked.target = target
    if (this.planned) this.planned = target
    if (!this.blend) return
    if (this.outgrown(target) && !landscapes.has(target)) landscapes.prefetch(target)
    else this.blend = { ...this.blend, target }
  }
  /** Whether the scene on its way in needs other land than it stands on. */
  outgrown(target: Settings) {
    return this.incoming?.renderer?.matches(target) === false
  }
  cancel() {
    this.asked = undefined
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
    this.releaseSwitcher()
  }
  private releaseSwitcher() {
    this.near?.destroy()
    this.near = undefined
    this.switcher?.destroy()
    this.switcher = undefined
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
      if (this.sim.waterInput) {
        this.sim.waterInput.resetWater?.()
        other.sim.waterInput = this.sim.waterInput
      } else delete other.sim.waterInput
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
    const endpoint = frame.progress === 0 || (!layered(frame) && frame.progress === 1)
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
      this.pendingPartner = landscapes.requestBeside(frame.target, frame.settings)
      this.renderer.prefetch(this.budget.render(frame.target))
    } else this.transition(frame)
  }
  transition(frame: SlideFrame, prepared?: LandscapeData) {
    if (!this.renderer) return
    this.asked = undefined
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
        if (isBlend(frame.mode) && !frame.switcher) this.incoming.renderer.takeVideoEffects(this.renderer)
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
    } else if (isBlend(frame.mode)) {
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
    if (!this.incoming && !this.waitingForPartner && landscapes.has(frame.target)) {
      this.arrival(frame.target, true).renderer!.warm(this.budget.render(frame.target), true)
      this.compileBetween(frame.settings, frame.target)
    }
    this.incoming?.renderer?.stageUpload(16)
  }
  /** When a visitor grabs the picture halfway through a tour, keep
   * whichever world is visible. Promote its running water and camera. */
  keepForeground() {
    const frame = this.blend
    if (!frame || !this.incoming || this.scrubbing) return
    const amount = frame.mode === 'Match' ? this.matchLevel : frame.progress
    if (amount < 0.5) return
    this.transition({ ...frame, settings: frame.target, complete: true, progress: 1, swap: true })
    return frame.target
  }
  private shutter?: Simulation
  /** Each interleaved tile replays the same trajectory, including both
   * endpoints of a mix. Only physical time advances. The camera, score,
   * modulation and captured parameter values stay at shutter release. */
  private expose(s: Settings, motion: NonNullable<Exposure['offset']['motion']>) {
    if (motion.first || !this.shutter) this.shutter = this.sim.forkForPhoto()
    const steps = this.shutter.advance(motion.elapsed, s, 1)
    return { sim: this.shutter, steps }
  }
  releasePhoto() {
    delete this.shutter
    if (this.incoming) delete this.incoming.shutter
    this.renderer?.releaseTargets()
    this.incoming?.renderer?.releaseTargets()
    this.image?.destroy()
    this.image = null
    this.releaseSwitcher()
  }
  private exposureSettings(s: Settings, film?: Exposure) {
    const active = this.budget.render(s)
    if (!film) return active
    return Object.assign(draftFrame(active), {
      quality: film.detail === 'Ultra' ? ('Ultra' as const) : active.quality,
      trace: !!film.plan.pathTracing || active.trace,
      // Multiple rays per pixel supply their own anti-aliasing.
      aa: film.plan.samples === 1 && active.aa,
    })
  }
  /** The tour and the live desk have independent fades. Neither can
   * accidentally bring the other back up. */
  blackout = 0
  liveBlackout = 0
  finishProgram(target: GPUTexture, opacity = Math.max(this.blackout, this.liveBlackout)) {
    if (!(opacity > 0) || !this.renderer) return
    const { device } = this.renderer
    const cmd = device.createCommandEncoder({ label: 'Program fade' })
    shadeProgram(device, cmd, target, opacity)
    device.queue.submit([cmd.finish()])
  }

  /** Return whether a visible renderer needs another frame to finish its trees. */
  draw(
    destination: GPUTexture,
    settings: Settings,
    steps: number,
    dt: number,
    offset: number,
    budgetScale = 1,
    display?: DisplayPass,
    film?: Exposure,
  ): boolean {
    const growing = this.drawPicture(destination, settings, steps, dt, offset, budgetScale, display, film)
    if (!film) this.finishProgram(destination)
    return growing
  }
  private drawPicture(
    destination: GPUTexture,
    settings: Settings,
    steps: number,
    dt: number,
    offset: number,
    budgetScale: number,
    display?: DisplayPass,
    film?: Exposure,
  ): boolean {
    const output = display?.image ?? destination
    const renderer = this.renderer!
    renderer.rayLevel = this.scored ? 3 : this.budget.rays.level
    const adaptive = !this.scored && !film && !this.fixedRays && this.budget.rays.mode === 'Auto'
    renderer.rayScale = adaptive ? this.budget.rays.scale : 1
    renderer.focusRays = adaptive
    const format = film ? 'rgba8unorm' : output.format
    const camera = film ? this.camera.exposure(film.plan, film.offset) : this.camera
    settings = this.exposureSettings(settings, film)
    const motion = film?.offset.motion
    const current = motion && this.expose(settings, motion)
    const sim = current?.sim ?? this.sim
    steps = current?.steps ?? steps
    const frame = this.blend
    const next = this.incoming
    if (frame && next && this.blending) {
      next.renderer!.rayLevel = renderer.rayLevel
      next.renderer!.rayScale = renderer.rayScale
      next.renderer!.focusRays = renderer.focusRays
      // Lock the governor's budget for each automatic transition. Long
      // A/B sessions, display resizes and captures can change resolution.
      if (!film && (!this.image || this.scrubbing || budgetScale === 1)) this.blendBudget = budgetScale
      const scale = film ? 1 : this.blendBudget
      const [width, height] = film
        ? ([output.width, output.height] as const)
        : incomingDimensions(output.width, output.height, scale)
      if (this.image && (this.image.width !== width || this.image.height !== height)) {
        this.image.destroy()
        this.image = null
      }
      if (frame.coverage && this.image) {
        this.image.destroy()
        this.image = null
      }
      let budget = 0
      if (!film && this.scrubbing) next.sim.paused = this.sim.paused
      const sample = film ? liveSettings : renderSettings
      const state = this.exposureSettings(sample(frame.target, next.sim, this.detector), film)
      const other = motion && next.expose(state, motion)
      const partner = other?.sim ?? next.sim
      if (other) budget = other.steps
      next.renderer!.syncTerrain(state, partner)
      if (!film) {
        const elapsed = this.sim.paused ? 0 : Math.min(0.1, dt)
        budget = advanceLive(next.sim, elapsed, frame.target, state, this.detector)
        if (!this.incomingPose) next.camera.advance(elapsed, state, stationary)
        next.camera.update(
          destination.width / destination.height,
          state.fov,
          offset,
          state,
          partner.terrain,
          partner,
          this.incomingPose,
          elapsed,
        )
      }
      const secondCamera = film ? next.camera.exposure(film.plan, film.offset) : next.camera
      if (frame.coverage) {
        if (this.near) this.releaseSwitcher()
        const image = visibleReveal(settings, frame.coverage)
          ? next.renderer!.render(
              output,
              secondCamera,
              partner,
              state,
              budget,
              undefined,
              format,
              undefined,
              undefined,
              { source: true, width, height },
            )
          : undefined
        renderer.render(
          output,
          camera,
          sim,
          settings,
          steps,
          undefined,
          format,
          undefined,
          display,
          image ? { source: false, coverage: frame.coverage, progress: frame.progress, image } : undefined,
        )
        return renderer.growing || (!!image && next.renderer!.growing)
      }
      this.image ??= renderer.compositeTarget(output.width, output.height, scale, !!film)
      if (frame.switcher) {
        // Each scene is finished by itself, also when the near one is the second.
        if (this.near?.width !== output.width || this.near.height !== output.height) {
          this.near?.destroy()
          this.near = renderer.compositeTarget(output.width, output.height, 1, true)
        }
        next.renderer!.render(this.image, secondCamera, partner, state, budget, undefined, format)
        renderer.render(this.near, camera, sim, settings, steps, undefined, format)
        // Scrubbing past the midpoint can swap which Stage owns the main camera.
        // Restore the original A/B order for the switcher so a wipe keeps moving in the
        // same direction through the swap.
        const [one, two] = this.reversed ? [this.image, this.near] : [this.near, this.image]
        this.switcher ??= new SwitcherPass(renderer.device)
        const cmd = renderer.device.createCommandEncoder({ label: 'Video switcher' })
        this.switcher.draw(cmd, one, two, output, frame.switcher, frame.progress, film)
        display?.encode(cmd)
        renderer.device.queue.submit([cmd.finish()])
        return renderer.growing || next.renderer!.growing
      }
      if (this.near) this.releaseSwitcher()
      const matching = frame.mode === 'Match'
      if (matching && !film) {
        const active = { rig: camera, settings, terrain: sim.terrain }
        const other = { rig: secondCamera, settings: state, terrain: partner.terrain }
        this.matchLevel = alignShots(
          this.reversed ? other : active,
          this.reversed ? active : other,
          frame.shape,
          frame.progress,
        )
      }
      // The first world joins the pictures and sends both through the mixer once.
      let [first, second] = this.reversed ? [state, settings] : [settings, state]
      if (videoEffectsActive(first) || videoEffectsActive(second)) {
        const [joins, other] = this.reversed ? [next.renderer!, renderer] : [renderer, next.renderer!]
        // Feedback belongs to the composite. Move its history to the renderer doing the
        // join, then neutralize the other input on a temporary settings frame.
        // Processing both independently would leave two trails through the transition.
        joins.takeVideoEffects(other)
        if (matching)
          first = Object.assign(draftFrame(first), videoEffectsBetween(first, second, this.matchLevel))
        second = Object.assign(draftFrame(second), videoEffectDials.defaults)
      }
      const mix = {
        image: this.image,
        shape: matching ? cleanMix : frame.shape,
        progress: matching ? this.matchLevel : frame.progress * (frame.mode === 'Cascade morph' ? -1 : 1),
      }
      // A floating point intermediate must still use the final display range.
      if (this.reversed) {
        renderer.render(this.image, camera, sim, second, steps, undefined, format)
        next.renderer!.render(output, secondCamera, partner, first, budget, mix, format, undefined, display)
      } else {
        next.renderer!.render(this.image, secondCamera, partner, second, budget, undefined, format)
        renderer.render(output, camera, sim, first, steps, mix, format, undefined, display)
      }
      return renderer.growing || next.renderer!.growing
    }
    // A blend that has arrived leaves its copies with the world that drew it.
    if (next?.renderer && !frame?.switcher && videoEffectsActive(settings))
      renderer.takeVideoEffects(next.renderer)
    renderer.render(output, camera, sim, settings, steps, undefined, format, this.effect, display)
    return renderer.growing
  }
}
