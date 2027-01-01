import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/mote-air'
      export * from './packages/waterfall-core/src/sim/mote-layers'
      export { moteCounts, moteControls, moteDefaults, moteRecipes, sinceDousing } from './packages/waterfall-core/src/sim/motes'
      export { controls, defaults, preset } from './packages/waterfall-core/src/sim/settings'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { sceneJSON, restoreScene, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { shareURL, readShare } from './packages/waterfall-core/src/sim/share'
      export { assignable, editMapping, liveSettings } from './packages/waterfall-core/src/sim/modulation'
      export { macros, makeTarget } from './packages/waterfall-core/src/sim/macros'
      export { ChamberAir, mistClimb, mistTravel } from './packages/waterfall-core/src/ui/dryft-air'
      export { grains, mote } from './packages/waterfall-core/src/ui/particle-motion'
      export { vatFlow } from './packages/waterfall-core/src/ui/dryft-vat'
      export { readGuides } from './packages/waterfall-core/src/ui/dryft-guides'
      export { desk, findView, parts } from './packages/waterfall-core/src/ui/dryft-desk'
      export { inPicture, fitCrop, pictureAspect, wholeScene } from './packages/waterfall-core/src/sim/scene-crop'
      export { levelHit, uprightHit, pictureRight, intoCrop, outOfCrop } from './packages/waterfall-core/src/sim/picture-ray'
      export { travel, reading, keyed } from './packages/waterfall-core/src/ui/setting-step'
      export { instruments, instrumentFor } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { settingLocations, otherLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  target: 'es2022',
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  plugins: [litStyles],
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { applyPatch, defaults, moteLayers, moteKeys, Simulation } = m

const quiet = applyPatch(defaults, { fogOpacity: .5, mistOpacity: .4, wind: 0 })
function run(sim, s, seconds) {
  for (let t = 0; t < seconds; t += .1) sim.advance(.1, s)
}
/** Rows as the instrument reads them: one air, fed by a running scene. */
function bench(settings, sim = new Simulation()) {
  const scene = { settings, live: settings }
  const air = new m.ChamberAir(() => ({ ...scene, seconds: sim.time, quench: sim.quench, transit: sim.transit, clocks: sim.motes }))
  return {
    sim, air,
    set(patch) { scene.settings = scene.live = applyPatch(scene.settings, patch) },
    get settings() { return scene.settings },
    advance(seconds) { run(sim, scene.live, seconds) },
    /** x, y, z of every particle the renderer is asked to draw. */
    places(family) {
      return Array.from({ length: air.motes.released(family) }, (_, i) => { const p = air.motes.place(family, i); return [p.x, p.y, p.z] })
    },
    read() { return Object.fromEntries(air.readings().map(row => [row.id, row])) },
  }
}

test('DRYFT owns every particle setting once and leaves other sources alone', () => {
  assert.deepEqual([...moteKeys].sort(), Object.keys(m.moteControls).sort())
  assert.equal(new Set(moteKeys).size, moteKeys.length)
  for (const key of moteKeys) {
    assert.equal(m.instrumentFor(key), 'dryft', key)
    const paths = Object.entries(m.settingLocations).filter(([, keys]) => keys.split(' ').includes(key)).map(([path]) => path)
    assert.deepEqual(paths, ['Apps › DRYFT'], key)
    assert.equal(m.otherLocations[key], undefined, key)
    assert.ok(m.layerFor(key) || m.airKeys.includes(key), key)
  }
  for (const key of ['spray', 'cityExhaust', 'cityFog', 'smoke', 'steam', 'wind', 'fire']) {
    assert.ok(key in defaults, key)
    assert.ok(!moteKeys.includes(key), key)
  }
  // Both kinds of ash share a flake. The selected one keeps its controls.
  assert.equal(m.layerFor('ashSize', 'fireAsh').id, 'fireAsh')
  assert.equal(m.layerFor('ashSize', 'fog').id, 'ash')
  assert.equal(m.layerFor('fireAsh', 'ash').id, 'fireAsh')
})

test('stopping the falls clears the mist and leaves the fog where it was', () => {
  const b = bench(applyPatch(quiet, { groundFog: 80, impactMist: 120, flow: 30, surge: 0, flutter: 0 }))
  b.advance(6)
  let rows = b.read()
  assert.equal(rows.fog.live, 80)
  assert.equal(rows.fog.state, 'live')
  assert.ok(rows.mist.live > 60 && rows.mist.live <= 120, String(rows.mist.live))
  assert.ok(m.moteCounts(b.settings, b.sim).includes(120))
  const wisps = b.places('fog')
  assert.equal(wisps.length, 80)
  b.set({ flow: 0 })
  rows = b.read()
  assert.deepEqual([rows.mist.configured, rows.mist.live, rows.mist.cause, rows.mist.field], [120, 0, 'falls stopped', 'flow'])
  assert.equal(b.places('mist').length, 0)
  assert.equal(rows.fog.live, 80)
  assert.deepEqual(b.places('fog'), wisps)
  assert.deepEqual(b.air.sources, { falls: false, fire: false })
  b.set({ flow: 30, freeze: 100 })
  assert.deepEqual([b.read().mist.cause, b.read().mist.field, b.read().fog.live], ['falls frozen', 'freeze', 80])
  b.set({ freeze: 0, mistOpacity: 0 })
  assert.equal(b.read().mist.field, 'mistOpacity')
})

test('dousing fades campfire ash and embers while falling ash carries on', () => {
  const b = bench(applyPatch(quiet, { fire: true, ash: 400, fireAsh: 200, cinders: 200, groundFog: 40 }))
  b.advance(10)
  const before = b.read(), stored = JSON.stringify(b.settings)
  assert.equal(before.ash.live, 400)
  assert.ok(before.fireAsh.live > 100, String(before.fireAsh.live))
  assert.ok(before.embers.live > 100)
  b.sim.quench.douse(b.settings)
  assert.ok(b.sim.quench.out)
  b.advance(1.2)
  const during = b.read()
  assert.equal(during.ash.live, 400)
  assert.equal(during.fireAsh.state, 'fading')
  assert.equal(during.fireAsh.cause, 'fire doused')
  assert.ok(during.fireAsh.live < before.fireAsh.live)
  b.advance(30)
  const after = b.read()
  assert.deepEqual([after.ash.live, after.ash.state, after.fog.live], [400, 'live', 40])
  assert.deepEqual([after.fireAsh.live, after.fireAsh.state], [0, 'blocked'])
  assert.equal(after.embers.live, 0)
  assert.equal(after.fireAsh.configured, 200)
  assert.equal(JSON.stringify(b.settings), stored)
  assert.ok(m.moteCounts(b.settings, b.sim).includes(400))
  b.set({ fire: false })
  assert.equal(b.read().embers.cause, 'fire off')
})

test('one layer edits nothing else, and a hidden or closed layer says which it is', () => {
  const all = Object.fromEntries(moteLayers.map(({ amount }) => [amount, 50]))
  for (const { amount, keys } of moteLayers) {
    const s = applyPatch(quiet, { ...all, fire: true })
    const next = applyPatch(s, { [amount]: 0, [keys[0]]: m.controls[keys[0]][2] })
    const changed = Object.keys(s).filter(key => JSON.stringify(s[key]) !== JSON.stringify(next[key]))
    assert.deepEqual(changed.sort(), [amount, keys[0]].sort())
  }
  const b = bench(applyPatch(quiet, { groundFog: 40, fogOpacity: 0 }))
  assert.deepEqual([b.read().fog.live, b.read().fog.cause, b.read().fog.field], [0, 'opacity zero', 'fogOpacity'])
  b.set({ groundFog: 0 })
  assert.equal(b.read().fog.state, 'closed')
  // Counts match the instances the renderer is asked to draw.
  const full = bench(applyPatch(quiet, { ...all, fire: true, flow: 30 }))
  full.advance(8)
  const asked = m.moteCounts(full.settings, full.sim)
  m.families.forEach((id, i) => {
    assert.ok(full.read()[id].live <= asked[i], id)
    assert.ok(full.places(id).flat().every(Number.isFinite), id)
  })
})

test('fog stays inside its bank and mist starts at the landing', () => {
  const b = bench(applyPatch(quiet, { groundFog: 200, impactMist: 200, fogX: 3, fogZ: 6, fogRadius: 2, moteWind: 0, moteTurbulence: 0, mistFan: 0, flow: 30 }))
  b.advance(5)
  b.read()
  const at = (family, axis) => b.places(family).map(p => p[axis])
  const mean = list => list.reduce((sum, n) => sum + n, 0) / list.length
  assert.ok(Math.abs(mean(at('fog', 0)) - 3) < .6)
  assert.ok(Math.abs(mean(at('fog', 2)) - 6) < .6)
  assert.ok(at('fog', 0).every(x => Math.abs(x - 3) < 3.2))
  const { x, half } = b.air.site
  const wide = at('mist', 0).filter(value => Math.abs(value - x) > half + 1.2)
  assert.ok(wide.length < .1 * at('mist', 0).length, String(wide.length))
  const { width, height } = b.air.plume()
  assert.ok(Math.abs(width - 2 * half) < 1e-9 && height > .08)
})

test('a partial side jet sends fewer particles to the banks and preserves their opacity', () => {
  function mist(sideJets) {
    const b = bench(applyPatch(quiet, {
      impactMist: 200, flow: 24, surge: 0, waterfallShape: 'Natural', fallStrength: 0, sideJets,
    }))
    b.advance(6)
    b.read()
    const opacity = Array.from({ length: 200 }, (_, i) => b.air.motes.place('mist', i).alpha)
    return { opacity, places: b.places('mist') }
  }
  const off = mist(0), half = mist(.5), full = mist(1)
  const moved = ({ places }) => places.filter(([x], i) => x !== off.places[i][0]).length
  assert.ok(moved(half) > 0 && moved(half) < moved(full))
  assert.deepEqual(half.opacity, off.opacity)
  assert.deepEqual(full.opacity, off.opacity)
})

test('mist off a rock slope is as low and small in the glass as in the scene', () => {
  const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length
  for (const slideRun of [0, 3]) {
    const b = bench(applyPatch(quiet, { impactMist: 200, slideRun }))
    b.advance(5)
    b.read()
    const all = Array.from({ length: 200 }, (_, i) => i), glass = all.map(i => m.mote('mist', i, b.settings, b.sim.time, b.air))
    const scene = all.map(i => ({ ...b.air.motes.place('mist', i) }))
    const high = [glass, scene].map(list => mean(list.map(({ y }) => y))), wide = [mean(glass.map(({ wide }) => wide)), mean(scene.map(({ w }) => w))]
    assert.ok(Math.abs(high[0] / high[1] - 1) < .15, `slope ${slideRun}: ${high} m high`)
    assert.ok(Math.abs(wide[0] / wide[1] - 1) < .15, `slope ${slideRun}: ${wide} m wide`)
    // Without a slope it stands far higher.
    assert.equal(high[0] > .7, !slideRun)
  }
})

/** The handles over the picture of a real camera, in a window of this size. */
function glass(b, { width = 1072, height = 469, aspect = 1.6, yaw = 0, view = { at: 'mix' }, phone = false } = {}) {
  const rig = new m.CameraRig()
  rig.camera.aspect = aspect
  rig.frame(b.settings)
  rig.yaw += yaw
  rig.camera.position.set(rig.target.x + rig.radius * Math.sin(rig.yaw), rig.target.y + 3, rig.target.z + rig.radius * Math.cos(rig.yaw))
  rig.camera.lookAt(rig.target)
  rig.camera.updateProjectionMatrix()
  rig.camera.updateMatrixWorld()
  const { camera } = rig, crop = m.fitCrop(m.pictureAspect(camera), width / height)
  const read = () => {
    b.read()
    return m.readGuides({ camera, crop, width, height, settings: b.settings, live: b.settings, air: b.air, view, phone })
  }
  return { camera, crop, width, height, read, grip: id => read().grips.find(item => item.id === id) }
}

test('a place in the picture and the scene point under it lead back to each other', () => {
  const { camera, crop } = glass(bench(quiet), { yaw: .5 })
  for (const [x, z] of [[-3, 1], [0, 4], [2.5, -2]]) {
    const at = m.inPicture(camera, x, .05, z), back = m.levelHit(camera, at.x, at.y, .05)
    assert.ok(Math.hypot(back.x - x, back.z - z) < 1e-6)
    const right = m.pictureRight(camera), up = m.inPicture(camera, x + 1.3 * right.x, 2.4, z + 1.3 * right.z)
    const wall = m.uprightHit(camera, up.x, up.y, { x, y: 0, z })
    assert.ok(Math.abs(wall.across - 1.3) < 1e-6 && Math.abs(wall.y - 2.4) < 1e-6)
    const inside = m.intoCrop(crop, at.x, at.y), out = m.outOfCrop(crop, inside.x, inside.y)
    assert.ok(Math.hypot(out.u - at.x, out.v - at.y) < 1e-12)
  }
  assert.equal(m.levelHit(camera, .5, -4, .05), undefined, 'nothing lies on the ground above the horizon')
})

test('a handle on the picture lands under the pointer from every side', () => {
  for (const options of [{}, { yaw: .7 }, { yaw: -.6 }, { slope: 3 }, { width: 374, height: 408, aspect: 390 / 844, phone: true }]) {
    const b = bench(applyPatch(quiet, { groundFog: 60, impactMist: 100, cinders: 200, fire: true, flow: 20, fogX: 0, fogZ: 4, fogRadius: 3, surge: 0, flutter: 0, slideRun: options.slope ?? 0 }))
    b.advance(4)
    const pane = glass(b, options)
    for (const [id, dx, dy, keys] of [['bank', 40, 18, ['fogX', 'fogZ']], ['right', 30, 0, ['fogRadius']], ['left', -22, 0, ['fogRadius']],
      ['plume', pane.grip('plume').x > pane.grip('spark').x ? 24 : -24, -30, ['mistFan', 'mistRise']], ['spark', 16, -24, ['emberSpread', 'emberLift']]]) {
      const from = pane.grip(id), before = b.settings
      assert.deepEqual(from.keys.filter(Boolean), keys)
      const move = from.grab(from), to = { x: from.x + dx, y: from.y + dy }
      // Holding still changes nothing.
      assert.deepEqual(Object.values(move(from)), keys.map(key => before[key]))
      const patch = move(to)
      assert.deepEqual(Object.keys(patch), keys)
      b.set(patch)
      const now = pane.grip(id)
      assert.ok(Math.abs(now.x - to.x) < 6, `${id} ${JSON.stringify(options)} x ${now.x} ${to.x}`)
      if (dy) assert.ok(Math.abs(now.y - to.y) < 6, `${id} ${JSON.stringify(options)} y ${now.y} ${to.y}`)
      b.set(Object.fromEntries(keys.map(key => [key, before[key]])))
    }
  }
})

test('a layer behind the camera has no handle, and every page has one', () => {
  const b = bench(applyPatch(quiet, { groundFog: 60, impactMist: 100, fire: true }))
  const pane = glass(b)
  assert.ok(pane.grip('bank'))
  b.set({ fogZ: 14 })
  pane.camera.position.set(0, 2, 8)
  pane.camera.lookAt(0, 2, 0)
  pane.camera.updateMatrixWorld()
  assert.equal(pane.grip('bank'), undefined)
  b.set({ fogZ: 3.8 })
  for (const { id, pages } of m.desk) pages.forEach((item, page) => {
    const { grips, traces, dots } = glass(b, { view: { at: 'layer', layer: id, page } }).read()
    assert.ok(grips.some(({ keys }) => keys[0] === item.axes[0] && keys[1] === item.axes[1]), `${id} ${item.name}`)
    assert.ok(grips.every(grip => grip.layer === id && [grip.x, grip.y].every(Number.isFinite)))
    assert.ok(traces.length && dots.every(dot => Number.isFinite(dot.x)))
  })
})

test('every setting has one short name, one part and a page that shows it', () => {
  assert.deepEqual(m.desk.map(({ id }) => id).sort(), moteLayers.map(({ id }) => id).sort())
  for (const key of moteKeys) {
    const view = m.findView(key, { at: 'mix' })
    assert.ok(view, key)
    const item = m.desk.find(({ id }) => id === view.layer), page = item?.pages[view.page]
    assert.ok(view.at === 'engine' || item.amount === key || page.keys.includes(key), key)
    if (item?.amount !== key) assert.ok(m.parts[key], key)
  }
  // A shared setting stays with the layer that is open.
  assert.deepEqual(m.findView('ashSize', { at: 'layer', layer: 'fireAsh', page: 0 }), { at: 'layer', layer: 'fireAsh', page: 1 })
  assert.deepEqual(m.findView('emberLift', { at: 'layer', layer: 'fireAsh', page: 0 }), { at: 'layer', layer: 'fireAsh', page: 0 })
  assert.equal(m.findView('flow', { at: 'mix' }), undefined)
})

test('keys and small pulls stay on the steps of a setting', () => {
  assert.equal(m.travel('fogX', 1.23, .04), 1.23)
  assert.equal(m.travel('fogX', 1.23, .1), 1.3)
  assert.equal(m.travel('fogX', 11.9, 5), 12)
  const press = (key, shiftKey = false) => m.keyed({ key, shiftKey }, 'groundFog', 90)
  assert.deepEqual([press('ArrowUp'), press('ArrowLeft'), press('ArrowUp', true), press('Home'), press('End'), press('a')], [91, 89, 100, 0, 180, undefined])
  assert.deepEqual([m.reading('mistFan', 1.5), m.reading('groundFog', 90), m.reading('pollenHue', 46)], ['1.50 m/s', '90', '46°'])
})

test('particle settings survive files, links, macros and all four LFOs', async () => {
  const patch = { groundFog: 93, fogX: -3.4, fogZ: 7.2, impactMist: 141, mistRise: 2.35, ash: 210, fireAsh: 66, moteWind: 1.4, glitterHue: 212 }
  let s = applyPatch(m.preset(2), patch)
  const bank = m.macros(s).map(({ label, targets }) => ({ label, targets: targets.filter(({ key }) => !moteKeys.includes(key)) }))
  bank[0] = { label: 'Bank', targets: [{ ...m.makeTarget(s, 'macro1', 'groundFog'), low: 0, high: 180 }, m.makeTarget(s, 'macro1', 'mistRise')] }
  s = applyPatch(s, { macroMap: bank })
  for (const [i, key] of ['fogX', 'fogOpacity', 'mistFan', 'ash'].entries()) {
    assert.ok(m.assignable(key))
    s = applyPatch(s, { routes: { ...s.routes, [key]: 1 << i } })
  }
  for (const key of moteKeys) assert.ok(m.assignable(key), key)
  const sim = new Simulation(), camera = new m.CameraRig()
  const json = m.sceneJSON(s, camera, sim, 2)
  const file = m.restoreScene(json, camera, new Simulation()).settings
  const url = await m.shareURL(json, 'https://example.test/')
  const linked = m.restoreScene(await m.readShare(new URL(url).hash), new m.CameraRig(), new Simulation()).settings
  for (const restored of [file, linked]) {
    for (const key of moteKeys) assert.equal(restored[key], s[key], key)
    assert.deepEqual(restored.routes, s.routes)
    assert.deepEqual(restored.macroMap, s.macroMap)
    assert.equal(applyPatch(restored, { macro1: 100 }).groundFog, 180)
    assert.equal(applyPatch(restored, { macro1: 0 }).groundFog, 0)
  }
  // An LFO moves what plays. The authored bank and its amount stay put.
  run(sim, s, 2.3)
  const live = m.liveSettings(s, sim)
  assert.notEqual(live.fogX, s.fogX)
  assert.equal(s.fogX, -3.4)
  const air = new m.ChamberAir(() => ({ settings: s, live, seconds: sim.time, quench: sim.quench }))
  assert.equal(air.readings().find(row => row.id === 'ash').configured, 210)
  assert.equal(m.sceneJSON(s, camera, new Simulation(), 2), json)
})

test('particles go on from where they are when a speed or a lifetime moves, in the scene and in the glass', () => {
  const b = bench(applyPatch(quiet, { fire: true, groundFog: 180, impactMist: 200, ash: 200, pollen: 200, fireAsh: 200, cinders: 200, fireflies: 200, glitter: 200, wind: 1, surge: 0, flutter: 0 }))
  b.advance(60)
  const now = () => {
    b.read()
    return Object.fromEntries(m.families.map(family => [family, {
      scene: b.places(family), glass: b.places(family).map((_, i) => { const p = m.mote(family, i, b.settings, b.sim.time, b.air); return [p.x, p.y, p.z] }),
    }]))
  }
  const middle = (from, to) => from.map((p, i) => Math.hypot(...p.map((x, k) => x - to[i][k]))).sort((a, b) => a - b)[from.length >> 1]
  for (const [key, ...ids] of [['fogSpeed', 'fog'], ['mistLife', 'mist'], ['ashFall', 'ash'], ['pollenFall', 'pollen'], ['moteWind', 'ash', 'pollen'], ['ashFlutter', 'ash'],
    ['emberLife', 'fireAsh', 'embers'], ['glitterFall', 'glitter'], ['glitterHeight', 'glitter'], ['flySpeed', 'flies'], ['gravity', 'ash', 'pollen', 'glitter']]) {
    const before = now(), was = b.settings[key], [, , top, step] = m.controls[key]
    b.set({ [key]: was + step > top ? was - step : was + step })
    const after = now()
    for (const id of ids) for (const place of ['scene', 'glass']) {
      const far = middle(before[id][place], after[id][place])
      assert.ok(far < .06, `one step of ${key} throws ${id} ${far.toFixed(2)} m in the ${place}`)
    }
    // Moved back in the same instant, everything is where it was.
    b.set({ [key]: was })
    assert.deepEqual(now(), before, key)
  }
  // An oscillator moves it all the time, and they fall at the speed it sets.
  b.set({ ashFall: 1.4, wind: 0, moteTurbulence: 0, ashFlutter: 0 })
  const start = now().ash.scene
  for (let i = 0; i < 10; i++) { b.set({ ashFall: 1.4 + .3 * Math.sin(i) }); b.advance(.1) }
  const fell = now().ash.scene.map(([, y], i) => start[i][1] - y).filter(y => y > 0).sort((a, b) => a - b)
  assert.ok(fell[fell.length >> 1] > .8 && fell[fell.length >> 1] < 2.2, String(fell[fell.length >> 1]))
})

test('particles of a scene that opens paused stay where they are when a speed moves', () => {
  // An oscillator on the wind has put them where the file shows them.
  const s = applyPatch(quiet, { ash: 200, fireflies: 200, wind: 1, routes: { wind: 1 } })
  const old = new Simulation()
  old.time = old.signalTime = 600.3
  old.paused = true
  const sim = new Simulation(), { settings } = m.restoreScene(m.sceneJSON(s, new m.CameraRig(), old, 0), new m.CameraRig(), sim)
  assert.ok(sim.paused && sim.time === 600.3)
  const live = m.liveSettings(settings, sim)
  assert.notEqual(live.wind, settings.wind)
  assert.deepEqual(sim.motes.uniforms(live, sim.time), Array(16).fill(0), 'it opens as it was saved')
  const b = bench(live, sim), now = () => { b.read(); return { ash: b.places('ash'), flies: b.places('flies') } }
  for (const [key, id] of [['ashFall', 'ash'], ['flySpeed', 'flies']]) {
    const before = now()[id], was = b.settings[key]
    b.set({ [key]: was + m.controls[key][3] })
    const far = now()[id].map((p, i) => Math.hypot(...p.map((x, k) => x - before[i][k]))).sort((a, b) => a - b)[before.length >> 1]
    assert.ok(far < .06, `one step of ${key} throws ${id} ${far.toFixed(2)} m`)
    b.set({ [key]: was })
  }
})

test('a new scene is unchanged by the instrument', () => {
  const s = m.preset(0), before = JSON.stringify(s)
  bench(s).read()
  assert.equal(JSON.stringify(s), before)
})

// The renderer reports no counts, so DRYFT repeats its placement on the CPU.
// Compare that with the shader itself on a native WebGPU module:
// CASCADE_DAWN=.cache/dawn.node node --test tests/dryft.test.mjs
if (process.env.CASCADE_DAWN) {
  test('the chamber places and counts particles as the shader does', async () => {
    const { globalsLength, setup } = await import('./gpu-commands.mjs')
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: MapMode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const amounts = Object.fromEntries(moteLayers.map(({ amount }) => [amount, Math.min(200, m.controls[amount][2])]))
    const { renderer, output, rig, device: audit, s: base } = setup({ ...amounts, foliage: false, fire: true })
    try {
      // The vertex entry up to the camera: position, size and opacity.
      const source = renderer.p.motes.vertex.module.code
      const from = source.indexOf('@vertex fn moteVS('), cut = source.indexOf('if(family!=8u){p+=fanVelocity', from)
      const end = source.indexOf('@fragment fn moteFS', cut)
      assert.ok(from > 0 && cut > from && end > cut)
      const code = `${source.slice(0, from)}
        fn moteProbe(i:u32)->array<vec4f,2>{${source.slice(source.indexOf('{', from) + 1, cut)}
          return array<vec4f,2>(vec4f(p,alpha),vec4f(size,detail,0.));
        }
        @group(0) @binding(10) var<storage,read_write> points:array<vec4f>;
        @compute @workgroup_size(50) fn probe(@builtin(global_invocation_id) id:vec3u){
          let found=moteProbe(id.y*4096u+id.x);
          let at=2u*(id.y*200u+id.x);
          points[at]=found[0];
          points[at+1u]=found[1];
        }
        ${source.slice(end)}`
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'probe' },
      })
      const bytes = 8 * 200 * 32
      const uniforms = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const points = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
      const back = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
      const grain = device.createTexture({ size: [1, 1], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
      const all = {
        0: { buffer: uniforms }, 1: grain.createView(), 2: device.createSampler(), 10: { buffer: points },
        13: { buffer: device.createBuffer({ size: 16, usage: B.STORAGE }) },
      }
      let group
      for (const keys of [[0, 10], [0, 1, 2, 10], [0, 1, 2, 10, 13]]) {
        device.pushErrorScope('validation')
        const next = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0), entries: keys.map(binding => ({ binding, resource: all[binding] })),
        })
        if (!await device.popErrorScope()) { group = next; break }
      }
      assert.ok(group, 'bindings used by the placement')
      const layerOf = id => moteLayers.find(layer => layer.id === id)
      const report = []
      for (const [name, patch, seconds, doused] of [
        ['still air', { wind: 0, surge: 0 }, 9],
        ['wind and eddies', { wind: 1.4, moteTurbulence: 1.8, moteSeed: 77, mistTwist: 1.5, emberBurst: 1.5, flow: 12 }, 14],
        ['split falls', { sideJets: 1, waterfallShape: 'Horseshoe', flow: 24, wind: -.8 }, 11],
        ['half side jets', { sideJets: .5, waterfallShape: 'Natural', fallStrength: 0, flow: 24 }, 11],
        ['gathering side jets', { sideJets: .7, waterfallShape: 'Natural', fallGather: 45, flow: 24 }, 11],
        ['just doused', { wind: .3 }, 12, 1],
        ['frayed curtains', {
          fallBands: 7, fallGap: -34, fallIrregularity: 64, fallNotch: 113, fallFray: 100, fallTrickle: 22, wind: .3,
        }, 12, 1],
        ['smooth curtains', {
          fallBands: 7, fallGap: -35, fallIrregularity: 0, fallNotch: 0, fallFray: 0, fallTrickle: 0, wind: .3,
        }, 12, 1],
        ['every speed moved', { wind: .8, ashFall: 1, pollenFall: .3, fogSpeed: 1.2, mistLife: 2, emberLife: 2.6, emberBurst: 1.1, ashFlutter: .8, glitterFall: .5, glitterHeight: 4.8, flySpeed: .7, flyBlink: 1 }, 14],
      ]) {
        const s = m.validateSettings({ ...base, ...patch }), sim = new Simulation()
        if (name === 'every speed moved') run(sim, m.validateSettings(base), 9)
        run(sim, s, seconds)
        if (doused) { sim.quench.douse(s); run(sim, s, doused) }
        audit.log.uniforms.length = 0
        renderer.render(output, rig, sim, s, 0)
        device.queue.writeBuffer(uniforms, 0, audit.log.uniforms.find(u => u.length === globalsLength))
        const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(4, 8)
        pass.end()
        cmd.copyBufferToBuffer(points, 0, back, 0, bytes)
        device.queue.submit([cmd.finish()])
        await back.mapAsync(MapMode.READ)
        const seen = new Float32Array(back.getMappedRange()).slice()
        back.unmap()
        const air = new m.ChamberAir(() => ({ settings: s, live: s, seconds: sim.time, quench: sim.quench, transit: sim.transit, clocks: sim.motes }))
        const rows = Object.fromEntries(air.readings().map(row => [row.id, row]))
        const motes = new m.MoteAir()
        const end = air.surface.station(1)
        motes.update(s, sim.quench, sim.time, (lane, across, age, seed) => {
          const p = air.surface.filament(across, lane, seed)(end)
          return { x: p.x - .72, z: p.z - 3.26, cover: p.cover, flow: Math.sqrt(air.surface.feed(1, age) / 10.5) }
        }, air.apart)
        m.families.forEach((id, k) => {
          const miss = [], fade = [], wide = []
          let count = 0
          for (let i = 0; i < 200; i++) {
            const [x, y, z, alpha, w] = seen.subarray(8 * (k * 200 + i), 8 * (k * 200 + i) + 5)
            const mote = motes.place(id, i)
            if (i < s[layerOf(id).amount] && alpha >= .0001) count++
            if (alpha < .0001 && mote.alpha < .0001) continue
            miss.push(Math.hypot(mote.x - x, mote.y - y, mote.z - z))
            fade.push(Math.abs(mote.alpha - alpha))
            // Specks and streaks are drawn at their core, without a halo or tail.
            if (!['flies', 'glitter', 'embers'].includes(id)) wide.push(Math.abs(mote.w - w))
          }
          const mid = list => list.sort((a, b) => a - b)[Math.floor(.9 * list.length)] ?? 0
          report.push({ name, id, count, live: rows[id].live, miss: mid(miss), fade: mid(fade), wide: mid(wide) })
        })
      }
      // Nine particles in ten. Drivers may round the hash differently. Mist
      // starts on the drawn sheet, whose edge flutters a little.
      for (const { name, id, count, live, miss, fade, wide } of report) {
        const where = `${name}, ${id}: ${count} drawn, ${live} read, ${miss.toFixed(3)} m, opacity ${fade.toFixed(3)}`
        assert.ok(miss < (id === 'mist' ? .9 : .06), where)
        assert.ok(fade < .06 && wide < .02, where)
        assert.ok(Math.abs(count - live) <= 3, where)
      }
    } finally {
      device.destroy()
    }
  })
}

test('the chamber answers every setting of every layer, over the whole range', () => {
  const air = { site: { x: -.7, z: -1, half: 2 } }
  const scene = { ...defaults, fire: true, wind: 1, emberBurst: 1, flyBlink: 1, moteTurbulence: .3 }
  const motes = (id, patch, length) => {
    const s = { ...scene, ...patch }
    return Array.from({ length }, (_, i) => m.mote(id, i, s, 7.3, air))
  }
  const drawn = (id, patch) => JSON.stringify(motes(id, patch, 40))
  for (const { id, pages } of m.desk) for (const key of new Set(pages.flatMap(page => page.keys))) {
    // A hue ends where it starts.
    const [, min, top] = m.controls[key], max = key.endsWith('Hue') ? top / 2 : top
    assert.notEqual(drawn(id, { [key]: min }), drawn(id, { [key]: max }), `${id} ignores ${key}`)
  }
  // A brighter setting always looks brighter, up to the top.
  const glow = (id, patch) => motes(id, patch, 200).map(mote => mote.glow).reduce((a, b) => a + b)
  for (const [id, key] of [['embers', 'emberGlow'], ['flies', 'flyGlow'], ['pollen', 'pollenLight'], ['glitter', 'glitterGain'], ['ash', 'ashLight'], ['fireAsh', 'ashLight']]) {
    const max = m.controls[key][2], steps = [0, .25, .5, .75, 1].map(part => glow(id, { [key]: max * part }))
    assert.ok(steps.every((value, i) => !i || value > steps[i - 1]), `${key}: ${steps}`)
  }
  const amounts = [0, 1, 60, 200, 201, 800, 1600, 4000].map(m.grains)
  assert.ok(amounts.every((value, i) => !i || value >= amounts[i - 1]) && amounts.at(-1) > amounts.at(-2) && amounts.at(-2) > amounts.at(-3))
})

test('open-air grains stay seeded and only move when their layer moves', () => {
  const s = applyPatch(defaults, { wind: .5, fire: true })
  const air = { site: { x: 0, z: 0, half: 1 } }
  for (const [width, height] of [[1072, 359], [344, 396]]) {
    const flow = m.vatFlow(width, height, s, 2, 0)
    const later = m.vatFlow(width, height, s, 3, 0)
    for (const { id, amount } of m.desk) {
      if (!['ash', 'pollen', 'flies'].includes(id)) continue
      const more = m.vatFlow(width, height, { ...s, [amount]: 150 }, 2, 0)
      const samples = Array.from({ length: 80 }, (_, i) => {
        const grain = m.mote(id, i, s, 2, air)
        const at = flow.grain(id, i, grain)
        assert.deepEqual(more.grain(id, i, grain), at, 'raising a tube keeps the existing grains')
        assert.deepEqual(later.grain(id, i, grain), at, 'a still grain stays still')
        assert.notEqual(later.grain(id, i, m.mote(id, i, s, 3, air)).x, at.x)
        return at
      })
      for (const side of [-1, 1]) {
        assert.ok(samples.some(({ x }) => side * (x / width - .5) > .2), id)
        assert.ok(samples.some(({ y }) => side * (y / height - .5) > .12), id)
      }
    }
  }
})

test('chamber grains fade out before they cross to the other side', () => {
  const air = { site: { x: 0, z: 0, half: 1 } }, s = { ...defaults, wind: 4, moteTurbulence: 0, ashFlutter: 0 }
  for (const id of ['ash', 'pollen']) for (let i = 0; i < 60; i++) for (let t = 0; t < 12; t += .05) {
    const a = m.mote(id, i, s, t, air), b = m.mote(id, i, s, t + .05, air)
    if (Math.abs(a.x - b.x) > 6) assert.ok(a.glow < .35 && b.glow < .35, `${id} ${i} jumps at ${a.glow}, ${b.glow}`)
  }
  // In the vat, gravity and wind still move flakes in the scene direction.
  const breeze = { ...s, wind: 1 }
  for (const [width, height] of [[1075, 270], [360, 390]]) {
    for (const id of ['ash', 'pollen']) for (let i = 0; i < 200; i++) for (const t of [2, 9, 31]) {
      const [a, b] = [t, t + .05].map(at => m.mote(id, i, breeze, at, air))
      if (a.glow < .01 || b.glow < .01 || Math.abs(a.x - b.x) > 6 || Math.abs(a.y - b.y) > 5) continue
      const before = m.vatFlow(width, height, breeze, t, 0).grain(id, i, a)
      const after = m.vatFlow(width, height, breeze, t + .05, 0).grain(id, i, b)
      assert.ok(after.x > before.x && after.y > before.y, id)
    }
  }
})

test('longer ember trails draw longer streaks', () => {
  const air = { site: { x: 0, z: 0, half: 1 } }
  const streak = emberTrail => { const { x, y, z, tail } = m.mote('embers', 3, { ...defaults, fire: true, emberTrail }, 5, air); return Math.hypot(x - tail.x, y - tail.y, z - tail.z) }
  assert.equal(streak(0), 0)
  assert.ok(streak(.5) > 0 && streak(1) > streak(.5) && streak(6) >= streak(1))
})

test('doused embers cool in the chamber instead of vanishing', () => {
  const s = { ...defaults, fire: true }, lit = cooling => Array.from({ length: 120 }, (_, i) => m.mote('embers', i, s, 9, { site: { x: 0, z: 0, half: 1 }, cooling })).filter(({ glow }) => glow > 0).length
  assert.ok(lit(-1) > lit(.5) && lit(.5) > lit(1.5) && lit(1.5) > 0)
  assert.equal(lit(60), 0)
})
