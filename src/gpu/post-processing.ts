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

export function warmPost(p: ScenePipelines, s: Settings, morph: boolean) {
  const { digital, analog, filtered, drawing, effects } = filters(s)
  const passedOn = morph || effects
  if (digital) p.warm('dataBus')
  if (analog) p.warm('rack')
  if (riftActive(s)) p.warm('rescan')
  if (filtered) p.warm(passedOn ? 'displayHDR' : 'display')
  if (drawing) p.warmDrawing(passedOn || filtered ? FLOAT : p.format)
  else if (passedOn || filtered) p.warm('extended')
}

/** A mask preview bypasses grading. A photo gets its own samples. A reveal
 * source stops at linear radiance, before the shutter or any display effects. */
export function postPlan(
  s: Settings,
  film: CameraRig['film'],
  preview: GradePreview | undefined,
  source = false,
) {
  const inspecting = film ? undefined : preview
  const maskPreview = !!inspecting && inspecting.kind !== 'original'
  const filmWet = s.filmBypass ? 0 : s.filmWet / 100
  const halation = s.halation * filmWet
  return {
    ...filters(s),
    source,
    film,
    inspecting,
    maskPreview,
    filmWet,
    halation,
    scatter: !maskPreview && !!(s.bloom || halation),
    // Recording a photo tile would echo a cropped view in the next live frame.
    recording: !film && !inspecting && !source,
  }
}

type Plan = ReturnType<typeof postPlan>

interface PostFrame {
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
  private relief?: Relief
  private effects: VideoEffects | undefined
  private historyProfile = 'Original'
  private historyPolarization = 0
  history: GPUTexture | undefined

  constructor(private readonly context: BindingContext) {}

  clear() {
    this.effects?.forget()
    this.returnLoop.destroy()
    this.packets.destroy()
  }

  releaseTargets() {
    // A still capture can drop its targets without touching the live exposure.
    this.returnLoop.destroy()
    this.packets.destroy()
    this.relief?.release()
    this.effects?.rest()
  }

  destroy() {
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

  prepare(s: Settings, plan: Plan, width: number, height: number, time: number) {
    const { device } = this.context
    const { film, source, recording, digital, analog } = plan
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
    if (plan.analog) {
      const output = next(p.rack, returnReady ? this.returnLoop.texture : undefined)
      if (plan.recording) this.returnLoop.capture(cmd, output, sim.time)
    }
    if (riftActive(s)) next(p.rescan, undefined, 2 * (scanSegments + 1), Math.round(s.rackLines))
    draw(finished, finished.format === FLOAT ? p.displayHDR : p.display, source())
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
    const filtered = !maskPreview && plan.filtered
    const useEffects = !maskPreview && plan.effects
    if (useEffects) this.effects ??= new VideoEffects(device)
    else this.effects?.rest()
    const effects = useEffects ? this.effects : undefined
    const finished = effects?.input(output) ?? output
    const target = filtered ? rt.opaque : finished
    const grade = plan.drawing
      ? p.drawingOutput(target.format)
      : target.format === FLOAT
        ? p.extended
        : p.output
    draw(target, grade, bindings.finish)
    if (filtered) this.filter(cmd, s, frame, draw, finished)
    effects?.draw(cmd, output, s, film ? undefined : sim.signalTime, sim.paused, {
      film,
      ends: timer && !display ? timer.end() : {},
    })
    display?.encode(cmd, timer)
    timer?.encode(cmd)
  }
}
