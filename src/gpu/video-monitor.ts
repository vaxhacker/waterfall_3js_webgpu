import type { LoupeFeed } from './loupe'
import { InstrumentDisplay } from './instrument-display'

export type VideoFeed = (canvas: HTMLCanvasElement, loupe?: LoupeFeed) => () => void

// The input has already gone through the camera, grade, sensor and film.
// Fit it inside the scope without cropping ultra-wide or portrait frames.
const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let size=vec2f(textureDimensions(picture));
  let aspect=(size.x/size.y)*(9./16.);
  let scale=max(vec2f(1.),vec2f(1./aspect,aspect));
  let uv=(p.uv-.5)*scale+.5;
  if(any(uv<vec2f(0.)) || any(uv>vec2f(1.))){return vec4f(.008,.011,.014,1.);}
  let c=textureSampleLevel(picture,linear,uv,0.).rgb;
  return vec4f(clamp(c,vec3f(0.),vec3f(1.)),1.);
}
`
export class VideoMonitor {
  private readonly display: InstrumentDisplay
  private last = -Infinity
  private failed = false
  deferred = false
  constructor(canvas: HTMLCanvasElement) {
    this.display = new InstrumentDisplay(canvas, 'Stage video', shader)
  }
  paint(device: GPUDevice, texture: GPUTexture, force: boolean) {
    if (this.failed) return
    this.deferred = !force && performance.now() - this.last < 1000 / 24
    if (this.deferred) return
    try {
      this.display.draw(device, texture, 640, 360, false)
      this.last = performance.now()
    } catch {
      this.failed = true
      this.close()
    }
  }
  close() {
    this.display.close()
    // Reopening after a fold or a visibility change needs a fresh canvas.
    this.last = -Infinity
    this.deferred = false
  }
}
