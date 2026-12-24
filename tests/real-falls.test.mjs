import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { realFalls, realFallsUniforms } from './src/sim/real-falls'
      export { Surges } from './src/sim/surges'
      export { fallTime, jetReach, jetSection, LIP } from './src/sim/nappe'
      export { realFallsBank } from './src/ui/real-falls'
      export { settingLocations } from './src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { realFalls, realFallsBank, realFallsUniforms, settingLocations, Surges, fallTime, jetReach, jetSection, LIP } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(realFalls.defaults)
const amounts = ['realLight', 'realCoarsen', 'realGaps', 'realClumps', 'realSurges', 'realFootLine', 'realVeil', 'realPlume', 'realGlow']
const saved = (settings, index) => {
  const rig = new m.CameraRig()
  rig.frame(settings)
  return m.sceneJSON(settings, rig, new m.Simulation(), index)
}
const site = 'https://example.org/'

test('every built-in scene starts with real falls off', () => {
  m.presets.forEach((p, i) => {
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], realFalls.defaults[key], p.name + ' ' + key)
  })
  for (const key of amounts) assert.equal(realFalls.defaults[key], 0, key)
})

test('files and links made earlier open and save with the same bytes', async () => {
  for (const name of ['Hidden Sanctuary', 'Skógafoss', 'Niagara · Horseshoe Falls', 'In the White Room']) {
    const index = m.presets.findIndex((p) => p.name === name)
    assert.ok(index >= 0, name)
    const data = JSON.parse(saved({ ...m.preset(index), flow: 7.25 }, index))
    for (const key of keys) delete data.settings[key]
    const old = JSON.stringify(data)
    const restored = m.restoreScene(old, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(restored[key], realFalls.defaults[key], name + ' ' + key)
    assert.equal(saved(restored, index), old, name)
    const link = await m.shareURL(old, site)
    assert.equal(await m.shareURL(await m.readShare(new URL(link).hash), site), link, name)
  }
})

test('a scene keeps the real falls it was saved with', async () => {
  const changed = {
    ...m.preset(0), realHeight: 60, realLight: .9, realAir: 1.4, realShade: .7, realCoarsen: .3, realGaps: .45, realClumps: .6, realClumpSize: .8, realSurges: .5,
    surgeSize: 1.4, surgeRate: .6, realPace: .8,
    realFootLine: .6, realPlume: 1.2, realVeil: .4, realGlow: .8,
  }
  const text = saved(changed, 0)
  const shared = await m.readShare(new URL(await m.shareURL(text, site)).hash)
  for (const file of [text, shared]) {
    const s = m.restoreScene(file, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(s[key], changed[key], key)
  }
})

test('the panel, Explorer and presets cover the same settings', () => {
  const shown = [...realFallsBank.fields, ...realFallsBank.groups.flatMap((g) => g.fields)]
  assert.deepEqual([...shown].sort(), [...keys].sort())
  const located = Object.entries(settingLocations).filter(([at]) => at.startsWith('Fluid › Real falls')).flatMap(([, v]) => v.split(' '))
  assert.deepEqual([...located].sort(), [...keys].sort())
  for (const [name, recipe] of Object.entries(realFallsBank.recipes)) for (const [key, value] of Object.entries(recipe)) {
    const [, min, max] = realFalls.controls[key]
    assert.ok(value >= min && value <= max, name + ' ' + key)
  }
  assert.equal(realFallsUniforms(m.preset(0)).length % 4, 0)
})

test('the shaders read each setting from the place it is written to', async () => {
  const files = ['common', 'real-foot', 'real-shape', 'surge', 'white-water', 'mist', 'falls', 'nappe']
  const text = (await Promise.all(files.map((f) => readFile(`src/gpu/${f}.wgsl`, 'utf8')))).join('\n')
  const words = ['realLand', 'realMist', 'realBody', 'realClump'].flatMap((name) => ['x', 'y', 'z', 'w'].map((c) => `g.${name}.${c}`))
  // Give every setting a value of its own, then look for it by position.
  const s = m.preset(0)
  keys.forEach((key, i) => { s[key] = i + 1 })
  const sent = realFallsUniforms(s)
  assert.equal(sent.length, words.length)
  for (const [key, word] of Object.entries({
    realFootLine: 'g.realLand.x', realHeight: 'g.realLand.y', realVeil: 'g.realLand.z', realPlume: 'g.realLand.w',
    realPuffs: 'g.realMist.x', realGlow: 'g.realMist.y',
    realLight: 'g.realBody.x', realAir: 'g.realBody.y', realShade: 'g.realBody.z', realCoarsen: 'g.realBody.w',
    realGaps: 'g.realClump.x', realClumps: 'g.realClump.y', realClumpSize: 'g.realClump.z', realSurges: 'g.realClump.w',
  })) {
    assert.equal(sent[words.indexOf(word)], s[key], key)
    assert.ok(text.includes(word), `${key} is never read`)
  }
  // Size and pace travel with the clock of the surges.
  assert.deepEqual(new Surges().uniforms(s, 0).slice(0, 2), [s.surgeSize, s.surgeRate])
  for (const word of ['g.surgeForm.x', 'g.surgeForm.y', 'g.surgeForm.z', 'g.surgeBeat.xy', 'g.surgeBeat.zw']) assert.ok(text.includes(word), word)
})

test('the clock of the surges stays short however long the water has run', async () => {
  const surge = await readFile('src/gpu/surge.wgsl', 'utf8')
  for (const spacing of Surges.spacing) assert.ok(surge.includes(`vec4f(${String(spacing).slice(1)},`), `spacing ${spacing}`)
  const s = m.preset(0)
  for (const cycles of [0, 6.87, 511.99, 512.25, 30417.3137, -3.2]) {
    const [, , short, , ...beats] = new Surges().uniforms(s, cycles)
    assert.ok(short >= 0 && short < 512)
    assert.ok(Math.abs((cycles - short) / 512 - Math.round((cycles - short) / 512)) < 1e-9)
    Surges.spacing.forEach((spacing, i) => {
      const [whole, rest] = beats.slice(2 * i, 2 * i + 2)
      assert.ok(Number.isInteger(whole) && rest >= 0 && rest < 1)
      assert.ok(Math.abs((whole + rest) * spacing - cycles) < 1e-6)
    })
  }
})

/** The pushes in the air as the shader gets them. */
const pushes = (sim) => {
  const data = sim.surges.uniforms(water, sim.transit.cycles).slice(8)
  assert.equal(data.length, 4 * Surges.most)
  return Array.from({ length: Surges.most }, (_, i) => data.slice(4 * i, 4 * i + 4)).filter((row) => row[2] > 0)
}
const water = { ...m.preset(0), fallDirection: 1, realHeight: 60, realSurges: 1 }
const run = (sim, ticks, s = water) => { for (let i = 0; i < ticks; i++) sim.tick(s) }

test('tall falls take their time only when asked to', () => {
  const s = { ...m.preset(0), realHeight: LIP }
  const short = fallTime(s)
  assert.equal(fallTime({ ...s, realHeight: 60 }), short, 'height alone changes no saved scene')
  assert.equal(fallTime({ ...s, realPace: 1 }), short)
  const tall = { ...s, realHeight: 4 * LIP, realPace: 1 }
  assert.ok(Math.abs(fallTime(tall) - 2 * short) < 1e-12)
  // The landing, the pool and the drops all count in flights.
  const [quick, slow] = [new m.Simulation(), new m.Simulation()]
  run(quick, 60, s)
  run(slow, 120, tall)
  assert.ok(Math.abs(quick.transit.cycles - slow.transit.cycles) < 1e-9)
})

test('slower water falls along the same curve, as thick as before', () => {
  for (const patch of [{}, { jetLaunch: 100 }, { jetLaunch: 100, gravity: 3 }]) {
    const s = { ...m.preset(0), realHeight: 60, ...patch }, slow = { ...s, realPace: 1 }
    assert.equal(jetReach(slow), jetReach(s))
    for (const u of [0, .5, 1]) assert.deepEqual(jetSection(slow, u), jetSection(s, u))
  }
})

test('a preset with surges brings the slower fall', () => {
  // At full speed the fronts pass one spot too often on an upright phone.
  for (const [name, recipe] of Object.entries(realFallsBank.recipes)) if (recipe.realSurges > 0) assert.equal(recipe.realPace, 1, name)
})

test('a push sent by hand falls with the water, and reverse lifts it back', () => {
  const sim = new m.Simulation()
  run(sim, 30)
  assert.deepEqual(pushes(sim), [])
  const launch = sim.transit.cycles
  sim.sendSurge(-.4, 1.5)
  assert.deepEqual(pushes(sim), [], 'nothing before the clock moves')
  run(sim, 40)
  const [[across, flown, size, seed]] = pushes(sim)
  assert.deepEqual([across, size], [-.4, 1.5])
  assert.equal(flown, sim.transit.cycles - launch)
  assert.ok(flown > 0 && flown < 1)
  // Pause runs no ticks, so the same frame comes out again.
  assert.deepEqual(pushes(sim), [[across, flown, size, seed]])
  run(sim, 20)
  run(sim, 20, { ...water, fallDirection: -1 })
  const [back] = pushes(sim)
  assert.ok(Math.abs(back[1] - flown) < 1e-9)
  assert.equal(back[3], seed)
  run(sim, 4000)
  assert.deepEqual(pushes(sim), [], 'it leaves after it has landed')
})

test('several pushes fly at once, and the newest takes the place of the oldest', () => {
  const sim = new m.Simulation()
  run(sim, 5)
  for (let i = 0; i <= Surges.most; i++) {
    sim.sendSurge(i / 10, 1)
    run(sim, 2)
  }
  const flying = pushes(sim)
  assert.equal(flying.length, Surges.most)
  assert.ok(Surges.most >= 4)
  assert.deepEqual(flying.map((row) => row[0]), Array.from({ length: Surges.most }, (_, i) => (i + 1) / 10))
  assert.ok(flying.every((row, i) => !i || row[1] < flying[i - 1][1]), 'oldest first')
  assert.equal(new Set(flying.map((row) => row[3])).size, flying.length, 'each has a shape of its own')
})

test('a push keeps to the lip and to the sizes on offer', () => {
  const sim = new m.Simulation()
  run(sim, 5)
  sim.sendSurge(-9, .01)
  sim.sendSurge(9, 40)
  run(sim, 5)
  assert.deepEqual(pushes(sim).map(([across, , size]) => [across, size]), [[-1, .5], [1, 2]])
})

test('a photo takes the pushes along, a file and a new scene do not', () => {
  const sim = new m.Simulation()
  run(sim, 30)
  const rig = new m.CameraRig()
  rig.frame(water)
  const before = m.sceneJSON(water, rig, sim, 0)
  sim.sendSurge(.2, 1)
  assert.equal(m.sceneJSON(water, rig, sim, 0), before)
  run(sim, 10)
  const photo = sim.forkForPhoto()
  assert.deepEqual(pushes(photo), pushes(sim))
  const [there] = pushes(sim)
  run(photo, 10)
  assert.deepEqual(pushes(sim), [there], 'the photo has a clock of its own')
  m.restoreScene(m.sceneJSON(water, rig, sim, 0), rig, sim)
  assert.deepEqual(pushes(sim), [])
  sim.sendSurge(.2, 1)
  sim.clear()
  run(sim, 10)
  assert.deepEqual(pushes(sim), [])
})

test('the falls get the pushes that are in the air', async () => {
  const [globals, surge] = await Promise.all(['common', 'surge'].map((f) => readFile(`src/gpu/${f}.wgsl`, 'utf8')))
  assert.ok(globals.includes(`surgeSent:array<vec4f,${Surges.most}>`))
  assert.ok(surge.includes(`i<${Surges.most};`))
  const { renderer, device, output, maps, rig, sim, s } = setup({ realHeight: 60, realSurges: 1, surgeSize: 1.5, surgeRate: 2 })
  const frame = () => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, s, 0)
    return device.log.uniforms.find((u) => u.length === globalsLength)
  }
  try {
    run(sim, 5, s)
    assert.deepEqual(readGlobal(frame(), 'surgeForm').slice(0, 2), [1.5, 2])
    assert.ok(readGlobal(frame(), 'surgeSent').every((v) => v === 0))
    sim.sendSurge(.5, 2)
    run(sim, 5, s)
    const [across, flown, size] = readGlobal(frame(), 'surgeSent')
    assert.deepEqual([across, size], [.5, 2])
    assert.ok(flown > 0)
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})
