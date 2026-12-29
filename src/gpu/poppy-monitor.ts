import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import { PoppyBed, poppyStems, type Stem } from '@waterfallsim/studio/graphics/poppy-bed'
import {
  aloft,
  fastest,
  plainPrint,
  WindowStage,
  type WindowFrame,
} from '@waterfallsim/studio/graphics/window-stage'

/** What a window asks for with every picture of the poppies. */
export interface PoppyShot {
  /** A few plants up close, or a stem of every age. */
  readonly poppies: 'example' | 'ages'
  /** The canvas in device pixels, how many of them make a CSS pixel, and the
   * room left free at either end. Nothing is drawn without a size. */
  size(): { across: number; down: number; density: number; inset: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

export interface PoppyFrame extends WindowFrame {
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
}

const widest = 4096
const backdrop = [0.0075, 0.0052, 0.0085, 1]
/** How far a young bud hangs below the top of its stem. */
const hang = ({ stage, scale }: Stem) => 0.06 * scale * Math.min(1, Math.max(0, (24 - stage) / 8))
/** The plants of the example: how far each head stands from the middle one,
 * which way the stem leans and the flower turns, and where it stands in Mixed
 * ages, Second share and Marked pods. */
const examples = [
  { x: 0, y: 0.03, z: 0, lean: 0.03, turn: 0.3, ahead: 0, kind: 0.97, cut: 0, size: 0.62, seed: 0.42 },
  {
    x: -0.31,
    y: -0.05,
    z: -0.14,
    lean: -0.07,
    turn: -0.5,
    ahead: 0.55,
    kind: 0.12,
    cut: 0.55,
    size: 0.4,
    seed: 0.17,
  },
  {
    x: 0.33,
    y: -0.02,
    z: -0.1,
    lean: 0.08,
    turn: 0.75,
    ahead: -0.6,
    kind: 0.62,
    cut: 0.3,
    size: 0.45,
    seed: 0.71,
  },
  {
    x: -0.63,
    y: 0.02,
    z: -0.3,
    lean: -0.1,
    turn: -0.15,
    ahead: -0.3,
    kind: 0.42,
    cut: 0.8,
    size: 0.5,
    seed: 0.86,
  },
  {
    x: 0.66,
    y: -0.06,
    z: -0.26,
    lean: 0.12,
    turn: 0.1,
    ahead: 0.9,
    kind: 0.27,
    cut: 0.15,
    size: 0.55,
    seed: 0.05,
  },
] as const
/** Poppies drawn for a window by the pipelines of the scene, on their own and
 * in the same light everywhere. It stops with its canvas and never reads a
 * picture back. */
export class PoppyMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly stage = new WindowStage('poppies')
  private device: GPUDevice | undefined
  private bed: PoppyBed | undefined
  private bedKey = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: PoppyShot,
  ) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    // Two samples each way soften thin stems and petals: for every CSS pixel in
    // the example, and for every pixel of the screen in the row, which is seldom drawn.
    this.display = new InstrumentDisplay(canvas, 'Poppies', plainPrint)
  }

  paint(device: GPUDevice, frame: PoppyFrame, force: boolean) {
    if (this.stopped) return
    if (this.device !== device) this.release()
    this.device = device
    const example = this.shot.poppies === 'example',
      { across, down, density, inset } = this.shot.size()
    const key = [across, down, density, inset, (example ? exampleKey : rowKey)(frame.s)].join(),
      same = key === this.bedKey
    this.waited++
    // Nothing moves in the row of ages. It is drawn again when a setting or its size changes.
    const early =
      performance.now() - this.last < (!example && same ? 1000 : 1000 / fastest) ||
      (example && this.waited < 3)
    this.deferred = ((!example && same) || !force) && early
    if (this.deferred) return
    this.waited = 0
    try {
      if (!(across > 0 && down > 0)) return
      const scale = Math.min(example ? 2 / density : 2, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      const { camera, stage } = this
      this.bed ??= new PoppyBed(device, frame.layout)
      if (example) this.example(this.bed, frame.s, across / down, same)
      else this.ages(this.bed, frame.s, across, down, inset, same)
      camera.aspect = across / down
      camera.updateProjectionMatrix()
      if (!stage.light(frame, camera, width, height) && example && same && !force) return
      this.bedKey = key
      const { bed } = this
      const color = stage.draw(device, frame, width, height, backdrop, pass => {
        pass.setPipeline(frame.pipeline)
        bed.draw(pass, 'all', frame.s.poppyDew > 0, example ? 3 : 2)
      })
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
    const { camera } = this,
      tall = 0.44 * Math.sqrt(Math.max(1, s.poppySize)),
      wide = Math.min(1.25, (aspect * tall) / 1.42)
    if (!same) {
      const roots = examples.map(({ lean, turn, ...one }) => ({
        ...one,
        lean: [lean, 0] as const,
        yaw: Math.PI / 2 - turn,
        height: 0.5,
        wax: 0.5,
      }))
      // An automated scene arrives as a frame, which would lose its values in a spread.
      bed.stand(
        poppyStems(Object.assign(draftFrame(s), { poppies: 100, poppySide: 0 }), [roots]).map((stem, i) => {
          const { x, y, z } = examples[i]!
          // A nodding bud is seen with the bend above it.
          return {
            ...stem,
            x: x * wide - stem.lean[0] * stem.height,
            z,
            y: aloft + y * s.poppyHeight - stem.height + hang(stem) / 2,
          }
        }),
      )
      bed.dress(s)
    }
    camera.fov = 18
    const back = tall / 2 / Math.tan(Math.PI / 20)
    camera.near = back / 4
    camera.position.set(0, aloft + 0.22 * back, back)
    camera.lookAt(0, aloft - 0.03, 0)
  }

  /** One stem of each age in a row, every flower above its place on the strip. */
  private ages(bed: PoppyBed, s: Settings, across: number, down: number, inset: number, same: boolean) {
    const { camera } = this,
      room = across - 2 * inset
    const tall = 0.355,
      metre = down / tall,
      count = Math.max(3, Math.round(room / down / 0.8))
    if (!same) {
      const look = Object.assign(draftFrame(s), {
        poppies: 100,
        poppySide: 0,
        poppyShare: 0,
        poppyStage: 50,
        poppyAges: 100,
        poppyHeight: 1,
        poppySize: 1,
        poppySway: 0,
        poppyNod: 0,
      })
      const roots = Array.from({ length: count }, (_, i) => ({
        x: (((i + 0.5) / count - 0.5) * room) / metre,
        y: 0,
        z: 0,
        lean: [0, 0] as const,
        yaw: Math.PI / 2 + (i % 2 ? 0.35 : -0.35),
        seed: (i * 0.37 + 0.11) % 1,
        ahead: (((i + 0.5) / count) * 100 - 50) / 85,
        size: 0.5,
        kind: 1,
        height: 0.5,
        cut: 0,
        wax: 0.5,
      }))
      bed.stand(poppyStems(look, [roots]).map(stem => ({ ...stem, y: aloft - stem.height + hang(stem) })))
      bed.dress(look)
    }
    camera.fov = 6
    camera.near = 0.5
    const back = tall / 2 / Math.tan(Math.PI / 60)
    camera.position.set(0, aloft + 0.16 * back, back)
    camera.lookAt(0, aloft - 0.02, 0)
  }

  private release() {
    this.stage.release()
    this.bed?.destroy()
    this.bed = undefined
    this.bedKey = ''
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}

/** What the look of a stem hangs on, whatever its age and place. */
const rowKey = (s: Settings) =>
  [
    s.poppyKind,
    s.poppyCrumple,
    s.poppyFringe,
    s.poppyGlow,
    s.poppySatin,
    s.poppyWax,
    s.poppyDew,
    s.poppyCuts,
    s.poppyCutShare > 0,
    s.poppyBeads,
  ].join()
const exampleKey = (s: Settings) =>
  [
    rowKey(s),
    s.poppyCutShare,
    s.poppyOther,
    s.poppyShare,
    s.poppyStage,
    s.poppyAges,
    s.poppySize,
    s.poppyHeight,
    s.poppySway,
    s.poppyNod,
  ].join()
