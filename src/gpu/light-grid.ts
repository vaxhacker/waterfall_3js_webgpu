import type { Matrix4 } from 'three'
import type { Support } from './moss-strands'
import source from './light-grid.wgsl'

const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
const pipelines = new WeakMap<GPUDevice, GPUComputePipeline>()

/** The camera is deliberately absent from the key. Rock moves, landscape
 * replacement and a change of grid spacing require a new survey. */
export class LightGrid {
  readonly cells: GPUBuffer
  private key = ''
  private uniforms: GPUBuffer[] = []
  constructor(private device: GPUDevice, readonly side: number) {
    this.cells = device.createBuffer({
      label: 'Water light geometry', size: side ** 3 * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  build(cmd: GPUCommandEncoder, key: string, span: number, meshes: () => Support[]) {
    if (key === this.key) return
    const device = this.device
    let pipeline = pipelines.get(device)
    if (!pipeline) {
      pipeline = device.createComputePipeline({
        label: 'Water light geometry', layout: 'auto',
        compute: { module: device.createShaderModule({ code: source }), entryPoint: 'fillLightGrid' },
      })
      pipelines.set(device, pipeline)
    }
    for (const buffer of this.uniforms) buffer.destroy()
    this.uniforms.length = 0
    cmd.clearBuffer(this.cells)
    const pass = cmd.beginComputePass({ label: 'Survey banks, buildings and rocks' })
    pass.setPipeline(pipeline)
    for (const { vertices, indices, triangles, place, slide, rooted } of meshes()) {
      if (!triangles) continue
      const frame = device.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM, mappedAtCreation: true })
      const memory = frame.getMappedRange()
      new Uint32Array(memory, 0, 4).set([triangles, indices ? (indices.format === 'uint32' ? 1 : 2) : 0,
        indices?.start ?? 0, indices?.base ?? 0])
      // The shader adds half a side after subtracting this centre. Along z the
      // lower bound stays at (span − 24)/2 − span/2 = −12 m as the grid grows.
      new Float32Array(memory, 16, 4).set([this.side / span, this.side, +!(place || slide || rooted), (span - 24) / 2])
      new Float32Array(memory, 32).set(place ?? identity)
      frame.unmap()
      this.uniforms.push(frame)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [frame, vertices, indices?.buffer ?? vertices, this.cells].map((buffer, binding) => ({ binding, resource: { buffer } })),
      }))
      pass.dispatchWorkgroups(Math.ceil(triangles / 64))
    }
    pass.end()
    this.key = key
  }
  destroy() {
    this.cells.destroy()
    for (const buffer of this.uniforms) buffer.destroy()
  }
}

/** Two banks of packed radiance + depth/normal, never shared between
 * cameras. At 4K sample one point per 2×2 footprint to cap GPU memory. */
export class WaterHistory {
  readonly buffer: GPUBuffer
  readonly pitch: number
  private previous: number[] = []
  private sample: number[] = []
  private time = -Infinity
  private frame = 0
  private key = ''
  constructor(device: GPUDevice, readonly width: number, readonly height: number) {
    // Stride p cuts the sample count roughly by p². Two words per sample in each
    // of two banks cost 16 bytes. Crossing 2048 × 2048 by one column changes p
    // from 1 to 2 and allocation from 64 MiB to just over 16 MiB.
    this.pitch = Math.ceil(Math.sqrt(width * height / 4_194_304))
    this.buffer = device.createBuffer({
      label: 'Reprojected pool reflections',
      size: 16 * Math.ceil(width / this.pitch) * Math.ceil(height / this.pitch),
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  advance(cmd: GPUCommandEncoder, matrix: Matrix4, time: number, key: string, reset: boolean) {
    const current = matrix.elements
    // A transition can redraw a single instant for the source, the first
    // blend and a mask. Read the same bank and write the same frame stamp
    // each time. Feeding a redraw back into itself changes the first frame.
    if (!reset && time === this.time && this.frame && key === this.key &&
      current.every((value, i) => value === this.previous[i])) return this.sample
    // A stamp occupies one byte with zero for empty. After 255, clearing both
    // banks prevents a pixel last visible a cycle ago from passing as the previous
    // frame.
    const valid = !reset && this.key === key && this.frame > 0 && this.frame < 255 &&
      time > this.time && time - this.time < .15 &&
      current.every((x, i) => Math.abs(x - (this.previous[i] ?? Infinity)) < (i < 12 ? .22 : 1.4))
    if (!valid) {
      cmd.clearBuffer(this.buffer)
      this.frame = 0
    }
    const previous = valid ? this.previous : current
    this.previous = current.slice()
    this.key = key
    this.time = time
    this.sample = [...previous, ++this.frame, this.pitch]
    return this.sample
  }
}
