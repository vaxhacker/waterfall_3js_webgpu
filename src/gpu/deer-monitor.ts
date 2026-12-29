import { type OrthographicCamera, type PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { DeerHerd, type DeerPipes } from '@waterfallsim/studio/graphics/deer-herd'
import type { Joint, Point3 } from '@waterfallsim/studio/graphics/deer-rig'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import {
  aloft,
  fastest,
  samplePrint,
  WindowStage,
  type WindowFrame,
} from '@waterfallsim/studio/graphics/window-stage'
import fragment from './monitors/deer.wgsl'

/** Finds a point of the standing animal in the picture that was just drawn,
 * from 0 to 1 across and down, if it moves with this joint. */
export type DeerFinder = (id: number, joint: Joint, point: Point3) => { x: number; y: number }

/** What a window asks for with every picture of its deer. */
export interface DeerShot {
  /** The deer on their ground. The same list again means that nobody moved. */
  herd(): readonly Deer[]
  /** A camera for a picture of this shape, width over height. The hooves of
   * every deer are at the height `aloft`. */
  camera(shape: number): PerspectiveCamera | OrthographicCamera
  /** From 0, the finest skin, to 3. */
  readonly level: number
  /** With a pale edge and a small shadow, to stand out from a map. Others
   * fade out at the foot of their picture. */
  readonly outlined?: boolean
  /** The most pictures in a second while the deer stay where they are. */
  readonly rate?: number
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number; down: number; density: number }
  drawn?(find: DeerFinder): void
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
export interface DeerFrame extends WindowFrame {
  layout: GPUBindGroupLayout
  pipes: DeerPipes
}

// Every fragment of a deer leaves the number of its material in alpha.
const shader = samplePrint + fragment
function sameSettings(a: Settings, b: Settings) {
  if (a === b) return true
  // A frame has only what it changes as its own and inherits the rest.
  for (const key in a) if (a[key as keyof Settings] !== b[key as keyof Settings]) return false
  return true
}
const lifted = (deer: Deer): Deer => ({
  ...deer,
  y: aloft,
  ground: (x, z) => aloft + deer.ground(x, z) - deer.y,
})

/** Deer drawn for a window by the pipelines of the scene, on their own and in
 * the same light everywhere. The page shows through around them. */
export class DeerMonitor {
  private readonly display: InstrumentDisplay
  private readonly stage = new WindowStage('deer')
  private device: GPUDevice | undefined
  private herd: DeerHerd | undefined
  private standing: readonly Deer[] | undefined
  /** Their first skins are there. Until then the last picture stays. */
  private dressed = false
  private awaiting = false
  /** They changed since the last picture, or got a finer skin. */
  private stale = false
  /** What the last picture was drawn from, besides the deer. */
  private shown: { s: Settings; bind: DeerFrame['bind']; view: string } | undefined
  private last = -Infinity
  private stopped = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: DeerShot,
  ) {
    this.display = new InstrumentDisplay(canvas, 'Deer', shader, {
      transparent: true,
      entryPoint: shot.outlined ? 'outlined' : 'fading',
    })
  }

  /** Ask for the skins before the passes are there. */
  prepare(device: GPUDevice, layout: GPUBindGroupLayout) {
    const { across, down } = this.shot.size()
    if (this.stopped || !(across > 0 && down > 0)) return
    try {
      this.bring(device, layout)
    } catch (error) {
      this.fail(error)
    }
  }

  paint(device: GPUDevice, frame: DeerFrame, force: boolean) {
    if (this.stopped) return
    // A deer that somebody drags follows the hand.
    const rate = this.shot.herd() === this.standing ? this.shot.rate || fastest : 60
    this.deferred = !force && performance.now() - this.last + 0.5 < 1000 / rate
    const { across, down, density } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    try {
      const herd = this.bring(device, frame.layout)
      if (!this.dressed) return
      const camera = this.shot.camera(across / down),
        scale = 2 / density
      camera.coordinateSystem = WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      const view = [
          ...camera.projectionMatrix.elements,
          ...camera.matrixWorld.elements,
          width,
          height,
        ].join(),
        { shown } = this
      const same =
        !force &&
        !this.stale &&
        view === shown?.view &&
        frame.bind === shown.bind &&
        sameSettings(frame.s, shown.s)
      this.last = performance.now()
      // The clock of the scene goes on, but a picture of deer that hold still would be the same.
      if (same && !(this.standing?.length && frame.s.deerMovement)) return
      const moved = herd.move(frame.s, frame.time)
      if (same && !moved) return
      this.shown = { s: frame.s, bind: frame.bind, view }
      this.stage.light(frame, camera, width, height)
      const color = this.stage.draw(device, frame, width, height, [0, 0, 0, 0], pass =>
        herd.draw(pass, frame.pipes, false, () => this.shot.level),
      )
      this.display.draw(device, color, across, down, true)
      this.stale = false
      this.shot.drawn?.((id, joint, point) => {
        const { x, y } = herd.where(id, joint, point).project(camera)
        return { x: 0.5 + 0.5 * x, y: 0.5 - 0.5 * y }
      })
      this.await(herd.building)
    } catch (error) {
      this.fail(error)
    }
  }
  private fail(error: unknown) {
    console.warn('The deer of a window stopped drawing.', error)
    this.stopped = true
    this.close()
    this.shot.failed()
  }

  /** The herd, with the deer that stand there now. */
  private bring(device: GPUDevice, layout: GPUBindGroupLayout) {
    if (this.device !== device) this.release()
    this.device = device
    this.herd ??= new DeerHerd(device, layout)
    this.gather(this.herd)
    return this.herd
  }
  private gather(herd: DeerHerd) {
    const deer = this.shot.herd()
    if (deer === this.standing) return
    this.standing = deer
    this.stale = true
    herd.stand(deer.map(lifted))
    const dressing = herd.dress()
    this.dressed = !dressing
    void dressing?.then(() => {
      if (deer !== this.standing) return
      this.dressed = true
      this.shot.refresh?.()
    })
  }
  /** A finer skin than the last picture had may still come. */
  private await(building: Promise<unknown> | undefined) {
    if (!building || this.awaiting) return
    this.awaiting = true
    void building.then(() => {
      this.awaiting = false
      this.stale = true
      this.shot.refresh?.()
    })
  }

  private release() {
    this.stage.release()
    this.herd?.destroy()
    this.herd = this.standing = this.shown = undefined
    this.dressed = false
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}
