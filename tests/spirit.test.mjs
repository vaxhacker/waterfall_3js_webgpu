import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['settings/settings', 'sound/mixer/mixer', 'instruments/spirit/spirit-design', 'modulation/modulation', 'scenes/sharing/config', 'camera/camera', 'core/dynamics', 'scenes/sharing/share']
      .map(name => `export * from './src/simulation/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.spirit.defaults)

test('SP1R1TB0X is silent in old scenes, with one source and six complete level-preserving radio patches', () => {
  const legacy = { ...m.defaults }
  for (const key of keys) {
    delete legacy[key]
    assert.ok(key.startsWith('audioSpirit') && m.assignable(key))
    assert.equal(m.spirit.defaults[key], m.defaults[key])
    assert.deepEqual(m.spirit.controls[key], m.controls[key])
    assert.ok(m.spirit.advice[key].length > 45)
  }
  assert.equal(m.validateSettings(legacy).audioSpirit, 0)
  assert.deepEqual(m.mixerBuses.filter(b => b.sources.includes('audioSpirit')).map(b => b.id), ['Spirit'])
  assert.equal(m.spiritPresets.length, 6)
  for (const { patch } of m.spiritPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(k => k !== 'audioSpirit').sort())
    const restored = m.validateSettings({ ...m.defaults, audioSpirit: 23, ...patch })
    assert.equal(restored.audioSpirit, 23)
    for (const [key, value] of Object.entries(patch)) assert.equal(restored[key], value)
  }
})

test('radio edits, sidechain and LFO mappings survive a local scene link', async () => {
  let s = { ...m.defaults, ...m.spiritPresets[2].patch, audioSpirit: 64, audioSpiritHold: 1 }
  for (const key of keys) {
    s = { ...s, ...m.editMapping(s, { key, bit: 4, amount: -0.1 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, amount: 0.7, lane: 2 }) }
  }
  const json = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
  const url = await m.shareURL(json, 'https://example.org/')
  const data = await m.readShare(new URL(url).hash)
  const { settings } = m.restoreScene(data, new m.CameraRig(), new m.Simulation())
  for (const key of keys) {
    assert.equal(settings[key], s[key])
    assert.equal(settings.routes[key], 20)
    assert.equal(settings.chainLanes[key], 2)
    assert.deepEqual(settings.routeAmounts[key], s.routeAmounts[key])
  }
})

test('the scan turns at the scale ends and bandwidth is measured at half amplitude', () => {
  assert.deepEqual([-1, -0.5, 0, 0.5, 1].map(m.foldBand).map(Math.abs), [0, 1, 0, 1, 0])
  for (let i = -999; i <= 1000; i++) {
    const a = m.foldBand(i / 1000), b = m.foldBand((i - 1) / 1000)
    assert.ok(Math.abs(a) <= 1 && Math.abs(a - b) <= 0.002001)
    assert.equal(m.reception(i / 1000), m.reception(-i / 1000))
  }
  assert.equal(m.reception(0), 1)
  assert.equal(m.reception(0.5), 0.5)
  assert.equal(m.reception(1.07), 0)
  for (const { khz, ratio, slope } of m.beacons) {
    assert.ok(khz > m.bandStart && khz < m.bandEnd)
    assert.ok(ratio * 330 + slope * m.spirit.controls.audioSpiritWidth[2] < 5000)
  }
})

test('the displayed swell and its two audio curves agree at every shade of the shape control', () => {
  for (let i = 0; i <= 100; i++) {
    const rise = i / 100
    assert.equal(m.swellGain(rise, 0, i), 1)
    for (const depth of [0, 30, 100]) {
      for (const shape of [0, 50, 83, 100]) {
        const actual = m.swellGain(rise, depth, shape)
        const blend = 1 + depth / 100 * ((1 - shape / 100) * (rise - 1) + shape / 100 * (rise ** 6 - 1))
        assert.ok(actual >= 0 && actual <= 1 && Math.abs(actual - blend) < 1e-12)
      }
    }
  }
})
