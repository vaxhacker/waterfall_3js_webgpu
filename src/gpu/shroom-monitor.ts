import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { InstrumentDisplay } from './instrument-display'
import { type ShroomGrid, shroomIndices } from './shroom-grid'
import { hash } from './tree-roots'
import { frameRoom } from './vertex-layouts'
import {
  aloft,
  daylight,
  fastest,
  plainPrint,
  type WindowFrame,
  type WindowLight,
  WindowStage,
} from './window-stage'

export interface ShroomOrbit {
  /** Radians around and above the middle of the specimen. */
  readonly yaw: number
  readonly pitch: number
  readonly zoom: number
}

/** What a window asks for with every picture of its example mushrooms. */
export interface ShroomShot {
  readonly shrooms: 'example'
  /** The canvas in device pixels, and how many of them make a CSS pixel.
   * Nothing is drawn without a size. */
  size(): { across: number; down: number; density: number }
  /** The black light is on: no sun, moon or lamps, and next to nothing from
   * the sky, so the glow of the mushrooms is what shows. */
  dark(): boolean
  inspect?(): ShroomOrbit | undefined
  failed(): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
export interface ShroomFrame extends WindowFrame {
  /** The passes that draw the mushrooms and the spores of the scene. */
  caps: GPURenderPipeline
  spores: GPURenderPipeline
}

/** Where common.wgsl keeps the numbers that the example sets for itself.
 * tests/shroomz.test.mjs compares them with the shader. */
export const shroomNumbers = {
  flash: 280,
  alien: 512,
  ambient: 572,
  bounce: 576,
  roots: 648,
  plantGrade: 920,
  mycelium: 948,
  veilSky: 1256,
  season: 1284,
  fanSource: 2232,
  orrery: 3444,
} as const
/** The scene keeps 32 places for plants. Mushrooms stand on the last 16. */
const firstRoot = 16
const widest = 4096
const backdrop = [0.0045, 0.003, 0.009, 1]
interface Spot {
  readonly id: number
  readonly across: number
  readonly back: number
}
/** The mushrooms of the example. `id` is their number in the scene, which sets
 * their size and, in a mixed grove, their kind. Each has a root of its own,
 * `id` modulo 16. `across` goes from -1 to 1 and `back` is in meters. */
const spots = [
  { id: 14, across: -0.06, back: 0 },
  { id: 15, across: 0.36, back: -0.25 },
  { id: 0, across: -0.46, back: 0.35 },
  { id: 6, across: -0.27, back: -0.45 },
  { id: 12, across: 0.15, back: -0.5 },
  { id: 7, across: 0.57, back: -0.35 },
  { id: 25, across: 0.74, back: 0.5 },
  { id: 4, across: -0.82, back: 0.6 },
] as const
/** Every number from here on is a tendril. */
const tendrilsFrom = 33
/** Short ones, on the roots that the mushrooms leave free. */
const tendrilSpots = [
  { id: 33, across: 0.5, back: 0.9 },
  { id: 82, across: -0.64, back: 1 },
  { id: 67, across: 0.16, back: 1.1 },
] as const
/** The tallest of them in meters, before Size. */
const tendrilTop = 1.05
/** Sizes as floraVS works them out. */
const sizes = spots.map(({ id }) => 0.52 + 0.84 * hash(13.71 * id + 0.7))
/** The widest cap in meters from the middle to the rim, for a size and a Cap width of 1. */
const capReach = 0.48
// Approximate shoulder, radius and crown of each kind before scaling.
// In Mixed grove the central instance (14) grows into a morel.
const proportions = {
  Prism: [0.6, 0.36, 0.23],
  Cubensis: [0.68, 0.32, 0.22],
  'Liberty cap': [0.71, 0.17, 0.34],
  'Fly agaric': [0.59, 0.44, 0.29],
  Chanterelle: [0.41, 0.45, 0.25],
  Inkcap: [0.44, 0.2, 0.43],
  Amethyst: [0.48, 0.24, 0.14],
  Morel: [0.34, 0.22, 0.56],
} as const
/** The sun is far below the horizon. */
const lamp: WindowLight = { ...daylight, sun: [-0.48, -0.62, 0.62], day: 0 }

/** A few mushrooms as the settings grow them, drawn for a window by the passes
 * of the scene. They stand on their own, in the same light everywhere, and need
 * no planted bank. It stops with its canvas and never reads a picture back. */
export class ShroomMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly stage = new WindowStage('mushrooms')
  private readonly faces = new Map<ShroomGrid, GPUBuffer>()
  private gpu: GPUDevice | undefined
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: ShroomShot,
  ) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Mushrooms', plainPrint)
  }

  paint(device: GPUDevice, frame: ShroomFrame, force: boolean) {
    if (this.stopped) return
    this.waited++
    this.deferred = !force && (performance.now() - this.last < 1000 / fastest || this.waited < 3)
    const { across, down, density } = this.shot.size()
    if (this.deferred || !(across > 0 && down > 0)) return
    this.waited = 0
    try {
      const scale = Math.min(2 / density, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      const { s } = frame,
        orbit = this.shot.inspect?.()
      const tendrils = orbit ? [] : tendrilSpots.slice(0, Math.ceil(s.tendrils / 12))
      const own = { ...frame, globals: this.plant(frame, across / down, tendrils, orbit) },
        dark = this.shot.dark()
      if (dark) this.darken()
      if (!this.stage.light(own, this.camera, width, height, dark ? lamp : daylight) && !force) return
      const color = this.stage.draw(device, own, width, height, backdrop, pass => {
        pass.setPipeline(frame.caps)
        const faces = this.indices(device, orbit ? 'inspect' : 'grove')
        pass.setIndexBuffer(faces, 'uint32')
        if (orbit) {
          pass.drawIndexed(faces.size / 4, 1, 0, 0, spots[0].id)
          return
        }
        for (const { id } of [...spots, ...tendrils]) pass.drawIndexed(faces.size / 4, 1, 0, 0, id)
        const spores = Math.round(2.4 * s.spores)
        if (!spores) return
        pass.setPipeline(frame.spores)
        pass.draw(6, spores)
      })
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
    } catch (error) {
      console.warn('The mushrooms of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.shot.failed()
    }
  }

  private indices(device: GPUDevice, grid: ShroomGrid) {
    if (this.gpu !== device) {
      this.releaseFaces()
      this.gpu = device
    }
    let faces = this.faces.get(grid)
    if (!faces) {
      const data = shroomIndices(grid)
      faces = device.createBuffer({
        label: 'Mushroom faces',
        size: data.byteLength,
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
      })
      device.queue.writeBuffer(faces, 0, data)
      this.faces.set(grid, faces)
    }
    return faces
  }

  private releaseFaces() {
    for (const faces of this.faces.values()) faces.destroy()
    this.faces.clear()
    this.gpu = undefined
  }

  private readonly numbers = new Float32Array(frameRoom)
  /** Puts roots under the example and steps back until all of it is in the picture. */
  private plant({ globals, s }: WindowFrame, aspect: number, tendrils: readonly Spot[], orbit?: ShroomOrbit) {
    const { camera, numbers } = this,
      { alien, roots, plantGrade, season, fanSource } = shroomNumbers
    // Allow for the whole swing of a moving cap. Framing its current pose
    // would make the camera breathe along with it.
    const morel = s.mushroom === 'Morel'
    const width = s.capWidth * (1 + 0.0022 * s.shroomBreath) * (1 + 0.0024 * s.capLobes)
    const tilt = Math.abs(Math.sin((s.capTilt * Math.PI) / 180))
    const sweep = Math.min(s.stemHeight, 1.4) * 0.68 * (0.0055 * Math.abs(s.stemBend) + 0.0029 * s.shroomSway)
    const reach = capReach * width + sweep + 0.25 * tilt * s.capHeight
    const high = s.capHeight * (1 + 0.0018 * s.shroomBreath)
    const rise = (morel ? 0.54 : 0.42) * Math.max(0, high - 1)
    const edge = (morel ? 0.2 : capReach) * width * (tilt + 0.0046 * Math.max(0, s.capCurl))
    const stalk = morel ? 0.32 * s.stemHeight + 0.61 : 0.72 * s.stemHeight + 0.36
    const tallest = Math.max(...sizes) * s.fungusSize * (stalk + Math.max(rise, edge - 0.15))
    const top = Math.max(
      1.1,
      1.12 * tallest,
      0.62 * s.fungusSize * width,
      tendrils.length ? 1.12 * tendrilTop * s.fungusSize : 0,
    )
    const half = (aspect * top) / 2
    numbers.set(globals)
    // Every number below this is a mushroom, whatever the scene has planted.
    numbers[alien] = tendrilsFrom
    numbers[shroomNumbers.mycelium + 3] = orbit ? 2 : 1
    // Fully grown, out of the wind machine, and in the colors of the settings.
    numbers[season] = 1
    numbers[fanSource + 3] = 0
    numbers[plantGrade + 3] = 0
    if (orbit) {
      // The first mushroom in the grove has its own root and no cluster offset.
      // Keep the camera fixed over the whole movement cycle, even when paused.
      numbers.set([0, aloft, 0, 1], roots + 4 * (firstRoot + spots[0].id))
      this.orbit(s, aspect, orbit, width, high, sweep)
      return numbers
    }
    camera.zoom = 1
    // The outer caps stay inside a narrow picture.
    const inside = (id: number) =>
      Math.max(0, half - reach * (0.52 + 0.84 * hash(13.71 * id + 0.7)) * s.fungusSize)
    const stand = ({ id, across, back }: Spot) =>
      numbers.set(
        [
          Math.sign(across) * Math.min(Math.abs(across) * half, inside(id)),
          aloft,
          -back * Math.min(1, half),
          1,
        ],
        roots + 4 * (firstRoot + (id % 16)),
      )
    // Spores rise from every root, so those without a mushroom stand behind the others.
    for (let i = 0; i < 16; i++) stand({ id: i, across: ((0.618 * i) % 1) * 1.8 - 0.9, back: 0.8 })
    for (const spot of [...spots, ...tendrils]) stand(spot)
    const back = top / 2 / Math.tan(Math.PI / 15)
    camera.fov = 24
    camera.near = back / 8
    camera.far = 6 * back
    camera.aspect = aspect
    // Under the caps, so that their gills show, and so low that every foot is
    // below the edge of the picture.
    camera.position.set(0, aloft + 0.14 * top, back)
    camera.lookAt(0, aloft + 0.54 * top, 0)
    camera.updateProjectionMatrix()
    return numbers
  }

  /** Inspect a real instance in isolation. Optical zoom keeps the near plane
   * outside the mushroom even if the camera looks straight under the cap. */
  private orbit(
    s: WindowFrame['s'],
    aspect: number,
    { yaw, pitch, zoom }: ShroomOrbit,
    width: number,
    high: number,
    sweep: number,
  ) {
    const { camera } = this
    const kind = s.mushroom === 'Mixed grove' ? 'Morel' : s.mushroom
    const [stem, radius, crown] = proportions[kind]
    const size = (0.52 + 0.84 * hash(13.71 * spots[0].id + 0.7)) * s.fungusSize
    const reach = width * radius
    const tilt = Math.abs(Math.sin((s.capTilt * Math.PI) / 180))
    const shoulder = stem * s.stemHeight
    const rise = crown * high + (0.46 * reach * s.capCurl) / 100
    const span = Math.max(
      shoulder + Math.max(rise, reach * tilt),
      (2 * (reach + sweep)) / Math.min(1.15, aspect),
      0.35,
    )
    const focus = aloft + size * (shoulder * (1 - 0.18 / zoom) + 0.36 * rise)
    const distance = (size * span * 0.59) / Math.tan(Math.PI / 15)
    const back = Math.cos(pitch) * distance
    camera.fov = 24
    camera.near = distance / 10
    camera.far = 5 * distance
    camera.aspect = aspect
    camera.zoom = zoom
    camera.position.set(back * Math.sin(yaw), focus + distance * Math.sin(pitch), back * Math.cos(yaw))
    camera.lookAt(0, focus, 0)
    camera.updateProjectionMatrix()
  }

  /** Night, without the moons, the fill light, lightning or a colored veil of the scene. */
  private darken() {
    const { numbers } = this,
      { ambient, bounce, flash, orrery, veilSky } = shroomNumbers
    numbers[ambient + 3] = numbers[bounce] = numbers[bounce + 1] = numbers[flash] = numbers[veilSky] = 0
    // The sky of a real day, with the sun down.
    numbers[orrery] = 1
    numbers[orrery + 2] = 0
  }

  close(keep = false) {
    this.display.close(keep)
    this.stage.release()
    this.releaseFaces()
    this.last = -Infinity
    this.deferred = false
  }
}
