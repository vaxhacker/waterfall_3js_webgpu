import { mossUniforms } from './moss-coat'
import { InstrumentDisplay } from './instrument-display'
import type { PoppyFrame } from './poppy-monitor'
import { depthFrom, frameAt, SecondEye, windowCamera, type WindowImages, windowImages } from './second-view'
import { type MossSpot, mossSpot, spotEye, spotView } from '../sim/moss-view'

/** What a window asks for with every close picture of moss and lichen. */
export interface MossShot {
  /** How far the view is turned to the right and tilted up, each from -1 to 1. */
  readonly moss: { across: number, up: number }
  /** The canvas in device pixels. Nothing is drawn without a size. */
  size(): { across: number, down: number }
  /** Whether this scene has stone to look at. */
  shown(there: boolean): void
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

/** The frame the scene has just drawn, as this window needs it. */
export interface MossFrame extends Omit<PoppyFrame, 'layout' | 'pipeline' | 'bed'> {
  time: number
  /** Height of the pool. */
  stage: number
  /** The kinds with a body can be drawn. Until then the stone is bare of them. */
  coat: boolean
  /** Place what hangs and stands off the stone for this camera. */
  stand(cmd: GPUCommandEncoder, camera: GPUBuffer): void
}

// Two samples each way soften the shoots.
const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let step=.25*fwidth(p.uv);
  var sum=vec3f(0.);
  for(var i=0u;i<4u;i++){sum+=max(vec3f(0.),textureSampleLevel(picture,linear,p.uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.).rgb);}
  return vec4f(sum*.25,1.);
}
`
const fastest = 24
/** Pixels along one side. The shoots cost the card far more than plain stone. */
const largest = 960
const nearestStone = .55 * spotView.away

/** The stone of the scene close by, with the moss and lichen it has now, by
 * the pipelines and in the light of the scene. It stops with its canvas and
 * never reads a picture back. */
export class MossMonitor {
  private readonly display: InstrumentDisplay
  private readonly eye = new SecondEye()
  private held?: WindowImages & { device: GPUDevice; uniform: GPUBuffer }
  private bound?: { bind: MossFrame['bind']; group: GPUBindGroup }
  private land: MossFrame['terrain'] | undefined
  private spot: MossSpot | undefined
  private look = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: MossShot) {
    this.display = new InstrumentDisplay(canvas, 'Moss and lichen', shader)
  }

  paint(device: GPUDevice, frame: MossFrame, force: boolean) {
    if (this.stopped) return
    this.waited++
    // One close view costs the card about as much as one frame of the scene.
    this.deferred = !force && (performance.now() - this.last < 1000 / fastest || this.waited < 3)
    if (this.deferred) return
    this.waited = 0
    const { across, down } = this.shot.size()
    if (!(across > 0 && down > 0)) return
    try {
      const spot = this.find(frame)
      this.shot.shown(!!spot)
      if (!spot) return
      const scale = Math.min(2, largest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const { uniform, ...images } = this.targets(device, width, height, frame.format), { eye } = this
      eye.values.set(frame.globals)
      this.stand(spot, frame, width / height)
      eye.aim(frame, width, height, true)
      const look = [frame.coat, ...mossUniforms(frame.s, frame.time, 1)].join()
      const same = !eye.moved() && this.bound?.bind === frame.bind && look === this.look
      if (same && !force) return
      this.look = look
      eye.cut(nearestStone)
      device.queue.writeBuffer(uniform, 0, eye.values)
      if (this.bound?.bind !== frame.bind) this.bound = { bind: frame.bind, group: frame.bind(uniform) }

      const cmd = device.createCommandEncoder({ label: 'Moss in a window' })
      frame.stand(cmd, uniform)
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: images.color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
        depthStencilAttachment: { view: images.depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'store' },
      })
      pass.setBindGroup(0, this.bound.group)
      pass.setViewport(0, 0, width, height, depthFrom(nearestStone), 1)
      frame.world(pass, eye.vp)
      pass.end()
      frame.print(cmd, uniform, images)
      device.queue.submit([cmd.finish()])
      this.display.draw(device, images.print, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The moss of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  /** The same place for as long as its stone stays dry and as it was. */
  private find({ terrain, globals, stage }: MossFrame) {
    const kept = this.spot?.at, dry = !kept || kept[1] > stage + .1
    if (this.land === terrain && dry) return this.spot
    if (!kept || !dry || Math.abs(terrain.at(kept[0], kept[2]) - kept[1]) > .02) {
      const [x = 0, y = 1, z = 0] = globals.subarray(frameAt.sun, frameAt.sun + 3)
      this.spot = mossSpot(terrain, [x, y, z], stage)
    }
    this.land = terrain
    return this.spot
  }

  private stand(spot: MossSpot, { s }: MossFrame, aspect: number) {
    const { camera, values } = this.eye, { across, up } = this.shot.moss, [x, y, z] = spot.at
    camera.position.set(...spotEye(spot, across, up))
    camera.fov = 40
    camera.aspect = aspect
    camera.lookAt(x, y + .05, z)
    // The lens of the scene, focused on this place. So close it would melt all the rest.
    values.set([spotView.away, .003 * s.aperture], frameAt.focus)
  }

  private targets(device: GPUDevice, width: number, height: number, screen: GPUTextureFormat) {
    const { held } = this
    if (held?.device === device && held.color.width === width && held.color.height === height) return held
    this.release()
    this.held = { device, ...windowImages(device, 'the moss', width, height, screen), uniform: windowCamera(device, 'Camera on the moss') }
    return this.held
  }
  private release() {
    const { held } = this
    if (held) for (const item of [held.color, held.depth, held.glow, held.print, held.uniform]) item.destroy()
    delete this.held
    delete this.bound
  }
  close() {
    this.display.close()
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}
