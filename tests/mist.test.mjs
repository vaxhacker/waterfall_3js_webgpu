import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nativeGpu } from './native-gpu.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const misty = { realPlume: 1, realVeil: 1 }
function draw({ device, renderer, output, rig, sim }, s) {
  const { log } = device
  log.draws.length = log.dispatches.length = 0
  renderer.render(output, rig, sim, s, 1)
  const names = [...log.dispatches.map(([step]) => step), ...log.draws.map(([, fragment]) => fragment)]
  return names.filter((name) => name?.startsWith('mist'))
}
const seconds = (sim, s, time) => {
  const end = sim.time + time
  while (sim.time < end) sim.tick(s)
}

test('mist runs only for flowing photographic water that asks for it', async () => {
  const ctx = setup({ quality: 'High' })
  const { s, sim, renderer, maps, output } = ctx
  try {
    sim.tick(s)
    assert.deepEqual(draw(ctx, s), [], 'nothing runs at the default settings')
    assert.deepEqual(draw(ctx, { ...s, realHeight: 60, realGlow: 1 }), [], 'height and glow need no pass')
    assert.deepEqual(draw(ctx, { ...s, ...misty }), [], 'nothing runs while its passes compile')
    await renderer.looks.pending
    const steps = draw(ctx, { ...s, ...misty })
    for (const step of ['mistPlace', 'mistSettle', 'mistFit', 'mistMarch', 'mistLayerFS', 'mistSprayFS'])
      assert.ok(steps.includes(step), step)
    for (const other of [{ liquid: 'Honey' }, { freeze: 100 }, { look: 'Comic ink' }])
      assert.deepEqual(draw(ctx, { ...s, ...misty, ...other }), [], JSON.stringify(other))
    draw(ctx, s)
    const { live } = ctx.device.log
    draw(ctx, { ...s, ...misty })
    assert.ok(ctx.device.log.live > live, 'the mist holds its own buffers and textures')
    draw(ctx, s)
    assert.equal(ctx.device.log.live, live, 'and gives them back when it is turned off')
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('a dry lip spills its own mist without a plume, liquid or spray', async () => {
  const settings = { flow: 0, mist: 0, spray: 0, impactMist: 0, groundFog: 0, quality: 'High' }
  const ctx = setup(settings)
  const { s, sim, renderer, maps, output, device: { log } } = ctx
  const spill = { ...s, mistfall: 1.35, mistfallSpeed: .75, mistfallWidth: 1.24, mistfallSpread: 4 }
  try {
    sim.tick(s)
    assert.equal(s.mistfall, 0)
    assert.deepEqual(draw(ctx, s), [])
    assert.deepEqual(draw(ctx, spill), [], 'wait for the grid before exposing its density')
    await renderer.looks.pending
    for (const patch of [{}, { freeze: 100 }, { look: 'Comic ink', liquid: 'Honey', ...misty }]) {
      log.uniforms.length = 0
      const steps = draw(ctx, { ...spill, ...patch })
      assert.ok(steps.includes('mistMarch') && steps.includes('mistLayerFS'))
      const frame = log.uniforms.find(u => u.length === globalsLength)
      assert.deepEqual(readGlobal(frame, 'mistfall'), [1.35, .75, 1.24, 4].map(Math.fround))
      assert.deepEqual(readGlobal(frame, 'realLand').slice(2), [0, 0])
    }
    assert.deepEqual(draw(ctx, s), [], 'off releases the pass even after an edit')
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(log.live, 0)
})

test('a mistfall and impact mist share the grid and keep separate strengths', () => {
  const ctx = setup({ ...misty, mistfall: .65, mist: 50, flow: 9, quality: 'High' })
  const { s, sim, renderer, maps, output, device: { log } } = ctx
  try {
    sim.tick(s)
    const steps = draw(ctx, s)
    assert.equal(steps.filter(name => name === 'mistPlace').length, 1)
    const frame = log.uniforms.find(u => u.length === globalsLength)
    assert.equal(readGlobal(frame, 'mistfall')[0], Math.fround(.65))
    assert.deepEqual(readGlobal(frame, 'realLand').slice(2), [1, 1])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('Farbank sends a held landing and independent pool heading to dry and mixed scenes', () => {
  const path = {
    mistfallSource: -.72, mistfallAim: 2.2, mistfallThrow: .65, mistfallDirected: 1,
    mistfallHeading: -45, mistfallCurl: .4, mistfall: .8,
  }
  const ctx = setup({ ...path, flow: 0, quality: 'High' })
  const { s, sim, renderer, maps, output, device: { log } } = ctx
  try {
    for (const [mistfallSpeed, wind, flow] of [[.2, 4, 0], [2.5, -4, 7]]) {
      const scene = { ...s, mistfallSpeed, wind, flow }
      log.uniforms.length = 0
      sim.tick(scene)
      assert.ok(draw(ctx, scene).includes('mistMarch'))
      const frame = log.uniforms.find(u => u.length === globalsLength)
      assert.deepEqual(readGlobal(frame, 'mistfallRoute'), [-.72, 2.2, .65, 1].map(Math.fround))
      assert.deepEqual(readGlobal(frame, 'mistfallPool'), [-Math.SQRT1_2, Math.SQRT1_2, .4, 0].map(Math.fround))
      assert.equal(readGlobal(frame, 'mistfall')[1], Math.fround(mistfallSpeed))
      assert.equal(scene.wind, wind)
      assert.equal(scene.flow, flow)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('Farbank follows either river edge or the lower shores without enabling the falls', () => {
  const ctx = setup({
    riverEnabled: true, riverLength: 15, meander: 1.3, mistfallBankLeft: .9, mistfallBankWidth: 1.55,
    mistfallBankHeight: .72, flow: 0, groundFog: 0, quality: 'High',
  })
  const { s, sim, renderer, maps, output, device: { log } } = ctx
  try {
    for (const [left, right, riverEnabled, fall] of [[.9, 0, true, 0], [0, 1.2, true, 0], [.5, .7, false, 1]]) {
      const scene = { ...s, mistfallBankLeft: left, mistfallBankRight: right, riverEnabled, mistfall: fall }
      log.uniforms.length = 0
      sim.tick(scene)
      const steps = draw(ctx, scene)
      // The main camera and its reflection march the same volume.
      assert.equal(steps.filter(name => name === 'mistPlace').length, 1)
      assert.equal(steps.filter(name => name === 'mistMarch').length, 2)
      const frame = log.uniforms.find(u => u.length === globalsLength)
      assert.deepEqual(readGlobal(frame, 'bankMist'), [left, right, 1.55, .72].map(Math.fround))
      assert.equal(readGlobal(frame, 'channel')[0] > 0, riverEnabled)
      assert.equal(readGlobal(frame, 'mistfall')[0], fall)
      assert.deepEqual(readGlobal(frame, 'realLand').slice(2), [0, 0])
    }
    assert.deepEqual(draw(ctx, { ...s, mistfallBankLeft: 0 }), [])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(log.live, 0)
})

test('mistfall settings survive scene files and edited links, older scenes stay clear', async () => {
  const patch = {
    mistfall: 1.35, mistfallSpeed: .75, mistfallWidth: 1.24, mistfallSpread: 4,
    mistfallSource: .8, mistfallAim: -3.1, mistfallThrow: 2.5,
    mistfallHeading: 75, mistfallDirected: 1, mistfallCurl: 1.2,
    mistfallBankLeft: 1.35, mistfallBankRight: .22, mistfallBankWidth: 1.5, mistfallBankHeight: .6,
  }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON({ ...m.preset(0), ...patch, flow: 0 }, rig, sim, 0)
  const link = await m.shareURL(saved, 'https://example.org/')
  for (const data of [saved, await m.readShare(new URL(link).hash)]) {
    const { settings } = m.restoreScene(data, rig, sim)
    for (const [key, value] of Object.entries(patch)) assert.equal(settings[key], value, key)
    assert.equal(settings.flow, 0)
  }
  const legacy = JSON.parse(saved)
  const initialPath = {
    mistfallSource: 0, mistfallAim: 0, mistfallThrow: 1.35,
    mistfallHeading: 0, mistfallDirected: 0, mistfallCurl: 1,
    mistfallBankLeft: 0, mistfallBankRight: 0, mistfallBankWidth: 1.2, mistfallBankHeight: .85,
  }
  for (const key of Object.keys(initialPath)) delete legacy.settings[key]
  const original = m.restoreScene(JSON.stringify(legacy), rig, sim).settings
  assert.equal(original.mistfall, patch.mistfall)
  for (const [key, value] of Object.entries(initialPath)) assert.equal(original[key], value, key)
  for (const key of Object.keys(patch)) delete legacy.settings[key]
  const old = m.restoreScene(JSON.stringify(legacy), rig, sim).settings
  assert.equal(old.mistfall, 0)
  assert.equal(old.mistfallSpeed, 1)
})

test('drifting air sees the depth behind it, and no pass writes that depth meanwhile', () => {
  const ctx = setup({ quality: 'High' })
  const { s, device, renderer, output, maps, rig, sim } = ctx
  const encoder = device.createCommandEncoder, drawn = []
  device.createCommandEncoder = () => {
    const cmd = encoder()
    return { ...cmd, beginRenderPass(spec) {
      const pass = cmd.beginRenderPass(spec), depth = spec.depthStencilAttachment
      let shader, seen
      return { ...pass,
        setPipeline(p) { shader = p.fragment?.entryPoint; pass.setPipeline(p) },
        setBindGroup(id, group) { if (id === 1) seen = group.entries.find(e => e.binding === 2)?.resource; pass.setBindGroup(id, group) },
        draw(...args) { drawn.push({ shader, depth, seen }); pass.draw(...args) },
        drawIndexed(...args) { drawn.push({ shader, depth, seen }); pass.drawIndexed(...args) },
      }
    } }
  }
  try {
    // Glass drops write depth after the mist, and a campfire before it.
    for (const patch of [{}, { fire: true }]) {
      drawn.length = 0
      renderer.render(output, rig, sim, m.validateSettings({ ...s, impactMist: 40, reflection: 100, ...patch }), 1)
      const air = drawn.filter(({ shader }) => shader === 'moteFS' || shader === 'particleFS')
      const direct = air.filter(({ seen, depth }) => seen?.texture === depth.view.texture)
      assert.ok(direct.some(({ shader }) => shader === 'moteFS') && direct.some(({ shader }) => shader === 'particleFS'))
      assert.ok(direct.every(({ depth }) => depth.depthReadOnly))
      const mirrored = air.filter((one) => !direct.includes(one))
      assert.ok(mirrored.every(({ seen }) => seen?.texture.width === 1), 'the mirror gets an empty depth')
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('mist outlives the water that made it and clears from the pool up', () => {
  // The times below are for water that falls at its normal speed.
  const s = m.validateSettings({ ...m.preset(0), ...misty, flow: 20, pulse: 0, fallDirection: 1 })
  const dry = { ...s, flow: 0 }
  const sim = new m.Simulation()
  seconds(sim, s, 1)
  assert.ok(sim.transit.snapshot().mist.every((q) => Math.abs(q - 20) < .001), 'steady water, steady mist')
  seconds(sim, dry, m.fallTime(s) + 6)
  const { mist } = sim.transit.snapshot()
  assert.ok(mist[3] < .05 * 20, 'air from two seconds ago is clear')
  assert.ok(mist.at(-1) > .8 * 20, 'air from twelve seconds ago is not')
  assert.ok(mist.every((q, i) => !i || q >= mist[i - 1]))
  assert.ok(sim.transit.lingering)
  seconds(sim, dry, 30)
  assert.ok(!sim.transit.lingering, 'nothing is left to draw')
  const plain = new m.Simulation()
  seconds(plain, { ...s, realPlume: 0, realVeil: 0 }, 1)
  assert.equal(plain.transit.snapshot().mist, undefined, 'without mist nothing is kept')
})

test('a saved scene brings its mist back exactly', () => {
  const s = m.validateSettings({ ...m.preset(0), ...misty })
  const dry = { ...s, flow: 0 }
  const rig = new m.CameraRig()
  const sim = new m.Simulation()
  seconds(sim, s, .5)
  seconds(sim, dry, 3)
  const saved = m.sceneJSON(dry, rig, sim, 0)
  const copy = new m.Simulation()
  m.restoreScene(saved, new m.CameraRig(), copy)
  assert.deepEqual(copy.transit.snapshot(), sim.transit.snapshot())
  assert.deepEqual(copy.transit.mistUniforms(s), sim.transit.mistUniforms(s))
  seconds(sim, dry, .5)
  seconds(copy, dry, .5)
  assert.deepEqual(copy.transit.snapshot(), sim.transit.snapshot())
  for (const wrong of [[1, 2, 3], Array(24).fill(-1)]) {
    const bad = JSON.parse(saved)
    bad.physics.transit.mist = wrong
    assert.throws(() => m.restoreScene(JSON.stringify(bad), new m.CameraRig(), copy))
  }
})

test('settling mist and its receivers share the sunlight gate and delayed supply', () => {
  const { renderer, maps, output } = setup()
  try {
    const { p } = renderer
    const rock = p.rocks.fragment.module.code
    const water = p.poolWater(false, false).fragment.module.code
    const gate = /fn sprayShadowEnabled\(\)->bool\{[^}]+\}/
    const enabled = rock.match(gate)?.[0]
    assert.ok(enabled)
    assert.equal(water.match(gate)?.[0], enabled)
    for (const fog of [false, true]) {
      const plan = p.mist('clear', fog)
      const place = plan.step('place').compute.module.code
      assert.equal(place.includes('mistField.rows[i].veil=veil'), fog)
      const settle = plan.step('settle').compute.module.code
      const march = plan.step('march').compute.module.code
      assert.equal(settle.match(gate)?.[0], enabled)
      assert.ok(settle.includes('if(sprayShadowEnabled())'))
      assert.ok(settle.includes('mistSupply(e.age)'))
      assert.ok(march.includes('mistSupply(e.age)'))
      assert.ok(!march.includes('var<storage,read> sprayDepth'))
      assert.ok(!settle.includes('var<storage,read> sprayDepth'))
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

if (process.env.CASCADE_DAWN)
  test('the veil clears down the sheet before the last water lands', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: M } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const ctx = setup({ ...m.preset(130), flow: 21.7, pulse: 0, fallDelay: .79 })
    const { s, sim, renderer, maps, output } = ctx
    try {
      const code = `${renderer.p.mist('clear').step('place').compute.module.code}
        @group(0) @binding(10) var<storage,read_write> rows:array<MistRow,9>;
        @compute @workgroup_size(1) fn sampleRow(@builtin(global_invocation_id) id:vec3u){
          let flow=sqrt(max(0.,mistFeed(0.))/10.5);
          rows[id.x]=mistOutline(MIST_DROP*(1.-f32(id.x)/8.),flow);
        }`
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'sampleRow' },
      })
      const size = 9 * 48
      const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const buffer = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: uniform } }, { binding: 10, resource: { buffer } }],
      })
      async function weights(settings) {
        ctx.device.log.uniforms.length = 0
        draw(ctx, settings)
        device.queue.writeBuffer(uniform, 0, ctx.device.log.uniforms.find(u => u.length === globalsLength))
        const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(9)
        pass.end()
        cmd.copyBufferToBuffer(buffer, 0, read, 0, size)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(M.READ)
        const data = new Float32Array(read.getMappedRange())
        const veil = Array.from({ length: 9 }, (_, i) => data[i * 12 + 7])
        read.unmap()
        return veil
      }
      seconds(sim, s, 1)
      assert.deepEqual(await weights(s), Array(9).fill(1))
      const dry = { ...s, flow: 0 }
      seconds(sim, dry, 3.5)
      const veil = await weights(dry)
      assert.ok(veil[0] === 0 && veil[4] < .5 && veil[8] === 1, JSON.stringify(veil))
      assert.ok(veil.every((q, i) => !i || q >= veil[i - 1]))
      seconds(sim, dry, 4)
      assert.deepEqual(await weights(dry), Array(9).fill(0))
    } finally {
      renderer.destroy()
      output.destroy()
      maps.destroy()
      device.destroy()
    }
  })

if (process.env.CASCADE_DAWN)
  test('a near bank leaves samples on the distant curtain at Low quality', async () => {
    const code = await withParts(`
      struct Controls { mistfall: vec4f, bankMist: vec4f }
      var<private> g: Controls;
      @group(0) @binding(0) var<storage,read_write> depths: array<vec4f>;
      @compute @workgroup_size(32)
      fn proof(@builtin(global_invocation_id) id: vec3u) {
        if (id.x > 24u) { return; }
        g.mistfall.x = f32(id.y & 1u);
        g.bankMist.y = f32(id.y >> 1u);
        let span = mistSpan(.25, 18.25, true);
        let s = f32(id.x) / 24.;
        let w = mistSlice(s, span);
        depths[25u * id.y + id.x] = vec4f(w, mistFraction(w, span), mistFraction(0., span), mistFraction(22., span));
      }
    `, 'common', 'mist')
    const data = await shaderProof(process.env.CASCADE_DAWN, code, 25, 4)
    for (let mode = 0; mode < 4; mode++) {
      for (let i = 0; i <= 24; i++) {
        const start = 4 * (25 * mode + i)
        const [w, fraction, front, back] = data.slice(start, start + 4)
        // Ordinary spray keeps its close-up spacing. At this depth range
        // Farbank should never leave more than 75 cm between samples.
        const expected = mode ? .25 + .75 * i : .25 * 73 ** (i / 24)
        assert.ok(Math.abs(w - expected) < .001, JSON.stringify({ mode, i, w }))
        assert.ok(Math.abs(fraction - i / 24) < .0001)
        assert.equal(front, 0)
        assert.equal(back, 1)
      }
    }
  })
