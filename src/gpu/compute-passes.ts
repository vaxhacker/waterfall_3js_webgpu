/** Compute pipelines that are built once, ahead of time or when a pass first asks for one. */
export class ComputePasses<Key> {
  private readonly built = new Map<Key, GPUComputePipeline>()
  private readonly coming = new Map<Key, Promise<void>>()
  constructor(
    private readonly device: GPUDevice,
    private readonly spec: (key: Key) => GPUComputePipelineDescriptor,
  ) {}
  take(key: Key) {
    const known = this.built.get(key) ?? this.device.createComputePipeline(this.spec(key))
    this.built.set(key, known)
    return known
  }
  /** Compile ahead of the first frame. That frame builds whatever is still missing. */
  warm(key: Key, inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
    if (this.built.has(key) || !this.device.createComputePipelineAsync) return
    const job =
      this.coming.get(key) ??
      inTurn(() => this.device.createComputePipelineAsync(this.spec(key)))
        .then(
          pipeline => {
            if (!this.built.has(key)) this.built.set(key, pipeline)
          },
          () => {},
        )
        .finally(() => this.coming.delete(key))
    this.coming.set(key, job)
    return job
  }
}
