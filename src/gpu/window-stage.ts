import type { Camera } from 'three'
import { Matrix4, Vector3 } from 'three'
import type { Settings } from '../sim/settings'
import { DEPTH, FLOAT, frameRoom } from './vertex-layouts'
import { cameraAt } from './camera-block'
import samplePrint from './monitors/sampling.wgsl'
import resolve from './monitors/print.wgsl'

/** The frame the scene has just drawn, as a second camera needs it. */
export interface WindowFrame {
  s: Settings
  /** Seconds the scene has run. */
  time: number
  /** The numbers every shader reads, and where those of a print, the two
   * amounts of rising mist and the shade of the redwoods begin. */
  globals: Float32Array
  photo: number
  mist: number
  canopy: number
  /** Cells along one side of the falling sheet. */
  mesh: number
  /** `shade` is a sun's map to use in place of the one of the scene. */
  bind: (camera: GPUBuffer, shade?: GPUTextureView) => GPUBindGroup
}
/** Shade that the things of a window cast on each other. */
export interface WindowShade {
  /** From the world to the sun's map. */
  view: Matrix4
  map: GPUTextureView
}

/** The light that things are always seen in. */
export interface WindowLight {
  /** Points at the sun. */
  readonly sun: readonly [number, number, number]
  /** How strong it is. */
  readonly day: number
  /** How much of the sky a forest overhead shuts out. */
  readonly forest: number
  /** The wind and the light hold still. */
  readonly still: boolean
}
/** Plain daylight from the left. */
export const daylight: WindowLight = { sun: [-0.48, 0.62, 0.62], day: 0.72, forest: 0, still: false }

type Images = Record<'color' | 'depth', GPUTexture>

/** Two samples each way for every pixel of the window. There is no scene
 * around these pictures, so a plain print is enough. */
export { samplePrint }
export const plainPrint = samplePrint + resolve
export const fastest = 24
/** Far above the scene, clear of its shadows and its air. */
export const aloft = 60
// Where the shaders keep each number that a second picture changes. Those near
// the end move with every number that is put in before them, so they count from the print.
const skyAt = 69,
  bendAt = 70,
  detailAt = 80,
  screenAt = 92,
  dayAt = 111,
  barsAt = 154,
  patternAt = 180,
  hazeAt = 271,
  blendAt = 299,
  softAt = 573,
  blurAt = 782,
  placementAt = 1315
const smoothFrom = 11

/** Draws a few things of a scene for a window, with the passes of the scene
 * and a camera of its own, always in the same light. It never reads a picture back. */
export class WindowStage {
  /** From the world to the last picture. */
  readonly vp = new Matrix4()
  private readonly inverse = new Matrix4()
  private readonly eye = new Vector3()
  private readonly values = new Float32Array(frameRoom)
  /** What the last picture was drawn from. */
  private readonly shown = new Float32Array(frameRoom)
  private held?: Images & { device: GPUDevice; uniform: GPUBuffer }
  private bound?: { from: WindowFrame['bind']; group: GPUBindGroup }
  private shade: WindowShade | undefined

  /** The things it draws, as a word for its labels. */
  constructor(private readonly things: string) {}

  /** Sets the camera and daylight, so the things read the same in every scene.
   * Without `shade` nothing is in the shade.
   * False when the last picture had the very same numbers. */
  light(
    frame: WindowFrame,
    camera: Camera,
    width: number,
    height: number,
    { sun, day, forest, still } = daylight,
    shade?: WindowShade,
  ) {
    const { values, vp } = this
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    values.set(frame.globals)
    values.set(vp.elements, cameraAt.vp)
    values.set(this.inverse.copy(vp).invert().elements, cameraAt.inv)
    this.eye.setFromMatrixPosition(camera.matrixWorld).toArray(values, cameraAt.eye)
    if (still) values[cameraAt.eye + 3] = 0
    values.set(sun, cameraAt.sun)
    values[skyAt] = 0
    // The space of the scene can be bent or folded. These things stand in a straight one.
    values[bendAt] = 0
    values[patternAt] = 0
    // Sample stones sit above the world, away from its tideline and spray.
    values[placementAt] = 0
    values[dayAt] = day
    values[detailAt + 1] = frame.mesh
    values[detailAt + 2] = 0
    values[detailAt + 3] = 0
    values[screenAt] = width
    values[screenAt + 1] = height
    // Where the light stands in the picture of the scene. Nothing here asks.
    values.fill(0, screenAt + 2, screenAt + 4)
    // One whole print, without the bars of a wide film, a scene blending in, its mist, its haze or its trees.
    values.set([1, 1, 0, 0, 1, 1], frame.photo)
    values.fill(0, frame.mist, frame.mist + 2)
    values.set([forest, 0, 0, 0], frame.canopy)
    values[hazeAt] = 0
    values[barsAt] = 0
    values[blendAt] = 0
    this.shade = shade
    if (shade) {
      values.set(shade.view.elements, cameraAt.light)
      values[detailAt + 3] = values[blurAt] = values[frame.photo + smoothFrom] = 1
      values[softAt] = 0
    }
    return this.bound?.from !== frame.bind || !values.every((value, i) => value === this.shown[i])
  }

  /** Draws in the light that was set, and gives the picture back. `before`
   * may place things for this camera or draw their shade, and `after` may
   * draw over them by their depth. */
  draw(
    device: GPUDevice,
    frame: WindowFrame,
    width: number,
    height: number,
    clearValue: GPUColor,
    things: (pass: GPURenderPassEncoder) => void,
    before?: (cmd: GPUCommandEncoder, camera: GPUBuffer) => void,
    after?: (cmd: GPUCommandEncoder, camera: GPUBuffer, images: Images) => void,
  ) {
    const { color, depth, uniform } = this.images(device, width, height)
    this.shown.set(this.values)
    device.queue.writeBuffer(uniform, 0, this.values)
    if (this.bound?.from !== frame.bind)
      this.bound = { from: frame.bind, group: frame.bind(uniform, this.shade?.map) }
    const cmd = device.createCommandEncoder({ label: `A window with ${this.things}` })
    before?.(cmd, uniform)
    const pass = cmd.beginRenderPass({
      colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue }],
      depthStencilAttachment: {
        view: depth.createView(),
        depthLoadOp: 'clear',
        depthClearValue: 1,
        depthStoreOp: after ? 'store' : 'discard',
      },
    })
    pass.setBindGroup(0, this.bound.group)
    things(pass)
    pass.end()
    after?.(cmd, uniform, { color, depth })
    device.queue.submit([cmd.finish()])
    return color
  }

  private images(device: GPUDevice, width: number, height: number) {
    const { held } = this
    if (held?.device === device && held.color.width === width && held.color.height === height) return held
    this.release()
    const image = (label: string, format: GPUTextureFormat) =>
      device.createTexture({
        label,
        format,
        size: [width, height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    this.held = {
      device,
      color: image(`Window with ${this.things}`, FLOAT),
      depth: image(`Depth of the ${this.things}`, DEPTH),
      uniform: device.createBuffer({
        label: `Camera on the ${this.things}`,
        size: this.values.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      }),
    }
    return this.held
  }
  release() {
    const { held } = this
    held?.color.destroy()
    held?.depth.destroy()
    held?.uniform.destroy()
    delete this.held
    delete this.bound
  }
}
