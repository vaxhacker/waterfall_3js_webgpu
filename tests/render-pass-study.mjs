// Native Dawn only. Keep queries and readbacks off the production path.
// Place both timestamps at pass boundaries so there is no extra submit
// between commands. Resolve after the full frame has finished.
export function frameStudy(device) {
  const query = device.createQuerySet({ type: 'timestamp', count: 256 })
  const B = GPUBufferUsage
  const result = device.createBuffer({ size: 2048, usage: B.QUERY_RESOLVE | B.COPY_SRC })
  const staging = device.createBuffer({ size: 2048, usage: B.MAP_READ | B.COPY_DST })
  const passes = []
  const pipelines = new WeakMap()
  for (const method of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync']) {
    const make = device[method].bind(device)
    device[method] = (spec) => {
      const pipeline = make(spec)
      const key = spec.fragment?.entryPoint ?? spec.vertex?.entryPoint ?? spec.compute.entryPoint
      if (pipeline.then) pipeline.then((p) => pipelines.set(p, key), () => {})
      else pipelines.set(pipeline, key)
      return pipeline
    }
  }
  const encode = device.createCommandEncoder.bind(device)
  device.createCommandEncoder = (opts) => {
    const cmd = encode(opts)
    for (const method of ['beginComputePass', 'beginRenderPass']) {
      const begin = cmd[method].bind(cmd)
      cmd[method] = (spec = {}) => {
        const i = passes.length * 2
        if (i >= query.count) throw Error('Too many passes for the test timestamp pool')
        const timestampWrites = { querySet: query, beginningOfPassWriteIndex: i, endOfPassWriteIndex: i + 1 }
        const pass = begin({ ...spec, timestampWrites })
        const names = new Set()
        passes.push(names)
        const set = pass.setPipeline.bind(pass)
        pass.setPipeline = (pipeline) => {
          names.add(pipelines.get(pipeline))
          set(pipeline)
        }
        return pass
      }
    }
    return cmd
  }
  return {
    begin() { passes.length = 0 },
    async read() {
      const cmd = encode()
      const bytes = passes.length * 16
      cmd.resolveQuerySet(query, 0, passes.length * 2, result, 0)
      cmd.copyBufferToBuffer(result, 0, staging, 0, bytes)
      device.queue.submit([cmd.finish()])
      await staging.mapAsync(GPUMapMode.READ)
      const t = new BigUint64Array(staging.getMappedRange())
      const sample = { frame: Number(t[passes.length * 2 - 1] - t[0]) / 1e6 }
      for (const [i, names] of passes.entries()) {
        const key = [...names].join('+')
        sample[key] = (sample[key] ?? 0) + Number(t[i * 2 + 1] - t[i * 2]) / 1e6
      }
      staging.unmap()
      return sample
    },
    destroy() {
      staging.destroy()
      result.destroy()
      query.destroy()
    },
  }
}

export function medianTimes(samples) {
  const keys = new Set(samples.flatMap(Object.keys))
  return Object.fromEntries([...keys].map((key) => {
    const times = samples.map((sample) => sample[key] ?? 0).sort((a, b) => a - b)
    const middle = times.length >> 1
    const median = times.length % 2 ? times[middle] : (times[middle] + times[middle - 1]) / 2
    return [key, +median.toFixed(2)]
  }))
}
