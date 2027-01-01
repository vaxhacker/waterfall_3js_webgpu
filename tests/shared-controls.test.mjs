import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './src/ui/spectra-scope'
      export const SpectraScope = elements.get('spectra-scope')
      import './src/ui/eq-plot'
      export const EqPlot = elements.get('eq-plot')
      export { toneCurve } from './src/sim/equalizer'
      export { observeSize } from './src/ui/observe-size'
      export { videoPreview } from './src/ui/video-preview'
      export { tabIndexFor } from './src/ui/tab-keys'
      export { channelStatus, outputPath } from './src/ui/channel-status'
      export { peakDb, VisibleMeter } from './src/ui/visible-meter'
      export { amplitudeDb } from './src/audio/meter-session'
      export { busGain } from './src/sim/mixer'
      export { GestureAxis } from './src/ui/gesture-axis'
      export { controls, defaults } from './src/sim/settings'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'empty', '.webp': 'empty', '.css': 'empty' },
  banner: { js: `
    const elements = new Map(), customElements = { define: (name, element) => elements.set(name, element) }
    const matchMedia = () => ({ matches: false })
  ` },
})
const {
  observeSize, videoPreview, tabIndexFor, channelStatus, outputPath, GestureAxis, controls, defaults,
  EqPlot, SpectraScope, toneCurve, peakDb, VisibleMeter, amplitudeDb, busGain,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('EQ inspection keeps deep finite gain distinct from the curve floor and silence', () => {
  const hz = 16000
  const cursor = 4 + 92 * Math.log10(hz / 20) / 3
  const label = {}
  const node = { firstElementChild: label, style: { setProperty() {} }, classList: { toggle() {} } }
  function gain(db) {
    const plot = {
      responseAt(at) { assert.equal(at, hz); return db },
      renderRoot: { querySelector: () => node },
    }
    EqPlot.prototype.inspect.call(plot, cursor)
    assert.match(label.textContent, /^16000 Hz · /)
    return label.textContent.split(' · ').at(-1)
  }
  const low = { type: 'lowpass', hz: 80, q: Math.SQRT1_2, gain: 0 }
  const [cut] = toneCurve([low], [hz], 48000)
  assert.ok(cut < -90 && cut > -120)
  assert.equal(gain(cut), cut.toFixed(1) + ' dB')
  const [floor] = toneCurve([low, low], [hz], 48000)
  assert.equal(floor, -120)
  assert.equal(gain(floor), '≤-120.0 dB')
  assert.equal(gain(-Infinity), '−∞ dB')
  assert.equal(gain(-.004), '0.0 dB')
  assert.equal(gain(1.1), '+1.1 dB')
  assert.equal(gain(NaN), '— dB')
})

test('EQ plot arrows step from the saved hundredths across Classic and Tideglass', () => {
  const plot = new EqPlot()
  let gain
  plot.addEventListener('edit-point', event => { gain = event.detail.gain })
  function nudge(start, key, shiftKey = false) {
    gain = undefined
    plot.points = [{ type: 'peaking', hz: 1000, q: 1, gain: start }]
    plot.nudge({ key, shiftKey, preventDefault() {}, stopPropagation() {} }, 0)
    return gain
  }
  for (const mastering of [false, true]) {
    plot.mastering = mastering
    assert.equal(nudge(.04, 'ArrowUp', true), mastering ? .08 : .14)
    assert.equal(plot.span, mastering ? 3 : 18)
    assert.equal(nudge(-.04, 'ArrowDown', true), mastering ? -.08 : -.14)
    assert.equal(nudge(23.96, 'ArrowDown'), 22.96)
    assert.equal(plot.span, 24)
    assert.equal(nudge(23.99, 'ArrowUp', true), 24)
    assert.equal(nudge(-23.99, 'ArrowDown', true), -24)
    assert.equal(nudge(.04, 'ArrowLeft'), .04)
    assert.equal(nudge(.04, 'Home'), 0)
  }
})

test('a second editor can take an axis before or during a drag', () => {
  const axis = new GestureAxis(12)
  assert.equal(axis.move(12, 22), 22)
  assert.equal(axis.cancel(22), 22)
  assert.equal(axis.move(14, 22), 14)
  assert.equal(axis.cancel(14), 22)
  assert.equal(axis.cancel(30), 30)
  assert.equal(axis.move(15, 30), 15)
  assert.equal(axis.cancel(15), 30)
})

function windowHost() {
  return {
    isConnected: true,
    hasUpdated: false,
    addController(controller) { this.controller = controller },
    renderRoot: { target: null, querySelector() { return this.target } },
    render(target) {
      this.renderRoot.target = target
      this.controller.hostUpdated()
      this.hasUpdated = true
    },
    connect(connected) {
      this.isConnected = connected
      if (connected) this.controller.hostConnected()
      else this.controller.hostDisconnected()
    },
  }
}

test('a preview follows its canvas and feed, including cache detach and reattach without a render', () => {
  const host = windowHost(), log = []
  const feed = id => canvas => {
    log.push(`start ${id}${canvas}`)
    return () => log.push(`stop ${id}${canvas}`)
  }
  host.watchVideo = feed('A')
  videoPreview(host)
  host.connect(true)
  host.render(null)
  host.render(1)
  host.render(1)
  host.render(2)
  host.watchVideo = feed('B')
  host.render(2)
  host.connect(false)
  host.render(3)
  host.connect(true)
  host.watchVideo = undefined
  host.render(3)
  host.connect(false)
  assert.deepEqual(log, ['start A1', 'stop A1', 'start A2', 'stop A2', 'start B2', 'stop B2', 'start B3', 'stop B3'])
})

test('a size observer follows one face, including replacement and a cached return', () => {
  const host = windowHost(), seen = new Set()
  const previous = globalThis.ResizeObserver
  globalThis.ResizeObserver = class {
    observe(target) { seen.add(target) }
    disconnect() { seen.clear() }
  }
  try {
    observeSize(host, () => {}, 'article')
    host.connect(true)
    assert.equal(seen.size, 0)
    host.render('one')
    assert.deepEqual([...seen], ['one'])
    host.render('two')
    assert.deepEqual([...seen], ['two'])
    host.connect(false)
    assert.equal(seen.size, 0)
    host.connect(true)
    assert.deepEqual([...seen], ['two'])
    host.render(null)
    assert.equal(seen.size, 0)
  } finally {
    if (previous) globalThis.ResizeObserver = previous
    else delete globalThis.ResizeObserver
  }
})

test('tabs wrap, keep modifier shortcuts free and only move vertically in a row layout', () => {
  assert.equal(tabIndexFor({ key: 'ArrowLeft' }, 0, 4), 3)
  assert.equal(tabIndexFor({ key: 'ArrowRight' }, 3, 4), 0)
  assert.equal(tabIndexFor({ key: 'Home' }, 3, 4), 0)
  assert.equal(tabIndexFor({ key: 'End' }, 0, 4), 3)
  assert.equal(tabIndexFor({ key: 'ArrowDown' }, 1, 7), undefined)
  assert.equal(tabIndexFor({ key: 'ArrowUp' }, 1, 7, 3), 5)
  assert.equal(tabIndexFor({ key: 'Home' }, 0, 0), undefined)
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey'])
    assert.equal(tabIndexFor({ key: 'ArrowLeft', [modifier]: true }, 2, 4), undefined)
})

test('a mixer fader mutes at its bottom while the desk meter clips only the reading', () => {
  for (const key of ['audioMixChoirDry', 'audioMixChoirTapeA', 'audioMixChoirTapeB', 'audioTapeALevel', 'audioTapeBLevel'])
    assert.deepEqual(controls[key].slice(1), [-60, 6, .1, 'dB'], key)
  assert.equal(busGain(-60), 0)
  assert.equal(busGain(-20), .1)
  assert.equal(busGain(0), 1)
  for (const db of [-59.9, -20, 0, 6]) {
    const signal = busGain(db)
    assert.ok(Math.abs(peakDb(signal) - db) < 1e-9, db)
    assert.ok(Math.abs(amplitudeDb(signal) - db) < 1e-9, db)
  }
  assert.equal(amplitudeDb(0), -Infinity)
  assert.equal(amplitudeDb(10), 20)
  assert.equal(peakDb(10), 6)
  for (const value of [0, .0001, NaN, Infinity]) assert.equal(peakDb(value), -60)
})

test('a strip reports the first silent stage but distinguishes dry mute from muted sends', () => {
  const s = { ...defaults, audioLevel: 1, audioMixChoirMute: 1, audioMixChoirDry: -60, audioMixChoirTapeA: -60, audioMixChoirTapeB: -60 }
  assert.equal(channelStatus(s, false, 'Choir'), 'Audio off or paused')
  assert.equal(channelStatus(s, true, 'Choir', 'No source'), 'Choir muted')
  s.audioMixChoirMute = 0
  assert.equal(channelStatus(s, true, 'Choir', 'No source'), 'No source')
  assert.equal(channelStatus(s, true, 'Choir'), 'Dry and sends off')
  s.audioMixChoirTapeB = -12
  assert.equal(channelStatus(s, true, 'Choir'), '')
  assert.deepEqual(outputPath(s, 'Choir'), { blocked: '', via: 'B', path: 'Dry off · via B' })
  s.audioMixChoirDry = 0
  assert.equal(channelStatus(s, true, 'Choir'), '')
})

test('dry and wet paths follow their own gates, including a soloed return without a send', () => {
  for (const bus of ['Rings', 'Synth', 'Crickets', 'Field']) {
    const path = (patch = {}) => outputPath({
      ...defaults, ['audioMix' + bus + 'Dry']: 0,
      ['audioMix' + bus + 'TapeA']: -60, ['audioMix' + bus + 'TapeB']: -12,
      audioTapeALevel: 0, audioTapeBLevel: 0, audioTapeAMute: 0, audioTapeBMute: 0,
      audioTapeASolo: 0, audioTapeBSolo: 0, ...patch,
    }, bus)
    const wet = { ['audioMix' + bus + 'Dry']: -60 }
    assert.equal(path({ audioTapeASolo: 1 }).blocked, 'Return soloed · A send off')
    assert.equal(path({ audioTapeBSolo: 1 }).blocked, '')
    assert.equal(path({ ...wet, audioTapeBMute: 1 }).blocked, 'Return B off')
    assert.equal(path({ ...wet, audioTapeBLevel: -60 }).blocked, 'Return B off')
    assert.equal(path({ ...wet, audioTapeBLevel: -59.9 }).path, 'Dry off · via B')
    assert.equal(path({ ...wet, ['audioMix' + bus + 'TapeB']: -60 }).blocked, 'Dry and sends off')
    assert.equal(path({ ...wet, ['audioMix' + bus + 'TapeA']: -9 }).path, 'Dry off · via A+B')
    assert.equal(path({ audioTapeBMute: 1 }).blocked, '')
  }
})

test('visible readouts share a cadence and leave independently on hide or disconnect', () => {
  const timers = new Map()
  let observe
  const page = Object.assign(new EventTarget(), { hidden: false })
  const globals = {
    window: {
      setInterval(tick, ms) { timers.set(tick, ms); return tick },
      clearInterval(tick) { timers.delete(tick) },
    },
    document: page,
    ShadowRoot: class {},
    IntersectionObserver: class {
      constructor(callback) { observe = callback }
      observe() {}
      unobserve() {}
    },
  }
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  const meters = []
  function readout(ms) {
    const host = {
      isConnected: true, paints: 0,
      getRootNode: () => page, closest: () => null,
      addController(meter) { meters.push(meter) },
      requestUpdate() { this.paints++ },
    }
    const meter = VisibleMeter.shared(host, ms, () => true)
    meter.hostConnected()
    observe([{ target: host, isIntersecting: true, intersectionRatio: 1 }])
    return host
  }
  try {
    Object.assign(globalThis, globals)
    const a = readout(40), b = readout(40), c = readout(33)
    assert.deepEqual([...timers.values()], [40, 33])
    const tick = timers.keys().next().value
    tick()
    assert.deepEqual([a.paints, b.paints, c.paints], [1, 1, 0])
    meters[0].hostDisconnected()
    tick()
    assert.deepEqual([a.paints, b.paints], [1, 2])
    page.hidden = true
    page.dispatchEvent(new Event('visibilitychange'))
    assert.equal(timers.size, 0)
    tick()
    assert.equal(b.paints, 2)
    page.hidden = false
    page.dispatchEvent(new Event('visibilitychange'))
    assert.deepEqual([...timers.values()], [40, 33])
    for (const meter of meters) meter.hostDisconnected()
    assert.equal(timers.size, 0)
  } finally {
    for (const meter of meters) meter.hostDisconnected()
    for (const key of Object.keys(globals)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key])
      else delete globalThis[key]
    }
  }
})

test('covered EQ traces slow down without replacing the reader or changing a frozen trace', () => {
  const frames = new Set(), timers = new Map()
  const globals = {
    document: { hidden: false },
    requestAnimationFrame(cb) { frames.add(cb); return cb },
    cancelAnimationFrame(cb) { frames.delete(cb) },
    window: { setTimeout(cb, ms) { timers.set(cb, ms); return cb } },
    clearTimeout(cb) { timers.delete(cb) },
  }
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  try {
    const plot = new EqPlot()
    Object.assign(globalThis, globals)
    let opens = 0, closes = 0, paints = 0
    Object.defineProperty(plot, 'isConnected', { value: true })
    Object.assign(plot, {
      studio: true, fft: true,
      scope: { open() { opens++; return { read: () => false, close() { closes++ } } } },
      clear() { paints++ },
    })
    plot.coverage(true, 1)
    assert.equal(frames.size, 1)
    plot.coverage(true, .32)
    assert.equal(frames.size, 0)
    assert.deepEqual([...timers.values()], [80])
    plot.coverage(true, .05)
    assert.deepEqual([...timers.values()], [200])
    const last = paints
    plot.coverage(true, .04)
    assert.equal(paints, last)
    plot.coverage(true, 1)
    assert.equal(frames.size, 1)
    assert.equal(timers.size, 0)
    assert.deepEqual([opens, closes], [1, 0])
    plot.frozen = true
    plot.coverage(true, .1)
    plot.coverage(false, 0)
    assert.equal(paints, last + 1)
    assert.equal(frames.size + timers.size, 0)
    assert.deepEqual([opens, closes], [1, 1])
  } finally {
    for (const key of Object.keys(globals)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key])
      else delete globalThis[key]
    }
  }
})

test('SPECTRASCOPE and its projection share a clock and retire independently on failure or hide', () => {
  const timers = new Map()
  const globals = {
    document: { hidden: false, createElement() { return {} } },
    ResizeObserver: class {},
    ImageData: class { data = new Uint8ClampedArray(4) },
    window: {
      setInterval(tick, ms) { timers.set(tick, ms); return tick },
      clearInterval(tick) { timers.delete(tick) },
    },
  }
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  const views = []
  try {
    Object.assign(globalThis, globals)
    const counts = [0, 0]
    for (const i of [0, 1]) {
      const scope = new SpectraScope()
      views.push(scope)
      Object.defineProperty(scope, 'isConnected', { value: true })
      Object.assign(scope, { visible: true, playing: true, audible: true, paint() {},
        audio: { state: 'running', scopeTap() { counts[i]++ } } })
      if (i) scope.setAttribute('projection', '')
      scope.sync()
    }
    assert.deepEqual([...timers.values()], [50])
    assert.deepEqual(counts, [1, 1])
    const once = () => { for (const tick of [...timers.keys()]) tick() }
    once()
    assert.deepEqual(counts, [2, 2])
    for (const view of views) view.reduced.matches = true
    once()
    assert.deepEqual([...timers.values()], [250])
    assert.deepEqual(counts, [3, 3])
    const log = console.error
    try {
      console.error = () => {}
      views[0].stopAnalysis(Error('blocked FFT'))
    } finally { console.error = log }
    views[0].sync()
    once()
    assert.deepEqual(counts, [3, 4])
    views[1].visible = false
    views[1].sync()
    assert.equal(timers.size, 0)
  } finally {
    for (const view of views) view.stop()
    for (const key of Object.keys(globals)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key])
      else delete globalThis[key]
    }
  }
})
