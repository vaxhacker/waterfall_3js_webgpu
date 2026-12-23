import type { CascadeTransit } from '../sim/cascade'
import { RockContact, rockStride } from '../sim/rock-contact'
import { lastStrike } from '../sim/rock-sound'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'

/** The contacts of one scene in graphics memory, about 100 KB. A renderer
 * makes this the first time its scene uses rock spray. */
export class RockSpray {
  readonly buffer: GPUBuffer
  private readonly contact = new RockContact()
  private uploaded = 0
  private uploadedFace: Terrain['face']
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
  /** How much of its width the water covers, for each placed rock in turn. */
  wet: readonly number[] = []
  /** Whether the falls strike rock now. */
  update(s: Settings, terrain: Terrain, transit: CascadeTransit, seconds: number) {
    const { contact } = this
    contact.update(s, terrain, transit)
    this.wet = contact.active ? (terrain.rocks ?? []).map((_, i) => contact.placed[i * rockStride + 12]!) : []
    if (!contact.active) return false
    // The drape changes only with the terrain. Flow changes the contact
    // table before it and the placed rock after it, and an LFO on strength changes just the header's first float.
    const { data, drape, placed, revision } = contact
    const count = this.uploadedFace !== terrain.face ? data.length
      : this.uploaded !== revision ? data.length - drape.length - placed.length
      : this.strength !== s.rockSpray ? 1 : 0
    if (count) {
      this.device.queue.writeBuffer(this.buffer, 0, data, 0, count)
      if (terrain.rocks && count > 1 && count < data.length) {
        this.device.queue.writeBuffer(this.buffer, placed.byteOffset - data.byteOffset, placed)
      }
      this.uploadedFace = terrain.face
      this.uploaded = revision
      this.strength = s.rockSpray
    }
    // A rock with a sound throws more water up at the moment it plays.
    terrain.rocks?.forEach(({ sound }, i) => {
      const at = i * rockStride + 13, when = sound === 'Off' ? 0 : lastStrike(i, seconds)
      if (placed[at] === Math.fround(when)) return
      placed[at] = when
      this.device.queue.writeBuffer(this.buffer, placed.byteOffset - data.byteOffset + 4 * at, placed, at, 1)
    })
    return true
  }
  destroy() {
    this.buffer.destroy()
  }
}
