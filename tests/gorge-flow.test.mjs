import { compactShader } from '../build/shader-text.mjs'
// The water of the Basalt gorge: where it runs, where it lands, and that no other scene is touched by it.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { courseFiles, upperPoolVertices } from './src/gpu/gorge-water'
      export { pipelinePlan } from './src/gpu/pipelines'
      export { gorgeForm, landingZ, leaning, lowerDrop, lowerLipZ, upperLevel } from './src/sim/basalt-gorge'
      export { coursePoint, gorgePath, lowerPace, poolFlights } from './src/sim/gorge-flow'
      export { riverFlow } from './src/sim/discharge'
      export { slideBlow } from './src/sim/slide-flow'
      export { liquidTint } from './src/sim/water-stain'
      export { liquids } from './src/sim/liquids'
      export { presets, preset } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = m.preset(m.presets.findIndex(({ name }) => name === 'Multnomah Falls')), form = m.gorgeForm(scene)
const falls = await readFile('src/gpu/falls.wgsl', 'utf8'), own = await readFile('src/gpu/gorge-water.wgsl', 'utf8')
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

test('the foam of the lower pool lies where the lower fall lands', async () => {
  const [, x, z] = compactShader(await readFile('src/gpu/pool.wgsl', 'utf8')).match(/GORGE_LANDING=vec2f\((-?[\d.]+),([\d.]+)\)/).map(Number)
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
