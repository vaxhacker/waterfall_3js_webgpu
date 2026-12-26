import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const main = { ...m.preset(0), ...m.palaceRecipes['Star gate'] }
const keys = Object.keys(m.palace.defaults)

test('the observatory is an independent building with seven controls and no gallery tour', () => {
  const bank = m.palaceBank
  assert.equal(bank.title, 'Observatory')
  assert.equal(keys.length, 7)
  assert.deepEqual([...bank.fields].sort(), [...keys].sort())
  assert.ok(!m.sceneProps.some(prop => prop.id === 'wizard-hat'))
  assert.ok(!m.tours.some(tour => tour.name === 'A Wizard’s Palace'))
  assert.ok(!Object.keys(m.defaults).some(key => key.startsWith('wizardHat')))
  assert.ok(!Object.keys(m.controls).some(key => key.startsWith('wizardHat')))
  assert.ok(!Object.hasOwn(bank.recipes, 'Hat alone'))
  for (const key of keys) {
    const [, lo, hi] = m.palace.controls[key]
    const a = { ...main, [key]: lo }, b = { ...main, [key]: hi }
    const staticMesh = m.palaceTerrain.includes(key)
    assert.equal(m.fieldKey(a) !== m.fieldKey(b), staticMesh, key)
    assert.equal(m.assignable(key), !staticMesh, key)
    if (!staticMesh) assert.notDeepEqual(m.palaceUniforms(a), m.palaceUniforms(b), key)
  }
  for (const recipe of Object.values(m.palaceRecipes)) {
    for (const key of Object.keys(recipe)) assert.ok(keys.includes(key), key)
    const next = m.applyPatch(main, { ...bank.base, ...recipe })
    assert.equal(next.flow, main.flow)
    assert.equal(next.frameYaw, main.frameYaw)
    assert.equal(next.audioBells, main.audioBells)
    assert.deepEqual(next.routes, main.routes)
    const raw = m.sceneJSON(next, new m.CameraRig(), new m.Simulation(), 0)
    const loaded = m.restoreScene(raw, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(loaded[key], next[key], key)
  }
  const legacy = { ...main }
  for (const key of keys) delete legacy[key]
  const restored = m.validateSettings(legacy)
  for (const key of keys) assert.equal(restored[key], m.palace.defaults[key])
})

test('vault clears the lip, contact caps displace water only at piers, disabling restores the same bank', () => {
  const base = { ...main, foliage: false, palaceHeight: 0 }
  let count = 0
  m.stoneObservatory(base, () => count++, false)
  assert.equal(count, 0)
  assert.equal(m.fieldKey(base), m.fieldKey({ ...base, palaceSpan: 8.5, palaceBays: 4 }))
  for (const preview of [true, false]) {
    const off = m.landscape(base, preview)
    const restored = m.landscape({ ...base, ...m.palace.defaults }, preview)
    assert.deepEqual(off.vertices, restored.vertices)
    for (const palaceHeight of [.01, 1.5]) for (const palaceSpan of [4, 9]) {
      const s = { ...base, palaceHeight, palaceSpan, palaceBays: 4 }
      const { vertices, architecture } = m.landscape(s, preview)
      const stones = vertices.subarray(8 * architecture.start, 8 * architecture.end)
      assert.ok(stones.length && stones.length % 24 === 0)
      assert.ok(stones.every(Number.isFinite))
      assert.deepEqual(vertices.subarray(0, off.solidCount * 8), off.vertices)
      const water = new m.Terrain(stones, stones.length / 8, s.basin, s.depth)
      const pier = -.72 + .86 + palaceSpan * .5
      for (let i = 0; i <= 4; i++) {
        const z = -3.84 + 3 * i
        assert.ok(water.at(pier, z) > 0)
        if (i) assert.ok(water.at(pier, z - 1.5) < 0)
        assert.ok(water.at(-.72, z) < 0)
      }
      for (let i = 0; i < stones.length; i += 8) {
        const [x, y,, nx, ny, nz, kind] = stones.subarray(i, i + 8)
        assert.ok(Math.hypot(nx, ny, nz) > .9999)
        assert.ok(kind === 4 || kind === 5.125)
        if (Math.abs(x + .72) < 1.54) assert.ok(y > 6.39)
      }
    }
  }
})

test('the observatory sends only stone, lamp and tower values to both render passes', () => {
  const { s, device, maps, output, sim, rig, renderer } = setup({ ...main, model: 'Physical', quality: 'High' })
  const { log } = device
  try {
    renderer.render(output, rig, sim, s, 0)
    const frames = log.uniforms.filter(row => row.length === globalsLength)
    assert.equal(frames.length, 2)
    const expected = [s.palacePatina, s.palaceLight, s.palaceIvory, s.palaceHeight].map(Math.fround)
    for (const frame of frames) assert.deepEqual(readGlobal(frame, 'palace'), expected)
    assert.equal(m.zoneForTag(111), 'Stone')
    assert.equal(m.identify(111, s).label, 'Observatory')
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(log.live, 0)
  }
})
