import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function mount(page, width = 900) {
  await page.evaluate(width => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'forecast', sceneName: 'Above the Rapids', standalone: true, id: 'test-weather', playing: false })
    view.style.cssText = `display:block;position:fixed;top:0;left:0;width:${width}px;max-height:100dvh;overflow:auto;z-index:500`
    view.theme = name => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.base = view.settings = { ...defaults, gravity: 9.81, leafFall: 0, fire: true, boltRate: 7, lightning: 0 }
    view.elapsed = 2.6
    view.reads = 0
    view.readTime = () => { view.reads++; return view.elapsed }
    view.events = []
    for (const name of ['tune', 'map-lfo', 'pin-setting', 'toggle-audio', 'get-audio'])
      view.addEventListener(name, ({ detail }) => {
        view.events.push([name, detail])
        if (name === 'tune') view.settings = view.base = applyPatch(view.base, detail)
      })
    document.body.append(view)
  }, width)
  const view = page.locator('#test-weather')
  const app = view.locator('local-forecast')
  const screen = app.locator('forecast-screen')
  const combo = name => app.getByRole('combobox', { name, exact: true })
  const slider = name => app.getByRole('slider', { name, exact: true })
  const button = name => app.getByRole('button', { name, exact: true })
  const preset = combo('Weather preset'), mode = combo('Weather')
  await screen.locator('time').filter({ hasText: '00:02' }).waitFor()
  return { view, app, screen, slider, button, preset, mode }
}

export async function checkForecast(page, browser, bundle) {
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { view, app, screen, slider, button, preset, mode } = await mount(page)
  const writes = () => view.evaluate(el => el.events.length)
  const read = key => view.evaluate((el, key) => el.base[key], key)
  const status = () => screen.locator('.weather strong').innerText()
  const timeline = app.locator('forecast-timeline')
  const offset = timeline.getByRole('slider', { name: 'Storm position' })
  const repeat = button('Repeat storm')
  const readings = () => screen.evaluate(el => el.shadowRoot.textContent)
  const symbol = () => screen.locator('.symbol').evaluate(el => el.outerHTML)
  const meter = key => screen.locator('dl div').filter({ hasText: key }).locator('dd').innerText()
  const inactive = () => app.locator('[data-idle]').count()
  const idle = async () => {
    await page.waitForTimeout(100)
    const count = await view.evaluate(el => el.reads)
    await page.waitForTimeout(120)
    assert.equal(await view.evaluate(el => el.reads), count)
  }
  try {
    assert.equal(await writes(), 0)
    assert.equal(await status(), 'Clear')
    assert.equal(await meter('Clouds'), '0%')
    assert.equal(await inactive(), 6)
    assert.equal(await screen.locator('canvas').count(), 0, 'scene stays in the main renderer')
    assert.equal(await screen.locator('.title div').innerText(), 'Above the Rapids')
    assert.equal(await offset.count(), 1)
    await page.mouse.move(0, 0)
    const dials = app.locator('.durations flow-slider')
    for (let i = 0; i < 4; i++) {
      await dials.nth(i).getByRole('slider').focus()
      assert.deepEqual(await timeline.locator('.interval').evaluateAll(nodes => nodes.map(n => +getComputedStyle(n).opacity > 0)),
        [0, 1, 2, 3].map(j => j === i))
    }
    const specs = await view.evaluate(() => [...window.model.instruments.forecast.keys, 'airTemp'])
    assert.deepEqual(await app.locator('flow-slider').evaluateAll(nodes => nodes.map(n => n.param).sort()),
      specs.filter(k => !['weather','weatherCycle','stormPhase'].includes(k)).sort())
    for (const key of specs)
      assert.ok(await view.evaluate((el, key) => window.model.revealSetting(el, key), key), key)
    assert.equal(await writes(), 0)
    await button('Map LFO · Intensity').click()
    await button('LFO A · Intensity').click()
    await checkSidechain(button('Sidechain · Intensity'), 'rain')
    await button('Map LFO · Intensity').click()
    await button('Pin Weather').click()
    assert.deepEqual(await view.evaluate(el => el.events), [
      ['map-lfo', { key: 'rain', bit: 1 }], ['pin-setting', 'weather'],
    ])
    assert.equal(await mode.inputValue(), 'Clear')
    await slider('Lightning').press('End')
    const patterns = await preset.locator('optgroup[label="Weather cycles"] option').allTextContents()
    const items = await preset.locator('optgroup:not([label="Weather cycles"]) option').allTextContents()
    assert.ok(patterns.includes('Sunshower') && patterns.includes('Squall line'))
    assert.ok(patterns.length >= 10)
    assert.ok(items.length >= 14)
    const controls = () => app.locator('flow-slider').evaluateAll(nodes => nodes.map(n => {
      const { x, y } = n.getBoundingClientRect()
      return [x, y]
    }))
    const initial = await controls()
    const frames = new Set()
    for (const name of items) {
      const before = await writes()
      await preset.selectOption({ label: name })
      assert.equal(await writes(), before + 1)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await screen.locator('.place').innerText(), name.split(' · ')[0])
      assert.equal(await mode.inputValue(), await read('weather'))
      assert.equal(await read('lightning'), 0)
      assert.equal(await read('fire'), true)
      assert.equal(await read('boltRate'), 7)
      assert.deepEqual(await controls(), initial, name)
      frames.add(await readings())
    }
    assert.equal(frames.size, items.length)
    await preset.selectOption({ label: 'Miamist · Cloudburst' })
    assert.equal(await status(), 'Rain')
    assert.equal(await meter('Drift'), '→ 4.60 m/s')
    assert.equal(await meter('Fall'), '12.18 m/s')
    assert.equal(await meter('Pool hits'), '204.7/s')
    assert.equal(await inactive(), 2)
    const rain = await meter('Pool hits')
    const clouds = slider('Storm clouds')
    const overcast = await symbol()
    assert.equal(await meter('Clouds'), '89%')
    await clouds.press('Home')
    assert.equal(await meter('Clouds'), '0%')
    assert.notEqual(await symbol(), overcast)
    assert.equal(await meter('Pool hits'), rain)
    await clouds.press('End')
    assert.equal(await meter('Clouds'), '93%')
    const intensity = slider('Intensity')
    const box = await intensity.boundingBox()
    const start = await writes()
    await page.mouse.move(box.x + box.width * .85, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * .3, box.y + box.height / 2, { steps: 5 })
    assert.ok(await writes() >= start + 3)
    assert.ok(await meter('Pool hits') !== rain, 'precipitation responds before release')
    await page.mouse.up()
    assert.equal(await preset.inputValue(), '')
    await intensity.press('Home')
    assert.equal(await status(), 'Dry')
    assert.equal(await inactive(), 5)
    assert.equal(await meter('Pool hits'), '0/s')
    await intensity.press('End')
    await mode.selectOption('Snow')
    assert.equal(await inactive(), 0)
    await slider('Air temp.').press('End')
    assert.equal(await read('airTemp'), 35)
    const snow = await symbol()
    await slider('Snow fluffiness').press('Home')
    assert.ok(await symbol() !== snow)
    assert.equal(await meter('Pool hits'), '35/s')
    await mode.selectOption('Blizzard')
    assert.equal(await meter('Pool hits'), '78.4/s')
    assert.equal(await meter('Drift'), '→ 10.60 m/s')
    await mode.selectOption('Hail')
    assert.equal(await status(), 'Hail')
    assert.equal(await meter('Pool hits'), '238/s')
    const hail = await meter('Wind now')
    await slider('Gust strength').press('Home')
    await slider('Crosswind').press('Home')
    assert.equal(await meter('Wind now'), '← 4.00 m/s')
    assert.ok(await meter('Wind now') !== hail)
    await view.evaluate(el => { el.settings = { ...el.base, wind: 2.1, rain: 16 } })
    assert.equal(await meter('Wind now'), '→ 2.10 m/s')
    assert.equal(await slider('Crosswind').inputValue(), '-4')
    assert.equal(await intensity.inputValue(), '100')
    await view.evaluate(el => { el.settings = el.base })
    await idle()
    const still = await screen.locator('time').innerText()
    const tick = await view.evaluate(el => { el.playing = true; el.elapsed = 7.2; return el.reads })
    await page.waitForFunction(n => document.getElementById('test-weather').reads > n + 1, tick)
    assert.ok(await screen.locator('time').innerText() !== still)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await idle()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await view.evaluate(el => { el.style.display = 'none' })
    await idle()
    // Well into a scene, the fixed offset of Squall line would land in
    // its dry interval. Every choice should start at its own opening.
    await view.evaluate(el => { el.style.display = 'block'; el.playing = false; el.elapsed = 7 * 86400 + 74.2 })
    for (const name of patterns) {
      const before = await writes()
      await preset.selectOption({ label: name })
      assert.equal(await writes(), before + 1, name)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await read('weatherCycle'), true)
      assert.ok(parseFloat(await meter('Pool hits')) > 0, name)
      if (name === 'Squall line') {
        assert.equal(await offset.inputValue(), '14')
        assert.equal(await meter('Clouds'), '98%')
        await offset.press('End')
        assert.equal(await meter('Pool hits'), '0/s')
        assert.equal(await preset.inputValue(), name, 'seeking keeps the chosen cycle')
      }
      assert.equal(await read('lightning'), 0)
      assert.equal(await read('fire'), true)
      assert.equal(await read('boltRate'), 7)
    }
    const snapshot = await view.evaluate(el => el.base)
    await repeat.click()
    assert.equal(await read('weatherCycle'), false)
    await repeat.click()
    assert.deepEqual(await view.evaluate(el => el.base), snapshot, 'repeat switch preserves authored controls')

    // Large clock, known 100-second period. Elapsed time is 12.5s within it.
    const setTime = t => view.evaluate((el, t) => {
      el.elapsed = t
      el.base = el.settings = {
        ...el.base, stormRise: 10, stormHold: 15, stormClear: 25, stormBreak: 50, stormPhase: 0,
      }
    }, t)
    await setTime(86412.5)
    const phase = () => timeline.locator('.phase').innerText()
    assert.match(await phase(), /^Peak .*0:13 left .*100%/)
    const peakHits = parseFloat(await meter('Pool hits'))
    assert.ok(peakHits > 0)
    assert.equal(await offset.inputValue(), '12.5')
    await offset.press('ArrowRight')
    assert.equal(await read('stormPhase'), 0.1)
    await offset.press('End')
    assert.match(await phase(), /^Break/)
    assert.equal(await meter('Pool hits'), '0/s')
    assert.equal(await meter('Clouds'), '0%')
    assert.equal(await status(), 'Dry')
    await offset.press('Home')
    assert.equal(await read('stormPhase'), 87.5)
    assert.match(await phase(), /^Building/)
    const track = await offset.boundingBox()
    const point = p => page.mouse.move(track.x + 2 + p * (track.width - 4), track.y + track.height / 2)
    await point(.75)
    await page.mouse.down()
    await point(.375)
    assert.match(await phase(), /^Clearing .*50%/)
    assert.ok(Math.abs(parseFloat(await meter('Pool hits')) - peakHits / 2) < .2)
    await page.mouse.up()
    assert.ok(Math.abs((await read('stormPhase')) - 25) < .2)
    const origin = await view.evaluate(el => el.events.at(-1))
    assert.deepEqual(Object.keys(origin[1]), ['stormPhase'])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await view.evaluate(el => { el.playing = true })
    await view.evaluate(el => { el.elapsed += 20 })
    await timeline.locator('.phase').filter({hasText: 'Break'}).waitFor({ timeout: 3000 })
    await view.evaluate(el => { el.playing = false })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await preset.selectOption({ label: 'Miamist · Cloudburst' })
    assert.equal(await read('weatherCycle'), false)
    assert.equal(await read('airTemp'), 35)
    assert.equal(await read('stormHold'), 15)
    assert.equal(await meter('Pool hits'), rain)
    await repeat.click()
    await mode.selectOption('Clear')
    assert.equal(await phase(), 'Clear · cycle idle')
    assert.equal(await read('weatherCycle'), true)
    await repeat.click()
    assert.equal(await phase(), 'Steady')
    await setTime(2.6)
    await mode.selectOption('Sideways rain')
    const failures = await view.evaluate(el => {
      const issues = []
      const root = el.shadowRoot.querySelector('local-forecast').shadowRoot
      const screen = root.querySelector('forecast-screen').shadowRoot
      for (const theme of ['Lagoon', 'Amiga Workbench', 'Windows 3.11']) {
        el.theme(theme)
        for (const w of [918, 810, 792, 740, 655, 585, 562, 500, 490, 390, 320, 270, 245]) {
          el.style.width = `${w}px`
          const timeline = root.querySelector('forecast-timeline').shadowRoot
          const items = [el, ...root.querySelectorAll('.sources,section,flow-slider,flow-select,preset-picker'),
            ...timeline.querySelectorAll('.axis, .offset, .head, .plot'),
            ...screen.querySelectorAll('.weather,h2,dd,dl div,.clock')]
          for (const item of items)
            if (item.scrollWidth > item.clientWidth + 1) issues.push([theme, w, item.param ?? item.localName, item.className, item.textContent, item.scrollWidth, item.clientWidth])
        }
      }
      return issues
    })
    assert.deepEqual(failures, [])
    await touchForecast(browser, bundle)
    console.log('Local Forecast', frames.size, 'regional readouts, scheduled storms, clock, idle, routes, gestures and 245–918 px layouts passed')
  } finally {
    await view.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}

async function touchForecast(browser, bundle) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 700 }, hasTouch: true, deviceScaleFactor: 2, isMobile: true,
  })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  try {
    page.setDefaultTimeout(5000)
    const origin = 'https://cascade.test/'
    await page.route(origin, route => route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style>',
    }))
    await page.goto(origin)
    await page.addScriptTag({ content: bundle })
    const { view, screen, preset, slider } = await mount(page, 320)
    await preset.selectOption({ label: 'Miamist · Cloudburst' })
    await view.evaluate(el => { el.scrollTop = el.scrollHeight })
    const graphic = await screen.boundingBox()
    assert.ok(graphic.y >= 0 && graphic.y + graphic.height < 360, 'live preview remains on screen')
    const track = view.getByRole('slider', { name: 'Storm position' })
    assert.equal(await screen.locator('canvas').count(), 0)
    const trackBox = await track.boundingBox()
    await page.touchscreen.tap(trackBox.x + trackBox.width / 4, trackBox.y + trackBox.height / 2)
    assert.ok(Math.abs(Number(await track.inputValue()) - 25) < 1)
    assert.equal(await view.evaluate(el => el.base.weatherCycle), false)
    const wet = slider('Wetness')
    const box = await wet.boundingBox()
    assert.ok(box.y > graphic.y + graphic.height)
    const phase = await track.inputValue()
    await page.touchscreen.tap(box.x + box.width / 4, box.y + box.height / 2)
    const value = Number(await wet.inputValue())
    assert.ok(value > 15 && value < 35)
    assert.equal(await track.inputValue(), phase)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
