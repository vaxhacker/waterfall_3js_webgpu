import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import { InstrumentDisplay } from './instrument-display'
import { PalmGrove, palmKey } from './palm-grove'
import { palmForms } from './palm-kinds'
import { dice, growPalm, growShrub, shrubLimit, type Palm, type Shrub } from './palm-sites'
import { aloft, fastest, samplePrint, WindowStage, type WindowFrame } from './window-stage'

/** What a window asks for with every picture of its example palms. */
export interface PalmShot {
  readonly palms: 'example'
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number, down: number, density: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
export interface PalmFrame extends WindowFrame {
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
}

// Every fragment of a palm leaves the number of its material in alpha, 34 or
// more, so the page can show through around the crowns.
const shader = `${samplePrint}
@fragment fn fragment(p:Point)->@location(0) vec4f {
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let c=sampled(p.uv,i);
    let cover=min(c.a/34.,1.);
    sum+=vec4f(printed(.9*c.rgb/max(cover,.001))*cover,cover);
  }
  return sum*.25;
}
`
const widest = 4096
/** Where the example palms stand: across the picture from -1 to 1, and how far
 * behind the first one in metres. Then which way they lean. */
const spots = [
  { across: -.05, back: 0, toward: [1, .2] },
  { across: .42, back: 2.4, toward: [-1, .4] },
  { across: -.8, back: .6, toward: [.8, .3] },
  { across: .8, back: .8, toward: [-1, -.2] },
  { across: -.44, back: 1.6, toward: [1, -.3] },
] as const
/** Beside the crowns and a little behind them, so that the leaflets let it through. */
const sun = [-.76, .56, -.33] as const

/** A few palms as the settings grow them, drawn for a window by the pipelines
 * of the scene. They stand on their own, in the same light everywhere, and
 * need no planted bank. It stops with its canvas and never reads a picture back. */
export class PalmMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly vp = new Matrix4()
  private readonly stage = new WindowStage('palms')
  private device: GPUDevice | undefined
  private grove: PalmGrove | undefined
  private key = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: PalmShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Palms', shader, true)
  }

  paint(device: GPUDevice, frame: PalmFrame, force: boolean) {
    if (this.stopped) return
    this.waited++
    this.deferred = !force && (performance.now() - this.last < 1000 / fastest || this.waited < 3)
    const { across, down, density } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    this.waited = 0
    try {
      if (this.device !== device) this.release()
      this.device = device
      const scale = Math.min(2 / density, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      this.grove ??= new PalmGrove(device, frame.layout)
      const { camera, grove, vp } = this
      const key = [width, height, palmKey(frame.s)].join(), same = key === this.key
      if (!same) this.stand(grove, frame.s, across / down)
      if (!this.stage.light(frame, camera, width, height, sun) && same && !force) return
      if (!same) {
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        grove.aim('camera', frame.s, vp, camera.position, height / 2 / Math.tan(camera.fov * Math.PI / 360), 2)
        this.key = key
      }
      const color = this.stage.draw(device, frame, width, height, [0, 0, 0, 0], (pass) => {
        pass.setPipeline(frame.pipeline)
        grove.draw(pass, 'camera')
      })
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The palms of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  /** Grow the palms and step back until the tallest crown is in the picture. */
  private stand(grove: PalmGrove, s: Settings, aspect: number) {
    const { camera } = this
    const grown = spots.map(({ back, toward }, i) => growPalm(s, i, { x: 0, y: aloft, z: -back, toward }))
    // Short palms look short. Only tall ones make the camera step back.
    const top = Math.max(4.4, ...grown.map(({ kind, height }) => {
      const { fan, frond, leaflet } = palmForms[kind]
      return height + .62 * (fan ? frond + leaflet : frond) * s.palmReach * s.palmHeight
    }))
    // Half of a trunk's lean goes to either side of its place.
    const palms = grown.map((palm, i) => ({ ...palm, x: spots[i]!.across * aspect * top / 2 - palm.lean[0] * palm.height / 2 }))
    // Shade comes from the sun's map of the scene, which has no such palms in it.
    grove.stand({ ...s, palmShade: 0 }, palms, under(s, palms))
    const back = top / 2 / Math.tan(Math.PI / 14)
    camera.fov = 180 / 7
    camera.near = back / 8
    camera.far = 4 * back
    camera.aspect = aspect
    // So close to the ground, all feet meet the lower edge of the picture.
    camera.position.set(0, aloft + .04 * top, back)
    camera.lookAt(0, aloft + .5 * top, 0)
    camera.updateProjectionMatrix()
  }

  private release() {
    this.stage.release()
    this.grove?.destroy()
    this.grove = undefined
    this.key = ''
  }
  close() {
    this.display.close()
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}

/** The undergrowth of the example. A higher setting only adds plants. */
function under(s: Settings, palms: readonly Palm[]): Shrub[] {
  const random = dice(4127), count = Math.round(.4 * shrubLimit * s.palmUnder / 100)
  return Array.from({ length: count }, (_, i) => {
    const { x, z } = palms[i % palms.length]!, angle = 2 * Math.PI * random(), far = .4 + 1.6 * random()
    return growShrub({ x: x + far * Math.cos(angle), y: aloft, z: z + far * Math.sin(angle) }, random)
  })
}
