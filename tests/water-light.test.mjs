import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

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
  const fields = [m.mercuryBank, m.lightBank].flatMap((b) => [
    ...b.fields,
    ...b.groups.flatMap((g) => g.fields),
  ])
  for (const key of Object.keys(m.waterLight.controls)) {
    assert.ok(m.assignable(key), key)
    assert.ok(m.waterLight.advice[key].length > 22)
    assert.ok(fields.includes(key), key)
  }
  for (const patch of Object.values(m.mercuryBank.recipes)) {
    const merged = m.applyPatch(
      { ...m.defaults, liquidB: 'Honey', liquidMix: 100 },
      { ...m.mercuryBank.base, ...patch },
    )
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
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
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
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, { ...s, quality, rayPrism, rayFocus }, 0)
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
  test('GPU Fresnel and angular peaks agree with the optical references', async () => {
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const { GPUBufferUsage: B, GPUMapMode: MapMode } = globals
    const gpu = create([])
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const { renderer, output, rig, sim, device: audit, maps, s } = setup()
    try {
      const shader = renderer.p.curtain.vertex.module.code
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
