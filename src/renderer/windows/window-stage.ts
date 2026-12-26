/**
 * A second picture of the scene in a window of its own, with its own camera and
 * sun. It uses the numbers and maps of the frame that was just drawn.
 */
import type { Camera } from 'three'
import { Matrix4, Vector3 } from 'three'
import type { Settings } from '../../simulation/settings/settings'
import { at, globalsRoom } from '../core/globals'
import { DEPTH, FLOAT } from '../core/vertex-layouts'

/** The frame the scene has just drawn, as a second camera needs it. */
export interface WindowFrame {
  s: Settings
  /** Seconds the scene has run. */
  time: number
  /** The numbers every shader reads, placed as in globals.ts. */
  globals: Float32Array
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
export const daylight: WindowLight = { sun: [-.48, .62, .62], day: .72, forest: 0, still: false }

type Images = Record<'color' | 'depth', GPUTexture>

/** Two samples each way for every pixel of the window. There is no scene
 * around these pictures, so a plain print is enough. */
export const samplePrint = `
fn printed(c:vec3f)->vec3f { return pow(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),vec3f(1./2.2)); }
fn sampled(uv:vec2f,i:u32)->vec4f {
  let step=.25*fwidth(uv);
  return max(vec4f(0.),textureSampleLevel(picture,linear,uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.));
}
`
export const fastest = 24
/** Far above the scene, clear of its shadows and its air. */
export const aloft = 60
// Where the shaders keep each number that a second picture changes.
const place = {
  // The camera and what it looks through
  projection: at.vp,
  inverse: at.inv,
  eye: at.eye,
  size: at.screen,
  sunInPicture: at.screen + 2,
  bars: at.lens + 2,

  // The world
  sky: at.scene + 1,
  bend: at.scene + 2,
  haze: at.air + 3,
  forest: at.redwoods, // shade, then fog, sway and grove
  pattern: at.pattern,
  placement: at.support + 3,
  mesh: at.detail + 1,
  mirrored: at.detail + 2,

  // Its light
  sun: at.sun,
  daylight: at.droplet + 3,

  // Shade
  sunView: at.light,
  shadows: at.detail + 3,
  shadowLift: at.ambient + 1,
  shadowSoftness: at.finishDetail + 2,
  contactShadows: at.stability + 3,

  // What the scene lays over its own picture
  print: at.photoUV,
  blend: at.signal + 3,
  risingMist: at.realLand + 2, // shed mist, then the plume
} as const

/** Draws a few things of a scene for a window, with the passes of the scene
 * and a camera of its own, always in the same light. It never reads a picture back. */
export class WindowStage {
  /** From the world to the last picture. */
  readonly vp = new Matrix4()
  private readonly inverse = new Matrix4()
  private readonly eye = new Vector3()
  private readonly values = new Float32Array(globalsRoom)
  /** What the last picture was drawn from. */
  private readonly shown = new Float32Array(globalsRoom)
  private held?: Images & { device: GPUDevice; uniform: GPUBuffer }
  private bound?: { from: WindowFrame['bind']; group: GPUBindGroup }
  private shade: WindowShade | undefined

  /** The things it draws, as a word for its labels. */
  constructor(private readonly things: string) {}

  /** Sets the camera and daylight, so the things read the same in every scene.
   * Without `shade` nothing is in the shade.
   * False when the last picture had the very same numbers. */
  light(frame: WindowFrame, camera: Camera, width: number, height: number, { sun, day, forest, still } = daylight, shade?: WindowShade) {
    const { values, vp } = this
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    values.set(frame.globals)
    values.set(vp.elements, place.projection)
    values.set(this.inverse.copy(vp).invert().elements, place.inverse)
    values.set(this.eye.setFromMatrixPosition(camera.matrixWorld).toArray(), place.eye)
    if (still) values[place.eye + 3] = 0
    values.set(sun, place.sun)
    values[place.sky] = 0
    // The space of the scene can be bent or folded. These things stand in a straight one.
    values[place.bend] = 0
    values[place.pattern] = 0
    values[place.placement] = 0
    values[place.daylight] = day
    values[place.mesh] = frame.mesh
    values[place.mirrored] = 0
    values[place.shadows] = 0
    values[place.size] = width
    values[place.size + 1] = height
    // Where the light stands in the picture of the scene. Nothing here asks.
    values.fill(0, place.sunInPicture, place.sunInPicture + 2)
    // One whole print, without the bars of a wide film, a scene blending in, its mist, its haze or its trees.
    values.set([1, 1, 0, 0, 1, 1], place.print)
    values.fill(0, place.risingMist, place.risingMist + 2)
    values.set([forest, 0, 0, 0], place.forest)
    values[place.haze] = 0
    values[place.bars] = 0
    values[place.blend] = 0
    this.shade = shade
    if (shade) {
      values.set(shade.view.elements, place.sunView)
      values[place.shadows] = 1
      values[place.shadowSoftness] = 1
      values[place.contactShadows] = 1
      values[place.shadowLift] = 0
    }
    return this.bound?.from !== frame.bind || !values.every((value, i) => value === this.shown[i])
  }

  /** Draws in the light that was set, and gives the picture back. `before`
   * may place things for this camera or draw their shade, and `after` may
   * draw over them by their depth. */
  draw(device: GPUDevice, frame: WindowFrame, width: number, height: number, clearValue: GPUColor, things: (pass: GPURenderPassEncoder) => void,
    before?: (cmd: GPUCommandEncoder, camera: GPUBuffer) => void, after?: (cmd: GPUCommandEncoder, camera: GPUBuffer, images: Images) => void) {
    const { color, depth, uniform } = this.images(device, width, height)
    this.shown.set(this.values)
    device.queue.writeBuffer(uniform, 0, this.values)
    if (this.bound?.from !== frame.bind) this.bound = { from: frame.bind, group: frame.bind(uniform, this.shade?.map) }
    const cmd = device.createCommandEncoder({ label: `A window with ${this.things}` })
    before?.(cmd, uniform)
    const pass = cmd.beginRenderPass({
      colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue }],
      depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: after ? 'store' : 'discard' },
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
    const image = (label: string, format: GPUTextureFormat) => device.createTexture({
      label, format, size: [width, height],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.held = {
      device,
      color: image(`Window with ${this.things}`, FLOAT),
      depth: image(`Depth of the ${this.things}`, DEPTH),
      uniform: device.createBuffer({ label: `Camera on the ${this.things}`, size: this.values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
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
