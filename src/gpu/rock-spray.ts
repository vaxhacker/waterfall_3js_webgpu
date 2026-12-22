import type { CascadeTransit } from '../sim/cascade'
import { RockContact } from '../sim/rock-contact'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'

/** The contacts of one scene in graphics memory, about 100 KB. A renderer
 * makes this the first time its scene uses rock spray. */
export class RockSpray {
  readonly buffer: GPUBuffer
  private readonly contact = new RockContact()
  private uploaded = 0
  constructor(private readonly device: GPUDevice) {
    this.buffer = device.createBuffer({
      label: 'Rock under the falls',
      size: this.contact.data.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
  }
  /** Whether the falls strike rock now. */
  update(s: Settings, terrain: Terrain, transit: CascadeTransit) {
    const { contact } = this
    contact.update(s, terrain, transit)
    if (contact.active && contact.revision !== this.uploaded) {
      this.device.queue.writeBuffer(this.buffer, 0, contact.data)
      this.uploaded = contact.revision
    }
    return contact.active
  }
  destroy() {
    this.buffer.destroy()
  }
}
