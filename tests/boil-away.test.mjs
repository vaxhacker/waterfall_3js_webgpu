import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { boilAmount, boilAway, boils, boilSpan, landedShare, lapShare, liquidShare } from './packages/waterfall-core/src/sim/boil-away'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { whitewater } from './packages/waterfall-core/src/sim/audio-water'
      export { ShaderSource } from './packages/waterfall-core/src/gpu/shader-source'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { boilAmount, boilAway, boils, boilSpan, landedShare, lapShare, liquidShare, settingLocations, whitewater } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(boilAway.defaults)
const gone = { boilAway: 1, boilLevel: .5 }
const saved = (settings, index) => {
  const rig = new m.CameraRig()
  rig.frame(settings)
  return m.sceneJSON(settings, rig, new m.Simulation(), index)
}
const seconds = (sim, s, time) => {
  const end = sim.time + time
  while (sim.time < end) sim.tick(s)
}

test('no scene boils its falls until it asks for it', () => {
  assert.equal(boilAway.defaults.boilAway, 0)
  m.presets.forEach((p, i) => {
    const s = m.preset(i)
    if (s.boilAway) return
    for (const key of keys) assert.equal(s[key], boilAway.defaults[key], p.name + ' ' + key)
    assert.equal(boils(s), false, p.name)
    assert.equal(landedShare(s), 1, p.name)
    assert.equal(liquidShare(s, .9), 1, p.name)
  })
})

test('files and links made earlier open and save with the same bytes', async () => {
  const site = 'https://example.org/'
  for (const name of ['Hidden Sanctuary', 'Skógafoss', 'Niagara · Horseshoe Falls']) {
    const index = m.presets.findIndex((p) => p.name === name)
    const data = JSON.parse(saved({ ...m.preset(index), flow: 7.25 }, index))
    for (const key of keys) delete data.settings[key]
    const old = JSON.stringify(data)
    const restored = m.restoreScene(old, new m.CameraRig(), new m.Simulation()).settings
    assert.equal(saved(restored, index), old, name)
    const link = await m.shareURL(old, site)
    assert.equal(await m.shareURL(await m.readShare(new URL(link).hash), site), link, name)
  }
})

test('the water goes smoothly, along the falls and with the amount', () => {
  for (const boilLevel of [.2, .5, .95]) {
    const [start, end] = boilSpan({ boilLevel })
    assert.ok(start > 0 && end < 1 && Math.abs(end ** 2 - boilLevel) < 1e-9)
    let last = 1
    for (let t = 0; t <= 1; t += .01) {
      const left = liquidShare({ ...m.defaults, boilAway: 1, boilLevel }, t)
      assert.ok(left <= last && last - left < .16, `${boilLevel} ${t}`)
      last = left
    }
    assert.equal(last, 0)
  }
  let last = 1
  for (let boilAway = 0; boilAway <= 1.0001; boilAway += .01) {
    const left = landedShare({ ...m.defaults, boilAway: Math.min(1, boilAway) })
    assert.ok(left <= last && last - left < .011)
    last = left
  }
  assert.equal(last, 0)
})

test('ice, a slide of rock and water that rises do not boil away', () => {
  const s = { ...m.defaults, ...gone }
  assert.equal(boilAmount(s), 1)
  assert.equal(boilAmount({ ...s, freeze: 50 }), .5)
  assert.equal(boilAmount({ ...s, freeze: 100 }), 0)
  assert.equal(boilAmount({ ...s, fallDirection: -1 }), 0)
  assert.equal(boilAmount({ ...s, slideRun: 3 }), 0)
  for (const key of keys) assert.ok(m.slideIdles(key, { ...s, slideRun: 3, jetSpray: 1 }), key)
  assert.equal(boilAmount({}), 0, 'a sound without a scene')
})

test('the shaders get the whole river above and only what is left below', () => {
  const frame = (patch) => {
    const { renderer, device, output, maps, rig, sim, s } = setup(patch)
    renderer.render(output, rig, sim, s, 0)
    const data = device.log.uniforms.find((u) => u.length === globalsLength)
    renderer.destroy(); maps.destroy(); output.destroy()
    return data
  }
  const plain = frame({}), idle = frame({ boilLevel: .8, boilBank: 2 }), boiled = frame(gone)
  assert.deepEqual(Array.from(idle), Array.from(plain), 'level and size alone change nothing')
  for (const name of ['boil', 'boilFeed', 'boilRiver']) assert.ok(readGlobal(plain, name).every((x) => x === 0), name)
  const river = readGlobal(boiled, 'boilRiver'), left = readGlobal(boiled, 'discharge')
  assert.ok(river.every((q) => q > 1))
  assert.ok(Math.abs(left[0] - river[0]) < 1e-4, 'all of it leaves the lip')
  assert.equal(left[15], 0, 'and none lands')
  assert.ok(readGlobal(boiled, 'runoff').every((q) => q === 0))
  assert.deepEqual(readGlobal(boiled, 'boil'), [1, ...boilSpan({ boilLevel: .5 }), 1].map(Math.fround))
})

test('only falls that boil use the shaders for it', async () => {
  const ctx = setup({ quality: 'High' })
  const { s, sim, rig, renderer, maps, output, device: { log } } = ctx
  const draw = (patch) => {
    log.draws.length = log.dispatches.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 1)
    return [...log.dispatches.map(([step]) => step), ...log.draws.map(([, fragment]) => fragment)]
  }
  try {
    sim.tick(s)
    assert.ok(!draw({}).some((name) => /^(mist|boil)/.test(name)), 'nothing runs at the default settings')
    draw(gone)
    await renderer.looks.pending
    for (const name of ['mistPlace', 'mistSettle', 'mistFit', 'mistMarch', 'boilLayerFS']) assert.ok(draw(gone).includes(name), name)
    assert.ok(!draw(gone).includes('mistLayerFS'))
    // The fog is not made of the mist of the landing, so it goes with any liquid.
    assert.ok(draw({ ...gone, mist: 0, liquid: 'Methane' }).includes('boilLayerFS'))
    assert.ok(!draw({ ...gone, freeze: 100 }).includes('boilLayerFS'))
    draw({})
    assert.ok(!draw({}).some((name) => /^(mist|boil)/.test(name)))
  } finally {
    renderer.destroy(); output.destroy(); maps.destroy()
  }
})

test('the shaders that every visitor compiles know nothing of it', async () => {
  for (const file of ['falls', 'mist', 'splash', 'pool', 'landing', 'scene'])
    assert.doesNotMatch(await readFile(`packages/waterfall-core/src/gpu/${file}.wgsl`, 'utf8').catch(() => ''), /g\.boil/, file)
})

test('nothing lands: no dye, no push on the pool', () => {
  const base = m.validateSettings({ ...m.preset(0), flow: 12, pulse: 0, fallDirection: 1, current: 1 })
  const s = { ...base, ...gone }
  const sim = new m.Simulation()
  seconds(sim, s, 2)
  // The state of the river stays whole, so that a file keeps it whatever boils.
  assert.ok(Math.abs(sim.transit.discharge(0) - 12) < .01)
  const { transit, runoff } = sim.transit.boiledUniforms(s, 12, sim.transit.uniforms(s, 12))
  assert.equal(transit.at(-1), 0)
  assert.ok(runoff.every((q) => q === 0))
  assert.equal(sim.transit.mistUniforms(s).at(-1), 0)
  const fed = sim.transit.boilUniforms(s, 12)
  assert.equal(fed.length, 24)
  assert.ok(fed.slice(4, 8).every((q) => Math.abs(q - 12) < .1), 'the fog has a river to come from')
})

test('the pool laps at its banks only with the water it still gets', () => {
  const s = { ...m.defaults, ...gone }
  assert.equal(lapShare({ ...s, boilAway: 0 }, 12, .3), 1)
  assert.equal(lapShare(s, 12, 0), 0, 'a still pool with nothing landing')
  assert.equal(lapShare(s, 0, 0), 1, 'a dry river had no foam to lose')
  assert.ok(Math.abs(lapShare(s, 5, 1) - .38 / .88) < 1e-9, 'its own current still laps')
  let last = 1
  for (let boilAway = 0; boilAway <= 1; boilAway += .02) {
    const left = lapShare({ ...s, boilAway }, 12, .1)
    assert.ok(left <= last && last - left < .04)
    last = left
  }
})

test('the landing sound goes with the water that lands', () => {
  const heard = {}
  const node = (name) => ({ gain: { name }, frequency: {}, Q: {}, connect(next) { return next }, disconnect() {} })
  let made = 0
  const nodes = {
    ctx: { currentTime: 0 }, lead: 0,
    gain: () => node('gain' + made++), filter: () => node('filter' + made++), oscillator: () => node('osc' + made++), pan: () => node('pan' + made++),
    set: (param, value) => { if (param?.name) heard[param.name] = value },
    slowly: (n) => n, layer: () => () => {}, track: (n) => n, shaper: () => node('shaper' + made++),
  }
  const cascade = whitewater(nodes, node('deep'), node('wind'), node('water'))
  const design = { ...m.defaults }
  const at = (landing) => { cascade.update(design, 1, landing); return { ...heard } }
  const whole = at(1), half = at(.5), none = at(0)
  const loud = Object.keys(whole).filter((name) => whole[name] > 0 && none[name] === 0)
  assert.ok(loud.length >= 2, 'roar and spray fall silent')
  for (const name of loud) assert.ok(Math.abs(half[name] - whole[name] / 2) < 1e-9, name)
})

test('the settings are at the end of Pressure & flight', async () => {
  assert.ok(settingLocations['Fluid › Pressure & flight'].endsWith(keys.join(' ')))
  assert.match(await readFile('packages/waterfall-core/src/ui/pressure.ts', 'utf8'), /sliders\('boilAway', 'boilLevel', 'boilBank'\)/)
})

test('boiling reduces the impulse and dye velocity without shortening the throw', () => {
  const s = { ...m.defaults, flow: 24, riverEnabled: false, fallDirection: 1, fallDelay: 1,
    freeze: 0, whirlSpeed: 0, current: 0, foamCurl: 0, foamDrift: 1, fallSmoothing: 0, pulse: 0 }
  const sim = new m.Simulation()
  seconds(sim, s, 2)
  const full = m.dyeCurrent(s, sim.transit, sim.time)
  const { x, z } = full.land(0)
  const speed = (dye) => {
    const { vx, vz } = dye.velocity(x, z)
    return Math.hypot(vx, vz)
  }
  assert.ok(speed(full) > 0)
  for (const boilAway of [0, 0.25, 0.75, 0.99, 1]) {
    const settings = { ...s, boilAway }
    const dye = m.dyeCurrent(settings, sim.transit, sim.time)
    assert.deepEqual(dye.landing(), full.landing())
    assert.ok(Math.abs(speed(dye) / speed(full) - Math.sqrt(1 - boilAway)) < 1e-6, String(boilAway))
  }
  assert.ok(speed(m.dyeCurrent({ ...s, boilAway: 1, current: 0.5 }, sim.transit, sim.time)) > 0,
    'an independent pool current still carries dye')
})

test('the wave solver projects the full delayed sheet but only drives waves with liquid', () => {
  const s = { ...m.defaults, riverEnabled: false, flow: 24, fallDirection: 1, fallSmoothing: 0,
    freeze: 0, fallDelay: 1, pulse: 0, current: 0, whirlSpeed: 0 }
  const sim = new m.Simulation()
  seconds(sim, s, 2)
  const device = deviceForAudit()
  const bed = device.createBuffer({ size: 128 * 128 * 4 })
  const grid = new m.WaveGrid(device, 128, bed)
  try {
    for (const boilAway of [0, 0.25, 0.75, 0.99, 1]) {
      grid.advance(device.createCommandEncoder(), sim, { ...s, boilAway }, 1)
      const data = device.log.uniforms.findLast(u => u.length >= 64)
      assert.equal(data.length, 64)
      const discharge = sim.transit.discharge(0) / 10.5
      assert.ok(discharge > 2)
      assert.ok(Math.abs(data[5] - discharge * (1 - boilAway)) < 1e-6)
      assert.ok(Math.abs(data[10] - Math.sqrt(discharge)) < 1e-6, String(boilAway))
    }
  } finally {
    grid.destroy()
    bed.destroy()
  }
})
