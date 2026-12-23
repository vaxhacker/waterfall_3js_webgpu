import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { realFalls, realFallsUniforms } from './src/sim/real-falls'
      export { realFallsBank } from './src/ui/real-falls'
      export { settingLocations } from './src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { realFalls, realFallsBank, realFallsUniforms, settingLocations } = await import(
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
})
