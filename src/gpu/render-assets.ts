import { originalScale } from '../sim/geometry-detail'
import { filmGrain } from '../sim/optics'
import { uploadScans } from './field'
import { emptyCube } from './local-reflection'
import type { ScenePipelines } from './pipelines'
import { PropPass } from './props'
import { solidDepth } from './render-targets'
import { ResourceGroup } from './resources'
import { DEPTH } from './vertex-layouts'

// A grid has (n + 1)^2 vertices. The 256-cell wave grid already
// exceeds 16 bits even though the regular 152-cell Ultra sheet fits.
export function gridFormat(n: number): GPUIndexFormat {
  return n < 256 ? 'uint16' : 'uint32'
}
function gridIndices(n: number) {
  const Indices = gridFormat(n) === 'uint16' ? Uint16Array : Uint32Array
  const values = new Indices(n * n * 6)
  let offset = 0
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i
      values[offset++] = k
      values[offset++] = k + 1
      values[offset++] = k + n + 1
      values[offset++] = k + 1
      values[offset++] = k + n + 2
      values[offset++] = k + n + 1
    }
  return values
}
function randomTexture(device: GPUDevice, resources: ResourceGroup) {
  const noise = resources.add(
    device.createTexture({
      label: 'Film grain',
      size: [512, 512],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
    }),
  )
  device.queue.writeTexture({ texture: noise }, filmGrain(), { bytesPerRow: 2048 }, [512, 512])
  return noise
}

interface BankBindings {
  maps: GPUTextureView
  surface: GPUTextureView
  fans: GPUTextureView
  minerals: GPUTextureView
  swimmers?: GPUBindGroup
  swimmerPass: () => GPUBindGroup
  passes: readonly [surface: GPUBindGroup, depth: GPUBindGroup]
}

// Read-only GPU data follows the device across the primary view, previews and
// incoming scenes. Releasing the outgoing renderer must leave its partner intact.
export class RenderAssets {
  private users = 0
  private readonly fixed = new ResourceGroup()
  private readonly grids = new Map<number, GPUBuffer>()
  readonly scans: ReturnType<typeof uploadScans>
  readonly noise: GPUTexture
  readonly sprite: GPUBuffer
  readonly props: PropPass
  private readonly bankFlags: readonly [GPUBuffer, GPUBuffer]
  private swimFlag?: GPUBuffer
  private bank?: BankBindings
  readonly fallbackCube: GPUTextureView
  private readonly air = new WeakMap<GPUTextureView, GPUBindGroup>()
  /** One texel: the shader takes it for no picture of the solid scene. */
  readonly fallbackDepth: GPUTextureView
  /** What Looks has compiled on this device. */
  readonly looks = new Set<string>()
  geometryScale = originalScale
  halfReflections = false
  /** A saved picture waits for trees that are still growing, and for looks that are being compiled. */
  finishTrees = false
  constructor(
    private readonly device: GPUDevice,
    readonly pipelines: ScenePipelines,
  ) {
    const { fixed } = this
    try {
      const flag = (v: number) => fixed.add(this.upload(new Uint32Array([v]), GPUBufferUsage.UNIFORM))
      this.bankFlags = [flag(0), flag(1)]
      this.fallbackCube = fixed.add(emptyCube(device)).createView({ dimension: 'cube' })
      this.fallbackDepth = fixed.add(solidDepth(device, 1, 1)).createView()
      this.scans = uploadScans(device)
      fixed.add(this.scans.vertices)
      fixed.add(this.scans.indices)
      this.noise = randomTexture(device, fixed)
      // Share the spray trajectory across the two triangles of each sprite.
      this.sprite = fixed.add(this.upload(new Uint16Array([0, 1, 2, 0, 2, 5]), GPUBufferUsage.INDEX))
      this.props = new PropPass(this.pipelines.prop, data =>
        this.upload(data, data instanceof Uint32Array ? GPUBufferUsage.INDEX : GPUBufferUsage.VERTEX),
      )
    } catch (error) {
      fixed.destroy()
      throw error
    }
  }
  /** The mirror writes its own depth attachment. Sample the empty depth
   * view there so no pass reads an attachment while writing it. */
  airDepth(depth = this.fallbackDepth) {
    let group = this.air.get(depth)
    if (!group) {
      group = this.device.createBindGroup({
        label: 'Depth behind drifting particles',
        layout: this.pipelines.airDepth,
        entries: [{ binding: 2, resource: depth }],
      })
      this.air.set(depth, group)
    }
    return group
  }
  swimmerPass() {
    if (!this.bank) throw Error('Bank maps must be bound before drawing')
    this.bank.swimmers ??= this.bank.swimmerPass()
    return this.bank.swimmers
  }

  bankPass(depthOnly = false) {
    if (!this.bank) throw Error('Bank maps must be bound before drawing')
    return this.bank.passes[depthOnly ? 1 : 0]
  }

  bindBanks(maps: GPUTextureView, surface: GPUTextureView, fans = maps, minerals = maps) {
    const previous = this.bank
    if (
      previous?.maps === maps &&
      previous.surface === surface &&
      previous.fans === fans &&
      previous.minerals === minerals
    )
      return

    // A preview shares these groups. Publish both passes and their key together.
    const pass = (buffer: GPUBuffer, label: string) =>
      this.device.createBindGroup({
        label,
        layout: this.pipelines.bankPhase,
        entries: [
          { binding: 0, resource: { buffer } },
          { binding: 13, resource: surface },
          { binding: 14, resource: maps },
          { binding: 15, resource: fans },
          { binding: 16, resource: minerals },
        ],
      })
    this.bank = {
      maps,
      surface,
      fans,
      minerals,
      swimmerPass: () => {
        this.swimFlag ??= this.fixed.add(this.upload(new Uint32Array([2]), GPUBufferUsage.UNIFORM))
        return pass(this.swimFlag, 'Swimmer surface')
      },
      passes: [pass(this.bankFlags[0], 'Bank surface'), pass(this.bankFlags[1], 'Bank depth')],
    }
  }

  upload(data: Float32Array | Uint16Array | Uint32Array, usage: GPUBufferUsageFlags) {
    const buf = this.device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
    try {
      new Uint8Array(buf.getMappedRange()).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
      buf.unmap()
      return buf
    } catch (error) {
      buf.destroy()
      throw error
    }
  }
  grid(n: number) {
    let grid = this.grids.get(n)
    if (!grid) {
      grid = this.upload(gridIndices(n), GPUBufferUsage.INDEX)
      this.grids.set(n, grid)
    }
    return grid
  }
  // At most one stationary depth image across the main stage, a
  // transition partner, live tiles and stills sharing these assets.
  private stoneDepth?: GPUTexture
  reserveDepth(side: number) {
    if (this.stoneDepth) return
    this.stoneDepth = this.device.createTexture({
      label: 'Fixed stone depth',
      size: [side, side],
      format: DEPTH,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    return this.stoneDepth
  }
  releaseDepth() {
    this.stoneDepth?.destroy()
    delete this.stoneDepth
  }
  retain() {
    this.users++
  }
  release() {
    if (--this.users) return
    this.releaseDepth()
    this.props.destroy()
    this.scans.releaseFine()
    this.scans.releaseReflection()
    this.fixed.destroy()
    for (const grid of this.grids.values()) grid.destroy()
  }
}
