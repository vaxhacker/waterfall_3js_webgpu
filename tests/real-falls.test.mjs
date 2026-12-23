import assert from 'node:assert/strict'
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
  assert.equal(realFalls.defaults.realFootLine, 0)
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
  const changed = { ...m.preset(0), realFootLine: .6 }
  const text = saved(changed, 0)
  const shared = await m.readShare(new URL(await m.shareURL(text, site)).hash)
  for (const file of [text, shared]) {
    const s = m.restoreScene(file, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(s[key], changed[key], key)
  }
})

test('the panel and Explorer cover the same settings', () => {
  assert.deepEqual([...realFallsBank.fields].sort(), [...keys].sort())
  const located = Object.entries(settingLocations).filter(([at]) => at.startsWith('Fluid › Real falls')).flatMap(([, v]) => v.split(' '))
  assert.deepEqual([...located].sort(), [...keys].sort())
  assert.equal(realFallsUniforms(m.preset(0)).length % 4, 0)
})
