import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const names = ['A Wizard’s Palace', 'The Missing Astronomer', 'Winter Orrery']
const scenes = names.map(name => m.preset(m.presets.findIndex(p => p.name === name)))
const keys = Object.keys(m.palace.defaults)

test('palace gallery, instant bank, live targets and saved settings agree', () => {
  const bank = m.palaceBank
  assert.deepEqual([...bank.fields, ...bank.groups.flatMap(group => group.fields)].sort(), [...keys].sort())
  const main = scenes[0]
  for (const key of keys) {
    const [, lo, hi] = m.palace.controls[key]
    const a = { ...main, [key]: lo }, b = { ...main, [key]: hi }
    const staticMesh = m.palaceTerrain.includes(key)
    assert.equal(m.fieldKey(a) !== m.fieldKey(b), staticMesh, key)
    assert.equal(m.assignable(key), !staticMesh, key)
    if (!staticMesh) assert.notDeepEqual(m.palaceUniforms(a, 1.1), m.palaceUniforms(b, 1.1), key)
  }
  for (const recipe of Object.values(m.palaceRecipes)) {
    const next = m.applyPatch(main, { ...bank.base, ...recipe })
    assert.equal(next.flow, main.flow)
    assert.equal(next.frameYaw, main.frameYaw)
    assert.equal(next.audioBells, main.audioBells)
    assert.deepEqual(next.routes, main.routes)
    for (const key of keys) assert.equal(m.validateSettings(next)[key], next[key], key)
  }
  const legacy = { ...main }
  for (const key of keys) delete legacy[key]
  const restored = m.validateSettings(legacy)
  for (const key of keys) assert.equal(restored[key], m.palace.defaults[key])
  for (const s of scenes) {
    assert.ok(s.palaceHeight > 0)
    assert.ok(m.macros(s).some(row => row.targets.some(t => t.key === 'palaceLight')))
    assert.equal(m.macros(s).some(row => row.targets.some(t => t.key === 'wizardHatYaw')), s.wizardHat > 0)
    const raw = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    const loaded = m.restoreScene(raw, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(loaded[key], s[key])
  }
})

test('vault clears the lip, contact caps displace water only at piers, disabling restores the same bank', () => {
  const base = { ...scenes[0], foliage: false, palaceHeight: 0 }
  let count = 0
  m.wizardPalace(base, () => count++, false)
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

test('the hat mesh is indexed, closed around each ring and finite at the hooked tip', () => {
  const { vertices, indices } = m.wizardHat()
  const inks = new Set()
  assert.ok(vertices.length % 8 === 0 && indices.length % 3 === 0)
  assert.ok(indices.length > vertices.length / 8)
  assert.ok(indices.every(i => i * 8 < vertices.length))
  assert.ok(vertices.every(Number.isFinite))
  assert.ok(vertices.length / 8 < 5000)
  for (let i = 0; i < vertices.length; i += 8) {
    const [x, y, z, nx, ny, nz, ink, edge] = vertices.subarray(i, i + 8)
    assert.ok(Math.hypot(nx, ny, nz) > .9999)
    assert.ok(Math.hypot(x, z) < 1.11 && y < 1.4)
    assert.ok(!edge || y < .26)
    inks.add(ink)
  }
  assert.equal(inks.size, 5)
  const s = scenes[1]
  const fixed = { ...s, wizardHatDrift: 0 }
  assert.equal(m.palaceUniforms(fixed, 0, { at: () => 1 })[6], 0)
  assert.equal(m.palaceUniforms(fixed, 0, { at: () => -1 })[6], fixed.wizardHat / 2)
  assert.deepEqual(m.palaceUniforms(fixed, 0), m.palaceUniforms(fixed, 3600))
  assert.notDeepEqual(m.palaceUniforms(s, 0), m.palaceUniforms(s, 1))
})

test('hat frames keep the brim over water and inside a narrow portrait through three minutes of drift', () => {
  // Project the unpitched mesh. Only the GPU knows the transient wave displacement.
  const { vertices } = m.wizardHat()
  const point = new Vector3(), idle = new Set()
  for (const s of scenes.slice(0, 2)) {
    const banks = m.landscape(s, true)
    const terrain = new m.Terrain(banks.vertices, banks.solidCount, s.basin, s.depth)
    const rig = new m.CameraRig()
    rig.frame(s)
    let edge = 0, ground = -Infinity
    for (let time = 0; time <= 180; time++) {
      if (time) rig.advance(1, s, idle)
      rig.update(390 / 844, s.fov, 0, s, terrain)
      const [, , , , x, z, radius, turn] = m.palaceUniforms(s, time, terrain)
      assert.ok(radius > 0)
      const cos = radius * Math.cos(turn), sin = radius * Math.sin(turn)
      for (let i = 0; i < vertices.length; i += 8) {
        const u = vertices[i], v = vertices[i + 2]
        point.set(x + u * cos + v * sin, radius * vertices[i + 1], z + v * cos - u * sin)
        ground = Math.max(ground, terrain.at(point.x, point.z))
        point.applyMatrix4(rig.vp)
        edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y))
      }
    }
    assert.ok(ground < 0, 'the brim crosses dry land')
    assert.ok(edge < .98, 'the brim or tip leaves the portrait')
  }
})

test('hat draw shares live and mirrored pose, water contact and probe IDs, with no draw on hard floors', () => {
  const { s, device, maps, output, sim, rig, renderer } = setup({ ...scenes[1], model: 'Physical', quality: 'High' })
  const { log } = device
  const draw = patch => {
    log.draws.length = log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return log.draws.filter(([v]) => v === 'wizardHatVS')
  }
  try {
    assert.equal(draw({ wizardHat: 0 }).length, 0)
    assert.equal(draw({ hardFloor: true }).length, 0)
    const pair = draw({})
    for (let k = 0; k < 240; k++) {
      const values = m.palaceUniforms(s, k * .75, renderer.terrain)
      assert.ok(values[6] > 0, 'drift crossed a dry bank')
    }
    assert.equal(pair.length, 2)
    assert.deepEqual(pair[0], pair[1])
    const frames = log.uniforms.filter(row => row.length === globalsLength)
    assert.equal(frames.length, 2)
    const expected = m.palaceUniforms(s, sim.time).map(Math.fround)
    for (const frame of frames) {
      const data = ['palace', 'hat', 'hatFelt'].flatMap(key => readGlobal(frame, key))
      assert.deepEqual(data, expected)
    }
    assert.equal(m.zoneForTag(111), 'Stone')
    assert.equal(m.zoneForTag(112), 'Props')
    assert.equal(m.identify(111, s).label, 'A Wizard’s Palace')
    assert.equal(m.identify(112, s).label, 'Wizard hat')
    assert.equal(draw({ wizardHat: 0 }).length, 0)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(log.live, 0)
  }
})
