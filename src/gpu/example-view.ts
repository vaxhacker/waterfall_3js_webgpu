import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import { DEPTH, FLOAT } from './vertex-layouts'

/** The frame the scene has just drawn, as an example in a window needs it. */
export interface ExampleFrame {
  s: Settings
  /** The numbers every shader reads, and where those of a print, the two
   * amounts of rising mist and the shade of the redwoods begin. */
  globals: Float32Array
  photo: number
  mist: number
  canopy: number
  /** Cells along one side of the falling sheet. */
  mesh: number
  bind: (camera: GPUBuffer) => GPUBindGroup
}
type Images = Record<'color' | 'depth', GPUTexture>

/** Pictures a second in a window. */
export const fastest = 24
/** The curve of a print for a colour `c`. An example has no scene around it, so a plain one is enough. */
export const plainPrint = 'pow(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),vec3f(1./2.2))'
const widest = 4096
// Where the shaders keep each number that a picture of its own changes.
const eyeAt = 48, sunAt = 52, skyAt = 69, bendAt = 70, detailAt = 80, screenAt = 92, dayAt = 111, barsAt = 154, patternAt = 180, hazeAt = 271, blendAt = 299
/** Where the sun stands, how strong it is, and how much of the sky a forest overhead shuts out. */
export interface ExampleLight {
  readonly sun: readonly [number, number, number]
  readonly day: number
  readonly shade: number
}
/** Plain daylight from the left. */
export const daylight: ExampleLight = { sun: [-.48, .62, .62], day: .72, shade: 0 }

/** The camera and the pictures of an example that a window shows on its own.
 * It stands far from the scene, in the same light everywhere. */
export class ExampleView {
  readonly camera = new PerspectiveCamera()
  readonly vp = new Matrix4()
  /** The numbers every shader reads, for this picture and for the last one. */
  readonly values = new Float32Array(4096)
  readonly shown = new Float32Array(4096)
  private readonly inverse = new Matrix4()
  private images: Images | undefined
  private card: { device: GPUDevice; uniform: GPUBuffer } | undefined
  private bound: { from: ExampleFrame['bind']; group: GPUBindGroup } | undefined

  /** `subject` names the pictures, as in "Depth of the poppies". */
  constructor(private readonly subject: string) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
  }

  /** Whether everything on the card belongs to this device, and is not from before a restart. */
  on(device: GPUDevice) { return this.card?.device === device }

  /** Size the pictures for a canvas in device pixels, `scale` times as fine. */
  open(device: GPUDevice, across: number, down: number, scale: number): Images {
    if (!this.on(device)) this.close()
    this.card ??= { device, uniform: device.createBuffer({ label: `Camera on ${this.subject}`, size: this.values.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }) }
    const fine = Math.min(scale, widest / Math.max(across, down))
    const width = Math.max(1, Math.round(across * fine)), height = Math.max(1, Math.round(down * fine)), { images } = this
    if (images?.color.width === width && images.color.height === height) return images
    this.wipe()
    const image = (label: string, format: GPUTextureFormat) => device.createTexture({
      label: `${label} of ${this.subject}`, format, size: [width, height],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.images = { color: image('Picture', FLOAT), depth: image('Depth', DEPTH) }
    return this.images
  }

  /** Take over the frame of the scene, seen through this camera. */
  aim({ globals, photo, mist, canopy, mesh }: ExampleFrame, { width, height }: GPUTexture, { sun, day, shade } = daylight) {
    const { camera, values, vp } = this
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    values.set(globals)
    values.set(vp.elements)
    values.set(this.inverse.copy(vp).invert().elements, 16)
    values.set(camera.position.toArray(), eyeAt)
    values.set(sun, sunAt)
    values[skyAt] = 0
    // The space of the scene can be bent or folded. The example stands in a straight one.
    values[bendAt] = 0
    values[patternAt] = 0
    values[dayAt] = day
    values[detailAt + 1] = mesh
    values[detailAt + 2] = 0
    values[detailAt + 3] = 0
    values[screenAt] = width
    values[screenAt + 1] = height
    // Where the light stands in the picture of the scene. No example asks.
    values.fill(0, screenAt + 2, screenAt + 4)
    // One whole print, without the bars of a wide film, a scene blending in, its mist or its trees.
    values.set([1, 1, 0, 0, 1, 1], photo)
    values.fill(0, mist, mist + 2)
    values.set([shade, 0, 0, 0], canopy)
    // It stands in clear air, however far away the camera is.
    values[hazeAt] = 0
    values[barsAt] = 0
    values[blendAt] = 0
  }
  /** Hold the wind and the light at one moment. */
  freeze() { this.values[eyeAt + 3] = 0 }
  /** Pixels that a metre covers from one metre away. */
  get pixels() { return (this.images?.color.height ?? 0) / 2 / Math.tan(this.camera.fov * Math.PI / 360) }

  /** Whether the last picture would come out just the same. */
  rests({ bind }: ExampleFrame) {
    return this.bound?.from === bind && this.values.every((value, i) => value === this.shown[i])
  }
  /** Give the numbers to the card, and bind them for the shaders of the scene. */
  load({ bind }: ExampleFrame) {
    const { card, values } = this
    if (!card) throw Error('Open the pictures first')
    this.shown.set(values)
    card.device.queue.writeBuffer(card.uniform, 0, values)
    if (this.bound?.from !== bind) this.bound = { from: bind, group: bind(card.uniform) }
    return { uniform: card.uniform, group: this.bound.group }
  }

  private wipe() {
    this.images?.color.destroy()
    this.images?.depth.destroy()
    this.images = undefined
  }
  close() {
    this.wipe()
    this.card?.uniform.destroy()
    this.card = undefined
    this.bound = undefined
  }
}
