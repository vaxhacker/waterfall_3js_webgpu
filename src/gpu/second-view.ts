import { Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import { DEPTH, FLOAT } from './vertex-layouts'

/** Where the shaders keep each number that a second camera changes. */
export const frameAt = {
  vp: 0, inverse: 16, eye: 48, sun: 52, sky: 69, detail: 80, screen: 92, day: 111, focus: 152, bars: 154, air: 271, blend: 299,
  hazeOfGame: 303, hazeOfVideo: 860, hazeOfRealm: 869, hall: 1828,
} as const
/** The near and far planes of the scene's camera, which its shaders know. */
export const nearest = .07, farthest = 160
/** Values of the frame that a second camera takes over. */
export const frameValues = () => new Float32Array(4096)

/** A picture that one pass draws and the next one reads. */
export const windowPicture = (device: GPUDevice, label: string, format: GPUTextureFormat, width: number, height: number, part = 1) =>
  device.createTexture({
    label, format, size: [Math.ceil(width / part), Math.ceil(height / part)],
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  })
export const windowCamera = (device: GPUDevice, label: string) =>
  device.createBuffer({ label, size: 4 * frameValues().length, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })

/** Where the frame keeps the numbers of its print and of its mist, and how
 * finely the falls are drawn there. */
export interface FrameLayout {
  photo: number
  mist: number
  /** Cells along one side of the falling sheet. */
  mesh: number
}
/** Depth in a pass whose camera leaves out all that is nearer than `near`, on
 * the scale that the shaders and the finish read. */
export const depthFrom = (near: number) => farthest / (farthest - nearest) * (1 - nearest / near)

/** The camera of a window, and the numbers of a frame as that camera needs
 * them. Copy those of the scene into `values`, place the camera, then `aim`. */
export class SecondEye {
  readonly camera = new PerspectiveCamera()
  readonly vp = new Matrix4()
  readonly values = frameValues()
  private readonly shown = frameValues()
  private readonly inverse = new Matrix4()
  private readonly sun = new Vector3()

  constructor() { this.camera.coordinateSystem = WebGPUCoordinateSystem }

  /** One whole print of this size. `shafts` lets shafts of light start where
   * the sun stands in this picture. */
  aim({ mesh, photo, mist }: FrameLayout, width: number, height: number, shafts: boolean) {
    const { camera, values } = this
    camera.far = farthest
    camera.updateMatrixWorld()
    this.cut(nearest)
    values.set(this.inverse.copy(this.vp).invert().elements, frameAt.inverse)
    if (shafts) this.aimShafts()
    values.set(camera.position.toArray(), frameAt.eye)
    values[frameAt.detail + 1] = mesh
    values[frameAt.detail + 2] = 0
    values[frameAt.screen] = width
    values[frameAt.screen + 1] = height
    // Without the bars of a wide film or a scene blending in.
    values.set([1, 1, 0, 0, 1, 1], photo)
    // That mist is worked out for the eye of the scene. Its flat banks stand in here.
    values.fill(0, mist, mist + 2)
    values[frameAt.bars] = 0
    values[frameAt.blend] = 0
  }
  private aimShafts() {
    const { camera, sun, values, vp } = this
    sun.fromArray(values, frameAt.sun).multiplyScalar(100).add(camera.position).applyMatrix4(vp)
    values[frameAt.screen + 2] = sun.z > 1 ? 9 : sun.x / 2 + .5
    values[frameAt.screen + 3] = .5 - sun.y / 2
  }
  /** Leave out all that stands nearer than this. */
  cut(near: number) {
    const { camera, values, vp } = this
    camera.near = near
    camera.updateProjectionMatrix()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    values.set(vp.elements, frameAt.vp)
  }
  /** Whether these numbers differ from those of the last call. */
  moved() {
    if (this.values.every((value, i) => value === this.shown[i])) return false
    this.shown.set(this.values)
    return true
  }
}

/** What a window draws into, and the camera buffers it is drawn with. */
export type WindowImages = Record<'color' | 'depth' | 'glow' | 'print', GPUTexture>
export function windowImages(device: GPUDevice, name: string, width: number, height: number, screen: GPUTextureFormat): WindowImages {
  const image = (label: string, format: GPUTextureFormat, part = 1) => windowPicture(device, `${label} of ${name}`, format, width, height, part)
  return { color: image('Light', FLOAT), depth: image('Depth', DEPTH), glow: image('Glow', FLOAT, 4), print: image('Print', screen) }
}
