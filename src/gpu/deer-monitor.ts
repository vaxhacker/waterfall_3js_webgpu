import { type OrthographicCamera, type PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import { rackOf } from './deer-antler-limbs'
import { DeerHerd, type DeerPipes } from './deer-herd'
import type { Joint, Point3 } from './deer-rig'
import type { Deer } from './deer-sites'
import { InstrumentDisplay } from './instrument-display'
import { aloft, fastest, samplePrint, WindowStage, type WindowFrame } from './window-stage'

/** Finds a point of the standing animal in the picture that was just drawn,
 * from 0 to 1 across and down, if it moves with this joint. */
export type DeerFinder = (id: number, joint: Joint, point: Point3) => { x: number, y: number }

/** What a window asks for with every picture of its deer. */
export interface DeerShot {
  /** The deer on their ground. The same list again means that nobody moved. */
  herd(): readonly Deer[]
  /** A camera for a picture of this shape, width over height. The hooves of
   * every deer are at the height `aloft`. */
  camera(shape: number, where: DeerHerd['where']): PerspectiveCamera | OrthographicCamera
  /** From 0, the finest skin, to 3. */
  readonly level: number
  /** With a pale edge and a small shadow, to stand out from a map. Others
   * fade out at the foot of their picture. */
  readonly outlined?: boolean
  /** The most pictures in a second while the deer stay where they are. */
  readonly rate?: number
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number, down: number, density: number }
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
const animals = `${samplePrint}
fn animals(uv:vec2f)->vec4f {
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let c=sampled(uv,i);
    let cover=min(c.a/118.,1.);
    sum+=vec4f(printed(c.rgb/max(cover,.001))*cover,cover);
  }
  return sum*.25;
}
`
// Masks and filters of the page would do the same as these two, but they cost
// the page a layer of their own over a canvas that keeps moving.
/** The neck goes into the mist. */
const fading = `${animals}
@fragment fn fragment(p:Point)->@location(0) vec4f { return animals(p.uv)*saturate((.995-p.uv.y)/.115); }
`
const outlined = `${animals}
fn covered(uv:vec2f)->f32 { return min(textureSampleLevel(picture,linear,uv,0.).a/118.,1.); }
@fragment fn fragment(p:Point)->@location(0) vec4f {
  // The picture has two pixels for each of the page.
  let pixel=2./vec2f(textureDimensions(picture));
  let own=animals(p.uv);
  var edge=0.;
  var shade=0.;
  for(var i=0u;i<8u;i++){
    let a=.785398*f32(i);
    let way=vec2f(cos(a),sin(a))*pixel;
    edge=max(edge,covered(p.uv+1.2*way));
    shade+=.0375*(covered(p.uv+1.5*way-vec2f(1.,3.)*pixel)+covered(p.uv+3.5*way-vec2f(1.,3.)*pixel));
  }
  let under=mix(vec4f(vec3f(.10,.07,.05)*shade,shade),vec4f(1.,.98,.95,1.),edge);
  return own+under*(1.-own.a);
}
`
function sameSettings(a: Settings, b: Settings) {
  if (a === b) return true
  // A frame has only what it changes as its own and inherits the rest.
  for (const key in a) if (a[key as keyof Settings] !== b[key as keyof Settings]) return false
  return true
}
const lifted = (deer: Deer): Deer => ({ ...deer, y: aloft, ground: (x, z) => aloft + deer.ground(x, z) - deer.y })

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
  private growing = false
  private awaiting = false
  /** They changed since the last picture, or got a finer skin. */
  private stale = false
  /** What the last picture was drawn from, besides the deer. */
  private shown: { s: Settings, bind: DeerFrame['bind'], view: string } | undefined
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: DeerShot) {
    this.display = new InstrumentDisplay(canvas, 'Deer', shot.outlined ? outlined : fading, true)
  }

  /** Ask for the skins before the passes are there. */
  prepare(device: GPUDevice, layout: GPUBindGroupLayout, s: Settings) {
    const { across, down } = this.shot.size()
    if (this.stopped || !(across > 0 && down > 0)) return
    try {
      this.bring(device, layout, s)
    } catch (error) {
      this.fail(error)
    }
  }

  paint(device: GPUDevice, frame: DeerFrame, force: boolean) {
    if (this.stopped) return
    this.waited++
    // A deer that somebody drags follows the hand.
    const rate = this.shot.herd() === this.standing && this.shot.rate || fastest
    this.deferred = !force && (performance.now() - this.last < 1000 / rate || this.waited < 3)
    const { across, down, density } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    this.waited = 0
    try {
      const herd = this.bring(device, frame.layout, frame.s)
      if (!this.dressed) return
      // A close portrait needs the current pose before framing the shot.
      const { shown } = this
      const same = !force && !this.stale && shown && frame.bind === shown.bind && sameSettings(frame.s, shown.s)
      const moved = (!same || this.standing?.length && frame.s.deerMovement) && herd.move(frame.s, frame.time)
      const camera = this.shot.camera(across / down, herd.where.bind(herd)), scale = 2 / density
      camera.coordinateSystem = WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const view = [...camera.projectionMatrix.elements, ...camera.matrixWorld.elements, width, height].join()
      this.last = performance.now()
      if (same && !moved && view === shown.view) return
      this.shown = { s: frame.s, bind: frame.bind, view }
      this.stage.light(frame, camera, width, height)
      const color = this.stage.draw(device, frame, width, height, [0, 0, 0, 0], (pass) => herd.draw(pass, frame.pipes, false, () => this.shot.level))
      this.display.draw(device, color, across, down, true)
      this.stale = false
      this.shot.drawn?.((id, joint, point) => {
        const { x, y } = herd.where(id, joint, point).project(camera)
        return { x: .5 + .5 * x, y: .5 - .5 * y }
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
  private bring(device: GPUDevice, layout: GPUBindGroupLayout, s: Settings) {
    if (this.device !== device) this.release()
    this.device = device
    this.herd ??= new DeerHerd(device, layout)
    this.gather(this.herd, s)
    return this.herd
  }
  private gather(herd: DeerHerd, s: Settings) {
    const deer = this.shot.herd(), rack = rackOf(s), growing = !!rack.age
    // The handles need a first pair to sit on. Later edits can show the
    // previous shape while the next one is being built.
    if (deer === this.standing && growing === this.growing) return
    this.standing = deer
    this.growing = growing
    this.stale = true
    herd.stand(deer.map(lifted))
    const dressing = herd.dress(rack)
    this.dressed = !dressing
    void dressing?.then(() => {
      if (deer !== this.standing || growing !== this.growing) return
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
