import { riverFlow } from '../sim/environment'
import { envelope, MAX_IMPACTS, STEP, solverSteps, waveSpeed } from '../sim/dynamics'
import type { Simulation } from '../sim/dynamics'
import { spaces, type Settings } from '../sim/settings'
import code from './waves.wgsl'

const STRIDE = 256
const MAX_STEPS = 128
export class WaveGrid {
  private readonly buffers: GPUBuffer[]
  private readonly hits: GPUBuffer
  private readonly params: GPUBuffer
  private readonly pipeline: GPUComputePipeline
  private readonly groups: GPUBindGroup[]
  private readonly values = new Float32Array((MAX_STEPS * STRIDE) / 4)
  private active = 0
  constructor(
    private readonly device: GPUDevice,
    readonly n: number,
    bed: GPUBuffer,
  ) {
    const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
    this.buffers = [0, 1].map(() => device.createBuffer({ size: n * n * 16, usage }))
    this.hits = device.createBuffer({ size: MAX_IMPACTS * 16, usage })
    this.params = device.createBuffer({
      size: MAX_STEPS * STRIDE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const visibility = GPUShaderStage.COMPUTE
    const layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility, buffer: { type: 'uniform', hasDynamicOffset: true } },
        { binding: 1, visibility, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility, buffer: { type: 'storage' } },
        { binding: 3, visibility, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility, buffer: { type: 'read-only-storage' } },
      ],
    })
    this.pipeline = device.createComputePipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      compute: {
        module: device.createShaderModule({ code, label: 'Capillary wave equation' }),
        entryPoint: 'integrate',
      },
    })
    this.groups = this.buffers.map((buffer, i) =>
      device.createBindGroup({
        layout,
        entries: [
          { binding: 0, resource: { buffer: this.params, size: 80 } },
          { binding: 1, resource: { buffer } },
          { binding: 2, resource: { buffer: this.buffers[1 - i]! } },
          { binding: 3, resource: { buffer: this.hits } },
          { binding: 4, resource: { buffer: bed } },
        ],
      }),
    )
  }
  get current() {
    return this.buffers[this.active]!
  }
  advance(cmd: GPUCommandEncoder, sim: Simulation, s: Settings, steps: number) {
    if (!steps) return
    const sub = solverSteps(s, this.n)
    const dt = STEP / sub
    const count = steps * sub
    if (count > MAX_STEPS) throw new RangeError('Too many physics steps per frame')
    const courant = (waveSpeed(s) * dt * this.n) / s.basin
    const damping = 0.64 + Math.log10(1 + s.viscosity) * 1.8
    const nHits = sim.impacts.length
    if (nHits) {
      this.device.queue.writeBuffer(
        this.hits,
        0,
        new Float32Array(sim.impacts.flatMap((h) => [h.x, h.z, h.strength, h.radius])),
      )
      sim.impacts.length = 0
    }
    const pass = cmd.beginComputePass()
    pass.setPipeline(this.pipeline)
    for (let i = 0; i < count; i++) {
      const time = sim.time - (count - 1 - i) * dt
      this.values.set(
        [
          this.n,
          dt,
          courant ** 2,
          (damping * s.damping) / s.fluidity,
          time,
          (riverFlow(s) / 10.5) * envelope(time, s) * (1 - s.freeze / 100),
          s.tension / 12500,
          spaces.indexOf(s.space),
          i === 0 ? nHits : 0,
          s.wind,
          s.lip,
          s.reach,
          s.basin,
          (s.basin - 24) * 0.5,
          s.current,
          s.plunge,
          s.foamLife,
        ],
        (i * STRIDE) / 4,
      )
      pass.setBindGroup(0, this.groups[this.active]!, [i * STRIDE])
      pass.dispatchWorkgroups(this.n / 8, this.n / 8)
      this.active = 1 - this.active
    }
    this.device.queue.writeBuffer(this.params, 0, this.values, 0, (count * STRIDE) / 4)
    pass.end()
  }
  clear(cmd: GPUCommandEncoder) {
    for (const buffer of this.buffers) cmd.clearBuffer(buffer)
  }
  destroy() {
    for (const b of [...this.buffers, this.params, this.hits]) b.destroy()
  }
}
