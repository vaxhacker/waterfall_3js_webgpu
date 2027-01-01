import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Use the actual editor and plot, with a local element registry and no audio device.
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { Equalizer } from './packages/waterfall-core/src/ui/equalizer'
    export { channelIds } from './packages/waterfall-core/src/sim/insert-design'
    export { eqCurve, movingFields } from './packages/waterfall-core/src/sim/equalizer'
    export { displayValue } from './packages/waterfall-core/src/ui/parameter-help'
    export { controls, preset } from './packages/waterfall-core/src/sim/settings'
    export { applyPatch, finitePatch } from './packages/waterfall-core/src/sim/recipe'
    export { sceneJSON, restoreScene, readAppPatch } from './packages/waterfall-core/src/sim/config'
    export { CameraRig } from './packages/waterfall-core/src/sim/camera'
    export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
    export { readShare, shareURL } from './packages/waterfall-core/src/sim/share'
    export { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
    export const Plot = customElements.get('eq-plot')
    export const Compare = customElements.get('channel-compare')
    export const Shape = customElements.get('filter-shape')
    export { filterChoices } from './packages/waterfall-core/src/sim/equalizer'
  ` },
  banner: { js: `
    const customElements = new Map()
    customElements.define = customElements.set
    const window = new EventTarget(), matchMedia = () => ({ matches: false }), HTMLInputElement = class {}
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.css': 'empty', '.bin': 'empty', '.webp': 'empty', '.svg': 'text', '.wgsl': 'empty' },
})
const code = Buffer.from(`${outputFiles[0].text}\n//# sourceURL=eq-controls.mjs`).toString('base64')
const m = await import(`data:text/javascript;base64,${code}`)
const destinations = [...m.channelIds, 'Master', 'Input']
const position = hz => 4 + 92 * Math.log10(hz / 20) / 3

function editor(id) {
  const panel = new m.Equalizer()
  if (id === 'Input') panel.bus = 'chain'
  else panel.track = id
  const { at, presets } = panel.book
  const saved = { ...presets[0].patch, [at('Mode')]: 1 }
  panel.settings = panel.authored = saved
  panel.tune = patch => Object.assign(saved, patch)
  const label = { firstElementChild: {}, style: { setProperty() {} }, classList: { toggle() {} } }
  const plot = Object.assign(new m.Plot(), {
    studio: true, editPoints: panel.editPoints, renderRoot: { querySelector: () => label },
  })
  plot.addEventListener('edit-point', event => panel.edit(event))
  return { panel, saved, plot, label, at }
}

test('EQ graph arrows and Alt-drag use the destination range and step on both curves', () => {
  for (const id of destinations) for (const lane of [0, 1]) {
    const { panel, saved, plot, at } = editor(id)
    panel.lane = lane
    const key = at(lane ? 'SideCQ' : 'CQ')
    const hz = at(lane ? 'SideCHz' : 'CHz')
    const [min, max, step] = [.05, 20, .01]
    assert.deepEqual(m.controls[key].slice(1, 4), [min, max, step], key)
    // An automated frequency is visible while the saved one stays untouched.
    panel.settings = { ...saved, [hz]: 1234 }
    const original = saved[hz]
    Object.assign(plot, panel.currentPlot())
    const press = key => plot.nudge({ key, shiftKey: true, altKey: true, stopPropagation() {}, preventDefault() {} }, 2)
    press('ArrowUp')
    assert.equal(saved[key], 1 + step, key)
    const surface = Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 500 }),
      setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {},
    })
    const drag = (type, y) => plot.drag({
      type, currentTarget: surface, pointerId: 1, button: 0, isPrimary: true, altKey: true,
      clientX: 10 * position(1234), clientY: y,
    })
    drag('pointerdown', 250)
    drag('pointermove', -250)
    assert.equal(saved[key], max, key)
    drag('pointermove', 750)
    assert.equal(saved[key], min, key)
    // A rack can reuse the same graph on a different strip during capture.
    plot.willUpdate(new Map([['dials', plot.dials]]))
    drag('pointermove', -250)
    assert.equal(saved[key], min, key)
    press('ArrowDown')
    assert.equal(saved[key], min, key)
    saved[key] = max
    press('ArrowUp')
    assert.equal(saved[key], max, key)
    assert.equal(saved[hz], original, hz)
    saved[key] = 1.2345
    press('ArrowRight')
    assert.equal(saved[hz], original + 1, hz)
    assert.equal(saved[key], 1.2345, key)
  }
})

test('EQ presets, copy and swap respect every destination and keep exact in-range values', () => {
  for (const id of destinations) {
    const { panel, saved, at } = editor(id)
    for (const { patch } of panel.book.presets) for (const [key, value] of Object.entries(patch)) {
      const [, min, max] = m.controls[key]
      assert.ok(value >= min && value <= max, key)
    }
    const a = at('CQ'), b = at('SideCQ')
    const [, min, max] = m.controls[a]
    for (const lane of [0, 1]) for (const swap of [true, false]) for (const q of [.05, .15, .2, 1.2345, 12, 12.05, 16, 20]) {
      panel.lane = lane
      saved[a] = .977
      saved[b] = q
      panel.exchange(swap)
      assert.equal(saved[a], swap || lane ? Math.min(max, Math.max(min, q)) : .977, a)
      assert.equal(saved[b], swap || !lane ? .977 : q, b)
    }
  }
})

test('a band keeps its movement when its curve is copied, linked or reset', () => {
  const moved = { Range: -9, Threshold: -30, Attack: 20, Release: 80, Spectral: 1, Firm: 1 }
  for (const id of destinations) {
    const { panel, saved, at } = editor(id)
    if (id === 'Input') {
      assert.deepEqual(panel.fields, ['Hz', 'Gain', 'Q', 'Type', 'On'], 'the detector has no moving bands')
      continue
    }
    assert.deepEqual(panel.fields.slice(5), m.movingFields)
    const read = lane => Object.fromEntries(m.movingFields.map(name => [name, saved[at((lane ? 'SideC' : 'C') + name)]]))
    for (const [name, value] of Object.entries(moved)) saved[at('C' + name)] = value
    panel.lane = 0
    panel.exchange(false)
    assert.deepEqual(read(1), moved, id + ' copies')
    panel.selected = 2
    Object.defineProperty(panel, 'renderRoot', { value: { querySelector: () => null } })
    panel.resetBand(1)
    assert.deepEqual(read(0), { Range: 0, Threshold: .1, Attack: 50, Release: 50, Spectral: 0, Firm: 0 }, id + ' resets')
    assert.deepEqual(read(1), moved, id + ' leaves the other curve')
    panel.exchange(true)
    assert.deepEqual(read(0), moved, id + ' swaps')
  }
})

test('the movement dials lead to the dial that wakes them', () => {
  const { panel, saved, at } = editor('Master')
  panel.lane = 0
  panel.selected = 2
  assert.equal(panel.gate(at('CThreshold')).focus, at('CRange'))
  assert.equal(panel.gate(at('CSpectral')).focus, at('CRange'))
  assert.equal(panel.gate(at('CRange')).focus, at('CType'))
  assert.equal(panel.gate(at('CGain')).focus, at('CType'))
  // A notch, a band-pass or a cut has no Range to open them. Another shape comes first.
  for (const [shape, [label, type]] of m.filterChoices.entries()) {
    saved[at('CType')] = shape
    const moves = ['peaking', 'lowshelf', 'highshelf'].includes(type)
    for (const name of m.movingFields)
      assert.equal(panel.gate(at('C' + name)).focus, at(moves && name !== 'Range' ? 'CRange' : 'CType'), label + ' ' + name)
  }
  saved[at('CType')] = 0
  assert.equal(m.displayValue(at('CThreshold'), .1), 'Auto')
  assert.match(m.displayValue(at('CThreshold'), -30), /^.30(\.0)? ?dB/)
})

test('jumping to a hidden EQ knee lands quietly on its prerequisite', () => {
  const { panel, saved, at } = editor('Master')
  panel.lane = 0
  panel.selected = 2
  saved[at('CType')] = m.filterChoices.findIndex(([, type]) => type === 'peaking')
  saved[at('CRange')] = -6
  saved[at('CThreshold')] = .1
  saved[at('CSpectral')] = 0
  assert.deepEqual(panel.gate(at('CFirm')), { focus: at('CThreshold') })
  saved[at('CSpectral')] = 1
  assert.deepEqual(panel.gate(at('CFirm')), { focus: at('CSpectral') })
})

test('a comparison ends with its channel and offers a match only after it has listened', t => {
  // Both channels hold a steady hiss, and the second one has a little less on top.
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const open = new Set()
  const scope = slope => ({ open() {
    const reader = {
      read(bins) { for (let i = 0; i < bins.length; i++) bins[i] = .6 - slope * i / bins.length; return true },
      close: () => open.delete(reader),
    }
    open.add(reader)
    return reader
  } })
  const scopes = { b: scope(.1) }
  const part = Object.assign(new m.Compare(), {
    peers: [{ id: 'a', name: 'Bass' }, { id: 'b', name: 'Drums' }], own: 'a', engine: 5, scope: scope(0), scopeOf: id => scopes[id],
  })
  const clashes = [], matches = []
  part.addEventListener('clash-change', ({ detail }) => clashes.push(detail))
  part.addEventListener('match-tone', ({ detail }) => matches.push(detail))
  assert.deepEqual(part.others.map(({ id }) => id), ['b'], 'the channel itself is not on the list')
  part.match()
  assert.deepEqual([clashes, matches, open.size], [[], [], 0], 'nothing without another channel')
  part.peer = 'b'
  part.match()
  assert.deepEqual([part.ready, matches.length], [false, 0], 'it has to listen first')
  assert.ok(clashes.at(-1).length, 'both hiss in the same range')
  for (let i = 0; i < 50; i++) { now += 100; part.listen() }
  assert.equal(part.ready, true)
  part.disabled = true
  part.match()
  assert.equal(matches.length, 0)
  part.disabled = false
  part.match()
  assert.equal(matches[0].audioEqEngine, 5)
  // The other channel leaves the desk, then this one is replaced.
  part.peers = [part.peers[0]]
  part.listen()
  assert.deepEqual([clashes.at(-1), open.size, part.ready], [[], 0, false])
  part.peers = [{ id: 'a', name: 'Bass' }, { id: 'b', name: 'Drums' }]
  part.listen()
  assert.equal(open.size, 3)
  part.hasUpdated = true
  part.willUpdate(new Map([['own', 'a']]))
  assert.deepEqual([part.peer, clashes.at(-1), open.size], [undefined, [], 0])
})

test('another shape keeps its slope, or takes the nearest one it has', () => {
  // The templates carry what the two menus offer: [shape, slope] of every number a song can hold.
  const names = m.filterChoices.map(([label, , pairs]) => [label.split(' · ')[0], 12 * pairs])
  const part = new m.Shape()
  part.label = 'Band 3'
  for (const [value, [kind, slope]] of names.entries()) {
    part.value = value
    const options = part.render().values.find(entry => Array.isArray(entry) && entry[0]?.thumbnail)
    assert.equal(options.find(({ id }) => id === String(value))?.label, kind, value + ' is in its own list')
    for (const { id, label } of options) {
      const [other, near] = names[id], offered = names.filter(([name]) => name === other).map(([, db]) => db)
      assert.equal(label, other)
      const best = Math.min(...offered.map(db => Math.abs(Math.log2(db / slope))))
      assert.equal(Math.abs(Math.log2(near / slope)), best, kind + ' ' + slope + ' to ' + label)
    }
  }
})

test('Match writes one curve for every destination, within its dials', () => {
  for (const id of destinations.filter(id => id !== 'Input')) {
    const { panel, saved, at } = editor(id)
    panel.chooseLane = lane => { panel.lane = lane }
    const detail = { audioEqEngine: 5, audioEqMode: 0, audioEqCHz: 900, audioEqCGain: 40, audioEqCQ: 1.2 }
    panel.match({ detail })
    assert.equal(saved[at('Engine')], 5)
    assert.equal(saved[at('CHz')], 900)
    assert.equal(saved[at('CGain')], m.controls[at('CGain')][2], id + ' stays on the dial')
  }
})

test('EQ edits and older strip Body Q values survive scene files, links and A/B slots', async () => {
  const old = {}, edits = {}, expected = {}
  for (const [i, id] of destinations.entries()) {
    const { panel, saved, at } = editor(id)
    const key = at('CQ')
    const q = [.15, 16, 12.05, 1.2345][i % 4]
    old[key] = saved[at('SideCQ')] = q
    panel.lane = 1
    panel.exchange(false)
    edits[key] = saved[key]
    expected[key] = q
  }
  assert.deepEqual(edits, expected)
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const check = state => {
    for (const [key, value] of Object.entries(expected)) assert.equal(state[key], value, key)
  }
  for (const patch of [old, edits]) {
    const settings = m.applyPatch(m.preset(0), m.finitePatch(patch))
    const text = m.sceneJSON(settings, rig, sim, 0)
    check(m.restoreScene(text, rig, sim).settings)
    const url = await m.shareURL(text, 'https://example.org/')
    check(m.restoreScene(await m.readShare(new URL(url).hash), rig, sim).settings)
    const mix = new m.Crossfader({ index: 0, settings }).serialize()
    check(m.Crossfader.restore(mix).slot('A').settings)
    for (const key of Object.keys(patch)) assert.equal(settings[key], patch[key], key)
  }
})

test('EQ recovery rejects malformed values, other controls and values beyond the full dial range', () => {
  const check = (key, value) => m.readAppPatch({ [key]: value }, new Set([key]))
  for (const value of [.04999, 20.001, NaN, Infinity, null, '0.15'])
    assert.throws(() => check('audioMixFieldMidQ', value), /audioMixFieldMidQ .*0\.05 to 20/)
  assert.throws(() => check('audioEqCQ', .04), /audioEqCQ .*0\.05 to 20/)
  assert.throws(() => check('audioTapeAMid', 24.01), /audioTapeAMid .*-24 to 24/)
})

test('a moving EQ keeps its resting curve while the zoom and the live beads follow movement', () => {
  const { panel, saved, plot, at } = editor('Falls')
  saved[at('Engine')] = 1
  const rest = panel.currentPlot()
  Object.assign(plot, rest, { mastering: true, selected: 2 })
  for (const [field, value] of Object.entries({ Range: -20, Attack: 77, Release: 63, Threshold: -30, Spectral: 1, Firm: 1 })) {
    saved[at('C' + field)] = value
    assert.equal(panel.currentPlot(), rest, field)
  }
  plot.reach = panel.reach(rest.points)
  assert.equal(plot.reach, 20)
  plot.render()
  const beads = rest.points.map(() => ({ hidden: true, style: {} }))
  let reads = 0
  plot.renderRoot.querySelectorAll = () => { reads++; return beads }
  const moves = new Map()
  plot.scope = { moves }
  plot.showMoves()
  assert.equal(reads, 0)
  moves.set('C', [-10, -20, -30])
  plot.showMoves()
  assert.equal(beads[2].style.top, '68%')
  assert.equal(beads[2].hidden, false)
  plot.zoomDb = 12
  plot.render()
  plot.showMoves()
  assert.equal(beads[2].style.top, '86%')
  moves.clear()
  plot.showMoves()
  assert.equal(beads[2].hidden, true)
  assert.equal(reads, 1)
})

test('split EQ preserves exact samples across drags, duplicate centers and edits to either curve', () => {
  const { panel, saved, plot, at } = editor('Master')
  Object.assign(plot, { mastering: true, selected: 2, zoomDb: 12 })
  for (const lane of [0, 1]) {
    panel.lane = lane
    const here = lane ? 'SideC' : 'C', there = lane ? 'C' : 'SideC'
    Object.assign(saved, { [at('Engine')]: 1, [at(here + 'Type')]: 0, [at(there + 'Type')]: 3,
      [at(there + 'Hz')]: 1007, [at(there + 'Q')]: 16 })
    const before = panel.currentPlot()
    saved[at(here + 'Gain')] = lane ? -5 : 4
    const after = panel.currentPlot()
    assert.notEqual(after.curve, before.curve)
    assert.equal(after.other, before.other)
    for (const [key, value] of [[here + 'Hz', 1007], [here + 'Hz', 1008], [there + 'Hz', 1074],
      ['Trim', -2.6], ['Width', 42], ['Engine', 0], [here + 'Type', 23]]) {
      saved[at(key)] = value
      const preview = panel.currentPlot()
      const { other, frequencies } = preview
      assert.equal(frequencies.length, 737)
      assert.ok(frequencies.includes(saved[at(here + 'Hz')]))
      assert.deepEqual(other, m.eqCurve('audio', saved, frequencies, 48000, 1 - lane), key)
      Object.assign(plot, preview)
      const line = other.map((db, i) => position(frequencies[i]).toFixed(2) + ',' +
        (50 - Math.max(-12, Math.min(12, db)) * (43.2 / 12)).toFixed(2)).join(' ')
      assert.ok(plot.render().values.includes(line), key + ' redraws the other curve on the same axis')
    }
  }
})

test('EQ cursor combines dry and trimmed audio in amplitude on every engine', () => {
  const { panel, plot, label, saved, at } = editor('Master')
  // A flat, half-wet path combines two coherent signals before the dB conversion.
  for (const engine of [0, 1, 2, 3, 4]) for (const trim of [-6, 6]) {
    Object.assign(saved, { [at('Engine')]: engine, [at('Trim')]: trim, [at('Mix')]: 50 })
    Object.assign(plot, panel.currentPlot())
    plot.inspect(position(997))
    const want = 20 * Math.log10(.5 + .5 * 10 ** (trim / 20))
    assert.equal(label.firstElementChild.textContent, `997 Hz · B5 · ${want > 0 ? '+' : ''}${want.toFixed(1)} dB`, String(engine))
  }
})

test('EQ cursor evaluates the printed Hz beside a narrow notch and follows the monitored lane', () => {
  for (const id of ['Master', 'Input']) {
    const { panel, plot, label, saved, at } = editor(id)
    saved[at('CHz')] = 1000
    saved[at('CQ')] = 16
    saved[at('CType')] = 3
    Object.assign(plot, panel.currentPlot())
    const inspect = hz => {
      plot.inspect(position(hz))
      return label.firstElementChild.textContent
    }
    for (const [i, gain] of ['-17.9', '-20.4', '-23.9', '-29.9', '≤-120.0', '-29.9', '-23.9'].entries()) {
      const hz = 996 + i
      assert.equal(inspect(hz + .4), `${hz} Hz · B5 · ${gain} dB`, id)
    }
    panel.lane = 1
    panel.sampleRate = 32000
    saved[at('Mix')] = 63
    saved[at('Trim')] = -3
    saved[at('SideCType')] = 3
    saved[at('SideCHz')] = 1007
    saved[at('SideCQ')] = 16
    for (const solo of [undefined, { lane: 1 }, { lane: 1, band: 2 }]) {
      panel.monitor = solo
      Object.assign(plot, panel.currentPlot())
      const [gain] = m.eqCurve(panel.bus, saved, [997], 32000, 1, solo)
      assert.equal(inspect(997), `997 Hz · B5 · ${gain.toFixed(1)} dB`, id)
    }
  }
})
