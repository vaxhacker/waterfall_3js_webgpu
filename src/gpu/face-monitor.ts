import { Matrix4, OrthographicCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { maskUniforms } from '@waterfallsim/studio/scene/mask'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import code from './face.wgsl'
import {
  faceAlone,
  type FaceMesh,
  faceMesh,
  faceShape,
  faceStride,
} from '@waterfallsim/studio/graphics/face-mesh'
import { bowl, faceCamera, type FaceLook } from '@waterfallsim/studio/graphics/face-view'
import stone from './mask.wgsl'
import { fangUniforms } from '@waterfallsim/studio/graphics/mask-bones'
import { fastest } from '@waterfallsim/studio/graphics/window-stage'

/** What the OPEN WIDE window asks for with every picture of its patient. */
export interface FaceShot {
  /** The face under the lamp, or its bones on film. */
  readonly face: 'lamp' | 'film'
  settings(): Settings
  look(): FaceLook
  /** The canvas in device pixels. Nothing is drawn without a size. */
  size(): { across: number; down: number }
  failed(): void
  /** Makes the picture. The window brings this code along, so the start of the page never loads it. */
  open(canvas: HTMLCanvasElement): FaceMonitor
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

const widest = 2400
/** Seconds of falling on Earth after which the water is back where it began. */
export const faceLoop = 2560
/** Where face.wgsl keeps its numbers. tests/face-monitor.test.mjs compares them with it. */
export const faceNumbers = {
  carving: 0,
  view: 20,
  lamp: 36,
  film: 52,
  seat: 68,
  light: 72,
  right: 76,
  bowl: 80,
  fangs: 84,
} as const
const count = 100
const shadeSize = 1024
const samples = 4
const depthFormat: GPUTextureFormat = 'depth24plus'
/** Corners of the sheet of water, as waterVS counts them, and the beads of beadVS. */
const sheetCorners = 6 * 22 * 44,
  beads = 8 + 34

/** The bowl, turned on a wheel: a radius and a height for each step of its wall. */
const wall = [
  [0.5, -5.4],
  [0.62, -5.0],
  [1.3, -4.72],
  [1.84, -4.3],
  [2.06, -3.86],
  [2.2, -3.66],
  [2.34, -3.62],
  [2.42, -3.68],
  [2.4, -3.76],
  [2.3, -3.76],
] as const
const inside = [
  [2.2, -3.66],
  [2.06, -3.74],
  [1.98, -3.95],
  [1.7, -4.4],
  [0.9, -4.7],
  [0, -4.75],
] as const
/** The corners of the bowl and its water, in the layout of the face. */
export function bowlCorners() {
  const corners: number[] = [],
    sides = 72
  const turned = (line: readonly (readonly [number, number])[], finish: number, out: 1 | -1) => {
    const lean = line.map((_, i) => {
      const [ra, ya] = line[Math.max(0, i - 1)]!,
        [rb, yb] = line[Math.min(line.length - 1, i + 1)]!
      const long = Math.hypot(rb - ra, yb - ya) || 1
      return [(out * (yb - ya)) / long, (-out * (rb - ra)) / long] as const
    })
    const corner = (i: number, side: number) => {
      const way = (side / sides) * 2 * Math.PI,
        [radius, height] = line[i]!,
        [flat, up] = lean[i]!
      corners.push(
        bowl.x + radius * Math.sin(way),
        height,
        bowl.z + radius * Math.cos(way),
        flat * Math.sin(way),
        up,
        flat * Math.cos(way),
        finish,
      )
    }
    for (let i = 1; i < line.length; i++)
      for (let side = 0; side < sides; side++) {
        for (const [row, step] of [
          [i - 1, 0],
          [i - 1, 1],
          [i, 1],
          [i - 1, 0],
          [i, 1],
          [i, 0],
        ] as const)
          corner(row, side + step)
      }
  }
  turned(wall.slice(0, 5), 1, 1)
  // A band of chrome around the rim.
  turned(wall.slice(4), 2, 1)
  turned(inside, 1, 1)
  turned(
    [
      [bowl.radius, bowl.water],
      [1.2, bowl.water],
      [0.5, bowl.water],
      [0, bowl.water],
    ],
    3,
    1,
  )
  return new Float32Array(corners)
}

type Pipelines = Awaited<ReturnType<typeof compile>>
/** Both pictures use the same passes. */
const compiled = new WeakMap<GPUDevice, Promise<Pipelines>>()
async function compile(device: GPUDevice) {
  const module = device.createShaderModule({ label: 'Face in a window', code: code + stone })
  const layout = device.createBindGroupLayout({
    label: 'Face in a window',
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } },
    ],
  })
  const plain = device.createBindGroupLayout({
    label: 'Face without its shade',
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} }],
  })
  const format = navigator.gpu.getPreferredCanvasFormat()
  const buffers: GPUVertexBufferLayout[] = [
    {
      arrayStride: 4 * faceStride,
      attributes: [
        { shaderLocation: 0, offset: 0, format: 'float32x3' },
        { shaderLocation: 1, offset: 12, format: 'float32x3' },
        { shaderLocation: 2, offset: 24, format: 'float32' },
      ],
    },
  ]
  const over: GPUBlendState = {
    color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
  }
  // Bone in front of bone leaves less of the film dark.
  const screen: GPUBlendState = {
    color: { srcFactor: 'one-minus-dst', dstFactor: 'one' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
  }
  const pass = (
    name: string,
    vertex: string,
    fragment: string,
    more: { mesh?: boolean; blend?: GPUBlendState; depth?: boolean },
  ) =>
    device.createRenderPipelineAsync({
      label: `Face · ${name}`,
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: { module, entryPoint: vertex, buffers: more.mesh ? buffers : [] },
      fragment: {
        module,
        entryPoint: fragment,
        targets: [{ format, ...(more.blend && { blend: more.blend }) }],
      },
      ...(more.depth !== false && {
        depthStencil: { format: depthFormat, depthWriteEnabled: !more.blend, depthCompare: 'less' },
      }),
      multisample: { count: samples },
    })
  const [solid, water, bead, film, shade] = await Promise.all([
    pass('stone', 'faceVS', 'faceFS', { mesh: true }),
    pass('water', 'waterVS', 'waterFS', { blend: over }),
    pass('beads', 'beadVS', 'beadFS', { blend: over }),
    pass('film', 'filmVS', 'filmFS', { mesh: true, blend: screen, depth: false }),
    device.createRenderPipelineAsync({
      label: 'Face · shade',
      layout: device.createPipelineLayout({ bindGroupLayouts: [plain] }),
      vertex: { module, entryPoint: 'lampVS', buffers },
      depthStencil: {
        format: 'depth32float',
        depthWriteEnabled: true,
        depthCompare: 'less',
        depthBias: 2,
        depthBiasSlopeScale: 2,
      },
    }),
  ])
  return { layout, plain, format, solid, water, bead, film, shade }
}

/** What one canvas keeps on the card. */
function connect(device: GPUDevice, canvas: HTMLCanvasElement, passes: Pipelines) {
  const context = canvas.getContext('webgpu')
  if (!context) throw Error('The face needs a WebGPU canvas')
  context.configure({ device, format: passes.format, alphaMode: 'premultiplied' })
  const numbers = device.createBuffer({
    label: 'Numbers of the face',
    size: 4 * count,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const shade = device.createTexture({
    label: 'Shade on the face',
    size: [shadeSize, shadeSize],
    format: 'depth32float',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  })
  const buffer = { binding: 0, resource: { buffer: numbers } },
    bowlData = bowlCorners()
  const bowlBuffer = device.createBuffer({
    label: 'Bowl',
    size: bowlData.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  })
  device.queue.writeBuffer(bowlBuffer, 0, bowlData)
  return {
    device,
    passes,
    context,
    numbers,
    shade,
    bowl: bowlBuffer,
    bowlCount: bowlData.length / faceStride,
    group: device.createBindGroup({
      layout: passes.layout,
      entries: [
        buffer,
        { binding: 1, resource: shade.createView() },
        {
          binding: 2,
          resource: device.createSampler({ compare: 'less', magFilter: 'linear', minFilter: 'linear' }),
        },
      ],
    }),
    plain: device.createBindGroup({ layout: passes.plain, entries: [buffer] }),
  }
}
interface Mesh {
  buffer: GPUBuffer
  room: number
  face: number
  ribs: number
}

const lamp = new OrthographicCamera(-6.4, 6.4, 6.4, -6.4, 1, 30),
  film = new OrthographicCamera()
for (const camera of [lamp, film]) camera.coordinateSystem = WebGPUCoordinateSystem
const product = new Matrix4()
const looksAt = (camera: OrthographicCamera, from: Vector3) => {
  camera.position.copy(from)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return product.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
}

/** How far the ribs reach, so that the film holds all of them. */
function reach({ corners, face }: FaceMesh) {
  let wide = 0,
    low = 0
  for (let i = face * faceStride; i < corners.length; i += faceStride) {
    wide = Math.max(wide, Math.abs(corners[i]!))
    low = Math.min(low, corners[i + 1]!)
  }
  return { wide, low }
}

/** The carved face by itself, drawn for a window with light of its own and
 * water from its mouth, or on film. It uses the mesh and the stone of the
 * scene, never the scene. It stops with its canvas and never reads a picture back. */
export class FaceMonitor {
  /** How lab.ts tells it from the other pictures. */
  readonly face = true
  private held: ReturnType<typeof connect> | undefined
  private mesh: Mesh | undefined
  private images:
    | {
        color: GPUTexture
        depth: GPUTexture | undefined
        views: [GPUTextureView, GPUTextureView | undefined]
      }
    | undefined
  private device: GPUDevice | undefined
  private passes: Pipelines | undefined
  private shape = ''
  private bones = { wide: 0, low: 0 }
  private turned: number | undefined
  private readonly numbers = new Float32Array(count)
  private readonly shown = new Float32Array(count)
  private stopped = false
  /** The clock of the water, see weightTime in face.wgsl. */
  private time = 0
  private last = -Infinity
  /** A resting scene owes this window its final picture. */
  deferred = false

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly shot: FaceShot,
  ) {}

  paint(device: GPUDevice, force: boolean, paused: boolean) {
    if (this.stopped) return
    if (this.device !== device) {
      this.release()
      this.device = device
      this.compile(device)
    }
    if (!this.passes) return
    const now = performance.now()
    this.deferred = !force && now - this.last < 1000 / fastest
    if (this.deferred) return
    const { across, down } = this.shot.size()
    if (!(across > 0 && down > 0)) return
    // A window that was away goes on where it stopped. The pace follows Gravity, and a sum never jumps when that moves.
    if (!paused && this.shot.face === 'lamp') {
      const pace = Math.sqrt(Math.max(0, this.shot.settings().gravity) / 9.81)
      this.time = (this.time + pace * Math.min(0.1, Math.max(0, (now - this.last) / 1000))) % faceLoop
    }
    this.last = now
    try {
      const small = Math.min(1, widest / Math.max(across, down))
      this.draw(
        device,
        this.passes,
        Math.max(1, Math.round(across * small)),
        Math.max(1, Math.round(down * small)),
        force,
      )
    } catch (error) {
      this.fail(error)
    }
  }

  private compile(device: GPUDevice) {
    const passes = compiled.get(device) ?? compile(device)
    compiled.set(device, passes)
    passes.then(
      ready => {
        if (this.device !== device) return
        this.passes = ready
        this.shot.refresh?.()
      },
      error => {
        if (this.device === device) this.fail(error)
      },
    )
  }

  private draw(device: GPUDevice, passes: Pipelines, width: number, height: number, force: boolean) {
    this.held ??= connect(device, this.canvas, passes)
    const { held } = this,
      s = this.shot.settings()
    const carved = this.carve(device, s),
      { turn } = this.shot.look(),
      lit = this.shot.face === 'lamp'
    this.count(s, width, height)
    const { canvas, numbers, shown, mesh } = this
    const same =
      !force &&
      !carved &&
      canvas.width === width &&
      canvas.height === height &&
      numbers.every((value, i) => value === shown[i])
    if (same || !mesh) return
    shown.set(numbers)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    device.queue.writeBuffer(held.numbers, 0, numbers)
    const cmd = device.createCommandEncoder({ label: 'Face in a window' })
    // The lamp hangs still over the chair, so only a new shape or a turn of the head moves the shade.
    if (lit && (carved || force || this.turned !== turn)) {
      this.turned = turn
      const pass = cmd.beginRenderPass({
        label: 'Face · shade',
        colorAttachments: [],
        depthStencilAttachment: {
          view: held.shade.createView(),
          depthLoadOp: 'clear',
          depthClearValue: 1,
          depthStoreOp: 'store',
        },
      })
      pass.setPipeline(passes.shade)
      pass.setBindGroup(0, held.plain)
      pass.setVertexBuffer(0, mesh.buffer)
      pass.draw(mesh.face)
      pass.setVertexBuffer(0, held.bowl)
      pass.draw(held.bowlCount)
      pass.end()
    }
    const [color, depth] = this.sized(device, passes.format, width, height)
    const pass = cmd.beginRenderPass({
      label: 'Face in a window',
      colorAttachments: [
        {
          view: color,
          resolveTarget: held.context.getCurrentTexture().createView(),
          loadOp: 'clear',
          storeOp: 'discard',
          clearValue: lit ? [0, 0, 0, 0] : [0.016, 0.05, 0.062, 1],
        },
      ],
      ...(depth && {
        depthStencilAttachment: {
          view: depth,
          depthLoadOp: 'clear' as const,
          depthClearValue: 1,
          depthStoreOp: 'discard' as const,
        },
      }),
    })
    pass.setBindGroup(0, held.group)
    pass.setVertexBuffer(0, mesh.buffer)
    if (lit) {
      pass.setPipeline(passes.solid)
      pass.draw(mesh.face)
      pass.setVertexBuffer(0, held.bowl)
      pass.draw(held.bowlCount)
      pass.setPipeline(passes.water)
      pass.draw(sheetCorners)
      pass.setPipeline(passes.bead)
      pass.draw(6, beads)
    } else {
      pass.setPipeline(passes.film)
      pass.draw(mesh.face + mesh.ribs)
    }
    pass.end()
    device.queue.submit([cmd.finish()])
  }

  /** A new mesh for a new shape. */
  private carve(device: GPUDevice, s: Settings) {
    const shape = faceShape.map(key => s[key]).join()
    if (this.mesh && shape === this.shape) return false
    const made = faceMesh(s),
      { corners, face, ribs } = made
    if (!this.mesh || this.mesh.room < corners.byteLength) {
      this.mesh?.buffer.destroy()
      const room = Math.ceil((1.3 * corners.byteLength) / 1024) * 1024
      this.mesh = {
        room,
        face,
        ribs,
        buffer: device.createBuffer({
          label: 'Face',
          size: room,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        }),
      }
    }
    device.queue.writeBuffer(this.mesh.buffer, 0, corners)
    Object.assign(this.mesh, { face, ribs })
    this.bones = reach(made)
    this.shape = shape
    return true
  }

  /** The numbers of the shader for this picture. */
  private count(s: Settings, width: number, height: number) {
    const { numbers } = this,
      look = this.shot.look(),
      own = faceAlone(s)
    numbers.set(maskUniforms(own), faceNumbers.carving)
    const camera = faceCamera(look, width / height),
      { x, y, z } = camera.position
    product.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    numbers.set(product.elements, faceNumbers.view)
    const pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height
    numbers.set([x, y, z, pixel], faceNumbers.seat)
    const cos = Math.cos(look.turn),
      sin = Math.sin(look.turn)
    // The lamp stands above the picture and a little to the right, whichever way the face looks.
    const light = new Vector3(0.36, 0.72, 0.66).normalize()
    light.set(light.x * cos - light.z * sin, light.y, light.x * sin + light.z * cos)
    numbers.set([...light.toArray(), this.time], faceNumbers.light)
    numbers.set([cos, 0, sin, bowl.water], faceNumbers.right)
    numbers.set([bowl.x, bowl.z, bowl.radius, s.maskDrips], faceNumbers.bowl)
    numbers.set(looksAt(lamp, light.multiplyScalar(15)), faceNumbers.lamp)
    numbers.set(
      fangUniforms(own, { at: () => bowl.water }).map((value, i) => (i % 4 === 3 ? +!!value : value)),
      faceNumbers.fangs,
    )
    if (this.shot.face === 'lamp') return
    // The jaw, the lowest rib and the width of the ribs have to fit. Height to spare goes to the skull, which is whole without ribs.
    const aspect = width / height,
      low = Math.min(-1.2 - 2.1 * s.maskJaw, this.bones.low - 0.4)
    const tall = Math.max((this.mesh?.ribs ? 3.6 : 5.3) - low, (2 * (this.bones.wide + 0.5)) / aspect)
    const high = Math.min(low + tall, (low + 5.3 + tall) / 2)
    Object.assign(film, {
      left: (-tall * aspect) / 2,
      right: (tall * aspect) / 2,
      top: high,
      bottom: high - tall,
      near: 1,
      far: 60,
    })
    numbers.set(looksAt(film, new Vector3(0, 0, 30)), faceNumbers.film)
  }

  private sized(device: GPUDevice, format: GPUTextureFormat, width: number, height: number) {
    const { images } = this
    if (images?.color.width === width && images.color.height === height) return images.views
    images?.color.destroy()
    images?.depth?.destroy()
    const image = (label: string, format: GPUTextureFormat) =>
      device.createTexture({
        label,
        format,
        size: [width, height],
        sampleCount: samples,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      })
    const color = image('Face', format),
      depth = this.shot.face === 'lamp' ? image('Depth of the face', depthFormat) : undefined
    this.images = { color, depth, views: [color.createView(), depth?.createView()] }
    return this.images.views
  }

  private fail(error: unknown) {
    logger('Graphics').warn('The face of a window stopped drawing', error)
    this.stopped = true
    this.close()
    this.shot.failed()
  }
  private release(keep = false) {
    const { held, mesh, images } = this
    held?.numbers.destroy()
    held?.shade.destroy()
    held?.bowl.destroy()
    if (!keep) held?.context.unconfigure()
    mesh?.buffer.destroy()
    images?.color.destroy()
    images?.depth?.destroy()
    this.held = this.mesh = this.images = this.passes = this.device = this.turned = undefined
  }
  /** A window that is only covered or folded keeps its last picture. */
  close(keep = false) {
    this.release(keep)
    this.last = -Infinity
    this.deferred = false
  }
}
