import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'

const gathers = Array.from({ length: 21 }, (_, i) => i / 20)

test('Gather only ever moves the foot of a side stream inward', () => {
  for (const flare of [0.4, 1, 1.4, 1.8, 2.5]) {
    for (const strength of [0.25, 0.68, 1]) {
      let last = Infinity
      for (const gather of gathers) {
        const foot = (1 - strength * gather) * (1 + strength * (m.besideScale(flare, gather, strength) - 1))
        assert.ok(foot <= last + 1e-9, `flare ${flare}, strength ${strength}, gather ${gather}: ${last} to ${foot}`)
        last = foot
      }
    }
    assert.equal(m.besideScale(flare, 0, 1), 1, 'by itself a stream falls straight down')
  }
})

// The shaders have their own copies of these paths. Run them, so that they
// cannot drift away from the model that decides where the water lands.
if (process.env.CASCADE_DAWN)
  test('the side streams that are drawn fall straight, land where they push the pool and keep plants away', async () => {
    // [strength, flare, waist, focus], [bend, bow, wave, gather]
    const cases = [
      ...[[2, 0.5], [0.6, 1.6], [1.8, 1.32]].map(([flare, waist]) => ({ shape: [1, flare, waist, 0.5], path: [0, 0, 0, 0] })),
      { shape: [1, 1, 1, 0.5], path: [1.2, 0, 0, 0] },
      { shape: [1, 1, 1, 0.5], path: [0, 0, 1.2, 0] },
      ...[1.4, 1.8, 2.5].flatMap(flare => gathers.map(gather => ({ shape: [1, flare, 1, 0.5], path: [0, 0, 0, gather] }))),
    ]
    const slots = 5, steps = 17, columns = slots * steps
    const code = await withParts(`
      struct G{fallShape:vec4f,fallRibbons:vec4f,fallPath:vec4f,jetFlight:vec4f,channel:vec4f,style:vec4f,cascade:vec4f,
        fluid:vec4f,pattern:vec4f,impactAxis:vec4f,ice:vec4f,impactSpan:vec4f,plunging:vec4f,entrain:vec4f}
      var<private> g:G;
      const PI=3.14159265;
      const BRINK=vec3f(-.72,6.48,-3.26);
      fn sat(x:f32)->f32{return clamp(x,0.,1.);}
      fn openWater()->f32{return 1.;}
      fn photoSheet()->bool{return true;}
      fn sillZ(x:f32,z:f32)->f32{return BRINK.z;}
      @group(0) @binding(0) var<storage,read> cases:array<array<vec4f,2>>;
      @group(0) @binding(1) var<storage,read_write> result:array<vec4f>;
      @compute @workgroup_size(1)
      fn trace(@builtin(global_invocation_id) id:vec3u){
        g.fallShape=cases[id.y][0];
        g.fallPath=cases[id.y][1];
        g.fallRibbons=vec4f(1.,0.,0.,0.);
        g.cascade=vec4f(1.);
        g.fluid=vec4f(10.5);
        g.impactAxis=vec4f(1.,0.,.3,1.);
        g.impactSpan=vec4f(2.,0.,0.,0.);
        g.entrain=vec4f(1.);
        let s=stream(id.x/17u);
        let t=f32(id.x%17u)/16.;
        let start=vec3f(s.x+.19*t*t,s.z*(1.-t*t),s.w+2.23*t);
        let p=sculptFall(start,s,0.,t,s.y);
        // The pressure on the pool at the foot of this stream, and to the side of it.
        let radius=landingRadius(1.,0.,g.impactSpan);
        let jets=vec4f(1.,g.fallShape.x,g.fallShape.y,g.fallPath.w);
        let foot=vec2f(p.x-BRINK.x-.19,(s.w-BRINK.z)/.3);
        var land=array<vec4f,3>(vec4f(0.),vec4f(0.),vec4f(0.));
        let under=sidePressure(foot/vec2f(radius,1.),radius,g.impactAxis,jets,0.,land).x;
        let beside=sidePressure((foot+vec2f(sign(foot.x)*.8,0.))/vec2f(radius,1.),radius,g.impactAxis,jets,0.,land).x;
        result[id.y*${columns}u+id.x]=vec4f(p.x-.19*t*t,under,beside,clearOfFalls(start));
      }`, '../src/renderer/water/falls/falls.wgsl', '../src/renderer/water/pool/landing.wgsl', '../src/renderer/core/scene.wgsl')
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: M } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const size = cases.length * columns * 16
    const input = device.createBuffer({ size: cases.length * 32, usage: B.STORAGE | B.COPY_DST })
    const out = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
    try {
      device.queue.writeBuffer(input, 0, new Float32Array(cases.flatMap(c => [...c.shape, ...c.path])))
      const module = device.createShaderModule({ code })
      const errors = (await module.getCompilationInfo()).messages.filter(e => e.type === 'error').map(e => e.message)
      assert.deepEqual(errors, [])
      const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'trace' } })
      const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [input, out].map((buffer, binding) => ({ binding, resource: { buffer } })),
      }))
      pass.dispatchWorkgroups(columns, cases.length)
      pass.end()
      encoder.copyBufferToBuffer(out, 0, read, 0, size)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(M.READ)
      const data = new Float32Array(read.getMappedRange())
      const at = (row, slot, step) => data.slice(4 * (row * columns + slot * steps + step)).slice(0, 4)
      for (const [row, { shape, path }] of cases.entries()) {
        const [strength, flare] = shape, gather = path[3]
        for (let slot = 1; slot < slots; slot++) {
          const spring = at(row, slot, 0)[0], [foot, under, beside, plants] = at(row, slot, steps - 1)
          const name = `case ${row}, stream ${slot}`
          assert.equal(plants, 0, `${name}: plants stand in the water`)
          if (!gather) {
            const away = Array.from({ length: steps }, (_, k) => Math.abs(at(row, slot, k)[0] - spring))
            const swing = Math.max(Math.abs(path[0]), Math.abs(path[2])) * (slot === 4 ? 0.17 : 1)
            assert.ok(Math.max(...away) <= swing + 1e-3, `${name} leaves the line below its spring by ${Math.max(...away)}`)
          }
          const own = (spring + 0.72) * (1 + strength * (m.besideScale(flare, gather, strength) - 1))
          assert.ok(Math.abs(foot + 0.72 - own) < 1e-3, `${name} lands at ${foot + 0.72} and not at ${own}`)
          if (gather < 0.3) assert.ok(under > 0.2 && under > 1.5 * beside, `${name} presses beside its foot, ${under} and ${beside}`)
        }
      }
    } finally {
      if (read.mapState === 'mapped') read.unmap()
      for (const buffer of [input, out, read]) buffer.destroy()
      device.destroy()
    }
  })
