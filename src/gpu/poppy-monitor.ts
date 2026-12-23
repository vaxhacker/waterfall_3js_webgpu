import { PerspectiveCamera, Vector3, WebGPUCoordinateSystem, type Matrix4 } from 'three'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { InstrumentDisplay } from './instrument-display'
import { PoppyBed, poppyStems, type PoppyView, type Stem } from './poppy-bed'
import { DEPTH, FLOAT } from './vertex-layouts'

/** What a window asks for with every picture of the poppies. */
export interface PoppyShot {
  /** One flower of the bank with the scene behind it, or a stem of every age. */
  readonly poppies: 'close' | 'ages'
  /** The canvas in device pixels, and the room left free at either end.
   * Nothing is drawn without a size. */
  size(): { across: number, down: number, inset?: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

/** The frame the scene has just drawn, as a second camera needs it. */
export interface PoppyFrame {
  s: Settings
  terrain: Terrain
  /** The numbers every shader reads, and where those of a print begin. */
  globals: Float32Array
  photo: number
  bind: (camera: GPUBuffer) => GPUBindGroup
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
  bed: PoppyBed | undefined
  /** Draw all that stands behind the flowers. */
  world(pass: GPURenderPassEncoder, vp: Matrix4): void
}

// Two samples a pixel each way soften the edges of thin stems and petals.
const shader = `
@group(0) @binding(2) var<uniform> look:vec4f;
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let step=.25/vec2f(look.xy);
  var sum=vec3f(0.);
  for(var i=0u;i<4u;i++){
    let c=max(vec3f(0.),textureSampleLevel(picture,linear,p.uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.).rgb)*look.z;
    // The camera's own print, with its brightest light held back.
    let d=c/(1.+look.w*c);
    sum+=pow(d*(2.51*d+.03)/(d*(2.43*d+.59)+.14),vec3f(1./2.5));
  }
  return vec4f(sum*.25,1.);
}
`
const fastest = 24
const widest = 2048
const backdrop = [.0075, .0052, .0085, 1]
// Where the shaders keep the eye, the sun, the sky, the mirror and daylight.
const eyeAt = 48, sunAt = 52, skyAt = 69, detailAt = 80, screenAt = 92, dayAt = 111
/** How far a young bud hangs below the top of its stem. */
const hang = (stage: number) => .06 * Math.min(1, Math.max(0, (24 - stage) / 8))
/** Far above the scene, clear of its shadows and its air. */
const aloft = 60

/** Poppies drawn again for a window, by the pipelines and in the light of the
 * scene. It stops with its canvas and never reads a picture back. */
export class PoppyMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly vp = this.camera.projectionMatrix.clone()
  private readonly target = new Vector3()
  private readonly values = new Float32Array(4096)
  private readonly params = new Float32Array(8)
  private held?: { device: GPUDevice; color: GPUTexture; depth: GPUTexture; uniform: GPUBuffer }
  private bound?: { bind: PoppyFrame['bind']; group: GPUBindGroup }
  private row: PoppyBed | undefined
  private rowKey = ''
  private subject: { terrain: Terrain; x: number; z: number } | undefined
  private last = -Infinity
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: PoppyShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Poppies', shader)
  }

  paint(device: GPUDevice, frame: PoppyFrame, force: boolean) {
    if (this.stopped) return
    const close = this.shot.poppies === 'close', { across, down, inset = 0 } = this.shot.size()
    // Nothing moves in the row of ages. It follows its settings, and the light once a second.
    const key = close ? '' : [across, rowKey(frame.s)].join(), still = !close && key === this.rowKey
    this.deferred = (still || !force) && performance.now() - this.last < (still ? 1000 : 1000 / fastest)
    if (this.deferred) return
    try {
      if (!(across > 0 && down > 0) || (close && !frame.bed?.stems.length)) return
      const scale = Math.min(1, widest / 2 / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const { color, depth, uniform } = this.targets(device, 2 * width, 2 * height)
      this.values.set(frame.globals)
      const bed = close ? this.closeUp(frame, across / down) : this.ages(device, frame, across, down, inset, key)
      if (!bed) return
      const { camera, values, vp } = this
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      values.set(vp.elements)
      values.set(vp.clone().invert().elements, 16)
      values.set(camera.position.toArray(), eyeAt)
      values[detailAt + 2] = 0
      values[screenAt] = 2 * width
      values[screenAt + 1] = 2 * height
      values.set([1, 1, 0, 0, 1, 1, 0, 0], frame.photo)
      device.queue.writeBuffer(uniform, 0, values)
      if (this.bound?.bind !== frame.bind) this.bound = { bind: frame.bind, group: frame.bind(uniform) }

      const cmd = device.createCommandEncoder({ label: 'Poppies in a window' })
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: backdrop }],
        depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
      })
      pass.setBindGroup(0, this.bound.group)
      if (close) frame.world(pass, vp)
      const view: PoppyView = close ? 'camera' : 'all'
      if (close) bed.aim('camera', frame.s, vp, camera.position, height / Math.tan(camera.fov * Math.PI / 360), 3)
      pass.setPipeline(frame.pipeline)
      bed.draw(pass, view, frame.s.poppyDew > 0, close ? undefined : 2)
      pass.end()
      device.queue.submit([cmd.finish()])
      this.params.set([width, height, ...(close ? [frame.s.exposure, .6] : [1, 0])])
      this.display.draw(device, color, width, height, true, { params: this.params, plain: true })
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
  private closeUp({ s, bed, terrain }: PoppyFrame, aspect: number) {
    const { camera, target } = this, stems = bed!.stems
    let stem = this.subject?.terrain === terrain ? stems.find(({ x, z }) => x === this.subject!.x && z === this.subject!.z) : undefined
    if (!stem) {
      const cost = ({ x, z, stage }: Stem) => Math.abs(stage - s.poppyStage) / 12 + Math.abs(z - 4) / 3 + Math.abs(x)
      stem = stems.reduce((best, one) => cost(one) < cost(best) ? one : best)
      this.subject = { terrain, x: stem.x, z: stem.z }
    }
    const { x, z, lean, height, scale } = stem, y = stem.y + height - 1.8 * hang(stem.stage)
    target.set(x + lean[0] * height, y, z + lean[1] * height)
    // Turned a little from the falls, which then stand beside the flower.
    const away = .3 * Math.atan2(target.x, target.z), size = Math.max(.8, scale) * .5
    camera.position.set(target.x + size * Math.sin(away), y + .25 * size, target.z + size * Math.cos(away))
    camera.fov = 26
    camera.aspect = aspect
    // What grows between the eye and the flower is cut away.
    camera.near = .84 * size
    camera.far = 200
    camera.lookAt(target.x, y - .02, target.z)
    return bed
  }

  /** One stem of each age in a row, every flower above its place on the strip. */
  private ages(device: GPUDevice, { s, layout }: PoppyFrame, across: number, down: number, inset: number, key: string) {
    const { camera, values } = this, room = across - 2 * inset
    const tall = .165, metre = down / tall, count = Math.max(3, Math.round(room / down / .8))
    if (!this.row || key !== this.rowKey) {
      this.row ??= new PoppyBed(device, layout)
      const look = { ...s, poppies: 100, poppySide: 0, poppyShare: 0, poppyStage: 50, poppyAges: 100, poppyHeight: 1, poppySize: 1, poppySway: 0 }
      const roots = Array.from({ length: count }, (_, i) => ({
        x: ((i + .5) / count - .5) * room / metre, y: 0, z: 0, lean: [0, 0] as const, yaw: 2.4 * i, seed: (i * .37 + .11) % 1,
        ahead: ((i + .5) / count * 100 - 50) / 85, size: .5, kind: 1, height: .5, cut: 0, wax: .5,
      }))
      this.row.stand(poppyStems(look, [roots]).map(stem => ({ ...stem, y: aloft - stem.height + hang(stem.stage) })))
      this.row.dress(look)
    }
    // Plain daylight from the left, so the row reads the same in every scene.
    values.set([-.48, .62, .62], sunAt)
    values[skyAt] = 0
    values[dayAt] = 1
    values[detailAt + 3] = 0
    camera.fov = 6
    camera.aspect = across / down
    camera.near = .5
    camera.far = 10
    const back = tall / 2 / Math.tan(Math.PI / 60)
    camera.position.set(0, aloft + .16 * back, back)
    camera.lookAt(0, aloft - .02, 0)
    return this.row
  }

  private targets(device: GPUDevice, width: number, height: number) {
    const { held } = this
    if (held?.device === device && held.color.width === width && held.color.height === height) return held
    this.release()
    const usage = GPUTextureUsage.RENDER_ATTACHMENT
    this.held = {
      device,
      color: device.createTexture({ label: 'Poppies', size: [width, height], format: FLOAT, usage: usage | GPUTextureUsage.TEXTURE_BINDING }),
      depth: device.createTexture({ label: 'Depth of the poppies', size: [width, height], format: DEPTH, usage }),
      uniform: device.createBuffer({ label: 'Camera on the poppies', size: this.values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
    }
    return this.held
  }
  private release() {
    const { held } = this
    held?.color.destroy()
    held?.depth.destroy()
    held?.uniform.destroy()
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
  s.poppyCuts, s.poppyBeads, s.poppyNod].join()
