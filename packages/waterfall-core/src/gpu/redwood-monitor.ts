import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import { Terrain } from '@waterfallsim/studio/scene/terrain'
import { InstrumentDisplay } from '@waterfallsim/studio/graphics/instrument-display'
import { crownWood, redwoodTop } from '@waterfallsim/studio/graphics/redwoods/tops'
import { patience, type Clearing, type RedwoodGrove } from '@waterfallsim/studio/graphics/redwoods/grove'
import type { Redwood } from '@waterfallsim/studio/graphics/redwoods/sites'
import fogShader from './redwoods/window.wgsl'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'
import {
  daylight,
  fastest,
  samplePrint,
  type WindowFrame,
  type WindowLight,
  WindowStage,
} from '@waterfallsim/studio/graphics/window-stage'
import fragment from './monitors/redwood.wgsl'

interface RedwoodSize {
  /** The canvas in device pixels, and how many of them make a CSS pixel. */
  across: number
  down: number
  density: number
  /** For a whole tree: metres from the lower to the upper edge, and how much
   * of the width lies left of the trunk. On its right the limbs keep
   * to `room` metres from the trunk's middle, clear of what stands there. */
  metres: number
  left: number
  room: number
}
/** What a window asks for to show an example redwood: its foot up close, or
 * the whole tree to scale. */
export interface RedwoodShot {
  readonly redwood: 'foot' | 'whole'
  /** Nothing is drawn without a size. */
  size(): RedwoodSize
  /** Metres of the tree that the picture shows. Nothing without a picture. */
  shown(metres: number | undefined): void
  /** The scene is waiting for the grove, independently of this example. */
  planting?(busy: boolean): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
/** The frame of the scene, and what its trees are drawn with. */
export interface RedwoodFrame extends WindowFrame {
  /** Bark for this kind of tree, and in full detail. */
  sequoia: boolean
  fine: boolean
  /** An empty grove with that bark. */
  clear(): RedwoodGrove
  pipeline(key: string): GPURenderPipeline
}

const shader = samplePrint + fragment

/** Level ground far from the falls, clear of the lamps, the fire and every shadow. */
const field = { x: 200, y: 2, z: 0 } as const
/** Metres from the eye to the foot. The same for every tree, so that more girth fills more of the picture. */
const near = 12.5
/** So far away that the whole tree shows without perspective. */
const away = 900
/** Low light from the left rakes across the ridges of the bark. */
const raking: WindowLight = { ...daylight, sun: [-0.74, 0.5, 0.45] }
/** At the foot it comes through the crowns of the forest behind the fog. */
const filtered: WindowLight = { ...raking, day: 0.52, forest: 0.9 }
const facing = Math.PI / 2,
  widest = 4096
/** Milliseconds of a frame for a tree that grows. */
const share = 5

/** All that one tree is drawn from, and the way the scene is painted. */
const looks = [
  'redwoodKind',
  'redwoodHeight',
  'redwoodGirth',
  'redwoodLimbs',
  'redwoodCrown',
  'redwoodLean',
  'redwoodFlare',
  'redwoodHollow',
  'redwoodBark',
  'redwoodColor',
  'redwoodMoss',
  'redwoodFerns',
  'redwoodFog',
  'frost',
  'look',
] as const satisfies readonly (keyof Settings)[]

/** What the example grows from. Everything else only paints it. */
const shape = [
  'redwoodHeight',
  'redwoodGirth',
  'redwoodLean',
  'redwoodHollow',
  'redwoodLimbs',
] as const satisfies readonly (keyof Settings)[]

/** One redwood as the settings grow it, the same in every scene. */
function exampleTree(s: Settings, sequoia: boolean): Redwood[] {
  const radius = s.redwoodGirth / 2,
    height = s.redwoodHeight,
    top = redwoodTop(1, true),
    tilt = 0.045 * s.redwoodLean * (sequoia ? 0.5 : 1)
  const norm = Math.hypot(tilt, 1)
  const tree: Redwood = {
    wood: 'tree',
    ...field,
    axis: [tilt / norm, 1 / norm, 0],
    radius,
    height,
    length: height * top.share,
    broken: top.broken,
    column: sequoia,
    seed: 0.69,
    folds: Math.max(4, Math.min(9, Math.round(4.4 + 1.5 * radius))),
    scar: facing - 0.45,
    hollow: s.redwoodHollow,
    bend: 0.45 * s.redwoodLean,
    ground: Array(8).fill(0),
    deep: 1.9,
  }
  return [tree, ...crownWood(s, [tree], () => field.y)]
}

const fogs = new WeakMap<GPUDevice, GPURenderPipeline>()
function fogPipeline(device: GPUDevice) {
  const module = device.createShaderModule({ label: 'Fog round a redwood', code: fogShader })
  return device.createRenderPipeline({
    label: 'Fog round a redwood',
    layout: 'auto',
    vertex: { module, entryPoint: 'vertex' },
    fragment: {
      module,
      entryPoint: 'fragment',
      targets: [
        {
          format: FLOAT,
          blend: {
            color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
            alpha: { srcFactor: 'zero', dstFactor: 'one' },
          },
        },
      ],
    },
  })
}

/** An example redwood for a window, drawn by the pipelines of the scene on
 * ground of its own and in the same light everywhere. It never shows the
 * scene, stops with its canvas and never reads a picture back. */
export class RedwoodMonitor {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly stage: WindowStage
  private device: GPUDevice | undefined
  private readonly land = new Terrain(new Float32Array(), 0, 1000, -field.y)
  private grove: RedwoodGrove | undefined
  /** The one tree, and the shape it has. The grove grows again for another. */
  private tree: Clearing | undefined
  private grown = ''
  /** What the next picture will show, from the frame in which its tree begins to grow. */
  private next: ReturnType<RedwoodMonitor['order']> | undefined
  private fog: { uniform: GPUBuffer; depth: GPUTexture; group: GPUBindGroup } | undefined
  /** What the last picture was drawn for. */
  private key = ''
  private last = -Infinity
  /** Frames of the scene since the last picture. */
  private waited = 3
  private stopped = false
  private told: number | undefined
  /** A picture is due that has to wait for a later frame. */
  deferred = false

  constructor(
    canvas: HTMLCanvasElement,
    private readonly shot: RedwoodShot,
  ) {
    const foot = shot.redwood === 'foot',
      name = foot ? 'foot of a redwood' : 'whole redwood'
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, `The ${name}`, shader, {
      transparent: !foot,
      constants: { whole: +!foot },
    })
    this.stage = new WindowStage(name)
  }

  private busy: boolean | undefined
  planting(busy: boolean) {
    if (this.busy === busy) return
    this.busy = busy
    this.shot.planting?.(busy)
  }

  /** Whether it has shown its tree. */
  get drawn() {
    return this.last > -Infinity
  }
  /** The answer is whether it drew a new picture. */
  paint(device: GPUDevice, frame: RedwoodFrame, force: boolean) {
    if (this.stopped) return
    const { across, down, density, metres, left, room } = this.shot.size(),
      { s, sequoia, fine } = frame,
      foot = this.shot.redwood === 'foot'
    this.deferred = false
    if (!(across > 0 && down > 0)) return
    const key = [across, down, density, metres, left, room, fine, ...looks.map(name => s[name])].join(),
      same = key === this.key
    this.waited++
    // The whole tree stands still. So does the foot, unless the wind reaches its ferns.
    if (same && !force && !(foot && s.redwoodSway > 0) && this.device === device) {
      this.next = undefined
      return
    }
    try {
      if (this.device !== device || this.grove?.fine !== fine || this.grove.sequoia !== sequoia)
        this.release()
      this.device = device
      this.grove ??= frame.clear()
      if (force) this.next = undefined
      this.next ??= this.order(key, s, sequoia, room < metres ? room : undefined)
      const { camera, stage, grove, next } = this,
        { look } = next
      const plant = (haste: number) => grove.plant(look, this.land, 'window', haste, next.tree)
      // A tree grows a little in every frame, or a slider would hold up the falls. The last picture
      // stays until it stands, and whatever the sliders do meanwhile is for the one after it.
      if (!force) {
        const end = performance.now() + share
        do plant(patience.running)
        while (grove.growing && performance.now() < end)
      }
      this.deferred =
        !force && (grove.growing || performance.now() - this.last < 1000 / fastest || this.waited < 3)
      if (this.deferred) return
      plant(patience.picture)
      this.waited = 0
      const scale = Math.min(foot ? 2 / density : 2, widest / Math.max(across, down))
      const width = Math.max(1, Math.round(across * scale)),
        height = Math.max(1, Math.round(down * scale))
      const shown = foot
        ? this.stand(across / down, look.redwoodHeight)
        : this.stepBack(across / down, metres, left, look.redwoodHeight)
      camera.aspect = across / down
      camera.updateProjectionMatrix()
      stage.light(frame, camera, width, height, {
        ...(foot ? filtered : { ...raking, forest: 0.45 }),
        still: !foot || !s.redwoodSway,
      })
      this.key = next.key
      this.next = undefined
      const color = stage.draw(
        device,
        frame,
        width,
        height,
        [0, 0, 0, 0],
        pass => {
          grove.aim(
            'camera',
            look,
            stage.vp,
            camera.position,
            height / 2 / Math.tan((camera.fov * Math.PI) / 360),
            2,
            foot ? 'hard' : 'plain',
          )
          grove.draw(pass, 'camera', frame.pipeline)
        },
        undefined,
        foot
          ? (cmd, numbers, images) =>
              this.layFog(device, cmd, numbers, images.color, images.depth, s.redwoodFog)
          : undefined,
      )
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
      this.tell(shown)
      return true
    } catch (error) {
      console.warn('The redwood of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.tell(undefined)
    }
  }

  /** What the next picture shows. `room` is where the leaves of a whole tree have to end, in metres. */
  private order(key: string, s: Settings, sequoia: boolean, room?: number) {
    const foot = this.shot.redwood === 'foot',
      grown = shape.map(name => s[name]).join()
    if (!this.tree || grown !== this.grown)
      this.tree = { wood: exampleTree(s, sequoia), soil: foot ? 70 : 0, wall: 0 }
    this.grown = grown
    // The leaves stand out from the limbs by about a metre.
    this.tree.wall = room === undefined ? 0 : field.x + room - 1.2
    return {
      key,
      tree: this.tree,
      look: Object.assign(draftFrame(s), {
        redwoods: 1,
        redwoodSeed: 0,
        redwoodFog: 0,
        ...(foot ? {} : { redwoodFerns: 0 }),
      }),
    }
  }

  /** Stand before the foot. A tall picture looks up the trunk, a wide one shows
   * the ground around it. The answer is the metres of the trunk in sight. */
  private stand(shape: number, height: number) {
    const { camera } = this,
      rise = Math.min(0.95, Math.max(0.34, 0.66 / shape)),
      pitch = Math.atan(rise * (shape < 1 ? 0.62 : 0.45)),
      eye = 1.7
    camera.fov = (2 * Math.atan(rise) * 180) / Math.PI
    camera.near = 0.2
    camera.far = 400
    camera.position.set(field.x, field.y + eye, field.z + near)
    camera.lookAt(field.x, field.y + eye + near * Math.tan(pitch), field.z)
    return Math.min(height, eye + near * Math.tan(Math.min(1.5, pitch + Math.atan(rise))))
  }
  /** The whole tree without perspective. */
  private stepBack(shape: number, metres: number, left: number, height: number) {
    const { camera } = this
    camera.fov = (2 * Math.atan(metres / 2 / away) * 180) / Math.PI
    camera.near = away - 60
    camera.far = away + 60
    camera.position.set(field.x + (0.5 - left) * metres * shape, field.y + metres / 2, field.z + away)
    camera.rotation.set(0, 0, 0)
    return height
  }

  private layFog(
    device: GPUDevice,
    cmd: GPUCommandEncoder,
    numbers: GPUBuffer,
    color: GPUTexture,
    depth: GPUTexture,
    much: number,
  ) {
    const pipeline = fogs.get(device) ?? fogPipeline(device)
    fogs.set(device, pipeline)
    if (this.fog?.depth !== depth) {
      const uniform =
        this.fog?.uniform ??
        device.createBuffer({
          label: 'Fog round a redwood',
          size: 16,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        })
      this.fog = {
        uniform,
        depth,
        group: device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: numbers } },
            { binding: 1, resource: { buffer: uniform } },
            { binding: 2, resource: depth.createView() },
          ],
        }),
      }
    }
    device.queue.writeBuffer(this.fog.uniform, 0, new Float32Array([field.y, near, much, 0]))
    const pass = cmd.beginRenderPass({
      colorAttachments: [{ view: color.createView(), loadOp: 'load', storeOp: 'store' }],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, this.fog.group)
    pass.draw(3)
    pass.end()
  }

  private tell(metres: number | undefined) {
    if (metres !== undefined && metres === this.told) return
    this.told = metres
    this.shot.shown(metres)
  }
  private release() {
    this.stage.release()
    this.grove?.destroy()
    this.fog?.uniform.destroy()
    this.grove = this.fog = this.tree = this.next = undefined
    this.key = ''
  }
  close(keep = false) {
    this.display.close(keep)
    this.release()
    this.last = -Infinity
    this.waited = 3
    this.deferred = false
  }
}
