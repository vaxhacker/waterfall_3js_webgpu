import { logger } from '../../../simulation/events/event-log'
import common from '../../core/common.wgsl'
import { type OutfallView, outfallView, pipe, type PulseCount } from './outfall-view'
import code from './outfall.wgsl'

/** What the liquid of the example is like. The numbers are those of the settings. */
export interface OutfallLiquid {
  /** What each pipe pours, from 0 to 1. A dry pipe has nothing. */
  readonly sewage: number
  readonly toxic: number
  /** Surface scum, clump scale and suspended sludge. */
  readonly scum: number
  readonly clump: number
  readonly sludge: number
  /** Glow, flecks, pulse depth and pulses in a second. */
  readonly glow: number
  readonly flecks: number
  readonly pulse: number
  readonly rate: number
  /** Scum travel. */
  readonly travel: number
}

/** Where the scum has got to, in meters to the right and toward the eye. The
 * picture lets it drift on, and a hand on the water holds it at one spot. */
export interface OutfallDrift {
  x: number
  z: number
  hand?: readonly [x: number, z: number] | undefined
}

/** What a window asks for with every picture of its example outfall. */
export interface OutfallShot {
  readonly outfall: 'example'
  /** The canvas in device pixels. Nothing is drawn without a size. */
  size(): { across: number, down: number }
  liquid(): OutfallLiquid
  /** The count that the meters of the window read too. */
  pulses(): PulseCount
  drift: OutfallDrift
  failed(): void
  /** Makes the picture. The window brings this code along, so the start of the page never loads it. */
  open(canvas: HTMLCanvasElement): OutfallMonitor
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

const fastest = 30
/** Seconds in which the light follows its settings. LFOs run at up to 12 Hz, and nothing may flash. */
const ease = .4
const longest = 1280
const grains = 256
/** Meters after which the drift starts over, before its fractions get coarse. */
const lap = 4096
/** Clumps grow around this spot of the basin, or around a hand. */
const middle = [0, 1.2] as const
/** Meters that scum drifts in a second at 1×, as in pool.wgsl. */
const pace = .37

/** One function out of the shaders of the scene. */
export function shaderFunction(source: string, name: string) {
  const start = source.indexOf(`fn ${name}(`), end = source.indexOf('\n}\n', start)
  if (start < 0 || end < 0) throw Error(`The scene has no shader function ${name}`)
  return source.slice(start, end + 3)
}
/** The names that `contaminated` reads, and those of the picture. */
export const outfallShader = () => `
const PI = 3.14159265;
struct Frame {
  eye: vec4f, sludge: vec4f, fluorescence: vec4f,
  eyeAt: vec4f, right: vec4f, up: vec4f, ahead: vec4f,
  pipe: vec4f, pour: vec4f, push: vec4f,
}
@group(0) @binding(0) var<uniform> g: Frame;
@group(0) @binding(1) var linear: sampler;
@group(0) @binding(2) var grain: texture_2d<f32>;
@group(0) @binding(3) var still: texture_2d<f32>;
struct Point { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vertex(@builtin(vertex_index) i: u32) -> Point {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Point(vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), uv);
}
fn sat(x: f32) -> f32 { return clamp(x, 0., 1.); }
${shaderFunction(common, 'contaminated')}${code}`

interface Kit {
  readonly device: GPUDevice
  readonly context: GPUCanvasContext
  readonly format: GPUTextureFormat
  readonly wall: GPURenderPipeline
  readonly liquid: GPURenderPipeline
  readonly frame: GPUBuffer
  readonly grain: GPUTexture
  readonly linear: GPUSampler
}

/** Even noise that is the same every time, as the scene keeps it. */
function noise() {
  const data = new Uint8Array(grains * grains)
  let n = 0x2545f491
  for (let i = 0; i < data.length; i++) {
    n ^= n << 13
    n ^= n >>> 17
    n ^= n << 5
    data[i] = n >>> 24
  }
  return data
}

/** Two pipes that pour sewage and toxic waste into one basin, the same over
 * every scene, with the scum and the glow of the settings. Nothing here looks
 * at the running scene, which only lends its clock. */
export class OutfallMonitor {
  readonly outfall = 'example'
  private readonly numbers = new Float32Array(40)
  private kit: Kit | undefined
  /** The wall as it was painted for this size. */
  private still: { texture: GPUTexture, group: GPUBindGroup, view: OutfallView } | undefined
  private stopped = false
  private last = -Infinity
  private clump: number | undefined
  /** Glow, flecks and pulse depth as they are shown. */
  private light: readonly number[] = []
  /** A resting scene owes this window its final picture. */
  deferred = false

  constructor(private readonly canvas: HTMLCanvasElement, private readonly shot: OutfallShot) {}

  /** `time` is the clock of the scene, so both pulse together. */
  paint(device: GPUDevice, force: boolean, paused: boolean, time: number) {
    if (this.stopped) return
    const now = performance.now()
    this.deferred = !force && now - this.last < 1000 / fastest
    if (this.deferred) return
    const { across, down } = this.shot.size()
    if (!(across > 0 && down > 0)) return
    try {
      const scale = Math.min(1, longest / Math.max(across, down))
      const kit = this.ready(device), width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const cmd = device.createCommandEncoder({ label: 'Outfall' })
      const { sewage, toxic, scum, clump, sludge, glow, flecks, pulse, rate, travel } = this.shot.liquid()
      // A window that was away goes on where it stopped.
      this.carry(paused ? 0 : Math.min(.1, Math.max(0, (now - this.last) / 1000)) * travel, clump)
      const { drift } = this.shot, near = paused ? 1 : 1 - Math.exp(-(now - this.last) / 1000 / ease)
      this.light = [glow, flecks, pulse].map((value, i) => value + ((this.light[i] ?? value) - value) * (1 - near))
      const turn = this.shot.pulses().at(time, rate, now)
      const view = this.still && this.canvas.width === width && this.canvas.height === height ? this.still.view : outfallView(width / height)
      this.numbers.set([
        0, 0, 0, time, scum, clump, travel, sludge, ...this.light, time > 0 ? turn / time : 0,
        ...view.eye, 0, ...view.right, view.wide, ...view.up, view.high, ...view.ahead, 0,
        pipe.aside, pipe.height, pipe.radius, pipe.reach, sewage, toxic, 0, 0, drift.x, drift.z, 0, 0,
      ])
      device.queue.writeBuffer(kit.frame, 0, this.numbers)
      const still = this.still && this.still.view === view ? this.still : this.wall(kit, cmd, width, height, view)
      this.pass(cmd, kit.context.getCurrentTexture().createView(), kit.liquid, still.group)
      device.queue.submit([cmd.finish()])
      this.last = now
    } catch (error) {
      logger('Graphics').warn('The outfall stopped', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  /** Moves the scum on, and keeps one spot of it in place while its clumps change size. */
  private carry(seconds: number, clump: number) {
    const { drift } = this.shot, [x, z] = drift.hand ?? middle, grown = clump / (this.clump ?? clump)
    drift.x = x - (x - drift.x) * grown
    drift.z = z - (z - drift.z) * grown
    if (!drift.hand) drift.z = (drift.z + seconds * pace) % lap
    this.clump = clump
  }
  private pass(cmd: GPUCommandEncoder, view: GPUTextureView, pipeline: GPURenderPipeline, group: GPUBindGroup) {
    const pass = cmd.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }] })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
  }
  private ready(device: GPUDevice) {
    if (this.kit?.device === device) return this.kit
    this.close()
    const context = this.canvas.getContext('webgpu')
    if (!context) throw Error('The outfall needs a WebGPU canvas')
    const format = navigator.gpu.getPreferredCanvasFormat(), module = device.createShaderModule({ label: 'Outfall', code: outfallShader() })
    const make = (entryPoint: string, target: GPUTextureFormat) => device.createRenderPipeline({
      label: `Outfall ${entryPoint}`, layout: 'auto', vertex: { module, entryPoint: 'vertex' }, fragment: { module, entryPoint, targets: [{ format: target }] },
    })
    const grain = device.createTexture({
      label: 'Outfall noise', size: [grains, grains], format: 'r8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    })
    device.queue.writeTexture({ texture: grain }, noise(), { bytesPerRow: grains }, [grains, grains])
    const kit: Kit = {
      device, context, format, grain,
      wall: make('plate', 'rgba16float'), liquid: make('liquid', format),
      frame: device.createBuffer({ size: this.numbers.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
      linear: device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat' }),
    }
    context.configure({ device, format, alphaMode: 'opaque' })
    this.kit = kit
    return kit
  }
  /** Paints what stands still, once for each size. */
  private wall({ device, wall, liquid, frame, grain, linear }: Kit, cmd: GPUCommandEncoder, width: number, height: number, view: OutfallView) {
    this.canvas.width = width
    this.canvas.height = height
    this.still?.texture.destroy()
    const texture = device.createTexture({
      label: 'Outfall wall', size: [width, height], format: 'rgba16float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
    })
    const shared = [{ binding: 0, resource: { buffer: frame } }, { binding: 1, resource: linear }, { binding: 2, resource: grain.createView() }]
    this.pass(cmd, texture.createView(), wall, device.createBindGroup({ layout: wall.getBindGroupLayout(0), entries: shared }))
    const group = device.createBindGroup({ layout: liquid.getBindGroupLayout(0), entries: [...shared, { binding: 3, resource: texture.createView() }] })
    this.still = { texture, group, view }
    return this.still
  }

  /** A window that is only covered or folded keeps its last picture. */
  close(keep = false) {
    this.still?.texture.destroy()
    this.kit?.frame.destroy()
    this.kit?.grain.destroy()
    if (!keep) this.kit?.context.unconfigure()
    this.kit = this.still = undefined
    this.last = -Infinity
    this.light = []
    this.deferred = false
  }
}
