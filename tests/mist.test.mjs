import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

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
