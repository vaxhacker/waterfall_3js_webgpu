import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { XmasTopper } from '../../../simulation/plants/christmas/christmas'
import type { Settings } from '../../../simulation/settings/settings'
import { InstrumentDisplay } from '../../windows/instrument-display'
import { daylight, aloft, fastest, samplePrint, WindowStage, type WindowFrame } from '../../windows/window-stage'
import { heapReach } from './gifts'
import { habits, type ChristmasTree } from './shape'
import { growTree } from './sites'
import { ChristmasTrees, type XmasPipeline } from './trees'

/** What a window asks for with every picture of its example tree. */
export interface TreeShot {
  /** Its place in the list of the scene, which gives it its own boughs, and its height in meters. */
  readonly tree: { readonly slot: number, readonly height: number }
  readonly frame: TreeFrame
  /** Turns slowly. */
  readonly turns: boolean
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number, down: number, density: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
/** Where the topper and the foot of the trunk are in the picture, from 0 at the top
 * to 1, and how wide the tree may be with all that hangs on it, in heights of the picture. */
export interface TreeFrame { readonly topper: number, readonly foot: number, readonly wide: number }
export interface TreeWindow extends WindowFrame {
  layout: GPUBindGroupLayout
  pipeline: XmasPipeline
}

// Whatever is solid leaves the number of its material in alpha, 34 or more.
// Halos leave none and shine on the page itself.
const shader = `${samplePrint}
@fragment fn fragment(p:Point)->@location(0) vec4f {
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let c=sampled(p.uv,i);
    let light=printed(c.rgb);
    sum+=vec4f(light,max(min(c.a/119.,1.),max(light.r,max(light.g,light.b))));
  }
  return sum*.25;
}
`
/** After closing time: the lamps on the tree do most of the work. */
const evening = .11
const key = [-.52, .5, .69] as const
const fov = 17, widest = 4096
/** Seconds for one turn. */
const round = 64
/** Meters from the tip of the leader to the top of each piece, for a tree of one meter. */
const rises: Readonly<Record<XmasTopper, number>> = { Star: .105, Angel: .125, Bow: .05, 'Glass spire': .15, None: 0 }

/** Where a tree stands in its picture: the shares of the height for its tip
 * and its foot. The middle of the topper keeps its place, whatever it is, and
 * a wide tree comes no closer than its baubles, the toy train and its presents
 * allow. Those reach `presents` from the trunk, in heights of the tree. */
export function placeTree({ xmasTopper, xmasTopperSize, xmasKind, xmasWidth, xmasBaubleSize }: Pick<Settings, 'xmasTopper' | 'xmasTopperSize' | 'xmasKind' | 'xmasWidth' | 'xmasBaubleSize'>, { topper, foot, wide }: TreeFrame, presents = 0) {
  // Without a topper the tip itself stands there.
  const rise = xmasTopper === 'None' ? -.04 : rises[xmasTopper] * xmasTopperSize
  // The track of the train stands out by an eighth of the outline, and what hangs at the tips by its own size.
  const across = Math.max(2 * presents, 2.25 * habits[xmasKind].wide * xmasWidth + .05 * Math.max(1.2, xmasBaubleSize))
  const tall = Math.min((foot - topper) / (1 + rise / 2), wide / across), tip = topper + tall * rise / 2
  return { tip, foot: tip + tall }
}

/** One Christmas tree with everything on it, as the settings make it, drawn
 * for a window by the pipelines of the scene. It stands on its own in the
 * evening, and the page shows through around it. */
export class TreeMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera(fov)
  private readonly vp = new Matrix4()
  private readonly stage = new WindowStage('Christmas tree')
  private device: GPUDevice | undefined
  private trees: ChristmasTrees | undefined
  private tree: ChristmasTree | undefined
  /** What the tree was grown from, and what its presents were laid for. */
  private grown = ''
  private laid = ''
  /** How far they reach, in heights of the tree. */
  private presents = 0
  private turned = 0
  private last = -Infinity
  /** Milliseconds until the next picture: longer after one that took long. */
  private rest = 0
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: TreeShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Christmas tree', shader, true)
  }

  paint(device: GPUDevice, frame: TreeWindow, force: boolean) {
    if (this.stopped) return
    this.waited++
    const now = performance.now(), gone = now - this.last
    this.deferred = gone < this.rest || !force && this.waited < 3
    const { across, down, density } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    this.waited = 0
    try {
      if (this.device !== device) this.release()
      this.device = device
      this.trees ??= new ChristmasTrees(device, frame.layout)
      const { trees, camera, vp, stage } = this, { s } = frame, scale = Math.min(2 / density, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      this.stand(trees, s)
      if (this.shot.turns) this.turned = (this.turned + Math.min(gone, 100) / 1000 / round) % 1
      this.aim(s, across / down)
      const angle = 2 * Math.PI * this.turned, [x, y, z] = key, sin = Math.sin(angle), cos = Math.cos(angle)
      // The light turns with the camera, so only the tree seems to move.
      stage.light(frame, camera, width, height, { ...daylight, sun: [x * cos + z * sin, y, z * cos - x * sin], day: evening })
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      trees.update(s, frame.time, true)
      trees.aim('camera', s, vp, camera.position, height / 2 / Math.tan(fov * Math.PI / 360), 2)
      const color = stage.draw(device, frame, width, height, [0, 0, 0, 0], (pass) => {
        trees.draw(pass, 'camera', frame.pipeline)
        trees.draw(pass, 'camera', frame.pipeline, true)
      })
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
      // Growing a tree for every step of a slider would hold up the scene.
      this.rest = Math.max(1000 / fastest, 8 * (this.last - now))
    } catch (error) {
      console.warn('The Christmas tree of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  private stand(trees: ChristmasTrees, s: Settings) {
    const { slot, height } = this.shot.tree, grown = [slot, height, s.xmasKind, s.xmasWidth].join(), laid = [grown, Math.round(s.xmasGifts), s.xmasTrain > 0].join()
    if (!this.tree || grown !== this.grown) {
      this.grown = grown
      this.tree = growTree(s, slot, { height, turn: 0 }, 0, aloft, 0, () => 0)
      trees.stand([this.tree])
    }
    if (laid === this.laid) return
    this.laid = laid
    this.presents = heapReach(this.tree, s) / height
  }
  /** Level with the middle of the tree, so that it stands upright in the picture. */
  private aim(s: Settings, aspect: number) {
    const { camera } = this, { height } = this.shot.tree, { tip, foot } = placeTree(s, this.shot.frame, this.presents)
    // Meters from the top to the bottom of the picture, and how high its middle is above the foot.
    const seen = height / (foot - tip), middle = (foot - .5) * seen, back = seen / 2 / Math.tan(fov * Math.PI / 360), eye = .56 * height
    const angle = 2 * Math.PI * this.turned
    camera.aspect = aspect
    camera.near = back / 4
    camera.far = back * 4
    camera.position.set(back * Math.sin(angle), aloft + eye, back * Math.cos(angle))
    camera.lookAt(0, aloft + eye, 0)
    camera.updateProjectionMatrix()
    // A view camera keeps the trunk upright by moving its film, not by tilting.
    camera.projectionMatrix.elements[9]! += 2 * (middle - eye) / seen
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
  }

  private release() {
    this.stage.release()
    this.trees?.destroy()
    this.trees = this.tree = undefined
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.rest = 0
    this.deferred = false
  }
}
