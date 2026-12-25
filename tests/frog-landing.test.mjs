import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { globalsLength, globalSpan } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

// Optional native WebGPU check. Measure the production shader at one
// millimetre intervals along a radius, including both signed landing sites.
if (process.env.CASCADE_DAWN)
  test('frog landing raises a finite, balanced wave in the shared pool and float sampler', async (t) => {
    const { gpu, globals } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    try {
      device.pushErrorScope('validation')
      const base = readFileSync('src/gpu/common.wgsl', 'utf8')
      const waterline = readFileSync('src/gpu/waterline.wgsl', 'utf8')
      const module = device.createShaderModule({
        code: [
          base.match(/struct Globals \{[\s\S]*?\n\}/)[0],
          base.match(/fn hash\([\s\S]*?\n\}/)[0],
          // Only the fine wrinkles of the pool read the grain texture, and a landing has none.
          'fn noise(p:vec2f)->f32 {return .5;}',
          '@group(0) @binding(0) var<uniform> g:Globals;',
          waterline.slice(waterline.indexOf('fn frogLanding'), waterline.indexOf('fn pondHue')),
          waterline.slice(waterline.indexOf('fn frogLength')),
          `@group(0) @binding(1) var<storage,read_write> samples:array<vec4f>;
      @compute @workgroup_size(64) fn measure(@builtin(global_invocation_id) id:vec3u){
        let p=vec2f(.001*f32(id.x),g.eye.x);
        samples[id.x]=vec4f(impactWakes(p,0.),0.);
      }`,
        ].join('\n'),
      })
      assert.deepEqual(
        (await module.getCompilationInfo()).messages.filter((m) => m.type === 'error').map((m) => m.message),
        [],
      )
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'measure' },
      })
      const U = globals.GPUBufferUsage
      const data = new Float32Array(globalsLength)
      const size = 2048 * 16
      const uniform = device.createBuffer({
        size: data.byteLength,
        usage: U.UNIFORM | U.COPY_DST,
      })
      const result = device.createBuffer({
        size,
        usage: U.STORAGE | U.COPY_SRC,
      })
      const read = device.createBuffer({
        size,
        usage: U.MAP_READ | U.COPY_DST,
      })
      const bind = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [uniform, result].map((buffer, binding) => ({
          binding,
          resource: { buffer },
        })),
      })
      const set = (field, values, index = 0) => globalSpan(data, field).set(values, index)
      set('physics', [9.81])
      set('pool', [24])
      set('wakeSize', [1, 1, 1, 1])
      set('pondSites', [0, 3, 0.32, 0.234])
      set('pondSites', [0, 5, 0.28, 0.452], 24)
      async function radial(
        age,
        { side = 1, pad = true, grid = 256, length = 0.24, frogs = 1, z = side > 0 ? 3 : 5 } = {},
      ) {
        set('eye', [z])
        set('detail', [grid])
        set('pondLife', [pad ? 8 : 0, 0, frogs])
        set('pondFrog', [length])
        set('pondLeaps', [0, 0, 0, side * Math.max(0, 1 - age / 1.08)])
        device.queue.writeBuffer(uniform, 0, data)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, bind)
        pass.dispatchWorkgroups(32)
        pass.end()
        cmd.copyBufferToBuffer(result, 0, read, 0, size)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(globals.GPUMapMode.READ)
        const a = new Float32Array(read.getMappedRange()).slice()
        read.unmap()
        assert.ok(a.every(Number.isFinite))
        let low = 0,
          high = 0,
          error = 0,
          total = 0,
          energy = 0,
          peak = 0
        // Weight each sample by radius for the area integral.
        for (let i = 0; i < a.length; i += 4) {
          low = Math.min(low, a[i])
          if (a[i] > high) {
            high = a[i]
            peak = i / 4000
          }
          assert.equal(Math.abs(a[i + 2]), 0)
          total += a[i] * i
          energy += Math.abs(a[i]) * i
          if (i && i + 4 < a.length) error = Math.max(error, Math.abs(a[i + 1] - 500 * (a[i + 4] - a[i - 4])))
        }
        if (energy > 0) assert.ok(Math.abs(total) / energy < 0.0001, 'unbalanced radial displacement')
        assert.ok(error < 0.00015, 'height and analytic normal disagree')
        return { high, low, peak, error }
      }
      const early = await radial(0.085)
      const late = await radial(0.36)
      assert.ok(early.low < -0.002 && early.high > 0.0005 && late.high > 0 && late.peak > early.peak)
      assert.deepEqual(await radial(0.085, { side: -1 }), early)
      for (const profile of [
        await radial(0),
        await radial(1.08),
        await radial(0.085, { frogs: 0 }),
        await radial(0.085, { z: 5 }),
      ])
        assert.equal(profile.high - profile.low, 0)
      assert.ok((await radial(0.085, { pad: false })).low < early.low)
      assert.ok((await radial(0.085, { length: 0.05 })).low > early.low)
      const coarse = await radial(0.085, { grid: 96 })
      assert.ok(coarse.low < 0 && coarse.peak > early.peak)
      t.diagnostic(JSON.stringify({ early, late, coarse }))
      assert.equal(await device.popErrorScope(), null)
    } finally {
      device.destroy()
    }
  })
