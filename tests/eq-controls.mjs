import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Use the actual editor and plot, with a local element registry and no audio device.
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { Equalizer } from './src/ui/equalizer'
    export { channelIds } from './src/sim/insert-design'
    export { eqCurve, movingFields } from './src/sim/equalizer'
    export { displayValue } from './src/ui/parameter-help'
    export { controls, preset } from './src/sim/settings'
    export { applyPatch, finitePatch } from './src/sim/recipe'
    export { sceneJSON, restoreScene, readAppPatch } from './src/sim/config'
    export { CameraRig } from './src/sim/camera'
    export { Simulation } from './src/sim/dynamics'
    export { readShare, shareURL } from './src/sim/share'
    export { Crossfader } from './src/sim/crossfader'
    export const Plot = customElements.get('eq-plot')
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
  const moved = { Range: -9, Threshold: -30, Attack: 20, Release: 80, Spectral: 1 }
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
    assert.deepEqual(read(0), { Range: 0, Threshold: .1, Attack: 50, Release: 50, Spectral: 0 }, id + ' resets')
    assert.deepEqual(read(1), moved, id + ' leaves the other curve')
    panel.exchange(true)
    assert.deepEqual(read(0), moved, id + ' swaps')
  }
})

test('the movement dials lead to the dial that wakes them', () => {
  const { panel, at } = editor('Master')
  panel.lane = 0
  panel.selected = 2
  assert.equal(panel.gate(at('CThreshold')).focus, at('CRange'))
  assert.equal(panel.gate(at('CSpectral')).focus, at('CRange'))
  assert.equal(panel.gate(at('CRange')).focus, at('CType'))
  assert.equal(panel.gate(at('CGain')).focus, at('CType'))
  assert.equal(m.displayValue(at('CThreshold'), .1), 'Auto')
  assert.match(m.displayValue(at('CThreshold'), -30), /^.30(\.0)? ?dB/)
})

test('Match writes one curve for every destination, within its dials', () => {
  for (const id of destinations.filter(id => id !== 'Input')) {
    const { panel, saved, at } = editor(id)
    const before = { ...saved }
    panel.chooseLane = lane => { panel.lane = lane }
    panel.match()
    assert.deepEqual(saved, before, id + ' does nothing before it has listened')
    panel.comparison = { ready: true, session: { match: () => ({ audioEqEngine: 5, audioEqMode: 0, audioEqCHz: 900, audioEqCGain: 40, audioEqCQ: 1.2 }) } }
    panel.match()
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
