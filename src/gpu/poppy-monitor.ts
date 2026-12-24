import type { Settings } from '../sim/settings'
import { type ExampleFrame, ExampleView, fastest, plainPrint } from './example-view'
import { InstrumentDisplay } from './instrument-display'
import { PoppyBed, poppyStems, type Stem } from './poppy-bed'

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

/** The frame of the scene, and what its poppies are drawn with. */
export interface PoppyFrame extends ExampleFrame {
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
}

// Two samples each way soften thin stems and petals: for every CSS pixel in
// the example, and for every pixel of the screen in the row, which is seldom
// drawn. Neither has a scene around it, so a plain print is enough.
const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let step=.25*fwidth(p.uv);
  var sum=vec3f(0.);
  for(var i=0u;i<4u;i++){
    let c=max(vec3f(0.),textureSampleLevel(picture,linear,p.uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.).rgb);
    sum+=${plainPrint};
  }
  return vec4f(sum*.25,1.);
}
`
const backdrop = [.0075, .0052, .0085, 1]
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
  private readonly view = new ExampleView('the poppies')
  private bed: PoppyBed | undefined
  private bedKey = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: PoppyShot) {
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
      const { view } = this
      if (!view.on(device)) this.release()
      const { color, depth } = view.open(device, across, down, example ? 2 / density : 2)
      this.bed ??= new PoppyBed(device, frame.layout)
      if (example) this.example(this.bed, frame.s, across / down, same)
      else this.ages(this.bed, frame.s, across, down, inset, same)
      // Plain daylight from the left, so the poppies read the same in every scene.
      view.aim(frame, color)
      if (example && same && !force && view.rests(frame)) return
      this.bedKey = key
      const { group } = view.load(frame)

      const cmd = device.createCommandEncoder({ label: 'Poppies in a window' })
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: backdrop }],
        depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
      })
      pass.setBindGroup(0, group)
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
    const { view: { camera } } = this, tall = .44 * Math.sqrt(Math.max(1, s.poppySize)), wide = Math.min(1.25, aspect * tall / 1.42)
    if (!same) {
      const roots = examples.map(({ lean, turn, ...one }) => ({ ...one, lean: [lean, 0] as const, yaw: Math.PI / 2 - turn, height: .5, wax: .5 }))
      bed.stand(poppyStems({ ...s, poppies: 100, poppySide: 0 }, [roots]).map((stem, i) => {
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
    const { view: { camera } } = this, room = across - 2 * inset
    const tall = .355, metre = down / tall, count = Math.max(3, Math.round(room / down / .8))
    if (!same) {
      const look = { ...s, poppies: 100, poppySide: 0, poppyShare: 0, poppyStage: 50, poppyAges: 100, poppyHeight: 1, poppySize: 1, poppySway: 0, poppyNod: 0 }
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

  private release() {
    this.view.close()
    this.bed?.destroy()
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
