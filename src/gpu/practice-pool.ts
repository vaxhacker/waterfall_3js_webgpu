import { Simulation, solverSteps, STEP } from '../sim/dynamics'
import { rippleUniforms, ripplezKeys } from '../sim/ripples'
import { defaults, type Settings } from '../sim/settings'
import type { PoolArea, PoolSource } from './pool-monitor'
import { WaveGrid } from './solver'

const cells = 192, bedSide = 256, basin = 16
const vectors = 23 + 2 + 6 + 58
const originZ = (basin - 24) / 2
const liquid = ['gravity', 'fluidity', 'viscosity', 'tension', 'pi', 'chaos'] as const

/** Still water: no falls, river, weather or scenery. Only the settings that
 * shape waves come from the caller. */
export function practiceSettings(s: Settings): Settings {
  const kept = Object.fromEntries([...ripplezKeys, ...liquid].map((key) => [key, s[key as keyof Settings]]))
  return { ...defaults, ...kept, basin, flow: 0, sideJets: 0, outfallCount: 0, spray: 0, current: 0, whirlSpeed: 0,
    riverEnabled: false, hardFloor: false, freeze: 0, space: 'Gorge', routes: {} }
}
export function practiceArea(width: number, height: number): PoolArea {
  const across = 13, down = (across * height) / Math.max(1, width)
  return { left: -across / 2, top: originZ - down / 2, width: across, height: down }
}
/** Frame values in the order of practice-frame.wgsl. */
export function practiceFrame(s: Settings, sim: Pick<Simulation, 'time' | 'rings'>) {
  const frame = new Float32Array(vectors * 4)
  frame.set([
    0, 0, 0, sim.time, s.ripple / 100, s.travel, 0, 0, 0, Math.log10(1 + s.viscosity), 0, 0, s.gravity, 0, 0, 0,
    s.fluidity, 0, 0, 0, s.waveK, s.phase, s.harmonic, s.chaos, s.pi / Math.PI, 0, 0, 0, 0, 0, s.swell, 0,
    0, 0, 0, 0, 0, 0, 0, 0, cells, 0, 0, 0, s.basin, originZ, 0, 0, ...rippleUniforms(s), ...sim.rings,
  ])
  return frame
}
/** A bank all round, just inside the picture, so waves have a wall to meet. */
function puddle({ width, height }: PoolArea) {
  const bed = new Float32Array(bedSide ** 2)
  const x0 = width / 2 - 0.35, z0 = height / 2 - 0.35, corner = 1.6
  for (let j = 0; j < bedSide; j++) for (let i = 0; i < bedSide; i++) {
    const x = Math.abs((i / bedSide - 0.5) * basin), z = Math.abs((j / bedSide - 0.5) * basin)
    const out = Math.hypot(Math.max(0, x - x0 + corner), Math.max(0, z - z0 + corner)) - corner
    bed[j * bedSide + i] = out > 0 ? 2 : -3
  }
  return bed
}

/** A second, private instance of the pool: the same Simulation clock, ring
 * list and WaveGrid as the waterfall, with no way back into the scene. */
export class PracticePool {
  readonly sim = new Simulation()
  private device?: GPUDevice
  private grid?: WaveGrid
  private bed?: GPUBuffer
  private frame?: GPUBuffer
  private shape = 0
  private owed = 0

  tap(x: number, z: number, s: Settings, size: number) {
    this.sim.touchPool(x, z, practiceSettings(s), size)
  }
  clear() {
    this.sim.rings.fill(0)
    this.sim.impacts.length = 0
    this.close()
  }
  /** Move on by some seconds and return what to draw. */
  advance(device: GPUDevice, authored: Settings, seconds: number, area: PoolArea): PoolSource {
    const s = practiceSettings(authored)
    if (this.device !== device) this.close()
    this.device = device
    this.bed ??= device.createBuffer({ size: bedSide ** 2 * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
    this.frame ??= device.createBuffer({ size: vectors * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.grid ??= new WaveGrid(device, cells, this.bed)
    if (this.shape !== area.height) {
      this.shape = area.height
      device.queue.writeBuffer(this.bed, 0, puddle(area))
    }
    this.owed = Math.min(0.1, this.owed + seconds)
    const steps = Math.min(Math.floor(this.owed / STEP + 1e-6), Math.floor(128 / solverSteps(s, cells)))
    this.owed = Math.max(0, this.owed - steps * STEP)
    for (let i = 0; i < steps; i++) this.sim.tick(s)
    if (steps) {
      const commands = device.createCommandEncoder({ label: 'Practice pool' })
      this.grid.advance(commands, this.sim, s, steps)
      device.queue.submit([commands.finish()])
    }
    device.queue.writeBuffer(this.frame, 0, practiceFrame(s, this.sim))
    return { frame: this.frame, water: this.grid.current }
  }
  close() {
    this.grid?.destroy()
    this.bed?.destroy()
    this.frame?.destroy()
    delete this.grid
    delete this.bed
    delete this.frame
    delete this.device
    this.shape = this.owed = 0
  }
}
