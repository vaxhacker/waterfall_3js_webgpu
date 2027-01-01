import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { growLichen, growMoss, lichenTones, mossTones, peltGroups, peltIdle, peltKeys, peltLooks } from './packages/waterfall-core/src/ui/pelt-settings'
      export { lichenKinds, mossChoices, mossDials, mossKinds } from './packages/waterfall-core/src/sim/moss'
      export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { regions, shelters } from './packages/waterfall-core/src/sim/setting-options'
      export { hasMasonry } from './packages/waterfall-core/src/sim/growth'
      export { waterfallShapes } from './packages/waterfall-core/src/sim/designer'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
      export { choices } from './packages/waterfall-core/src/ui/catalog'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { growthBank } from './packages/waterfall-core/src/ui/growth'
      export { LastLook } from './packages/waterfall-core/src/ui/last-look'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const {
  growLichen, growMoss, lichenTones, mossTones, peltGroups, peltIdle, peltKeys, peltLooks,
  lichenKinds, mossChoices, mossDials, mossKinds, controls, defaults, preset, presets, regions, shelters, waterfallShapes, hasMasonry, landscape,
  choices, otherLocations, settingLocations, growthBank, LastLook,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

const older = ['mossCover', 'mossScale', 'mossPile', 'mossHue', 'lichen', 'lichenSize', 'lichenHue', 'propGrowth', 'growthWet']
const all = [...Object.keys(mossDials.controls), ...Object.keys(mossChoices), ...older].sort()

test('MOSS holds every setting for moss and lichen once, and World has them too', () => {
  assert.deepEqual([...peltKeys].sort(), all)
  assert.equal(new Set(Object.values(peltGroups).flat()).size, all.length - 6, 'placement, two kinds, two amounts and the ring stand outside the groups')
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › MOSS')).sort(), all)
  assert.deepEqual(settingLocations['World › Growth & vines › Moss & lichen'].split(' ').sort(), all)
  assert.deepEqual([...growthBank.groups.find(({ title }) => title === 'Moss & lichen').fields].sort(), all)
})

test('eight looks set every setting that is theirs alone, each within its range', () => {
  assert.equal(Object.keys(peltLooks).length, 8)
  const own = all.filter(key => key !== 'propGrowth' && key !== 'growthWet' && key !== 'mossPlacement')
  for (const [name, patch] of Object.entries(peltLooks)) {
    assert.deepEqual(Object.keys(patch).sort(), own, name)
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'string') { assert.ok(choices[key][1].includes(value), `${name} ${key}`); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
})

test('a look keeps its name through changes by hand, and loses it to an undo or another scene', () => {
  const [[name, look], [other, second]] = Object.entries(peltLooks), last = new LastLook(), before = { ...defaults }, worn = { ...before, ...look }
  const see = (s, scene = false) => { last.follow(s, scene); return last.name }
  assert.equal(see(before, true), undefined)
  last.apply(name, look, before)
  assert.equal(see(worn), name)
  assert.equal(see({ ...worn, mossCover: .3 }), name)
  assert.equal(see({ ...worn, mossCover: .3, flow: 2 }), name)
  assert.equal(see({ ...before, flow: 2 }), undefined, 'undone, whatever else changed since')
  assert.equal(see({ ...before, mossCover: .3 }), undefined)
  // The same look again changes nothing and leaves nothing to undo.
  last.apply(name, look, worn)
  assert.equal(see({ ...worn, mossCover: .3 }), name)
  last.apply(other, second, worn)
  assert.equal(see(worn), undefined, 'a look over another one')
  last.apply(name, look, before)
  assert.equal(see(worn, true), undefined, 'another scene')
})

test('a look loses its name once nothing of it is left, however many steps back that was', () => {
  const loaded = { ...defaults, mossCover: .6 }, moved = { ...loaded, mossHue: 40 }, names = Object.keys(peltLooks)
  /** The name after these steps: a look to put on, or settings to arrive at. */
  const walk = (...steps) => walkFrom(loaded, ...steps)
  const walkFrom = (loaded, ...steps) => {
    const last = new LastLook()
    let now = loaded
    for (const step of steps) {
      const look = peltLooks[step]
      if (look) last.apply(step, look, now, loaded)
      now = look ? { ...now, ...look } : typeof step === 'function' ? step(now) : step
      last.follow(now, false)
    }
    return last.name
  }
  for (const name of names) {
    assert.equal(walk(moved, name, loaded), undefined, `a slider, ${name}, then Reset all`)
    assert.equal(walk(name, now => ({ ...now, mossCover: .3 }), name, now => ({ ...now, mossCover: .4 })), name, `${name} twice, then changed by hand`)
    const born = { ...loaded, ...peltLooks[name] }, away = { ...born, mossDepth: born.mossDepth + .05 }
    assert.equal(walkFrom(born, away, name, away), undefined, `${name} in a scene that opened with it, undone`)
    assert.equal(walkFrom(born, away, name, now => ({ ...now, flow: 2 })), name)
    for (const other of names) if (other !== name) {
      // Both looks leave some settings at the plain value that the scene has too.
      assert.equal(walk(name, other, loaded), undefined, `${name}, ${other}, then Reset all`)
      assert.equal(walk(moved, name, other, moved), undefined, `a slider, ${name}, ${other}, then back to the slider`)
      assert.equal(walk(name, other, now => ({ ...now, mossCover: .4 })), other)
    }
  }
})

test('a press on a picture shows its plant, and leaves an amount that is set', () => {
  assert.deepEqual(growMoss({ ...defaults, mossCover: 0 }, 'Peat'), { mossKind: 'Peat', mossCover: 1 })
  assert.deepEqual(growMoss({ ...defaults, mossCover: .2 }, 'Peat'), { mossKind: 'Peat' })
  assert.deepEqual(growLichen({ ...defaults, lichen: 0 }, 'Map'), { lichenKind: 'Map', lichen: .5 })
  assert.deepEqual(growLichen({ ...defaults, lichen: 0, routes: { lichen: 1 } }, 'Map'), { lichenKind: 'Map' })
})

test('a slider rests, and says why, only while it would change nothing', () => {
  // A scene with a building, so that the rows of Place have something to do.
  const idle = patch => peltKeys.filter(key => peltIdle(key, { ...defaults, altar: true, propGrowth: .5, ...patch })).sort()
  const both = ['mossSpread', 'mossSpeed', 'mossHabitat', 'mossDry'], flatMoss = ['mossDepth', 'mossShoots', 'mossStalks', 'mossDrops', 'mossGlow', 'mossBlush']
  const lichen = ['lichenSize', 'lichenHue', 'lichenCurl']
  assert.deepEqual(idle({ lichen: 0 }), [...both, ...flatMoss, 'mossHang', ...lichen].sort())
  assert.deepEqual(idle({ mossKind: 'Cushion', lichen: 0 }), [...lichen, 'growthWet'].sort())
  assert.deepEqual(idle({ mossKind: 'Cushion', lichen: .4 }), ['growthWet', 'lichenCurl'])
  assert.deepEqual(idle({ mossKind: 'Cushion', lichenKind: 'Map', lichen: .4 }), ['growthWet'])
  // Beards hang as well, whatever the moss.
  assert.deepEqual(idle({ lichenKind: 'Beards', lichen: .4 }), [...flatMoss].sort())
  assert.ok(idle({ lichenKind: 'Map', lichen: .4 }).includes('mossHang'))
  assert.deepEqual(idle({ mossKind: 'Star', mossCover: 0, lichenKind: 'Map', lichen: .4 }), [...flatMoss, 'growthWet', 'mossHang', 'mossScale', 'mossPile', 'mossHue'].sort())

  // A curtain carries no stalks, and only peat has red heads of its own.
  const tips = patch => idle(patch).filter(key => key === 'mossStalks' || key === 'mossBlush')
  assert.deepEqual(tips({ mossKind: 'Curtain', mossStalks: 1 }), ['mossBlush', 'mossStalks'])
  assert.deepEqual(tips({ mossKind: 'Star', mossStalks: 0 }), ['mossBlush'])
  assert.deepEqual(tips({ mossKind: 'Star', mossStalks: 0, routes: { mossStalks: 1 } }), [])
  const macroMap = [{ label: 'Rise', targets: [{ key: 'mossStalks', from: 0, to: 1 }] }]
  assert.deepEqual(tips({ mossKind: 'Star', mossStalks: 0, macroMap, routes: { macro1: 1 } }), [], 'a macro moves the stalks')
  for (const mossKind of ['Peat', 'Wild mix']) assert.deepEqual(tips({ mossKind, mossStalks: 0 }), [])

  // Nothing to cover, or nothing that grows flat and follows the damp.
  const place = patch => idle(patch).filter(key => key === 'propGrowth' || key === 'growthWet')
  assert.deepEqual(place({ altar: false }), ['growthWet', 'propGrowth'])
  assert.deepEqual(place({ altar: false, mossCover: 1.2 }), ['propGrowth'])
  assert.deepEqual(place({ altar: false, mossKind: 'Star', mold: .2 }), ['propGrowth'])
  assert.deepEqual(place({ mossCover: 0 }), ['growthWet', 'propGrowth'])
  assert.match(peltIdle('growthWet', { ...defaults, mossKind: 'Star' }), /Natural spots only/)
})

test('Growth on buildings rests exactly where the scene has no masonry', () => {
  const finishes = [10, 14, 32, 100, 101, 155, 220]
  const scratch = new Float32Array(6 << 20)
  /** The same surfaces as in scene.wgsl. */
  const built = s => {
    const { vertices, solidCount } = landscape({ ...s, foliage: false }, true, scratch)
    for (let i = 0; i < solidCount * 8; i += 24) {
      const material = vertices[i + 6], kind = Math.floor(material + .5)
      if (kind === 4 || kind === 6 || (material === 5.125 && finishes.includes(Math.round(vertices[i + 7])))) return true
    }
    return false
  }
  for (const [key, names] of Object.entries({ region: regions, shelter: shelters, waterfallShape: waterfallShapes }))
    for (const name of names) assert.equal(hasMasonry({ ...defaults, [key]: name }), built({ ...defaults, [key]: name }), name)
  // Probe each control on its own. Only a positive hit needs the full
  // landscape copy made by built(), with foliage disabled.
  const probe = { ...defaults }
  let parts = 0
  for (const [key, value] of Object.entries(defaults)) {
    // Cables come with other machinery, and carry nothing themselves.
    if ((value !== 0 && value !== false) || key === 'machineCables') continue
    probe[key] = value === 0 ? controls[key]?.[2] : true
    if (hasMasonry(probe)) { assert.ok(built(probe), key); parts++ }
    probe[key] = value
  }
  assert.deepEqual(probe, defaults)
  assert.ok(parts > 35, `${parts} parts`)
  for (let i = 0; i < presets.length; i += 60) assert.equal(hasMasonry(preset(i)), built(preset(i)), presets[i].name)
})

test('each kind has its colors and its picture, and the pictures stay small', async () => {
  assert.deepEqual([Object.keys(mossTones), Object.keys(lichenTones)], [[...mossKinds], [...lichenKinds]])
  assert.ok((await stat('packages/waterfall-core/src/ui/samples/moss.webp')).size < 130_000)
})
