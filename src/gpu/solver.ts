import { landedShare } from '@waterfallsim/studio/scene/boil-away'
import { freeMetal } from '@waterfallsim/studio/scene/calm-metal'
import {
  envelope,
  MAX_WAVE_STEPS as MAX_STEPS,
  poolFeed,
  poolTravel,
} from '@waterfallsim/studio/scene/cascade'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { designerUniforms, dividerUniforms } from '@waterfallsim/studio/scene/designer'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { riverFlow } from '@waterfallsim/studio/scene/environment'
import { labEddy, writeEddyRow } from '@waterfallsim/studio/scene/lab-eddy'
import { labWake } from '@waterfallsim/studio/scene/lab-wake'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { inBlocks } from '@waterfallsim/studio/scene/long-clock'
import { airTime, fallTime } from '@waterfallsim/studio/scene/nappe'
import { poolTide } from '@waterfallsim/studio/scene/orrery'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import { spaces } from '@waterfallsim/studio/scene/setting-options'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { sideSprings } from '@waterfallsim/studio/scene/side-springs'
import { slideBlow } from '@waterfallsim/studio/scene/slide-flow'
import { syrupDrag } from '@waterfallsim/studio/scene/syrup'
import { STEP, solverSteps, waveSpeed } from '@waterfallsim/studio/scene/wave-step'
import { whirlField } from '@waterfallsim/studio/scene/whirlpool'
import { landingShape } from '@waterfallsim/studio/scene/whitewater'
import fallClock from './fall-clock.wgsl'
import foamState from './foam-state.wgsl'
import wakeShader from './lab-wake.wgsl'
import { ImpactSchedule } from '@waterfallsim/studio/graphics/impact-schedule'
import landingShader from './landing.wgsl'
import { RainContacts } from '@waterfallsim/studio/graphics/rain-contacts'
import { ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import silver from './silver.wgsl'
import waveShader from './waves.wgsl'

const code = fallClock + landingShader + wakeShader + foamState + silver + waveShader

const STRIDE = 256
// Common jet parameters and topology follow all dynamic step slots. The wave kernel
// reconstructs each substep's flight phase relative to the same clock.
const metalOffset = MAX_STEPS * STRIDE
const metalBytes = 48
const topologyBytes = 16 + 128 // the world, then eight strikes
const labBytes = 3 * 16 // enable flag, sheet divider settings and wake
const sharedBytes = metalBytes + topologyBytes + labBytes
const STEP_FLOATS = 64 // Sixteen vec4s in waves.wgsl
// A resolution change or a second stage needs fresh wave storage, but the
// integration shader and its dynamic-offset layout are identical.
const kernels = new WeakMap<GPUDevice, { layout: GPUBindGroupLayout; pipeline: GPUComputePipeline }>()
function wavePipeline(device: GPUDevice) {
  const cached = kernels.get(device)
  if (cached) return cached
  const visibility = GPUShaderStage.COMPUTE
  const layout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility, buffer: { type: 'uniform', hasDynamicOffset: true } },
      { binding: 1, visibility, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility, buffer: { type: 'storage' } },
      { binding: 3, visibility, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility, buffer: { type: 'uniform' } },
    ],
  })
  const pipeline = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
    compute: {
      module: device.createShaderModule({ code, label: 'Capillary wave equation' }),
      entryPoint: 'integrate',
    },
  })
  const kernel = { layout, pipeline }
  kernels.set(device, kernel)
  return kernel
}

export class WaveGrid {
  readonly rain = new RainContacts()
  private readonly storage = new ResourceGroup()
  private readonly buffers: GPUBuffer[]
  private readonly hits: GPUBuffer
  private readonly schedule = new ImpactSchedule(MAX_STEPS)
  private readonly params: GPUBuffer
  private readonly topology = new Float32Array(topologyBytes / 4)
  private readonly metal = new Float32Array(metalBytes / 4)
  private readonly lab = new Float32Array(labBytes / 4)
  private readonly pipeline: GPUComputePipeline
  private readonly groups: GPUBindGroup[]
  private readonly values = new Float32Array((MAX_STEPS * STRIDE) / 4)
  private active = 0
  constructor(
    private readonly device: GPUDevice,
    readonly n: number,
    bed: GPUBuffer,
  ) {
    try {
      const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      this.buffers = [0, 1].map(() =>
        this.storage.add(device.createBuffer({ size: n * n * 16, usage: usage | GPUBufferUsage.COPY_SRC })),
      )
      this.hits = this.storage.add(device.createBuffer({ size: this.schedule.data.byteLength, usage }))
      this.params = this.storage.add(
        device.createBuffer({
          size: metalOffset + sharedBytes,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        }),
      )
      const { layout, pipeline } = wavePipeline(device)
      this.pipeline = pipeline
      this.groups = this.buffers.map((buffer, i) =>
        device.createBindGroup({
          layout,
          entries: [
            { binding: 0, resource: { buffer: this.params, size: STEP_FLOATS * 4 } },
            { binding: 1, resource: { buffer } },
            { binding: 2, resource: { buffer: this.buffers[1 - i]! } },
            { binding: 3, resource: { buffer: this.hits } },
            { binding: 4, resource: { buffer: bed } },
            { binding: 5, resource: { buffer: this.params, offset: metalOffset, size: sharedBytes } },
          ],
        }),
      )
    } catch (error) {
      this.storage.destroy()
      throw error
    }
  }
  get current() {
    return this.buffers[this.active]!
  }
  /** Initialize only the read side. Each integration pass overwrites the
   * entire other side before swapping. Live wave data stays on the GPU. */
  rewind(cmd: GPUCommandEncoder, from: WaveGrid) {
    if (from.n !== this.n || from === this) throw Error('Invalid exposure grid')
    this.rain.rewind(from.rain)
    this.active = 0
    cmd.copyBufferToBuffer(from.current, 0, this.current, 0, this.n * this.n * 16)
  }
  advance(
    cmd: GPUCommandEncoder,
    sim: Simulation,
    s: Settings,
    steps: number,
    land?: Float32Array,
    strikes?: Float32Array,
    { behind, held } = freeMetal,
    terrain: Terrain | undefined = sim.terrain,
  ) {
    if (!steps) return
    const sub = solverSteps(s, this.n)
    const dt = STEP / sub
    const count = steps * sub
    if (count > MAX_STEPS) throw new RangeError('Too many physics steps per frame')
    // The Waves panel reports C. The stencil needs C² because both the velocity
    // kick and the height update contribute one factor of dt.
    const courant = (waveSpeed(s) * dt * this.n) / s.basin
    const damping = 0.64 + Math.log10(1 + s.viscosity) * 1.8
    if (sim.impacts.length) this.rain.record(sim.impacts)
    const written = this.schedule.pack(sim, s, steps)
    if (written) this.device.queue.writeBuffer(this.hits, 0, this.schedule.data, 0, written)
    const shape = designerUniforms(s)
    const feed = riverFlow(s)
    const fallback = poolFeed(s, sim.transit, feed)
    const travel = poolTravel(s)
    const landed = landedShare(s)
    const flight = fallTime(s)
    const thaw = 1 - s.freeze / 100
    const vortex = whirlField(s)
    const motion = thaw * Math.min(1.5, Math.abs(s.fallDirection))
    // Step in waves.wgsl reads groups of four floats. Each dispatch gets its own
    // time, arrival, pool height and impacts. The factor 12500 also appears in the
    // shader's conversion back to surface tension.
    this.values.set([
      this.n,
      dt,
      courant ** 2,
      (damping * s.damping) / s.fluidity,
      0,
      0,
      s.tension / 12500,
      0, // absolute water height is populated separately for each substep
      0,
      sheetWind(s),
      0,
      s.freeze / 100,
      s.basin,
      (s.basin - 24) * 0.5,
      s.current,
      s.plunge * slideBlow(s),
      s.foamLife,
      (s.foamDrift * thaw) / syrupDrag(s),
      s.foamCurl,
      s.impactSurge,
      ...landingShape(s, shape),
      sideSprings(s) * shareOf(s, 'Water'),
      shape[0],
      shape[1],
      shape[11],
      shape[4],
      shape[5],
      shape[6],
      shape[7],
      s.foamFeed,
      Math.exp(-dt / s.foamDrain),
      s.foamBreak * thaw * s.foamFilm,
      s.foamRenew,
      s.foamBurst,
      waveSpeed(s),
      vortex.draw,
      s.foamFilm,
      s.whirlX,
      s.whirlZ,
      s.whirlRadius,
      vortex.speed,
      ...dividerUniforms(s),
    ])
    if (land) {
      this.values.set(land, 52)
      for (let i = 55; i < STEP_FLOATS; i += 4) this.values[i] = this.values[i]! * motion
    } else this.values.fill(0, 52, STEP_FLOATS)
    const metal = shareOf(s, 'Liquid metal')
    if (metal || this.metal[4]) {
      const fall = Math.max(0, Math.min(1, (flight - 0.012) / 0.788))
      // The beads are as far behind as in the picture, which is part of a step ahead.
      const pace = s.fallDirection / airTime(s)
      const [beads, blocks] = inBlocks(sim.transit.cycles - behind + held * sim.remainder * pace)
      this.metal.set([
        s.metalCords,
        s.metalWobble,
        s.metalNeck * fall * fall * (3 - 2 * fall),
        s.metalSpread,
        metal,
        s.metalWake,
        beads,
        pace * (1 - held),
        blocks,
        sim.time,
        0,
        0,
      ])
      this.device.queue.writeBuffer(this.params, metalOffset, this.metal)
    }
    // At zero both experiments retain the original 64 floats, including
    // the divider row. Active eddies use its space for per-substep motion.
    // Save the dividers once in the constant part of the same binding.
    const amount = labEddy(s)
    const wake = s.labWake
    if (amount || wake || this.lab[0] || this.lab[10]) {
      this.lab[0] = amount
      this.lab.set(this.values.subarray(48, 52), 4)
      this.lab.set(labWake(s, terrain, poolStage(s, sim.time)), 8)
      this.device.queue.writeBuffer(this.params, metalOffset + metalBytes + topologyBytes, this.lab)
    }
    const pass = cmd.beginComputePass()
    pass.setPipeline(this.pipeline)
    let flow = 0
    for (let i = 0; i < count; i++) {
      const time = sim.time - (count - 1 - i) * dt
      // Dynamic offsets passed to WebGPU count bytes. Offsets into this Float32Array
      // count floats. Each dispatch needs its own record because the queue sees the
      // entire upload before it executes the first dispatch.
      const offset = (i * STRIDE) / 4
      if (i) this.values.copyWithin(offset, 0, STEP_FLOATS)
      // A contact changes velocity once. Repeating the same hit on every substep would
      // make a splash stronger on finer grids. Continuous forcing below is integrated
      // over dt.
      if (i % sub === 0) {
        const tick = i / sub
        this.values[offset + 8] = this.schedule.span(tick)
        // Several integration substeps can share one arrival. Only the
        // current controls are available for an unadvanced/restored scene.
        flow = (sim.transit.discharge(steps - 1 - tick, travel > 1) ?? fallback) / 10.5
      } else this.values[offset + 8] = 0
      this.values[offset + 4] = time
      if (amount) writeEddyRow(this.values, offset + 48, time, amount)
      this.values[offset + 7] =
        sim.works?.active && !s.hardFloor
          ? poolTide(s, time) + sim.works.stage(steps - 1 - Math.floor(i / sub), ((i % sub) + 1) / sub)
          : poolStage(s, time)
      // Partial freezing and slow motion weaken the impulse. Keep the
      // projected width and throw on the falling sheet's arrival profile.
      const arrival =
        flow *
        envelope(
          sim.transit.seconds - (sim.time - time) * s.fallDirection - travel * flight * sim.transit.stretch,
          s,
        )
      this.values[offset + 5] = arrival * landed * motion
      this.values[offset + 10] = Math.sqrt(arrival)
      pass.setBindGroup(0, this.groups[this.active]!, [i * STRIDE])
      pass.dispatchWorkgroups(this.n / 8, this.n / 8)
      this.active = 1 - this.active
    }
    this.device.queue.writeBuffer(this.params, 0, this.values, 0, ((count - 1) * STRIDE) / 4 + STEP_FLOATS)
    // The world topology is constant over every step in the dispatch.
    // Keep it out of the 256 byte dynamic record so each substep can
    // follow the same changing shoreline as the contact solve.
    const topology = spaces.indexOf(s.space)
    const struck = !!strikes?.some((share, i) => i % 4 === 2 && share > 0)
    const [drying, rain] = rockFilmRates(s)
    if (
      this.topology[0] !== topology ||
      struck ||
      this.topology[1] ||
      this.topology[2] !== drying ||
      this.topology[3] !== rain
    ) {
      this.topology[2] = drying
      this.topology[3] = rain
      this.topology[0] = topology
      this.topology[1] = +struck
      this.topology.fill(0, 4)
      if (struck) this.topology.set(strikes!, 4)
      this.device.queue.writeBuffer(this.params, metalOffset + metalBytes, this.topology)
    }
    pass.end()
  }
  clear(cmd: GPUCommandEncoder) {
    this.rain.rewind()
    for (const buffer of this.buffers) cmd.clearBuffer(buffer)
  }
  destroy() {
    this.rain.destroy()
    this.storage.destroy()
  }
}

// Per-second rates. Round once before comparing to the GPU upload cache.
export function rockFilmRates(s: Settings) {
  const rain = ['Rain', 'Sideways rain', 'Drizzle', 'Hail'].includes(s.weather) ? s.rain / 100 : 0
  const solar = Math.max(0, Math.sin((s.elevation * Math.PI) / 180)) * s.sunlight
  const drying =
    (0.075 + 0.26 * solar + 0.012 * Math.abs(s.wind)) * (1 - 0.75 * rain) * (1 - (0.95 * s.freeze) / 100)
  return [Math.fround(drying), Math.fround(rain * 0.46)] as const
}
