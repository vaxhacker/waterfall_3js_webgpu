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
