import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, objectSlot, setup, standing } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { palmChoices, palmDefaults, palmDials, palmGrove, palmKinds, palmPlaces, palmsMove, palmTerrain } from './src/simulation/plants/palms/palms'
      export { hasTreeRoots } from './src/simulation/plants/tree-roots/tree-roots'
      export { buildPalms } from './src/renderer/plants/palms/palm-mesh'
      export { kindRows, kindTable, palmForms } from './src/renderer/plants/palms/palm-kinds'
      export { palmBreeze } from './src/renderer/plants/palms/palm-grove'
      export { findGround, growPalms, standPalms, underPalms } from './src/renderer/plants/palms/palm-sites'
      export { PalmGrove } from './src/renderer/plants/palms/palm-grove'
      export { palmLooks } from './src/interface/plants/palms/frondz-settings'
      export { rootedPatches } from './src/renderer/plants/planting'
      export { waterMark } from './src/simulation/camera/moves/shot'
      export { palmBank } from './src/interface/plants/palms/palms'
      export { searchSettings } from './src/interface/settings/catalog'
      export { settingLocations } from './src/interface/settings/jumps/setting-locations'
      export { lockGroups, shuffleDefaults } from './src/simulation/scenes/random'
      export { randomScene } from './src/simulation/scenes/sharing/config'
      export { assignable } from './src/simulation/modulation/destinations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { palmChoices, palmDefaults, palmDials, palmGrove, palmKinds, palmPlaces, palmsMove, palmTerrain, hasTreeRoots, buildPalms, kindRows, kindTable,
  palmForms, palmBreeze, findGround, growPalms, standPalms, underPalms, PalmGrove, palmLooks, rootedPatches, waterMark, palmBank, searchSettings, settingLocations, lockGroups, shuffleDefaults,
  randomScene, assignable } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(palmDefaults)
const scene = m.preset(m.presets.findIndex((p) => p.name === 'Palm Spring'))
/** Each new setting, moved off its start on its own. */
const moves = [{ palmKind: 'Royal' }, { palmPlace: 'In groves' }, { palmShare: 40 }, { palmUnder: 60 }, { palmSkirt: .5 }, { palmFruit: 6 },
  { palmShade: 1 }, { palmSnow: .7 }, { palmWind: 30 }, { palmSide: -.3 }, { palmDistance: .4 }, { palmSpread: 1.3 }, { palmSeed: 2 }]

test('scenes keep the palms they had, but for those made for the new kinds', () => {
  const planted = m.presets.filter((_, i) => palmGrove(m.preset(i))).map(({ name }) => name)
  assert.deepEqual(planted, ['Not One of Them Slouches', 'The Palms Bow First'])
  const all = Object.keys(m.defaults), first = all.indexOf(keys[0])
  assert.deepEqual(all.slice(first, first + keys.length), keys, 'links count on the order, so later settings follow the palms')
  for (let i = 0; i < m.presets.length; i++) {
    if (planted.includes(m.presets[i].name)) continue
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], palmDefaults[key], m.presets[i].name + ' ' + key)
    assert.equal(palmGrove(s), false)
  }
  for (const patch of moves) {
    assert.equal(palmGrove({ ...scene, ...patch }), true, Object.keys(patch)[0])
    assert.equal(palmGrove({ ...scene, ...patch, palms: 0 }), false)
  }
  assert.equal(palmGrove({ ...scene, palmOther: 'Date' }), false, 'a second kind needs a share')
  assert.equal(palmGrove({ ...scene, routes: { palmWind: 1 } }), true, 'wind that is automated through 0 changes no palm')
  const macroMap = [{ label: 'Gale', targets: [{ key: 'palmWind', low: 0, high: 60, home: 0, at: 0 }] }]
  assert.equal(palmGrove({ ...scene, macroMap, routes: { macro1: 1 } }), true, 'nor does an LFO on a macro that moves the wind')
  assert.equal(palmGrove({ ...scene, macroMap }), false, 'a macro that nothing moves leaves them alone')
})

test('saved scenes keep their bytes, and older ones open with their palms', () => {
  const index = m.presets.findIndex((p) => p.name === 'Palm Spring'), rig = new m.CameraRig()
  rig.frame(scene)
  const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), index)
  const text = save(scene)
  for (const key of keys) assert.ok(!text.includes(`"${key}"`), key)
  assert.deepEqual(m.validateSettings(JSON.parse(text).settings), scene)
  const grown = { ...scene, palmKind: 'Jungle', palmPlace: 'Framing the falls', palmSide: -.5, palmSeed: 3, palmSkirt: .5, palmWind: 30 }
  assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
  assert.throws(() => m.validateSettings({ ...scene, palmKind: 'Plastic' }))
})

test('the folder holds every palm setting once, and search finds them', () => {
  const all = Object.keys(m.defaults).filter((key) => /^palm(s$|[A-Z])/.test(key)).sort()
  const shown = [...palmBank.fields, ...palmBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual([...shown].sort(), all)
  const placed = Object.entries(settingLocations).filter(([path]) => path.startsWith('World › Palm trees')).flatMap(([, list]) => list.split(' '))
  assert.deepEqual(placed.sort(), all)
  assert.equal(searchSettings('palm trees')[0], 'palms')
  assert.ok(searchSettings('coconut').includes('palmFruit'))
})

test('Plants locks them, random scenes leave them out, and only their places cannot be automated', () => {
  assert.ok(keys.every((key) => lockGroups.Plants.includes(key)))
  for (const wild of [true, false]) {
    const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild })
    for (const key of keys) assert.equal(settings[key], palmDefaults[key], key)
  }
  const fixed = Object.keys(palmDials.controls).filter((key) => !assignable(key))
  assert.deepEqual(fixed, [...palmTerrain], 'automation never makes trees jump')
})

/** A live scene that keeps a list of the passes built inside its frames. */
async function running(patch = {}) {
  const w = setup({ ...scene, ...patch }), { device, output, rig, sim, renderer } = w, late = []
  const make = device.createRenderPipeline
  let inside = false, s = w.s
  device.createRenderPipeline = (spec) => {
    if (inside) late.push(spec.label ?? spec.vertex.entryPoint)
    return make(spec)
  }
  device.createRenderPipelineAsync = async (spec) => make(spec)
  renderer.warm(s, false)
  await renderer.p.settled()
  return { ...w, late, frame(next = {}) {
    s = { ...s, ...next }
    device.log.draws.length = 0
    inside = true
    try { renderer.render(output, rig, sim, s, 0) } finally { inside = false }
    const drawn = (name) => device.log.draws.some((entry) => entry.includes(name))
    return { plain: drawn('palmVS'), grove: drawn('groveVS'), shade: drawn('groveSun') }
  }, end() {
    renderer.destroy()
    output.destroy()
    w.maps.destroy()
  } }
}
const plain = { plain: true, grove: false, shade: false }

test('the plain palms stay up until the grove is compiled, and come back at once', async () => {
  const w = await running()
  assert.deepEqual(w.frame(), plain)
  assert.equal(standing(w.renderer, 'palm grove'), undefined)
  for (const patch of [{ palmWind: 25 }, { palmShade: .8 }]) assert.deepEqual(w.frame(patch), plain, 'it waits')
  await w.renderer.looks.pending
  assert.deepEqual(w.frame(), { plain: false, grove: true, shade: true })
  assert.deepEqual(w.frame({ palmShade: 0 }), { plain: false, grove: true, shade: false })
  assert.deepEqual(w.frame({ palmWind: 0 }), plain)
  assert.equal(standing(w.renderer, 'palm grove'), undefined, 'and nothing is kept')
  await w.renderer.looks.pending
  w.frame({ palmWind: 5, routes: { palms: 1 } })
  const grove = standing(w.renderer, 'palm grove')
  assert.deepEqual(w.frame({ palms: 0 }), { ...plain, plain: false })
  w.frame({ palms: 6 })
  assert.ok(grove && standing(w.renderer, 'palm grove') === grove, 'automated palms keep their mesh')
  // The same through a macro.
  const mapped = (key) => ({ routes: { macro1: 1 }, macroMap: [{ label: 'Sway', targets: [{ key, low: 0, high: 6, home: 0, at: 0 }] }] })
  w.frame({ palms: 0, ...mapped('palms') })
  assert.ok(standing(w.renderer, 'palm grove') === grove, 'palms on a macro keep it too')
  assert.deepEqual(w.frame({ palms: 6, palmWind: 0, ...mapped('palmWind') }), { plain: false, grove: true, shade: false })
  assert.deepEqual(w.late, [], 'nothing is compiled inside a frame')
  w.end()
})

test('a scene that opens with a grove draws it in its first frame', async () => {
  const w = await running({ palmKind: 'Jungle', palmShade: 1 })
  assert.deepEqual(w.frame(), { plain: false, grove: true, shade: true })
  assert.deepEqual(w.late, [])
  w.end()
})

/** The ground of a scene, the places its palms always had, and where the camera opens. */
function land(name, patch = {}) {
  const { s, rig, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === name)), palms: 12, palmLean: .3, ...patch })
  const { terrain } = renderer, roots = new Float32Array(32 * 4)
  rootedPatches(s, terrain, roots)
  rig.frame(s)
  const { target, radius, yaw, pitch } = rig, eye = [target.x + radius * Math.cos(pitch) * Math.sin(yaw), target.z + radius * Math.cos(pitch) * Math.cos(yaw)]
  renderer.destroy()
  const grown = (find) => (next = {}) => growPalms({ ...s, ...next }, find({ ...s, ...next }, terrain, roots))
  return { s, terrain, roots, eye, all: grown(findGround), stand: grown(standPalms) }
}
const middle = -.5
/** Formations that share little: a gorge, a wide horseshoe, a cave, spires, ruins and bent space. */
const lands = ['Palm Spring', 'Iguazú Falls', 'Ember Grotto', 'Hailstone', 'Temple of Tides', 'Infinite Fold']
/** Where so little ground lies beside the falls that some palms would hide them: up to
 * seven of twelve, in bent space with all of them on one bank. */
const narrow = ['Ember Grotto', 'Temple of Tides', 'Infinite Fold']
const sliders = [{ palmSeed: 1 }, { palmSeed: 6, palmSide: 1 }, { palmSide: -1, palmDistance: -1 }, { palmDistance: 1, palmSpread: 2 }, { palmSpread: .4, palmSeed: 9 }]

/** Whether a place lies behind the front of the falling water, as the scene has it. */
function inWater(s) {
  const marks = Array.from({ length: 41 }, (_, i) => i / 20 - 1).flatMap((across) => [waterMark(s, 'Lip', across), waterMark(s, 'Impact', across)])
  const left = Math.min(...marks.map(({ x }) => x)), right = Math.max(...marks.map(({ x }) => x))
  return (x, z) => x > left && x < right && marks.some((mark) => Math.abs(mark.x - x) < .3 && z < mark.z)
}

test('every palm finds dry, firm ground, clear of the falls and of the camera', () => {
  for (const name of lands) {
    const { s, terrain, eye, all, stand } = land(name), wet = inWater(s)
    for (const palmPlace of palmPlaces) for (const patch of sliders) {
      const palms = all({ palmPlace, ...patch }), told = `${name} · ${palmPlace} · ${JSON.stringify(patch)}`
      assert.equal(palms.length, 12, told)
      const kept = stand({ palmPlace, ...patch })
      assert.ok(kept.length === 12 || narrow.includes(name) && kept.length >= 5, `${told}: ${kept.length} palms leave the falls in sight`)
      for (const [i, { x, y, z, lean, height, bend }] of palms.entries()) {
        const ground = terrain.at(x, z)
        assert.ok(!wet(x, z), `${told}: not under the falling water`)
        assert.ok(y > 3 || !wet(x + lean[0] * height, z + lean[1] * height), `${told}: with its crown beside it`)
        assert.ok(ground > .05 && Math.abs(ground - .18 - y) < .01, `${told}: on the ground`)
        for (const way of [.12, .25, .4, .55, .7, .85, 1]) {
          const run = way + bend * way * (1 - way)
          assert.ok(terrain.at(x + lean[0] * height * run, z + lean[1] * height * run) < y + height * way + .05, `${told}: its trunk grows into no rock`)
        }
        assert.ok(z >= -1 || Math.abs(x - middle) >= 2.7, `${told}: beside the falls`)
        assert.ok(z >= -3 || Math.abs(x - middle) >= 4.1, `${told}: beside the river above them`)
        assert.ok(Math.hypot(x - eye[0], z - eye[1]) >= 1.8, `${told}: clear of the camera`)
        for (const other of palms.slice(0, i)) assert.ok(Math.hypot(x - other.x, z - other.z) > .7, `${told}: apart`)
      }
    }
  }
})

/** The share of the falls that lies behind a crown when the scene opens. */
function hidden({ s, stand }, patch) {
  const look = { ...s, ...patch }, rig = new m.CameraRig(), sum = (a, b) => a.reduce((total, value, i) => total + value * b[i], 0)
  rig.frame(look)
  const { target, radius, yaw, pitch } = rig, out = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)]
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-out[1] * right[2], out[2] * right[0] - out[0] * right[2], out[1] * right[0]].map((v, i) => i === 1 ? v : -v)
  const zoom = 1 / Math.tan(look.fov * Math.PI / 360)
  const seen = (x, y, z) => {
    const way = [x - target.x - radius * out[0], y - target.y - radius * out[1], z - target.z - radius * out[2]], far = -sum(way, out)
    return { x: zoom * sum(way, right) / far, y: zoom * sum(way, up) / far, far }
  }
  const falls = Array.from({ length: 21 }, (_, i) => i / 10 - 1).flatMap((across) => {
    const lip = waterMark(look, 'Lip', across), foot = waterMark(look, 'Impact', across)
    return Array.from({ length: 11 }, (_, i) => seen(...['x', 'y', 'z'].map((axis) => lip[axis] + (foot[axis] - lip[axis]) * i / 10)))
  }).filter(({ x, y, far }) => far > 0 && Math.abs(x) < 16 / 9 && Math.abs(y) < 1)
  const crowns = stand(patch).map(({ kind, x, y, z, lean, height }) => {
    const wide = .62 * palmForms[kind].frond * look.palmReach * look.palmHeight, at = seen(x + lean[0] * height, y + height + .1 * wide, z + lean[1] * height)
    return { ...at, wide: zoom * wide / at.far }
  }).filter(({ far }) => far > .3)
  return falls.filter((at) => crowns.some((crown) => crown.far < at.far && Math.hypot(at.x - crown.x, (at.y - crown.y) / .75) < crown.wide)).length / falls.length
}
test('no look hides the falls when its scene opens', () => {
  for (const name of ['Palm Spring', 'Iguazú Falls', 'Dune Builder']) {
    const ground = land(name)
    for (const [look, patch] of Object.entries(palmLooks)) assert.ok(hidden(ground, patch) < .2, `${name} · ${look}: ${hidden(ground, patch)}`)
  }
})

test('a palm that would hide the falls goes, and nothing else changes for it', () => {
  const { s, terrain, roots, all, stand } = land('Infinite Fold', { ...palmLooks['Beach at noon'], palmUnder: 100 }), at = ({ x, y, z }) => [x, y, z].join()
  const found = all().map(at), kept = stand().map(at)
  assert.ok(kept.length >= 5 && kept.length < found.length, `${kept.length} of ${found.length}`)
  assert.deepEqual(kept, found.filter((place) => kept.includes(place)), 'the others stay where they are')
  assert.deepEqual(stand({ palms: 8 }).map(at), kept.filter((place) => found.indexOf(place) < 8), 'raising Palms only adds')
  for (const patch of [{ palmHeight: 1.4 }, { palmLean: 0 }, { palmCurve: 0 }, { palmReach: 1.4 }, { palmSkirt: 1 }, { flow: 3 }, { fov: 70 }])
    assert.deepEqual(stand(patch).map(at), kept, JSON.stringify(patch))
  const { device } = setup(s), grove = new PalmGrove(device, {}), straight = { amplitude: 0, palmShare: 90 }
  grove.plant(s, terrain, '', roots)
  const plant = ({ x, y, z, size, form, turn, dice, leaves }) => [x, y, z, size, form, turn, dice, leaves].join()
  const before = grove.palms.map(at), plants = underPalms(s, terrain, all()).map(plant), left = grove.shrubs.map(plant)
  assert.deepEqual(before, kept)
  assert.deepEqual(plants.filter((one) => left.includes(one)), left, 'its own plants go with it, and no others move')
  assert.ok(left.length > .4 * plants.length && left.length < plants.length, `${left.length} of ${plants.length} plants`)
  grove.plant(Object.assign(m.draftFrame(s), straight), terrain, '', roots)
  assert.deepEqual(grove.palms.map(at), before, 'not while an LFO or a morph runs')
  grove.plant({ ...s, ...straight }, terrain, '', roots)
  assert.notDeepEqual(grove.palms.map(at), before)
  grove.destroy()

  // In the 1.12.0 view one trunk stood in front of the curtain. The new
  // landing leaves that palm room farther out on the bank.
  const original = land('Victoria Falls', { reach: 1.01, fallSpread: .12, fallFlare: .93, fallWaist: .86 })
  const wide = land('Victoria Falls')
  for (const look of ['Still lagoon', 'Beach at noon']) {
    const patch = palmLooks[look]
    const planted = original.all(patch), visible = original.stand(patch).map(at)
    assert.equal(planted.length - visible.length, 1, look)
    const moved = wide.stand(patch)
    assert.equal(moved.length, planted.length, look)
    assert.deepEqual(moved.map(at), wide.all(patch).map(at), look)
    assert.deepEqual(moved.map(at).filter(place => visible.includes(place)), visible, look)
    const trunk = planted.find(p => !visible.includes(at(p)))
    const bank = moved.find(p => !visible.includes(at(p)))
    assert.ok(trunk && bank && bank.x < trunk.x, look)
  }
})

test('a scene opens with its palms where they stood when it was saved', () => {
  const at = ({ palms }) => palms.map(({ x, y, z }) => [x, y, z].join())
  for (const [name, patch, changes] of [
    ['Emerald Falls', { palms: 10, palmPlace: 'Framing the falls' }, [{ fish: 5 }, { jellies: 3 }]],
    ['Emerald Falls', { palms: 12, palmPlace: 'In groves' }, [{ fish: 5 }, { rays: 2 }]],
    ['The Kingfisher Road', { palms: 10, palmPlace: 'Framing the falls', path: 'Manual' }, [{ path: 'Upstream' }]],
    ['The Kingfisher Road', { palms: 10, palmPlace: 'Framing the falls' }, [{ riverLength: 4 }, { riverLength: 20 }]],
    // With an LFO on the width of the river, only the view follows what the scene has.
    ['The Kingfisher Road', { palms: 10, palmPlace: 'Framing the falls', routes: { riverWidth: 1 } }, [{ riverWidth: 1 }]],
  ]) {
    const { s, terrain, roots } = land(name, patch), { device } = setup(s), grove = new PalmGrove(device, {})
    grove.plant(s, terrain, '', roots)
    const before = at(grove)
    for (const change of changes) {
      const next = { ...s, ...change }, opened = new PalmGrove(device, {})
      grove.plant(next, terrain, '', roots)
      opened.plant(next, terrain, '', roots)
      assert.notDeepEqual(at(opened), before, 'the opening view is another one')
      assert.deepEqual(at(grove), at(opened), `${name} ${JSON.stringify(change)}`)
      opened.destroy()
    }
    // Fish that an LFO brings move nothing, nor does a river that it stretches.
    const live = (patch) => Object.assign(m.draftFrame(s), patch), swing = { fish: 8, jellies: 2, riverLength: 7, ...s.routes.riverWidth && { riverWidth: 2 } }
    grove.plant(s, terrain, '', roots)
    grove.plant(live(swing), terrain, '', roots)
    assert.deepEqual(at(grove), before)
    const swimming = new PalmGrove(device, {})
    swimming.plant(live(swing), terrain, '', roots)
    assert.deepEqual(at(swimming), before)
    // Palms that it takes away leave the others where they are.
    grove.plant(live({ palms: 6 }), terrain, '', roots)
    assert.ok(grove.palms.length && at(grove).every((place) => before.includes(place)), name)
    grove.destroy()
    swimming.destroy()
  }
})

test('trunks that grow with an LFO stay on the ground that was found once', () => {
  const { s, terrain, roots } = land('Palm Spring', { palmPlace: 'In groves', palmUnder: 60 }), { device } = setup(s)
  let asked = 0
  const ground = Object.create(terrain, { at: { value: (x, z) => { asked++; return terrain.at(x, z) } } })
  const grove = new PalmGrove(device, {}), where = () => grove.palms.map(({ x, y, z }) => [x, y, z].join())
  grove.plant(s, ground, '', roots)
  const before = where(), height = grove.palms[0].height, first = asked
  assert.ok(first > 1000)
  for (const patch of [{ palmHeight: 1.3 }, { palmLean: .9 }, { palmCurve: 1.8 }, { palmShare: 45 }, { palms: 12.7 }]) {
    grove.plant({ ...s, ...patch }, ground, '', roots)
    assert.deepEqual(where(), before)
  }
  assert.equal(asked, first, 'nothing looks for ground again')
  grove.plant({ ...s, palmHeight: 1.3 }, ground, '', roots)
  assert.ok(Math.abs(grove.palms[0].height / height - 1.3) < 1e-9, 'and still they grow')
  grove.plant({ ...s, palmDistance: .5 }, ground, '', roots)
  assert.ok(asked > first)
  grove.destroy()
})

test('a grove stands where it would after the scene is opened again when the starting view changes', () => {
  const { s, terrain, roots } = land('Hidden Sanctuary', { foliage: true, palms: 9, palmHeight: 1.2 }), { device } = setup(s)
  const kept = new PalmGrove(device, {}), where = (grove) => grove.palms.map(({ x, y, z }) => [x, y, z].join())
  const views = [{}, { frameRadius: 17 }, { frameRadius: 30 }].map((patch) => {
    const fresh = new PalmGrove(device, {}), view = { ...s, ...patch }
    for (const grove of [kept, fresh]) grove.plant(view, terrain, '', roots)
    assert.deepEqual(where(kept), where(fresh), JSON.stringify(patch))
    fresh.destroy()
    return where(kept).join()
  })
  assert.ok(new Set(views).size > 1, 'the view moves some palm')
  kept.destroy()
})

test('each slider of the grove does what it says', () => {
  const { stand } = land('Palm Spring'), mean = (list, of) => list.reduce((sum, item) => sum + of(item), 0) / list.length
  const left = (list) => list.filter(({ x }) => x < middle).length
  for (const palmPlace of palmPlaces.filter((place) => place !== 'Framing the falls')) {
    const across = [-1, -.5, 0, .5, 1].map((palmSide) => left(stand({ palmPlace, palmSide, palmSeed: 2 })))
    assert.ok(across.every((count, i) => !i || count <= across[i - 1]), `${palmPlace}: ${across}`)
    assert.ok(across[0] >= 11 && across[4] <= 1, `${palmPlace}: ${across}`)
  }
  const out = (palmDistance) => mean(stand({ palmDistance, palmSeed: 2 }), ({ x }) => Math.abs(x - middle))
  assert.ok(out(-1) < out(0) && out(0) < out(1), [-1, 0, 1].map(out).join(' '))
  const apart = (palmSpread) => { const list = stand({ palmSpread, palmSeed: 2 }), z = mean(list, (p) => p.z); return mean(list, (p) => Math.abs(p.z - z)) }
  assert.ok(apart(.4) < apart(1) && apart(1) < apart(2), [.4, 1, 2].map(apart).join(' '))
  const orders = Array.from({ length: 16 }, (_, palmSeed) => stand({ palmPlace: 'In groves', palmSeed }).map(({ x, z }) => [x, z].join()).join(' '))
  assert.equal(new Set(orders).size, 16)
  const heights = Object.fromEntries(palmPlaces.map((palmPlace) => [palmPlace, mean(stand({ palmPlace, palmSeed: 1 }), ({ y }) => y)]))
  assert.ok(heights['On the cliff'] > 3 && Object.entries(heights).every(([place, y]) => place === 'On the cliff' || y < 3), JSON.stringify(heights))
  assert.ok(mean(stand({ palmPlace: 'Far shore' }), ({ z }) => z) < 0)
  // Nothing else moves a tree that stands, and raising Palms only adds to them.
  for (const palmPlace of palmPlaces) {
    const palms = stand({ palmPlace, palmSeed: 3 }), at = ({ x, y, z }) => [x, y, z].join()
    assert.deepEqual(stand({ palmPlace, palmSeed: 3, palmWind: 90, palmFruit: 9, palmKind: 'Date', palmHeight: 1.2 }).map(at), palms.map(at))
    assert.deepEqual(stand({ palmPlace, palmSeed: 3, palms: 5 }).map(at), palms.slice(0, 5).map(at))
  }
})

test('the falls push a palm aside only where they are, and never with their flow', () => {
  const { s, roots, stand } = land('Iguazú Falls'), wet = inWater(s), kind = { palmKind: 'Jungle' }, palms = stand(kind)
  const old = palms.map((_, i) => roots.subarray(4 * i, 4 * i + 3)), at = ({ x, z }) => [x, z]
  assert.ok(old.filter(([x, , z]) => wet(x, z)).length > 2, 'some of the places it had lie in the falls')
  assert.ok(palms.every(({ x, z }) => !wet(x, z)))
  const kept = palms.filter(({ x, z }) => old.some((spot) => spot[0] === x && spot[2] === z))
  assert.ok(kept.length >= 6, `${kept.length} palms stay`)
  assert.deepEqual(stand({ ...kind, flow: 4, wind: 1 }).map(at), palms.map(at))
  assert.deepEqual(stand({ ...kind, palms: 4 }).map(at), palms.slice(0, 4).map(at))
})

test('a kind, wind or fruit leaves the palms of a scene where they stand', () => {
  const { s, roots, stand } = land('Palm Spring'), before = []
  for (let i = 0; i < 4 * s.palms; i += 4) if (roots[i + 1] > -50) before.push([roots[i], roots[i + 1], roots[i + 2]].join())
  assert.ok(before.length > 8)
  assert.deepEqual(stand({ palmKind: 'Jungle', palmWind: 40, palmFruit: 6 }).map(({ x, y, z }) => [x, y, z].join()), before)
})

test('two kinds share the grove, and plants only join it', () => {
  const { s, terrain, stand } = land('Palm Spring'), palms = stand({ palmShare: 50, palmKind: 'Royal' })
  assert.ok(palms.some(({ kind }) => kind === 'Royal') && palms.some(({ kind }) => kind === 'Fan'))
  const some = underPalms({ ...s, palmUnder: 40 }, terrain, palms), all = underPalms({ ...s, palmUnder: 100 }, terrain, palms)
  assert.ok(some.length > 20 && all.length > some.length)
  assert.deepEqual(all.slice(0, some.length), some)
})

test('the lists of faces fit their short numbers, and the kinds fit the shader', () => {
  const { indices, frond } = buildPalms(110)
  assert.ok(indices.every((i) => i < 65536) && indices.length % 3 === 0)
  assert.ok(frond(110, true).first + frond(110, true).count <= indices.length)
  assert.equal(kindTable(palmKinds).length, 4 * kindRows * palmKinds.length)
  assert.ok(kindTable(palmKinds).every(Number.isFinite))
  for (const kind of palmKinds) assert.ok(60 * palmForms[kind].pairs <= 110, kind)
})

test('wind starts at nothing and only grows, and still crowns keep their shade', () => {
  assert.deepEqual(palmBreeze({ palmWind: 0 }), [0, 0, 0])
  const pushes = [10, 25, 50, 75, 100].map((palmWind) => palmBreeze({ palmWind })).map(([steady, gusts]) => steady + gusts)
  assert.ok(pushes.every((push, i) => !i || push > pushes[i - 1]))
  const shaded = { ...scene, palmShade: 1, sway: 1, palmSway: 1, palmTempo: 1 }
  assert.equal(palmsMove(shaded), true)
  assert.equal(palmsMove({ ...shaded, sway: 0 }), false)
  assert.equal(palmsMove({ ...shaded, sway: 0, palmWind: 10 }), true)
  assert.equal(palmsMove({ ...shaded, palmShade: 0 }), false)
  assert.equal(hasTreeRoots({ ...scene, mangroves: 0, palmRoots: 1 }), true)
  assert.equal(hasTreeRoots({ ...scene, mangroves: 0, palmRoots: 1, palmWind: 10 }), false, 'the grove has feet of its own')
})

test('every kind keeps its shape over the whole range of its settings', {
  skip: !process.env.CASCADE_DAWN, timeout: 120000,
}, async () => {
  const { gpu, globals } = nativeGpu()
  const { GPUBufferUsage: B, GPUMapMode } = globals
  const device = await (await gpu.requestAdapter()).requestDevice()
  const w = await running({ palmKind: 'Jungle' }), { renderer, device: audit } = w
  try {
    const module = device.createShaderModule({
      code: renderer.p.object(objectSlot(renderer, 'palm grove').kind.passes).vertex.module.code + `
        @group(0) @binding(22) var<storage,read_write> points:array<vec4f>;
        @group(0) @binding(23) var<storage,read> drawn:array<vec2u>;
        @compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) id:vec3u) {
          let i=id.x;
          if(i<arrayLength(&points)){let v=gvPoint(GroveIn(drawn[i].x,drawn[i].y),false);points[i]=vec4f(v.p,length(v.n));}
        }`,
    })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'inspect' } })
    const dials = Object.keys(m.defaults).filter((k) => /^palm[A-Z]/.test(k) && typeof m.defaults[k] === 'number')
    const [low, high] = [1, 2].map((n) => Object.fromEntries(dials.map((k) => [k, m.controls[k][n]])))
    for (const palmKind of palmKinds) for (const patch of [{ palmWind: 25 }, { palmWind: 100, palmSnow: 1, palmSkirt: 1, palmFruit: 12, palmUnder: 100 }, { ...low, palmWind: 1 }, high]) {
      const written = new Map(), write = audit.queue.writeBuffer
      audit.queue.writeBuffer = (buffer, at, data, ...rest) => {
        written.set(buffer, data.slice())
        return write.call(audit.queue, buffer, at, data, ...rest)
      }
      audit.log.uniforms.length = 0
      w.frame({ ...scene, palmKind, ...patch, palms: 6 })
      audit.queue.writeBuffer = write
      // Each list the camera and the sun draw: some of its parts, and some of the points of each.
      const { look, lists, mesh: { plan } } = standing(renderer, 'palm grove'), drawn = []
      for (const { buffer, runs } of [lists.camera, lists.all]) for (const { first, count, from, many } of runs) {
        const ids = [...new Set(plan.indices.subarray(first, first + count))], words = written.get(buffer)
        for (let i = 0; i < many; i += Math.ceil(many / 6)) for (let j = i % 5; j < ids.length; j += Math.ceil(ids.length / 250)) drawn.push(ids[j], words[from + i])
      }
      const some = new Uint32Array(drawn), total = some.length / 2
      assert.ok(total > 2000, `${palmKind}: ${total} points`)
      const upload = (data, usage) => {
        const buffer = device.createBuffer({ size: data.byteLength, usage: usage | B.COPY_DST })
        device.queue.writeBuffer(buffer, 0, data)
        return buffer
      }
      const size = 16 * total
      const points = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC }), read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
      const frame = upload(audit.log.uniforms.find((data) => data.length === globalsLength), B.UNIFORM)
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: frame } }, { binding: 22, resource: { buffer: points } },
        { binding: 23, resource: { buffer: upload(some, B.STORAGE) } }] }))
      pass.setBindGroup(1, device.createBindGroup({ layout: pipeline.getBindGroupLayout(1), entries: [
        { binding: 0, resource: { buffer: upload(written.get(look), B.UNIFORM) } }] }))
      pass.dispatchWorkgroups(Math.ceil(total / 64))
      pass.end()
      cmd.copyBufferToBuffer(points, 0, read, 0, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const v = new Float32Array(read.getMappedRange())
      for (let i = 0; i < v.length; i += 4) {
        const told = `${palmKind} ${JSON.stringify(patch)} part ${some[i / 2 + 1] & 7} point ${some[i / 2]}: ${v.slice(i, i + 4).join(' ')}`
        assert.ok(Math.hypot(v[i], v[i + 1], v[i + 2]) < 45, told)
        assert.ok(v[i + 1] > -6 && v[i + 1] < 24, told)
        assert.ok(v[i + 3] > .4 && v[i + 3] < 1.6, told + ' has a normal')
      }
      points.destroy()
      read.destroy()
    }
  } finally {
    w.end()
    device.destroy()
  }
})

test('palms that are added beside the rock of a slope keep out of it too', () => {
  for (const name of ['Firefly Garden', 'Dial Tone at Sunrise']) {
    const { s, output, rig, sim, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === name)), slideRun: 3, palms: 4 })
    renderer.render(output, rig, sim, s, 0)
    renderer.render(output, rig, sim, { ...s, palms: 12 }, 0)
    const { land, ground, roots } = renderer
    for (let i = 0; i < 12; i++) if (roots[4 * i + 1] > -50) assert.ok(ground.at(roots[4 * i], roots[4 * i + 2]) <= land.at(roots[4 * i], roots[4 * i + 2]) + .05, `${name}, palm ${i + 1}`)
    renderer.destroy()
  }
})

test('no palm stands inside the rock of a slope', () => {
  let before = 0
  for (const [name, patch] of [['Sandstone Oasis', {}], ['Firefly Garden', {}], ['Palm Spring', {}], ['Sandstone Oasis', { palms: 12, palmPlace: 'Far shore', slideRun: 4 }], ['Firefly Garden', { palms: 8, palmPlace: 'Far shore' }]]) {
    const { s, output, rig, sim, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === name)), slideRun: 3, ...patch })
    renderer.render(output, rig, sim, s, 0)
    const { land, ground } = renderer, roots = new Float32Array(32 * 4)
    rootedPatches(s, land, roots)
    // The rock alone gives palms no other look, and none that stood clear of it another place.
    assert.equal(palmGrove(s), palmGrove({ ...s, slideRun: 0 }), name)
    const covered = (at) => ground.at(at.x, at.z) > land.at(at.x, at.z) + .05, stands = findGround(s, ground, roots)
    for (const [i, at] of findGround(s, land, roots).entries()) if (at && !covered(at)) assert.deepEqual([stands[i]?.x, stands[i]?.z], [at.x, at.z], name)
    const count = (terrain) => findGround(s, terrain, roots).filter((at) => at && covered(at)).length
    before += count(land)
    assert.equal(count(ground), 0, name)
    assert.ok(findGround(s, ground, roots).filter(Boolean).length >= Math.min(Math.floor(s.palms), 16) - 2, name)
    renderer.destroy()
  }
  assert.ok(before > 1, `${before} stood in it on the land without the rock`)
})
