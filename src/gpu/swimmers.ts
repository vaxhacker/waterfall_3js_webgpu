import { siteAt } from '../sim/dive-course'
import { diverPose } from '../sim/diver'
import { swimmers } from '../sim/diving-party'
import type { Simulation } from '../sim/dynamics'
import type { Settings } from '../sim/settings'
import { SwimmerMesh } from '../sim/swimmer-mesh'

/** Reuse the unindexed bank layout in both views. Keep one upload per frame
 * even when the mirror and the local probe also see the swimmers. */
export class SwimmingParty {
  private readonly mesh = new SwimmerMesh()
  private vertices = new Float32Array(0)
  private buffer: GPUBuffer | undefined
  count = 0

  prepare(device: GPUDevice, sim: Simulation, s: Settings) {
    this.count = 0
    if (!sim.terrain) return
    swimmers(s, sim.terrain, sim.time, sim.diveAge(s), ({ course: c, suit, time, timing }) => {
      const pose = diverPose(c, time, timing)
      const { count, data } = this.mesh.build(pose, suit)
      // Rotate the whole swimmer at the hip. Bending individual vertices
      // round the underwater turn would change arm and leg lengths.
      const { x, z, dx, dz } = siteAt(c, pose.pelvis.x)
      const ox = x - dx * pose.pelvis.x,
        oz = z - dz * pose.pelvis.x
      if (this.vertices.length < (this.count + count) * 8) {
        const next = new Float32Array((this.count + count) * 8)
        next.set(this.vertices)
        this.vertices = next
      }
      const dst = this.vertices
      let j = this.count * 8
      for (let k = 0; k < count * 8; k += 8) {
        dst[j++] = ox + dx * data[k]! - dz * data[k + 2]!
        dst[j++] = data[k + 1]!
        dst[j++] = oz + dz * data[k]! + dx * data[k + 2]!
        dst[j++] = dx * data[k + 3]! - dz * data[k + 5]!
        dst[j++] = data[k + 4]!
        dst[j++] = dz * data[k + 3]! + dx * data[k + 5]!
        dst[j++] = data[k + 6]!
        dst[j++] = data[k + 7]!
      }
      this.count += count
    })
    if (!this.count) return
    if (!this.buffer || this.buffer.size < this.vertices.byteLength) {
      this.destroy()
      this.buffer = device.createBuffer({
        label: 'PLUNGE • swimmers',
        size: this.vertices.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
    }
    device.queue.writeBuffer(this.buffer, 0, this.vertices, 0, this.count * 8)
  }

  draw(pass: GPURenderPassEncoder) {
    if (!this.count || !this.buffer) return
    pass.setVertexBuffer(0, this.buffer)
    pass.draw(this.count)
  }

  destroy() {
    this.buffer?.destroy()
    this.buffer = undefined
  }
}
