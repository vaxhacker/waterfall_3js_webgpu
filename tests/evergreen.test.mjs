import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, globalSpan, globalsLength, m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

test('pine sprays stay on the trunk and keep their tips as the camera approaches', {
  skip: !process.env.CASCADE_DAWN,
}, async () => {
  const pine = m.sceneProps.find(item => item.id === 'evergreen')
  const source = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now().prop(pine).vertex.module.code
  const { gpu, globals } = nativeGpu()
  const { GPUBufferUsage: B, GPUMapMode } = globals
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const module = device.createShaderModule({
      code: `${source}
        @group(0) @binding(22) var<storage,read_write> points:array<vec4f>;
        @compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) id:vec3u) {
          if(id.x >= arrayLength(&points)) { return; }
          let v = pinePoint(id.x, 0u);
          points[id.x] = vec4f(v.p, v.colorSeed.y);
        }`,
    })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'inspect' } })
    const data = new Float32Array(globalsLength)
    globalSpan(data, 'season')[0] = 1
    // Two palms occupy sites 0 and 1. Pine seed 3 starts the grove at site 5.
    const root = [2, 1, -3]
    globalSpan(data, 'roots').set(root, 5 * 4)
    globalSpan(data, 'needles').set([1, 0, 3, 2])
    const uniform = device.createBuffer({ size: data.byteLength, usage: B.UNIFORM | B.COPY_DST })
    // firstVertex selects the finer mesh. Only the sprays double in size.
    const near = 16384, trunk = 384, size = (near + 2 * pine.geometry.vertices - trunk) * 16
    const storage = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniform } }, { binding: 22, resource: { buffer: storage } }],
    })
    for (const [count, width, droop, skirt] of [[8, .2, 0, .75], [63, .91, .82, .13], [84, 2, 2, .02]]) {
      globalSpan(data, 'fir').set([5, width, droop, 0])
      globalSpan(data, 'cone').set([0, .5, count, skirt])
      device.queue.writeBuffer(uniform, 0, data)
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(Math.ceil(size / (16 * 64)))
      pass.end()
      cmd.copyBufferToBuffer(storage, 0, read, 0, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const points = new Float32Array(read.getMappedRange())
      const at = i => points.subarray(4 * i, 4 * i + 4)
      for (let i = 0; i < count * 16; i++) {
        const far = trunk + 3 * i, close = near + trunk + 6 * i
        const tip = at(far + 2)
        assert.ok(tip.every(Number.isFinite) && tip[3] >= 0)
        assert.deepEqual(at(close), at(far))
        assert.deepEqual(at(close + 4), at(far + 1))
        assert.deepEqual(at(close + 2), tip)
        assert.deepEqual(at(close + 5), tip)
        assert.deepEqual(at(close + 1), at(close + 3), 'the fold has no seam')
        if (i % 16 === 12 || i % 16 === 13) {
          const [x, y, z] = at(close + 1)
          assert.equal(x, root[0])
          assert.equal(z, root[2])
          assert.ok(y >= root[1] + 5 * skirt && y <= root[1] + 5)
        }
      }
      if (count < 84) assert.equal(at(trunk + count * 48)[3], -1, 'no extra bough')
      read.unmap()
    }
  } finally {
    device.destroy()
  }
})
