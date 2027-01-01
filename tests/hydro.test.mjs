import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { hydroGroups, hydroIdle, hydroKeys, riverShares, whirlChoices, whirling } from './packages/waterfall-core/src/ui/hydro-settings'
      export { evenTransit, lip, poolFlow, threadScatter, wrinkleRates } from './packages/waterfall-core/src/sim/pool-flow'
      export { FlowLines, lineRoom, lineStride, linePoints, pointStride, threadRoom } from './packages/waterfall-core/src/ui/flow-lines'
      export { nearer, poolView } from './packages/waterfall-core/src/ui/flow-view'
      export { pictureGap } from './packages/waterfall-core/src/ui/flow-water'
      export { chartLand, scaleMarks } from './packages/waterfall-core/src/ui/chart-land'
      export { spinAngle, spinSpeed } from './packages/waterfall-core/src/ui/whirl-dial'
      export { arrowLength, arrowValue } from './packages/waterfall-core/src/ui/stream-arrow'
      export { FunnelSection, hollow } from './packages/waterfall-core/src/ui/funnel-section'
      export { dyeCurrent } from './packages/waterfall-core/src/sim/dye-current'
      export { whirlAt, whirlDefaults, whirlField, whirlRecipes } from './packages/waterfall-core/src/sim/whirlpool'
      export { waterLayers } from './packages/waterfall-core/src/sim/layer-clocks'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { settingPlace } from './packages/waterfall-core/src/ui/setting-place'
      export { isOpaque } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { findSettings } from './packages/waterfall-core/src/ui/setting-finder'
      export { findApps } from './packages/waterfall-core/src/ui/app-directory'
      export { ExplorerTree } from './packages/waterfall-core/src/ui/explorer-nodes'
      export { inspectorPath } from './packages/waterfall-core/src/ui/paths'
      export { SettingTags } from './packages/waterfall-core/src/ui/setting-tags'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  // The elements are only read for their numbers, so they need no page.
  banner: {
    js: `const HTMLElement = class extends EventTarget {}, customElements = { define() {}, get() {} }
      const matchMedia = () => ({ matches: false, addEventListener() {} }), window = globalThis
      const document = { createTreeWalker: () => ({}), createComment: () => ({}), createElement: () => ({}) }`,
  },
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const { controls, defaults, hydroIdle, hydroKeys } = m
const box = { width: 700, height: 750 }
const flowOf = (s, time = 0) => m.poolFlow(s, m.evenTransit(s), time)

test('Hydrodynamics holds the current and every whirlpool setting once', () => {
  const all = ['current', 'eddies', 'turbulence', ...Object.keys(m.whirlDefaults)].sort()
  assert.deepEqual([...hydroKeys].sort(), all)
  // Explorer has them too, and comes first.
  const first = Object.values(m.settingLocations).flatMap(keys => keys.split(' '))
  assert.ok(all.every(key => first.includes(key)))
  assert.deepEqual(Object.keys(m.otherLocations).filter(key => m.otherLocations[key].includes('Apps › Hydrodynamics')).sort(), all)
  for (const [key, name] of Object.values(m.hydroGroups).flatMap(Object.entries)) assert.equal(name, controls[key][0], `${key} has one name everywhere`)
})

test('Explorer and the search lead from every setting to this window', () => {
  const tree = new m.ExplorerTree(), tags = new m.SettingTags(() => ({ getItem: () => null }))
  const scenes = [{}, { whirlSpeed: 3 }, { riverEnabled: true, riverLinked: true }, { hardFloor: true }, { freeze: 100 }].map(patch => ({ ...defaults, ...patch }))
  for (const key of hydroKeys) {
    const apps = [...Object.entries(m.settingLocations).filter(([, keys]) => keys.split(' ').includes(key)).map(([path]) => path), ...m.otherLocations[key]]
    assert.deepEqual(apps.filter(path => path.startsWith('Apps')), ['Apps › Hydrodynamics'], `${key} is in one app`)
    for (const s of scenes) {
      assert.deepEqual(m.settingPlace(key, s), { window: 'apps', name: 'Hydrodynamics', app: 'hydro' }, key)
      assert.equal(tree.home(s, key).id, 'Apps › Hydrodynamics', key)
      assert.equal(m.inspectorPath(key, s.riverLinked, s.riverEnabled), 'Apps › Hydrodynamics', key)
      assert.ok(m.findSettings(controls[key][0], s, tags).slice(0, 3).includes(key), `${controls[key][0]} is found`)
    }
  }
  for (const word of ['whirlpool', 'maelstrom', 'vortex', 'current', 'streamlines'])
    assert.ok(m.findApps(word).ids.includes('hydro'), word)
})

test('the chart gives way to a slow scene, however slow', () => {
  assert.ok(m.isOpaque('hydro'), 'nothing is blurred behind a window that covers it')
  assert.ok(m.pictureGap(16.7, 2) < 34 && m.pictureGap(8.3, 1) < 34, 'thirty pictures a second')
  assert.equal(m.pictureGap(33, 2), 99, 'one frame in three')
  for (const frame of [30, 50, 71, 90, 200]) assert.ok(m.pictureGap(frame, 3) >= Math.min(150, 3 * frame), `${frame} ms`)
  assert.ok(m.pictureGap(16.7, 8) > 100, 'slow pictures of its own too')
  assert.equal(m.pictureGap(100, 12), 150)
})

test('the four kinds of whirlpool are those there were', () => {
  assert.deepEqual(m.whirlChoices.map(({ name }) => name).sort(), Object.keys(m.whirlRecipes).sort())
  assert.ok(m.whirlChoices.every(({ name, patch }) => patch === m.whirlRecipes[name]))
})

test('a slider rests only while it would change nothing', () => {
  const idle = patch => hydroKeys.filter(key => hydroIdle(key, { ...defaults, ...patch })), shape = hydroKeys.filter(key => /^whirl(?!Speed)/.test(key))
  assert.deepEqual(idle({}), shape)
  assert.deepEqual(idle({ whirlSpeed: -2 }), [])
  assert.deepEqual(idle({ routes: { whirlSpeed: 1 } }), [], 'automation can start the whirlpool')
  assert.deepEqual(idle({ whirlSpeed: 2, whirlFoam: 0 }), ['whirlArms'])
  assert.deepEqual(idle({ whirlSpeed: 2, hardFloor: true }), hydroKeys.filter(key => key !== 'turbulence'))
  assert.deepEqual(idle({ whirlSpeed: 2, freeze: 100 }), hydroKeys.filter(key => key !== 'turbulence'))
  assert.deepEqual(idle({ whirlSpeed: 2, fallFlutter: 0 }), ['turbulence'])
  // And they do change something when they are awake.
  const s = { ...defaults, whirlSpeed: 2 }, at = next => JSON.stringify([m.poolFlow(next, m.evenTransit(next), 0).velocity(.6, 3.9), m.whirlField(next), m.threadScatter(next).across(1), m.wrinkleRates(next)])
  for (const key of ['current', 'eddies', 'turbulence', 'whirlSpeed', 'whirlRadius', 'whirlX', 'whirlZ', 'whirlDraw', 'whirlDepth'])
    assert.notEqual(at(s), at({ ...s, [key]: s[key] + 10 * controls[key][3] }), key)
  assert.equal(m.threadScatter({ ...s, fallFlutter: 0 }).across(1), 0)
  assert.ok(m.riverShares({ ...defaults, riverEnabled: true, riverLinked: true }))
  assert.ok(!m.riverShares({ ...defaults, riverEnabled: true, riverLinked: false }))
})

test('the lines follow the flow of the engine', () => {
  const s = { ...defaults, whirlSpeed: 2.4, foamDrift: .3, foamFilm: .2 }, transit = m.evenTransit(s), { velocity } = m.poolFlow(s, transit, 1)
  const engine = m.dyeCurrent({ ...s, foamDrift: 1, foamFilm: 1 }, transit, 1), without = flowOf({ ...s, whirlSpeed: 0 }, 1)
  for (const [x, z] of [[0, 2], [1.1, 3.4], [-3, 6], [2, -1]]) {
    assert.deepEqual(velocity(x, z), engine.velocity(x, z))
    // The whirlpool on top is the one that carries floating things.
    const whirl = m.whirlAt(s, m.whirlField(s), x, z), rest = without.velocity(x, z), all = velocity(x, z)
    assert.ok(Math.abs(all.vx - rest.vx - (whirl?.vx ?? 0)) < 1e-6 && Math.abs(all.vz - rest.vz - (whirl?.vz ?? 0)) < 1e-6, `${x} ${z}`)
  }
  const lines = new m.FlowLines(), view = m.poolView(box, s), pixel = i => [...lines.points.subarray(i * m.lineStride, i * m.lineStride + m.pointStride)]
  lines.trace(velocity, view, box, 0)
  assert.ok(lines.count > 1000 && lines.count <= m.lineRoom)
  assert.ok(lines.points.every(Number.isFinite))
  let turned = 0
  for (let i = 0; i < lines.count; i++) {
    const at = i * m.lineStride, [x, y] = pixel(i), dx = x - lines.points[at + m.pointStride], dy = y - lines.points[at + m.pointStride + 1], long = Math.hypot(dx, dy)
    if (long < .5) continue
    const { vx, vz } = velocity(view.left + x / view.scale, view.top + y / view.scale)
    assert.ok((dx * vx + dy * vz) / long / Math.hypot(vx, vz) > .97, `line ${i} points down the current`)
    turned++
  }
  assert.ok(turned > lines.count / 2)
  // A second later each head is where the current took it.
  const before = pixel(3), { vx, vz } = velocity(view.left + before[0] / view.scale, view.top + before[1] / view.scale)
  lines.trace(velocity, view, box, 0)
  assert.deepEqual(pixel(3).slice(0, 2), before.slice(0, 2), 'a still picture stays')
  lines.trace(velocity, view, box, .01)
  const after = pixel(3)
  assert.ok(Math.abs(after[0] - before[0] - .01 * vx * view.scale) < .01 && Math.abs(after[1] - before[1] - .01 * vz * view.scale) < .01)
})

test('no line begins above the lip, and a resting picture is always the same', () => {
  const s = { ...defaults, whirlSpeed: 2 }, flow = flowOf(s), view = m.poolView(box, s), lines = new m.FlowLines()
  for (let i = 0; i < 300; i++) {
    lines.trace(flow.velocity, view, box, 1 / 30)
    const highest = Math.min(...Array.from({ length: lines.count }, (_, n) => lines.points[n * m.lineStride + 1]))
    // One that has just crossed it goes with the next picture.
    assert.ok(highest >= (m.lip.z - .1 - view.top) * view.scale - 3, `${highest} in picture ${i}`)
  }
  lines.trace(flow.velocity, view, box, 0)
  const before = lines.points.slice()
  for (let i = 0; i < 3; i++) lines.trace(flow.velocity, view, box, 0)
  assert.deepEqual(lines.points, before)
})

test('a line on a whirlpool stays on its circle, and turns as the settings say', () => {
  const s = { ...defaults, whirlSpeed: 3, whirlDraw: 0, current: 0, whirlX: 0, whirlZ: 12, whirlRadius: 1.4 }, { velocity } = flowOf(s), whirl = (x, z) => m.whirlAt(s, m.whirlField(s), x, z) ?? { vx: 0, vz: 0 }
  assert.ok(velocity(0, 12 - 1.4).vx > 0, 'a positive speed runs clockwise on the chart, where z points down')
  const lines = new m.FlowLines(), view = m.poolView(box, s)
  lines.trace(whirl, view, box, 0)
  for (let i = 0; i < lines.count; i++) {
    const radius = n => Math.hypot(view.left + lines.points[i * m.lineStride + n * 4] / view.scale, view.top + lines.points[i * m.lineStride + n * 4 + 1] / view.scale - 12)
    const from = radius(0), to = radius(m.linePoints - 1)
    if (from > .4 && from < 4) assert.ok(Math.abs(from - to) < .12, `${from} to ${to}`)
  }
})

test('the falls scatter with jet turbulence, and stop with the river', () => {
  const view = m.poolView(box, defaults), threads = s => {
    const lines = new m.FlowLines()
    lines.thread(s, flowOf(s), view, 3)
    return lines
  }
  const spread = s => {
    const { points } = threads(s), feet = Array.from({ length: m.threadRoom }, (_, i) => points[i * m.lineStride + 1])
    return Math.max(...feet) - Math.min(...feet)
  }
  assert.ok(spread({ ...defaults, turbulence: 0 }) < spread(defaults) && spread(defaults) < spread({ ...defaults, turbulence: 2.5 }))
  assert.equal(threads(defaults).count, m.threadRoom)
  assert.equal(threads({ ...defaults, flow: 0 }).count, 0)
})

test('the wrinkles run at the pace of the water in the scene', () => {
  const total = rates => Object.values(rates).reduce((all, rate) => all + rate, 0), { pool, current } = m.waterLayers(defaults, false).pixels
  const [across, down] = m.wrinkleRates(defaults)
  assert.ok(Math.abs(across - .33 * total(pool)) < 1e-9 && Math.abs(down + total(current)) < 1e-9)
  const twice = m.wrinkleRates({ ...defaults, eddies: 2 * defaults.eddies })
  assert.ok(m.wrinkleRates(defaults).every((rate, i) => Math.abs(2 * rate - twice[i]) < 1e-9))
  assert.ok(m.wrinkleRates({ ...defaults, eddies: 0 }).every(rate => !rate))
})

test('the whirlpool and its handles are always in the picture', () => {
  for (const size of [box, { width: 390, height: 440 }, { width: 640, height: 690 }, { width: 330, height: 400 }]) for (const whirlRadius of [.18, 1.25, 5])
    for (const whirlX of [-10, 0, 10]) for (const whirlZ of [-3, 3.1, 24]) {
      const { left, top, scale } = m.poolView(size, { whirlX, whirlZ, whirlRadius }), x = (whirlX - left) * scale, y = (whirlZ - top) * scale, reach = whirlRadius * scale + 60
      assert.ok(x > reach && x < size.width - reach && y > reach && y < size.height - reach, `${JSON.stringify({ size, whirlRadius, whirlX, whirlZ, x, y, reach })}`)
      const land = m.chartLand(size, { left, top, scale }, { side: 'right', wide: 30 }, 2)
      assert.doesNotMatch(land.land + land.strokes, /NaN|undefined|Infinity/)
      const marks = m.scaleMarks(left, size.width, scale)
      assert.ok(marks.length && marks.every(at => (at - left) * scale > 0 && (at - left) * scale < size.width))
    }
  const a = m.poolView(box, defaults), b = m.poolView(box, { ...defaults, whirlX: 9 })
  let at = a
  for (let i = 0; i < 90; i++) at = m.nearer(at, b, 1 / 30)
  assert.equal(at, b, 'and the chart arrives there')
})

test('handles and values say the same', () => {
  for (const speed of [-10, -3.65, 0, .4, 1.56, 10]) assert.ok(Math.abs(m.spinSpeed(m.spinAngle(speed)) - speed) < 1e-9)
  for (const value of [-2, -.24, 0, .24, 2]) assert.ok(Math.abs(m.arrowValue(m.arrowLength(value, 2, 120), 2, 120) - value) < 1e-9)
  const s = { ...defaults, whirlSpeed: 1.6 }
  assert.ok(Math.abs(m.hollow(s) * s.whirlDepth - m.whirlField(s).depth) < 1e-9)
})

for (const height of [42, 84, 151]) {
  test(`Funnel · ${height}px, live drag keeps its starting scale as speed, depth and size change`, () => {
    const section = new m.FunnelSection()
    const writes = []
    section.addEventListener('tune', e => writes.push(e.detail.whirlDepth))
    Object.defineProperty(section, 'clientHeight', { value: height, configurable: true })
    section.settings = { ...defaults, whirlDepth: 1, whirlSpeed: 1 }
    section.live = { ...section.settings, whirlSpeed: -3, depth: 2 }
    const pixels = m.hollow(section.live) * (74 - 15) / section.live.depth * height / 84
    section.begin()
    section.pull({ detail: { up: pixels * .25 } })
    section.live = { ...section.live, whirlSpeed: 8, depth: 6 }
    Object.defineProperty(section, 'clientHeight', { value: 2 * height })
    section.pull({ detail: { up: -pixels * .5 } })
    section.pull({ detail: { up: 99999 } })
    section.pull({ detail: { up: -99999 } })
    section.drop()
    section.pull({ detail: { up: pixels } })
    assert.deepEqual(writes, [.75, 1.5, 0, 3])
  })
}
