import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './packages/waterfall-core/src/ui/stereo-meter'
    import './packages/waterfall-core/music/waterfallmusic/twin-meter'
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

test('the transport meter follows both sides of a reused reading through fader edits', async t => {
  const { document } = page(t)
  const meter = document.createElement('twin-meter')
  const signal = [.25, .75]
  meter.levels = signal
  document.body.append(meter)
  await meter.updateComplete
  const bars = () => [...meter.shadowRoot.querySelectorAll('.stream')].map(el => el.style.transform)
  assert.deepEqual(bars(), ['scaleX(0.250)', 'scaleX(0.750)'])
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
