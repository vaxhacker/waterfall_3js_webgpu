import type { Terrain } from '../sim/terrain'
import { type PlantedFrame, RedwoodPicture, type RedwoodShot, type RedwoodSize, treeKey } from './redwood-picture'
import { type RedwoodStand, standBefore } from './redwood-stand'
import { landHeight } from './redwoods/sites'
import { fastest } from './window-camera'

const shader = `
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let near=.25*fwidth(p.uv);
  var sum=vec3f(0.);
  for(var i=0u;i<4u;i++){sum+=textureSampleLevel(picture,linear,p.uv+near*(vec2f(f32(i&1u),f32(i>>1u))*2.-1.),0.).rgb;}
  return vec4f(sum*.25,1.);
}
`

/** The foot of the first redwood with the falls beside it, from a place of its
 * own, wherever the camera of the scene is. */
export class RedwoodFoot extends RedwoodPicture {
  /** The numbers behind the last picture. */
  private readonly drawn = new Float32Array(this.camera.values.length)
  private stand: RedwoodStand | undefined
  private land: Terrain | undefined
  /** What the place to stand was chosen for. */
  private place = ''
  /** Frames of the scene since the last picture. */
  private waited = 3

  constructor(canvas: HTMLCanvasElement, shot: RedwoodShot) {
    super(canvas, shot, 'the foot of the redwood', shader)
  }

  protected override draw(device: GPUDevice, frame: PlantedFrame, { across, down, density }: RedwoodSize, force: boolean) {
    this.waited++
    // One picture costs the card about as much as one frame of the scene.
    this.deferred = !force && (performance.now() - this.last < 1000 / fastest || this.waited < 3)
    if (this.deferred) return
    this.waited = 0
    const { camera, card, drawn } = this, { lens, values, vp } = camera, { s, trees } = frame, [tree] = trees.wood
    const stand = this.walk(frame, across / down)
    if (!tree || !stand) return
    const images = camera.open(device, frame.format, across, down, 1.5 / density), { color, depth } = images
    camera.read(frame)
    lens.position.set(...stand.eye)
    lens.fov = stand.fov
    lens.aspect = across / down
    lens.lookAt(...stand.target)
    camera.focus(Math.hypot(tree.x - stand.eye[0], tree.z - stand.eye[2]), .005 * s.aperture)
    camera.aim(frame, color)
    camera.aimShafts()
    // The scene's camera may move on while all that is in this picture rests.
    const key = `${trees.revision} ${treeKey(frame)}`
    if (!force && key === this.key && card.fits(frame) && values.every((value, i) => value === drawn[i])) return
    this.key = key
    drawn.set(values)
    const { buffer, group } = card.load(device, frame, values)
    const cmd = device.createCommandEncoder({ label: 'Foot of the redwood in a window' })
    const pass = cmd.beginRenderPass({
      colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
      depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'store' },
    })
    pass.setBindGroup(0, group)
    // The scene aims the same list again before its next frame.
    trees.aim('camera', s, vp, lens.position, camera.pixels, 2)
    trees.draw(pass, 'camera', frame.pipeline)
    frame.world(pass, vp)
    pass.end()
    frame.print(cmd, buffer, images)
    device.queue.submit([cmd.finish()])
    this.display.draw(device, images.print, across, down, true)
    return stand.metres
  }

  /** Look for a place to stand when other trees stand there or the picture has
   * another shape. Height leaves every tree where it is, and so does a little girth. */
  private walk({ s, terrain, trees }: PlantedFrame, shape: number) {
    const place = [shape, s.redwoods, s.redwoodSeed, s.redwoodPlace, s.redwoodLog, Math.ceil(s.redwoodGirth / 2)].join()
    if (this.land !== terrain || this.place !== place) {
      this.stand = standBefore(trees.wood, landHeight(s, terrain), shape, this.stand?.way)
      this.land = terrain
      this.place = place
    }
    return this.stand
  }
}
