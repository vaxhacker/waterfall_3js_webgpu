import type { SceneCrop } from '../sim/scene-crop'
import { logger } from '../sim/event-log'
import { InstrumentDisplay } from './instrument-display'

/** What a window onto the scene asks for with every picture. */
export interface SceneView {
  /** The part of the frame, and the size of the canvas in device pixels.
   * Nothing is drawn without a size. */
  cut(): SceneCrop & { across: number, down: number }
  /** Most pictures in a second while the scene plays. */
  readonly rate: number
  drawn?(): void
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}

const shader = `
@group(0) @binding(2) var<uniform> cut:vec4f;
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let uv=clamp(cut.xy+(p.uv-.5)*cut.zw,vec2f(0.),vec2f(1.));
  return vec4f(clamp(textureSampleLevel(picture,linear,uv,0.).rgb,vec3f(0.),vec3f(1.)),1.);
}
`
const fastest = 24
const longest = 1024

/** A crop of the frame the scene has just drawn. One textured triangle per
 * picture, with no second view of the world and no retained copy. */
export class SceneMonitor {
  private readonly display: InstrumentDisplay
  private readonly params = new Float32Array(8)
  private last = -Infinity
  private stopped = false
  /** A resting scene owes this window its final frame. */
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly view: SceneView) {
    this.display = new InstrumentDisplay(canvas, 'Scene window', shader)
  }

  paint(device: GPUDevice, texture: GPUTexture, force: boolean, paused: boolean) {
    if (this.stopped) return
    // A slow window still follows a camera or an edit in a paused scene.
    // Time is measured since the last completed paint. At the 24 Hz ceiling, a
    // request at 41 ms still waits and one at 42 ms can draw. A forced final frame
    // goes through even inside that interval.
    const rate = paused ? fastest : Math.min(fastest, Math.max(.05, this.view.rate))
    this.deferred = !force && performance.now() - this.last < 1000 / rate
    if (this.deferred) return
    try {
      const { x, y, width, height, across, down } = this.view.cut()
      if (!(across > 0 && down > 0)) return
      // A 3840 × 2160 window gets a 1024 × 576 target. Only the raster size
      // changes. In the shader cut.xy is the source center and cut.zw is the span.
      // A half-width crop centered at 0.5 covers [0.25, 0.75].
      const scale = Math.min(1, longest / Math.max(across, down))
      this.params.set([x, y, width, height])
      this.display.draw(device, texture, Math.max(1, Math.round(across * scale)), Math.max(1, Math.round(down * scale)), false, { params: this.params })
      this.last = performance.now()
      this.view.drawn?.()
    } catch (error) {
      logger('Graphics').warn('The Scene window stopped', error)
      this.stopped = true
      this.close()
      this.view.failed()
    }
  }

  close(keep = false) {
    this.display.close(keep)
    this.last = -Infinity
    this.deferred = false
  }
}
