import { videoRoute, type VideoRoute } from '@waterfallsim/studio/scene/video-router'
import { VideoBus } from '@waterfallsim/studio/graphics/video-bus'
import { PicturePasses } from '@waterfallsim/studio/graphics/picture-passes'
import { photographic } from '@waterfallsim/studio/graphics/render-quality'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { drawingLooks } from '@waterfallsim/studio/scene/drawing'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { activeFilter, activeProfile } from '@waterfallsim/studio/scene/lens'
import { displayActive } from '@waterfallsim/studio/scene/philter'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { videoEffectsActive } from '@waterfallsim/studio/scene/video-effects'
import { bashActive, rackActive, riftActive } from '@waterfallsim/studio/scene/video-rack'
import type { GradePreview } from '@waterfallsim/studio/scene/zones'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { DisplayPass } from '@waterfallsim/studio/graphics/reconstruction'
import { Relief } from '@waterfallsim/studio/graphics/relief'
import type { BindingContext, SceneBindings } from '@waterfallsim/studio/graphics/scene-bindings'
import type { RenderTimer } from '@waterfallsim/studio/graphics/timer'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'
import { VideoEffects } from '@waterfallsim/studio/graphics/video-effects'
import { scanSegments, VideoMemory } from '@waterfallsim/studio/graphics/video-memory'

/** Warming and drawing must agree on both the pipeline and its output format. */
function filters(s: Settings) {
  const digital = bashActive(s)
  const analog = rackActive(s)
  const filtered = digital || analog || displayActive(s)
  const drawing = drawingLooks.some(mode => mode === s.look)
  return { digital, analog, filtered, drawing, effects: videoEffectsActive(s) }
}

function usesBus(route: VideoRoute, echo: boolean, recorder: boolean) {
  return (
    route.program !== 5 ||
    route.mix > 0 ||
    route.fx !== 4 ||
    (recorder && route.record < 6) ||
    (echo && route.tape >= 3)
  )
}

// Skip optional effects only while the current picture cannot use them.
// The camera can cross the water line independently of the saved setting.
export function needsPostExtras(s: Settings, diving = s.diveEnabled, quick = true) {
  return (
    !photographic(s) ||
    diving ||
    s.diveEnabled ||
    (quick && (s.ao || !!s.flare || !!s.lampFlare)) ||
    s.demo !== 'Off' ||
    !!(s.monoMix || s.etchMix || s.colorBands || s.glowInk || s.diagram) ||
    !!s.bowVeil ||
    !!(s.glitch || s.julia || s.soap || s.interference || s.saverDim || s.saverSpot)
  )
}

// A blend writes to a floating-point plate. Keep the same photographic
// program as the canvas when neither view requires extra finishing effects.
function extendedFinish(p: ScenePipelines, s: Settings, diving: boolean) {
  return p.plain && !p.quick && !needsPostExtras(s, diving, false) ? 'plainExtended' : 'extended'
}

export function warmPost(p: ScenePipelines, s: Settings, morph: boolean) {
  const { digital, analog, filtered, drawing, effects } = filters(s)
  // An active router grades the picture into a floating-point plate.
  const switching = usesBus(videoRoute(s), !!s.dubMix, false)
  const passedOn = morph || effects || switching
  if (digital) p.warm('dataBus')
  if (analog) p.warm('rack')
  if (riftActive(s)) p.warm('rescan')
  if (filtered || switching || s.dubMix) p.warm(passedOn ? 'displayHDR' : 'display')
  if (drawing) p.warmDrawing(passedOn || filtered || s.dubMix ? FLOAT : p.format)
  else if (passedOn || filtered || s.dubMix) p.warm(extendedFinish(p, s, s.diveEnabled))
  else if (p.plain && needsPostExtras(s, s.diveEnabled, p.quick)) p.warm('completeOutput')
}

/** A mask preview bypasses grading. A photo gets its own samples. A reveal
 * source stops at linear radiance, before the shutter or any display effects. */
export function postPlan(
  s: Settings,
  film: CameraRig['film'],
  preview: GradePreview | undefined,
  source = false,
  previewMonitor = false,
  recordingMonitor = false,
) {
  const inspecting = film ? undefined : preview
  const maskPreview = !!inspecting && inspecting.kind !== 'original'
  const filmWet = s.filmBypass ? 0 : s.filmWet / 100
  const halation = s.halation * filmWet
  const recording = !film && !inspecting && !source
  const echo = recording && !!s.dubMix
  const route = videoRoute(s)
  const switching = recording && usesBus(route, echo, recordingMonitor)
  return {
    ...filters(s),
    echo,
    route,
    switching,
    previewMonitor,
    recordingMonitor,
    source,
    film,
    inspecting,
    maskPreview,
    filmWet,
    halation,
    scatter: !maskPreview && !!(s.bloom || halation),
    // Recording a photo tile would echo a cropped view in the next live frame.
    recording,
  }
}

type Plan = ReturnType<typeof postPlan>

interface PostFrame {
  diving: boolean
  plan: Plan
  sim: Pick<Simulation, 'time' | 'signalTime' | 'paused'>
  bindings: SceneBindings
  sends: Float32Array
  columns: number
  moonBeam: number
  packetReady: boolean
  returnReady: boolean
  display: DisplayPass | undefined
  timer: RenderTimer | undefined
}

type Draw = (
  target: GPUTexture,
  pipeline: GPURenderPipeline,
  inputs: GPUBindGroup,
  vertices?: number,
  instances?: number,
) => void

/** Temporal resources belong to one scene. A held strobe or feedback image
 * can follow a transition explicitly. Each camera keeps its own exposure. */
export class PostProcessing {
  private readonly packets = new VideoMemory()
  private readonly returnLoop = new VideoMemory()
  private picturePasses?: PicturePasses
  private bus?: VideoBus
  private activeBus: VideoBus | undefined
  private cue: GPUTexture | undefined
  get previewTexture() {
    return this.activeBus?.preview ?? this.cue
  }
  get recordingTexture() {
    return this.activeBus?.recorder
  }

  private releasePicture() {
    this.cue = undefined
    this.picturePasses?.release()
    this.bus?.release()
    this.activeBus = undefined
  }

  private relief?: Relief
  private effects: VideoEffects | undefined
  private historyProfile = 'Original'
  private historyPolarization = 0
  history: GPUTexture | undefined

  constructor(private readonly context: BindingContext) {}

  clear() {
    this.releasePicture()
    this.effects?.forget()
    this.returnLoop.destroy()
    this.packets.destroy()
  }

  releaseTargets() {
    this.releasePicture()
    // A still capture can drop its targets without touching the live exposure.
    this.returnLoop.destroy()
    this.packets.destroy()
    this.relief?.release()
    this.effects?.rest()
  }

  destroy() {
    this.cue = undefined
    this.picturePasses?.destroy()
    this.bus?.destroy()
    this.activeBus = undefined
    this.packets.destroy()
    this.returnLoop.destroy()
    this.history?.destroy()
    this.relief?.destroy()
    this.effects?.destroy()
  }

  takeEffects(previous: PostProcessing) {
    if (this.effects?.busy || !previous.effects?.busy) return
    const idle = this.effects
    this.effects = previous.effects
    previous.effects = idle
    this.effects.resume()
  }

  prepare(s: Settings, plan: Plan, width: number, height: number, time: number, signalTime: number) {
    const { device } = this.context
    const { film, source, recording, digital, analog } = plan
    if (plan.switching) this.bus ??= new VideoBus(device)
    this.activeBus = plan.switching ? this.bus : undefined
    this.cue = undefined
    if (this.activeBus)
      this.activeBus.prepare(
        plan.route,
        width,
        height,
        signalTime,
        false, // A monitor alone never needs a full-size tap.
        plan.recordingMonitor,
        plan.echo,
        plan.effects,
      )
    else if (recording) this.bus?.release()
    const { history } = this
    if (!film && history && (!s.shutter || history.width !== width || history.height !== height)) {
      history.destroy()
      this.history = undefined
    }
    if (!film && !source && s.shutter && !this.history) {
      this.history = device.createTexture({
        label: 'Exposure history',
        size: [width, height],
        format: FLOAT,
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
    }
    // The shutter retains unwarped scene light. Only changes to the
    // objective or pool polarization invalidate that light during grading.
    let resetExposure = false
    if (recording && s.shutter) {
      const profile = activeProfile(s)
      const polarization = activeFilter(s) === 'Circular polarizer' ? s.filterStrength : 0
      resetExposure = profile !== this.historyProfile || polarization !== this.historyPolarization
      this.historyProfile = profile
      this.historyPolarization = polarization
    }
    const packetReady =
      recording && this.packets.prepare(device, width, height, time, digital && !!(s.bashHold || s.bashMosh))
    const returnReady =
      recording &&
      this.returnLoop.prepare(
        device,
        width,
        height,
        time,
        analog && !s.rackLoopOff && !!s.rackReturn,
        s.rackFreeze,
      )
    return { packetReady, returnReady, resetExposure }
  }

  private shade(cmd: GPUCommandEncoder, s: Settings, { plan, bindings, sends }: PostFrame) {
    const { device, uniforms } = this.context
    const {
      rt,
      inputs: { masks },
    } = bindings
    const relief = {
      contact: s.contactShade / 100,
      local: (s.localContrast / 100) * plan.filmWet,
      reach: (s.bloomReach / 100) * (s.bloom / defaults.bloom),
    }
    if (plan.maskPreview || !(relief.contact || relief.local || relief.reach)) {
      this.relief?.rest()
      return
    }
    this.relief ??= new Relief(device, uniforms[0])
    // The first bit and the first eight levels belong to Bloom.
    const bloom = (sends[0] ?? 0) & 1
    const zones = masks && bloom ? { maps: masks, levels: sends.slice(4, 12) } : undefined
    this.relief.draw(cmd, rt.color, rt.depth, rt.opaque, relief, zones)
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [rt.color.width, rt.color.height])
  }

  /** Grading writes the opaque target. Each subsequent effect reads the
   * last output and writes the other target. No third scene-sized copy. */
  private filter(cmd: GPUCommandEncoder, s: Settings, frame: PostFrame, draw: Draw, finished: GPUTexture) {
    const { p } = this.context
    const { sim, bindings, plan, packetReady, returnReady } = frame
    const { rt } = bindings
    // Grading starts in opaque. An odd number of inserts leaves the result in
    // color. The finish binding reads color and the display binding reads opaque.
    let fromColor = false
    const source = () => (fromColor ? bindings.finish : bindings.display)
    const next = (
      pipeline: GPURenderPipeline,
      memory?: GPUTexture,
      vertices?: number,
      instances?: number,
    ) => {
      const output = fromColor ? rt.opaque : rt.color
      const group = memory ? bindings.processor(fromColor, memory) : source()
      draw(output, pipeline, group, vertices, instances)
      fromColor = !fromColor
      return output
    }
    if (plan.digital) {
      const output = next(p.dataBus, packetReady ? this.packets.texture : undefined)
      if (plan.recording) this.packets.capture(cmd, output, sim.time)
    }
    const picture = () => (fromColor ? rt.color : rt.opaque)
    this.tap(cmd, plan, 1, picture())
    if (plan.echo && Math.round(s.routerSource) === 1) this.picturePasses!.pickup(cmd, picture(), false)
    if (plan.analog) {
      const output = next(p.rack, returnReady ? this.returnLoop.texture : undefined)
      if (plan.recording) this.returnLoop.capture(cmd, output, sim.time)
    }
    if (riftActive(s)) next(p.rescan, undefined, 2 * (scanSegments + 1), Math.round(s.rackLines))
    this.tap(cmd, plan, 2, picture())
    let writeReturn: ((feed: GPUTexture) => void) | undefined
    if (plan.echo) {
      writeReturn = this.picturePasses!.echo(
        cmd,
        picture(),
        fromColor ? rt.opaque : rt.color,
        s,
        sim.signalTime,
      )
      fromColor = !fromColor
    }
    this.tap(cmd, plan, 3, picture())
    draw(finished, finished.format === FLOAT ? p.displayHDR : p.display, source())
    return writeReturn
  }

  // Read each stage before the next pass reuses its surface. Reuse a full
  // plate when a transition, recording or feedback already needs one.
  private tap(cmd: GPUCommandEncoder, plan: Plan, stage: number, picture: GPUTexture) {
    this.activeBus?.tap(cmd, stage, picture)
    if (plan.recording && plan.previewMonitor && plan.route.preview === stage && !this.activeBus?.preview) {
      this.picturePasses ??= new PicturePasses(this.context.device)
      this.cue = this.picturePasses.pickup(cmd, picture, stage === 0, 'preview')
    }
  }

  encode(cmd: GPUCommandEncoder, output: GPUTexture, s: Settings, frame: PostFrame) {
    const { p, device, view } = this.context
    const { bindings, plan, timer, display, sim, columns, moonBeam } = frame
    const { rt } = bindings
    const { film, maskPreview, scatter, halation } = plan

    // Glass has finished reading the opaque target. Relief belongs to the
    // scene, including when it is refracted by another layer.
    this.shade(cmd, s, frame)
    if (plan.source) return

    const { echo } = plan
    const blur = plan.recording && !!(s.lensMotion || s.lensDrag || s.lensTwirl || s.lensRush)
    if (blur || echo) this.picturePasses ??= new PicturePasses(device)
    if (plan.recording) this.picturePasses?.release(blur, echo, plan.previewMonitor && plan.route.preview < 4)
    if (blur) this.picturePasses!.blur(cmd, rt.color, rt.opaque, s, sim.signalTime)

    const draw: Draw = (target, pipeline, inputs, vertices = 3, instances = 1) => {
      const pass = cmd.beginRenderPass({
        label: pipeline.label,
        ...(timer && !display && target === output ? timer.end() : {}),
        colorAttachments: [
          { view: view(target), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] },
        ],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bindings.post)
      pass.setBindGroup(1, inputs)
      pass.draw(vertices, instances)
      pass.end()
    }
    if (plan.recording && this.history && bindings.shutter) {
      draw(rt.opaque, p.shutter, bindings.shutter)
      cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: this.history }, [
        rt.color.width,
        rt.color.height,
      ])
    }
    if (!maskPreview && (s.bloom || s.shafts || columns || moonBeam || halation || s.lampMist)) {
      if (scatter) {
        if (!rt.horizontalGlow) throw new Error('Bloom needs a horizontal blur target')
        draw(rt.glow, p.highlights, bindings.bright)
        draw(rt.horizontalGlow, p.horizontalGlow, bindings.horizontalGlow)
      }
      // Finish the vertical blur before adding shafts and haze.
      draw(rt.glow, p.bloom, bindings.verticalGlow)
    }

    // The shutter retains scene light and bloom spreads it. With inserts, alpha
    // carries the transition weight to display. Otherwise finish mixes both shots.
    const bus = this.activeBus
    const filtered = !maskPreview && (plan.filtered || echo || !!bus)
    const useEffects = !maskPreview && plan.effects
    if (useEffects) this.effects ??= new VideoEffects(device)
    else this.effects?.rest()
    const effects = useEffects ? this.effects : undefined
    const fxInput = effects?.input(output)
    const finished = bus?.filtered ?? fxInput ?? output
    const target = filtered ? rt.opaque : finished
    const grade = plan.drawing
      ? p.drawingOutput(target.format)
      : target.format === FLOAT
        ? p[extendedFinish(p, s, frame.diving)]
        : p.plain && needsPostExtras(s, frame.diving, p.quick)
          ? p.completeOutput
          : p.output
    // With no inserts, Bash through Filter share the graded picture.
    // FX and the final picture use the monitor's normal output fallback.
    if (plan.recording && plan.previewMonitor && !bus && plan.route.preview < 5) this.cue = fxInput
    this.tap(cmd, plan, 0, rt.color)
    if (echo && Math.round(s.routerSource) === 2) this.picturePasses!.pickup(cmd, rt.color, true)
    draw(target, grade, bindings.finish)
    const writeReturn = filtered ? this.filter(cmd, s, frame, draw, finished) : undefined
    if (bus && fxInput) bus.send(cmd, fxInput)
    effects?.draw(cmd, bus?.effectTarget ?? output, s, film ? undefined : sim.signalTime, sim.paused, {
      film,
      ends: timer && !display && !bus ? timer.end() : {},
    })
    if (bus) {
      bus.finish(cmd, output, !!effects, timer && !display ? timer.end() : {})
      writeReturn?.(bus.tape)
    }
    display?.encode(cmd, timer)
    timer?.encode(cmd)
  }
}
