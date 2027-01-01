/** Splashes, drips and films follow the Gravity setting: drawn as on Earth, by a clock with another pace. */
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { LayerClocks, waterLayers } from './packages/waterfall-core/src/sim/layer-clocks'`, resolveDir: process.cwd() },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const { LayerClocks, waterLayers } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** A number that is the pull of the Earth. As a divisor it only compares the setting with it. */
const pull = /(?<!\/\s*\(?\s*)(?<![\w.])9\.8(?:0665|07|1)?(?![\d.]|\s*\+)|(?<![\w.])4\.9(?:05|03)?\s*\*\s*(\w+)\s*\*\s*\1\b/g
/** The functions of a shader that take a fixed pull without the clock of what falls. */
const fixedPulls = (text) => text.replace(/\/\/[^\n]*/g, '').split(/\n(?=(?:@\w+(?:\([^)]*\))?\s*)*fn )/)
  .filter((code) => !/\bweight(?:Time|Seconds)\(|\bpaceCome\([^;]*\bweightPace\(\)/.test(code))
  .flatMap((code) => Array.from(code.matchAll(pull), ([found]) => `${/fn (\w+)/.exec(code)?.[1]}: ${found}`))

test('no shader lets a thing fall with the fixed pull of the Earth by the time of the scene', async () => {
  const files = (await readdir('packages/waterfall-core/src/gpu', { recursive: true })).filter((name) => name.endsWith('.wgsl'))
  assert.ok(files.length > 50)
  const found = await Promise.all(files.map(async (name) => fixedPulls(await readFile('packages/waterfall-core/src/gpu/' + name, 'utf8')).map((each) => `${name} ${each}`)))
  assert.deepEqual(found.flat(), [], 'Take g.physics.x, or the clock weightTime() of common.wgsl')
})

test('that check sees a fixed pull and leaves the rest alone', () => {
  for (const [line, seen] of [
    ['p.y-=.5*9.81*age*age;', 1], ['let speed=9.8*fall;', 1], ['p.y-=4.905*t*t;', 1], ['let g_=select(9.81,1.1,mist);', 1], ['let v=vec3f(0.,-9.80665*t,0.);', 1],
    ['let pace=sqrt(g.physics.x/9.81);', 0], ['let a=q/(9.81*h);', 0], ['let a=t*(9.8+4.6*fish);', 0], ['let a=exp(-r*r*4.9);', 0], ['let uv=vec2f(2.47,9.88);', 0],
    ['let age=weightTime()*2.;p.y-=.5*9.81*age*age;', 0], ['// 9.81*t*t', 0],
    ['let age=fract(paceCome(a*weightPace(),B));p.y-=.5*9.81*age*age;', 0], ['let age=fract(paceCome(a,B));p.y-=.5*9.81*age*age;', 1],
  ]) assert.equal(fixedPulls(`fn a(){${line}\n}`).length, seen, line)
})

const plain = m.preset(0)
/** The clock after each of these moments, `[time, gravity]`. */
const run = (moments) => {
  const sums = new LayerClocks()
  return moments.map(([age, gravity]) => sums.follow(waterLayers({ ...plain, gravity }, true),
    { flights: age / 1.17, seconds: age, beads: age / 1.17, splash: age / 1.08, lip: age, scene: age }).weight)
}

test('at 9.81 the clock of what falls is the time of the scene, to the last digit', () => {
  for (const [i, age] of [0, 1 / 60, 7.3, 900.123, 86400 * 9 + .017].entries()) {
    const [pace, now, over, blocks] = run([[age, 9.81]])[0]
    assert.deepEqual([pace, now], [1, age], `${i}`)
    assert.equal(over + 512 * blocks, age)
  }
})

test('it goes by the root of the gravity, and moves on from where it is when the setting moves', () => {
  for (const age of [2, 86400 * 5]) for (const gravity of [.5, 1.62, 25]) {
    const pace = Math.sqrt(gravity / 9.81), [, second, third] = run([[age, 9.81], [age + 1 / 60, gravity], [age + 1, gravity]])
    assert.ok(Math.abs(second[1] - age) < .05, `${gravity} after ${age} s: from ${age} to ${second[1]}`)
    assert.ok(Math.abs(third[1] - second[1] - pace * (1 - 1 / 60)) < 1e-6)
    assert.equal(third[0], pace)
  }
})

test('the shaders get it with the numbers of the frame', () => {
  for (const gravity of [9.81, 1.62]) {
    const { s, device, maps, output, rig, sim, renderer } = setup({ gravity })
    for (let i = 0; i < 3; i++) {
      sim.advance(1 / 60, s)
      renderer.render(output, rig, sim, s, 0)
    }
    const data = device.log.uniforms.findLast((each) => each.length === globalsLength), weight = readGlobal(data, 'weight')
    const pace = Math.sqrt(gravity / 9.81)
    assert.ok(Math.abs(weight[0] - pace) < 1e-6)
    assert.ok(weight[1] > 0 && Math.abs(weight[1] - pace * readGlobal(data, 'eye')[3]) < 1e-5)
    assert.equal(weight[3], 0)
    // On Earth the shaders get the very numbers of the scene's own time, so no pixel can move.
    const [, , over, blocks] = readGlobal(data, 'metalBlocks')
    if (gravity === 9.81) assert.deepEqual(weight, [1, readGlobal(data, 'eye')[3], over, blocks])
    renderer.destroy(); maps.destroy()
  }
})
