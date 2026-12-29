import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drumLenses } from './fixtures/drum-lenses.mjs'
import { m, setup, readGlobal, globalsLength } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const keys = Object.keys(m.suspension.defaults)
const values = (s) => Object.fromEntries(keys.map((key) => [key, s[key]]))
const approx = (a, b, e = 1e-5) => assert.ok(Math.abs(a - b) < e, `${a} expected ${b} ±${e}`)
const offset = (i) => m.headerLength + i * m.sphereStride

test('drum accents move the floating lenses within their local optical ranges, including silent playback', () => {
  for (const [name, limits] of [
    ['Silver drop', { orbGlow: 0.01, orbFilmDepth: 8 }],
    ['Clear bead', { orbRefraction: 0.04 }],
  ]) {
    const { scene, patch } = drumLenses[name]
    const s = m.validateSettings({ ...m.preset(m.sceneIndex(scene)), ...patch })
    const keys = Object.keys(limits)
    const moved = new Set()
    // Read the same two bars from the audio clock and the simulation clock.
    for (let tick = 0; tick < 32; tick += 0.25) {
      const silent = m.modulate(s, (tick * 15) / s.audioTempo)
      const playing = m.modulate(s, 0, { value: 0, readTick: () => tick })
      for (const key of keys) {
        approx(playing[key], silent[key])
        const offset = silent[key] - s[key]
        assert.ok(Math.abs(offset) <= limits[key], `${name} · ${key} moved by ${offset}`)
        if (offset > 0) moved.add(key)
      }
    }
    assert.deepEqual(moved, new Set(keys))
  }
})

test('all suspended optics have a single public slider and every recipe can be rebuilt by hand', async () => {
  const bank = m.sphereBank
  assert.deepEqual([...bank.fields, ...bank.groups.flatMap((g) => g.fields)].sort(), keys.sort())
  for (const key of keys) {
    assert.equal(m.assignable(key), true, key)
    assert.equal(m.controls[key], m.suspension.controls[key])
    assert.ok(m.suspension.advice[key].length > 32)
  }
  for (const [name, patch] of Object.entries(bank.recipes)) {
    const s = m.applyPatch(m.defaults, { ...bank.base, ...patch })
    assert.equal(s.orbCount > 0, name !== 'Off')
    assert.deepEqual(values(m.validateSettings(s)), values(s), name)
    const decoded = m
      .sceneRecipe(s)
      .reduce((state, key) => m.applyPatch(state, { [key]: s[key] }), m.defaults)
    assert.deepEqual(values(decoded), values(s))
    const rig = new m.CameraRig()
    rig.frame(s)
    const json = m.sceneJSON(s, rig, new m.Simulation(), 0)
    const url = await m.shareURL(json, 'https://example.org/')
    const restored = m.restoreScene(await m.readShare(new URL(url).hash), rig, new m.Simulation())
    assert.deepEqual(values(restored.settings), values(s))
  }
})

test('Rayleigh frequency uses SI units, the radius cubed, and the same liquid as the waterfall', () => {
  const s = { ...m.defaults, orbRadius: 0.1, orbCount: 1 }
  const hz = m.capillaryHz(s)
  approx(hz, Math.sqrt((8 * 0.072) / (997 * 0.1 ** 3)) / (2 * Math.PI), 1e-12)
  approx(m.capillaryHz(s, 0.4), hz / 8)
  approx(m.capillaryHz({ ...s, orbTension: 4 }), 2 * hz)
  approx(m.capillaryHz({ ...s, density: s.density * 4 }), 0.5 * hz)
  const rows = m.equations(s, 0).Optics
  approx(rows.find((r) => r.label === 'Capillary frequency').value, hz)
  const metal = { ...s, ...m.withLiquid('Liquid metal'), orbMaterial: 100 }
  const state = m.sphereOptics(metal)
  assert.equal(state.mirror, 1)
  approx(state.ior, metal.ior)
  approx(state.absorption, metal.absorption)
  approx(m.sphereOptics({ ...metal, orbMaterial: 50 }).mirror, 0.5)
  assert.equal(m.identify(103, metal).target, 'Water')
  assert.match(m.identify(103, metal).detail, /100% silver/)
})

test('one group in world space keeps ellipsoid volume, clears the surface and replays without frame history', () => {
  const field = new m.SuspendedField()
  const brute = { ...m.defaults, orbCount: 32, orbSatellites: 64, orbY: 0, orbPulse: 0.49, orbMerge: 1 }
  for (let i = 0; i < 180; i++) {
    const s = {
      ...brute,
      orbSeed: 3 + i,
      orbStretch: 0.38 + 2.42 * (i / 179),
      orbElastic: 1,
      orbRate: 0.12,
      orbTension: 0.01 + i / 15,
      density: [1, 997, 13540][i % 3],
    }
    const t = i * 0.13
    field.update(s, t)
    const { data, shades, count } = field
    assert.equal(count, 96)
    assert.ok(data.every(Number.isFinite))
    assert.ok(shades.every(Number.isFinite))
    const hidden = new Set()
    for (let j = 0; j < count; j++) {
      const k = offset(j)
      const [x, y, z, r, h, , , rest, pair, blend] = data.slice(k, k + 10)
      assert.ok(r > 0 && h > 0 && y - h > 0.016)
      approx(r * r * h, rest ** 3, 1e-4)
      if (pair > 0) {
        assert.ok(pair - 1 > j && pair <= count && blend > 0)
        assert.ok(!hidden.has(pair - 1))
        hidden.add(pair - 1)
      } else if (pair < 0) assert.ok(hidden.has(j))
    }
    const snapshot = data.slice()
    const shade = shades.slice()
    field.update(s, t + 0.5)
    assert.notDeepEqual(data, snapshot)
    field.update(s, t)
    assert.deepEqual(data, snapshot)
    assert.deepEqual(shades, shade)
  }
  field.update(m.defaults, 5)
  assert.equal(field.count, 0)
  assert.ok(field.shades.every((x) => x === 0))
})

test('coalescence joins a touching pair only once and turns off for separation, preview or zero strength', () => {
  const f = new m.SuspendedField()
  const s = {
    ...m.defaults,
    ...m.sphereRecipes.Division,
    orbOrbit: 0,
    orbDepth: 0,
    orbPhase: 0,
    orbPulse: 0,
    orbY: 4,
    orbStretch: 1,
    orbElastic: 0,
    orbWidth: 2.4,
  }
  for (const [width, strength, preview, joined] of [
    [2.4, 1, false, true],
    [3.8, 0.17, false, false],
    [2.4, 0, false, false],
    [2.4, 1, true, false],
  ]) {
    f.update({ ...s, orbMerge: strength, orbWidth: width }, 0, preview)
    assert.equal(f.data[offset(0) + 8], joined ? 2 : 0)
    assert.equal(f.data[offset(1) + 8], joined ? -1 : 0)
  }
})

test('Nickel Orchard releases a bridge before the central drop changes partners', () => {
  // Use the original recording distance for the exact historical handoff ticks.
  const s = { ...m.preset(m.sceneIndex('Nickel Orchard')), orbWidth:3.7 }
  const f = new m.SuspendedField()
  const bridge = (frame) => {
    f.update(s, frame / 60)
    return [f.data[offset(0) + 8], f.data[offset(0) + 9]]
  }
  const left = bridge(0)
  const right = bridge(60)
  assert.ok(left[0] > 0 && right[0] > 0 && left[0] !== right[0])
  assert.ok(left[1] > 0.5 && right[1] > 0.5)
  // Scrub backward through the handoff. The old and new neck each span
  // less than a centimetre on the two adjacent frames.
  assert.ok(bridge(26)[1] < 0.01 && bridge(25)[1] < 0.01)
  assert.deepEqual(bridge(0), left)
})

test('Sky-only groups reuse one buffer, reflect once, render over the pool and release their bindings', () => {
  const { device, renderer, sim, output, rig, s, maps } = setup({
    reflection: 80,
    quality: 'High',
    orbCount: 0,
    orbLocal: 0,
    orbSatellites: 64,
  })
  try {
    renderer.render(output, rig, sim, s, 0)
    const before = device.log.live
    for (const n of [0, 1, 32, 17, 0, 32, 0]) {
      device.log.uniforms.length = device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, orbCount: n }, 0)
      const list = device.log.draws
      const passes = list.filter(([vs]) => vs === 'sphereVS')
      assert.equal(passes.length, n ? 2 : 0)
      if (n) {
        for (const row of passes) assert.deepEqual(row.slice(2), [6, n + 64])
        const pool = list.findIndex(([name]) => name === 'poolVS')
        assert.ok(pool > list.indexOf(passes[0]) && pool < list.indexOf(passes[1]))
        assert.ok(device.log.uniforms.some((u) => u.length === offset(n + 64)))
      }
      const globals = device.log.uniforms.filter((u) => u.length === globalsLength)
      assert.equal(globals.length, 2)
      for (const data of globals) {
        approx(readGlobal(data, 'sphereCast')[0], n ? s.orbCaustic : 0)
        assert.equal(readGlobal(data, 'sphereCast')[2], Math.min(n, m.shadeCount))
        approx(readGlobal(data, 'syrupCells')[0], s.syrupBubble * 0.001)
      }
      assert.ok(device.log.live <= before + 1)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

if (process.env.CASCADE_DAWN)
  test('GPU intersections resolve merged necks, neighboring spheres, pool images and both sides of a Möbius strip', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: Mode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, output, maps } = setup()
    const field = new m.SuspendedField()
    field.update({ ...m.defaults, quality: 'Ultra', orbCount: 2 }, 0)
    const count = 4096
    const size = (count + 3) * 16
    // Three simple shapes with known chords. The band is flat on the right
    // and quarter-turned on the left. The spheres sit outside its opening.
    field.data.set([3, 0, 1, .5, .3, .06, 0, .7, 1, 0, 1, 0], 16)
    for (const [index, x] of [0, 3, 6].entries()) {
      const i = offset(index)
      field.data.fill(0, i, i + m.sphereStride)
      field.data.set([x, 3, 0, 1, 1, 0, 0, 1], i)
    }
    const settings = device.createBuffer({ size: field.data.byteLength, usage: B.UNIFORM | B.COPY_DST })
    const pixels = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
    try {
      const module = device.createShaderModule({
        code:
          renderer.p.sphere.vertex.module.code +
          `
     @group(0) @binding(10) var<storage,read_write> sampleChord:array<vec4f>;
     @compute @workgroup_size(64) fn inspectLens(@builtin(global_invocation_id) id:vec3u){
       let x=f32(id.x)/4096.;
       let axes=vec3f(.23,1.1,.23);
       let v=vec3f(0.,0.,-1.);
       let e=sphereChord(vec3f(0.,1.1*x,7.),v,vec3f(0.),axes);
       let o=vec3f(x,0.,3.);
       let span=sphereChord(o,v,vec3f(0.),vec3f(1.));
       let n=normalize(o+v*span.x);
       let internalRay=refract(v,n,1./1.333);
       let rear=sphereChord(n,internalRay,vec3f(0.),vec3f(1.));
       let a=Globule(vec4f(-1.,0.,0.,1.),vec4f(1.,0.,0.,1.),vec4f(2.,.8,0.,0.),vec4f(0.));
       let b=Globule(vec4f(1.,0.,0.,1.),vec4f(1.,0.,0.,1.),vec4f(-1.,0.,0.,0.),vec4f(0.));
       let neck=pairFirst(vec3f(0.,.54*x,3.),v,a,b,.07);
       sampleChord[id.x]=vec4f(span.y-span.x,e.y-e.x,rear.y,neck);
       if(id.x==0u){
         let up=vec3f(0.,1.,0.);
         let side=vec3f(1.,0.,0.);
         let pool=vec3f(3.,0.,0.);
         let below=nearbyForms(pool,up,1u,true,20.,.01);
         let ownRay=nearbyForms(pool,up,1u,false,20.,.01);
         let neighbor=nearbyForms(vec3f(4.,3.,0.),side,1u,false,20.,.01);
         let hidden=nearbyForms(vec3f(4.,3.,0.),side,1u,false,.5,.01);
         sampleChord[4096u]=vec4f(below.t,below.n.y,ownRay.coverage,hidden.coverage);
         sampleChord[4097u]=vec4f(neighbor.t,f32(neighbor.index),neighbor.n.x,neighbor.coverage);
         let hole=nearbyForms(vec3f(0.),up,0u,true,20.,.01);
         let faceHit=nearbyForms(.7*side,up,0u,true,20.,.01);
         let edge=nearbyForms(-.7*side,up,0u,true,20.,.01);
         let opposite=nearbyForms(vec3f(.4,3.,0.),-side,0u,false,20.,.01);
         sampleChord[4098u]=vec4f(hole.coverage,faceHit.t,edge.t,opposite.t);
       }
     }`,
      })
      const compute = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'inspectLens' },
      })
      device.queue.writeBuffer(settings, 0, field.data)
      const commands = device.createCommandEncoder()
      const pass = commands.beginComputePass()
      pass.setPipeline(compute)
      for (const [i, binding, buffer] of [
        [0, 10, pixels],
        [1, 1, settings],
      ]) {
        const group = device.createBindGroup({
          layout: compute.getBindGroupLayout(i),
          entries: [{ binding, resource: { buffer } }],
        })
        pass.setBindGroup(i, group)
      }
      pass.dispatchWorkgroups(count / 64)
      pass.end()
      commands.copyBufferToBuffer(pixels, 0, read, 0, size)
      device.queue.submit([commands.finish()])
      await read.mapAsync(Mode.READ)
      const data = new Float32Array(read.getMappedRange())
      const worst = [0, 0, 0, 0]
      for (let i = 0; i < count; i++) {
        const x = i / count
        const expected = [
          2 * Math.sqrt(1 - x * x),
          0.46 * Math.sqrt(1 - x * x),
          2 * Math.sqrt(1 - (x / 1.333) ** 2),
          3 - Math.sqrt(1.2 ** 2 - 1 - (0.54 * x) ** 2),
        ]
        for (let j = 0; j < 4; j++) worst[j] = Math.max(worst[j], Math.abs(data[4 * i + j] - expected[j]))
      }
      console.log('Max errors for sphere, ellipsoid, refraction, pair (m)', worst)
      for (const error of worst.slice(0, 3)) assert.ok(error < 2e-5)
      assert.ok(worst[3] < 0.0011)
      const expected = [2, -1, 0, 0, 1, 2, -1, 1, 0, 2.94, 2.7, 1.04]
      for (const [i, v] of expected.entries()) approx(data[count * 4 + i], v, .003)
      read.unmap()
    } finally {
      for (const resource of [renderer, output, maps, read, pixels, settings, device]) resource.destroy()
    }
  })

if (process.env.CASCADE_DAWN)
  test('WebGPU mesh vertices follow the same closed caps, openings and pointed surface as the solver', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: Mode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, output, maps } = setup()
    const field = new m.SuspendedField()
    const camera = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM })
    const settings = device.createBuffer({ size: field.data.byteLength, usage: B.UNIFORM | B.COPY_DST })
    const count = 2048, size = count * 16 * 2
    const vertices = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
    try {
      const module = device.createShaderModule({
        code: `${renderer.p.sphere.vertex.module.code}
          @group(0) @binding(10) var<storage,read_write> vertices:array<vec4f>;
          @compute @workgroup_size(64) fn sampleForm(@builtin(global_invocation_id) id:vec3u) {
            let total = u32(groupLens.mesh.x * groupLens.mesh.y) * 6u;
            let v = ribbonVertex((id.x * 499u) % total, 0u, groupLens.drops[0]);
            vertices[id.x] = vec4f(v.point, length(v.slope));
          }`,
      })
      const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'sampleForm' } })
      // The two render passes ship separate modules. Feed the actual mesh
      // positions into the drip shader and check its wet join at each point.
      const drip = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: {
          module: device.createShaderModule({
            code: `${renderer.p.drips.fragment.module.code}
              @group(0) @binding(10) var<storage,read_write> vertices:array<vec4f>;
              @compute @workgroup_size(64) fn checkJoin(@builtin(global_invocation_id) id:vec3u) {
                let p = vertices[id.x].xyz;
                vertices[${count}u + id.x] = vec4f(ribbonGap(p, groupLens.drops[0]));
              }`,
          }),
          entryPoint: 'checkJoin',
        },
      })
      const group = (shader, index, entries) => device.createBindGroup({
        layout: shader.getBindGroupLayout(index),
        entries: entries.map(([binding, buffer]) => ({ binding, resource: { buffer } })),
      })
      const frame = group(pipeline, 0, [[0, camera], [10, vertices]]), forms = group(pipeline, 1, [[1, settings]])
      const points = group(drip, 0, [[10, vertices]]), hosts = group(drip, 1, [[1, settings]])
      const cases = [
        { orbRibbons: 0, orbSpikes: 100 },
        { orbRibbons: 1, orbMorph: 35 },
        { orbRibbons: 1, orbMorph: 65, orbSpikes: 85 },
        { orbRibbons: 1, orbMorph: 80 },
        { orbRibbons: 1, orbSpikes: 100 },
        { orbRibbons: 1, orbMorph: 90, orbSpikes: 75, orbHalfTurns: -3 },
      ]
      for (const patch of cases) {
        field.update({ ...m.defaults, orbCount: 1, orbSpikeCount: 13, ...patch }, 2.1)
        device.queue.writeBuffer(settings, 0, field.data)
        const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, frame)
        pass.setBindGroup(1, forms)
        pass.dispatchWorkgroups(count / 64)
        pass.setPipeline(drip)
        pass.setBindGroup(0, points)
        pass.setBindGroup(1, hosts)
        pass.dispatchWorkgroups(count / 64)
        pass.end()
        cmd.copyBufferToBuffer(vertices, 0, read, 0, size)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(Mode.READ)
        const data = new Float32Array(read.getMappedRange())
        const [x, y, z, r, h] = field.data.subarray(m.headerLength)
        let outside = 0
        for (let i = 0; i < count * 4; i += 4) {
          const u = (data[i] - x) / r, v = (data[i + 1] - y) / h, w = (data[i + 2] - z) / r
          approx(data[i + 3], 1, .0001)
          approx(data[count * 4 + i], 0, .0005)
          approx(field.profile.distance(u, v, w), 0, .0005)
          outside = Math.max(outside, Math.hypot(u, v, w) * field.profile.reach)
        }
        if (field.profile.reach > 1.2 && field.profile.width === field.profile.thickness) {
          assert.ok(outside > 1.1, 'tips extend beyond the sphere')
        }
        read.unmap()
      }
    } finally {
      for (const resource of [renderer, output, maps, read, vertices, camera, settings, device]) resource.destroy()
    }
  })
