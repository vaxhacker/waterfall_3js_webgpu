import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import { Terrain } from '../sim/terrain'
import { InstrumentDisplay } from './instrument-display'
import type { PoppyFrame } from './poppy-monitor'
import { crownWood } from './redwoods/crown'
import type { RedwoodGrove } from './redwoods/grove'
import type { Redwood } from './redwoods/sites'
import { frameAt, frameValues, windowCamera, windowPicture } from './second-view'
import { DEPTH, FLOAT } from './vertex-layouts'

/** What a window asks for to show the first redwood of the scene, whole and to scale. */
export interface RedwoodShot {
  readonly redwood: true
  /** The canvas in device pixels, the metres from its lower to its upper edge,
   * and how much of its width lies left of the trunk. Nothing is drawn without a size. */
  size(): { across: number, down: number, metres: number, left: number }
  /** A picture is there, or there will be none. */
  shown(there: boolean): void
  /** Provided while attached. A resting scene draws once more. */
  refresh?: () => void
}
/** The frame the scene has just drawn, and what its trees are drawn with. */
export interface RedwoodFrame extends Pick<PoppyFrame, 's' | 'globals' | 'photo' | 'mist' | 'mesh' | 'bind'> {
  trees: RedwoodGrove | undefined
  /** An empty grove with the same bark and leaves. */
  clear(): RedwoodGrove
  pipeline(key: string): GPURenderPipeline
}

// Four samples soften every pixel. Between the branches the picture is clear.
// The top of a very high tree fades into the fog.
const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let step=.25*fwidth(p.uv);
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let c=textureSampleLevel(picture,linear,p.uv+step*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.);
    let paint=max(vec3f(0.),c.rgb);
    sum+=vec4f(pow(paint*(2.51*paint+.03)/(paint*(2.43*paint+.59)+.14),vec3f(1./2.2)),1.)*step(.5,c.a);
  }
  let fog=.75*max(0.,1.-p.uv.y/.42);
  return vec4f(mix(sum.rgb,vec3f(.86,.885,.87)*sum.a,fog),sum.a)*.25;
}
`
const fastest = 24
const widest = 4096
/** Level ground far from the falls, clear of the lamps, the fire and every shadow. */
const field = { x: 200, y: 2, z: 0 } as const
/** So far away that the tree shows without perspective. */
const away = 900
const drawn = ['redwoodKind', 'redwoodHeight', 'redwoodGirth', 'redwoodLimbs', 'redwoodCrown', 'redwoodLean', 'redwoodFlare', 'redwoodHollow',
  'redwoodBark', 'redwoodColor', 'redwoodMoss', 'frost'] as const satisfies readonly (keyof Settings)[]

/** One redwood drawn again for a window, by the pipelines of the scene in
 * plain daylight. It draws only when the tree has changed, and never reads a
 * picture back. */
export class RedwoodPortrait {
  private readonly display: InstrumentDisplay
  private readonly camera = new PerspectiveCamera()
  private readonly vp = new Matrix4()
  private readonly values = frameValues()
  private readonly land = new Terrain(new Float32Array(), 0, 1000, -field.y)
  private held?: { device: GPUDevice; color: GPUTexture; depth: GPUTexture; uniform: GPUBuffer }
  private bound?: { from: PoppyFrame['bind']; group: GPUBindGroup }
  private grove: RedwoodGrove | undefined
  /** The one tree. The grove grows again for another list. */
  private wood: readonly Redwood[] | undefined
  private key = ''
  private last = -Infinity
  private stopped = false
  private there = false
  deferred = false

  constructor(canvas: HTMLCanvasElement, private readonly shot: RedwoodShot) {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.display = new InstrumentDisplay(canvas, 'Redwood', shader, 'premultiplied')
  }

  paint(device: GPUDevice, frame: RedwoodFrame, force: boolean) {
    if (this.stopped) return
    const { s, trees } = frame, first = trees?.wood[0], { across, down, metres, left } = this.shot.size()
    if (!trees || !first || !(across > 0 && down > 0)) {
      this.key = ''
      this.deferred = false
      this.tell(false)
      return
    }
    const key = [across, down, metres, left, first.seed, trees.fine, ...drawn.map((name) => s[name])].join()
    this.deferred = false
    if (key === this.key && !force) return
    this.deferred = performance.now() - this.last < 1000 / fastest
    if (this.deferred) return
    try {
      const { color, depth, uniform } = this.targets(device, Math.min(widest, 2 * across), Math.min(widest, 2 * down))
      const grove = this.stand(frame, trees, first, key)
      this.look(frame, grove, color, metres, left)
      device.queue.writeBuffer(uniform, 0, this.values)
      if (this.bound?.from !== frame.bind) this.bound = { from: frame.bind, group: frame.bind(uniform) }
      const cmd = device.createCommandEncoder({ label: 'Redwood in a window' })
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
        depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
      })
      pass.setBindGroup(0, this.bound.group)
      grove.draw(pass, 'camera', frame.pipeline)
      pass.end()
      device.queue.submit([cmd.finish()])
      this.display.draw(device, color, across, down, true)
      this.last = performance.now()
      this.key = key
      this.tell(true)
    } catch (error) {
      console.warn('The redwood of a window stopped drawing.', error)
      this.stopped = true
      this.close()
      this.tell(false)
    }
  }

  private tell(there: boolean) {
    if (there === this.there) return
    this.there = there
    this.shot.shown(there)
  }

  /** The first tree of the scene at its full size, alone on level ground. */
  private stand({ s, clear }: RedwoodFrame, { fine, sequoia }: RedwoodGrove, first: Redwood, key: string) {
    if (this.grove?.fine !== fine || this.grove.sequoia !== sequoia) this.fell()
    this.grove ??= clear()
    if (key !== this.key || !this.wood) {
      const tree: Redwood = { ...first, ...field, radius: s.redwoodGirth / 2, height: s.redwoodHeight, length: s.redwoodHeight * first.length / first.height,
        scar: Math.PI * .42, ground: first.ground.map(() => 0) }
      this.wood = [tree, ...crownWood(s, [tree], () => field.y)]
    }
    this.grove.plant({ ...s, redwoodFog: 0, redwoodFerns: 0 }, this.land, 'window', this.wood)
    return this.grove
  }

  private look({ s, globals, photo, mist, mesh }: RedwoodFrame, grove: RedwoodGrove, { width, height }: GPUTexture, metres: number, left: number) {
    const { camera, values, vp } = this, wide = metres * width / height
    camera.fov = 2 * Math.atan(metres / 2 / away) * 180 / Math.PI
    camera.aspect = width / height
    camera.near = away - 60
    camera.far = away + 60
    camera.position.set(field.x + (.5 - left) * wide, field.y + metres / 2, field.z + away)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    values.set(globals)
    values.set(vp.elements)
    values.set(vp.clone().invert().elements, frameAt.inverse)
    values.set(camera.position.toArray(), frameAt.eye)
    // The same moment of the wind in every picture.
    values[frameAt.eye + 3] = 0
    // Plain daylight from the left, so the tree reads the same in every scene.
    values.set([-.48, .62, .62], frameAt.sun)
    values[frameAt.sky] = 0
    values[frameAt.day] = .72
    values[frameAt.detail + 1] = mesh
    values.fill(0, frameAt.detail + 2, frameAt.detail + 4)
    values.set([width, height], frameAt.screen)
    values.set([1, 1, 0, 0, 1, 1], photo)
    values.fill(0, mist, mist + 2)
    // No air between the eye and the tree.
    for (const at of [frameAt.air, frameAt.bars, frameAt.blend, frameAt.hazeOfGame, frameAt.hazeOfVideo, frameAt.hazeOfRealm, frameAt.hall]) values[at] = 0
    grove.aim('camera', s, vp, camera.position, height / metres * away, 2)
  }

  private targets(device: GPUDevice, width: number, height: number) {
    const { held } = this
    if (held?.device === device && held.color.width === width && held.color.height === height) return held
    this.release()
    if (held?.device !== device) this.fell()
    this.held = {
      device,
      color: windowPicture(device, 'Redwood', FLOAT, width, height),
      depth: windowPicture(device, 'Depth of the redwood', DEPTH, width, height),
      uniform: windowCamera(device, 'Camera on the redwood'),
    }
    return this.held
  }
  private release() {
    const { held } = this
    held?.color.destroy()
    held?.depth.destroy()
    held?.uniform.destroy()
    delete this.held
    delete this.bound
  }
  private fell() {
    this.grove?.destroy()
    this.grove = this.wood = undefined
    this.key = ''
  }
  close() {
    this.display.close()
    this.release()
    this.fell()
    this.last = -Infinity
    this.deferred = false
  }
}
