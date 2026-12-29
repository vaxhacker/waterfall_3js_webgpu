import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { RockPose } from '@waterfallsim/studio/scene/placed-rocks'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import { type MossCoat, mossUniforms } from '@waterfallsim/studio/graphics/moss-coat'
import { PlacedStones, standRocks } from '@waterfallsim/studio/graphics/placed-rocks'
import {
  aloft,
  fastest,
  plainPrint,
  WindowStage,
  type WindowFrame,
} from '@waterfallsim/studio/graphics/window-stage'

/** What a window asks for with every picture of its mossy stone. */
export interface MossShot {
  /** How far the view is turned to the right and tilted up, each from -1 to 1. */
  readonly moss: { across: number; up: number }
  /** The canvas in device pixels. Nothing is drawn without a size. */
  size(): { across: number; down: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
export interface MossFrame extends WindowFrame {
  /** The coat of the scene and the passes for one more. Without them the stone
   * has only the flat growth that is part of its own colour. */
  coat?:
    | {
        scene: MossCoat
        /** A coat for the stone of the window. */
        make(): MossCoat
        /** Place what hangs and stands off that coat. */
        stand(cmd: GPUCommandEncoder, coat: MossCoat, camera: GPUBuffer, stones: PlacedStones): void
        draw(pass: GPURenderPassEncoder, coat: MossCoat, stones: PlacedStones): void
      }
    | undefined
  stone: GPURenderPipeline
  bank: GPUBindGroup
}

/** Pixels along one side. The shoots cost the card far more than plain stone. */
const largest = 960
const backdrop = [0.0052, 0.0062, 0.0045, 1]
/** A boulder on the ground, with a slab across it to hang from. */
const rock = { material: 'Mossy basalt' } as const
const stones: readonly RockPose[] = [
  { ...rock, shape: 'low Dome', x: -0.04, y: aloft - 0.5, z: -0.05, size: 1.05, yaw: 180, form: [1, 0.3, 1] },
  {
    ...rock,
    shape: 'low Block',
    x: 0.12,
    y: aloft - 0.11,
    z: 0.29,
    size: 0.36,
    yaw: 38,
    form: [1, 0.92, 1.1],
  },
  { ...rock, shape: 'low Wedge', x: -0.11, y: aloft + 0.3, z: -0.11, size: 0.5, yaw: 100, form: [1, 0.3, 1] },
]
/** Open rock, the first of the materials, is one whole photo. The cliff that
 * covers other rocks is made of pieces, and here the streaks between them show. */
const photo = 0
/** Where the eye stands: metres away, its bearing and its height as angles,
 * and how far a hand can turn it. The light then comes from behind on the left. */
export const stoneView = { away: 3, fov: 27, bearing: 1.42, pitch: 0.42, turn: 0.6, tilt: 0.3 } as const

/** A stone of its own, grown with the moss and lichen of the settings, by the
 * pipelines of the scene and in the same light everywhere. It stops with its
 * canvas and never reads a picture back. */
export class MossMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly stage = new WindowStage('moss')
  private held?: { device: GPUDevice; stones: PlacedStones }
  private coat: { scene: MossCoat; own: MossCoat } | undefined
  /** What the last picture was drawn from, besides the numbers of its camera. */
  private look = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: MossShot,
  ) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Moss and lichen', plainPrint)
  }

  paint(device: GPUDevice, frame: MossFrame, force: boolean) {
    if (this.stopped) return
    this.waited++
    this.deferred = !force && (performance.now() - this.last < 1000 / fastest || this.waited < 3)
    const { across, down } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    this.waited = 0
    try {
      const scale = Math.min(2, largest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      this.aim(width / height)
      const rocks = this.stones(device),
        { s, coat: kind } = frame,
        look = kind ? [...kind.scene.plants, ...mossUniforms(s, kind.scene.cover, 1, 'window')].join() : ''
      const changed = this.stage.light(frame, this.camera, width, height) || look !== this.look
      if (!changed && !force) return
      this.look = look
      const own = this.grow(kind)
      const color = this.stage.draw(
        device,
        frame,
        width,
        height,
        backdrop,
        pass => {
          pass.setBindGroup(1, frame.bank)
          rocks.draw(pass, frame.stone)
          if (own) kind!.draw(pass, own, rocks)
        },
        (cmd, camera) => {
          own?.update(cmd, s, kind!.scene.cover, kind!.scene.plants, false)
          if (own) kind!.stand(cmd, own, camera, rocks)
        },
      )
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The moss of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  private aim(aspect: number) {
    const { camera } = this,
      { across, up } = this.shot.moss,
      { away, fov, bearing, pitch, turn, tilt } = stoneView
    const around = bearing + across * turn,
      high = pitch + up * tilt
    camera.fov = fov
    camera.near = 0.5
    camera.aspect = aspect
    camera.position.set(
      away * Math.cos(high) * Math.sin(around),
      aloft + away * Math.sin(high),
      away * Math.cos(high) * Math.cos(around),
    )
    camera.lookAt(0, aloft, 0)
    camera.updateProjectionMatrix()
  }
  private stones(device: GPUDevice) {
    if (this.held?.device !== device) {
      this.release()
      this.held = { device, stones: new PlacedStones(device) }
      this.held.stones.place(...standRocks(stones, photo))
    }
    return this.held.stones
  }
  /** The coat of the stone lives as long as the coat of the scene. */
  private grow(kind: MossFrame['coat']) {
    if (this.coat && this.coat.scene !== kind?.scene) this.shed()
    if (kind) this.coat ??= { scene: kind.scene, own: kind.make() }
    return this.coat?.own
  }
  private shed() {
    this.coat?.own.destroy()
    this.coat = undefined
  }
  private release() {
    this.stage.release()
    this.shed()
    this.held?.stones.destroy()
    delete this.held
    this.look = ''
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.deferred = false
  }
}
