import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

test('ribbon recipes stay editable and even spacing preserves the fall profile', () => {
  const start = m.preset(3)
  const options = Object.keys(m.ribbonRecipes.Even)
  assert.equal(options.length, 4)
  assert.deepEqual(m.dividerUniforms(m.designerDefaults), [0, 0, 0, 0])
  for (const [name, patch] of Object.entries(m.ribbonRecipes)) {
    const edited = m.validateSettings({ ...start, ...patch })
    for (const [key, value] of Object.entries(patch)) {
      assert.ok(m.controls[key], key)
      assert.equal(value, edited[key], name)
    }
    for (const key of [
      'waterfallShape',
      'flow',
      'liquid',
      'fallArch',
      'terrainSeed',
      'frameYaw',
      'framePitch',
    ]) {
      assert.equal(edited[key], start[key], key)
    }
    const even = { ...edited, ...m.ribbonRecipes.Even }
    assert.deepEqual(m.designerUniforms(edited), m.designerUniforms(even))
    assert.deepEqual(m.dividerUniforms(even), [0, 0, 0, 0])
    const [strength, , , , bands, gap] = m.designerUniforms(edited)
    if (name !== 'Even') assert.ok(bands > 1 && strength * gap > 0, name)
    for (const shape of m.waterfallShapes) {
      const solid = { ...edited, waterfallShape: shape, fallBands: 1 }
      assert.equal(m.designerUniforms(solid)[5], 0, shape)
    }
  }
})

// Run the production functions together so a change to the sheet or to
// the impact solver cannot pass by agreeing only with its JS equivalent.
if (process.env.CASCADE_DAWN)
  test('actual ribbon alpha, fold, spray mask and pressure agree on the same streams', async () => {
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const { GPUBufferUsage: B, GPUMapMode: M } = globals
    const gpu = create([])
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const columns = 2048,
      rows = 13,
      slits = 4
    const size = (rows + slits) * columns * 16
    const out = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
    try {
      const landing = await readFile('src/gpu/landing.wgsl', 'utf8')
      const falls = await readFile('src/gpu/falls.wgsl', 'utf8')
      const ribbon = falls.slice(falls.indexOf('fn ribbonCoverage('), falls.indexOf('fn syrupCord('))
      const code = `
        struct Profile{fallShape:vec4f,fallSite:vec4f,fallRibbons:vec4f,fallNotches:vec4f}
        var<private> g:Profile;
        ${landing}
        ${ribbon}
        @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
        @compute @workgroup_size(64)
        fn samplePitch(@builtin(global_invocation_id) id:vec3u){
          if(id.y>=13u){
            // What one slit takes from a row of pixels, at every offset.
            let slit=array<vec3f,4>(vec3f(.0023,.025,.08),vec3f(-.01,.025,.3),vec3f(.02,.025,.06),vec3f(.1,.059,.4))[id.y-13u];
            var taken=0.;
            for(var k=-16;k<=16;k++){
              taken+=slit.z*(1.-slitCoverage(abs((f32(k)+f32(id.x)/2048.)*slit.z),slit.x,slit.y,slit.z));
            }
            result[id.y*2048u+id.x]=vec4f(taken);
            return;
          }
          let lane=f32(id.x)/512.;
          let s=lane*.25-.5;
          let norm=select(1.,0.,id.y==10u);
          let gap=select(.45,0.,id.y==9u);
          var grain=vec3f(.5);
          var cuts=vec4f(.94,.14,0.,0.);
          switch id.y {
            case 0u: {cuts=vec4f(0.);}
            case 2u: {cuts.y=.4;}
            case 3u: {cuts.y=0.;}
            case 4u: {cuts.y=1.;}
            case 5u: {cuts.w=1.;}
            case 6u: {cuts.z=1.;grain=vec3f(.9,.2,.1);}
            case 7u: {cuts.z=1.;grain=vec3f(.1,.8,.9);}
            case 8u: {cuts=vec4f(1.);}
            case 11u: {cuts.z=1.;grain=vec3f(0.);}
            case 12u: {cuts.z=1.;grain=vec3f(1.);}
            default: {}
          }
          g.fallNotches=cuts;
          g.fallRibbons=vec4f(4.,gap,0.,.28);
          g.fallShape=vec4f(norm,1.,1.,.5);
          let alpha=ribbonCoverage(s,1.,grain);
          let lip=ribbonCoverage(s,.08,grain);
          let proj=foldedPitch(lane,gap*norm);
          let radius=8.11;
          let x=(proj*.5-1.)*8./radius;
          let load=impactLane(vec2f(x,0.),radius,vec4f(1.,0.,.46,1.),g.fallRibbons,norm,cuts);
          result[id.y*2048u+id.x]=vec4f(alpha,load.y,lip,load.x);
        }`
      const module = device.createShaderModule({ code })
      const diagnostics = await module.getCompilationInfo()
      assert.deepEqual(
        diagnostics.messages.filter((m) => m.type === 'error').map((m) => m.message),
        [],
      )
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'samplePitch' },
      })
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: out } }],
      })
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(columns / 64, rows + slits)
      pass.end()
      encoder.copyBufferToBuffer(out, 0, read, 0, size)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(M.READ)
      const data = new Float32Array(read.getMappedRange())
      const get = (row, col, k = 0) => data[(row * columns + col) * 4 + k]
      const change = (a, b, k = 0) => {
        let delta = 0
        for (let i = 0; i < columns; i++) delta += Math.abs(get(a, i, k) - get(b, i, k))
        return delta
      }
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          for (const k of [0, 1, 2, 3]) assert.ok(Number.isFinite(get(y, x, k)))
          for (const k of [0, 1]) assert.ok(get(y, x, k) >= 0 && get(y, x, k) <= 1)
          assert.equal(get(y, x, 2), 1, 'no cuts where the river feeds the lip')
          if (y === 9 || y === 10) for (const k of [0, 1]) assert.equal(get(y, x, k), 1, 'solid curtain')
          if (x % 512 === 256) assert.equal(get(y, x), 1, 'wet core between neighboring splits')
          if (y < 5) {
            const alpha = get(y, x),
              load = get(y, x, 1)
            if (alpha === 0) assert.ok(load < 0.48, `dry ${x} received ${load} in ${y}`)
            if (alpha === 1) assert.ok(load > 0.51, `wet ${x} received ${load} in ${y}`)
          }
        }
      }
      for (let y = rows; y < rows + slits; y++) {
        const taken = Array.from({ length: columns }, (_, x) => get(y, x))
        const low = Math.min(...taken),
          high = Math.max(...taken)
        assert.ok(low > 0 && high - low < 0.02 * high, `thin slit ${y - rows} flickers from ${low} to ${high}`)
      }
      for (const k of [0, 1]) {
        assert.ok(change(0, 1, k) > 100, 'spacing changes sheet and landing')
        assert.ok(change(1, 2, k) > 50, 'the notch angle moves streams')
        assert.ok(change(3, 4, k) < 0.005, 'one turn should loop')
        assert.ok(change(1, 5, k) > 10, 'thread feeds a weak landing')
      }
      assert.ok(change(6, 7) > 50, 'animated edge')
      assert.equal(change(6, 7, 1), 0, 'surface ridges do not chatter in the pressure solver')
      for (let i = 0; i < columns; i++)
        for (const k of [0, 1]) assert.ok(get(5, i, k) >= get(1, i, k), 'threads only add flow')
    } finally {
      if (read.mapState === 'mapped') read.unmap()
      read.destroy()
      out.destroy()
      device.destroy()
    }
  })
