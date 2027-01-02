import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/ui/stereo-meter'
    import './examples/mixer/waterfallmusic/twin-meter'
  ` },
  bundle: true, write: false, plugins: [litStyles],
})

function page(t) {
  const { window } = new JSDOM('<!doctype html><body>', { runScripts: 'outside-only', pretendToBeVisual: true })
  t.after(() => window.close())
  window.eval(outputFiles[0].text)
  return window
}

test('stereo bars keep moving under a held peak without touching the peak display', async t => {
  const window = page(t)
  let now = 100, sample, show
  window.performance.now = () => now
  window.setInterval = fn => { sample = fn; return 1 }
  window.clearInterval = () => { sample = undefined }
  window.IntersectionObserver = class {
    constructor(report) { this.report = report }
    observe(target) {
      show = on => this.report([{ target, isIntersecting: on, intersectionRatio: +on }])
    }
    unobserve() {}
  }
  const meter = window.document.createElement('stereo-meter')
  const signal = [1, .5]
  meter.reader = () => signal
  meter.label = meter.bus = 'Master'
  window.document.body.append(meter)
  await meter.updateComplete
  const db = meter.shadowRoot.querySelector('.db')
  const reading = () => [...meter.shadowRoot.querySelectorAll('.rail')].map(el => el.getAttribute('aria-valuetext'))
  show(true)
  sample()
  assert.deepEqual(reading(), ['0.0 dBFS', '-6.0 dBFS'])
  assert.ok(db.classList.contains('hot'))
  let toggles = 0
  const toggle = meter.toggleAttribute.bind(meter)
  meter.toggleAttribute = (...args) => { toggles++; return toggle(...args) }
  signal.fill(0)
  now += 500
  sample()
  assert.deepEqual(reading(), ['-19.0 dBFS', '-25.0 dBFS'])
  assert.equal(db.textContent, '0.0')
  assert.equal(toggles, 0)
  show(false)
  assert.equal(sample, undefined)
  assert.ok(!meter.hasAttribute('data-active'))
  show(true)
  now += 33
  sample()
  assert.ok(meter.hasAttribute('data-active'))
  now += 500
  sample()
  assert.equal(db.textContent, '-10.5')
  assert.ok(!db.classList.contains('hot'))
  now += 3000
  sample()
  assert.deepEqual(reading(), ['Silent', 'Silent'])
  assert.equal(db.textContent, '−∞')
  assert.ok(!meter.hasAttribute('data-active'))
  signal[0] = .001001
  now += 33
  sample()
  assert.deepEqual(reading(), ['-60.0 dBFS', 'Silent'])
  meter.reader = undefined
  await meter.updateComplete
  assert.deepEqual(reading(), ['Silent', 'Silent'])
})

test('a paused bank waits for a reader and shares one clock through hide, reveal and resume', async t => {
  const window = page(t)
  const { document } = window
  const visible = new Map(), timers = new Map()
  let timer = 0
  window.IntersectionObserver = class {
    constructor(report) { this.report = report }
    observe(target) {
      visible.set(target, on => this.report([{ target, isIntersecting: on, intersectionRatio: +on }]))
    }
    unobserve(target) { visible.delete(target) }
  }
  window.setInterval = (read, delay) => {
    assert.equal(delay, 33)
    timers.set(++timer, read)
    return timer
  }
  window.clearInterval = id => timers.delete(id)
  const sample = () => {
    assert.equal(timers.size, 1)
    for (const read of timers.values()) read()
  }
  const meters = Array.from({ length: 32 }, (_, i) => {
    const meter = document.createElement('stereo-meter')
    meter.label = 'Channel ' + i
    meter.setAttribute('vertical', '')
    return meter
  })
  document.body.append(...meters)
  const settle = () => Promise.all(meters.map(meter => meter.updateComplete))
  await settle()
  assert.equal(visible.size, 0)
  assert.equal(timers.size, 0)
  const mutations = new window.MutationObserver(() => {})
  for (const meter of meters)
    mutations.observe(meter.shadowRoot, { attributes: true, subtree: true })
  let reads = 0
  const reader = () => { reads++; return [0, 0] }
  for (const meter of meters) meter.reader = reader
  await settle()
  assert.equal(visible.size, 32)
  for (const show of visible.values()) show(true)
  sample()
  assert.equal(reads, 32)
  assert.equal(mutations.takeRecords().length, 0, 'already silent on first read')
  for (const meter of meters.slice(16)) visible.get(meter)(false)
  sample()
  assert.equal(reads, 48)
  for (const meter of meters) meter.reader = undefined
  await settle()
  assert.equal(timers.size, 0)
  for (const meter of meters) meter.reader = reader
  await settle()
  sample()
  assert.equal(reads, 64)
  for (const show of visible.values()) show(true)
  sample()
  assert.equal(reads, 96)
  for (const meter of meters) meter.remove()
  assert.equal(timers.size, 0)
  assert.equal(visible.size, 0)
  mutations.disconnect()
})

test('the transport meter follows both sides of a reused reading through fader edits', async t => {
  const { document } = page(t)
  const meter = document.createElement('twin-meter')
  const signal = [.25, .75]
  meter.levels = signal
  document.body.append(meter)
  await meter.updateComplete
  const bars = () => [...meter.shadowRoot.querySelectorAll('.stream')].map(el => el.style.transform)
  assert.deepEqual(bars(), ['scaleX(0.250)', 'scaleX(0.750)'])
  const render = t.mock.method(meter, 'render')
  const written = []
  const observer = new document.defaultView.MutationObserver(rows => written.push(...rows))
  for (const bar of meter.shadowRoot.querySelectorAll('.stream'))
    observer.observe(bar, { attributes: true, attributeFilter: ['style'] })
  for (const level of [.6, .4]) {
    if (level === .6) meter.limit = level
    else meter.setAttribute('limit', String(level))
    await 0
    const open = [...meter.shadowRoot.querySelectorAll('.open')].map(el => el.style.transform)
    assert.deepEqual(open, [`scaleX(${level})`, `scaleX(${level})`])
  }
  assert.equal(render.mock.callCount(), 0)
  assert.equal(written.length + observer.takeRecords().length, 0)
  observer.disconnect()
  meter.limit = .8
  signal[1] = 2
  meter.levels = signal
  await meter.updateComplete
  assert.deepEqual(bars(), ['scaleX(0.250)', 'scaleX(1.000)'])
  signal[0] = 0
  meter.levels = signal
  await 0
  assert.deepEqual(bars(), ['scaleX(0.000)', 'scaleX(1.000)'])
})
