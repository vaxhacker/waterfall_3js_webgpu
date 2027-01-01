import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { bedKey, fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { landSettings, overhangs, lakeCliffMesh } from './packages/waterfall-core/src/gpu/lake-cliff'
      export { riverSection } from './packages/waterfall-core/src/sim/river-line'
      export { riverPoint } from './packages/waterfall-core/src/sim/channel'
      export { besideFalls, sideSprings } from './packages/waterfall-core/src/sim/side-springs'
      export { rootedPatches } from './packages/waterfall-core/src/gpu/planting'
      export { poppyRoots } from './packages/waterfall-core/src/gpu/poppy-bed'
      export { growPalms, standPalms, underPalms } from './packages/waterfall-core/src/gpu/palm-sites'
      export { palmPlaces } from './packages/waterfall-core/src/sim/palms'
      export { settingEntry } from './packages/waterfall-core/src/ui/setting-entry'
      export { instrumentEntry } from './packages/waterfall-core/src/ui/instrument-entry'
      export { pairedMorph } from './packages/waterfall-core/src/sim/slides'
      export { liveSettings } from './packages/waterfall-core/src/sim/modulation'
      export { cliffForm, cliffSurface, cliffVeer, lakeCliff, lakeCliffProfile, lakeCliffUniforms } from './packages/waterfall-core/src/sim/lake-cliff'
      export { rockOut } from './packages/waterfall-core/src/sim/rock-profile'
      export { slideFront } from './packages/waterfall-core/src/sim/rock-slide'
      export { SlideDrag } from './packages/waterfall-core/src/sim/slide-drag'
      export { regions } from './packages/waterfall-core/src/sim/setting-options'
      export { lakeCliffBank, coastBank } from './packages/waterfall-core/src/ui/lake-cliff'
      export { lakeFloor } from './packages/waterfall-core/src/gpu/lake-cliff'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { displacementLimit, poolSurface, swellTurns, SwellClock } from './packages/waterfall-core/src/sim/ripples'
      export { tours, cueSettings } from './packages/waterfall-core/src/sim/tours'
      export { fieldRecordings } from './packages/waterfall-core/src/sim/field-design'
      export { restorePatch, readTourPatch } from './packages/waterfall-core/src/sim/config'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { controls, preset, presets, settingNames } from './packages/waterfall-core/src/sim/settings'
      export { randomScene, restoreScene, sceneJSON, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { shuffleDefaults } from './packages/waterfall-core/src/sim/random'
      export { readShare, shareURL } from './packages/waterfall-core/src/sim/share'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const lake = { ...m.preset(0), region: 'Lake cliff', foliage: false, riverEnabled: false }
const cliffs = m.lakeCliffBank.recipes.map(({ name, patch }) => [name, { ...lake, ...m.lakeCliffBank.base, ...patch }])
const cliffDefaults = { ...m.lakeCliff.defaults, ...m.cliffSurface.defaults }
// Falls whose crest is wider than their lip, the ends of a horseshoe also stand out.
const horseshoe = { ...lake, waterfallShape: 'Horseshoe', fallStrength: 100, lip: 1.7, riverEnabled: true, riverWidth: 8, riverLength: 20 }
const crests = [['a horseshoe', horseshoe], ['a horseshoe without a river', { ...horseshoe, riverEnabled: false, cliffShore: 100, cliffBelly: -80 }],
  ['Victoria', { ...horseshoe, waterfallShape: 'Victoria', cliffShore: 0, cliffBelly: 0 }]]

test('newer formations come after it, so older links keep their number', () => {
  assert.deepEqual(m.regions.slice(14), ['Lake cliff', 'Basalt gorge'])
})

test('the beach belongs to the bed, ocean swell to live water, and both stay off elsewhere', () => {
  const bank = m.coastBank, plain = m.preset(0)
  assert.deepEqual(m.settingLocations['World › Beach & ocean'].split(' '), bank.fields)
  assert.equal(m.assignable('beachWidth'), false)
  assert.equal(m.assignable('oceanSwell'), true)
  for (const key of bank.fields) {
    assert.equal(m.settingEntry(key, plain).focus, 'region')
    assert.equal(m.settingEntry(key, { ...lake, cityBasin: 1 }).focus, 'cityBasin')
    assert.equal(m.settingEntry(key, { ...lake, resortEnabled: true, resortReplace: 1 }).focus, 'resortEnabled')
    assert.equal(m.settingEntry(key, lake).focus, key)
  }
  assert.equal(m.settingEntry('oceanSwell', { ...lake, hardFloor: true }).focus, 'hardFloor')
  assert.equal(m.settingEntry('oceanSwell', { ...lake, ripple: 0 }).focus, 'ripple')
  assert.equal(plain.oceanSwell, 0)
  assert.equal(plain.beachWidth, 0)
  const sand = { ...lake, beachWidth: 6 }, sea = { ...sand, oceanSwell: .3 }
  assert.notEqual(m.bedKey(sand), m.bedKey(lake))
  assert.equal(m.fieldKey(sea), m.fieldKey(sand))
  assert.equal(m.fieldKey({ ...plain, beachWidth: 6, oceanSwell: .3 }), m.fieldKey(plain))
  for (const recipe of bank.recipes) {
    const s = m.applyPatch(plain, { ...bank.base, ...recipe.patch })
    assert.equal(s.region, 'Lake cliff')
    assert.deepEqual(m.validateSettings(s), s)
  }
  for (const patch of [{ region: plain.region }, { citySluice: 1 }, { hardFloor: true }, { resortEnabled: true, resortReplace: 1 }]) {
    const sample = s => m.poolSurface({ ...s, ...patch }, 0, new Float32Array(), .2)(0, 0)
    assert.equal(sample(sand), sample(sea))
  }
})

test('wet sand slopes into the sea on both sides and leaves the plunge channel clear', () => {
  for (const basin of [24, 40, 60]) {
    const s = { ...lake, cliffShore: 0, cliffBelly: 0, beachWidth: 6, basin }
    const { terrain } = m.prepare(s, true)
    for (const x of [-6, 6]) {
      assert.ok(terrain.at(x, 0) > .1, 'dry sand')
      assert.ok(terrain.at(x, 9) < -.45, 'open water')
      assert.ok(m.lakeFloor(s, 3, x, 0) > m.lakeFloor({ ...s, beachWidth: 2 }, 3, x, 0))
    }
    for (let z = -1; z < 9; z += .25) assert.ok(terrain.at(-.72, z) < -.4, 'clear at ' + z)
  }
})

test('incoming crests reach the shore, stay bounded and keep phase when wave travel changes', () => {
  const s = { ...lake, oceanSwell: .3, ripple: 100, swell: 0, freeze: 0 }
  const rings = new Float32Array(), clock = new m.SwellClock()
  const sea = t => m.poolSurface(s, t, rings, 0, clock.turns(s, t))
  const limit = m.displacementLimit(s, 0, rings)
  assert.ok(Math.abs(sea(0)(0, 0) - .3) < 1e-6)
  for (let i = 0; i < 400; i++)
    assert.ok(Math.abs(sea(i / 16)(i * .05 - 10, i * .1)) <= limit + 1e-6)
  assert.ok(sea(.1)(0, -.25) > sea(.1)(0, .25))
  const t = 86400 * 7, first = sea(t)(1, 2)
  clock.follow(s, t)
  s.travel *= 1.5
  assert.ok(Math.abs(sea(t)(1, 2) - first) < 1e-6)
  assert.equal(m.poolSurface({ ...s, ripple: 0 }, 0, rings, .4)(1, 2), .4)
})

test('Pacific tour scenes use ordinary settings and retain edited and zeroed coasts through sharing', async () => {
  const tour = m.tours.find(t => t.name === 'Where the Falls Meet the Pacific')
  assert.deepEqual(tour.cues.map(c => c.scene), ['Torrey Pines Falls', 'Del Mar at Low Tide', 'Moonlight Beach Break', 'La Jolla Shores'])
  for (const cue of tour.cues) {
    const { scene } = cue
    const index = m.presets.findIndex(p => p.name === scene), s = m.preset(index)
    assert.equal(m.fieldRecordings[s.audioFieldTake].file, 'shore', scene)
    assert.equal(m.cueSettings(cue, s).audioFieldTake, s.audioFieldTake)
    assert.ok(s.audioField > 0)
    const earlier = { $mix: 1, spray: 42 }
    assert.equal(m.restorePatch(index, earlier, assert.fail).audioFieldTake, 2)
    assert.equal(m.readTourPatch(earlier, scene).audioFieldTake, 2)
    assert.equal(m.restorePatch(index, { ...earlier, audioFieldTake: 4 }, assert.fail).audioFieldTake, 4)
    assert.ok(s.flow > 0 && s.beachWidth > 0 && s.oceanSwell > 0 && s.region === 'Lake cliff', scene)
    assert.ok(m.macros(s).some(slot => slot.targets.some(t => t.key === 'oceanSwell')))
    for (const [beachWidth, oceanSwell] of [[0, 0], [3.1, .37]]) {
      const edited = { ...s, beachWidth, oceanSwell }, rig = new m.CameraRig()
      rig.frame(edited)
      const file = m.sceneJSON(edited, rig, new m.Simulation(), index)
      const opened = await m.readShare(new URL(await m.shareURL(file, 'https://example.org/')).hash)
      const { settings } = m.restoreScene(opened, new m.CameraRig(), new m.Simulation())
      assert.equal(settings.audioFieldTake, s.audioFieldTake)
      assert.deepEqual([settings.beachWidth, settings.oceanSwell], [beachWidth, oceanSwell])
    }
  }
})

test('fractures reshape the cliff while grain and lichen stay live', () => {
  assert.deepEqual(m.cliffSurface.defaults, { cliffFracture: 46, cliffGrain: 65, cliffLichen: 25 })
  const keys = Object.keys(m.cliffSurface.defaults)
  for (const order of [m.settingNames, Object.keys(m.controls)]) {
    const start = order.indexOf('orbMorphHz') + 1
    assert.ok(start > 0)
    assert.deepEqual(order.slice(start, start + keys.length), keys)
  }
  const plain = m.preset(0)
  for (const key of keys) {
    assert.deepEqual(m.controls[key].slice(1), [0, 100, 1, '%'])
    assert.equal(m.assignable(key), key !== 'cliffFracture')
    assert.equal(m.fieldKey({ ...plain, [key]: 100 }), m.fieldKey(plain))
    assert.equal(m.fieldKey({ ...lake, [key]: 100 }) !== m.fieldKey(lake), key === 'cliffFracture')
    assert.equal(m.bedKey({ ...lake, [key]: 100 }) !== m.bedKey(lake), key === 'cliffFracture')
  }
})

test('its settings touch no other landscape', () => {
  const plain = { ...m.preset(0), foliage: false }
  const other = { ...plain, cliffBelly: -70, cliffShore: 50, cliffCap: 1.2, cliffCaves: 90, cliffLedges: 10, cliffTrees: 5, cliffShallows: 12 }
  assert.equal(m.fieldKey(other), m.fieldKey(plain))
  assert.deepEqual(m.lakeCliffUniforms(other), [0, 0, 0, 0])
  assert.notEqual(m.fieldKey({ ...lake, cliffBelly: 10 }), m.fieldKey(lake))
  const planted = { ...lake, foliage: true }
  assert.equal(m.bedKey({ ...planted, cliffTrees: 5 }), m.bedKey(planted), 'trees leave the lake at rest')
})

test('every edge of the cliff meets another, down to the bed of the lake', () => {
  for (const [name, s] of [...cliffs, ...crests]) {
    const { vertices, solidCount } = m.prepare(s), edges = new Map()
    const coord = (i) => Math.round(vertices[i] * 2048)
    const point = (i) => coord(i) + ',' + coord(i + 1) + ',' + coord(i + 2)
    let count = 0
    for (let i = 0; i < solidCount * 8; i += 24) {
      if (!m.overhangs(vertices[i + 6])) continue
      // The sand beyond the pool is a sheet, not a part of the cliff.
      if (vertices[i + 7] === 1 && vertices[i + 15] === 1 && vertices[i + 23] === 1) continue
      count++
      const at = [point(i), point(i + 8), point(i + 16)]
      for (let k = 0; k < 3; k++) {
        const a = at[k], b = at[(k + 1) % 3]
        if (a === b) continue
        const key = a < b ? a + '/' + b : b + '/' + a
        edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1))
      }
    }
    assert.ok(count > 40000, name)
    const low = (-s.depth - 0.25) * 2048
    const loose = []
    for (const [key, sum] of edges) {
      if (sum && key.split('/').some((p) => Number(p.split(',')[1]) > low)) loose.push([key, sum])
    }
    assert.equal(loose.length, 0, `${name}: ${loose.slice(0, 3)}`)
  }
})

test('the ground inside the cliff is solid, and stays behind the stone in view', () => {
  for (const [name, s] of [...cliffs, ...crests]) {
    const { terrain } = m.prepare(s), form = m.cliffForm(s)
    for (let along = -9; along <= 9; along += 0.4) {
      const { x, z, nx, nz } = form.spot(along)
      const inside = Math.min(...[0.2, 1, 2, 3, 4, 5].map((y) => form.out(along, y)))
      for (const back of [0.5, 1.2]) {
        const px = x + nx * (inside - back), pz = z + nz * (inside - back)
        if (pz < -11.5) continue
        assert.ok(terrain.at(px, pz) > 1, `${name}: a hole at ${px.toFixed(1)}, ${pz.toFixed(1)}`)
      }
      const front = Math.max(...[0.1, 0.4, 1].map((y) => form.out(along, y))) + 0.4
      const px = x + nx * front, pz = z + nz * front
      if (Math.abs(px) < 15 && pz < 18 && pz > -11) assert.ok(terrain.at(px, pz) < 0.9, `${name}: land in the lake at ${px.toFixed(1)}, ${pz.toFixed(1)}`)
    }
  }
})

test('the ground the water feels never shows through the stone', () => {
  for (const [name, s] of [...cliffs, ...crests]) {
    const form = m.cliffForm(s), core = []
    let sand = false
    m.lakeCliffMesh(s, (a, b, c, material, shade) => {
      sand ||= shade === 1 && material === 0
      if (!sand && material === 0) core.push([[a, b, c], shade])
    })
    let least = Infinity
    for (const [points, shade] of core) for (const [u, v] of [[0, 0], [0.5, 0], [0, 0.5], [0.33, 0.33]]) {
      const mix = (k) => k(0) * (1 - u - v) + k(1) * u + k(2) * v
      const [x, y, z] = [0, 1, 2].map((k) => mix((i) => points[i][k])), along = 128 * (mix((i) => shade[i]) - 1)
      if (y < 0.05 || y > 5.35) continue
      const at = form.spot(along), d = (x - at.x) * at.nx + (z - at.z) * at.nz
      least = Math.min(least, form.out(along, y) - d)
    }
    assert.ok(core.length > 1000 && least > 0, `${name}: ${least}`)
  }
})

test('the solid cliff stays behind the first drop at Upper Whitewater Falls', () => {
  const s = m.preset(m.presets.findIndex(p => p.name === 'Upper Whitewater Falls'))
  const rock = m.slideFront(s)
  // The first landing can be higher than the last regular row of the solid mesh.
  // Check the triangles up to the lip, including the vertical join to the river bed.
  for (const preview of [false, true]) {
    let samples = 0, clearance = Infinity
    m.lakeCliffMesh(s, (a, b, c, material) => {
      if (material !== 0 || Math.max(a[1], b[1], c[1]) < rock.steps[1].y) return
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = (p[2] + q[2]) / 2
        if (Math.abs(x - rock.x) > s.lip || y < rock.steps[1].y || y >= rock.top) continue
        clearance = Math.min(clearance, m.rockOut(rock, x, y) - z)
        samples++
      }
    }, preview)
    assert.ok(samples > 0 && clearance > 0, `preview ${preview}, ${samples} samples, ${clearance} m clear`)
  }
})

test('stains follow the water down and keep to the reach of the shader', () => {
  for (const [name, s] of cliffs) {
    const veer = m.cliffVeer(m.cliffForm(s))
    let most = 0
    for (let along = -50; along <= 50; along += 0.7) {
      assert.ok(Math.abs(veer(along, 5.62)) < 1e-6, name)
      for (let y = 5.5; y > -0.5; y -= 0.3) most = Math.max(most, Math.abs(veer(along, y)))
    }
    assert.ok(most <= 2.9, name)
    if (name === 'Headland') assert.ok(most > 0.4, 'on a slope they veer')
  }
})

test('the falls have air behind them and deep water below', () => {
  for (const [name, s] of cliffs) for (const lip of [0.4, 1.05, 1.7]) {
    const scene = { ...s, lip }, { terrain } = m.prepare(scene), form = m.cliffForm(scene)
    for (let x = -0.72 - 1.5 * lip; x <= -0.72 + 1.5 * lip; x += 0.3) {
      for (let y = 0; y < 6; y += 0.5) {
        const fall = 1.48 * s.reach * Math.sqrt(1 - y / 6.48)
        assert.ok(form.out(x + 0.72, y) < fall + 0.02, `${name}, lip ${lip}: stone in the water at ${x.toFixed(1)}, ${y}`)
      }
      for (const z of [-1.5, -1, -0.5, 0.5]) assert.ok(terrain.at(x, z) < -0.55, `${name}, lip ${lip}: ${terrain.at(x, z)} deep at ${x.toFixed(1)}, ${z}`)
    }
  }
})

test('beside the stream it is the shared front, so water laid on that lies on the stone', () => {
  const s = { ...lake, cliffBelly: 0 }, form = m.cliffForm(s), front = m.lakeCliffProfile(s)
  for (const y of [6.2, 6]) assert.ok(Math.abs(form.out(0, y) - (m.rockOut(front, -0.72, y) + 3.26)) < 0.05)
})

test('fractures interrupt exposed beds and leave the channel, caves and cap in place', () => {
  const s = { ...lake, terrainSeed: 3, lip: 1, slideRun: 0, cliffBelly: 0, cliffShore: 0, cliffLedges: 50 }
  const plain = m.cliffForm({ ...s, cliffFracture: 0 }), split = m.cliffForm({ ...s, cliffFracture: 100 })
  let joints = 0, proud = 0, recessed = 0
  for (let i = -110; i <= 110; i++) {
    const x = i * 0.1
    for (const y of [0, 0.6, 1.6, 5.7, 7]) assert.equal(split.out(x, y), plain.out(x, y))
    for (let bed = 16; bed <= 34; bed++) {
      const y = plain.bedLine(x, bed) + 0.01, d = split.out(x, y), shift = d - plain.out(x, y)
      if (Math.abs(x) <= 1.95 * s.lip) assert.equal(shift, 0)
      if (Math.abs(x) < 5.6) continue
      // A joint cuts into a bed relative to its neighbours one mesh column away.
      if ((split.out(x - 0.1, y) + split.out(x + 0.1, y)) / 2 - d > 0.04) joints++
      if (shift > 0.08) proud++
      if (shift < -0.08) recessed++
    }
  }
  assert.ok(joints > 50 && proud > 200 && recessed > 200, JSON.stringify({ joints, proud, recessed }))
})

test('the normals on a fractured wall face out even when one corner folds back', () => {
  const s = { ...lake, cliffFracture: 100, cliffCaves: 100, cliffBelly: -90, cliffShore: 45 }
  for (const preview of [true, false]) {
    let checked = 0
    m.lakeCliffMesh(s, (a, b, c, kind, shade, na, nb, nc) => {
      if (!Array.isArray(kind) || !kind.every(m.overhangs) || a[1] < 0 || a[1] > 5.4) return
      const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]
      const u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]
      const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u
      if (!nx && !ny && !nz) return
      for (const n of [na, nb, nc]) {
        assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6)
        assert.ok(nx * n[0] + ny * n[1] + nz * n[2] > 0)
      }
      checked++
    }, preview)
    assert.ok(checked > 1000)
  }
})

test('the land is built once while the falls and the river move over it', () => {
  const river = { ...lake, riverEnabled: true, rateA: 0.5, depthA: 100, routes: { lip: 1, reach: 1, meander: 1, riverWidth: 1 } }
  const keys = new Set([m.fieldKey(river)]), lips = new Set()
  let moved
  for (let t = 0; t < 4; t += 1 / 30) {
    const live = m.liveSettings(river, { signalTime: t, time: t })
    keys.add(m.fieldKey(live))
    lips.add(live.lip)
    if (live.lip !== river.lip) moved = live
  }
  assert.ok(lips.size > 20 && moved, 'the falls do move')
  assert.equal(keys.size, 1)
  // A worker gets a plain copy, which has no memory of the scene.
  const land = m.prepare(structuredClone(m.landSettings(moved)), true).vertices, own = m.prepare(river, true).vertices
  assert.deepEqual(land, own)
  const other = m.preset(m.presets.findIndex((p) => p.name === 'Golden Hour')), pair = m.pairedMorph(river, { ...other, lip: 1.6 })
  const built = [new Set(), new Set()]
  for (let i = 1; i < 240; i++) pair.at(i / 240, true, 0.36).forEach((s, deck) => { built[deck].add(m.fieldKey(s)) })
  assert.deepEqual(built.map((set) => set.size), [1, 1])
  // Someone who sets the width in the scene gets a cliff to match.
  assert.notEqual(m.fieldKey({ ...river, lip: river.lip + 0.2 }), m.fieldKey(river))
})

test('a river has ground on both sides, wherever it winds', () => {
  for (const cliffShore of [-100, -62, 0, 100]) for (const river of [{}, { meander: 3, riverWidth: 8, riverLength: 20 }, { meander: -3, riverWidth: 6, riverLength: 8 }]) {
    const s = { ...lake, riverEnabled: true, cliffShore, ...river }, form = m.cliffForm(s)
    const shore = []
    for (let along = -60; along <= 60; along += 0.5) shore.push(form.spot(along))
    for (let d = 1; d <= s.riverLength; d += 0.5) {
      const { x, half, y } = m.riverSection(s, d), z = -3.26 - d
      assert.ok(form.top(x, z) < y - s.riverDepth || d > s.riverLength - 1.5, 'the bed is free')
      for (const side of [-1, 1]) {
        // The banks reach 2 metres out at the brink and 4 from 5 metres upstream.
        for (const edge of [2, 3, 4, 6]) assert.ok(form.top(x + side * (half + edge), z) > y - 0.4, `a gap beside the river at ${d}`)
        const bank = x + side * (half + 2)
        for (const p of shore) if (Math.abs(p.z - z) < 0.4 && side * (p.x + 0.72) > 0) assert.ok(side * (p.x - bank) > 0, `the river leaves the land at ${d}`)
      }
    }
  }
})

test('the shore follows the wide crest of a horseshoe and of Victoria', () => {
  for (const [name, own] of crests) for (const cliffShore of [-100, -30, 0, 100]) for (const fallStrength of [50, 100]) for (const lip of [0.6, 1.7]) {
    const s = { ...own, cliffShore, fallStrength, lip }, form = m.cliffForm(s), river = { ...s, riverEnabled: true }
    const at = `${name}, shore ${cliffShore}, strength ${fallStrength}, lip ${lip}`
    /** How far a place lies in front of the stone just below its rounded edge. */
    const before = ({ x, z }) => {
      let best = Infinity, out = 0
      for (let along = -14; along <= 14; along += 0.05) {
        const spot = form.spot(along), d = form.out(along, 6.2), dx = x - spot.x - spot.nx * d, dz = z - spot.z - spot.nz * d, far = Math.hypot(dx, dz)
        if (far < best) [best, out] = [far, dx * spot.nx + dz * spot.nz]
      }
      return out
    }
    for (let u = -0.5; u <= 0.5; u += 0.05) {
      const p = m.riverPoint(river, 0, u)
      assert.ok(Math.abs(before(p)) < 0.45, `${at}: the water leaves the rock ${before(p).toFixed(2)} m in front of it`)
      assert.ok(form.top(p.x, p.z) < 6.5, `${at}: the cap stands in the water`)
    }
    if (s.riverEnabled) for (let d = 0.8; d < 6; d += 0.4) for (const side of [-1, 1]) {
      const edge = m.riverPoint(s, d, side / 2), inside = m.riverPoint(s, d, 0.42 * side)
      assert.ok(form.top(inside.x, inside.z) < inside.y - 0.3, `${at}: the bed is free at ${d}`)
      // The bank lies on the ground, and the ground ends in front of it.
      assert.ok(form.top(edge.x + 1.8 * side, edge.z) > edge.y + 0.2, `${at}: a gap beside the river at ${d}`)
      assert.ok(before({ x: edge.x + 1.8 * side, z: edge.z }) < 0, `${at}: the bank hangs in the air at ${d}`)
    }
  }
  // The width of the crest moves with the music, the land does not.
  const live = m.pairedMorph(horseshoe, { ...horseshoe, fallStrength: 40, reach: 1.4 }).at(0.4)[0]
  assert.notEqual(live.fallStrength, horseshoe.fallStrength)
  assert.equal(m.fieldKey(live), m.fieldKey(horseshoe))
  assert.equal(m.landSettings(live).fallStrength, 100)
  assert.notEqual(m.fieldKey({ ...horseshoe, fallStrength: 60 }), m.fieldKey(horseshoe))
  assert.equal(m.fieldKey({ ...lake, fallStrength: 60 }), m.fieldKey(lake), 'a straight crest leaves the rock alone')
})

test('no part of the wall turns inside out under a wide crest', () => {
  for (const waterfallShape of ['Horseshoe', 'Victoria']) for (const fallStrength of [50, 100]) for (const lip of [0.6, 1.05, 1.7]) {
    for (const shape of [{}, { cliffBelly: -80, cliffShore: 45 }, { cliffBelly: 100 }, { cliffShore: -100 }]) {
      const s = { ...lake, riverEnabled: true, waterfallShape, fallStrength, lip, ...shape }, form = m.cliffForm(s)
      const at = (along, y) => { const p = form.spot(along), d = form.out(along, y); return [p.x + p.nx * d, p.z + p.nz * d] }
      let folded = 0
      for (let y = 0.15; y < 6.2; y += 0.3) for (let along = -14; along < 14; along += 0.1) {
        const p = at(along, y), q = at(along + 0.1, y), { nx, nz } = form.spot(along + 0.05), step = (q[0] - p[0]) * nz - (q[1] - p[1]) * nx
        if (step < -0.01) folded -= step * 0.3
      }
      assert.ok(folded < 0.05, `${waterfallShape} ${fallStrength}, lip ${lip}, ${JSON.stringify(shape)}: ${folded.toFixed(2)} m² of the wall inside out`)
    }
  }
})

test('the trench of a river never hangs out of a wall that recedes', () => {
  for (const shape of [{ cliffBelly: -40 }, { cliffBelly: -80, cliffShore: 45 }, { cliffBelly: -100, cliffShore: 60 }]) for (const lip of [0.4, 1.05]) {
    for (const bed of [{}, { riverWidth: 8, riverDepth: 1.1, riverLength: 20 }, { riverWidth: 14, riverDepth: 2, meander: 1 }]) {
      const s = { ...lake, riverEnabled: true, waterfallShape: 'Natural', lip, ...shape, ...bed }, form = m.cliffForm(s)
      let open = 0
      for (let along = -8; along <= 8; along += 0.1) for (let y = 3; y < 5.6; y += 0.05) {
        const { x, z, nx, nz } = form.spot(along)
        for (let d = form.out(along, y); d < -0.05; d += 0.05) if (form.top(x + nx * d, z + nz * d) < y) {
          open++
          break
        }
      }
      assert.equal(open, 0, `${JSON.stringify({ ...shape, ...bed, lip })}: ${(open * 0.005).toFixed(2)} m² of the trench in the open`)
    }
  }
})

test('no joint looks like a window in a level face', () => {
  // A metre left of these falls one was 25 cm wide and high, and 13 cm deep.
  const form = m.cliffForm(m.preset(m.presets.findIndex((p) => p.name === 'Please Do Not Pull the Thread')))
  const dip = (along, y) => (form.out(along - 0.25, y) + form.out(along + 0.25, y)) / 2 - form.out(along, y)
  let hole = 0, joints = 0
  for (let along = -2; along < -1.2; along += 0.01) hole = Math.max(hole, dip(along, 6.55))
  for (let along = -25; along < 25; along += 0.02) for (let y = 5.8; y < 7; y += 0.1) if (dip(along, y) > 0.07) joints++
  assert.ok(hole < 0.05, `${hole.toFixed(2)} m deep`)
  assert.ok(joints > 200, 'blocks that stand apart keep their joints')
})

test('nothing stands in front of a wall that recedes', () => {
  for (const shape of [{ cliffBelly: -90, cliffShore: 62 }, { cliffBelly: -100, cliffCaves: 100 }, { cliffBelly: 0, cliffCaves: 100 }]) {
    const s = { ...lake, ...shape, terrainSeed: 836, cliffLedges: 70 }, form = m.cliffForm(s), walls = []
    m.lakeCliffMesh(s, (a, b, c, material) => {
      if (m.overhangs([material].flat()[0]) && Math.min(a[1], b[1], c[1]) < 5.4) walls.push([a, b, c])
    })
    const found = []
    for (let along = -34; along <= 34; along += 1.3) {
      const { x, z, nx, nz } = form.spot(along), near = walls.filter((t) => {
        const side = t.map((p) => (p[0] - x) * nz - (p[2] - z) * nx)
        return Math.min(...side) <= 0 && Math.max(...side) >= 0 && Math.hypot(t[0][0] - x, t[0][2] - z) < 12
      })
      for (let y = 1.6; y < 5.3; y += 0.37) {
        // How far in front of the shoreline a look from the lake is stopped.
        const eye = 3.5
        let hit = -Infinity
        for (const [a, b, c] of near) {
          if (Math.min(a[1], b[1], c[1]) > y || Math.max(a[1], b[1], c[1]) < y) continue
          const from = [x + eye * nx, y, z + eye * nz], u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), to = from.map((w, i) => w - a[i])
          const p = [nz * v[1], nx * v[2] - nz * v[0], -nx * v[1]], det = u[0] * p[0] + u[1] * p[1] + u[2] * p[2]
          if (Math.abs(det) < 1e-9) continue
          const f = (to[0] * p[0] + to[1] * p[1] + to[2] * p[2]) / det
          const q = [to[1] * u[2] - to[2] * u[1], to[2] * u[0] - to[0] * u[2], to[0] * u[1] - to[1] * u[0]]
          const g = -(nx * q[0] + nz * q[2]) / det, far = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det
          if (f >= 0 && g >= 0 && f + g <= 1 && far > 0) hit = Math.max(hit, eye - far)
        }
        let wall = -Infinity
        for (let da = -0.5; da <= 0.5; da += 0.125) for (let dy = -0.2; dy <= 0.2; dy += 0.05) wall = Math.max(wall, form.out(along + da, y + dy))
        if (hit > wall + 0.12) found.push(`${along.toFixed(1)}, ${y.toFixed(1)}: ${(hit - wall).toFixed(2)} m`)
      }
    }
    assert.deepEqual(found.slice(0, 6), [], `${JSON.stringify(shape)}: ${found.length} places`)
  }
})

test('nobody looks through the meadow from above', () => {
  const bowls = [-100, 0, 100].map((cliffShore) => ({ cliffShore, terrainSeed: 3, cliffBelly: -100, cliffCaves: 100 }))
  const wide = [-100, 100].map((cliffShore) => ({ cliffShore, terrainSeed: 33, slideRun: 5, slideSteps: 7, slideGather: -1, lip: 1.7 }))
  for (const shape of [...crests.map(([, s]) => s), ...[-100, -62, -40, 0, 100].flatMap((cliffShore) => [0, 3].map((terrainSeed) => ({ cliffShore, terrainSeed }))), ...bowls, ...wide]) {
    const s = { ...lake, ...shape }, form = m.cliffForm(s), covered = new Set()
    m.lakeCliffMesh(s, (a, b, c, material) => {
      if (!m.overhangs([material].flat()[0]) || Math.min(a[1], b[1], c[1]) < 5.8) return
      const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
      if (Math.abs(area) < 1e-9) return
      const at = [a, b, c].map((p) => [p[0], p[2]])
      const [x0, x1, z0, z1] = [Math.min(...at.map((p) => p[0])), Math.max(...at.map((p) => p[0])), Math.min(...at.map((p) => p[1])), Math.max(...at.map((p) => p[1]))]
      for (let x = Math.ceil(x0); x <= x1; x++) for (let z = Math.ceil(z0); z <= z1; z++) {
        const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area
        if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) covered.add(x + '/' + z)
      }
    })
    const land = []
    for (let along = -form.reach; along <= form.reach; along += 1) land.push(form.spot(along))
    land.push({ x: land.at(-1).x, z: -90 }, { x: land[0].x, z: -90 })
    const holes = []
    for (let x = -100; x <= 100; x++) for (let z = -88; z <= 14; z++) {
      const sideways = Math.min(x - land[0].x, land.at(-3).x - x)
      // A river and its banks lie over the steep sides of its bed.
      if (s.riverEnabled && form.bankEdge(x, z) < 2) continue
      // Only uncovered interior samples can expose the sky through the mesh.
      if (!(sideways > 6) || covered.has(x + '/' + z)) continue
      let inside = false, near = false
      for (let i = 0, j = land.length - 1; i < land.length; j = i++) {
        const a = land[j], b = land[i]
        if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) inside = !inside
        near ||= Math.hypot(b.x - x, b.z - z) < 1.6
      }
      if (inside && !near) holes.push(`${x}, ${z}`)
    }
    assert.deepEqual(holes.slice(0, 5), [], `${JSON.stringify(shape)}: ${holes.length} holes`)
  }
})

test('random scenes leave the cliff and its settings alone', () => {
  for (const wild of [false, true]) for (let i = 0; i < 60; i++) {
    const { index, settings } = m.randomScene(m.preset(0), { ...m.shuffleDefaults, wild, seed: `lake ${i}` })
    // A roll that starts from a scene on the cliff keeps what it finds there.
    if (m.preset(index).region === 'Lake cliff') continue
    assert.notEqual(settings.region, 'Lake cliff')
    for (const [key, value] of Object.entries(cliffDefaults)) assert.equal(settings[key], value, key)
  }
})

test('Explorer and the Lake cliff recipes share one set of controls', () => {
  const keys = Object.keys(cliffDefaults)
  assert.deepEqual(m.settingLocations['World › Lake cliff'].split(' '), keys)
  assert.deepEqual([...m.lakeCliffBank.fields], keys)
  assert.deepEqual(m.lakeCliffBank.base, { ...cliffDefaults, region: 'Lake cliff' })
  const plain = m.preset(0)
  for (const key of keys) {
    assert.equal(m.settingEntry(key, plain).focus, 'region')
    assert.equal(m.settingEntry(key, { ...lake, cityBasin: 1 }).focus, 'cityBasin')
    assert.equal(m.settingEntry(key, lake).focus, key)
  }
  for (const { name, patch } of m.lakeCliffBank.recipes) {
    const scene = m.applyPatch(plain, { ...m.lakeCliffBank.base, ...patch })
    assert.deepEqual(m.validateSettings(scene), scene, name)
  }
})

test('older scenes write the same link, and a lake cliff comes back from one', async () => {
  const keys = Object.keys(cliffDefaults), rig = new m.CameraRig()
  for (let i = 0; i < m.presets.length; i += 9) {
    // Scenes that stand on the cliff do write it.
    if (m.preset(i).region === 'Lake cliff') continue
    rig.frame(m.preset(i))
    const { settings } = JSON.parse(m.sceneJSON(m.preset(i), rig, new m.Simulation(), i))
    for (const key of keys) assert.ok(!(key in settings), `${m.presets[i].name} writes ${key}`)
  }
  const s = { ...lake, cliffBelly: -40, cliffShallows: 9.5, cliffFracture: 0, cliffGrain: 100, cliffLichen: 41 }
  rig.frame(s)
  const file = m.sceneJSON(s, rig, new m.Simulation(), 0)
  const opened = await m.readShare(new URL(await m.shareURL(file, 'https://example.org/')).hash)
  const { settings } = m.restoreScene(opened, new m.CameraRig(), new m.Simulation())
  assert.equal(settings.region, 'Lake cliff')
  for (const key of keys) assert.equal(settings[key], s[key], key)
})

test('the rock of a slide stands in front of the cliff, and meets it on both sides', () => {
  for (const [name, s] of cliffs) for (const slideRun of [0.5, 2, 5]) {
    const scene = { ...s, slideRun }, form = m.cliffForm(scene), rock = m.slideFront(scene)
    const ahead = (along, y) => m.rockOut(rock, along - 0.72, y) + 3.26 - form.out(along, y)
    for (let y = 0.1; y < 5.6; y += 0.3) {
      for (let along = -1.95 * s.lip; along <= 1.95 * s.lip; along += 0.2) assert.ok(ahead(along, y) > 0.05, `${name}, ${slideRun} m: cliff in the water at ${along.toFixed(1)}, ${y.toFixed(1)}`)
      for (const side of [-1, 1]) assert.ok(ahead(side * (rock.half + rock.fade), y) < 0, `${name}, ${slideRun} m: a gap at ${side}, ${y.toFixed(1)}`)
    }
  }
})

test('a drag beside a slide draws a land that was built, never a mix of two', () => {
  for (const region of ['Lake cliff', m.regions[0]]) for (const change of [{ lip: 1.3 }, { slideRun: 3.6 }]) {
    const s = { ...lake, region, slideRun: 3, slideSteps: 3 }, drag = new m.SlideDrag(), next = { ...s, ...change }
    drag.edit(s)
    assert.equal(drag.next(s, 1), s)
    drag.edit(next)
    const shown = drag.next(next, 1.1)
    if (region === 'Lake cliff') assert.ok([s, next].some((own) => m.fieldKey(own) === m.fieldKey(shown)))
    else assert.notEqual(shown, next, 'on the banks the rock follows a hand a few times a second')
  }
})

test('the shore turns only where the rock of a slide ends, however wide it is', () => {
  // Stairs in thin beds, as at Mosquito Falls.
  const stairs = { slideRun: 5, slideSteps: 7, slideLedge: 1, slideRound: .05, slideBeds: 1, lip: 1.7, terrainSeed: 33, cliffBelly: -10, cliffCap: 0 }
  for (const cliffShore of [-100, -40, 0, 40, 85, 100]) for (const wide of [{ slideGather: -.35 }, { slideGather: -.6 }, { slideGather: -1 }, { slideGather: -1, slideSteps: 1 }]) {
    const s = { ...lake, ...stairs, cliffShore, ...wide }, form = m.cliffForm(s), rock = m.slideFront(s)
    for (let along = -16; along <= 16; along += 0.2) {
      const spot = form.spot(along)
      for (let y = 0.1; y < 5.6; y += 0.3) {
        const d = form.out(along, y), x = spot.x + spot.nx * d, ahead = spot.z + spot.nz * d - m.rockOut(rock, x, y)
        if (Math.abs(x - rock.x) < rock.half) assert.ok(ahead < 0.06, `shore ${cliffShore}, ${JSON.stringify(wide)}: ${ahead.toFixed(2)} m of cliff before the slide at ${(x - rock.x).toFixed(1)}, ${y.toFixed(1)}`)
      }
    }
  }
})

test('no spring comes out of the bare wall, and elsewhere they run as before', () => {
  for (const sideJets of [0, 0.6, 1]) {
    assert.equal(m.besideFalls({ ...lake, sideJets }), 0)
    assert.equal(m.sideSprings({ ...lake, sideJets }), 0)
    // The gorge brings both of its falls itself.
    for (const region of m.regions.slice(0, 14)) for (const riverEnabled of [false, true]) {
      const s = { ...lake, region, riverEnabled, sideJets }
      assert.equal(m.besideFalls(s), sideJets)
      assert.equal(m.sideSprings(s), riverEnabled || region === 'Power station' ? 0 : sideJets)
    }
  }
})

test('trees, mushrooms and poppies stand on top, beside the falls', () => {
  for (const [name, s] of [...cliffs, ...crests, ['a river', { ...lake, riverEnabled: true, meander: 1 }]]) {
    const form = m.cliffForm(m.landSettings(s)), { terrain } = m.prepare(s)
    const stands = (x, y, z, what) => {
      assert.ok(Math.abs(y - form.top(x, z)) < 0.25, `${name}: ${what} at ${x}, ${y}, ${z}`)
      assert.ok(form.bankEdge(x, z) > 0.3, `${name}: ${what} in the water`)
    }
    const roots = new Float32Array(128)
    m.rootedPatches(s, terrain, roots)
    for (let i = 0; i < 32; i++) stands(roots[4 * i], roots[4 * i + 1], roots[4 * i + 2], i < 16 ? 'a tree' : 'a mushroom')
    const poppies = m.poppyRoots(s, terrain).flat()
    assert.ok(poppies.length > 300, `${name}: ${poppies.length} poppies`)
    for (const { x, y, z } of poppies) stands(x, y, z, 'a poppy')
    for (const palmPlace of m.palmPlaces) for (const palmSide of [0, 1]) {
      const grove = { ...s, palms: 16, palmPlace, palmSide, palmUnder: 100, palmDistance: 0.2 * palmSide }
      const palms = m.growPalms(grove, m.standPalms(grove, terrain, roots)), shrubs = m.underPalms(grove, terrain, palms)
      assert.ok(palms.length > 11, `${name}, ${palmPlace}: ${palms.length} palms`)
      assert.ok(shrubs.length > 60, `${name}, ${palmPlace}: ${shrubs.length} plants under them`)
      for (const { x, y, z } of palms) stands(x, y, z, 'a palm')
      for (const { x, y, z } of shrubs) stands(x, y, z, 'a plant under a palm')
      if (palmSide) assert.ok(palms.every(({ x }) => x > 0), `${name}, ${palmPlace}: all on one side`)
    }
  }
})

test('a plant without a place here says so', () => {
  const elsewhere = m.preset(0)
  for (const key of ['hemp', 'shrubs', 'grass', 'hempWidth']) {
    assert.match(m.instrumentEntry(key, lake).hint, /lake cliff.*another landscape/i, key)
    assert.doesNotMatch(m.instrumentEntry(key, elsewhere).hint ?? '', /lake cliff/i, key)
  }
  for (const key of ['vineDensity', 'branchCover']) {
    const { focus, hint } = m.settingEntry(key, { ...lake, foliage: true })
    assert.equal(focus, 'region', key)
    assert.match(hint, /lake cliff/i, key)
    assert.notEqual(m.settingEntry(key, { ...elsewhere, foliage: true }).focus, 'region', key)
  }
})

test('where FOUNDRY or a machine takes the cliff away, the bank and its plants are back, and nothing says otherwise', () => {
  const plants = [8, 9] // grass and shrubs
  for (const cut of [{ citySluice: 2 }, { cityBasin: 4 }, { machineCut: 1, machineArms: 2 }]) {
    const s = { ...lake, foliage: true, hemp: 80, shrubs: 60, grass: 60, branchCover: 1, ...cut }, [name] = Object.keys(cut)
    const { vertices, solidCount, terrain } = m.prepare(s, true), kinds = new Set()
    assert.ok(terrain.vines.spans.leaf.at(-1) > terrain.vines.spans.leaf[0], `${name}: branches climb the bank`)
    for (let i = solidCount * 8; i < vertices.length; i += 8) kinds.add(Math.floor(vertices[i + 6]))
    assert.ok(plants.every((kind) => kinds.has(kind)), name)
    for (const key of ['hemp', 'shrubs', 'grass', 'hempWidth']) assert.doesNotMatch(m.instrumentEntry(key, s).hint ?? '', /lake cliff/i, `${name} ${key}`)
    for (const key of ['vineDensity', 'branchCover']) assert.notEqual(m.settingEntry(key, s).focus, 'region', `${name} ${key}`)
  }
})

if (process.env.CASCADE_DAWN) {
  test('a bank shelters the downwind side in metres and leaves the horizon open', async () => {
    const code = await withParts(`
      struct G { pool:vec4f, detail:vec4f }
      var<private> g:G;
      fn atLake()->bool{return true;}
      // A straight, one-sided bank at x=0.
      fn cell(p:vec2i)->vec4f{return vec4f(0.,0.,select(0.,-1.,f32(p.x)<.5*g.detail.x),0.);}
      @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
      @compute @workgroup_size(1) fn probe(@builtin(global_invocation_id) id:vec3u){
        let n=160u<<id.x;
        g.detail.x=f32(n);
        g.pool.x=16.;
        let middle=n/2u*(n+1u)+n/2u;
        result[id.x]=vec4f(lakeShelter(middle+n/80u),lakeShelter(middle+n/16u),
                           lakeShelter(middle+n/4u),lakeShelter(n/2u));
      }`, 'lake-water', 'pool', 'common')
    const samples = await probe(code)
    for (const i of [0, 4]) {
      assert.ok(Math.abs(samples[i] - 1) < 1e-6)
      assert.ok(samples[i + 1] > .3 && samples[i + 1] < .6)
      assert.equal(samples[i + 2], 0)
      assert.equal(samples[i + 3], 0)
    }
  })

  test('ocean height and normals agree with the moving surface used for water contact', async () => {
    const s = { ...lake, oceanSwell: .35, ripple: 100, swell: 0, freeze: 0 }
    const t = 19.8, turns = m.swellTurns(s, t)
    const code = await withParts(`
      struct G { swellTurns:vec4f }
      var<private> g:G;
      @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
      @compute @workgroup_size(1) fn probe(@builtin(global_invocation_id) id:vec3u){
        g.swellTurns = vec4f(${turns.join(',')});
        let p = vec2f(2.1,-1.25) + f32(id.x)*vec2f(-3.4,5.6);
        result[id.x] = vec4f(${s.oceanSwell} * oceanWave(p), 0.);
      }`, 'common')
    const samples = await probe(code), height = m.poolSurface(s, t, new Float32Array(), 0)
    const h = .0001
    for (const i of [0, 1]) {
      const x = 2.1 - i * 3.4, z = -1.25 + i * 5.6
      const dx = (height(x + h, z) - height(x - h, z)) / (2 * h)
      const dz = (height(x, z + h) - height(x, z - h)) / (2 * h)
      for (const [j, want] of [height(x, z), dx, dz].entries())
        assert.ok(Math.abs(samples[4 * i + j] - want) < 1e-5)
    }
  })

  async function probe(code) {
    const { gpu, globals: { GPUBufferUsage: B, GPUMapMode: M } } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    try {
      const pipe = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'probe' },
      })
      const buffer = device.createBuffer({ size: 32, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size: 32, usage: B.COPY_DST | B.MAP_READ })
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipe)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer } }],
      }))
      pass.dispatchWorkgroups(2)
      pass.end()
      cmd.copyBufferToBuffer(buffer, 0, read, 0, 32)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(M.READ)
      const samples = new Float32Array(read.getMappedRange()).slice()
      read.unmap()
      return samples
    } finally {
      device.destroy()
    }
  }
}
