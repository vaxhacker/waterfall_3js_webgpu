import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

const slots = ['Reflection', 'Pool', 'Mist', 'Wave normals', 'Caustics'] as const
type Pass = (typeof slots)[number]
const count = 2 + 2 * slots.length

// Sample graphics passes asynchronously. Reuse the same readback on
// monitored frames and for the less frequent pacing samples.
export class RenderTimer {
  private readonly query: GPUQuerySet
  private readonly resolve: GPUBuffer
  private readonly read: GPUBuffer
  busy = false
  private stopped = false
  constructor(device: GPUDevice) {
    const buffers = allocateTogether(group => ({
      query: group.add(device.createQuerySet({ type: 'timestamp', count })),
      resolve: group.add(
        device.createBuffer({
          label: 'Pass timestamps',
          size: count * 8,
          usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
        }),
      ),
      read: group.add(
        device.createBuffer({
          label: 'Timestamp readback',
          size: count * 8,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        }),
      ),
    }))
    this.query = buffers.query
    this.resolve = buffers.resolve
    this.read = buffers.read
  }
  passes: Partial<Record<Pass, number>> = {}
  private active = new Map<Pass, [number, number]>()
  begin() {
    this.active.clear()
  }
  pass(name: Pass, first = false) {
    const end = 3 + slots.indexOf(name) * 2
    const start = first ? 0 : end - 1
    this.active.set(name, [start, end])
    return {
      timestampWrites: { querySet: this.query, beginningOfPassWriteIndex: start, endOfPassWriteIndex: end },
    }
  }
  start() {
    return { timestampWrites: { querySet: this.query, beginningOfPassWriteIndex: 0 } }
  }
  end() {
    return { timestampWrites: { querySet: this.query, endOfPassWriteIndex: 1 } }
  }
  encode(cmd: GPUCommandEncoder) {
    cmd.resolveQuerySet(this.query, 0, count, this.resolve, 0)
    cmd.copyBufferToBuffer(this.resolve, 0, this.read, 0, count * 8)
  }
  async measure(callback: (milliseconds: number) => void) {
    this.busy = true
    try {
      await this.read.mapAsync(GPUMapMode.READ)
      if (this.stopped) return
      const values = new BigUint64Array(this.read.getMappedRange())
      const passes: Partial<Record<Pass, number>> = {}
      for (const [name, [start, end]] of this.active) {
        const ms = Number(values[end]! - values[start]!) / 1e6
        if (ms >= 0) passes[name] = ms
      }
      this.passes = passes
      const duration = Number(values[1]! - values[0]!) / 1e6
      if (duration > 0 && Number.isFinite(duration)) callback(duration)
    } catch {
      /* A device change can cancel an in-flight read. */
    } finally {
      if (this.read.mapState === 'mapped') this.read.unmap()
      this.busy = false
    }
  }
  dispose() {
    this.stopped = true
    this.read.destroy()
    this.resolve.destroy()
    this.query.destroy()
  }
}
