import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalSpan, globalsLength, m, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

// Evaluate the same positions as floraVS, before roots, wind and world warp.
// Include the seam twice and the two poles. All mesh densities sample these rows.
if (process.env.CASCADE_DAWN) test('SHROOMZ surfaces close, stay grounded and respond to relief controls', async () => {
  const { gpu, globals: { GPUBufferUsage: B, GPUMapMode } } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const { renderer, output, rig, sim, maps, s } = setup({ fungi: 80, tendrils: 0, mushroom: 'Morel' })
  try {
    // The shader's numeric IDs are stable across saved scenes.
    const species = ['Prism', 'Cubensis', 'Liberty cap', 'Fly agaric', 'Chanterelle', 'Inkcap', 'Amethyst', 'Mixed grove', 'Morel']
    const around = 48, rows = 120, kinds = species.length
    const width = around + 1, height = rows + 1
    const bytes = kinds * width * height * 16
    sim.time = 4.37
    renderer.render(output, rig, sim, s, 0)
    const code = renderer.p.prop(m.mushroomProp).vertex.module.code
    const module = device.createShaderModule({ code: `${code}
      @group(0) @binding(22) var<storage,read_write> surface: array<vec4f>;
      @compute @workgroup_size(8,8) fn measureMushroom(@builtin(global_invocation_id) id:vec3u) {
        if(id.x>${around}u||id.y>${rows}u){return;}
        let uv=vec2f(id.xy)/vec2f(${around}.,${rows}.);
        // Instance 7 is one of the shortest on the bank. Number 14 is the
        // central example in Inspect. Neither has a cluster offset.
        let seed=13.71*select(14.,7.,g.alien.y==.25)+.7;
        let r=hash(seed);
        let scale=(.52+.84*r)*g.alien.y;
        let sample=mushroomSample(uv,select(id.z,species(r),id.z==7u),r,seed,scale);
        surface[(id.z*${height}u+id.y)*${width}u+id.x]=vec4f(sample.point,length(sample.direction));
      }` })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'measureMushroom' } })
    const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
    const out = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
      { binding: 0, resource: { buffer: uniform } }, { binding: 22, resource: { buffer: out } },
    ] })
    const point = (data, k, y, x = 0) => {
      const start = ((height * k + y) * width + x) * 4
      return data.subarray(start, start + 3)
    }
    const measure = async (detail, patch) => {
      renderer.render(output, rig, sim, { ...s, mushroom: 'Mixed grove', ...patch }, 0)
      const values = renderer.windowFrame.globals.slice(0, globalsLength)
      globalSpan(values, 'mycelium')[3] = detail
      device.queue.writeBuffer(uniform, 0, values)
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8), kinds)
      pass.end()
      cmd.copyBufferToBuffer(out, 0, read, 0, bytes)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const data = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      assert.ok(data.every(Number.isFinite))
      for (let i = 3; i < data.length; i += 4) assert.ok(Math.abs(data[i] - 1) < .001, 'unit normal')
      for (const [k, kind] of species.entries()) {
        for (let y = 0; y <= rows; y++) {
          assert.deepEqual(point(data, k, y), point(data, k, y, around), `${kind} seam at ${y}`)
        }
        for (let x = 0; x <= around; x++) {
          assert.equal(point(data, k, 0, x)[1], 0, `${kind} foot`)
          if (detail === 2) assert.deepEqual([...point(data, k, 0, x)], [0, 0, 0], 'closed foot in Inspect')
          const tip = point(data, k, rows, x)
          assert.ok(tip.every((v, i) => Math.abs(v - point(data, k, rows)[i]) < .00001), `${kind} tip`)
        }
      }
      return data
    }
    const clean = await measure(0, { gillCount: 8 })
    // Adjacent values once rounded to the same number of pits.
    const next = await measure(0, { gillCount: 9 })
    const fine = await measure(0, { gillCount: 72 })
    for (const changed of [next, fine]) {
      let displaced = 0
      for (let x = 0; x < around; x++) {
        const a = point(changed, 8, 84, x), b = point(clean, 8, 84, x)
        if (a.some((v, i) => Math.abs(v - b[i]) > .0001)) displaced++
      }
      assert.ok(displaced > 8, 'even one Ridges step reshapes the morel cap')
      assert.deepEqual(point(changed, 8, 23), point(clean, 8, 23), 'the foot stays still')
    }
    // planting.ts seats each root 68 mm below the sampled bank.
    const small = await measure(0, { fungusSize: .25, capWidth: .25, capHeight: .25, stemHeight: .35 })
    for (const [k, kind] of species.entries()) {
      assert.ok(point(small, k, rows)[1] > .068, `${kind} tip clears the soil at minimum size`)
    }
    for (const side of [-1, 1]) {
      const bent = {
        capWidth: 2.5, capHeight: 1.8, capWave: 2, capCurl: side * 100, capTilt: side * 35, capLobes: 100,
        stemWidth: 2.4, stemHeight: .35, stemFoot: 100, stemBend: side * 100, stemTwist: side * 100,
        shroomBreath: 100, shroomSway: 100, shroomTempo: 2, shroomSync: 50,
      }
      await measure(1, bent)
      await measure(2, { ...bent, capWidth: .25, capHeight: .25, stemHeight: 2.4 })
    }
  } finally {
    device.destroy()
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
