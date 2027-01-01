import { compactShader } from '../build/shader-text.mjs'
// The water of the Basalt gorge: where it runs, where it lands, and that no other scene is touched by it.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { courseFiles, upperPoolVertices } from './packages/waterfall-core/src/gpu/gorge-water'
      export { pipelinePlan } from './packages/waterfall-core/src/gpu/pipelines'
      export { gorgeForm, landingZ, leaning, lowerDrop, lowerLipZ, upperLevel } from './packages/waterfall-core/src/sim/basalt-gorge'
      export { coursePoint, gorgePath, lowerPace, poolFlights } from './packages/waterfall-core/src/sim/gorge-flow'
      export { CascadeTransit, poolFeed, poolTravel } from './packages/waterfall-core/src/sim/cascade'
      export { riverFlow } from './packages/waterfall-core/src/sim/discharge'
      export { slideBlow } from './packages/waterfall-core/src/sim/slide-flow'
      export { liquidTint } from './packages/waterfall-core/src/sim/water-stain'
      export { liquids } from './packages/waterfall-core/src/sim/liquids'
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = m.preset(m.presets.findIndex(({ name }) => name === 'Multnomah Falls')), form = m.gorgeForm(scene)
const falls = await readFile('packages/waterfall-core/src/gpu/falls.wgsl', 'utf8'), own = await readFile('packages/waterfall-core/src/gpu/gorge-water.wgsl', 'utf8')
const text = m.courseFiles([falls]).join('\n')

test('the water runs down all the way, from the upper lip to the lower pool', () => {
  const at = m.gorgePath(scene, m.riverFlow(scene))
  for (const x of [-0.5, 0, 0.5]) {
    let before = at(x, 0)
    for (let t = 0.01; t <= 1.0001; t += 0.01) {
      const p = at(x, t)
      assert.ok(p.y <= before.y + 1e-9, `up at ${t.toFixed(2)}`)
      assert.ok(p.z >= before.z - 0.03, `back at ${t.toFixed(2)}`)
      assert.ok(Math.abs(p.x - before.x) < 0.2, `a jump at ${t.toFixed(2)}`)
      before = p
    }
    assert.ok(Math.abs(before.y) < 1e-6 && Math.abs(before.z - m.landingZ) < 1e-6)
  }
})

test('the lower fall takes less time than the upper one, less still when the height counts', () => {
  const pace = (realPace) => m.lowerPace({ realPace })
  assert.ok(Math.abs(pace(0) - Math.sqrt(m.lowerDrop / 6.4)) < 1e-9)
  assert.ok(Math.abs(pace(1) - Math.sqrt(21 / 165)) < 1e-9)
  assert.ok(pace(0.5) < pace(0) && pace(0.5) > pace(1))
})

test('the pool between the falls lies over its bed and reaches the lower lip', () => {
  const foot = m.coursePoint(scene, 0, 0, 1, 1), lip = m.coursePoint(scene, 1, 0, 0, 1)
  for (let v = 0; v <= 0.9; v += 0.05) {
    const z = foot.z + 0.25 + (lip.z - foot.z - 0.25) * v, x = -0.77 + 0.13 * v + m.leaning(z)
    assert.ok(form.top(x, z) < m.upperLevel - 0.05 * v + 0.005, `dry at z ${z.toFixed(2)}`)
  }
  assert.ok(Math.abs(m.upperLevel - lip.y) < 0.11)
})

test('the bowl behind the bridge opens around two staggered shelves and drains through a narrower notch', () => {
  const depth = (side, z) => m.upperLevel - form.top(-.71 + m.leaning(z) + side, z)
  function channelWidth(z) {
    let wet = 0
    for (let i = -70; i <= 70; i++) if (depth(i * .02, z) > .05) wet += .02
    return wet
  }
  assert.ok(channelWidth(-1.3) > 2 * channelWidth(1))
  for (const [side, z] of [[.67, -.28], [-.53, .42]]) {
    assert.ok(depth(0, z) > .24, 'clear centre')
    assert.ok(depth(side, z) < .09, 'stone at the waterline')
    assert.ok(depth(-side, z) > .15, 'open water opposite the shelf')
  }
})

test('the current gathers speed through the notch and meets each sheet across its full width', () => {
  const flight = 1 + m.poolFlights + m.lowerPace(scene)
  const path = m.gorgePath(scene, 10.5)
  for (const x of [-.5, 0, .5]) {
    const foot = m.coursePoint(scene, 0, x, 1, 1)
    const lip = m.coursePoint(scene, 1, x, 0, 1)
    const at = u => path(x, (1 + m.poolFlights * u) / flight)
    for (const key of ['x', 'y', 'z', 'half']) {
      assert.ok(Math.abs(at(0)[key] - foot[key]) < 1e-10)
      assert.ok(Math.abs(at(1)[key] - lip[key]) < 1e-10)
    }
    let last = foot, prior = 0
    for (let i = 1; i <= 64; i++) {
      const p = at(i / 64)
      assert.ok(p.z - last.z > prior && p.y <= last.y && p.half <= last.half)
      prior = p.z - last.z
      last = p
    }
  }
})

test('closing the tap keeps the second sheet until the saved runoff drains', () => {
  const transit = new m.CascadeTransit()
  const s = { ...scene, fallDelay: 1, flow: 0, fallSmoothing: 0, fallDirection: 1 }
  const runoff = Array(16).fill(0)
  runoff[8] = 12
  transit.restore({ seconds: 12, cycles: 3, profile: Array(16).fill(0), runoff })
  assert.equal(transit.flowing(s, 0), true)
  assert.equal(transit.flowing({ ...s, region: 'Cedar ravine' }, 0), false)
  assert.equal(transit.flowing({ ...s, fallDelay: 0 }, 0), false)
  for (let i = 0; i < 240; i++) transit.advance(s, 1 / 120, 0, .1)
  assert.equal(transit.flowing(s, 0), false)
})

test('ticks keep the upper mist and mass balance separate from lower wave impulses', () => {
  const transit = new m.CascadeTransit()
  const s = { ...scene, fallDelay: 1, fallDirection: 0, realPace: 1 }
  const runoff = Array.from({ length: 16 }, (_, i) => 15 - i)
  transit.restore({ seconds: 12, cycles: 3, profile: Array(16).fill(16), runoff })
  const landed = 16 - (m.poolFlights + m.lowerPace(s)) * 15
  transit.advance(s, 0, 0, 1)
  transit.advance({ ...s, fallDelay: .5 }, 0, 2, 1)
  assert.equal(transit.discharge(1), 16)
  assert.ok(Math.abs(transit.discharge(1, true) - landed) < 1e-6)
  assert.ok(Math.abs(transit.discharge(0, true) - (landed + 2) / 2) < 1e-6)
  assert.equal(m.poolFeed({ ...s, region: 'Cedar ravine' }, transit, 0), 16)
  assert.equal(m.poolTravel({ ...s, region: 'Cedar ravine' }), 1)
})

test('the upper pool, spill and lower impact sample one travelling discharge',
  { skip: !process.env.CASCADE_DAWN }, async () => {
    // A closed tap with a ramp still in transit. A sample clamped to the
    // first foot would incorrectly read 16 all the way to the second pool.
    const constants = text.match(/const (?:LOWER_DROP|POOL_FLIGHTS|POOL_GATHER)=[\d.]+;/g)
    assert.equal(constants.length, 3)
    const code = await withParts(`
      ${constants.join('\n')}
      var<private> g:Globals;
      @group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) i:vec3u){
        let d = f32(i.x) / 31.;
        g.realLand.y = 189.;
        g.fallPace = vec4f(0., 0., 1., pow(6.4 / 189., .5 * d));
        g.fallMotion.x = f32(i.y);
        g.timing = vec4f(1., 1., 1., 0.);
        g.discharge[3].w = 16.;
        for (var k = 0u; k < 16u; k++) {
          g.runoff[k / 4u][k % 4u] = 15. - f32(k);
        }
        let lane = poolLane(d);
        out[i.x + 32u * i.y] = vec4f(lane, gorgeDischarge(lane), gorgeDischarge(lowerLane(0.)), gorgeDischarge(lowerLane(1.)));
      }`, 'gorge-water', 'gorge-timing', 'common')
    const data = await shaderProof(process.env.CASCADE_DAWN, code, 32, 2)
    const path = m.gorgePath(scene, 10.5)
    const foot = m.coursePoint(scene, 0, 0, 1, 1)
    const duration = m.poolTravel(scene)
    const transit = new m.CascadeTransit()
    transit.runoff.set(Array.from({ length: 16 }, (_, i) => 15 - i))
    for (let i = 0; i < 32; i++) {
      const d = i / 31
      const [lane, current, spill, landed] = data.slice(128 + 4 * i, 132 + 4 * i)
      assert.ok(Math.abs(path(0, lane / duration).z - (foot.z + d * (m.lowerLipZ - foot.z))) < 1e-5)
      assert.ok(Math.abs(current - (16 - 15 * (lane - 1))) < 1e-4)
      assert.ok(Math.abs(spill - (16 - 15 * m.poolFlights)) < 1e-4)
      const age = m.poolFlights + m.lowerPace({ realPace: d })
      assert.ok(Math.abs(landed - Math.max(0, 16 - 15 * age)) < .001)
      assert.ok(Math.abs(landed - m.poolFeed({ ...scene, realPace: d, fallDelay: 1 }, transit, 0)) < .001)
      assert.deepEqual([...data.slice(4 * i + 1, 4 * i + 4)], [0, 0, 0])
    }
  })

test('the foam of the lower pool lies where the lower fall lands', async () => {
  const [, x, z] = compactShader(await readFile('packages/waterfall-core/src/gpu/pool.wgsl', 'utf8')).match(/GORGE_LANDING=vec2f\((-?[\d.]+),([\d.]+)\)/).map(Number)
  const [left, right] = [-0.5, 0.5].map((side) => m.coursePoint(scene, 1, side, 1, 1))
  assert.ok(Math.hypot((left.x + right.x) / 2 - x, left.z - z) < 0.02)
})

test('the pool strikes with the lower fall alone, and its water is dark', () => {
  assert.ok(Math.abs(m.slideBlow(scene) ** 2 - m.lowerDrop / 6.48) < 1e-9)
  assert.ok(Math.max(...m.liquidTint(scene, 'Water')) < 0.03)
  for (const liquid of ['Water', 'Blood', 'Magma']) assert.deepEqual(m.liquidTint({ ...scene, region: 'Lake cliff' }, liquid), m.liquids[liquid].tint)
  assert.deepEqual(m.liquidTint(scene, 'Magma'), m.liquids.Magma.tint)
})

test('the shader draws as many triangles as the renderer asks for', () => {
  const count = (name) => Number(compactShader(own).match(new RegExp(`const ${name}=(\\d+)u;`))[1])
  assert.equal(m.upperPoolVertices, count('POOL_ACROSS') * count('POOL_ALONG') * 6)
})

test('the vertex shader of the falls gains less than 6,000 characters', () => {
  // What the sheet and the drops reach of the new file. The look is for pixels.
  const start = own.indexOf('// ---- What the falling water looks like')
  assert.ok(start > 0)
  const plain = compactShader(own.slice(0, start))
  assert.ok(plain.length < 6000, `${plain.length}`)
})

test('the browser compiles the water of the gorge', { skip: !process.env.CASCADE_DAWN }, async (t) => {
  // Only the compiler runs. Nothing is drawn, so no graphics card is asked.
  const { gpu, globals } = nativeGpu(['backend=null'])
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice(), errors = [], sizes = {}
  device.addEventListener('uncapturederror', (e) => errors.push(e.error.message.slice(0, 1200)))
  const make = device.createShaderModule.bind(device)
  device.createShaderModule = (spec) => {
    if (spec.code.includes('fn courseWater(') || spec.code.includes('fn gorgeFoam(')) sizes[spec.label] = Math.max(sizes[spec.label] ?? 0, spec.code.length)
    return make(spec)
  }
  const library = m.pipelinePlan(device, 'bgra8unorm').now()
  for (const part of ['Curtain', 'Glisten']) for (const look of ['', 'Real', 'Surge']) library.falls(part, 'courses', look)
  library.falls('Curtain', 'courses', 'Real', true)
  assert.ok(library.upperPool && library.coursesMotes && library.pool)
  await device.queue.onSubmittedWorkDone()
  await new Promise((done) => setTimeout(done, 1000))
  t.diagnostic(JSON.stringify(sizes))
  assert.deepEqual([...new Set(errors)], [])
  assert.ok(sizes['Falls in a gorge'] && Object.keys(sizes).length > 1)
  device.destroy()
})
