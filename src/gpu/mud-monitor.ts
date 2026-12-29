import { mostVents, MudBoil, type MudView, mudView } from '@waterfallsim/studio/scene/mud-basin'
import { logger } from '@waterfallsim/studio/scene/event-log'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import code from './mud.wgsl'
import { fastest } from '@waterfallsim/studio/graphics/window-stage'
import shader from './monitors/mud.wgsl'

/** What a window asks for with every picture of its mud basin. */
export interface MudShot {
  readonly mud: 'example'
  /** The settings as they are right now, with automation and morphs. */
  settings(): Settings
  /** The canvas in device pixels. Nothing is drawn without a size. */
  size(): { across: number; down: number }
  /** The vent in the hand or under the pointer, or -1. */
  held(): number
  failed(): void
  /** Makes the picture. The window brings this code along, so the start of the page never loads it. */
  open(canvas: HTMLCanvasElement): MudMonitor
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

/** The most pixels that are worth drawing, and how many of them a pixel of the window gets each way. */
const largest = 900_000,
  finer = 1.4
/** The map of the basin from above, in pixels and in meters of the basin. */
const map = { across: 832, down: 544, x: -4.1, z: -3.35, width: 8.2, depth: 5.4 } as const
const grain = { size: 256, levels: 7 } as const
/** Pieces of mud a burst throws, and clouds of vapor over a vent. The shader has the same numbers. */
export const clods = 8,
  puffs = 7
const numbers = 28 + 4 * mostVents + mostVents
const HEIGHT: GPUTextureFormat = 'rgba16float',
  FAR: GPUTextureFormat = 'r32float'

type Pass = 'land' | 'slope' | 'mud' | 'clod' | 'vapor'
interface Kept {
  readonly device: GPUDevice
  readonly look: GPUBuffer
  readonly grain: GPUTexture
  readonly land: GPUTexture
  readonly slopes: GPUTexture
  readonly around: GPUSampler
  readonly smoothly: GPUSampler
  readonly pipes: Record<Pass, GPURenderPipeline>
  readonly groups: Record<'land' | 'slope' | 'mud', GPUBindGroup>
}
interface Images {
  readonly color: GPUTexture
  readonly far: GPUTexture
  readonly air: Record<'clod' | 'vapor', GPUBindGroup>
}

/** The numbers of the shader, in the order of its struct. */
export function mudNumbers(
  out: Float32Array,
  boil: MudBoil,
  view: MudView,
  s: Settings,
  time: number,
  held: number,
  across: number,
) {
  out.set([...view.eye, time], 0)
  out.set([...view.right, boil.count], 4)
  // The bubbles come up with the first heat and sink with the last.
  out.set([...view.up, Math.min(1, boil.heat / 0.16)], 8)
  out.set([...view.forward, boil.ice], 12)
  out.set([map.x, map.z, map.width, map.depth], 16)
  out.set([s.clay, s.mineral, s.vapor * boil.heat, s.wind], 20)
  out.set([boil.kick, s.gravity, held, across], 24)
  out.set(boil.vents, 28)
  out.set(boil.spans, 28 + 4 * mostVents)
  return out
}

/** A mud basin of its own, the same over every scene, that boils the way the
 * settings say. It has its own small shaders, waits for them without holding up
 * the picture of the scene, and stops with its canvas. */
export class MudMonitor {
  /** How lab.ts tells it from the other pictures. */
  readonly mud = true
  private readonly display: InstrumentDisplay
  private readonly boil = new MudBoil()
  private readonly numbers = new Float32Array(numbers)
  private readonly shown = new Float32Array(numbers)
  private device: GPUDevice | undefined
  private kept: Kept | undefined
  private images: Images | undefined
  private waiting = false
  private stopped = false
  private last = -Infinity
  /** The time of the scene at the last picture, and the seconds this basin has run. */
  private clock: number | undefined
  private seconds = 0
  /** A resting scene owes this window its final picture. */
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: MudShot,
  ) {
    this.display = new InstrumentDisplay(canvas, 'Mud basin', shader)
  }

  /** `time` is the clock of the scene, which stands still while it is paused. */
  paint(device: GPUDevice, force: boolean, time: number) {
    if (this.stopped) return
    if (this.device !== device) this.release()
    this.device = device
    if (!this.kept) {
      void this.prepare(device)
      return
    }
    const now = performance.now()
    this.deferred = !force && now - this.last < 1000 / fastest
    if (this.deferred) return
    const { across, down } = this.shot.size()
    if (!(across > 0 && down > 0)) return
    try {
      const scale = Math.min(finer, Math.sqrt(largest / (across * down)))
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      this.step(time)
      mudNumbers(
        this.numbers,
        this.boil,
        mudView(across / down),
        this.shot.settings(),
        this.seconds,
        this.shot.held(),
        width,
      )
      // Cold mud lies still, and then the last picture will do.
      if (
        !force &&
        this.images?.color.width === width &&
        this.numbers.every((value, i) => value === this.shown[i])
      )
        return
      this.shown.set(this.numbers)
      this.display.draw(device, this.draw(this.kept, width, height), across, down, true)
      this.last = now
    } catch (error) {
      this.fail(error)
    }
  }
  private step(time: number) {
    const passed = this.clock === undefined ? 0 : time - this.clock,
      s = this.shot.settings()
    this.clock = time
    // Another scene begins at another time, and a window that was away goes on where it stopped.
    const dt = Math.min(0.1, Math.max(0, passed))
    this.boil.advance(s, dt)
    if (this.boil.heat) this.seconds = (this.seconds + dt) % 36_000
  }

  private draw(kept: Kept, width: number, height: number) {
    const { device, pipes, groups } = kept,
      { color, far, air } = this.picture(kept, width, height)
    device.queue.writeBuffer(kept.look, 0, this.numbers)
    const cmd = device.createCommandEncoder({ label: 'Mud basin' })
    const pass = (
      label: string,
      targets: GPUTexture[],
      loadOp: GPULoadOp,
      draw: (pass: GPURenderPassEncoder) => void,
    ) => {
      const encoder = cmd.beginRenderPass({
        label,
        colorAttachments: targets.map(target => ({
          view: target.createView(),
          loadOp,
          storeOp: 'store' as const,
        })),
      })
      draw(encoder)
      encoder.end()
    }
    const cover = (name: 'land' | 'slope' | 'mud') => (encoder: GPURenderPassEncoder) => {
      encoder.setPipeline(pipes[name])
      encoder.setBindGroup(0, groups[name])
      encoder.draw(3)
    }
    pass('Mud from above', [kept.land], 'clear', cover('land'))
    pass('Slopes of the mud', [kept.slopes], 'clear', cover('slope'))
    pass('Mud', [color, far], 'clear', cover('mud'))
    if (this.boil.heat)
      pass('Over the mud', [color], 'load', encoder => {
        encoder.setPipeline(pipes.clod)
        encoder.setBindGroup(0, air.clod)
        encoder.draw(6, this.boil.count * clods)
        encoder.setPipeline(pipes.vapor)
        encoder.setBindGroup(0, air.vapor)
        encoder.draw(6, this.boil.count * puffs)
      })
    device.queue.submit([cmd.finish()])
    return color
  }

  private picture({ device, pipes, look, grain, around }: Kept, width: number, height: number) {
    const { images } = this
    if (images?.color.width === width && images.color.height === height) return images
    images?.color.destroy()
    images?.far.destroy()
    const image = (label: string, format: GPUTextureFormat) =>
      device.createTexture({
        label,
        format,
        size: [width, height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    const color = image('Mud basin', HEIGHT),
      far = image('Distance to the mud', FAR)
    const group = (name: 'clod' | 'vapor') =>
      device.createBindGroup({
        layout: pipes[name].getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: look } },
          { binding: 1, resource: grain.createView() },
          { binding: 2, resource: around },
          { binding: 6, resource: far.createView() },
        ],
      })
    this.images = { color, far, air: { clod: group('clod'), vapor: group('vapor') } }
    return this.images
  }

  private async prepare(device: GPUDevice) {
    if (this.waiting) return
    this.waiting = true
    try {
      const module = device.createShaderModule({ label: 'Mud basin', code })
      const pipe = (label: string, vertex: string, fragment: string, targets: GPUColorTargetState[]) =>
        device.createRenderPipelineAsync({
          label,
          layout: 'auto',
          vertex: { module, entryPoint: vertex },
          fragment: { module, entryPoint: fragment, targets },
        })
      const over: GPUBlendState = {
        color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
        alpha: { srcFactor: 'zero', dstFactor: 'one' },
      }
      const [noise, land, slope, mud, clod, vapor] = await Promise.all([
        pipe('Grain of the mud', 'whole', 'grainFS', [{ format: 'rgba8unorm' }]),
        pipe('Mud from above', 'whole', 'landFS', [{ format: HEIGHT }]),
        pipe('Slopes of the mud', 'whole', 'slopeFS', [{ format: HEIGHT }]),
        pipe('Mud', 'whole', 'mudFS', [{ format: HEIGHT }, { format: FAR }]),
        pipe('Thrown mud', 'clodVS', 'clodFS', [{ format: HEIGHT, blend: over }]),
        pipe('Vapor over the mud', 'vaporVS', 'vaporFS', [{ format: HEIGHT, blend: over }]),
      ])
      // The window may have closed, or the graphics card gone, in the meantime.
      if (this.device !== device || this.stopped) return
      this.kept = this.keep(device, noise, { land, slope, mud, clod, vapor })
      this.shot.refresh?.()
    } catch (error) {
      if (this.device === device) this.fail(error)
    } finally {
      this.waiting = false
    }
  }
  private keep(device: GPUDevice, noise: GPURenderPipeline, pipes: Kept['pipes']): Kept {
    const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    const from = (label: string) =>
      device.createTexture({ label, format: HEIGHT, size: [map.across, map.down], usage })
    const land = from('Mud from above'),
      slopes = from('Slopes of the mud')
    const tile = device.createTexture({
      label: 'Grain of the mud',
      format: 'rgba8unorm',
      size: [grain.size, grain.size],
      mipLevelCount: grain.levels,
      usage,
    })
    const look = device.createBuffer({
      label: 'Mud basin',
      size: this.numbers.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const around = device.createSampler({
      addressModeU: 'repeat',
      addressModeV: 'repeat',
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
    })
    const smoothly = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    // Each level is worked out by itself: fewer pixels of the same noise.
    const cmd = device.createCommandEncoder({ label: 'Grain of the mud' })
    for (let level = 0; level < grain.levels; level++) {
      const pass = cmd.beginRenderPass({
        colorAttachments: [
          {
            view: tile.createView({ baseMipLevel: level, mipLevelCount: 1 }),
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
      })
      pass.setPipeline(noise)
      pass.draw(3)
      pass.end()
    }
    device.queue.submit([cmd.finish()])
    const first = { binding: 0, resource: { buffer: look } }
    const shared = [first, { binding: 1, resource: tile.createView() }, { binding: 2, resource: around }]
    const lie = { binding: 3, resource: land.createView() },
      even = { binding: 4, resource: smoothly }
    const group = (name: 'land' | 'slope' | 'mud', entries: GPUBindGroupEntry[]) =>
      device.createBindGroup({ layout: pipes[name].getBindGroupLayout(0), entries })
    return {
      device,
      look,
      grain: tile,
      land,
      slopes,
      around,
      smoothly,
      pipes,
      groups: {
        land: group('land', shared),
        slope: group('slope', [first, lie, even]),
        mud: group('mud', [...shared, lie, even, { binding: 5, resource: slopes.createView() }]),
      },
    }
  }
  private fail(error: unknown) {
    logger('Graphics').warn('The mud basin stopped', error)
    this.stopped = true
    this.close()
    this.shot.failed()
  }

  private release() {
    const { kept, images } = this
    for (const texture of [kept?.grain, kept?.land, kept?.slopes, images?.color, images?.far])
      texture?.destroy()
    kept?.look.destroy()
    this.kept = this.images = this.device = undefined
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.clock = undefined
    this.shown.fill(0)
    this.deferred = false
  }
}
