// Opt-in plume pilot. Set CASCADE_DAWN to include real WGSL readback.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, readGlobal, setup } from './gpu-commands.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

test('the roll is opt-in and shares the impact plume passes and the picture uniform', async () => {
  const { s, sim, renderer, output, rig, device: { log }, maps } = setup({
    quality: 'High', flow: 13, mist: 40, realPlume: 1.35, realPuffs: 1, realVeil: 0,
  })
  try {
    sim.tick(s)
    function draw(patch) {
      log.uniforms.length = log.draws.length = log.dispatches.length = 0
      renderer.render(output, rig, sim, { ...s, ...patch }, 1)
      const frame = log.uniforms.find(u => u.length === globalsLength)
      const steps = log.dispatches.map(([name]) => name).filter(n => n.startsWith('mist'))
      return { values: readGlobal(frame, 'mistfallPool'), steps }
    }
    draw({})
    await renderer.looks.pending
    const off = draw({})
    const on = draw({ labMist: 1 })
    assert.ok(on.steps.includes('mistMarch'))
    assert.deepEqual(on.steps, off.steps)
    assert.deepEqual(on.values.slice(0, 3), off.values.slice(0, 3))
    assert.equal(off.values[3], 0)
    assert.equal(on.values[3], Math.fround(1.3))
    assert.deepEqual(draw({ labMist: 0 }), off)
    for (const patch of [{ realPuffs: 0 }, { mist: 0 }, { realPlume: 0, mistfall: 1 }, { freeze: 100 }])
      assert.equal(draw({ labMist: 1, ...patch }).values[3], 0)
    assert.equal(draw({ labMist: .5, realPuffs: .5 }).values[3], Math.fround(.325))
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(log.live, 0)
})

// Reference plume in metres. L=.95 m, H=.51 m. Positive q is downwind of the jet.
function roll(q, y) {
  const v = 1.3 * Math.exp(-((q / .95) ** 2 + (y / .51) ** 2))
  return [v * (1 - 2 * (y / .51) ** 2), v * 2 * q * y / .95 ** 2]
}

test('air turns back above the pool with no added normal speed across the waterline', () => {
  assert.equal(roll(0, 0)[0], 1.3)
  assert.ok(roll(0, .6)[0] < 0)
  assert.ok(roll(.6, .4)[1] > 0 && roll(-.6, .4)[1] < 0)
  let maxDiv = 0
  const d = 1e-5
  for (let j = -40; j <= 40; j++) {
    const q = j / 20
    assert.ok(roll(q, 0)[1] === 0)
    for (let i = 1; i <= 40; i++) {
      const y = i / 20
      const div = (roll(q + d, y)[0] - roll(q - d, y)[0] + roll(q, y + d)[1] - roll(q, y - d)[1]) / (2 * d)
      maxDiv = Math.max(maxDiv, Math.abs(div))
    }
  }
  assert.ok(maxDiv < 2e-9, String(maxDiv))
  console.log('maximum |divergence| over 3240 points in the reference correction', maxDiv)
})

test('the actual GPU roll follows the landing axis and stops without incoming water', { skip: !process.env.CASCADE_DAWN }, async () => {
  const code = await withParts(`
    struct Controls { mistfallPool: vec4f }
    var<private> g: Controls;
    @group(0) @binding(0) var<storage,read_write> result: array<vec4f>;
    @compute @workgroup_size(32)
    fn proof(@builtin(global_invocation_id) id: vec3u) {
      var m: MistPlume;
      m.axis = select(vec2f(1.,0.),vec2f(0.,1.),id.y == 1u);
      m.wide = 1.5;
      m.top = 2.;
      m.skirt = .6;
      m.reach = 1.;
      m.life = 4.8;
      m.dense = 1.;
      m.flow = select(1.,0.,id.y == 2u);
      let q = (f32(id.x % 8u) - 3.) * .22;
      let y = f32(id.x / 8u) * .21;
      let p = vec3f(-m.axis.y * q, y, m.axis.x * q);
      g.mistfallPool.w = 0.;
      let old = mistDrift(p,m);
      g.mistfallPool.w = 1.3;
      result[32u * id.y + id.x] = vec4f(mistDrift(p,m) - old,1.);
    }`, 'mist')
  const data = await shaderProof(process.env.CASCADE_DAWN, code, 32, 3)
  for (let j = 0; j < 3; j++) for (let i = 0; i < 32; i++) {
    const [f, y] = roll((i % 8 - 3) * .22, Math.floor(i / 8) * .21)
    const expected = j === 0 ? [0, y, f] : j === 1 ? [-f, y, 0] : [0, 0, 0]
    expected.forEach((v, axis) => { assert.ok(Math.abs(data[(32 * j + i) * 4 + axis] - v) < 1e-5, [j, i, axis, v].join(' ')) })
  }
})
