import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { studies, reefResidents } from './src/gpu/intertidal'
      export { reefGroups, reefNames, reefKeys } from './src/sim/intertidal'
      export { sceneProps, PropPass } from './src/gpu/props'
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
  .filter(([path]) => path.startsWith('World › Pond life') || path === 'World › Sea life' || path === 'World › Living reef')
  .flatMap(([, keys]) => keys.split(' ')).filter(k => k !== 'reefLayout').sort()

test('Tidepool brings the three World folders and the clarity control together once', () => {
  assert.deepEqual([...m.tidepoolKeys].sort(), [...life, 'clearWater'].sort())
  assert.ok(m.tidepoolApp.keys.includes('reefLayout'))
  for (const key of m.tidepoolApp.keys) {
    assert.ok(m.otherLocations[key].includes('Apps › Tidepool'), key)
    assert.equal(m.instrumentFor(key), m.otherLocations[key].includes('Apps › FATHOMZ') ? 'fathomz' : 'tidepool', key)
  }
  for (const term of ['duckweed', 'jellyfish', 'lily', 'frogs']) assert.ok(m.findApps(term).ids.includes('tidepool'))
})

test('all habitats replace just the living things and stay on the slider steps', () => {
  assert.equal(new Set(m.habitats.map(h => h.name)).size, 9)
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

test('Living reef stocks all 22 colonies and only those selected enter the submerged pass', () => {
  const s = { ...m.defaults, ...m.habitats.find(h => h.name === 'Living reef').patch }
  assert.deepEqual(Object.keys(m.studies).sort(), [...m.reefNames].sort())
  assert.equal(m.reefResidents.length, 22)
  for (const key of m.reefKeys) {
    const family = m.reefResidents.filter(p => p.id.startsWith(`reef-${key}-`))
    assert.equal(family.length, m.reefGroups[key].length)
    assert.equal(family.length, s[key])
    for (let i = 0; i <= family.length; i++) {
      assert.equal(family.reduce((sum, prop) => sum + prop.instances({ ...s, [key]: i }), 0), i)
    }
  }
  for (const prop of m.reefResidents) {
    assert.ok(m.sceneProps.includes(prop) && prop.submerged)
    assert.equal(prop.instances(s), 1)
    assert.equal(prop.instances({ ...s, ...m.emptyPool }), 0)
    assert.equal(prop.instances({ ...s, hardFloor: true }), 0)
  }
  const bells = m.sceneProps.find(p => p.id === 'bell')
  assert.equal(bells.instances(s), s.jellies)
  assert.ok(bells.transparent && bells.submerged)
  assert.equal(m.sceneProps.find(p => p.id === 'reef').instances(s), s.fish + s.rays)
})

test('the live reef has finite indexed surfaces, signed limb assignments and a bounded mesh budget', () => {
  for (const level of [0, 1]) {
    let bytes = 0, triangles = 0
    for (const [id, prop] of m.reefResidents.entries()) {
      const { vertices, indices } = prop.geometry.generate(level)
      const stride = prop.rows * 4
      assert.equal(vertices.length % stride, 0)
      assert.ok(vertices.every(Number.isFinite), prop.id)
      assert.ok(indices.every(i => i < vertices.length / stride), prop.id)
      assert.equal(indices.length % 3, 0)
      const parts = new Set()
      for (let i = 0; i < vertices.length; i += stride) {
        const k = vertices[i + 3]
        assert.ok(k === id || k === -1 || k === -2, prop.id)
        if (k === id) parts.add(vertices[i + 7])
      }
      if (prop.id.includes('octopus')) assert.deepEqual([...parts].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8])
      if (/crabs|shrimp/.test(prop.id)) assert.ok(parts.has(-1) && parts.has(1) && parts.has(6))
      bytes += vertices.byteLength + indices.byteLength
      triangles += indices.length / 3
    }
    assert.ok(bytes < 64 * 1024 * 1024, `${bytes} bytes`)
    assert.ok(triangles < 1500000, `${triangles} triangles`)
  }
})
