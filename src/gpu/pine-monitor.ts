import { OrthographicCamera, WebGPUCoordinateSystem } from 'three'
import { frameRoom, globalOffset } from '@waterfallsim/studio/graphics/frame/globals'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import { drawPines } from '@waterfallsim/studio/graphics/props'
import { hash } from '@waterfallsim/studio/graphics/tree-roots'
import {
  aloft,
  fastest,
  samplePrint,
  type WindowFrame,
  WindowStage,
} from '@waterfallsim/studio/graphics/window-stage'
import fragment from './monitors/pine.wgsl'

export type PineView = 'Tree' | 'Crown' | 'Bark'

export interface PineShot {
  readonly pines: 'example'
  size(): { across: number; down: number; density: number }
  inspect(): { turn: number; view: PineView }
  failed(): void
  refresh?: () => void
}

/** Inspect the first pine, even before planting. Only the monitor's own
 * copy of the frame has an isolated tree on a level patch of ground. */
export class PineMonitor {
  private readonly display: InstrumentDisplay
  private readonly stage = new WindowStage('pine')
  private readonly camera = new OrthographicCamera()
  private readonly globals = new Float32Array(frameRoom)
  private last = -Infinity
  private stopped = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: PineShot,
  ) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Pine', samplePrint + fragment, { transparent: true })
  }

  paint(device: GPUDevice, frame: WindowFrame, pipeline: GPURenderPipeline, force: boolean) {
    if (this.stopped) return
    this.deferred = !force && performance.now() - this.last < 1000 / fastest
    const { across, down, density } = this.shot.size()
    if (this.deferred || !across || !down) return
    try {
      const scale = Math.min(2 / density, 2048 / Math.max(across, down))
      const w = Math.max(1, Math.round(across * scale))
      const h = Math.max(1, Math.round(down * scale))
      const { globals, camera } = this
      globals.set(frame.globals)
      const { needles, roots, season, fanSource } = globalOffset
      const { palms, pineSeed, pineHeight, pineVariance, pineWidth: wide, pineSkirt: bare } = frame.s
      const reserved = Math.min(15, Math.floor(palms))
      globals[needles + 3] = reserved
      const site = reserved + (Math.floor(pineSeed) % (16 - reserved))
      globals.set([0, aloft, 0, 1], roots + site * 4)
      globals[season] = 1
      globals[fanSource + 3] = 0

      const { turn, view } = this.shot.inspect()
      const seed = Math.fround(Math.fround(47.06) * site) + Math.fround(54.9)
      const height = pineHeight * (1 + 0.58 * (hash(seed) - 0.5) * pineVariance)
      const full = Math.max(1.13, ((0.24 + 0.62 * wide * (1 - bare) ** 0.76) * h) / w)
      const span = height * (view === 'Tree' ? full : view === 'Crown' ? 0.5 : 0.19)
      const focus = view === 'Crown' ? height * (0.54 + 0.35 * bare) : span * 0.48
      const y = aloft + focus
      camera.position.set(30 * Math.sin(turn), y, 30 * Math.cos(turn))
      camera.lookAt(0, y, 0)
      camera.top = span * 0.5
      camera.bottom = -camera.top
      camera.right = (camera.top * w) / h
      camera.left = -camera.right
      camera.updateProjectionMatrix()
      const own = { ...frame, globals }
      if (!this.stage.light(own, camera, w, h) && !force) return
      const picture = this.stage.draw(device, own, w, h, [0, 0, 0, 0], pass => {
        pass.setPipeline(pipeline)
        drawPines(pass, 0, 1, 2)
      })
      this.display.draw(device, picture, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The sample pine stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  close(keep = false) {
    this.display.close(keep)
    this.stage.release()
    this.last = -Infinity
    this.deferred = false
  }
}
