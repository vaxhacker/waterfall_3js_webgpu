import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≉ ${b}`)
const packed = (data, name, expected) =>
  assert.deepEqual(readGlobal(data, name), expected.map(Math.fround), name)

test('both bows have the measured sense of dispersion and disappear outside the optical domain', () => {
  const radii = (order) => m.dispersion.map((d) => (180 / Math.PI) * m.bowAngle(1.333 + d, order))
  const [r, g, b] = radii(1)
  const [r2, g2, b2] = radii(2)
  close(g, 42.08, 0.06)
  close(g2, 50.92, 0.1)
  assert.ok(r > g && g > b && b > 40 && r < 43)
  assert.ok(r2 < g2 && g2 < b2 && r2 > 49 && b2 < 54)
  for (const n of [0, 1, 2, 2.5]) assert.equal(m.bowAngle(n, 1), undefined)
  for (const ior of [1, 1.001, 1.333, 1.98, 2, 2.5]) {
    const gpu = m.waterLightUniforms({ ...m.defaults, ior, bowChroma: 0 })
    assert.ok(gpu.every(Number.isFinite))
    assert.ok(gpu[4] === gpu[5] && gpu[5] === gpu[6])
    if (ior === 1 || ior >= 2) assert.equal(gpu[5], 4)
  }
})

test('mercury is a conductor at the measured green wavelength, including the grazing limit', () => {
  const s = { ...m.defaults, ...m.withLiquid('Liquid metal') }
  assert.equal(s.ior, 1.485)
  assert.equal(s.metalK, 3.061)
  assert.equal(s.density, 13540)
  for (const n of [1, 1.25, 1.485, 2, 2.5])
    for (const k of [0.05, 0.4, 1, 3.061, 8]) {
      close(m.conductorFresnel(1, n, k), ((n - 1) ** 2 + k * k) / ((n + 1) ** 2 + k * k), 1e-11)
      close(m.conductorFresnel(0, n, k), 1)
      for (let i = 0; i <= 360; i++) {
        const c = Math.cos((i * Math.PI) / 720)
        const f = m.conductorFresnel(c, n, k)
        assert.ok(f >= 0 && f <= 1)
        close(m.conductorFresnel(-c, n, k), f)
      }
    }
  const optical = m.equations(s, 1).Optics
  close(
    optical.find((r) => r.label === 'Silver at normal incidence').value,
    100 * m.conductorFresnel(1, 1.485, 3.061),
  )
  assert.ok(optical.every((r) => !r.label.includes(' bow')))
})

test('the public water and metal controls support user modulation and reset a two-fluid mix', () => {
  // The moonbow sits with the rest of the moon's light in Moonbeamz.
  const fields = [...m.galliumKeys, ...m.moonbeamKeys, ...m.lightBank.fields, ...m.lightBank.groups.flatMap((g) => g.fields)]
  for (const key of Object.keys(m.waterLight.controls)) {
    assert.ok(m.assignable(key), key)
    assert.ok(m.waterLight.advice[key].length > 22)
    assert.ok(fields.includes(key), key)
  }
  for (const item of m.galliumPrograms) {
    const initial = item.name === 'Pure mercury' ? { ...m.defaults, liquidB: 'Honey', liquidMix: 100, mixDoseC: 10 } : m.defaults
    const merged = m.applyPatch(initial, m.materialEdit('gallium', initial, item.patch))
    m.validateSettings(merged)
    assert.equal(merged.liquidMix, 0)
    assert.equal(merged.liquid, 'Liquid metal')
    assert.equal(merged.ior, m.mercuryIndex)
  }
  for (const sun of [-180, -163, 176, 180]) assert.equal(m.validateSettings({ ...m.defaults, sun }).sun, sun)
})

test('shader receives the right values across planet, curtain, sky port and optics boundaries', () => {
  const { device, output, rig, renderer, sim, maps, s } = setup({
    reflection: 100,
    quality: 'High',
    jetVeil: 1.12,
    moonClearance: 2,
  })
  try {
    for (const cityBasin of [0, 3, 0]) {
      const state = {
        ...s,
        cityBasin,
        outfallCount: 1,
        innerScatter: 1.34,
        metalCords: 15,
        bowGain: 2.81,
        metalK: 2.67,
      }
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 0)
      const data = device.log.uniforms.filter((u) => u.length === globalsLength)
      assert.equal(data.length, 2)
      for (const frame of data) {
        close(readGlobal(frame, 'worldShape')[3], state.moonClearance)
        close(readGlobal(frame, 'jetSpray')[0], state.jetVeil)
        close(readGlobal(frame, 'skyPort')[0], cityBasin ? 5.4 : 0)
        packed(frame, 'scatterBody', [1.34, state.cellScale, state.veilThreads, state.thinRim])
        close(readGlobal(frame, 'bowOne')[3], 2.81)
        close(readGlobal(frame, 'bowTrim')[2], 15)
        close(readGlobal(frame, 'quicksilver')[0], 2.67)
        packed(frame, 'metalFoot', [state.metalMouth, state.metalRise, state.metalSpread, state.metalWake])
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('refracting surface hints compile once and a late hint cannot replace a live layout', async () => {
  const { device, output, rig, renderer, sim, maps, s } = setup({ rayFocus: 2 })
  try {
    const requests = []
    device.createComputePipelineAsync = async (spec) => {
      requests.push(spec.compute.entryPoint)
      return device.createComputePipeline(spec)
    }
    renderer.prefetch({ ...s, rayFocus: 0 })
    assert.deepEqual(requests, [])
    renderer.prefetch(s)
    renderer.prefetch(s)
    assert.deepEqual(requests, ['prepareRays'])
    renderer.render(output, rig, sim, s, 0)
    const immediate = renderer.p.rayGrid
    await new Promise((done) => setImmediate(done))
    renderer.prefetch(s)
    assert.equal(renderer.p.rayGrid, immediate)
    assert.deepEqual(requests, ['prepareRays'])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('an interrupted sunlight allocation releases the ray field and can retry', () => {
  const { renderer, device, output, rig, sim, maps, s } = setup({ rayFocus: 1 })
  const buffer = device.createBuffer
  const texture = device.createTexture
  let field
  device.createBuffer = descriptor => {
    const result = buffer(descriptor)
    if (descriptor.label === 'Refracting surface') field = result
    return result
  }
  device.createTexture = descriptor => {
    if (descriptor.label === 'Refracted sunlight') throw Error('sunlight allocation failed')
    return texture(descriptor)
  }
  try {
    const draw = () => renderer.render(output, rig, sim, s, 0)
    assert.throws(draw, /sunlight allocation failed/)
    assert.ok(field.disposed)
    assert.equal(renderer.sunMap, undefined)
    device.createTexture = texture
    draw()
    assert.equal(renderer.sunMap.width, renderer.grid.n * 2)
    assert.ok(!field.disposed)
    const map = renderer.sunMap
    renderer.releaseTargets()
    assert.ok(map.disposed && field.disposed)
    assert.equal(renderer.sunMap, undefined)
    draw()
    assert.ok(renderer.sunMap && renderer.sunMap !== map)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('solar focusing casts three refracted grids, one for achromatic or Low, none when off', () => {
  const { device, output, rig, renderer, sim, maps, s } = setup()
  try {
    for (const [quality, rayPrism, rayFocus, count] of [
      ['High', 1, 2, 3],
      ['Low', 4, 2, 1],
      ['Ultra', 0, 2, 1],
      ['Ultra', 2, 2, 3],
      ['High', 2, 0, 0],
    ]) {
      const previous = renderer.caustics?.field
      device.log.dispatches.length = device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, { ...s, quality, rayPrism, rayFocus }, 0)
      const n = renderer.grid.n
      const corners = (n + 1) ** 2
      const prepared = device.log.dispatches.filter(([name]) => name === 'prepareRays')
      assert.deepEqual(prepared, count ? [['prepareRays', Math.ceil(corners / 64)]] : [])
      assert.equal(renderer.caustics?.field?.size, count ? corners * 16 : undefined)
      if (previous) {
        if (count && previous.size === corners * 16) assert.equal(renderer.caustics?.field, previous)
        else assert.ok(previous.disposed)
      }
      const beams = device.log.draws.filter(([name]) => name === 'rayVS')
      assert.equal(beams.length, Number(count > 0))
      if (count) {
        assert.equal(beams[0][3], count)
        const data = device.log.uniforms.find((u) => u.length === globalsLength)
        close(readGlobal(data, 'focusRays')[3], count === 3 ? rayPrism : 0)
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

if (process.env.CASCADE_DAWN)
  test('a free metal bead picks up the same lamp as the pool only along the reflected ray', async () => {
    // Isolate one amber lamp against an unlit sky. Moving one metre off its
    // reflection must erase the glint, even at the same viewing angle.
    const code = await withParts(`
      struct G {
        fluid:vec4f, quicksilver:vec4f, lamps:array<vec4f,9>,
        lampAxis:array<vec4f,3>, lampWhite:array<vec4f,3>,
      }
      var<private> g:G;
      fn lightColor()->vec3f{return vec3f(0.);}
      fn ggx(n:vec3f,v:vec3f,r:f32,f:f32)->f32{return 0.;}
      fn environment(ray:vec3f,r:f32)->vec3f{return vec3f(0.);}
      @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
        if(id.x>=2u){return;}
        g.fluid.w=1.485;
        g.quicksilver=vec4f(3.061,.06,1.,0.);
        g.lamps[0]=vec4f(0.,0.,2.,1.);
        g.lamps[1].w=-1.;
        g.lamps[2].z=.2;
        g.lampWhite[0]=vec4f(1.,.5,.1,1.);
        let p=vec3f(f32(id.x),0.,0.);
        let n=vec3f(0.,0.,1.);
        let pool=silverLight(p,n,n,.06,vec3f(0.),1.);
        result[id.x]=vec4f(silverBead(p,n,n,1.),pool.r);
      }`, 'water-light', 'common')
    const [r, g, b, pool, ...off] = await shaderProof(process.env.CASCADE_DAWN, code, 2, 1)
    assert.ok(r > 0)
    close(r, pool)
    close(g, r * .5)
    close(b, r * .1)
    assert.deepEqual(off, [0, 0, 0, 0])
  })

if (process.env.CASCADE_DAWN)
  test('GPU Fresnel and angular peaks agree with the optical references', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: MapMode } = globals
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const { renderer, output, rig, sim, device: audit, maps, s } = setup()
    try {
      const shader = renderer.p.spray.vertex.module.code
      const module = device.createShaderModule({
        code:
          shader +
          `
    @group(0) @binding(10) var<storage,read_write> power:array<vec4f>;
    @compute @workgroup_size(64) fn checkSilver(@builtin(global_invocation_id) id:vec3u){
      let mu=f32(id.x)/4095.;
      power[id.x]=vec4f(metalPower(mu),bowLobe(mu,g.bowOne.xyz));
    }`,
      })
      const compute = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'checkSilver' },
      })
      const size = 16 * 4096
      const globalsBuffer = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const values = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
      const group = device.createBindGroup({
        layout: compute.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: globalsBuffer } },
          { binding: 10, resource: { buffer: values } },
        ],
      })
      let error = 0
      for (const [ior, metalK] of [
        [1.485, 3.061],
        [1.333, 0.05],
        [2.5, 8],
        [1, 8],
        [1.49, 0.48],
      ]) {
        audit.log.uniforms.length = 0
        renderer.render(output, rig, sim, { ...s, ior, metalK }, 0)
        const globals = audit.log.uniforms.find((u) => u.length === globalsLength)
        device.queue.writeBuffer(globalsBuffer, 0, globals)
        const command = device.createCommandEncoder()
        const pass = command.beginComputePass()
        pass.setPipeline(compute)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(64)
        pass.end()
        command.copyBufferToBuffer(values, 0, read, 0, size)
        device.queue.submit([command.finish()])
        await read.mapAsync(MapMode.READ)
        const power = new Float32Array(read.getMappedRange())
        const peaks = [-1, -1, -1]
        for (let i = 0; i < 4096; i++) {
          error = Math.max(error, Math.abs(power[4 * i] - m.conductorFresnel(i / 4095, ior, metalK)))
          if (ior === 1.333)
            for (let j = 0; j < 3; j++)
              if (peaks[j] === -1 || power[4 * i + 1 + j] > power[4 * peaks[j] + 1 + j]) peaks[j] = i
        }
        if (ior === 1.333)
          for (let j = 0; j < 3; j++)
            close(peaks[j] / 4095, Math.cos(m.bowAngle(ior + m.dispersion[j], 1)), 1 / 4095)
        read.unmap()
      }
      assert.ok(error < 0.00005, `max power error ${error}`)
      console.info('20,480 conductor angles · max power error', error)
    } finally {
      device.destroy()
      renderer.destroy()
      output.destroy()
      maps.destroy()
    }
  })

test('sheet tessellation is bounded, invisible layers are skipped and mixed water keeps its back surface', () => {
  const { device, output, rig, renderer, sim, maps, s } = setup({ sideJets: 0, reflection: 0 })
  try {
    for (const [quality, base, cap] of [
      ['Low', 44, 44],
      ['High', 88, 152],
      ['Ultra', 152, 304],
    ]) {
      const grids = new Set()
      for (let i = 0; i <= 1000; i++) {
        const state = { ...s, quality, sheetTessellation: i / 250 - 1 }
        const n = m.sheetGrid(state)
        assert.equal(m.sheetGrid(state, true), 32)
        assert.ok(n >= base / 2 && n <= cap && n % 2 === 0)
        grids.add(n)
      }
      assert.ok(grids.size <= 7)
      assert.equal(m.sheetGrid({ ...s, quality, sheetTessellation: 1 }), base)
      assert.equal(Math.max(...grids), cap)
      for (const [liquid, liquidB, liquidMix, layers] of [
        ['Water', 'Honey', 0, 3],
        ['Honey', 'Maple syrup', 10, 1],
        ['Honey', 'Water', 1, 3],
        ['Water', 'Liquid metal', 100, 1],
        ['Liquid metal', 'Water', 0, 1],
        ['Maple syrup', 'Oil', 0, 1],
        ['Molasses', 'Water', 0, 1],
        ['Oil', 'Water', 0, 3],
      ]) {
        const state = { ...s, ...m.withLiquid(liquid), liquidB, liquidMix, quality, sheetTessellation: 2 }
        device.log.draws.length = 0
        renderer.render(output, rig, sim, state, 0)
        const falls = device.log.draws.filter(([name]) => name === 'fallsVS')
        assert.ok(
          falls.every((row) => row[2] === 6 * cap ** 2),
          quality,
        )
        assert.equal(
          falls.reduce((total, row) => total + row[3], 0),
          layers,
          [quality, liquid, liquidB, liquidMix].join(' / '),
        )
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})
test('rainbow geometry and density are reproducible across rain, fog and moonlight', () => {
  const s = {
    ...m.defaults,
    ior: 1.333,
    bowGain: 1.5,
    bowVeil: 1,
    bowIridescence: 0.7,
    bowDiameter: 0.5,
    bowRadius: 0.82,
    bowGap: 2,
    bowTurn: 9,
    bowTilt: -6,
    bowRain: 1.2,
    rain: 50,
  }
  close(m.fringeSpacing(s), 0.64)
  close(m.fringeSpacing({ ...s, bowDiameter: 0.0625 }), 2.56)
  const optics = m.equations(s, 1).Optics
  close(optics.find((row) => row.label === 'Fringe spacing').value, 0.64)
  const angle = Math.PI / 180
  for (const sun of [-180, 0, 41, 170]) {
    const vector = m.bowSource({ ...s, sun })
    close(Math.hypot(...vector), 1)
    close(vector[1], Math.sin((s.elevation + 6) * angle))
    close(vector[0], Math.sin((sun + 9) * angle) * Math.cos((s.elevation + 6) * angle))
  }
  for (const n of [1, 2]) {
    const a = m.bowAngle(s.ior, n)
    close(m.sprayAngle(s, 0, n), 0.82 * a + (n === 2 ? 2 * angle : 0))
  }
  const { device, renderer, sim, output, maps, rig } = setup()
  try {
    for (const weather of ['Rain', 'Drizzle', 'Sideways rain', 'Hail', 'Snow', m.defaults.weather]) {
      const state = { ...s, weather }
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 0)
      const data = device.log.uniforms.find((u) => u.length === globalsLength)
      packed(data, 'prismSource', [...m.bowSource(state), 1])
      packed(data, 'prismCenter', [s.bowX, s.bowLift, s.bowZ, s.bowPatch])
      packed(data, 'prismExtent', [1 / s.bowSpan, 1 / s.bowHeight, 1 / s.bowDepth, s.bowTravel])
      const rain = ['Rain', 'Drizzle', 'Sideways rain'].includes(weather)
      packed(data, 'prismAir', [s.bowDark, s.bowFill, s.bowEchoWidth, rain ? 0.6 : 0])
      packed(data, 'prismWave', [0.7, 0.64 * angle, s.bowScatter, 0])
      packed(data, 'prismColor', [s.bowSaturation, s.bowHue * angle, s.bowPolar, s.bowAxis * angle])
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

if (process.env.CASCADE_DAWN)
  test('GPU mist bows separate red and violet, preserve the dark gap, filter fringes and respect darkness', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: MapMode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, device: audit, sim, output, maps, rig, s } = setup()
    try {
      const module = device.createShaderModule({
        code:
          renderer.p.output.vertex.module.code +
          `
        @group(0) @binding(22) var<storage,read_write> ring:array<vec4f>;
        @compute @workgroup_size(64) fn measureRainbow(@builtin(global_invocation_id) id:vec3u) {
          let theta = (.01*f32(id.x)+24.)*PI/180.;
          let v = vec3f(sin(theta),0.,cos(theta));
          let power = select(1.,0.,id.y==2u);
          let pixel = select(.00001,.03,id.y==1u);
          ring[id.x+4096u*id.y]=prismPair(v,vec3f(0.,0.,1.),vec3f(1.),power,pixel);
        }
      `,
      })
      const pipe = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'measureRainbow' },
      })
      const size = 16 * 4096 * 3
      const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const values = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
      const group = device.createBindGroup({
        layout: pipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniform } },
          { binding: 22, resource: { buffer: values } },
        ],
      })
      const clear = {
        ...s,
        ior: 1.333,
        bowRadius: 1,
        bowChroma: 1,
        bowGap: 0,
        bowEcho: 0.6,
        bowEchoWidth: 1,
        bowWidth: 0.25,
        bowDiameter: 0.29,
        bowDark: 0.52,
        bowPolar: 0,
        bowFill: 0,
        bowIridescence: 0,
        bowHue: 0,
        bowSaturation: 1,
      }
      async function sample(patch) {
        audit.log.uniforms.length = 0
        renderer.render(output, rig, sim, { ...clear, ...patch }, 0)
        device.queue.writeBuffer(
          uniform,
          0,
          audit.log.uniforms.find((u) => u.length === globalsLength),
        )
        const command = device.createCommandEncoder()
        const pass = command.beginComputePass()
        pass.setPipeline(pipe)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(64, 3)
        pass.end()
        command.copyBufferToBuffer(values, 0, read, 0, size)
        device.queue.submit([command.finish()])
        await read.mapAsync(MapMode.READ)
        const result = new Float32Array(read.getMappedRange().slice(0))
        read.unmap()
        assert.ok(result.every(Number.isFinite))
        assert.ok(result.subarray(4096 * 8).every((x) => x === 0))
        return result
      }
      const colors = await sample({})
      const peak = (c, a, b) => {
        let best = a
        for (let i = a; i < b; i++) if (colors[4 * i + c] > colors[4 * best + c]) best = i
        assert.ok(colors[4 * best + c] > 0.09)
        return best
      }
      assert.ok(peak(0, 1300, 2000) > peak(2, 1300, 2000))
      assert.ok(peak(0, 2400, 3200) < peak(2, 2400, 3200))
      close(colors[4 * 2200 + 3], 0.52)
      const single = await sample({ bowEcho: 0 })
      assert.ok(single.subarray(2200 * 4, 4096 * 4).every((x) => x === 0))
      const white = await sample({ bowChroma: 0 })
      for (let i = 0; i < 4096; i++) {
        close(white[4 * i], white[4 * i + 1])
        close(white[4 * i], white[4 * i + 2])
      }
      const fringes = await sample({ bowIridescence: 1.2, bowScatter: 0, bowChroma: 0 })
      const roughness = (offset) => {
        let total = 0
        for (let i = 1300; i < 1670; i++)
          total += Math.abs(fringes[(i + offset) * 4] - fringes[(i + offset + 1) * 4])
        return total
      }
      assert.ok(roughness(0) > 0.1 && roughness(4096) < 0.3 * roughness(0))
    } finally {
      device.destroy()
      renderer.destroy()
      output.destroy()
      maps.destroy()
    }
  })

if (process.env.CASCADE_DAWN)
  test('pool refraction keeps the first solid crossing and distinguishes both kinds of miss', async () => {
    // The bed is 4.4 m from the eye. A strip in front is either a solid
    // post or floating ice. The steeper ray leaves the picture first.
    const code = await withParts(`
      struct G { eye:vec4f, pool:vec4f, fx:vec4f }
      var<private> g:G;
      var<private> scene:u32;
      fn project(p:vec3f)->vec2f{return vec2f(.5+p.x/p.z,.5);}
      fn point(uv:vec2f,z:f32)->vec3f{return vec3f((uv.x-.5)*z,0.,z);}
      fn strip(uv:vec2f)->bool{return uv.x>.58&&uv.x<.68;}
      fn readDepth(uv:vec2f)->f32{
        if(scene>=3u){return 20.;}
        return select(4.4,2.8,scene>0u&&strip(uv));
      }
      fn floe(uv:vec2f)->bool{return scene==2u&&strip(uv);}
      @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
        if(id.x>=10u){return;}
        scene=id.x%5u;
        g.fx.w=1.+f32(id.y);
        let budget=select(1.,.7,id.x>=5u);
        let dir=normalize(vec3f(select(.4,1.,scene==4u),0.,1.));
        result[10u*id.y+id.x]=vec4f(trace(vec3f(0.,0.,2.),dir,2.4,budget),0.);
      }`, 'pool')
    const data = await shaderProof(process.env.CASCADE_DAWN, code, 10, 4)
    for (const [level, samples] of [10, 18, 28, 40].entries()) {
      for (let i = 0; i < 10; i++) {
        const scene = i % 5
        const steps = Math.round(samples * (i < 5 ? 1 : .7))
        const [u, v, hit] = data.subarray((level * 10 + i) * 4)
        const slope = scene === 4 ? 1 : .4
        const length = Math.hypot(slope, 1)
        const project = t => .5 + slope * t / (2 * length + t)
        close(v, .5)
        assert.equal(hit, +(scene < 3))
        if (scene === 3) {
          close(u, project(.63))
          continue
        }
        // The first sample past the plane (or the screen edge) and
        // the preceding one bracket the analytic intersection.
        const distance = (scene === 4 ? 2 : scene === 1 ? .8 : 2.4) * length
        const step = Math.ceil(steps * Math.sqrt(distance / 9.396))
        const hi = 9.396 * (step / steps) ** 2
        const lo = 9.396 * ((step - 1) / steps) ** 2
        const width = (hi - lo) / (level === 0 ? 8 : 32)
        close(u, project(scene === 4 ? hi : lo + Math.floor((distance - lo) / width) * width))
      }
    }
  })
