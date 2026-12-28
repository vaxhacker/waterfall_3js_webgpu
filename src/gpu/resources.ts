interface Resource {
  destroy(): void
}

/** Track a set of allocations while assembling a scene. If setup throws,
 * release even the resources that never made it into the finished object. */
export class ResourceGroup {
  private readonly resources: Resource[] = []

  add<T extends Resource>(resource: T): T {
    this.resources.push(resource)
    return resource
  }

  /** Register the buffer before the write. A synchronous upload failure
   * must release this buffer as well as any earlier parts of the mesh. */
  upload(device: GPUDevice, label: string, data: GPUAllowSharedBufferSource, usage: GPUBufferUsageFlags) {
    const buffer = this.add(
      device.createBuffer({
        label,
        // A part with no triangles can still occupy a vertex or index slot.
        size: Math.max(4, data.byteLength),
        usage: usage | GPUBufferUsage.COPY_DST,
      }),
    )
    device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }

  destroy() {
    for (const resource of this.resources.reverse()) resource.destroy()
    this.resources.length = 0
  }
}

/** Hand ownership to the caller only after every allocation succeeds. */
export function allocateTogether<T>(create: (group: ResourceGroup) => T): T {
  const group = new ResourceGroup()
  try {
    return create(group)
  } catch (error) {
    group.destroy()
    throw error
  }
}
