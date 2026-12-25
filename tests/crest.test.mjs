import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

test('both projecting cap stones are rooted in the moving sill at preview and full resolution', () => {
  const settings = { ...m.preset(0), foliage: false, riverEnabled: false }
  for (const preview of [true, false]) {
    const { vertices: v, solidCount } = m.landscapes.read(settings, preview)
    const stones = new Map()
    // Each cap stone has its own shade. Its negative sign registers the
    // whole mesh with the channel deformation in both sunlight and color.
    for (let i = 0; i < solidCount * 8; i += 8) {
      const shade = v[i + 7]
      if (v[i + 6] !== 0 || shade >= 0) continue
      const b = stones.get(shade) ?? { bottom: Infinity, top: -Infinity, front: -Infinity, back: Infinity }
      b.bottom = Math.min(b.bottom, v[i + 1])
      b.top = Math.max(b.top, v[i + 1])
      b.front = Math.max(b.front, v[i + 2])
      b.back = Math.min(b.back, v[i + 2])
      stones.set(shade, b)
    }
    const teeth = [...stones.values()].filter((b) => b.back > -4.6 && b.top > 6.3)
    assert.equal(teeth.length, 2)
    for (const stone of teeth) {
      assert.ok(stone.bottom < 5.8 && stone.back < -3.65, 'root overlaps the shelf')
      assert.ok(stone.front > -3.26 && stone.top < 6.75, 'the head can wash over the nose')
    }
  }
})

test('hiding the first lip stone preserves every other cut, scan phase and wake', () => {
  const device = deviceForAudit()
  const stones = new m.LipStones(device)
  const s = { ...m.preset(0), riverEnabled: false, lipRocks: 92, lipPlan: '' }
  const uploads = []
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, offset, data) => {
    write(buffer, offset, data)
    uploads.push(data.slice())
  }
  try {
    stones.update(s)
    const wake = stones.footprints.slice(8)
    stones.update({ ...s, lipPlan: m.adjustLip(m.readLipPlan(''), 0, { height: 0 }) })
    assert.equal(stones.any, 5)
    assert.deepEqual(uploads[1], uploads[0].slice(16))
    assert.deepEqual(stones.footprints.slice(0, 40), wake)
    assert.ok(stones.footprints.slice(40).every(value => value === 0))
    stones.update({ ...s, lipRocks: 0 })
    assert.equal(stones.any, 0)
    assert.ok(stones.footprints.every(value => value === 0))
  } finally {
    stones.destroy()
  }
  assert.equal(device.log.live, 0)
})

// Run against an existing native WebGPU module without adding a runtime
// dependency. CASCADE_DAWN=.cache/dawn.node node tests/crest.test.mjs
if (process.env.CASCADE_DAWN) {
  test('the rendered crest joins the bank and the inner skin without a dropped first row', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: MapMode } = globals
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const { renderer, output, rig, device: audit, maps, s, sim } = setup({ foliage: false })
    try {
      // Invoke the actual vertex entry as a regular function. Use the
      // renderer's assembled shader and packed globals, including all
      // shape, discharge, timing and layer-compaction decisions.
      // Each pipeline holds only the code it uses, so join the three measured here.
      const { curtain, ice, spray } = renderer.p
      const falls = curtain.vertex.module.code
        .replace(/@vertex fn fallsVS[^{]+\{/, 'fn sampleCrest(id:u32,sourceIndex:u32)->Ribbon{')
      const icicles = ice.vertex.module.code
        .replace(/@vertex fn iceVS[^{]+\{/, 'fn sampleIce(id:u32,i:u32)->Flora{')
      const code = `
        @group(0) @binding(10) var<storage,read_write> points:array<vec4f>;
        @compute @workgroup_size(32) fn checkCrest(@builtin(global_invocation_id) id:vec3u){
          let n=u32(g.detail.y);
          if(id.x>n){return;}
          let short=max(1u,n/7u);
          let river=g.channel.x>0.;
          let top=select(short,n/2u,river)*(n+1u)+id.x;
          let underside=select(short,0u,river)*(n+1u)+id.x;
          let outer=sampleCrest(top,0u);
          let back=sampleCrest(underside,select(5u,1u,g.plunging.z>0.));
          let free=sampleCrest(top+n+1u,0u);
          let x=outer.coords.x;
          // Sample the complete flight with the same constants as the
          // rendered crest. Compare two lanes at one liquid depth.
          let t=f32(id.x)/f32(n);
          let section=waterSection(t,10.5);
          let chord=sectionChord(x)*fallingDepth(t,section,10.5);
          let clear=corePath(t,chord,section.y,.65*t,.83*t,0.);
          let foam=corePath(t,chord,section.y,.65*t,.83*t,1.);
          let deeper=corePath(t,2.*chord,section.y,.65*t,.83*t,0.);
          points[(n+1u)*4u+id.x]=vec4f(clear,foam.y,deeper.y);
          points[(n+1u)*5u+id.x]=lipRapids(t-.5,0.,0.);
          points[id.x*4u]=vec4f(outer.world,outer.coords.z);
          points[id.x*4u+1u]=vec4f(back.world,length(depthOffset(0.,x,10.5,false,2.)));
          points[id.x*4u+2u]=vec4f(free.world,free.coords.z);
          if(g.ice.x>0. && river && id.x<108u){
            let seed=hash(f32(id.x)*4.863+13.);
            let water=channelSurface((f32(id.x)+seed)/108.-.5,0.);
            // Sample the front of the buried ring and opposite vertices
            // on the equator of the detached drop.
            let drip=17u*12u*6u;
            let diameter=distance(sampleIce(drip,id.x).p,sampleIce(drip+36u,id.x).p);
            points[id.x*4u+3u]=vec4f(sampleIce(18u,id.x).p-water,diameter);
          }else if(g.ice.x>0. && id.x<108u){
            // Measure both axes of the fifth ring, below the bend.
            let k=5u*72u;
            let width=distance(sampleIce(k,id.x).p,sampleIce(k+36u,id.x).p);
            let depth=distance(sampleIce(k+18u,id.x).p,sampleIce(k+54u,id.x).p);
            points[id.x*4u+3u]=vec4f(width,depth,sampleIce(k,id.x).info.z,0.);
          }else if(id.x==0u && river){
            let atLip=riverTravel(0.,0.);
            let spacing=(riverTravel(.001,0.)-atLip)*1000.;
            let crossing=(atLip-riverTravel(0.,.001))*1000.;
            points[3]=vec4f(spacing,crossing,g.inlet.z*g.physics.z,1.);
          }else if(id.x>0u && g.ice.x==0.){
            // Sample the real vertex entry and release the particle from
            // that lane. Camera transforms must not enter its velocity.
            let drop=detach(0u,x,free.coords.z,0.);
            let wind=vec3f(2.,.1,0.);
            let start=flyBead(drop,0.,wind,beadDrag(.0005));
            let ballistic=flyBead(drop,.25,wind,0.);
            let predicted=drop.p+.25*drop.velocity-vec3f(0.,g.physics.x*.03125,0.);
            let still=DetachedBead(vec3f(0.),vec3f(0.));
            let dust=flyBead(still,.25,wind,beadDrag(.0005));
            let bead=flyBead(still,.25,wind,beadDrag(.01));
            points[id.x*4u+3u]=vec4f(distance(warp(start.p),free.world),distance(start.velocity,drop.velocity),
              distance(ballistic.p,predicted),dust.p.x-bead.p.x);
          }
        }`
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: {
          module: new m.ShaderSource(
            device, 'Crest check', icicles, spray.vertex.module.code, falls, code,
          ).module('checkCrest'),
          entryPoint: 'checkCrest',
        },
      })
      const bytes = 16 * 6 * 153
      const globalsBuffer = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const outputBuffer = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
      const readback = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
      const grain = device.createTexture({ size: [1, 1], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
      device.queue.writeTexture({ texture: grain }, new Uint8Array([128, 128, 128, 255]), {}, [1, 1])
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: globalsBuffer } },
          { binding: 1, resource: grain.createView() },
          { binding: 2, resource: device.createSampler() },
          { binding: 10, resource: { buffer: outputBuffer } },
          // fallsVS can also read the hard floor. It is off in these cases.
          { binding: 13, resource: { buffer: device.createBuffer({ size: 16, usage: B.STORAGE }) } },
        ],
      })
      for (const [riverEnabled, waterfallShape, quality, n, fallDirection, freeze = 0, iceDrip = 1, lipRocks = 0] of [
        [true, 'Natural', 'Low', 44, 1],
        [true, 'Natural', 'High', 88, 1, 0, 1, 92],
        [false, 'Natural', 'High', 88, 1, 0, 1, 92],
        [true, 'Horseshoe', 'Ultra', 152, -1],
        [true, 'Horseshoe', 'Ultra', 152, 0, 100, 1, 92],
        [true, 'Curtain', 'High', 88, 1, 62, 0],
        [true, 'Curtain', 'High', 88, 1, 62, 1],
        [true, 'Victoria', 'High', 88, 0],
        [false, 'Natural', 'Ultra', 152, 1],
        [false, 'Curtain', 'Ultra', 152, 1, 52, 0],
        [false, 'Corkscrew', 'High', 88, -1, 0, 1, 92],
      ]) {
        const state = { ...s, riverEnabled, waterfallShape, quality, fallDirection, freeze, iceDrip, lipRocks, jetBulk: 2.4 }
        const custom = lipRocks && riverEnabled && !freeze
        if (custom) {
          state.lipPlan = m.adjustLip(m.lipLayouts['Split chute'], 5, { height: 0 })
          state.lipFoam = 0
        }
        if (riverEnabled && fallDirection === 1) Object.assign(state, { riverLinked: false, riverVelocity: 5 })
        if (freeze && !riverEnabled) Object.assign(state, { icicles: 1.95, iceRidge: 2.04 })
        audit.log.uniforms.length = 0
        renderer.render(output, rig, sim, state, 0)
        const packed = audit.log.uniforms.find((u) => u.length === globalsLength)
        const [, count, current, localFoam] = readGlobal(packed, 'lipFlow')
        assert.equal(count, !lipRocks ? 0 : custom ? 5 : 6)
        if (lipRocks && !freeze) assert.equal(Math.sign(current), Math.sign(fallDirection))
        assert.equal(localFoam, state.lipFoam / 100)
        device.queue.writeBuffer(globalsBuffer, 0, packed)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(Math.ceil((n + 1) / 32))
        pass.end()
        cmd.copyBufferToBuffer(outputBuffer, 0, readback, 0, bytes)
        device.queue.submit([cmd.finish()])
        await readback.mapAsync(MapMode.READ)
        const out = new Float32Array(readback.getMappedRange())
        const rapid = out.subarray(20 * (n + 1), 24 * (n + 1))
        assert.ok(rapid.every(Number.isFinite))
        if (lipRocks && !freeze) {
          assert.ok(rapid.some((v, j) => j % 4 === 0 && Math.abs(v) > .001), 'the rocks still deflect the water with foam turned off')
          assert.ok(rapid.some((v, j) => j % 4 === 2 && v > 0), 'the current breaks at the lip')
          assert.ok(rapid.every((v, j) => j % 4 < 2 || (v >= 0 && v <= 1)))
        } else assert.ok(rapid.every(v => v === 0), 'fully frozen or empty lip')
        if (riverEnabled && !freeze) {
          const [spacing, crossing, travel] = out.subarray(12, 15)
          assert.ok(spacing >= 1 && spacing <= 3)
          if (fallDirection === 1) {
            assert.ok(spacing > 1.5, 'fast inlet ripples bunch up as the current slows')
            assert.ok(Math.abs(crossing / travel - 1) < 0.02, 'match speeds through the turn')
          }
        }
        let widestDrop = 0, shoulders = 0
        for (let i = 0; i <= n; i++) {
          const [x, y, z, t, bx, by, bz, shift, , fy, , ft, ix, iy, iz, drip] = out.subarray(16 * i, 16 * i + 16)
          const where = JSON.stringify({ riverEnabled, waterfallShape, quality, i, x, y, z, bx, by, bz, shift, fy })
          const [depth, clear, foam, deeper] = out.subarray(16 * (n + 1) + 4 * i)
          assert.ok(depth >= 0 && depth <= 0.941 && clear <= 1, where)
          assert.ok(foam >= 0 && foam <= clear && deeper >= 0 && deeper <= clear, where)
          if (i === 0 || i === n) assert.equal(depth, 0, 'the two edges pinch closed')
          if (i === 0) assert.equal(clear, 1, 'the clear head admits the background')
          if (i === n / 2) assert.ok(depth > 0 && clear > foam && clear > deeper, 'air and path length reduce transmission')
          if (i === n) assert.equal(clear, 0, 'the plunge plume takes over at impact')
          assert.ok(t === 0 && ft > 0 && ft < 0.1, where)
          assert.ok(shift < 1e-6 && Math.abs(y - fy) < 0.15, where)
          assert.ok(Math.hypot(x - bx, z - bz) < 1e-4 && by <= y + 1e-5, where)
          if (i === 0 || i === n) assert.ok(Math.abs(y - by) < 1e-5, where)
          if (!freeze && i) {
            assert.ok(ix < 1e-4, 'detachment misses the surface by ' + ix + ' m, ' + where)
            assert.ok(iy < 1e-4, 'release velocity discontinuity ' + iy + ' m/s, ' + where)
            assert.ok(iz < 2e-5, 'free flight residual ' + iz + ' m, ' + where)
            assert.ok(drip > .12, 'finer spray should drift farther in the same airflow, ' + where)
          }
          if (freeze && !riverEnabled && i < 108) {
            if (iz > 2 && ix > .26 && iy > 1.18 * ix) shoulders++
          } else if (freeze && i < 108) {
            assert.ok(Math.abs(ix) < 1e-4 && iy < 0 && iz < 0, where)
            widestDrop = Math.max(widestDrop, drip)
          }
        }
        if (freeze && !riverEnabled) assert.ok(shoulders >= 6, 'broad shoulders have depth behind the crest')
        if (freeze === 100 || !iceDrip) assert.equal(widestDrop, 0, 'dry tips shed no geometry')
        else if (freeze) assert.ok(widestDrop > 0, 'partially frozen tips can still drip')
        readback.unmap()
      }
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
      device.destroy()
    }
  })

  for (const [name, ledge] of [['The Big Drip', 0], ['Water for Bones', 0.71]]) {
    test(`${name} beads fall to the bed, pause and retrace the same arc on reversal`, async () => {
      const { gpu, globals } = nativeGpu()
      const { GPUBufferUsage: B, GPUMapMode: Mode } = globals
      const adapter = await gpu.requestAdapter()
      const device = await adapter.requestDevice()
      const scene = m.preset(m.presets.findIndex((p) => p.name === name))
      const { renderer, rig, s, sim, maps, output, device: audit } = setup({ ...scene, pulse: 0 })
      const heights = renderer.terrain.heights
      const saved = heights.slice()
      try {
        // Use the actual paired release and the globals packed for this
        // scene. A raised ledge must catch the drop before it hits the pool.
        heights.fill(ledge)
        const code = `${renderer.p.spray.vertex.module.code}
          @group(0) @binding(10) var<storage,read_write> samples:array<vec4f>;
          @compute @workgroup_size(8) fn sampleDrips(@builtin(global_invocation_id) index:vec3u) {
            let i=index.x;
            let drop=fangDrip(0u,i);
            samples[i*2u]=vec4f(drop.world,drop.attrs.y);
            samples[i*2u+1u]=vec4f(drop.grain.xyz,drop.speed);
          }`
        const pipeline = await device.createComputePipelineAsync({
          layout: 'auto',
          compute: { module: device.createShaderModule({ code }), entryPoint: 'sampleDrips' },
        })
        const count = 180
        const bytes = 8 * 2 * 16
        const uniforms = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
        const samples = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
        const back = device.createBuffer({ size: bytes * count, usage: B.MAP_READ | B.COPY_DST })
        const group = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uniforms } },
            { binding: 10, resource: { buffer: samples } },
          ],
        })
        const flight = m.fallTime(s)
        const dt = flight / 60
        let tips
        for (let frame = 0; frame < count; frame++) {
          const state = { ...s, fallDirection: frame <= 150 ? 1 : frame <= 154 ? 0 : -1 }
          sim.time += dt
          sim.transit.advance(state, dt, s.flow, flight)
          audit.log.draws.length = audit.log.uniforms.length = 0
          renderer.render(output, rig, sim, state, 0)
          const packed = audit.log.uniforms.find((u) => u.length === globalsLength)
          tips ??= readGlobal(packed, 'fangTips')
          device.queue.writeBuffer(uniforms, 0, packed)
          const cmd = device.createCommandEncoder()
          const pass = cmd.beginComputePass()
          pass.setPipeline(pipeline)
          pass.setBindGroup(0, group)
          pass.dispatchWorkgroups(1)
          pass.end()
          cmd.copyBufferToBuffer(samples, 0, back, frame * bytes, bytes)
          device.queue.submit([cmd.finish()])
        }
        await back.mapAsync(Mode.READ)
        const trace = new Float32Array(back.getMappedRange())
        for (let i = 0; i < 8; i++) {
          const read = (frame) => {
            const offset = (frame * 8 + i) * 8
            return trace.subarray(offset, offset + 8)
          }
          const [x, top, z, bed] = tips.slice(Math.floor(i / 2) * 4)
          assert.equal(bed, Math.fround(ledge))
          let highest = -Infinity, lowest = Infinity, falling = 0
          for (let f = 1; f <= 150; f++) {
            const [u, y, v, visible, , , age, speed] = read(f)
            if (!visible) continue
            assert.ok(x === u && z === v && y > bed && y < top)
            highest = Math.max(highest, y)
            lowest = Math.min(lowest, y)
            const [, prev, , shown, , , prevAge, prevSpeed] = read(f - 1)
            if (!shown) continue
            assert.ok(y <= prev + 1e-5, 'the shrinking neck never lifts the centre of the drop')
            if (age && prevAge) {
              // Constant acceleration integrates exactly at the average speed.
              assert.ok(Math.abs(prev - y - 0.5 * dt * (speed + prevSpeed)) < 1e-4)
              falling++
            }
          }
          assert.ok(top - highest < 0.005 && lowest - bed < 0.24 && falling > 40)
          // Only the reported speed changes while the sheet is held.
          for (let f = 151; f <= 154; f++) assert.deepEqual(read(f).slice(0, 7), read(150).slice(0, 7))
          for (let f = 155; f < count; f++) assert.deepEqual(read(f), read(150 - (f - 154)))
        }
        back.unmap()
      } finally {
        heights.set(saved)
        renderer.destroy()
        maps.destroy()
        output.destroy()
        device.destroy()
      }
    })
  }
}
