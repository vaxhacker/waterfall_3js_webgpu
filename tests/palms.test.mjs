import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { globalsLength, m, setup } from './gpu-commands.mjs'

const palms = m.sceneProps.find((p) => p.id === 'palms')
const scene = m.preset(m.presets.findIndex((p) => p.name === 'Palm Spring'))
const keys = Object.keys(m.defaults).filter((k) => /^palm[A-Z]/.test(k) && typeof m.defaults[k] === 'number' && k !== 'palmRoots')

test('a palm keeps its shape over the whole range of its settings', {
  skip: !process.env.CASCADE_DAWN, timeout: 120000,
}, async () => {
  const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
  const { GPUBufferUsage: B, GPUMapMode } = globals
  const gpu = create([])
  globalThis.keptGpu = gpu // Dawn ends the process when this object is collected.
  const adapter = await gpu.requestAdapter()
  const device = await adapter.requestDevice()
  const { renderer, device: audit, rig, sim, output, maps } = setup(scene)
  try {
    const module = device.createShaderModule({
      code: renderer.p.prop(palms).vertex.module.code + `
        @group(0) @binding(22) var<storage,read_write> points:array<vec4f>;
        @compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) id:vec3u) {
          if(id.x<arrayLength(&points)){let v=palmPoint(id.x,id.y);points[id.x]=vec4f(v.p-g.roots[id.y].xyz,length(v.n));}
        }`,
    })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'inspect' } })
    const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
    const [low, high] = [1, 2].map((n) => Object.fromEntries(keys.map((k) => [k, m.controls[k][n]])))
    const cases = [{}, low, high, { ...high, palmFronds: 4 }, ...keys.flatMap((k) => [{ [k]: low[k] }, { [k]: high[k] }])]
    for (const patch of cases) {
      const s = { ...scene, ...patch }
      audit.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      device.queue.writeBuffer(uniform, 0, audit.log.uniforms.find((data) => data.length === globalsLength))
      const count = palms.geometry.vertices(s), size = 16 * count
      const points = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: uniform } }, { binding: 22, resource: { buffer: points } }],
      }))
      pass.dispatchWorkgroups(Math.ceil(count / 64))
      pass.end()
      cmd.copyBufferToBuffer(points, 0, read, 0, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const v = new Float32Array(read.getMappedRange())
      const reach = s.palmHeight * (4.5 * (1.3 + Math.abs(s.palmLean)) + 2.5 * s.palmReach + 3 * s.palmDroop) + 1.2 * s.palmWidth
      let top = 0
      for (let i = 0; i < v.length; i += 4) {
        assert.ok(Math.hypot(v[i], v[i + 1], v[i + 2]) < reach, `${JSON.stringify(patch)} vertex ${i / 4}`)
        assert.ok(v[i + 3] > .5 && v[i + 3] < 1.5, 'a normal has a direction')
        if (i >= 4 * 1152) top = Math.max(top, v[i + 1]) // past the trunk
      }
      assert.ok(top > 2.8 * s.palmHeight, 'the crown stands on its trunk')
      points.destroy()
      read.destroy()
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    device.destroy()
  }
})
