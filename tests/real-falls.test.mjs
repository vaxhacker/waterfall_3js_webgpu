import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { fallsLook, realFalls, realFallsUniforms } from './src/sim/real-falls'
      export { Surges } from './src/sim/surges'
      export { calmPace, plainSurges, surgeChoices, surgeKinds, surgeLook, surgeLooks, surgeShape } from './src/sim/surge-kinds'
      export { fallTime } from './src/sim/nappe'
      export { realFallsBank, surgeMixes } from './src/ui/real-falls'
      export { settingLocations } from './src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { calmPace, fallsLook, fallTime, plainSurges, realFalls, realFallsBank, realFallsUniforms, settingLocations, surgeChoices, surgeKinds, surgeLook, surgeLooks, surgeMixes, surgeShape, Surges } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const defaults = { ...realFalls.defaults, ...surgeChoices, ...surgeShape.defaults }
const controls = { ...realFalls.controls, ...surgeShape.controls }
const keys = Object.keys(defaults)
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
    for (const key of keys) assert.equal(s[key], defaults[key], p.name + ' ' + key)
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
    for (const key of keys) assert.equal(restored[key], defaults[key], name + ' ' + key)
    assert.equal(saved(restored, index), old, name)
    const link = await m.shareURL(old, site)
    assert.equal(await m.shareURL(await m.readShare(new URL(link).hash), site), link, name)
  }
})

test('a scene keeps the real falls it was saved with', async () => {
  const changed = {
    ...m.preset(0), realHeight: 60, realLight: .9, realAir: 1.4, realShade: .7, realCoarsen: .3, realGaps: .45, realClumps: .6, realClumpSize: .8, realSurges: .5,
    surgeSize: 1.4, surgeRate: .6,
    surgeKind: 'Rolls', surgeWidth: 1.7, surgeEdge: .4, surgeTail: 2.2, surgeBetween: .3, surgeBreak: .25, surgeSway: .8,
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
    if (key === 'surgeKind') { assert.ok(surgeKinds.includes(value), name); continue }
    const [, min, max] = controls[key]
    assert.ok(value >= min && value <= max, name + ' ' + key)
  }
  assert.equal(realFallsUniforms(m.preset(0)).length % 4, 0)
})

test('the shaders read each setting from the place it is written to', async () => {
  const files = ['common', 'real-foot', 'real-shape', 'surge', 'white-water', 'mist', 'falls', 'nappe']
  const text = (await Promise.all(files.map((f) => readFile(`src/gpu/${f}.wgsl`, 'utf8')))).join('\n')
  const placed = Object.keys(realFalls.defaults)
  const words = ['realLand', 'realMist', 'realBody', 'realClump'].flatMap((name) => ['x', 'y', 'z', 'w'].map((c) => `g.${name}.${c}`))
  // Give every setting a value of its own, then look for it by position.
  const s = m.preset(0)
  placed.forEach((key, i) => { s[key] = i + 1 })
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
  assert.deepEqual(new Surges().uniforms(s, 0, 0).slice(0, 2), [s.surgeSize, s.surgeRate])
  for (const word of ['g.surgeForm.x', 'g.surgeForm.y', 'g.surgeForm.z', 'g.surgeBeat.xy', 'g.surgeBeat.zw']) assert.ok(text.includes(word), word)
})

test('the clock of the surges stays short however long the water has run', () => {
  for (const kind of surgeKinds) for (const clock of [0, 6.87, 511.99, 512.25, 30417.3137, -3.2]) {
    const s = { ...m.preset(0), surgeKind: kind }, { small, large, seconds } = surgeLooks[kind]
    // Kinds with a time of their own count seconds, the others the flights of the water.
    const [, , short, , ...beats] = new Surges().uniforms(s, seconds ? -1 : clock, seconds ? clock * seconds : -1)
    const cycles = clock
    assert.ok(short >= 0 && short < 512)
    assert.ok(Math.abs((cycles - short) / 512 - Math.round((cycles - short) / 512)) < 1e-9)
    ;[small[0], large[0]].forEach((spacing, i) => {
      const [whole, rest] = beats.slice(2 * i, 2 * i + 2)
      assert.ok(Number.isInteger(whole) && rest >= 0 && rest < 1)
      assert.ok(Math.abs((whole + rest) * spacing - cycles) < 1e-6)
    })
  }
})

/** The pushes in the air as the shader gets them. */
const pushes = (sim, s = water) => {
  const data = sim.surges.uniforms(s, sim.transit.cycles, sim.transit.seconds).slice(8, 8 + 4 * Surges.most)
  return Array.from({ length: Surges.most }, (_, i) => data.slice(4 * i, 4 * i + 4)).filter((row) => row[2] > 0)
}
const water = { ...m.preset(0), fallDirection: 1, realHeight: 60, realSurges: 1 }
const run = (sim, ticks, s = water) => { for (let i = 0; i < ticks; i++) sim.tick(s) }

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

/** The constants of Tongues as surge.wgsl has them, in the order of the uniforms. */
const written = async () => {
  const text = (await readFile('src/gpu/surge.wgsl', 'utf8')).match(/const TONGUES=SurgeLook\(([\s\S]*?)\);/)[1]
  return [...text.matchAll(/vec4f\(([^)]*)\)/g)].flatMap(([, row]) => row.split(',').map(Number))
}

test('tongues as they come have a shader of their own with these numbers built in', async () => {
  const s = { ...m.preset(0), realHeight: 60, realSurges: 1 }
  assert.deepEqual(surgeLook(s), await written())
  assert.equal(fallsLook(s), 'Surge')
  // Size and pace were there before the kinds.
  assert.equal(fallsLook({ ...s, surgeSize: 2, surgeRate: 3 }), 'Surge')
  for (const kind of surgeKinds.slice(1)) assert.equal(fallsLook({ ...s, surgeKind: kind }), 'Kinds', kind)
  for (const [key, [, min, max]] of Object.entries(surgeShape.controls)) for (const value of [min, max]) {
    const changed = { ...s, [key]: value }
    assert.equal(fallsLook(changed), value === surgeShape.defaults[key] ? 'Surge' : 'Kinds', key)
    assert.deepEqual(surgeLook(plainSurges(changed)), surgeLook(s))
  }
  assert.equal(fallsLook({ ...s, realSurges: 0, surgeKind: 'Rolls' }), '', 'no surges, no cost')
})

test('the shader knows every kind by its place in the list', async () => {
  const surge = await readFile('src/gpu/surge.wgsl', 'utf8')
  surgeKinds.forEach((kind, i) => {
    assert.equal(surgeLook({ ...m.preset(0), surgeKind: kind })[0], i)
    const named = surge.match(new RegExp(`const ${kind.toUpperCase()}=(\\d+)\\.;`))
    if (named) assert.equal(+named[1], i, kind)
  })
  for (const [, name] of surge.matchAll(/const ([A-Z]+)=\d+\.;/g)) assert.ok(surgeKinds.some((kind) => kind.toUpperCase() === name), name)
  assert.throws(() => m.validateSettings({ ...m.preset(0), surgeKind: 'Icebergs' }))
})

test('every slider reaches the shader for every kind', () => {
  const s = { ...m.preset(0), realHeight: 60, realSurges: 1 }
  for (const kind of surgeKinds) for (const [key, [, min, max]] of Object.entries(surgeShape.controls))
    assert.notDeepEqual(surgeLook({ ...s, surgeKind: kind, [key]: min }), surgeLook({ ...s, surgeKind: kind, [key]: max }), `${kind} ${key}`)
})

test('the stream sways only while there are surges', () => {
  const s = { ...m.preset(0), realHeight: 60, realSurges: 1, surgeSway: 1 }
  assert.equal(surgeLook(s)[3], 1)
  assert.equal(surgeLook({ ...s, realSurges: 0 })[3], 0)
  assert.equal(surgeLook({ ...s, realHeight: realFalls.defaults.realHeight })[3], 0)
})

test('the noise of each kind meets itself when its clock starts again', () => {
  // Holes and stripes are counted in cells of the noise, 512 across.
  for (const kind of surgeKinds.slice(1)) for (const [spacing] of [surgeLooks[kind].small, surgeLooks[kind].large])
    if (kind === 'Tears') assert.equal(1 / spacing % 1, 0, kind)
})

test('a push falls at the pace of its kind', () => {
  const sim = new m.Simulation()
  run(sim, 10)
  sim.sendSurge(0, 1)
  run(sim, 30)
  const [[, water1]] = pushes(sim)
  for (const kind of surgeKinds.slice(1)) {
    const s = { ...water, surgeKind: kind }, [[, flown]] = pushes(sim, s)
    assert.ok(Math.abs(flown - water1 * fallTime(s) / surgeLooks[kind].seconds) < 1e-9, kind)
    // Water that falls slower than the kind would takes the pushes along.
    const slow = { ...s, gravity: .3 }
    assert.ok(fallTime(slow) > surgeLooks[kind].seconds)
    assert.ok(Math.abs(pushes(sim, slow)[0][1] - water1) < 1e-9, kind)
    assert.equal(new Surges().uniforms(slow, 1.25, 99)[2], 1.25)
  }
})

test('separate jets with surges take the shader that keeps the gaps open', () => {
  const jets = { ...water, waterfallShape: 'Curtain', fallBands: 4, fallGap: 8, fallStrength: 100 }
  assert.equal(fallsLook(jets), 'Kinds')
  assert.equal(fallsLook({ ...jets, fallBands: 1 }), 'Surge', 'one sheet, as at Skógafoss')
  assert.equal(fallsLook({ ...jets, fallGap: -42 }), 'Surge', 'closed')
  assert.equal(fallsLook({ ...jets, fallStrength: 0 }), 'Surge')
  assert.equal(fallsLook({ ...jets, realSurges: 0, realLight: 1 }), 'Real', 'nothing changes without surges')
})

test('the calm pace keeps three fronts a second and stays on the slider', () => {
  const [, least, most] = realFalls.controls.surgeRate
  for (const kind of surgeKinds) for (const gravity of [.3, 1, 9.8, 25]) {
    const s = { ...water, surgeKind: kind, gravity }, calm = calmPace(s)
    assert.ok(calm >= least && calm <= most, `${kind} ${calm}`)
    if (kind === 'Tongues' && calm > least) assert.ok(surgeLooks[kind].fronts * calm / fallTime(s) <= 3 + 1e-9)
  }
  assert.ok(calmPace(water) < 1, 'Tongues are too quick for the water as it falls today')
})

test('each ready-made fall has surges, and shows its kind whatever stood before', () => {
  assert.equal(Object.keys(surgeMixes).length, 8)
  const kinds = new Set()
  for (const [name, mix] of Object.entries(surgeMixes)) {
    const s = { ...m.preset(0), surgeKind: 'Rolls', surgeSway: 1, realGlow: 1, ...realFallsBank.base, ...mix }
    m.validateSettings(s)
    assert.equal(s.surgeKind, mix.surgeKind, name)
    assert.equal(fallsLook(s), name === 'Skógafoss' ? 'Surge' : 'Kinds', name)
    kinds.add(s.surgeKind)
  }
  assert.equal(kinds.size, 7)
})
