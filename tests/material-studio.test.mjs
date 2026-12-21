import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const studios = [
  ['gallium', 'Liquid metal', 'tension', 'metalTension', 'Split atom', 500],
  ['caldera', 'Magma', 'viscosity', 'magmaViscosity', 'Kiln breath', 16100],
]
const apply = (kind, s, patch) => m.applyPatch(s, m.materialEdit(kind, s, patch))
const water = { ...m.defaults, ...m.withLiquid('Water'), liquidMix: 0, mixDoseC: 0, mixDoseD: 0 }

for (const [kind, liquid, master, dose, name, expected] of studios) {
  const programs = m[kind + 'Programs']
  const keys = m[kind + 'Keys']
  const program = programs.find(item => item.name === name)

  test(kind + ' programs and dials activate the intended liquid without requiring an extra click', () => {
    const original = Object.freeze({ ...water, liquidB: 'Oil', liquidC: 'Honey', liquidD: 'Maple syrup' })
    assert.ok(program)
    assert.ok(programs.length >= 6)
    assert.equal(new Set(programs.map(item => item.name)).size, programs.length)
    const display = m.materialDials(kind, original, original)
    assert.equal(display.liquid, liquid)
    assert.equal(m.activeMaterial(kind, original), false)
    assert.deepEqual(m.switchMaterial(kind, original, false), {})
    for (const { patch } of programs) {
      const s = apply(kind, original, patch)
      assert.ok(m.activeMaterial(kind, s))
      assert.deepEqual(m.switchMaterial(kind, s, true), {})
      const saved = m.validateSettings(s)
      for (const key of keys) {
        assert.equal(saved[key], patch[key], key)
        assert.equal(m.assignable(key), true, key)
        for (const edge of [1, 2]) {
          const value = m.controls[key][edge]
          const edit = apply(kind, original, { [key]: value })
          assert.equal(edit.liquid, liquid)
          assert.equal(edit[key], value)
        }
      }
    }
  })

  test(kind + ' follows B, C, D and parallel doses. A keeps its own physics and open inlets retain their volume', () => {
    assert.ok(m.assignable(dose))
    const tests = [
      {liquidMix: 100, liquidB: 'Water'},
      {liquidMix: 47, liquidB: liquid},
      {liquidC: liquid, mixDoseC: 20},
      {liquidD: liquid, mixDoseD: 100},
      {liquidB: liquid, liquidMix: 34, liquidC: liquid, mixDoseC: 50, liquidD: 'Oil', mixDoseD: 5},
    ]
    for (const patch of tests) {
      const start = { ...water, ...patch }
      const next = apply(kind, start, program.patch)
      assert.equal(next.liquid, 'Water')
      assert.equal(next[master], water[master])
      assert.equal(next[dose], expected)
      assert.equal(m.materialDials(kind, next, next)[master], expected)
      assert.equal(m.materialDials(kind, next, { ...next, [dose]: 3 })[master], 3)
      for (const key of ['liquidMix', 'mixDoseC', 'mixDoseD']) assert.equal(next[key], start[key])
      const low = { ...next, [dose]: m.controls[dose][1] }
      const high = { ...next, [dose]: m.controls[dose][2] }
      const sim = new m.Simulation()
      assert.ok(m.liveSettings(high, sim)[master] > m.liveSettings(low, sim)[master])
      for (const s of [low, high]) assert.equal(m.liveSettings(s, sim)[master], m.liquidState(s)[master])
      const off = m.applyPatch(next, m.switchMaterial(kind, next, false))
      assert.equal(m.shareOf(off, liquid), 0)
      assert.equal(off.liquidD, next.liquidD === liquid && next.mixDoseD ? 'Water' : next.liquidD)
    }
  })

  test(kind + ' one material stays in unison across duplicate open ports and a hidden A is never edited', () => {
    const start = { ...water, ...m.withLiquid(liquid), liquidB: liquid, liquidC: liquid, mixDoseC: 5 }
    for (const liquidMix of [0, 1, 50, 99, 100]) {
      const next = apply(kind, { ...start, liquidMix }, { [master]: 45 })
      assert.ok(Math.abs(m.liquidState(next)[master] - 45) < 1e-8)
      assert.equal(next[master], liquidMix === 100 ? start[master] : 45)
    }
  })
}

test('pure mercury is the only finish that clears the blend', () => {
  const blend = { ...water, liquidB: 'Honey', liquidMix: 70, liquidD: 'Liquid metal', mixDoseD: 25, mixDoseC: 15 }
  for (const { name, patch } of m.galliumPrograms) {
    const selected = apply('gallium', blend, patch)
    const pure = name === 'Pure mercury'
    assert.equal(m.shareOf(selected, 'Liquid metal'), pure ? 1 : m.shareOf(blend, 'Liquid metal'))
    if (pure) assert.equal(selected.ior, m.mercuryIndex)
  }
})

test('material programs survive scene and URL round trips, including modulation and pre-device scenes', async () => {
  const legacy = { ...water }
  const extra = ['metalTension', 'magmaViscosity', 'magmaPlate', 'magmaFracture', 'magmaFront', 'magmaPulse']
  for (const key of extra) delete legacy[key]
  const compatible = m.validateSettings(legacy)
  for (const key of extra) assert.equal(compatible[key], m.defaults[key], key)
  const s = { ...m.preset(0), ...m.withLiquid('Water'), liquidB: 'Liquid metal', liquidMix: 35, liquidC: 'Magma', mixDoseC: 10,
    metalTension: 240, magmaViscosity: 13100, magmaPlate: 13, magmaFracture: 14, magmaFront: 91, magmaPulse: 27,
    routes: { metalTension: 4, magmaViscosity: 16, magmaFront: 1 } }
  const saved = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
  const link = new URL(await m.shareURL(saved, 'https://waterfall.test/'))
  for (const json of [saved, await m.readShare(link.hash)]) {
    const out = m.restoreScene(json, new m.CameraRig(), new m.Simulation()).settings
    for (const key of [...extra, 'liquidB', 'liquidC', 'mixDoseC', 'routes']) assert.deepEqual(out[key], s[key], key)
  }
})

test('renderer receives each Caldera uniform at both endpoints and in the middle', () => {
  const { device, output, rig, renderer, sim, maps, s } = setup(m.withLiquid('Magma'))
  try {
    for (const f of [0, .37, 1]) {
      const state = { ...s, magmaFront: f * 100, magmaFracture: 100 - f * 100, magmaPlate: f * 100, magmaPulse: 100 - f * 100 }
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 0)
      const data = device.log.uniforms.filter(u => u.length === globalsLength)
      assert.ok(data.length > 0)
      for (const frame of data) {
        assert.deepEqual(readGlobal(frame, 'caldera'), [f, 1 - f, 2 ** ((50 - f * 100) / 32), 1 - f].map(Math.fround))
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})
