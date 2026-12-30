import { STEP, type Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { surfaceWater } from '@waterfallsim/studio/scene/weather-input'
import { visiblePatterns, type PatternPickup } from '@waterfallsim/studio/scene/wet-patterns'
import { ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import type { WaveGrid } from '@waterfallsim/studio/graphics/solver'
import foamState from './foam-state.wgsl'
import wakeShader from './lab-wake.wgsl'
import reaction from './wet-patterns.wgsl'
import meter from './pattern-meter.wgsl'

function describe(device: GPUDevice) {
  const visibility = GPUShaderStage.COMPUTE
  const group = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility, buffer: {} },
      { binding: 1, visibility, texture: {} },
      { binding: 2, visibility, storageTexture: { format: 'rgba16float' } },
      { binding: 3, visibility, buffer: { type: 'read-only-storage' } },
    ],
  })
  const layout = device.createPipelineLayout({ bindGroupLayouts: [group] })
  const module = device.createShaderModule({ label: 'Wet patterns', code: wakeShader + foamState + reaction })
  const step = (entryPoint: string): GPUComputePipelineDescriptor => ({
    layout,
    compute: { module, entryPoint },
  })
  return { group, plant: step('plant'), grow: step('grow') }
}
const survey = (device: GPUDevice): GPUComputePipelineDescriptor => ({
  layout: 'auto',
  compute: {
    module: device.createShaderModule({ code: meter, label: 'Wet pattern pickup' }),
    entryPoint: 'survey',
  },
})
interface Film {
  group: GPUBindGroupLayout
  plant: GPUComputePipeline
  grow: GPUComputePipeline
}
const kernels = new WeakMap<GPUDevice, Film>()
const surveys = new WeakMap<GPUDevice, GPUComputePipeline>()

export function preparePatterns(device: GPUDevice) {
  let film = kernels.get(device)
  if (!film) {
    const { group, plant, grow } = describe(device)
    film = { group, plant: device.createComputePipeline(plant), grow: device.createComputePipeline(grow) }
    kernels.set(device, film)
  }
  return film
}
/** Compile all three beside the pictures. A frame that comes first builds its own. */
export function warmPatterns(device: GPUDevice, inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
  if ((kernels.has(device) && surveys.has(device)) || !device.createComputePipelineAsync) return
  const { group, ...steps } = describe(device)
  const make = (spec: GPUComputePipelineDescriptor) => inTurn(() => device.createComputePipelineAsync(spec))
  return Promise.all([make(steps.plant), make(steps.grow), make(survey(device))]).then(
    ([plant, grow, meter]) => {
      if (!kernels.has(device)) kernels.set(device, { group, plant, grow })
      if (!surveys.has(device)) surveys.set(device, meter)
    },
    () => {},
  )
}

// Read a single summary, never the field. Allow one in flight. A late map,
// a reset or a lost device must not fire a note in the replacement scene.
class PatternMeter {
  private readonly resources = new ResourceGroup()
  private readonly storage: GPUBuffer
  private readonly staging: GPUBuffer
  private readonly pipeline: GPUComputePipeline
  private readonly group: GPUBindGroup
  private requested: PatternPickup | undefined
  private idle = 0
  private pending = false
  private retired = false
  private discard = false

  constructor(device: GPUDevice, view: GPUTextureView) {
    this.pipeline = surveys.get(device) ?? device.createComputePipeline(survey(device))
    surveys.set(device, this.pipeline)
    try {
      this.storage = this.resources.add(
        device.createBuffer({ size: 12, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }),
      )
      this.staging = this.resources.add(
        device.createBuffer({ size: 12, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
      )
      this.group = device.createBindGroup({
        layout: this.pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: view },
          { binding: 1, resource: { buffer: this.storage } },
        ],
      })
    } catch (error) {
      this.resources.destroy()
      throw error
    }
  }

  elapse(seconds: number) {
    this.idle -= seconds
  }
  suspend() {
    this.discard = true
    this.idle = 0
  }
  encode(cmd: GPUCommandEncoder, pickup: PatternPickup) {
    if (this.pending || this.idle > 1e-8) return false
    this.idle = 1 / 12
    this.discard = false
    this.pending = true
    this.requested = pickup
    const pass = cmd.beginComputePass()
    pass.setPipeline(this.pipeline)
    pass.setBindGroup(0, this.group)
    pass.dispatchWorkgroups(1)
    pass.end()
    cmd.copyBufferToBuffer(this.storage, 0, this.staging, 0, 12)
    return true
  }

  submitted() {
    if (!this.requested) return
    const pickup = this.requested
    this.requested = undefined
    void this.read(pickup, pickup.revision)
  }
  private async read(pickup: PatternPickup, revision: number) {
    try {
      await this.staging.mapAsync(GPUMapMode.READ)
      if (!this.retired) {
        if (!this.discard) {
          const data = new DataView(this.staging.getMappedRange())
          pickup.measure(revision, data.getFloat32(0, true), data.getUint32(4, true), data.getUint32(8, true))
        }
        this.staging.unmap()
      }
    } catch {
      // Destroying a stage cancels any outstanding map.
      if (!this.retired && !this.discard) pickup.measure(revision, 0, 0, 0xffffffff)
    } finally {
      this.pending = false
    }
  }
  destroy() {
    this.retired = true
    this.resources.destroy()
  }
}

/** Seeds are loose spots in rows, and need some seconds to join. A scene opens on what has
 * grown by then. A pattern that is restarted in a running scene still grows from its seeds. */
const opened = 600

/** A stage owns both surfaces. Always finish on the first texture so
 * neither the mirror nor the scene bind groups churn on odd frames. */
export class WetFilm {
  private readonly resources = new ResourceGroup()
  private readonly textures: GPUTexture[]
  private readonly views: GPUTextureView[]
  private readonly pipeline: Film
  private readonly groups = new WeakMap<GPUBuffer, GPUBindGroup[]>()
  private readonly params: GPUBuffer
  private readonly values = new Float32Array(12)
  private seed = -1
  private revision = -1
  private fraction = 0
  private meter?: PatternMeter
  private changed = true

  constructor(
    private readonly device: GPUDevice,
    readonly side: number,
  ) {
    this.pipeline = preparePatterns(device)
    try {
      this.textures = [0, 1].map(() =>
        this.resources.add(
          device.createTexture({
            label: 'Wet stone film',
            size: [side, side],
            format: 'rgba16float',
            usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
          }),
        ),
      )
      this.views = this.textures.map(t => t.createView())
      this.params = this.resources.add(
        device.createBuffer({
          size: this.values.byteLength,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        }),
      )
    } catch (error) {
      this.resources.destroy()
      throw error
    }
  }

  get view() {
    return this.views[0]!
  }

  private bindings(buffer: GPUBuffer) {
    let groups = this.groups.get(buffer)
    if (groups) return groups
    groups = this.views.map((view, i) =>
      this.device.createBindGroup({
        layout: this.pipeline.group,
        entries: [
          { binding: 0, resource: { buffer: this.params } },
          { binding: 1, resource: view },
          { binding: 2, resource: this.views[1 - i]! },
          { binding: 3, resource: { buffer } },
        ],
      }),
    )
    this.groups.set(buffer, groups)
    return groups
  }

  advance(
    cmd: GPUCommandEncoder,
    grid: WaveGrid,
    s: Settings,
    sim: Simulation,
    steps: number,
    reset: boolean,
  ) {
    const seed = Math.round(s.patternSeed)
    const plant = reset || this.seed !== seed || this.revision !== sim.patterns.revision
    if (plant) {
      sim.patterns.reset()
      this.revision = sim.patterns.revision
      this.seed = seed
      this.fraction = 0
    }
    // Two updates per pair, one pair per 1/60 s at normal growth. Bound
    // catch-up after a slow frame and drop the debt, retaining phase.
    this.fraction += (steps * s.patternRate) / 2
    const whole = Math.floor(this.fraction + 1e-8)
    this.fraction -= whole
    const pairs = Math.min(whole, this.side === 64 ? 2 : this.side === 96 ? 4 : 8) + (reset ? opened : 0)
    if (plant || pairs) {
      const v = this.values
      v[0] = s.patternDiffuse
      v[1] = s.patternSpread
      v[2] = s.patternFeed
      v[3] = s.patternKill
      v[4] = s.basin
      v[5] = grid.n
      v[6] = s.wetness / 100
      v[7] = surfaceWater(s, sim.airMotion.moisture)
      v[8] = seed
      v[9] = s.patternPulse / 100
      v[10] = s.patternWet / 100
      v[11] = (this.side * s.patternScale) / 100
      this.device.queue.writeBuffer(this.params, 0, v)
      const groups = this.bindings(grid.current)
      const pass = cmd.beginComputePass()
      const count = this.side / 8
      if (plant) {
        pass.setPipeline(this.pipeline.plant)
        pass.setBindGroup(0, groups[1]!)
        pass.dispatchWorkgroups(count, count)
      }
      if (pairs) {
        pass.setPipeline(this.pipeline.grow)
        for (let j = 0; j < 2 * pairs; j++) {
          pass.setBindGroup(0, groups[j % 2]!)
          pass.dispatchWorkgroups(count, count)
        }
      }
      pass.end()
      this.changed = true
    }
    if (visiblePatterns(s) && sim.waterInput?.listens?.(24)) {
      this.meter?.elapse(steps * STEP)
      if (steps && this.changed) {
        this.meter ??= new PatternMeter(this.device, this.view)
        if (this.meter.encode(cmd, sim.patterns)) this.changed = false
      }
    } else this.silence(sim)
  }

  silence(sim: Simulation) {
    if (!this.meter) return
    // Keep an armed pickup across silent beats, ignoring an outstanding
    // map. Release both buffers when the last destination disconnects.
    if (sim.waterInput?.listens?.(24)) this.meter.suspend()
    else {
      this.meter.destroy()
      delete this.meter
    }
    this.changed = true
    sim.patterns.silence()
  }

  submitted() {
    this.meter?.submitted()
  }
  destroy() {
    this.meter?.destroy()
    this.resources.destroy()
  }
}
