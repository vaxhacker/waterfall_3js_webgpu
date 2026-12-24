import { Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { DEPTH, FLOAT } from './vertex-layouts'

/** The frame the scene has just drawn, as a second camera needs it. */
export interface SceneFrame {
  s: Settings
  terrain: Terrain
  /** The numbers every shader reads, and where those of a print and the
   * two amounts of rising mist begin. */
  globals: Float32Array
  photo: number
  mist: number
  /** Cells along one side of the falling sheet. */
  mesh: number
  bind: (camera: GPUBuffer) => GPUBindGroup
  /** Draw the land, the plants, the sky and the water. */
  world(pass: GPURenderPassEncoder, vp: Matrix4): void
  /** Bloom, exposure, grade and film, as the scene has them. */
  print(cmd: GPUCommandEncoder, camera: GPUBuffer, images: WindowImages): void
  format: GPUTextureFormat
}
export type WindowImages = Record<'color' | 'depth' | 'glow' | 'print', GPUTexture>

// Where the shaders keep each number that a second picture changes.
const eyeAt = 48, sunAt = 52, skyAt = 69, detailAt = 80, screenAt = 92, dayAt = 111, focusAt = 152, barsAt = 154, airAt = 271, blendAt = 299
/** The thick air of a few drawn styles. */
const hazesAt = [303, 860, 869, 1828]
/** The near and far planes of the scene's camera, which its shaders know. */
export const nearest = .07, farthest = 160
/** Pictures a second in a window. */
export const fastest = 24
const widest = 4096
/** The usual curve of a print, for a picture that skips the scene's own finish. */
export const plainPrint = 'pow(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),vec3f(1./2.2))'

/** The values of a second camera on the card, bound for the shaders of the scene. */
export class CameraValues {
  private held?: { device: GPUDevice; buffer: GPUBuffer; from: SceneFrame['bind']; group: GPUBindGroup }
  constructor(private readonly label: string) {}
  /** Whether the last pictures of the scene are still the ones that were bound. */
  fits({ bind }: SceneFrame) { return this.held?.from === bind }
  load(device: GPUDevice, { bind }: SceneFrame, values: Float32Array<ArrayBuffer>) {
    if (this.held?.device !== device) this.close()
    const buffer = this.held?.buffer ??
      device.createBuffer({ label: this.label, size: values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    device.queue.writeBuffer(buffer, 0, values)
    if (this.held?.from === bind) return this.held
    return this.held = { device, buffer, from: bind, group: bind(buffer) }
  }
  close() {
    this.held?.buffer.destroy()
    delete this.held
  }
}

/** A second camera of the renderer, for the canvas of a window. It sees the
 * last frame of the scene from its own place, into pictures of its own. */
export class WindowCamera {
  readonly lens = new PerspectiveCamera()
  readonly vp = new Matrix4()
  readonly values = new Float32Array(4096)
  private readonly inverse = new Matrix4()
  private readonly sun = new Vector3()
  private held?: WindowImages & { device: GPUDevice; format: GPUTextureFormat }

  /** `subject` names the pictures, as in "Glow of the poppies". */
  constructor(private readonly subject: string) {
    this.lens.coordinateSystem = WebGPUCoordinateSystem
  }

  /** Size the pictures for a canvas in device pixels, `scale` times as fine. */
  open(device: GPUDevice, format: GPUTextureFormat, across: number, down: number, scale: number) {
    const fine = Math.min(scale, widest / Math.max(across, down))
    const width = Math.max(1, Math.round(across * fine)), height = Math.max(1, Math.round(down * fine)), { held, subject } = this
    if (held?.device === device && held.format === format && held.color.width === width && held.color.height === height) return held
    this.close()
    const image = (label: string, format: GPUTextureFormat, part = 1) => device.createTexture({
      label: `${label} ${subject}`, format, size: [Math.ceil(width / part), Math.ceil(height / part)],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.held = { device, format, color: image('Picture of', FLOAT), depth: image('Depth of', DEPTH), glow: image('Glow of', FLOAT, 4), print: image('Print of', format) }
    return this.held
  }

  /** Take over the frame. Everything else changes `values` after this. */
  read({ globals }: SceneFrame) {
    this.values.set(globals)
  }
  /** Plain daylight from the left, so that the subject reads the same in every scene. */
  daylight() {
    const { values } = this
    values.set([-.48, .62, .62], sunAt)
    values[skyAt] = 0
    values[dayAt] = .72
    values[detailAt + 3] = 0
  }
  /** No air between the eye and the subject, however far away it stands. */
  clearAir() {
    for (const at of [airAt, ...hazesAt]) this.values[at] = 0
  }
  /** The lens of the scene, focused on something this far away. */
  focus(distance: number, blur: number) {
    this.values.set([distance, blur], focusAt)
  }
  /** Hold the wind and the water at one moment. */
  freeze() {
    this.values[eyeAt + 3] = 0
  }

  /** Write the lens into the values with these planes. */
  aim({ mesh, photo, mist }: SceneFrame, { width, height }: GPUTexture, near = nearest, far = farthest) {
    const { lens, values } = this
    this.cut(near, far)
    values.set(this.inverse.copy(this.vp).invert().elements, 16)
    values.set(lens.position.toArray(), eyeAt)
    values[detailAt + 1] = mesh
    values[detailAt + 2] = 0
    values[screenAt] = width
    values[screenAt + 1] = height
    // One whole print, without the bars of a wide film or a scene blending in.
    values.set([1, 1, 0, 0, 1, 1], photo)
    // That mist is worked out for the eye of the scene. Its flat banks stand in here.
    values.fill(0, mist, mist + 2)
    values[barsAt] = 0
    values[blendAt] = 0
  }
  /** Shafts of light start where the sun stands in this picture. Call it after `aim`. */
  aimShafts() {
    const { lens, sun, values, vp } = this
    sun.fromArray(values, sunAt).multiplyScalar(100).add(lens.position).applyMatrix4(vp)
    values[screenAt + 2] = sun.z > 1 ? 9 : sun.x / 2 + .5
    values[screenAt + 3] = .5 - sun.y / 2
  }
  /** Move only the planes. */
  cut(near: number, far = farthest) {
    const { lens, vp } = this
    lens.near = near
    lens.far = far
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    vp.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
    this.values.set(vp.elements)
  }
  /** Pixels that a metre covers from one metre away. */
  get pixels() { return (this.held?.color.height ?? 0) / 2 / Math.tan(this.lens.fov * Math.PI / 360) }

  close() {
    const { held } = this
    if (held) for (const image of [held.color, held.depth, held.glow, held.print]) image.destroy()
    delete this.held
  }
}
