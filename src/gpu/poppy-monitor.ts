import { Vector3 } from 'three'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { InstrumentDisplay } from './instrument-display'
import { PoppyBed, poppyStems, type Stem } from './poppy-bed'
import { CameraValues, farthest, fastest, nearest, plainPrint, type SceneFrame, WindowCamera } from './window-camera'

/** What a window asks for with every picture of the poppies. */
export interface PoppyShot {
  /** One flower of the bank with the scene behind it, or a stem of every age. */
  readonly poppies: 'close' | 'ages'
  /** The canvas in device pixels, how many of them make a CSS pixel, and the
   * room left free at either end. Nothing is drawn without a size. */
  size(): { across: number, down: number, density: number, inset: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

export interface PoppyFrame extends SceneFrame {
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
  bed: PoppyBed | undefined
}

// Two samples each way soften thin stems and petals: for every CSS pixel close
// by, and for every pixel of the screen in the row, which is seldom drawn.
const shader = (develop: string) => `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let step=.25*fwidth(p.uv);
  var sum=vec3f(0.);
  for(var i=0u;i<4u;i++){
    let c=max(vec3f(0.),textureSampleLevel(picture,linear,p.uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.).rgb);
    sum+=${develop};
  }
  return vec4f(sum*.25,1.);
}
`
const backdrop = [.0075, .0052, .0085, 1]
/** How far a young bud hangs below the top of its stem. */
const hang = ({ stage, scale }: Stem) => .06 * scale * Math.min(1, Math.max(0, (24 - stage) / 8))
/** Far above the scene, clear of its shadows and its air. */
const aloft = 60

/** Poppies drawn again for a window, by the pipelines and in the light of the
 * scene. It stops with its canvas and never reads a picture back. */
export class PoppyMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new WindowCamera('the poppies')
  private readonly target = new Vector3()
  /** What the last close view was drawn from. */
  private readonly shown = new Float32Array(this.camera.values.length)
  private revision = 0
  /** Behind the leaves in front of the flower, and from the scene's near plane. */
  private readonly world = new CameraValues('Camera behind the poppies')
  private readonly whole = new CameraValues('Camera on the poppies')
  private row: { device: GPUDevice; bed: PoppyBed } | undefined
  private rowKey = ''
  private subject: { terrain: Terrain; x: number; z: number } | undefined
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: PoppyShot) {
    this.display = new InstrumentDisplay(canvas, 'Poppies', shader(shot.poppies === 'close' ? 'c' : plainPrint))
  }

  paint(device: GPUDevice, frame: PoppyFrame, force: boolean) {
    if (this.stopped) return
    const close = this.shot.poppies === 'close', { across, down, density, inset } = this.shot.size()
    // Nothing moves in the row of ages. It follows its settings, and the light once a second.
    const key = close ? '' : [across, rowKey(frame.s)].join(), still = !close && key === this.rowKey
    this.waited++
    // One close view costs the card about as much as one frame of the scene.
    const early = performance.now() - this.last < (still ? 1000 : 1000 / fastest) || (close && this.waited < 3)
    this.deferred = (still || !force) && early
    if (this.deferred) return
    this.waited = 0
    try {
      if (!(across > 0 && down > 0)) return
      const { camera } = this, { lens, values, vp } = camera
      const images = camera.open(device, frame.format, across, down, close ? 2 / density : 2), { color, depth } = images, { width, height } = color
      camera.read(frame)
      const bed = close ? frame.bed : this.ages(device, frame, across, down, inset, key)
      if (!bed?.stems.length) return
      if (close) this.closeUp(bed.stems, frame, across / down)
      const { near } = lens
      // The shaders and the finish read depth as the scene's camera writes it,
      // from 7 cm. Only the leaves and the rock begin farther out. The poppies
      // are drawn whole or not at all.
      camera.aim(frame, color)
      if (close) camera.aimShafts()
      // The scene's camera may move on while all that is in this picture rests.
      if (close && !force && this.whole.fits(frame) && this.revision === bed.revision && values.every((value, i) => value === this.shown[i])) return
      this.shown.set(values)
      this.revision = bed.revision
      const whole = this.whole.load(device, frame, values)
      camera.cut(near)
      const world = this.world.load(device, frame, values)

      const cmd = device.createCommandEncoder({ label: 'Poppies in a window' })
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: backdrop }],
        depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: close ? 'store' : 'discard' },
      })
      pass.setBindGroup(0, (close ? whole : world).group)
      pass.setPipeline(frame.pipeline)
      if (close) {
        // The scene aims the same list again before its next frame.
        bed.aim('camera', frame.s, vp, lens.position, camera.pixels, 3, near)
        bed.draw(pass, 'camera', frame.s.poppyDew > 0)
        pass.setBindGroup(0, world.group)
        pass.setViewport(0, 0, width, height, farthest / (farthest - nearest) * (1 - nearest / near), 1)
        frame.world(pass, vp)
      } else bed.draw(pass, 'all', frame.s.poppyDew > 0, 2)
      pass.end()
      if (close) frame.print(cmd, world.buffer, images)
      device.queue.submit([cmd.finish()])
      this.display.draw(device, close ? images.print : color, across, down, true)
      this.last = performance.now()
      this.rowKey = key
    } catch (error) {
      console.warn('The poppies of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  /** Stand beside one flower and look past it to the falls. The same plant
   * stays in the picture while it ages. */
  private closeUp(stems: readonly Stem[], { s, terrain }: PoppyFrame, aspect: number) {
    const { camera, subject, target } = this, { lens } = camera
    // Turned a little from the falls, which then stand beside the flower.
    const side = ({ x, z }: Stem) => .3 * Math.atan2(x, z)
    let stem = subject?.terrain === terrain ? stems.find(({ x, z }) => x === subject.x && z === subject.z) : undefined
    if (!stem) {
      // One of the common age, near the water, that faces this way.
      const cost = (one: Stem) => Math.abs(one.stage - s.poppyStage) / 12 + Math.abs(one.z - 4) / 3 + Math.abs(one.x) -
        Math.sin(one.yaw + side(one))
      stem = stems.reduce((best, one) => cost(one) < cost(best) ? one : best)
      this.subject = { terrain, x: stem.x, z: stem.z }
    }
    const { x, z, lean, height, scale } = stem, y = stem.y + height - 1.8 * hang(stem)
    target.set(x + lean[0] * height, y, z + lean[1] * height)
    const away = side(stem), size = Math.max(1, scale) * .5
    lens.position.set(target.x + size * Math.sin(away), y + .25 * size, target.z + size * Math.cos(away))
    lens.fov = 26
    lens.aspect = aspect
    // Leaves between the eye and the flower are cut away here, and poppies left out.
    lens.near = .66 * size
    lens.lookAt(target.x, y - .02, target.z)
    // The lens of the scene, focused on this flower. So close it would melt all the rest.
    camera.focus(lens.position.distanceTo(target), .002 * s.aperture)
  }

  /** One stem of each age in a row, every flower above its place on the strip. */
  private ages(device: GPUDevice, { s, layout }: PoppyFrame, across: number, down: number, inset: number, key: string) {
    const { camera } = this, { lens } = camera, room = across - 2 * inset
    const tall = .355, metre = down / tall, count = Math.max(3, Math.round(room / down / .8))
    if (this.row?.device !== device) this.clear()
    const { bed } = this.row ??= { device, bed: new PoppyBed(device, layout) }
    if (key !== this.rowKey) {
      const look = { ...s, poppies: 100, poppySide: 0, poppyShare: 0, poppyStage: 50, poppyAges: 100, poppyHeight: 1, poppySize: 1, poppySway: 0, poppyNod: 0 }
      const roots = Array.from({ length: count }, (_, i) => ({
        x: ((i + .5) / count - .5) * room / metre, y: 0, z: 0, lean: [0, 0] as const, yaw: Math.PI / 2 + (i % 2 ? .35 : -.35), seed: (i * .37 + .11) % 1,
        ahead: ((i + .5) / count * 100 - 50) / 85, size: .5, kind: 1, height: .5, cut: 0, wax: .5,
      }))
      bed.stand(poppyStems(look, [roots]).map(stem => ({ ...stem, y: aloft - stem.height + hang(stem) })))
      bed.dress(look)
    }
    camera.daylight()
    lens.fov = 6
    lens.aspect = across / down
    lens.near = .5
    const back = tall / 2 / Math.tan(Math.PI / 60)
    lens.position.set(0, aloft + .16 * back, back)
    lens.lookAt(0, aloft - .02, 0)
    return bed
  }

  private clear() {
    this.row?.bed.destroy()
    this.row = undefined
    this.rowKey = ''
  }
  close() {
    this.display.close()
    this.camera.close()
    this.world.close()
    this.whole.close()
    this.clear()
    this.last = -Infinity
    this.deferred = false
  }
}

const rowKey = (s: Settings) => [s.poppyKind, s.poppyCrumple, s.poppyFringe, s.poppyGlow, s.poppySatin, s.poppyWax, s.poppyDew,
  s.poppyCuts, s.poppyCutShare > 0, s.poppyBeads].join()
