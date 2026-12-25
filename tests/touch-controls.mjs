// The shared controls under real touches: what scrolls, what slides, what a
// tap does, two fingers at once, and the details with the number pad. Chrome
// emulates the screen and the fingers. This is not a test on a phone.
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const fields = ['mist', 'flow', 'fallGap', 'audioLevel', 'turbulence', 'wind', 'foam']
const page = `
  import './src/ui/finger-drag'
  import { SettingsPanel } from './src/ui/fields'
  import './src/ui/audio-fader'
  import './src/ui/strip-tone'
  import { mixerBuses, mixKey } from './src/sim/mixer'
  import { controls, defaults } from './src/sim/settings'
  import { PinController } from './src/ui/pins'
  import { html } from 'lit'
  window.controls = controls
  window.defaults = defaults
  window.heard = []
  class TouchPanel extends SettingsPanel {
    constructor() {
      super()
      new PinController(this)
      this.settings = { ...defaults, routes: {}, routeAmounts: {}, routeRanges: {} }
      this.origin = { ...this.settings, mist: 4 }
      this.addEventListener('tune', e => { window.heard.push(['tune', e.detail]); this.settings = { ...this.settings, ...e.detail } })
      this.addEventListener('map-lfo', e => {
        const { key, bit } = e.detail, { routes } = this.settings
        window.heard.push(['map-lfo', e.detail])
        this.settings = { ...this.settings, routes: { ...routes, [key]: (routes[key] ?? 0) ^ bit } }
      })
      this.addEventListener('route-amount', e => {
        const { key, bit, amount } = e.detail, { routeAmounts } = this.settings
        window.heard.push(['route-amount', e.detail])
        this.settings = { ...this.settings, routeAmounts: { ...routeAmounts, [key]: { ...routeAmounts[key], [bit]: amount } } }
      })
      this.addEventListener('setting-facts', e => e.detail({ base: this.settings, origin: this.origin }))
    }
    render() {
      const strip = mixerBuses[0]
      return html\`<style>.knobs,.faders{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;--fader-length:150px} flow-slider{margin-bottom:9px}</style>
        \${${JSON.stringify(fields)}.map(key => this.slider(key))}
        <div class="knobs">\${['audioLevel','turbulence','foam'].map(key => this.dial(key, controls[key][0]))}</div>
        <div class="faders">
          <audio-fader id="upright" mode="Dry" .strip=\${strip} .value=\${this.settings[mixKey(strip.id,'Dry')]}></audio-fader>
          <audio-fader id="other" mode="Dry" .master=\${true} .value=\${this.settings.audioLevel}></audio-fader>
          <audio-fader id="flat" horizontal mode="Dry" .strip=\${strip} .value=\${this.settings[mixKey(strip.id,'Dry')]}></audio-fader>
        </div>
        <input id="walk" type="range" min="0" max="1000" value="100" aria-label="Walk the gallery" style="display:block;width:100%;height:44px;margin:16px 0;touch-action:pan-y">
        <div id="routes">\${this.routing('flow')}</div>
        \${${JSON.stringify(fields.slice(0, 6))}.map(key => html\`<div>\${this.slider(key)}</div>\`)}\`
    }
  }
  customElements.define('touch-panel', TouchPanel)
  const box = document.querySelector('#box')
  box.append(document.createElement('touch-panel'))
`

async function open(browser, { touch, size = [390, 844] }) {
  const { outputFiles } = await build({ plugins: [litStyles], stdin: { resolveDir: process.cwd(), contents: page }, bundle: true, write: false, format: 'iife',
    loader: { '.svg': 'text', '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'binary' }, logLevel: 'error' })
  const tab = await browser.newPage({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2 })
  const errors = []
  tab.on('pageerror', error => errors.push(error.message))
  // An origin of its own gives the page a storage for the favorites.
  const origin = 'https://touch.test/'
  await tab.route(origin, route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name=viewport content="width=device-width"><style>body{margin:0;background:#12232e}#box{position:fixed;inset:300px 0 0;overflow:auto;padding:0 14px;color:#fff}</style><div id=box></div>` }))
  await tab.goto(origin)
  await tab.addScriptTag({ content: outputFiles[0].text })
  await tab.locator('touch-panel').evaluate(el => el.updateComplete)
  return { tab, errors }
}

export async function checkTouchControls(browser) {
  const { tab, errors } = await open(browser, { touch: true })
  const client = await tab.context().newCDPSession(tab)
  const send = (type, ...points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id = 0]) => ({ x, y, id })) })
  const rest = ms => tab.waitForTimeout(ms)
  const slide = async (from, ...legs) => {
    let [x, y] = from
    await send('touchStart', [x, y])
    for (const [dx, dy] of legs) for (let i = 1; i <= 10; i++) {
      x += dx / 10
      y += dy / 10
      await send('touchMove', [x, y])
      await rest(6)
    }
    await rest(40)
    return async () => { await send('touchEnd'); await rest(90) }
  }
  const drag = async (from, ...legs) => (await slide(from, ...legs))()
  const tap = async ([x, y]) => { await send('touchStart', [x, y]); await rest(30); await send('touchEnd'); await rest(120) }
  const panel = tab.locator('touch-panel')
  const value = key => panel.evaluate((el, key) => el.settings[key], key)
  const heard = () => tab.evaluate(() => window.heard.splice(0))
  const top = () => tab.locator('#box').evaluate(el => el.scrollTop)
  const spot = async (locator, across = .5, down = .5) => {
    await locator.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const { x, y, width, height } = await locator.boundingBox()
    return [x + width * across, y + height * down]
  }
  const slider = key => panel.locator('flow-slider').nth(fields.indexOf(key))
  const card = panel.locator('setting-card')

  // A swipe that begins on a slider, its name, its number or a knob scrolls.
  const knob = panel.locator('.knobs flow-slider').nth(1)
  for (const [name, target, across] of [['the slider', slider('fallGap').locator('#v'), .3], ['its name', slider('fallGap').locator('label'), .3],
    ['its number', slider('fallGap').locator('precise-value'), .5], ['a knob', knob.locator('#v'), .5], ['a flat fader', panel.locator('#flat input'), .8]]) {
    const from = await spot(target, across), before = await top()
    await drag(from, [3, -120])
    assert.ok(Math.abs(await top() - before) > 40, `A swipe up from ${name} scrolls: ${before} to ${await top()}`)
    assert.deepEqual(await heard(), [], `A swipe up from ${name} changes nothing`)
  }

  // A tap leaves every slider and knob as it is.
  for (const [name, target, across] of [['a slider', slider('flow').locator('#v'), .9], ['a slider', slider('flow').locator('#v'), .1], ['a knob', knob.locator('#v'), .9],
    ['an upright fader', panel.locator('#upright input'), .5], ['a flat fader', panel.locator('#flat input'), .1]]) {
    const at = await spot(target, across, name === 'an upright fader' ? .9 : .5), shown = await target.inputValue()
    await tap(at)
    assert.deepEqual(await heard(), [], `A tap on ${name} changes nothing`)
    assert.equal(await target.inputValue(), shown, `${name} still shows its value`)
    await rest(300)
  }

  // Sideways moves it from where it is, on the slider and beside it.
  for (const [name, target, across] of [['the slider', slider('flow').locator('#v'), .2], ['the name', slider('flow').locator('label'), .1], ['the number', slider('flow').locator('precise-value'), .5]]) {
    const at = await spot(target, across), before = await value('flow'), [, min, max] = await tab.evaluate(() => window.controls.flow)
    const way = before > (min + max) / 2 ? -1 : 1, scroll = await top()
    const done = await slide(at, [way * 80, 3])
    const reading = await tab.locator('finger-reading').evaluate(el => ({ text: el.shadowRoot.textContent.trim(), bottom: el.getBoundingClientRect().bottom, open: el.matches(':popover-open') }))
    await done()
    const share = Math.abs(await value('flow') - before) / (max - min)
    assert.ok(share > .1 && share < .3, `80 px along ${name} is a part of the range: ${share}`)
    assert.ok(reading.open && reading.text && reading.bottom < at[1] - 20, `The number shows above the finger: ${JSON.stringify(reading)}`)
    assert.equal(await tab.locator('finger-reading').count(), 0)
    assert.equal(await top(), scroll)
    assert.equal(await card.count(), 0, `A slide from ${name} opens nothing`)
    await heard()
  }
  // Further away from the row, the same way makes a smaller step.
  const steps = []
  for (const away of [0, 70, 110, 170]) {
    const at = await spot(slider('turbulence').locator('#v'), .5)
    await panel.evaluate(el => { el.settings = { ...el.settings, turbulence: window.controls.turbulence[1] } })
    const done = await slide(at, [20, 0], [0, away])
    const before = await value('turbulence')
    await send('touchMove', [at[0] + 80, at[1] + away])
    await rest(30)
    steps.push(await value('turbulence') - before)
    await done()
  }
  assert.ok(steps[0] > steps[1] && steps[1] > steps[2] && steps[2] >= steps[3], `Slower with distance: ${steps}`)
  await heard()

  // Two quick taps on a knob reset it, once.
  await panel.evaluate(el => { el.settings = { ...el.settings, turbulence: window.controls.turbulence[1] } })
  const pot = await spot(knob.locator('#v'))
  await tap(pot)
  await tap(pot)
  assert.deepEqual(await heard(), [['tune', { turbulence: await tab.evaluate(() => window.defaults.turbulence) }]])

  // Two hands on two faders. Each holds its cap.
  const caps = []
  for (const id of ['upright', 'other']) {
    const input = panel.locator(`#${id} input`)
    await spot(input)
    caps.push(await input.evaluate(el => {
      const r = el.getBoundingClientRect(), share = (el.valueAsNumber - el.min) / (el.max - el.min)
      return [r.x + r.width / 2, r.bottom - 11 - share * (r.height - 22)]
    }))
  }
  const from = await Promise.all(['upright', 'other'].map(id => panel.locator(`#${id} input`).evaluate(el => el.valueAsNumber))), still = await top()
  await send('touchStart', [...caps[0], 0])
  await send('touchStart', [...caps[0], 0], [...caps[1], 1])
  for (let i = 1; i <= 8; i++) {
    await send('touchMove', [caps[0][0], caps[0][1] + i * 6, 0], [caps[1][0], caps[1][1] + i * 3, 1])
    await rest(10)
  }
  assert.equal(await tab.locator('finger-reading').count(), 2)
  await send('touchEnd')
  await rest(80)
  const to = await Promise.all(['upright', 'other'].map(id => panel.locator(`#${id} input`).evaluate(el => el.valueAsNumber)))
  assert.ok(to[0] < from[0] && to[1] < from[1], `Both faders came down: ${from} to ${to}`)
  assert.equal(await top(), still, 'Nothing scrolls under a held cap')
  await heard()

  // Ranges without an explicit step use their native step of one. A lost
  // gesture must release the slider so the next key can move it.
  const walk = panel.locator('#walk')
  const start = await spot(walk, .2)
  const finish = await slide(start, [72, 0])
  const walked = Number(await walk.inputValue())
  assert.ok(walked > 100)
  await tab.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await tab.locator('finger-reading').count(), 0)
  await finish()
  const released = Number(await walk.inputValue())
  await walk.press('ArrowRight')
  assert.equal(Number(await walk.inputValue()), released + 1)

  // The number opens the details.
  const number = slider('mist').locator('precise-value')
  await tap(await spot(number))
  await card.waitFor()
  const name = await tab.evaluate(() => window.controls.mist[0])
  assert.equal(await card.getAttribute('aria-label'), `Details · ${name}`)
  await mkdir('.cache', { recursive: true })
  await tab.screenshot({ path: '.cache/touch-details.png' })
  const small = await card.evaluate(el => {
    const all = root => [...root.querySelectorAll('*')].flatMap(e => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])])
    return all(el.shadowRoot).filter(e => e.localName === 'button').map(e => [e.textContent.trim() || e.ariaLabel, e.offsetWidth, e.offsetHeight]).filter(([, w, h]) => w < 44 || h < 44)
  })
  assert.deepEqual(small, [], 'Every button of the details takes a finger')
  const press = async (text, exact = true) => tap(await middle(card.getByRole('button', { name: text, exact })))
  const middle = async locator => { const { x, y, width, height } = await locator.boundingBox(); return [x + width / 2, y + height / 2] }
  const [, low, high, fine] = await tab.evaluate(() => window.controls.mist)
  const shown = card.locator('output').first()
  // The scene and the default.
  await press('Scene', false)
  assert.equal(await value('mist'), low + fine * 4)
  await press('Raise', false)
  assert.ok(Math.abs(await value('mist') - low - fine * 5) < 1e-9)
  await press('Lower', false)
  await press('Default', false)
  assert.equal(await value('mist'), await tab.evaluate(() => window.defaults.mist))
  await heard()
  // A number that is not on offer stays open and says why.
  for (const digit of String(Math.ceil(high) + 1)) await press(digit)
  await press('Set')
  assert.match(await card.getByRole('alert').textContent(), /^Enter a/)
  assert.deepEqual(await heard(), [])
  for (const _ of String(Math.ceil(high) + 1)) await press('Delete the last digit')
  assert.equal(await shown.textContent(), '')
  const wanted = String(Math.round((low + high) / 2))
  for (const digit of wanted) await press(digit)
  await press('Set')
  await card.waitFor({ state: 'detached' })
  assert.deepEqual(await heard(), [['tune', { mist: Number(wanted) }]])
  assert.equal(await number.evaluate(el => el.shadowRoot.activeElement?.localName), 'button', 'The focus goes back to the number')

  // The name opens it as well. Connect a source, set its amount, take it away.
  await tap(await spot(slider('flow').locator('label'), .2))
  await card.waitFor()
  await card.evaluate(el => { el.scrollTop = 1e4 })
  await press('LFO B', false)
  assert.equal(await panel.evaluate(el => el.settings.routes.flow), 2)
  assert.equal(await slider('flow').locator('.dots i').count(), 1, 'A dot says that something is connected')
  await press('LFO B 100%', false)
  const amount = card.locator('#amt')
  await drag(await spot(amount, .8), [-70, 0])
  assert.ok(await panel.evaluate(el => el.settings.routeAmounts.flow[2]) < .9)
  await card.getByRole('button', { name: 'Close amount' }).click()
  await press('LFO B ·', false)
  assert.equal(await panel.evaluate(el => el.settings.routes.flow), 0)
  // Its pin is the pin of every window.
  await card.evaluate(el => { el.scrollTop = 0 })
  const flow = await tab.evaluate(() => window.controls.flow[0])
  await press(`Pin ${flow}`, false)
  assert.ok(await panel.evaluate(el => el.pins.includes('flow')))
  await press(`Unpin ${flow}`, false)
  assert.ok(!await panel.evaluate(el => el.pins.includes('flow')))
  await heard()
  // A press outside keeps a typed number and closes it.
  const typed = await tab.evaluate(() => Math.ceil(window.controls.flow[1]) + 1)
  for (const digit of String(typed)) await press(digit)
  await tap([200, 100])
  await card.waitFor({ state: 'detached' })
  assert.deepEqual(await heard(), [['tune', { flow: typed }]])

  // Below zero.
  const signed = await tab.evaluate(keys => keys.find(key => window.controls[key][1] <= -20), Object.keys(await tab.evaluate(() => window.controls)))
  await panel.evaluate((el, key) => {
    const one = document.createElement('precise-value')
    Object.assign(one, { id: 'signed', param: key, label: 'Signed', value: el.settings[key], text: String(el.settings[key]) })
    el.renderRoot.prepend(one)
  }, signed)
  await tap(await spot(panel.locator('#signed')))
  await card.waitFor()
  await press('1')
  await press('2')
  await press('Change the sign')
  await press('Set')
  assert.deepEqual(await heard(), [['tune', { [signed]: -12 }]])

  // Letters without a value beside them open the details too.
  await tap(await spot(panel.locator('#routes .more')))
  await card.waitFor()
  await press('Close details')
  await card.waitFor({ state: 'detached' })
  assert.deepEqual(errors, [])
  await tab.close()
  await checkMouse(browser)
}

/** With a mouse, nothing of this shows and the number is typed in place. */
async function checkMouse(browser) {
  const { tab, errors } = await open(browser, { touch: false })
  const panel = tab.locator('touch-panel'), first = panel.locator('flow-slider').first()
  assert.equal(await panel.locator('.more:visible, .dots:visible').count(), 0)
  assert.ok(await panel.locator('.map:visible').count() > 5)
  await first.locator('precise-value').click()
  assert.equal(await first.locator('precise-value input').count(), 1)
  await tab.keyboard.press('Escape')
  const box = await first.locator('#v').boundingBox()
  await tab.mouse.click(box.x + box.width * .75, box.y + box.height / 2)
  assert.equal((await tab.evaluate(() => window.heard)).length, 1, 'A click on the track still goes there')
  assert.equal(await panel.locator('setting-card').count() + await tab.locator('finger-reading').count(), 0)
  assert.deepEqual(errors, [])
  await tab.close()
}

if (process.argv[1] === import.meta.filename) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkTouchControls(browser)
    console.log('Fingers on sliders, knobs and faders, and the details with the number pad passed')
  } finally {
    await browser.close()
  }
}
