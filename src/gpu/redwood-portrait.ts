import { Terrain } from '../sim/terrain'
import { type PlantedFrame, RedwoodPicture, type RedwoodShot, type RedwoodSize, treeKey } from './redwood-picture'
import { crownWood } from './redwoods/crown'
import type { RedwoodGrove } from './redwoods/grove'
import type { Redwood } from './redwoods/sites'
import { fastest, plainPrint } from './window-camera'

// Four samples soften every pixel. Between the branches the picture is clear.
// The top of a very high tree fades into the fog.
const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let near=.25*fwidth(p.uv);
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let texel=textureSampleLevel(picture,linear,p.uv+near*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.);
    let c=max(vec3f(0.),texel.rgb);
    sum+=vec4f(${plainPrint},1.)*step(.5,texel.a);
  }
  let fog=.75*max(0.,1.-p.uv.y/.42);
  return vec4f(mix(sum.rgb,vec3f(.86,.885,.87)*sum.a,fog),sum.a)*.25;
}
`
/** Level ground far from the falls, clear of the lamps, the fire and every shadow. */
const field = { x: 200, y: 2, z: 0 } as const
/** So far away that the tree shows without perspective. */
const away = 900

/** The whole first redwood in plain daylight, alone and to scale. It is drawn
 * only when the tree has changed. */
export class RedwoodPortrait extends RedwoodPicture {
  private readonly land = new Terrain(new Float32Array(), 0, 1000, -field.y)
  private grove: { device: GPUDevice; trees: RedwoodGrove } | undefined
  /** The one tree. The grove grows again for another list. */
  private wood: readonly Redwood[] | undefined

  constructor(canvas: HTMLCanvasElement, shot: RedwoodShot) {
    super(canvas, shot, 'the whole redwood', shader, 'premultiplied')
  }

  protected override draw(device: GPUDevice, frame: PlantedFrame, { across, down, metres, left }: RedwoodSize, force: boolean) {
    const { s, trees } = frame, [first] = trees.wood
    if (!first) return
    const key = [across, down, metres, left, first.seed, treeKey(frame)].join()
    if (key === this.key && !force) return
    this.deferred = performance.now() - this.last < 1000 / fastest
    if (this.deferred) return
    const { camera, card } = this, { lens, values, vp } = camera, { color, depth } = camera.open(device, frame.format, across, down, 2)
    if (key !== this.key || !this.wood) {
      const tree: Redwood = { ...first, ...field, radius: s.redwoodGirth / 2, height: s.redwoodHeight, length: s.redwoodHeight * first.length / first.height,
        scar: Math.PI * .42, ground: first.ground.map(() => 0) }
      this.wood = [tree, ...crownWood(s, [tree], () => field.y)]
    }
    const grove = this.clearing(device, frame)
    grove.plant({ ...s, redwoodFog: 0, redwoodFerns: 0 }, this.land, 'window', this.wood)
    camera.read(frame)
    camera.daylight()
    camera.clearAir()
    camera.freeze()
    lens.aspect = across / down
    lens.fov = 2 * Math.atan(metres / 2 / away) * 180 / Math.PI
    lens.position.set(field.x + (.5 - left) * metres * lens.aspect, field.y + metres / 2, field.z + away)
    camera.aim(frame, color, away - 60, away + 60)
    const { group } = card.load(device, frame, values)
    const cmd = device.createCommandEncoder({ label: 'Whole redwood in a window' })
    const pass = cmd.beginRenderPass({
      colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
      depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
    })
    pass.setBindGroup(0, group)
    grove.aim('camera', s, vp, lens.position, camera.pixels, 2)
    grove.draw(pass, 'camera', frame.pipeline)
    pass.end()
    device.queue.submit([cmd.finish()])
    this.display.draw(device, color, across, down, true)
    this.key = key
    return s.redwoodHeight
  }

  /** A grove for this tree alone, with the bark and the leaves of the scene. */
  private clearing(device: GPUDevice, { trees: { fine, sequoia }, clear }: PlantedFrame) {
    const { grove } = this
    if (grove && (grove.device !== device || grove.trees.fine !== fine || grove.trees.sequoia !== sequoia)) this.fell()
    return (this.grove ??= { device, trees: clear() }).trees
  }
  private fell() {
    this.grove?.trees.destroy()
    this.grove = undefined
  }
  override close() {
    super.close()
    this.fell()
    this.wood = undefined
  }
}
