// Sample graphics passes asynchronously. Reuse the same readback on
// monitored frames and for the less frequent pacing samples.
export class RenderTimer {
  private readonly query: GPUQuerySet
  private readonly resolve: GPUBuffer
  private readonly read: GPUBuffer
  busy = false
  private stopped = false
  constructor(device: GPUDevice) {
    this.query = device.createQuerySet({ type: 'timestamp', count: 2 })
    this.resolve = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
    })
    this.read = device.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
  }
  start() {
    return { timestampWrites: { querySet: this.query, beginningOfPassWriteIndex: 0 } }
  }
  end() {
    return { timestampWrites: { querySet: this.query, endOfPassWriteIndex: 1 } }
  }
  encode(cmd: GPUCommandEncoder) {
    cmd.resolveQuerySet(this.query, 0, 2, this.resolve, 0)
    cmd.copyBufferToBuffer(this.resolve, 0, this.read, 0, 16)
  }
  async measure(callback: (milliseconds: number) => void) {
    this.busy = true
    try {
      await this.read.mapAsync(GPUMapMode.READ)
      if (this.stopped) return
      const values = new BigUint64Array(this.read.getMappedRange())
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
