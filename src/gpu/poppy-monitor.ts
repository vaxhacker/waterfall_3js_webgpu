import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { draftFrame, type Settings } from '../sim/settings'
import { InstrumentDisplay } from './instrument-display'
import { PoppyBed, poppyStems, type Stem } from './poppy-bed'
import { DEPTH, FLOAT } from './vertex-layouts'

/** What a window asks for with every picture of the poppies. */
export interface PoppyShot {
  /** A few plants up close, or a stem of every age. */
  readonly poppies: 'example' | 'ages'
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
}
type Images = Record<'color' | 'depth', GPUTexture>

// Two samples each way soften thin stems and petals: for every CSS pixel in
// the example, and for every pixel of the screen in the row, which is seldom
// drawn. Neither has a scene around it, so a plain print is enough.
const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let step=.25*fwidth(p.uv);
  var sum=vec3f(0.);
  for(var i=0u;i<4u;i++){
    let c=max(vec3f(0.),textureSampleLevel(picture,linear,p.uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.).rgb);
    sum+=pow(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),vec3f(1./2.2));
  }
  return vec4f(sum*.25,1.);
}
`
const fastest = 24
const widest = 4096
const backdrop = [.0075, .0052, .0085, 1]
// Where the shaders keep each number that a second picture changes.
const eyeAt = 48, sunAt = 52, skyAt = 69, bendAt = 70, detailAt = 80, screenAt = 92, dayAt = 111, barsAt = 154, patternAt = 180, blendAt = 299
/** How far a young bud hangs below the top of its stem. */
const hang = ({ stage, scale }: Stem) => .06 * scale * Math.min(1, Math.max(0, (24 - stage) / 8))
/** Far above the scene, clear of its shadows and its air. */
const aloft = 60
/** The plants of the example: how far each head stands from the middle one,
 * which way the stem leans and the flower turns, and where it stands in Mixed
 * ages, Second share and Marked pods. */
const examples = [
  { x: 0, y: .03, z: 0, lean: .03, turn: .3, ahead: 0, kind: .97, cut: 0, size: .62, seed: .42 },
  { x: -.31, y: -.05, z: -.14, lean: -.07, turn: -.5, ahead: .55, kind: .12, cut: .55, size: .4, seed: .17 },
  { x: .33, y: -.02, z: -.1, lean: .08, turn: .75, ahead: -.6, kind: .62, cut: .3, size: .45, seed: .71 },
  { x: -.63, y: .02, z: -.3, lean: -.1, turn: -.15, ahead: -.3, kind: .42, cut: .8, size: .5, seed: .86 },
  { x: .66, y: -.06, z: -.26, lean: .12, turn: .1, ahead: .9, kind: .27, cut: .15, size: .55, seed: .05 },
] as const
/** Poppies drawn for a window by the pipelines of the scene, on their own and
 * in the same light everywhere. It stops with its canvas and never reads a
 * picture back. */
export class PoppyMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly vp = new Matrix4()
  private readonly inverse = new Matrix4()
  private readonly values = new Float32Array(4096)
  /** What the last example was drawn from. */
  private readonly shown = new Float32Array(4096)
  private held?: Images & { device: GPUDevice; uniform: GPUBuffer }
  private bound?: { from: PoppyFrame['bind']; group: GPUBindGroup }
  private bed: PoppyBed | undefined
  private bedKey = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: PoppyShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Poppies', shader)
  }

  paint(device: GPUDevice, frame: PoppyFrame, force: boolean) {
    if (this.stopped) return
    const example = this.shot.poppies === 'example', { across, down, density, inset } = this.shot.size()
    const key = [across, down, density, inset, (example ? exampleKey : rowKey)(frame.s)].join(), same = key === this.bedKey
    this.waited++
    // Nothing moves in the row of ages. It is drawn again when a setting or its size changes.
    const early = performance.now() - this.last < (!example && same ? 1000 : 1000 / fastest) || (example && this.waited < 3)
    this.deferred = (!example && same || !force) && early
    if (this.deferred) return
    this.waited = 0
    try {
      if (!(across > 0 && down > 0)) return
      const scale = Math.min(example ? 2 / density : 2, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const { color, depth, uniform } = this.targets(device, width, height), { camera, values, vp } = this
      values.set(frame.globals)
      this.bed ??= new PoppyBed(device, frame.layout)
      if (example) this.example(this.bed, frame.s, across / down, same)
      else this.ages(this.bed, frame.s, across, down, inset, same)
      camera.aspect = across / down
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      values.set(vp.elements)
      values.set(this.inverse.copy(vp).invert().elements, 16)
      values.set(camera.position.toArray(), eyeAt)
      // Plain daylight from the left, so the poppies read the same in every scene.
      values.set([-.48, .62, .62], sunAt)
      values[skyAt] = 0
      // The space of the scene can be bent or folded. The poppies stand in a straight one.
      values[bendAt] = 0
      values[patternAt] = 0
      values[dayAt] = .72
      values[detailAt + 1] = frame.mesh
      values[detailAt + 2] = 0
      values[detailAt + 3] = 0
      values[screenAt] = width
      values[screenAt + 1] = height
      // Where the light stands in the picture of the scene. The poppies do not ask.
      values.fill(0, screenAt + 2, screenAt + 4)
      // One whole print, without the bars of a wide film, a scene blending in or its mist.
      values.set([1, 1, 0, 0, 1, 1], frame.photo)
      values.fill(0, frame.mist, frame.mist + 2)
      values[barsAt] = 0
      values[blendAt] = 0
      if (example && same && !force && this.bound?.from === frame.bind && values.every((value, i) => value === this.shown[i])) return
      this.shown.set(values)
      this.bedKey = key
      device.queue.writeBuffer(uniform, 0, values)
      if (this.bound?.from !== frame.bind) this.bound = { from: frame.bind, group: frame.bind(uniform) }

      const cmd = device.createCommandEncoder({ label: 'Poppies in a window' })
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: backdrop }],
        depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
      })
      pass.setBindGroup(0, this.bound.group)
      pass.setPipeline(frame.pipeline)
      this.bed.draw(pass, 'all', frame.s.poppyDew > 0, example ? 3 : 2)
      pass.end()
      device.queue.submit([cmd.finish()])
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The poppies of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  /** A few plants as the settings grow them, close enough to see the petals.
   * They need no planted bank. */
  private example(bed: PoppyBed, s: Settings, aspect: number, same: boolean) {
    const { camera } = this, tall = .44 * Math.sqrt(Math.max(1, s.poppySize)), wide = Math.min(1.25, aspect * tall / 1.42)
    if (!same) {
      const roots = examples.map(({ lean, turn, ...one }) => ({ ...one, lean: [lean, 0] as const, yaw: Math.PI / 2 - turn, height: .5, wax: .5 }))
      // An automated scene arrives as a frame, which would lose its values in a spread.
      bed.stand(poppyStems(Object.assign(draftFrame(s), { poppies: 100, poppySide: 0 }), [roots]).map((stem, i) => {
        const { x, y, z } = examples[i]!
        // A nodding bud is seen with the bend above it.
        return { ...stem, x: x * wide - stem.lean[0] * stem.height, z, y: aloft + y * s.poppyHeight - stem.height + hang(stem) / 2 }
      }))
      bed.dress(s)
    }
    camera.fov = 18
    const back = tall / 2 / Math.tan(Math.PI / 20)
    camera.near = back / 4
    camera.position.set(0, aloft + .22 * back, back)
    camera.lookAt(0, aloft - .03, 0)
  }

  /** One stem of each age in a row, every flower above its place on the strip. */
  private ages(bed: PoppyBed, s: Settings, across: number, down: number, inset: number, same: boolean) {
    const { camera } = this, room = across - 2 * inset
    const tall = .355, metre = down / tall, count = Math.max(3, Math.round(room / down / .8))
    if (!same) {
      const look = Object.assign(draftFrame(s), { poppies: 100, poppySide: 0, poppyShare: 0, poppyStage: 50, poppyAges: 100, poppyHeight: 1, poppySize: 1, poppySway: 0, poppyNod: 0 })
      const roots = Array.from({ length: count }, (_, i) => ({
        x: ((i + .5) / count - .5) * room / metre, y: 0, z: 0, lean: [0, 0] as const, yaw: Math.PI / 2 + (i % 2 ? .35 : -.35), seed: (i * .37 + .11) % 1,
        ahead: ((i + .5) / count * 100 - 50) / 85, size: .5, kind: 1, height: .5, cut: 0, wax: .5,
      }))
      bed.stand(poppyStems(look, [roots]).map(stem => ({ ...stem, y: aloft - stem.height + hang(stem) })))
      bed.dress(look)
    }
    camera.fov = 6
    camera.near = .5
    const back = tall / 2 / Math.tan(Math.PI / 60)
    camera.position.set(0, aloft + .16 * back, back)
    camera.lookAt(0, aloft - .02, 0)
  }

  private targets(device: GPUDevice, width: number, height: number) {
    const { held } = this
    if (held?.device === device && held.color.width === width && held.color.height === height) return held
    this.release()
    const image = (label: string, format: GPUTextureFormat) => device.createTexture({
      label, format, size: [width, height],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.held = {
      device,
      color: image('Poppies', FLOAT),
      depth: image('Depth of the poppies', DEPTH),
      uniform: device.createBuffer({ label: 'Camera on the poppies', size: this.values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
    }
    return this.held
  }
  private release() {
    const { held } = this
    held?.color.destroy()
    held?.depth.destroy()
    held?.uniform.destroy()
    this.bed?.destroy()
    delete this.held
    delete this.bound
    this.bed = undefined
    this.bedKey = ''
  }
  close() {
    this.display.close()
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}

/** What the look of a stem hangs on, whatever its age and place. */
const rowKey = (s: Settings) => [s.poppyKind, s.poppyCrumple, s.poppyFringe, s.poppyGlow, s.poppySatin, s.poppyWax, s.poppyDew,
  s.poppyCuts, s.poppyCutShare > 0, s.poppyBeads].join()
const exampleKey = (s: Settings) => [rowKey(s), s.poppyCutShare, s.poppyOther, s.poppyShare, s.poppyStage, s.poppyAges,
  s.poppySize, s.poppyHeight, s.poppySway, s.poppyNod].join()
