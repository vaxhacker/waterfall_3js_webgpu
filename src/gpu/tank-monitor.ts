import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import { InstrumentDisplay } from './instrument-display'
import { seaCorners } from './props'
import { frameRoom } from './vertex-layouts'
import { daylight, fastest, samplePrint, type WindowFrame, type WindowLight, WindowStage } from './window-stage'

/** What a window asks for with every picture of its tank. */
export interface TankShot {
  readonly tank: 'example'
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number, down: number, density: number }
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
export interface TankFrame extends WindowFrame {
  /** The pass that draws the animals of the scene. */
  animals: GPURenderPipeline
}

// Every fragment of an animal leaves its number in alpha, 44 or more. All
// around them is the water of the tank, lit from above.
const shader = `${samplePrint}
fn water(uv:vec2f)->vec3f {
  let down=uv.y;
  let slant=uv.x*2.6+down*.55;
  let shafts=pow(.5+.5*sin(slant*5.1+sin(slant*2.3)*1.7),3.)*(1.-smoothstep(0.,.85,down));
  let c=mix(vec3f(.20,.55,.60),vec3f(.012,.075,.14),pow(down,.62));
  return c+vec3f(.10,.16,.14)*shafts+vec3f(.55,.62,.55)*(1.-smoothstep(0.,.018,down));
}
@fragment fn fragment(p:Point)->@location(0) vec4f {
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let c=sampled(p.uv,i);
    let cover=min(c.a/44.,1.);
    sum+=vec4f(printed(c.rgb/max(cover,.001))*cover,cover);
  }
  sum*=.25;
  return vec4f(sum.rgb+water(p.uv)*(1.-sum.a),1.);
}
`
/** Where common.wgsl keeps the numbers that the tank sets for itself.
 * tests/fathomz.test.mjs compares them with the shader. */
export const tankNumbers = { flash: 280, game: 300, school: 952 } as const
/** What swims in the tank while the pool of the scene is empty. */
export const tankGuests = { fish: 16, rays: 1, jellies: 5 } as const
/** How far an animal of the largest seed reaches from its middle, to the sides
 * or toward the glass, down, and out of the water, for a Size of 1. */
const reach = {
  fish: { side: .55, down: .3, up: 0 },
  rays: { side: 1.48, down: .55, up: .12 },
  jellies: { side: .65, down: 1.26, up: 0 },
} as const
/** The widest round, across the tank and toward the glass, and the deepest
 * dive, as marineVS works them out. */
const round = { across: 2.36, toward: 2.35, down: 1.38 } as const
/** Where the shader keeps the middle of every round, from left to right. */
const middle = -.53
const widest = 4096
const light: WindowLight = { ...daylight, sun: [-.3, .92, .25], day: .8 }

/** The animals of the pool in a tank of their own, seen from the side with the
 * surface at the top, drawn for a window by the pass of the scene. It stops
 * with its canvas and never reads a picture back. */
export class TankMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly stage = new WindowStage('animals')
  private readonly numbers = new Float32Array(frameRoom)
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: TankShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Tank', shader)
  }

  paint(device: GPUDevice, frame: TankFrame, force: boolean) {
    if (this.stopped) return
    this.waited++
    this.deferred = !force && (performance.now() - this.last < 1000 / fastest || this.waited < 3)
    const { across, down, density } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    this.waited = 0
    try {
      const scale = Math.min(2 / density, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)), height = Math.max(1, Math.round(down * scale))
      const animals = tankAnimals(frame.s), { fish, rays, jellies } = animals
      const { numbers } = this
      numbers.set(frame.globals)
      numbers.set([fish, rays, jellies], tankNumbers.school)
      // The haze over the ground and the lightning of the scene stay outside.
      numbers[tankNumbers.flash] = numbers[tankNumbers.game + 3] = 0
      this.aim(frame.s, animals, across / down)
      const own = { ...frame, globals: numbers }
      if (!this.stage.light(own, this.camera, width, height, light) && !force) return
      const color = this.stage.draw(device, own, width, height, [0, 0, 0, 0], (pass) => {
        pass.setPipeline(frame.animals)
        pass.draw(seaCorners, fish + rays + jellies)
      })
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The tank of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  /** Look at the rounds from the side through a long lens, so that nobody
   * swims out of the picture, however near the glass. The water ends at the
   * top of it. */
  private aim(s: Settings, animals: Readonly<Record<keyof typeof reach, number>>, aspect: number) {
    const { camera } = this, size = s.animalSize
    const furthest = (way: 'side' | 'down' | 'up') =>
      size * Math.max(...(['fish', 'rays', 'jellies'] as const).map((kind) => animals[kind] ? reach[kind][way] : 0))
    const side = furthest('side'), above = furthest('up') + .04
    const across = round.across * s.schoolSpread, toward = round.toward * s.schoolSpread
    const back = 5 * (toward + side)
    // Those next to the glass look this much larger than those in the middle.
    const nearer = back / (back - toward - side)
    const deep = above + round.down * s.swimDepth + .09 + furthest('down')
    const wide = back * across / Math.sqrt((back - side) ** 2 - toward ** 2) + nearer * side
    const half = Math.max(.6, nearer * deep / 2, wide / aspect), eye = above - half / nearer
    camera.fov = 2 * Math.atan(half / back) * 180 / Math.PI
    camera.near = back / 4
    camera.far = 2 * back
    camera.aspect = aspect
    camera.position.set(middle, eye, s.schoolZ + back)
    camera.lookAt(middle, eye, s.schoolZ)
    camera.updateProjectionMatrix()
  }

  close(keep = false) {
    this.display.close(keep)
    this.stage.release()
    this.last = -Infinity
    this.deferred = false
  }
}

/** Those of the scene, or a few guests while it has none. */
export function tankAnimals(s: Settings) {
  const own = { fish: Math.round(s.fish), rays: Math.round(s.rays), jellies: Math.round(s.jellies) }
  return own.fish + own.rays + own.jellies ? own : tankGuests
}
