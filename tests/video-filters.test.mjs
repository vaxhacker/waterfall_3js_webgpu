import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { m } from './gpu-commands.mjs'

test('the ten display formats survive a scene file and share one variable strength', () => {
  assert.deepEqual(m.filters, [
    'None',
    'JPEG',
    'GIF',
    'Interlaced',
    'BBS ANSI',
    'CRT',
    'Game Boy',
    'VHS',
    'Halftone',
    'DOS',
    'VGA',
  ])
  const camera = new m.CameraRig()
  const sim = new m.Simulation()
  for (const filter of m.filters) {
    const s = { ...m.defaults, filter, filterMix: 0.35, pixel: 17 }
    const raw = m.sceneJSON(s, camera, sim, 0)
    const { settings } = m.restoreScene(raw, camera, sim)
    assert.deepEqual([settings.filter, settings.filterMix, settings.pixel], [filter, 0.35, 17])
  }
})

// Use the actual fragment functions on a deterministic colour chart. Feed
// the same pixels at two times, two block sizes and three mix amounts.
if (process.env.CASCADE_DAWN)
  test('GPU video formats preserve bypass, palettes, temporal fields and continuous mixes', async () => {
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const { GPUBufferUsage: B, GPUMapMode: M } = globals
    const gpu = create([])
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const filters = await readFile('src/gpu/video-filters.wgsl', 'utf8')
    const count = 64 * 32
    const depth = 5
    const size = count * m.filters.length * depth * 16
    const result = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    try {
      const code = `
    const PI=3.14159265;
    struct Profile {filterFx:vec4f,game:vec4f,signal:vec4f,eye:vec4f,screen:vec4f}
    var<private> g:Profile;
    fn sat(n:f32)->f32{return clamp(n,0.,1.);}
    fn satColor(c:vec3f)->vec3f{return clamp(c,vec3f(0.),vec3f(1.));}
    fn luma(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
    fn noise(q:vec2f)->f32{return fract(dot(q,vec2f(.5903,.7317)));}
    fn sampleHDR(uv:vec2f)->vec3f{
      return vec3f(fract(uv.x*3.1),uv.y,.5+.48*sin(109.*uv.y+uv.x*54.));
    }
    ${filters}
    @group(0) @binding(0) var<storage,read_write> bufferOut:array<vec4f>;
    @compute @workgroup_size(8,8)
    fn test(@builtin(global_invocation_id) id:vec3u){
      let k=id.z%5u;
      let format=id.z/5u;
      g.screen=vec4f(1280.,720.,0.,0.);
      g.eye.w=select(0.,.054,k==4u);
      g.game.x=240.;
      g.filterFx=vec4f(f32(format),array<f32,5>(0.,1.,.35,1.,1.)[k],select(4.,11.,k==3u),0.);
      let p=floor((vec2f(id.xy)+.5)*g.screen.xy/vec2f(64.,32.))+.5;
      let chart=sampleHDR(p/g.screen.xy);
      bufferOut[(id.z*32u+id.y)*64u+id.x]=vec4f(displayFormat(chart,p),1.);
    }`
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code }), entryPoint: 'test' },
      })
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: result } }],
        }),
      )
      pass.dispatchWorkgroups(8, 4, m.filters.length * depth)
      pass.end()
      encoder.copyBufferToBuffer(result, 0, read, 0, size)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(M.READ)
      const data = new Float32Array(read.getMappedRange())
      const plane = (mode, k) => {
        const at = count * 4 * (mode * depth + k)
        return data.subarray(at, at + count * 4)
      }
      const base = plane(0, 0)
      const caps = { 'Game Boy': 4, DOS: 16, VGA: 256, GIF: 256, 'BBS ANSI': 16 }
      for (const [i, format] of m.filters.entries()) {
        const full = plane(i, 1)
        const blend = plane(i, 2)
        const resized = plane(i, 3)
        const later = plane(i, 4)
        const palette = new Set()
        assert.deepEqual(base, plane(i, 0))
        let changed = 0,
          dial = 0,
          moved = 0
        for (let j = 0; j < full.length; j++) {
          const x = full[j]
          assert.ok(Number.isFinite(x) && x >= 0 && x <= 1)
          assert.ok(Math.abs(x * 0.35 + base[j] * 0.65 - blend[j]) < 0.00001)
          changed += Math.abs(base[j] - x) > 0.01
          dial += Math.abs(resized[j] - x) > 0.01
          moved += Math.abs(later[j] - x) > 0.01
          if (j % 4 === 0) palette.add([x, full[j + 1], full[j + 2]].map((v) => Math.round(v * 255)).join())
        }
        if (!i) {
          assert.equal(changed + dial + moved, 0)
          continue
        }
        assert.ok(changed > count * 0.2, format + ' invisible')
        assert.ok(dial > count * 0.1, format + ' cell size has no effect')
        assert.equal(moved > 0, ['Interlaced', 'VHS'].includes(format), format)
        if (caps[format])
          assert.ok(palette.size >= 4 && palette.size <= caps[format], format + ' ' + palette.size)
      }
    } finally {
      read.destroy()
      result.destroy()
      device.destroy()
    }
  })
