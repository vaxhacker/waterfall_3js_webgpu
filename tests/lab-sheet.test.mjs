// Probe the falling-sheet experiment with Node. CASCADE_DAWN adds shader readback.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { readShader, shaderFunction, withParts } from './wgsl-parts.mjs'
import { shaderProof } from './shader-proof.mjs'

const curtain = {
  look: 'Photorealistic', quality: 'High', waterfallShape: 'Curtain', riverEnabled: false, flow: 10.5,
  lip: 1.1, fallFlutter: 1, breakup: 1.05, fallChunks: 1.1, airPath: .92, airPockets: 1.28,
  sideJets: 0, freeze: 0, frameX: -.72, frameY: 3.7, frameZ: -1.8, frameYaw: 9, framePitch: 0, frameRadius: 8.5,
}

test('the experiment uses one spare word and no extra draw or dispatch', async () => {
  const { s, sim, renderer, output, rig, device: { log }, maps } = setup(curtain)
  try {
    sim.tick(s)
    function draw(patch) {
      log.uniforms.length = log.draws.length = log.dispatches.length = 0
      renderer.render(output, rig, sim, { ...s, ...patch }, 0)
      const data = log.uniforms.find(u => u.length === globalsLength)
      return {
        detail: readGlobal(data, 'finishDetail'),
        jet: readGlobal(data, 'jetSection'),
        draws: log.draws.length,
        dispatches: log.dispatches.length,
      }
    }
    draw({})
    await renderer.looks.pending
    const baseline = draw({})
    assert.equal(baseline.detail[3], 0)
    for (const amount of [1, .5, 0]) {
      const actual = draw({ labSheet: amount })
      assert.equal(actual.detail[3], amount)
      actual.detail[3] = 0
      assert.deepEqual(actual, baseline)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

const falls = readShader('falls')
const helper = shaderFunction(falls, 'foldFront')
const smoothstep = (low, high, x) => {
  const y = Math.max(0, Math.min(1, (x - low) / (high - low)))
  return y * y * (3 - 2 * y)
}
const mix = (x, y, u) => (1 - u) * x + u * y
// Evaluate the scalar WGSL body in double precision, then verify it on Dawn.
const fn = new Function('smoothstep', 'mix', 'front', 'ridge', 't', 'gas', 'strength', helper.slice(helper.indexOf('{')))
const fold = (...args) => fn(smoothstep, mix, ...args)

test('bubble breakup and highlights use the same original coordinate and flight lane', () => {
  const body = shaderFunction(falls, 'sheetUnbroken')
  const mesh = shaderFunction(falls, 'sheetWhole')
  assert.match(mesh, /waterRidge\(s.x\+stripe,laneTime\)/)
  assert.match(body, /ridge=waterRidge\(r.source.y,lane\)/)
  assert.match(body, /cataract\(r,ridge,/)
  assert.match(body, /foldFront\(front,ridge.x,t,section.y,strength\)/)
  assert.doesNotMatch(readShader('cataract'), /waterRidge\(/)
  assert.match(body, /g.finishDetail.w>0\.&&inSheet&&r.source.x<\.5&&r.ledge.x<=0\./)
  assert.match(body, /\(1\.-clearJet\)\*openWater\(\)/)
})

test('aeration stays bounded, fades at both ends and follows mixed-air thickness', () => {
  for (const u of [0, .2, .5, .95, 1]) {
    for (const r of [-.5, -.2, 0, .2, .5]) {
      for (const [t, gas, strength] of [[0, .5, 1], [.025, .5, 1], [1, .5, 1], [.5, 0, 1], [.5, 1, 1], [.5, .5, 0]]) {
        assert.equal(fold(u, r, t, gas, strength), u)
      }
    }
  }
  const peaks = []
  for (const flow of [6.5, 10.5, 16]) {
    const s = { ...m.preset(0), ...curtain, flow }
    let max = 0, peak = 0
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000
      const gas = m.jetSection(s, t, flow).voidFraction
      const lo = fold(.5, -.5, t, gas, 1)
      const hi = fold(.5, .5, t, gas, 1)
      assert.ok(lo >= 0 && hi <= 1 && lo <= hi)
      assert.ok(Math.abs(lo + hi - 1) < 1e-12)
      if (hi - lo > max) { max = hi - lo; peak = t }
    }
    assert.ok(max > .5 && max <= .84000001)
    peaks.push(peak)
    console.log('flow, fraction of flight at strongest response, range', flow, peak, max)
  }
  assert.ok(peaks[0] < peaks[1] && peaks[1] <= peaks[2])
})

test('Dawn evaluates the same mixing curve across the flight', { skip: !process.env.CASCADE_DAWN }, async () => {
  const code = await withParts(`
    @group(0) @binding(0) var<storage,read_write> result: array<vec4f>;
    @compute @workgroup_size(32)
    fn proof(@builtin(global_invocation_id) id: vec3u) {
      let t = f32(id.x) / 63.;
      let gas = f32(id.y) / 8.;
      result[id.y * 64u + id.x] = vec4f(
        foldFront(.5, -.5, t, gas, 1.),
        foldFront(.5, .5, t, gas, 1.),
        foldFront(.2, .17, t, gas, .5),
        foldFront(.7, -.17, t, gas, 0.),
      );
    }`, 'falls')
  const data = await shaderProof(process.env.CASCADE_DAWN, code, 64, 9)
  for (let j = 0; j < 9; j++) for (let i = 0; i < 64; i++) {
    const t = i / 63, gas = j / 8
    const ref = [fold(.5, -.5, t, gas, 1), fold(.5, .5, t, gas, 1), fold(.2, .17, t, gas, .5), .7]
    ref.forEach((v, k) => { assert.ok(Math.abs(data[4 * (64 * j + i) + k] - v) < 1e-5) })
  }
})
