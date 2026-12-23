import common from './common.wgsl'
import waterline from './waterline.wgsl'
import practiceGlobals from './practice-frame.wgsl'
import poolView from './pool-view.wgsl'
import { ShaderSource } from './shader-source'
import { reflectionMargin, type PuddleArt, type PuddleLayout } from '../ui/puddle'

export const poolLayers = ['All', 'Rings', 'Swell', 'Solver'] as const
export type PoolLayer = (typeof poolLayers)[number]
const weights: Record<PoolLayer, readonly [number, number, number]> = {
  All: [1, 1, 1], Rings: [0, 1, 0], Swell: [1, 0, 0], Solver: [0, 0, 1],
}

/** The part of the pool on screen, in metres. */
export interface PoolArea { left: number; top: number; width: number; height: number }
/** Pixels to a metre across the slab. Depth is foreshortened a little. */
const metre = ({ width }: PuddleLayout) => width * 0.19
/** The metres under the whole slab, with the puddle's box centered on a spot. */
export function puddleArea(layout: PuddleLayout, x: number, z: number): PoolArea {
  const { width, height, top, bottom, narrow } = layout
  const across = width / metre(layout), rows = metre(layout) * (narrow ? 0.85 : 0.74)
  return { left: x - across / 2, top: z - (top + bottom) / 2 / rows, width: across, height: height / rows }
}
export interface PoolSpot { x: number; z: number }
/** The spot whose surroundings hold the most water, nearest the falls. Stay
 * with the present one unless another shows clearly more. */
export function wettestSpot(layout: PuddleLayout, wet: (x: number, z: number) => boolean, now?: PoolSpot): PoolSpot {
  const score = ({ x, z }: PoolSpot) => {
    const area = puddleArea(layout, x, z)
    let sum = -0.4 * Math.abs(x) - 0.4 * (z - 0.8)
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9, v = (layout.top + ((j + 0.5) / 9) * (layout.bottom - layout.top)) / layout.height
      if (wet(area.left + u * area.width, area.top + v * area.height)) sum++
    }
    return sum
  }
  let best = now ?? { x: 0, z: 0.8 }, most = score(best) + (now ? 8 : 0)
  for (let z = 0.8; z <= 2.8; z += 0.5) for (let x = -1.8; x <= 1.8; x += 0.6) {
    const next = { x, z }, sum = score(next)
    if (sum > most) [best, most] = [next, sum]
  }
  return best
}
/** What the pool view reads of a simulation besides its buffers. */
export interface PoolScene {
  readonly time: number
  /** x, z, start time and size of each ring. */
  readonly rings: ArrayLike<number>
  wet(x: number, z: number): boolean
}

export interface PoolSource {
  frame: GPUBuffer
  water: GPUBuffer
}
export type PoolFeed = (monitor: PoolMonitor) => () => void

function connect(device: GPUDevice, canvas: HTMLCanvasElement, practice: boolean, art: PuddleArt) {
  const context = canvas.getContext('webgpu')
  if (!context) throw Error('The pool view needs a WebGPU canvas')
  const format = navigator.gpu.getPreferredCanvasFormat()
  const module = new ShaderSource(device, 'Pool view', common, waterline, poolView, ...(practice ? [practiceGlobals] : []))
    .module('poolViewVertex', 'poolViewFragment')
  const pipeline = device.createRenderPipeline({
    label: 'Pool view', layout: 'auto',
    vertex: { module, entryPoint: 'poolViewVertex' },
    fragment: { module, entryPoint: 'poolViewFragment', targets: [{ format }] },
  })
  context.configure({ device, format, alphaMode: 'premultiplied' })
  const params = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const { ground, shoreMap, reflection } = art
  const size = [ground.width, ground.height]
  const shore = device.createTexture({ size, format: 'rg8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  device.queue.writeTexture({ texture: shore }, shoreMap, { bytesPerRow: ground.width * 2 }, size)
  const lit = [reflection.width, reflection.height]
  const lights = device.createTexture({
    size: lit, format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
  })
  device.queue.copyExternalImageToTexture({ source: reflection }, { texture: lights }, lit)
  const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
  return { device, practice, art, context, pipeline, params, shore, lights, sampler, groups: new WeakMap<GPUBuffer, GPUBindGroup>() }
}

/** Draws the live pool into an instrument's canvas from the buffers of the
 * frame that was just submitted. It owns no clock, solver or readback. */
export class PoolMonitor {
  layer: PoolLayer = 'All'
  layout?: PuddleLayout
  area: PoolArea = { left: 0, top: 0, width: 1, height: 1 }
  /** Nothing is drawn until the still layers are painted. */
  art?: PuddleArt
  /** Set by the scene that feeds this view. */
  scene?: PoolScene
  deferred = false
  /** Set by the first picture. The practice pool borrows it. */
  device?: GPUDevice
  /** True while the canvas shows the practice pool and not the scene. */
  practice = false
  private connection?: ReturnType<typeof connect>
  private last = -Infinity
  private failed = false
  constructor(private readonly canvas: HTMLCanvasElement, private readonly update: (drawn: boolean) => void) {}

  /** Called by the renderer with the scene's pool. */
  paint(device: GPUDevice, source: PoolSource, force: boolean) {
    this.device = device
    if (!this.practice) this.draw(device, source, force)
  }
  draw(device: GPUDevice, { frame, water }: PoolSource, force: boolean) {
    const { art, layout } = this
    if (this.failed || !art || !layout || !this.canvas.width || !this.canvas.height) return
    this.deferred = !force && performance.now() - this.last < 30
    if (this.deferred) return
    try {
      if (this.connection?.device !== device || this.connection.practice !== this.practice || this.connection.art !== art) {
        this.close()
        this.connection = connect(device, this.canvas, this.practice, art)
      }
      const { context, pipeline, params, shore, lights, sampler, groups } = this.connection
      const { left, top, width, height } = this.area
      device.queue.writeBuffer(params, 0, new Float32Array([
        left, top, width, height, ...weights[this.layer], this.practice ? 0 : 1,
        layout.width, layout.height, metre(layout), layout.width / 640, layout.top, layout.bottom, reflectionMargin, 0,
      ]))
      let group = groups.get(water)
      if (!group) {
        group = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ buffer: frame }, { buffer: params }, { buffer: water }, shore.createView(), lights.createView(), sampler]
            .map((resource, binding) => ({ binding, resource })),
        })
        groups.set(water, group)
      }
      const commands = device.createCommandEncoder({ label: 'Pool view' })
      const pass = commands.beginRenderPass({
        colorAttachments: [{ view: context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.draw(3)
      pass.end()
      device.queue.submit([commands.finish()])
      this.last = performance.now()
    } catch (error) {
      // Losing a secondary canvas must not stop the waterfall.
      console.warn('The pool view stopped.', error)
      this.close()
      this.failed = true
    }
    this.update(!this.failed)
  }
  close() {
    this.connection?.params.destroy()
    this.connection?.shore.destroy()
    this.connection?.lights.destroy()
    this.connection?.context.unconfigure()
    delete this.connection
    this.deferred = false
  }
}
