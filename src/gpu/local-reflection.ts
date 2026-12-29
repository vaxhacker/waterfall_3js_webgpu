import { Matrix4, Vector3 } from 'three'
import { riverPoint } from '@waterfallsim/studio/scene/channel'
import { jetReach } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { sphereAnchor } from '@waterfallsim/studio/scene/suspended'
import { frameRoom, globalOffset as offset } from '@waterfallsim/studio/graphics/frame/globals'
import shader from './probe-radiance.wgsl'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

// Native WebGPU cube order. Each triple gives signed axes for increasing
// texture U, upward image Y, and distance in front of the camera.
const bases = [
  [-3, 2, 1],
  [3, 2, -1],
  [1, -3, 2],
  [1, 3, -2],
  [1, 2, 3],
  [-1, 2, -3],
] as const
const near = 0.055,
  far = 180
const colorFormat = 'rgba16float'
const levels = 6
const direction = (axis: number, coordinate: number) => (Math.abs(axis) === coordinate ? Math.sign(axis) : 0)

/** The shared reflection path mirrors world Y in clip() and mirrors the
 * sky vector back. Absorb that convention into this camera's Y column. */
export function faceProjection(face: number, center: Vector3, result = new Matrix4()) {
  const [r, v, f] = bases[face]!
  const offset = (axis: number) => -Math.sign(axis) * center.getComponent(Math.abs(axis) - 1)
  // For forward distance d, clip.w = d and clip.z = scale × (d − near). Their
  // quotient runs from 0 to 1 and is linear in 1/d, which recordFace recovers.
  const scale = far / (far - near)
  return result.set(
    direction(r, 1),
    -direction(r, 2),
    direction(r, 3),
    offset(r),
    direction(v, 1),
    -direction(v, 2),
    direction(v, 3),
    offset(v),
    scale * direction(f, 1),
    -scale * direction(f, 2),
    scale * direction(f, 3),
    scale * (offset(f) - near),
    direction(f, 1),
    -direction(f, 2),
    direction(f, 3),
    offset(f),
  )
}

type SceneBinding = (camera: GPUBuffer) => GPUBindGroup
type DrawFace = (pass: GPURenderPassEncoder, vp: Matrix4, face: number) => void
type Filters = { record: GPURenderPipeline; filter: GPURenderPipeline }
const pipelineCache = new WeakMap<GPUDevice, Filters>()
const preparing = new WeakMap<GPUDevice, Promise<void>>()
function filters<T>(device: GPUDevice, create: (spec: GPURenderPipelineDescriptor) => T) {
  const module = device.createShaderModule({ label: 'Local reflection distance and radiance', code: shader })
  const make = (entryPoint: string) =>
    create({
      label: entryPoint,
      layout: 'auto',
      vertex: { module, entryPoint: 'radianceVS' },
      fragment: { module, entryPoint, targets: [{ format: colorFormat }] },
    })
  return { record: make('recordFace'), filter: make('filterFace') }
}

// Position the eye in front of the brink, just below the water that
// rounds the lip. Reflected rays into the canyon now see near surfaces.
export function curtainEye(s: Settings) {
  const point = riverPoint(s, 0)
  point.y = Math.max(0.45, point.y - 1.42)
  point.z += Math.max(0.65, 0.95 * jetReach(s))
  return point
}

export function emptyCube(device: GPUDevice) {
  return device.createTexture({
    label: 'Inactive mirror probe',
    size: [1, 1, 6],
    format: colorFormat,
    usage: GPUTextureUsage.TEXTURE_BINDING,
  })
}

/** The six face cameras share one color and depth attachment. Keep each
 * mip's output with the pipeline and group that read the preceding level. */
function createFaces(device: GPUDevice, side: number, passes: Filters) {
  return allocateTogether(resources => {
    const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    const texture = (spec: Omit<GPUTextureDescriptor, 'usage'>) =>
      resources.add(device.createTexture({ ...spec, usage }))
    const color = texture({ label: 'Mirror face', size: [side, side], format: colorFormat }).createView()
    const depth = texture({
      label: 'Mirror visibility',
      size: [side, side],
      format: 'depth32float',
    }).createView()
    const cube = texture({
      label: 'Local scene radiance and inverse distance',
      size: [side, side, 6],
      format: colorFormat,
      mipLevelCount: levels,
    })
    const view = cube.createView({ dimension: 'cube' })
    const scene: GPURenderPassDescriptor = {
      label: 'Local surroundings',
      colorAttachments: [{ view: color, loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: {
        view: depth,
        depthClearValue: 1,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    }
    const record = device.createBindGroup({
      layout: passes.record.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: color },
        { binding: 1, resource: depth },
      ],
    })
    const filter = passes.filter.getBindGroupLayout(0)
    const faces = Array.from({ length: 6 }, (_, face) => {
      const camera = resources.add(
        device.createBuffer({
          label: 'Reflection viewpoint',
          size: frameRoom * Float32Array.BYTES_PER_ELEMENT,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        }),
      )
      let last: GPUTextureView | undefined
      const mips = Array.from({ length: levels }, (_, level) => {
        const next = cube.createView({
          dimension: '2d',
          baseArrayLayer: face,
          arrayLayerCount: 1,
          baseMipLevel: level,
          mipLevelCount: 1,
        })
        const target: GPURenderPassDescriptor = {
          label: level ? 'Filter local highlights' : 'Record surroundings',
          colorAttachments: [{ view: next, loadOp: 'clear', storeOp: 'store' }],
        }
        const group = last
          ? device.createBindGroup({ layout: filter, entries: [{ binding: 0, resource: last }] })
          : record
        last = next
        return { target, group, pipeline: level ? passes.filter : passes.record }
      })
      return { camera, mips }
    })
    return { resources, scene, view, faces }
  })
}

/** One local capture per world. The six faces share a scratch color image
 * and depth attachment. Do not draw the reflective forms into their own
 * capture. Reuse every view and camera across simulation frames. */
export class LocalReflection {
  /** Precompile both filters once. An immediate cut can still install the
   * synchronous pair first, and a rejected hint never blocks drawing. */
  static warm(device: GPUDevice, inTurn = <T>(start: () => Promise<T>) => start()) {
    if (pipelineCache.has(device) || !device.createRenderPipelineAsync) return
    const begun = preparing.get(device)
    if (begun) return begun
    const passes = filters(device, spec => inTurn(() => device.createRenderPipelineAsync(spec)))
    const job = Promise.all([passes.record, passes.filter])
      .then(
        ([record, filter]) => {
          if (!pipelineCache.has(device)) pipelineCache.set(device, { record, filter })
        },
        () => {},
      )
      .finally(() => preparing.delete(device))
    preparing.set(device, job)
    return job
  }
  /** Finish all six faces before releasing the previous resolution. */
  static resize(device: GPUDevice, current: LocalReflection | undefined, side: number) {
    if (side === (current?.side ?? 0)) return current
    const next = side ? new LocalReflection(device, side) : undefined
    current?.destroy()
    return next
  }

  private readonly cube: ReturnType<typeof createFaces>

  get view() {
    return this.cube.view
  }

  readonly position = new Vector3()
  private readonly projection = new Matrix4()
  private readonly inverse = new Matrix4()
  private readonly frame = new Float32Array(frameRoom)
  private readonly connections = new WeakMap<SceneBinding, GPUBindGroup[]>()
  private key = ''
  private cursor = 0
  private time = -Infinity
  private lastPhoto: symbol | undefined
  private captured = 0
  private compactRocks = false
  private rockSurface: GPUTextureView | undefined
  constructor(
    private readonly device: GPUDevice,
    readonly side: number,
  ) {
    let passes = pipelineCache.get(device)
    if (!passes) {
      passes = filters(device, spec => device.createRenderPipeline(spec))
      pipelineCache.set(device, passes)
    }
    this.cube = createFaces(device, side, passes)
  }

  prepare(s: Settings, travel: number, time: number, stream: number, photo?: symbol, curtain = false) {
    const anchor = curtain ? curtainEye(s) : sphereAnchor(s, travel)
    const key = [
      s.terrainSeed,
      s.region,
      s.bed,
      s.backdrop,
      s.sky,
      s.look,
      s.liquid,
      s.orbAnchor,
      stream,
    ].join('|')
    // Measure travel from the shared capture centre. Three 20 cm moves in one
    // direction cross the 52 cm limit even though no single move does. Recentring
    // all six faces together keeps a single origin for their distances.
    const delta = Math.hypot(
      this.position.x - anchor.x,
      this.position.y - Math.max(0.24, anchor.y),
      this.position.z - anchor.z,
    )
    const samePhoto = photo && this.lastPhoto === photo && time === this.time
    const changed = key !== this.key || delta > 0.52 || time < this.time || time - this.time > 1
    const refresh = changed || !!photo
    if (changed) {
      this.position.set(anchor.x, Math.max(0.24, anchor.y), anchor.z)
      this.key = key
      this.cursor = 0
    }
    this.captured = samePhoto && !changed ? 0 : refresh ? 6 : 1
    this.lastPhoto = photo
    this.time = time
    return this
  }

  capture(
    cmd: GPUCommandEncoder,
    bind: SceneBinding,
    frame: Float32Array,
    grid: number,
    draw: DrawFace,
    compactRocks = false,
    rockSurface?: GPUTextureView,
  ) {
    // A 64px probe can survive a quality switch or a single-tile photo.
    // A streamed scan can also change while paused, with no further
    // frames to refresh the remaining faces. Compare the bound view.
    if ((this.compactRocks && !compactRocks) || this.rockSurface !== rockSurface) this.captured = 6
    this.compactRocks = compactRocks
    this.rockSurface = rockSurface
    if (!this.captured) return
    let groups = this.connections.get(bind)
    if (!groups) {
      groups = this.cube.faces.map(({ camera }) => bind(camera))
      this.connections.set(bind, groups)
    }
    const f = this.frame,
      c = this.position
    f.set(frame)
    f[offset.eye] = c.x
    f[offset.eye + 1] = -c.y
    f[offset.eye + 2] = c.z
    f[offset.detail + 1] = grid
    f[offset.detail + 2] = 1
    f[offset.screen] = f[offset.screen + 1] = this.side
    f.set([1, 1, 0, 0, 1, 1, 0, 0], offset.photoUV)
    for (let n = 0; n < this.captured; n++) {
      const face = this.cursor
      this.cursor = (face + 1) % 6
      const vp = faceProjection(face, c, this.projection)
      f.set(vp.elements, offset.vp)
      f.set(this.inverse.copy(vp).invert().elements, offset.inv)
      const { camera, mips } = this.cube.faces[face]!
      this.device.queue.writeBuffer(camera, 0, f)
      const scene = cmd.beginRenderPass(this.cube.scene)
      scene.setBindGroup(0, groups[face]!)
      draw(scene, vp, face)
      scene.end()
      for (const { target, pipeline, group } of mips) {
        const pass = cmd.beginRenderPass(target)
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.draw(3)
        pass.end()
      }
    }
  }

  destroy() {
    this.cube.resources.destroy()
  }
}
