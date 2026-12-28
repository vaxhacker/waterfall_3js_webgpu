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
      // Subtracting this centre keeps the lower z bound at -12 m at any span.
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
    // Two words in each bank cost 16 bytes per sample. Doubling the stride
    // at just over 2048 x 2048 reduces the storage to about 16 MiB.
    this.pitch = Math.ceil(Math.sqrt(width * height / 4_194_304))
    this.buffer = device.createBuffer({
      label: 'Reprojected pool reflections',
      size: 16 * Math.ceil(width / this.pitch) * Math.ceil(height / this.pitch),
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  advance(cmd: GPUCommandEncoder, matrix: Matrix4, time: number, key: string, reset: boolean) {
    const current = matrix.elements
    // Redraws of one instant read the same bank and keep their stamp.
    const sameScene = !reset && this.key === key
    const previous = this.previous
    if (!this.frame || !sameScene || time !== this.time || current.some((x, i) => x !== previous[i])) {
      // Zero is empty. After stamp 255, stamp 1 ignores the previous bank.
      const valid = sameScene && this.frame > 0 && this.frame < 255 &&
        time > this.time && time - this.time < .15 &&
        current.every((x, i) => Math.abs(x - (previous[i] ?? Infinity)) < (i < 12 ? .22 : 1.4))
      this.previous = current.slice()
      this.key = key
      this.time = time
      this.frame = valid ? this.frame + 1 : 1
      this.sample = [...(valid ? previous : current), this.frame, this.pitch]
    }
    // saveReflection uses a zero word to detect the first writer. Even a
    // redraw needs an empty destination. Stamp 1 ignores the previous bank.
    const bank = this.buffer.size / 2
    cmd.clearBuffer(this.buffer, (this.frame & 1) * bank, bank)
    return this.sample
  }
}
