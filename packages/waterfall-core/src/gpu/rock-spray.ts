import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { RockContact } from '@waterfallsim/studio/scene/rock-contact'
import { showRockWater } from '@waterfallsim/studio/scene/rock-view'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

/** The contacts of one scene in graphics memory, about 100 KB. A renderer
 * makes this the first time its scene uses rock spray. */
export class RockSpray {
  readonly buffer: GPUBuffer
  private readonly contact = new RockContact()
  private uploaded = 0
  /** Null until the first upload. A world without ledges has no face at all. */
  private uploadedFace: Terrain['face'] | null = null
  private strength = 0
  constructor(private readonly device: GPUDevice) {
    this.buffer = device.createBuffer({
      label: 'Rock under the falls',
      size: this.contact.data.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  /** Where water thrown off a placed rock meets the pool. */
  get strikes() {
    return this.contact.strikes
  }
  /** Whether the falls strike rock now, with the pool this far above its normal height. */
  update(s: Settings, terrain: Terrain, transit: CascadeTransit, level: number) {
    const { contact } = this
    contact.update(s, terrain, transit, level)
    if (terrain.rocks) showRockWater(terrain, contact, level, s.rocks)
    if (!contact.active) return false
    // The drape changes only with the terrain. Flow changes the contact
    // table before it and the placed rock after it, and an LFO on strength changes just the header's first float.
    const { data, drape, placed, revision } = contact
    const count =
      this.uploadedFace !== terrain.face
        ? data.length
        : this.uploaded !== revision
          ? data.length - drape.length - placed.length
          : this.strength !== s.rockSpray
            ? 1
            : 0
    if (count) {
      this.device.queue.writeBuffer(this.buffer, 0, data, 0, count)
      if (terrain.rocks && count > 1 && count < data.length) {
        this.device.queue.writeBuffer(this.buffer, placed.byteOffset - data.byteOffset, placed)
      }
      this.uploadedFace = terrain.face
      this.uploaded = revision
      this.strength = s.rockSpray
    }
    return true
  }
  destroy() {
    this.buffer.destroy()
  }
}
