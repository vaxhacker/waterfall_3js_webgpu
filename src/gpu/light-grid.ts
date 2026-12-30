import type { Matrix4 } from 'three'
import source from './light-grid.wgsl'
import { MeshSurvey, type Support } from '@waterfallsim/studio/graphics/mesh-survey'

const pipelines = new WeakMap<GPUDevice, GPUComputePipeline>()
const preparing = new WeakSet<GPUDevice>()
const gridPass = (device: GPUDevice): GPUComputePipelineDescriptor => ({
  label: 'Water light geometry',
  layout: 'auto',
  compute: { module: device.createShaderModule({ code: source }), entryPoint: 'fillLightGrid' },
})

/** The camera is deliberately absent from the key. Rock moves, landscape
 * replacement and a change of grid spacing require a new survey. */
export class LightGrid {
  /** Prepare the program without allocating a survey. A photo or manual
   * override may still install the synchronous version before it resolves. */
  static async warm(device: GPUDevice) {
    if (pipelines.has(device) || preparing.has(device) || !device.createComputePipelineAsync) return
    preparing.add(device)
    try {
      const pipeline = await device.createComputePipelineAsync(gridPass(device))
      if (!pipelines.has(device)) pipelines.set(device, pipeline)
    } catch {
      // The first draw can still request it normally.
    } finally {
      preparing.delete(device)
    }
  }

  readonly cells: GPUBuffer
  private readonly survey = new MeshSurvey()
  constructor(
    private device: GPUDevice,
    readonly side: number,
  ) {
    this.cells = device.createBuffer({
      label: 'Water light geometry',
      size: side ** 3 * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  build(cmd: GPUCommandEncoder, key: string, span: number, meshes: () => Support[]) {
    const { device, side } = this
    this.survey.record(device, key, { side, span }, meshes, records => {
      let pipeline = pipelines.get(device)
      if (!pipeline) {
        pipeline = device.createComputePipeline(gridPass(device))
        pipelines.set(device, pipeline)
      }
      const layout = pipeline.getBindGroupLayout(0)
      cmd.clearBuffer(this.cells)
      const pass = cmd.beginComputePass({ label: 'Survey banks, buildings and rocks' })
      pass.setPipeline(pipeline)
      for (const { mesh, uniform } of records) {
        const { vertices, indices, triangles } = mesh
        if (!triangles) continue
        pass.setBindGroup(
          0,
          device.createBindGroup({
            layout,
            entries: [
              { binding: 0, resource: uniform },
              { binding: 1, resource: { buffer: vertices } },
              { binding: 2, resource: { buffer: indices?.buffer ?? vertices } },
              { binding: 3, resource: { buffer: this.cells } },
            ],
          }),
        )
        pass.dispatchWorkgroups(Math.ceil(triangles / 64))
      }
      pass.end()
    })
  }

  destroy() {
    this.cells.destroy()
    this.survey.destroy()
  }
}

export interface WaterSample {
  readonly matrix: readonly number[]
  readonly frame: number
  readonly pitch: number
}

/** Two banks of packed radiance + depth/normal, never shared between
 * cameras. At 4K sample one point per 2×2 footprint to cap GPU memory. */
export class WaterHistory {
  readonly buffer: GPUBuffer
  readonly pitch: number
  private previous: number[] = []
  private sample?: WaterSample
  private time = -Infinity
  private key = ''
  constructor(
    device: GPUDevice,
    readonly width: number,
    readonly height: number,
  ) {
    // Each sample uses two words in each of two banks. A stride of two
    // brings a grid just over 2048 x 2048 from 64 MiB down to about 16 MiB.
    this.pitch = Math.ceil(Math.sqrt((width * height) / 4_194_304))
    this.buffer = device.createBuffer({
      label: 'Reprojected pool reflections',
      size: 16 * Math.ceil(width / this.pitch) * Math.ceil(height / this.pitch),
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  advance(cmd: GPUCommandEncoder, matrix: Matrix4, time: number, key: string, reset: boolean) {
    const current = matrix.elements
    const sameScene = !reset && this.key === key
    const previous = this.previous
    // A reveal can draw a single instant more than once. Each redraw
    // reads the same bank and writes the same stamp as its first draw.
    if (!this.sample || !sameScene || time !== this.time || current.some((x, i) => x !== previous[i])) {
      // Zero means empty. After 255 the first stamp skips the old bank,
      // so a pixel from the last cycle cannot pass as a one-frame sample.
      const stamp = this.sample?.frame ?? 0
      const valid =
        sameScene &&
        stamp > 0 &&
        stamp < 255 &&
        time > this.time &&
        time - this.time < 0.15 &&
        current.every((x, i) => Math.abs(x - (previous[i] ?? Infinity)) < (i < 12 ? 0.22 : 1.4))
      this.previous = current.slice()
      this.key = key
      this.time = time
      this.sample = {
        matrix: valid ? previous : this.previous,
        frame: valid ? stamp + 1 : 1,
        pitch: this.pitch,
      }
    }
    // saveReflection uses a zero word to detect the first writer. Even a
    // redraw needs an empty destination. Stamp 1 ignores the previous bank.
    const bank = this.buffer.size / 2
    cmd.clearBuffer(this.buffer, (this.sample.frame & 1) * bank, bank)
    return this.sample
  }
}
