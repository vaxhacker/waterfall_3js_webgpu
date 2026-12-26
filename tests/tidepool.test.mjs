import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { studies } from './src/ui/tidepool-render'
      export { tidepoolApp, tidepoolKeys } from './src/ui/tidepool-app'
      export { emptyPool, habitats, occupied } from './src/ui/tidepool-looks'
      export { controls, defaults } from './src/sim/settings'
      export { otherLocations, settingLocations } from './src/ui/setting-locations'
      export { findApps } from './src/ui/app-directory'
      export { instrumentFor } from './src/ui/instrument-catalog'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.svg': 'empty' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

const life = Object.entries(m.settingLocations)
  .filter(([path]) => path.startsWith('World › Pond life') || path === 'World › Sea life')
  .flatMap(([, keys]) => keys.split(' ')).sort()

test('Tidepool brings both World folders and the clarity control together once', () => {
  assert.deepEqual([...m.tidepoolKeys].sort(), [...life, 'clearWater'].sort())
  for (const key of m.tidepoolKeys) {
    assert.ok(m.otherLocations[key].includes('Apps › Tidepool'), key)
    assert.equal(m.instrumentFor(key), m.otherLocations[key].includes('Apps › FATHOMZ') ? 'fathomz' : 'tidepool', key)
  }
  for (const term of ['duckweed', 'jellyfish', 'lily', 'frogs']) assert.ok(m.findApps(term).ids.includes('tidepool'))
})

test('all habitats replace just the living things and stay on the slider steps', () => {
  assert.equal(new Set(m.habitats.map(h => h.name)).size, 8)
  for (const { name, patch } of m.habitats) {
    assert.deepEqual(Object.keys(patch).sort(), life, name)
    assert.ok(m.occupied(patch), name)
    assert.ok(!m.occupied({ ...patch, ...m.emptyPool }), name)
    for (const [key, value] of Object.entries(patch)) {
      const [, low, high, step] = m.controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} · ${key}`)
    }
  }
})

test('the menu light follows the visible inhabitants', () => {
  const active = patch => m.tidepoolApp.active({ ...m.defaults, ...patch })
  assert.equal(active({}), '')
  for (const key of Object.keys(m.emptyPool)) assert.ok(active({ [key]: 1 }), key)
  assert.equal(active({ hardFloor: true, frogs: 1 }), '')
  assert.equal(active({ hardFloor: true, frogs: 1, rays: 1 }), 'Sea life')
})

test('all 22 macro studies build indexed geometry without image maps', () => {
  assert.equal(Object.keys(m.studies).length, 22)
  for (const [name, make] of Object.entries(m.studies)) {
    const group = make()
    let triangles = 0
    group.traverse(part => {
      if (!part.isMesh) return
      const { geometry, material } = part
      for (const key of ['position', 'normal', 'color']) {
        const values = geometry.getAttribute(key)
        assert.equal(values.count, geometry.getAttribute('position').count, name)
        assert.ok(values.array.every(Number.isFinite), name)
      }
      assert.ok(geometry.index.array.every(i => i < geometry.getAttribute('position').count), name)
      triangles += geometry.index.count / 3
      assert.equal(material.map, null, name)
      assert.ok(material.vertexColors, name)
      geometry.computeBoundingSphere()
      assert.ok(geometry.boundingSphere.radius > 0, name)
      geometry.dispose()
      material.dispose()
    })
    assert.ok(triangles > 1000, name)
  }
})
