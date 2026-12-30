import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/ui/older-layouts'
      export { SpectraDisplay } from './src/ui/spectra-display'
      export { views } from './src/ui/spectra-plot'
      export { SpectraScope } from './src/ui/spectra-scope'
      export { UpstreamRiver } from './src/ui/upstream-river'
      export { destination, route } from './src/sim/waterway'
      export { defaults } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.css': 'text', '.webp': 'dataurl', '.svg': 'text' },
  // Enough of a page to build both panels and read what they would draw.
  banner: { js: `const HTMLElement = class extends EventTarget { attachShadow() { return this } }, customElements = { define() {}, get() {} },
    ImageData = class {}, document = { createElement: () => ({ getContext: () => ({}) }) }, ResizeObserver = class { observe() {} disconnect() {} }, matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage = { getItem: key => globalThis.olderFiles?.[key] ?? null,
      setItem: key => globalThis.olderWrites?.push(key), removeItem: key => globalThis.olderWrites?.push(key) };` },
})
const { waterwayLayouts, routePatch, meterLayouts, olderPicker, SpectraDisplay, views, SpectraScope, UpstreamRiver, destination, route, defaults, validateSettings } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const store = files => () => ({
  getItem: key => files[key] ?? null,
  setItem() { assert.fail('older layouts stay as they are') },
})
const waterway = 'cascade.waterways.v1', styles = 'waterfallsim.app-presets.v1.waterway', meters = 'waterfallsim.meters.v1'

test('an old Waterway layout restores its channel, entrance and place', () => {
  const layouts = [
    { source: 'Aqueduct', entry: 'Roman arch', destination: 'Flooded ruins' },
    { source: 'Match', entry: 'Match', destination: 'Gorge' },
    { source: 'Hidden', entry: 'Steel floodgate', destination: 'Industrial basin' },
    { source: 'Tiled canal', entry: 'Infinity edge', destination: 'Riveria', fit: 'banks' },
    { source: 'Match', entry: 'Open air', destination: 'Liminal Spaces', fit: 'room' },
    { source: 'Match', entry: 'Match', destination: 'Lake' },
    { source: 'Underground river', entry: 'Round tunnel', destination: 'Cavern' },
  ]
  const found = waterwayLayouts(store({ [waterway]: JSON.stringify(layouts.map((route, i) => ({ name: 'Layout ' + i, route }))) }))
  assert.equal(found.length, layouts.length)
  assert.equal(found[0].name, 'Layout 0 · Flooded ruins')
  const land = validateSettings({ ...defaults, region: 'Open highlands' })
  for (const [i, wanted] of layouts.entries()) {
    const scene = validateSettings({ ...land, ...found[i].data(land) })
    assert.equal(destination(scene), wanted.destination)
    assert.equal(route(scene).source, wanted.source)
    assert.equal(route(scene).entry, wanted.entry)
    assert.equal(route(scene).fit, wanted.fit ?? route(scene).fit)
  }
  const cut = fit => routePatch(land, { source: 'Match', entry: 'Match', destination: 'Liminal Spaces', fit }).hallCut
  assert.deepEqual([cut('room'), cut('banks'), cut()], [1, 0, 2])
  const replace = fit => routePatch(land, { source: 'Match', entry: 'Match', destination: 'Riveria', fit }).resortReplace
  assert.deepEqual([replace('room'), replace('banks'), replace()], [1, 0, 1])
})

test('damaged Waterway data hides only itself, and a preset changes nothing but its styles', () => {
  const patch = { waterwaySource: 'Aqueduct', waterwayEntry: 'Roman arch' }
  const presets = JSON.stringify([
    null, { name: 'Invalid', data: { patch: { waterwaySource: 'Hidden' } } },
    { name: 'Too much', data: { patch: { ...patch, resortEnabled: false } } },
    { name: 'Aqueduct', data: { patch } }, { name: 'Entrance', data: { patch: { waterwayEntry: 'Open air' } } },
  ])
  const rows = [null, { name: 'Gate' }, { name: 'Odd', route: { source: 'Moat', entry: 'Match', destination: 'Gorge' } },
    { name: 'Gate', route: { source: 'Hidden', entry: 'Steel floodgate', destination: 'Gorge' } }]
  const both = waterwayLayouts(store({ [waterway]: JSON.stringify(rows), [styles]: presets }))
  assert.deepEqual(both.map(item => item.name), ['Gate · Gorge', 'Aqueduct · Preset', 'Entrance · Preset'])
  assert.deepEqual(both.slice(1).map(item => item.data(defaults)), [patch, { waterwayEntry: 'Open air' }])
  assert.equal(waterwayLayouts(store({ [waterway]: 'corrupt', [styles]: presets })).length, 2)
  assert.deepEqual(waterwayLayouts(() => { throw Error('storage is blocked') }), [])
})

const dials = (data, display = new SpectraDisplay()) => {
  display.recall(data.display)
  return display.values
}
const metersOf = saved => meterLayouts(store({ [meters]: JSON.stringify({ saved }) }))

test('each panel of an old Meters layout opens its view with dials in range', () => {
  const found = metersOf({
    Desk: { visible: ['Levels', 'RMS values', 'Goniometer', 'LU values', 'Unknown'], span: 71, luSpan: 40, hold: 9, seconds: 45,
      zoom: 2.33, fade: 4, brightness: 86 },
    Tape: { visible: ['History'], span: 'wide', seconds: 100, luSpan: 40 },
    Bare: {},
    All: { visible: ['Levels', 'Minimal', 'History', 'RMS values', 'Goniometer', 'Loudness', 'LU values'] },
  })
  assert.deepEqual(found.map(item => [item.name, item.data.view]), [
    ['Desk · Levels, RMS values', 'Levels'], ['Desk · Goniometer', 'Stereo field'], ['Desk · LU values', 'Loudness'],
    ['Tape · History', 'Level history'],
    ['Bare · Levels', 'Levels'], ['Bare · Goniometer', 'Stereo field'], ['Bare · LU values', 'Loudness'],
    ['All · Levels, Minimal, RMS values', 'Levels'], ['All · History', 'Level history'], ['All · Goniometer', 'Stereo field'],
    ['All · Loudness, LU values', 'Loudness'],
  ])
  for (const { data } of found) assert.ok(Object.hasOwn(views, data.view))
  const [levels, stereo, loudness, history] = found.map(item => dials(item.data))
  assert.deepEqual([levels.levels, levels.peaks, levels.light], [72, 5, 100])
  assert.deepEqual([stereo.zoom, stereo.trail], [2.3, 1.5])
  assert.deepEqual([loudness.levels, loudness.duration], [42, 45])
  assert.deepEqual([history.range, history.history], [60, 12])
  // The View menu stays with the same layout. The loudness range keeps out of the history.
  assert.deepEqual([loudness.range, loudness.history, loudness.zoom], [72, 12, 2.3])
})

test('Meters bars which showed loudness open Loudness with its own range', () => {
  const [bars, minimal] = [['Levels'], ['Minimal']].map(visible =>
    metersOf({ Mix: { visible, dynamics: 'Loudness', span: 72, luSpan: 36 } }))
  for (const found of [bars, minimal]) {
    assert.deepEqual(found.map(item => item.data.view), ['Loudness'])
    assert.equal(dials(found[0].data).levels, 36)
  }
  const mixed = metersOf({ Mix: { visible: ['Levels', 'RMS values', 'Loudness'], dynamics: 'Loudness' } })
  assert.deepEqual(mixed.map(item => item.name), ['Mix · Levels, Loudness', 'Mix · RMS values'])
})

test('a Meters layout sets the same dials whatever was open before', () => {
  const [near, plain] = metersOf({ Near: { visible: ['Goniometer'], zoom: 4, fade: 1.2, brightness: 100 }, Plain: { visible: ['Goniometer'] } })
  const display = new SpectraDisplay()
  assert.equal(dials(near.data, display).zoom, 4)
  const { zoom, trail, light } = dials(plain.data, display)
  assert.deepEqual([zoom, trail, light], [1, .45, 100])
  // Only the goniometer had a brightness, up to its old limit.
  const [levels, stereo] = metersOf({ Odd: { visible: ['Levels', 'Goniometer'], brightness: 500, span: 500, fade: -1 } }).map(item => dials(item.data))
  assert.deepEqual([levels.light, stereo.light, stereo.range, stereo.trail], [100, 116, 108, .05])
})

test('damaged Meters data hides only itself', () => {
  const good = { visible: ['Levels'] }
  const odd = '{"saved":{"Good":{"visible":["Levels"]},"Bad":{"visible":[{"toString":null},7,null,["Levels"]]},"Null":null}}'
  assert.deepEqual(meterLayouts(store({ [meters]: odd })).map(item => item.name),
    ['Good · Levels', ...['Bad', 'Null'].flatMap(name => ['Levels', 'Goniometer', 'LU values'].map(panel => name + ' · ' + panel))])
  // Names the old library refused as well.
  assert.deepEqual(metersOf({ '': good, '  ': good, ['x'.repeat(49)]: good, Studio: good, 'K-14': good }), [])
  for (const raw of ['corrupt', '[]', 'null', '{"saved":7}', '{"saved":[1]}'])
    assert.doesNotThrow(() => meterLayouts(store({ [meters]: raw })), raw)
})

test('the list is absent without old layouts and can recall one twice', () => {
  const picked = []
  assert.equal(typeof olderPicker('Meters', '', [], () => {}), 'symbol')
  const { values } = olderPicker('Meters', '', [{ name: 'A', data: 1 }, { name: 'B', data: 2 }], data => picked.push(data))
  const change = values.find(value => typeof value === 'function')
  for (let i = 0; i < 2; i++) {
    const currentTarget = { selectedIndex: 2 }
    change({ currentTarget })
    assert.equal(currentTarget.selectedIndex, 0)
  }
  change({ currentTarget: { selectedIndex: 0 } })
  assert.deepEqual(picked, [2, 2])
})

const pick = (panel, index) => {
  const search = part => {
    if (Array.isArray(part)) return part.map(search).find(Boolean)
    if (!part?.strings) return undefined
    return part.strings.join('').includes('class="older"') ? part : search(part.values)
  }
  const list = search(panel.render())
  if (list) list.values.find(value => typeof value === 'function')({ currentTarget: { selectedIndex: index } })
  return !!list
}

test('Spectrascope and Upstream River offer the layouts and apply them', t => {
  t.after(() => { delete globalThis.olderFiles; delete globalThis.olderWrites })
  globalThis.olderWrites = []
  assert.equal(pick(new SpectraScope(), 1), false)
  globalThis.olderFiles = {
    [meters]: JSON.stringify({ saved: { Desk: { visible: ['Goniometer', 'History'], zoom: 3 } } }),
    [waterway]: JSON.stringify([{ name: 'Baths', route: { source: 'Aqueduct', entry: 'Roman arch', destination: 'Riveria' } }]),
  }
  const scope = new SpectraScope()
  let told = 0
  scope.addEventListener('spectra-change', () => told++)
  assert.equal(pick(scope, 1), true)
  assert.deepEqual([scope.configuration.view, scope.configuration.display.zoom], ['Stereo field', 3])
  // The update that draws the new view reports it. Run it without a page.
  assert.equal(told, 0)
  scope.sync = scope.paint = () => {}
  scope.updated(new Map([['view', 'Waterfall']]))
  assert.equal(told, 1)
  // The same view has no such update, and new scene settings must not hide its dials.
  const seen = []
  scope.requestUpdate = key => seen.push(key)
  pick(scope, 1)
  assert.deepEqual([told, seen], [2, ['display']])

  const river = new UpstreamRiver(), sent = []
  river.settings = defaults
  river.tune = patch => sent.push(patch)
  assert.equal(pick(river, 1), true)
  assert.deepEqual([sent[0].waterwaySource, sent[0].waterwayEntry, sent[0].resortEnabled], ['Aqueduct', 'Roman arch', true])
  assert.deepEqual(globalThis.olderWrites, [], 'older layouts stay as they are')
})
