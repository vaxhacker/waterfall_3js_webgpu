import { Matrix4, OrthographicCamera, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import { PalmGrove, palmKey } from '@waterfallsim/studio/graphics/palm-grove'
import { palmForms } from '@waterfallsim/studio/graphics/palm-kinds'
import {
  dice,
  growPalm,
  growShrub,
  shrubLimit,
  type Palm,
  type Shrub,
} from '@waterfallsim/studio/graphics/palm-sites'
import { DEPTH } from '@waterfallsim/studio/graphics/vertex-layouts'
import {
  aloft,
  daylight,
  fastest,
  samplePrint,
  type WindowFrame,
  type WindowLight,
  type WindowShade,
  WindowStage,
} from '@waterfallsim/studio/graphics/window-stage'
import fragment from './monitors/palm.wgsl'

/** What a window asks for with every picture of its example palms. */
export interface PalmShot {
  readonly palms: 'example'
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number; down: number; density: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
export interface PalmFrame extends WindowFrame {
  layout: GPUBindGroupLayout
  pipeline: GPURenderPipeline
  shadowPipeline: GPURenderPipeline
  /** What the pass of the sun reads of the numbers in `camera`. */
  bindSun: (camera: GPUBuffer) => GPUBindGroup
}

// Every fragment of a palm leaves the number of its material in alpha, 34 or
// more, so the page can show through around the crowns.
const shader = samplePrint + fragment
const widest = 4096
/** Where the example palms stand: across the picture from -1 to 1, and how far
 * behind the first one in metres. Then which way they lean. */
const spots = [
  { across: -0.05, back: 0, toward: [1, 0.2] },
  { across: 0.42, back: 2.4, toward: [-1, 0.4] },
  { across: -0.8, back: 0.6, toward: [0.8, 0.3] },
  { across: 0.8, back: 0.8, toward: [-1, -0.2] },
  { across: -0.44, back: 1.6, toward: [1, -0.3] },
] as const
/** High and a little behind the crowns: their tops let it through and their hearts lie in shade. */
const sun = [-0.55, 0.78, -0.3] as const,
  late: WindowLight = { ...daylight, sun }
/** Points along one side of the sun's map. */
const mapSide = 1024

/** A few palms as the settings grow them, drawn for a window by the pipelines
 * of the scene. They stand on their own, in the same light everywhere, and
 * need no planted bank. It stops with its canvas and never reads a picture back. */
export class PalmMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly vp = new Matrix4()
  private readonly stage = new WindowStage('palms')
  private readonly sunCamera = new OrthographicCamera()
  private sunMap: GPUTexture | undefined
  private shade: WindowShade | undefined
  private device: GPUDevice | undefined
  private grove: PalmGrove | undefined
  private key = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: PalmShot,
  ) {
    this.camera.coordinateSystem = this.sunCamera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Palms', shader, { transparent: true })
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
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      this.grove ??= new PalmGrove(device, frame.layout)
      const { camera, grove, vp } = this
      const key = [width, height, palmKey(frame.s)].join(),
        same = key === this.key
      this.sunMap ??= device.createTexture({
        label: 'Shade of the example palms',
        size: [mapSide, mapSide],
        format: DEPTH,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
      this.shade ??= { map: this.sunMap.createView(), view: new Matrix4() }
      const { map, view } = this.shade
      if (!same) this.stand(grove, frame.s, across / down, view)
      if (!this.stage.light(frame, camera, width, height, late, { map, view }) && same && !force) return
      if (!same) {
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        grove.aim(
          'camera',
          frame.s,
          vp,
          camera.position,
          height / 2 / Math.tan((camera.fov * Math.PI) / 360),
          2,
        )
        this.key = key
      }
      const color = this.stage.draw(
        device,
        frame,
        width,
        height,
        [0, 0, 0, 0],
        pass => {
          pass.setPipeline(frame.pipeline)
          grove.draw(pass, 'camera')
        },
        (cmd, numbers) => {
          const pass = cmd.beginRenderPass({
            label: 'Shade of the example palms',
            colorAttachments: [],
            depthStencilAttachment: {
              view: map,
              depthLoadOp: 'clear',
              depthClearValue: 1,
              depthStoreOp: 'store',
            },
          })
          pass.setPipeline(frame.shadowPipeline)
          pass.setBindGroup(0, frame.bindSun(numbers))
          grove.draw(pass, 'all')
          pass.end()
        },
      )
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
  private stand(grove: PalmGrove, s: Settings, aspect: number, sunView: Matrix4) {
    const { camera } = this
    const grown = spots.map(({ back, toward }, i) => growPalm(s, i, { x: 0, y: aloft, z: -back, toward }))
    // Short palms look short. Only tall ones make the camera step back.
    const top = Math.max(
      4.4,
      ...grown.map(({ kind, height }) => {
        const { fan, frond, leaflet } = palmForms[kind]
        return height + 0.62 * (fan ? frond + leaflet : frond) * s.palmReach * s.palmHeight
      }),
    )
    // Half of a trunk's lean goes to either side of its place.
    const palms = grown.map((palm, i) => ({
      ...palm,
      x: (spots[i]!.across * aspect * top) / 2 - (palm.lean[0] * palm.height) / 2,
    }))
    // The window has a sun's map of its own, so its crowns always cast some shade.
    // An automated frame inherits its values, which a spread would lose.
    grove.stand(Object.assign(draftFrame(s), { palmShade: 0.5 + 0.5 * s.palmShade }), palms, under(s, palms))
    const back = top / 2 / Math.tan(Math.PI / 14)
    camera.fov = 180 / 7
    camera.near = back / 8
    camera.far = 4 * back
    camera.aspect = aspect
    // So close to the ground, all feet meet the lower edge of the picture.
    camera.position.set(0, aloft + 0.04 * top, back)
    camera.lookAt(0, aloft + 0.5 * top, 0)
    camera.updateProjectionMatrix()
    this.aimSun((aspect * top) / 2, top, sunView)
  }

  /** Point the sun's map at a grove that reaches this far to both sides. */
  private aimSun(half: number, top: number, view: Matrix4) {
    const { sunCamera } = this,
      across = Math.hypot(half, top / 2) + 1
    sunCamera.left = sunCamera.bottom = -across
    sunCamera.right = sunCamera.top = across
    sunCamera.near = 1
    sunCamera.far = 2 * across + 1
    sunCamera.position
      .set(sun[0], sun[1], sun[2])
      .multiplyScalar(across + 1)
      .add({ x: 0, y: aloft + top / 2, z: -1 })
    sunCamera.lookAt(0, aloft + top / 2, -1)
    sunCamera.updateProjectionMatrix()
    sunCamera.updateMatrixWorld()
    view.multiplyMatrices(sunCamera.projectionMatrix, sunCamera.matrixWorldInverse)
  }

  private release() {
    this.stage.release()
    this.grove?.destroy()
    this.grove = undefined
    this.sunMap?.destroy()
    this.sunMap = undefined
    this.shade = undefined
    this.key = ''
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}

/** The undergrowth of the example. A higher setting only adds plants. */
function under(s: Settings, palms: readonly Palm[]): Shrub[] {
  const random = dice(4127),
    count = Math.round((0.4 * shrubLimit * s.palmUnder) / 100)
  return Array.from({ length: count }, (_, i) => {
    const { x, z } = palms[i % palms.length]!,
      angle = 2 * Math.PI * random(),
      far = 0.4 + 1.6 * random()
    return growShrub({ x: x + far * Math.cos(angle), y: aloft, z: z + far * Math.sin(angle) }, random)
  })
}
