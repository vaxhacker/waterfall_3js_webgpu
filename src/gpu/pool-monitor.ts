import common from './common.wgsl'
import waterline from './waterline.wgsl'
import practiceGlobals from './practice-frame.wgsl'
import poolView from './pool-view.wgsl'
import { ShaderSource } from './shader-source'

export const poolLayers = ['All', 'Rings', 'Swell', 'Solver'] as const
export type PoolLayer = (typeof poolLayers)[number]
const weights: Record<PoolLayer, readonly [number, number, number]> = {
  All: [1, 1, 1], Rings: [0, 1, 0], Swell: [1, 0, 0], Solver: [0, 0, 1],
}
/** Metres of height that reach full color. */
const fullColor = 0.06

/** The part of the pool on screen, in metres. */
export interface PoolArea { left: number; top: number; width: number; height: number }
/** Start just behind the landing water. Show at most 11 metres across. */
export function poolArea(basin: number, width: number, height: number): PoolArea {
  const across = Math.min(basin, 11)
  return { left: -across / 2, top: -2.4, width: across, height: (across * height) / Math.max(1, width) }
}

export interface PoolSource {
  frame: GPUBuffer
  water: GPUBuffer
}
export type PoolFeed = (monitor: PoolMonitor) => () => void

function connect(device: GPUDevice, canvas: HTMLCanvasElement, practice: boolean) {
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
  context.configure({ device, format, alphaMode: 'opaque' })
  const params = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  return { device, practice, context, pipeline, params, groups: new WeakMap<GPUBuffer, GPUBindGroup>() }
}

/** Draws the live pool into an instrument's canvas from the buffers of the
 * frame that was just submitted. It owns no clock, solver or readback. */
export class PoolMonitor {
  layer: PoolLayer = 'All'
  area: PoolArea = poolArea(24, 13, 8)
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
    if (this.failed || !this.canvas.width || !this.canvas.height) return
    this.deferred = !force && performance.now() - this.last < 30
    if (this.deferred) return
    try {
      if (this.connection?.device !== device || this.connection.practice !== this.practice) {
        this.close()
        this.connection = connect(device, this.canvas, this.practice)
      }
      const { context, pipeline, params, groups } = this.connection
      const { left, top, width, height } = this.area
      device.queue.writeBuffer(params, 0, new Float32Array([left, top, width, height, ...weights[this.layer], fullColor]))
      let group = groups.get(water)
      if (!group) {
        group = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [frame, params, water].map((buffer, binding) => ({ binding, resource: { buffer } })),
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
    this.connection?.context.unconfigure()
    delete this.connection
    this.deferred = false
  }
}
