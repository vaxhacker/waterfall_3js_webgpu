import type { LoupeFeed } from '../camera/loupe/loupe'
import type { PalmShot } from '../plants/palms/palm-monitor'
import type { MossShot } from '../plants/moss/moss-monitor'
import type { OutfallShot } from '../water/outfall/outfall-monitor'
import type { MoonfallShot } from '../sky/moon/moonfall-monitor'
import type { MudShot } from '../water/mud/mud-monitor'
import type { DeerShot } from '../objects/deer/deer-monitor'
import type { TreeShot } from '../plants/christmas/monitor'
import type { PoppyShot } from '../plants/poppies/poppy-monitor'
import type { RedwoodShot } from '../plants/redwoods/redwood-monitor'
import type { SceneView } from './scene-monitor'
import type { FaceShot } from '../buildings/mask/face-monitor'
import type { ShroomShot } from '../plants/mushrooms/shroom-monitor'
import type { TankShot } from '../objects/fathomz/tank-monitor'
import { InstrumentDisplay } from './instrument-display'

export type VideoFeed = (canvas: HTMLCanvasElement, view?: LoupeFeed | SceneView | PoppyShot | PalmShot | MossShot | DeerShot | RedwoodShot | TreeShot | MoonfallShot | FaceShot | ShroomShot | TankShot | MudShot | OutfallShot) => () => void

// The input has already gone through the camera, grade, sensor and film.
// Wide scopes letterbox internally. A responsive viewfinder keeps the
// texture's own aspect ratio so CSS can fit it to the panel in one step.
const shader = (shape: 'wide' | 'source') => `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let size=vec2f(textureDimensions(picture));
  let aspect=${shape === 'wide' ? '(size.x/size.y)*(9./16.)' : '1.'};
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
  constructor(canvas: HTMLCanvasElement, private readonly shape: 'wide' | 'source' = 'wide') {
    this.display = new InstrumentDisplay(canvas, 'Stage video', shader(shape))
  }
  paint(device: GPUDevice, texture: GPUTexture, force: boolean) {
    if (this.failed) return
    this.deferred = !force && performance.now() - this.last < 1000 / 24
    if (this.deferred) return
    try {
      const scale = this.shape === 'source' ? 640 / Math.max(texture.width, texture.height) : 0
      const width = scale ? Math.max(1, Math.round(texture.width * scale)) : 640
      const height = scale ? Math.max(1, Math.round(texture.height * scale)) : 360
      this.display.draw(device, texture, width, height, false)
      this.last = performance.now()
      return true
    } catch {
      this.failed = true
      this.close()
    }
  }
  close(keep = false) {
    this.display.close(keep)
    // Reopening after a fold or a visibility change draws at once.
    this.last = -Infinity
    this.deferred = false
  }
}
