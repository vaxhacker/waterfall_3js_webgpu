import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, globalSpan, globalsLength, m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

test('pines preserve bark and snow under foliage tint and keep their outline up close', {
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
        struct Samples { bark:vec4f, needles:vec4f, snow:vec4f, points:array<vec4f> }
        @group(0) @binding(22) var<storage,read_write> samples:Samples;
        @compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) id:vec3u) {
          if(id.x >= arrayLength(&samples.points)) { return; }
          let v = pinePoint(id.x, 0u);
          let seed = v.colorSeed.y;
          samples.points[id.x] = vec4f(v.p, seed);
          if(id.x == 0u) {
            samples.bark = vec4f(pineTint(vec3f(.125, .0625, .03125), seed, 0.), 1.);
          }
          if(id.x == 396u) {
            samples.needles = vec4f(pineTint(vec3f(.125), seed, 0.), 1.);
            samples.snow = vec4f(pineTint(vec3f(1.), seed, 1.), 1.);
          }
        }`,
    })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'inspect' } })
    const data = new Float32Array(globalsLength)
    globalSpan(data, 'season')[0] = 1
    globalSpan(data, 'plantGrade').set([0, 1, 0, 1])
    // Two palms occupy sites 0 and 1. Pine seed 3 starts the grove at site 5.
    const root = [2, 1, -3]
    globalSpan(data, 'roots').set(root, 5 * 4)
    globalSpan(data, 'needles').set([1, 0, 3, 2])
    const uniform = device.createBuffer({ size: data.byteLength, usage: B.UNIFORM | B.COPY_DST })
    // firstVertex selects the finer mesh. Both the boughs and their sprays double in size.
    const near = 16384, trunk = 384, vertices = near + 2 * pine.geometry.vertices - trunk
    const size = (3 + vertices) * 16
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
      pass.dispatchWorkgroups(Math.ceil(vertices / 64))
      pass.end()
      cmd.copyBufferToBuffer(storage, 0, read, 0, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const samples = new Float32Array(read.getMappedRange())
      assert.deepEqual([...samples.subarray(0, 3)], [.125, .0625, .03125], 'bark stays brown')
      assert.ok(samples[5] > .3 && samples[4] < .01 && samples[6] < .01, 'needles take green tint')
      assert.deepEqual([...samples.subarray(8, 11)], [1, 1, 1], 'snow stays white')
      const points = samples.subarray(12)
      const at = i => points.subarray(4 * i, 4 * i + 4)
      for (let i = 0; i < count * 16; i++) {
        const far = trunk + 3 * i, close = near + trunk + 6 * i
        if (i % 16 < 4) {
          assert.equal(at(far)[3], -2, 'the exposed branch is wood')
          if (i % 16 === 0) {
            const [x, y, z] = at(close + 5)
            assert.equal(x, root[0])
            assert.equal(z, root[2])
            assert.ok(y >= root[1] + 5 * skirt && y <= root[1] + 5)
            assert.deepEqual(at(close + 1), at(close + 12), 'wood meets at the elbow')
            assert.deepEqual(at(close + 10), at(close + 23))
            assert.deepEqual(at(far + 1), at(close + 1))
            assert.deepEqual(at(far + 2), at(close + 10))
          }
          continue
        }
        const tip = at(far + 2)
        assert.ok(tip.every(Number.isFinite) && tip[3] >= 0)
        assert.deepEqual(at(close), at(far))
        assert.deepEqual(at(close + 4), at(far + 1))
        assert.deepEqual(at(close + 2), tip)
        assert.deepEqual(at(close + 5), tip)
        assert.deepEqual(at(close + 1), at(close + 3), 'the fold has no seam')
      }
      if (count < 84) assert.equal(at(trunk + count * 48)[3], -1, 'no extra bough')
      read.unmap()
    }
  } finally {
    device.destroy()
  }
})
