import type { Settings } from '../sim/settings'
import { InstrumentDisplay } from './instrument-display'
import type { RedwoodGrove } from './redwoods/grove'
import { CameraValues, type SceneFrame, WindowCamera } from './window-camera'

export interface RedwoodSize {
  /** The canvas in device pixels, and how many of them make a CSS pixel. */
  across: number
  down: number
  density: number
  /** For a whole tree: metres from the lower to the upper edge, and how much
   * of the width lies left of the trunk. */
  metres: number
  left: number
}
/** What a window asks for to show the first redwood of the scene: its foot
 * with the falls beside it, or the whole tree to scale. */
export interface RedwoodShot {
  readonly redwood: 'foot' | 'whole'
  /** Nothing is drawn without a size. */
  size(): RedwoodSize
  /** Metres of the tree that the picture shows. Nothing without a picture. */
  shown(metres: number | undefined): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
/** The frame of the scene, and what its trees are drawn with. */
export interface RedwoodFrame extends SceneFrame {
  trees: RedwoodGrove | undefined
  /** An empty grove with the same bark and leaves. */
  clear(): RedwoodGrove
  pipeline(key: string): GPURenderPipeline
}
export type PlantedFrame = RedwoodFrame & { trees: RedwoodGrove }

const looks = ['redwoodKind', 'redwoodHeight', 'redwoodGirth', 'redwoodLimbs', 'redwoodCrown', 'redwoodLean', 'redwoodFlare', 'redwoodHollow',
  'redwoodBark', 'redwoodColor', 'redwoodMoss', 'frost'] as const satisfies readonly (keyof Settings)[]
/** Changes with everything that one tree is drawn from. */
export const treeKey = ({ s, trees }: PlantedFrame) => [trees.fine, ...looks.map((name) => s[name])].join()

/** The first redwood of the scene, drawn again on the canvas of a window by
 * the pipelines of the scene. */
export abstract class RedwoodPicture {
  protected readonly display: InstrumentDisplay
  protected readonly camera: WindowCamera
  protected readonly card: CameraValues
  /** What the last picture was drawn for. */
  protected key = ''
  protected last = -Infinity
  private stopped = false
  private told: number | undefined
  /** A picture is due that has to wait for a later frame. */
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: RedwoodShot, name: string, shader: string, alphaMode?: GPUCanvasAlphaMode) {
    this.display = new InstrumentDisplay(canvas, name, shader, alphaMode)
    this.camera = new WindowCamera(name)
    this.card = new CameraValues(`Camera on ${name}`)
  }

  paint(device: GPUDevice, { trees, ...frame }: RedwoodFrame, force: boolean) {
    if (this.stopped) return
    const size = this.shot.size()
    this.deferred = false
    if (!trees?.wood.length || !(size.across > 0 && size.down > 0)) {
      this.key = ''
      this.tell(undefined)
      return
    }
    try {
      const metres = this.draw(device, { ...frame, trees }, size, force)
      if (metres === undefined) return
      this.last = performance.now()
      this.tell(metres)
    } catch (error) {
      console.warn('The redwood of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.tell(undefined)
    }
  }
  /** Draw, and return the metres of the tree in the picture. Nothing when the last picture stays. */
  protected abstract draw(device: GPUDevice, frame: PlantedFrame, size: RedwoodSize, force: boolean): number | undefined
  private tell(metres: number | undefined) {
    if (metres === this.told) return
    this.told = metres
    this.shot.shown(metres)
  }

  close() {
    this.display.close()
    this.camera.close()
    this.card.close()
    this.key = ''
    this.last = -Infinity
    this.deferred = false
  }
}
