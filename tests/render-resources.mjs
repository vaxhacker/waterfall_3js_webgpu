// All resource ownership observations stay inside the paired native test.
// A buffer that was created and forgotten still counts as live even if JS
// has collected its wrapper. The ledger holds names, never the wrappers.
export function observeDevice(device) {
  let owner
  const bindings = new WeakMap()
  for (const method of ['createBuffer', 'createTexture', 'createQuerySet']) {
    const make = device[method].bind(device)
    device[method] = spec => {
      const copy =
        method === 'createBuffer' &&
        (spec.label === 'Water light geometry' ||
          spec.label === 'Reprojected pool reflections' ||
          spec.label === 'Water on the rock')
      const resource = make(copy ? { ...spec, usage: spec.usage | GPUBufferUsage.COPY_SRC } : spec)
      if (owner) {
        const { live } = owner
        const player = owner
        if (spec.label === 'Local scene radiance and inverse distance') player.cube = resource
        const entry = { name: spec.label || method, type: method }
        live.add(entry)
        owner.created++
        owner.peak = Math.max(owner.peak, live.size)
        const destroy = resource.destroy.bind(resource)
        resource.destroy = () => {
          if (player.cube === resource) delete player.cube
          live.delete(entry)
          destroy()
        }
      }
      return resource
    }
  }
  const write = device.queue.writeBuffer.bind(device.queue)
  device.queue.writeBuffer = (...args) => {
    const [buffer, offset, data, from = 0, size] = args
    const view = bindings.get(buffer)
    if (view !== undefined && owner) {
      const values = data.subarray(from, size === undefined ? undefined : from + size)
      owner.cameras.push({
        view,
        offset,
        data: Buffer.from(new Uint8Array(values.buffer, values.byteOffset, values.byteLength)),
      })
    }
    return write(...args)
  }
  return {
    watch(renderer) {
      for (const [view, buffer] of renderer.uniforms.entries()) bindings.set(buffer, view)
    },
    run(player, work) {
      owner = player
      try {
        return work()
      } finally {
        owner = undefined
      }
    },
  }
}
