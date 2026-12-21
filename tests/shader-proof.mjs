import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

// Each work item writes one RGBA-sized record to group 0, binding 0.
// Keep this small enough to use the same harness for CPU/GPU agreement
// and tests of analytic filtering as a pixel grows in world space.
export async function shaderProof(binding, code, count, rows) {
  const { create, globals } = createRequire(import.meta.url)(resolve(binding))
  const { GPUBufferUsage: B, GPUMapMode: M } = globals
  const gpu = create([])
  const adapter = await gpu.requestAdapter()
  const device = await adapter.requestDevice()
  try {
    const module = device.createShaderModule({ code })
    assert.deepEqual(
      (await module.getCompilationInfo()).messages.filter((x) => x.type === 'error').map((x) => x.message),
      [],
    )
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module, entryPoint: 'proof' },
    })
    const size = count * rows * 16
    const buffer = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer } }],
    })
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(count / 32), rows)
    pass.end()
    encoder.copyBufferToBuffer(buffer, 0, read, 0, size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(M.READ)
    const values = new Float32Array(read.getMappedRange()).slice()
    read.unmap()
    buffer.destroy()
    read.destroy()
    return values
  } finally {
    device.destroy()
  }
}
