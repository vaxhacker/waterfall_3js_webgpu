import { Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { InstrumentDisplay } from './instrument-display'
import { PoppyBed, poppyStems, type Stem } from './poppy-bed'
import { DEPTH, FLOAT } from './vertex-layouts'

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

/** The frame the scene has just drawn, as a second camera needs it. */
export interface PoppyFrame {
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
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
  bed: PoppyBed | undefined
  /** Draw all that stands around the flowers. */
  world(pass: GPURenderPassEncoder, vp: Matrix4): void
  /** Bloom, exposure, grade and film, as the scene has them. */
  print(cmd: GPUCommandEncoder, camera: GPUBuffer, images: Images): void
  format: GPUTextureFormat
}
type Images = Record<'color' | 'depth' | 'glow' | 'print', GPUTexture>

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
// The row of ages has no scene around it and needs only a plain print.
const plain = 'pow(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),vec3f(1./2.2))'
const fastest = 24
const widest = 4096
const backdrop = [.0075, .0052, .0085, 1]
// Where the shaders keep each number that a second picture changes.
const eyeAt = 48, sunAt = 52, skyAt = 69, detailAt = 80, screenAt = 92, dayAt = 111, focusAt = 152, barsAt = 154, blendAt = 299
/** The near and far planes of the scene's camera, which its shaders know. */
const nearest = .07, farthest = 160
/** How far a young bud hangs below the top of its stem. */
const hang = ({ stage, scale }: Stem) => .06 * scale * Math.min(1, Math.max(0, (24 - stage) / 8))
/** Far above the scene, clear of its shadows and its air. */
const aloft = 60

/** Poppies drawn again for a window, by the pipelines and in the light of the
 * scene. It stops with its canvas and never reads a picture back. */
export class PoppyMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly vp = new Matrix4()
  private readonly inverse = new Matrix4()
  private readonly target = new Vector3()
  private readonly values = new Float32Array(4096)
  /** What the last close view was drawn from. */
  private readonly shown = new Float32Array(4096)
  private revision = 0
  private held?: Images & { device: GPUDevice; uniform: GPUBuffer; whole: GPUBuffer }
  private bound?: { bind: PoppyFrame['bind']; world: GPUBindGroup; whole: GPUBindGroup }
  private row: PoppyBed | undefined
  private rowKey = ''
  private subject: { terrain: Terrain; x: number; z: number } | undefined
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: PoppyShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Poppies', shader(shot.poppies === 'close' ? 'c' : plain))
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
      const scale = Math.min(close ? 2 / density : 2, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const images = this.targets(device, width, height, frame.format), { color, depth, uniform, whole } = images
      this.values.set(frame.globals)
      const bed = close ? frame.bed : this.ages(device, frame, across, down, inset, key)
      if (!bed?.stems.length) return
      if (close) this.closeUp(bed.stems, frame, across / down)
      const { camera, values, vp } = this, { near } = camera
      // The shaders and the finish read depth as the scene's camera writes it,
      // from 7 cm. Only the leaves and the rock begin farther out. The poppies
      // are drawn whole or not at all.
      camera.near = nearest
      camera.far = farthest
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      values.set(this.inverse.copy(vp).invert().elements, 16)
      if (close) this.aimLight(vp)
      values.set(vp.elements)
      values.set(camera.position.toArray(), eyeAt)
      values[detailAt + 1] = frame.mesh
      values[detailAt + 2] = 0
      values[screenAt] = width
      values[screenAt + 1] = height
      // One whole print, without the bars of a wide film or a scene blending in.
      values.set([1, 1, 0, 0, 1, 1], frame.photo)
      // That mist is worked out for the eye of the scene. Its flat banks stand in here.
      values.fill(0, frame.mist, frame.mist + 2)
      values[barsAt] = 0
      values[blendAt] = 0
      // The scene's camera may move on while all that is in this picture rests.
      if (close && !force && this.bound?.bind === frame.bind && this.revision === bed.revision && values.every((value, i) => value === this.shown[i])) return
      this.shown.set(values)
      this.revision = bed.revision
      device.queue.writeBuffer(whole, 0, values)
      camera.near = near
      camera.updateProjectionMatrix()
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      values.set(vp.elements)
      device.queue.writeBuffer(uniform, 0, values)
      if (this.bound?.bind !== frame.bind) this.bound = { bind: frame.bind, world: frame.bind(uniform), whole: frame.bind(whole) }

      const cmd = device.createCommandEncoder({ label: 'Poppies in a window' })
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: backdrop }],
        depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: close ? 'store' : 'discard' },
      })
      pass.setBindGroup(0, close ? this.bound.whole : this.bound.world)
      pass.setPipeline(frame.pipeline)
      if (close) {
        // The scene aims the same list again before its next frame.
        bed.aim('camera', frame.s, vp, camera.position, height / 2 / Math.tan(camera.fov * Math.PI / 360), 3, near)
        bed.draw(pass, 'camera', frame.s.poppyDew > 0)
        pass.setBindGroup(0, this.bound.world)
        pass.setViewport(0, 0, width, height, farthest / (farthest - nearest) * (1 - nearest / near), 1)
        frame.world(pass, vp)
      } else bed.draw(pass, 'all', frame.s.poppyDew > 0, 2)
      pass.end()
      if (close) frame.print(cmd, uniform, images)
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
    const { camera, subject, target } = this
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
    camera.position.set(target.x + size * Math.sin(away), y + .25 * size, target.z + size * Math.cos(away))
    camera.fov = 26
    camera.aspect = aspect
    // Leaves between the eye and the flower are cut away here, and poppies left out.
    camera.near = .66 * size
    camera.lookAt(target.x, y - .02, target.z)
    // The lens of the scene, focused on this flower. So close it would melt all the rest.
    this.values.set([camera.position.distanceTo(target), .002 * s.aperture], focusAt)
  }

  /** Shafts of light start where the sun stands in this picture. */
  private aimLight(vp: Matrix4) {
    const { camera, target, values } = this
    target.fromArray(values, sunAt).multiplyScalar(100).add(camera.position).applyMatrix4(vp)
    values[screenAt + 2] = target.z > 1 ? 9 : target.x / 2 + .5
    values[screenAt + 3] = .5 - target.y / 2
  }

  /** One stem of each age in a row, every flower above its place on the strip. */
  private ages(device: GPUDevice, { s, layout }: PoppyFrame, across: number, down: number, inset: number, key: string) {
    const { camera, values } = this, room = across - 2 * inset
    const tall = .355, metre = down / tall, count = Math.max(3, Math.round(room / down / .8))
    if (!this.row || key !== this.rowKey) {
      this.row ??= new PoppyBed(device, layout)
      const look = { ...s, poppies: 100, poppySide: 0, poppyShare: 0, poppyStage: 50, poppyAges: 100, poppyHeight: 1, poppySize: 1, poppySway: 0, poppyNod: 0 }
      const roots = Array.from({ length: count }, (_, i) => ({
        x: ((i + .5) / count - .5) * room / metre, y: 0, z: 0, lean: [0, 0] as const, yaw: Math.PI / 2 + (i % 2 ? .35 : -.35), seed: (i * .37 + .11) % 1,
        ahead: ((i + .5) / count * 100 - 50) / 85, size: .5, kind: 1, height: .5, cut: 0, wax: .5,
      }))
      this.row.stand(poppyStems(look, [roots]).map(stem => ({ ...stem, y: aloft - stem.height + hang(stem) })))
      this.row.dress(look)
    }
    // Plain daylight from the left, so the row reads the same in every scene.
    values.set([-.48, .62, .62], sunAt)
    values[skyAt] = 0
    values[dayAt] = .72
    values[detailAt + 3] = 0
    camera.fov = 6
    camera.aspect = across / down
    camera.near = .5
    const back = tall / 2 / Math.tan(Math.PI / 60)
    camera.position.set(0, aloft + .16 * back, back)
    camera.lookAt(0, aloft - .02, 0)
    return this.row
  }

  private targets(device: GPUDevice, width: number, height: number, screen: GPUTextureFormat) {
    const { held } = this
    if (held?.device === device && held.color.width === width && held.color.height === height) return held
    this.release()
    const image = (label: string, format: GPUTextureFormat, part = 1) => device.createTexture({
      label, format, size: [Math.ceil(width / part), Math.ceil(height / part)],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    const camera = (label: string) =>
      device.createBuffer({ label, size: this.values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.held = {
      device,
      color: image('Poppies', FLOAT),
      depth: image('Depth of the poppies', DEPTH),
      glow: image('Glow of the poppies', FLOAT, 4),
      print: image('Print of the poppies', screen),
      uniform: camera('Camera behind the poppies'),
      whole: camera('Camera on the poppies'),
    }
    return this.held
  }
  private release() {
    const { held } = this
    held?.color.destroy()
    held?.depth.destroy()
    held?.glow.destroy()
    held?.print.destroy()
    held?.uniform.destroy()
    held?.whole.destroy()
    this.row?.destroy()
    delete this.held
    delete this.bound
    this.row = undefined
    this.rowKey = ''
  }
  close() {
    this.display.close()
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}

const rowKey = (s: Settings) => [s.poppyKind, s.poppyCrumple, s.poppyFringe, s.poppyGlow, s.poppySatin, s.poppyWax, s.poppyDew,
  s.poppyCuts, s.poppyCutShare > 0, s.poppyBeads].join()
