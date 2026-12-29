import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function mount(page, width) {
  await page.evaluate(width => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'beamz', standalone: true, id: 'test-beamz', playing: false })
    view.style.cssText = `display:block;position:fixed;top:0;left:0;width:${width}px;max-height:100dvh;overflow:auto;z-index:500`
    view.base = view.settings = { ...defaults }
    updateWindowStyle(view.style, view.settings)
    view.elapsed = 0
    view.reads = 0
    view.readTime = () => { view.reads++; return view.elapsed }
    view.events = []
    for (const name of ['tune', 'map-lfo', 'pin-setting'])
      view.addEventListener(name, ({ detail }) => {
        view.events.push([name, detail])
        if (name === 'tune') view.settings = view.base = applyPatch(view.base, detail)
      })
    document.body.append(view)
  }, width)
  const view = page.locator('#test-beamz')
  const app = view.locator('beamz-studio')
  const stage = app.locator('beam-stage')
  await stage.locator('.sun').filter({ hasText: 'Sun' }).waitFor()
  const button = name => app.getByRole('button', { name, exact: true })
  const preset = app.getByLabel('Lighting preset', { exact: true })
  const scan = async name => {
    await view.evaluate(el => { el.style.maxHeight = 'none'; el.scrollTop = 0 })
    const result = await app.evaluate(el => {
      const bounds = el.getBoundingClientRect()
      const issues = []
      function collect(root) {
        for (const n of root.querySelectorAll('*')) {
          if (n.shadowRoot) collect(n.shadowRoot)
          if (n instanceof HTMLElement && n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 2 && !n.matches('input,select,svg,option,optgroup')) {
            issues.push([n.localName, n.className, n.clientWidth, n.scrollWidth])
          }
        }
      }
      collect(el.shadowRoot)
      return { size: [bounds.width, bounds.height], issues }
    })
    assert.deepEqual(result.issues, [], name)
    console.log('Beamz', name, result.size)
    await app.screenshot({ path: `.cache/beam-${name}.png` })
    await view.evaluate(el => { el.style.maxHeight = '100dvh' })
    return result
  }
  return { view, app, stage, button, preset, scan }
}

export async function checkBeam(page, browser, bundle) {
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { view, app, stage, preset, button, scan } = await mount(page, 900)
  const tab = name => app.getByRole('tab', { name, exact: true })
  const slider = name => app.getByRole('slider', { name, exact: true })
  const pad = stage.locator('.target')
  const edits = () => view.evaluate(el => el.events.splice(0))
  const image = () => stage.locator('canvas').evaluate(el => el.toDataURL())
  const fields = () => view.evaluate(el => [el.base.keyAzimuth, el.base.keyTilt, el.base.keyPower])
  const reads = () => view.evaluate(el => el.reads)
  const idle = async () => {
    await page.waitForTimeout(160)
    const before = await reads()
    await page.waitForTimeout(245)
    assert.equal(await reads(), before)
  }
  try {
    await scan('normal')
    const dry = await image()
    assert.match(await stage.locator('.moon').textContent(), /Hidden/)
    assert.equal(await app.getByRole('button', { name: 'Apply' }).count(), 0)
    assert.equal(await app.locator('flow-slider').count(), 18)
    await idle()
    assert.deepEqual(await edits(), [])
    assert.equal(await slider('Moon beams').count(), 0)
    for (const lamp of ['Fill', 'Rim', 'Key']) {
      const marker = stage.getByRole('button', { name: 'Select ' + lamp, exact: true })
      if (lamp === 'Rim') await marker.press('Space')
      else await marker.click()
      assert.equal(await marker.getAttribute('aria-pressed'), 'true')
      const powered = await view.evaluate((el, key) => el.base[key] > 0, lamp.toLowerCase() + 'Power')
      assert.equal(await marker.evaluate(el => el.hasAttribute('data-lit')), powered)
      assert.equal(await button(lamp + ' light').locator('i').evaluate(el => el.hasAttribute('data-lit')), powered)
      assert.equal(await button(lamp + ' light').getAttribute('aria-pressed'), 'true')
      assert.deepEqual(await edits(), [])
    }
    await button('Map LFO · Key dimmer').click()
    await button('LFO A · Key dimmer').click()
    await checkSidechain(button('Sidechain · Key dimmer'), 'keyPower')
    await button('Map LFO · Key dimmer').click()
    await button('Pin Key dimmer').click()
    assert.deepEqual(await edits(), [
      ['map-lfo', { key: 'keyPower', bit: 1 }],
      ['pin-setting', 'keyPower'],
    ])
    await button('Unpin Key dimmer').click()
    assert.deepEqual(await edits(), [['pin-setting', 'keyPower']])
    const wheel = app.locator('beam-color .wheel')
    const filter = () => view.evaluate(el => [el.base.keyHue, el.base.keyColor])
    const original = await filter()
    const circle = await wheel.boundingBox()
    await page.mouse.move(circle.x + circle.width * .9, circle.y + circle.height * .5)
    await page.mouse.down()
    const [hue,saturation] = await filter()
    assert.ok(Math.abs(hue - 90) < 1 && Math.abs(saturation - .8) < .02)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await filter(), original)
    await wheel.press('Shift+ArrowRight')
    await wheel.press('Home')
    assert.deepEqual(await filter(), [original[0] + 10, 0])
    assert.ok((await edits()).every(([type, patch]) => type === 'tune' &&
      Object.keys(patch).every(key => key === 'keyHue' || key === 'keyColor')))
    assert.equal(await image(), dry)
    const before = await fields()
    const box = await pad.boundingBox()
    assert.ok(box.width > 80 && box.height > 58)
    const move = (x, y) => page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 8 })
    await move(.3, .4)
    await page.mouse.down()
    await move(.9, .9)
    const aimed = await fields()
    assert.notEqual(aimed[0], before[0])
    assert.notEqual(aimed[1], before[1])
    assert.equal(aimed[2], 0)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await fields(), before)
    await pad.press('Home')
    const center = await fields()
    await pad.press('Shift+ArrowDown')
    assert.ok((await fields())[1] < center[1])
    assert.ok((await edits()).every(([type, patch]) => type === 'tune' &&
      Object.keys(patch).every(key => key === 'keyAzimuth' || key === 'keyTilt')))
    await view.evaluate(el => {
      el.settings = el.base = { ...el.base, moon: 5, moonLight: 3, moonPhase: 0, moonX: -27, moonY: 22 }
    })
    await view.evaluate(el => { el.settings = el.base = { ...el.base, lip: .54 } })
    assert.notEqual(await image(), dry)
    await view.evaluate(el => { el.settings = el.base = { ...el.base, lip: window.model.defaults.lip } })
    assert.match(await stage.locator('.moon').textContent(), /×/)
    await preset.selectOption('Glacier')
    assert.equal((await edits()).length, 1)
    assert.equal(await button('Rim light').getAttribute('aria-pressed'), 'true')
    assert.ok(!/Off| 0×/.test(await stage.locator('.rim').textContent()))
    assert.equal(await button('Rim light').locator('i[data-lit]').count(), 1)
    await scan('glacier')
    await stage.getByRole('button', { name: 'Select Key' }).click()
    await stage.getByRole('button', { name: 'Select Rim' }).press('Enter')
    assert.equal(await button('Rim light').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await edits(), [])
    await preset.selectOption('Night swim')
    await scan('night')
    await preset.selectOption('Service light')
    await tab('Circuit').click()
    await app.getByLabel('Circuit preset', { exact: true }).selectOption('Last ballast')
    const events = await edits()
    assert.equal(events.length, 3)
    assert.ok(events.every(([type]) => type === 'tune'))
    assert.deepEqual(await view.evaluate(el => [el.base.tubeFailures, el.base.moon, el.base.moonShafts]), [.84, 5, 0])
    await scan('circuit')
    await tab('Air & water').click()
    await scan('mist')
    await view.evaluate(el => { el.settings = el.base = { ...el.base, orreryEnabled: true } })
    assert.equal(await stage.locator('b').first().innerText(), 'MEAN SHEET')
    await view.evaluate(el => { el.playing = true })
    await page.waitForTimeout(150)
    const visible = await reads()
    await page.waitForTimeout(270)
    assert.ok(await reads() > visible)
    await view.evaluate(el => { el.style.display = 'none' })
    await idle()
    await view.evaluate(el => { el.style.display = 'block'; el.playing = false })
    await idle()
    const paths = await app.evaluate(async el => {
      const keys = window.model.instruments.beamz.keys
      const missed = []
      for (const key of keys) {
        const revealed = await el.reveal(key)
        if (!revealed || el.shadowRoot.activeElement?.param !== key) missed.push(key)
      }
      return { count: keys.length, missed }
    })
    assert.equal(paths.count, 72)
    assert.deepEqual(paths.missed, [])
    assert.deepEqual(await edits(), [])
    await tab('Fixtures').click()
    await view.evaluate(el => {
      el.settings = el.base = { ...el.base, orreryEnabled: false, moonPhase: 180 }
    })
    await view.evaluate(el => { el.scrollTop = 0 })
    await stage.locator('.moon').filter({ hasText: 'New moon' }).waitFor()
    // The monitor owns its video canvas and must release it when hidden
    // by removal. Reuse the real lens and final VP matrix for aiming.
    await view.evaluate(el => {
      el.rig = new window.model.CameraRig()
      el.rig.update(1, 45, 0, el.settings)
      el.monitorCount = 0
      el.watchVideo = canvas => {
        el.monitorCount++
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#234871'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        return () => { el.monitorCount-- }
      }
    })
    await stage.getByLabel('Scene output').waitFor()
    await stage.getByRole('button', { name: 'Select Key' }).click()
    assert.equal(await view.evaluate(el => el.monitorCount), 1)
    assert.deepEqual(await edits(), [])
    await pad.click({ position: { x: 9, y: 70 } })
    assert.deepEqual(await edits(), [], 'a letterbox click moved a lamp')
    await pad.press('Home')
    const facing = await fields()
    await view.evaluate(el => { el.rig.rotate(198, 0); el.rig.update(1, 45, 0, el.settings) })
    await pad.click({ position: { x: 205, y: 80 } })
    assert.notDeepEqual(await fields(), facing)
    assert.ok((await edits()).every(([type, patch]) => type === 'tune' &&
      Object.keys(patch).every(key => key === 'keyAzimuth' || key === 'keyTilt')))
    await view.evaluate(el => { el.watchVideo = undefined })
    await stage.getByLabel('Front elevation of mean water surface').waitFor()
    assert.equal(await view.evaluate(el => el.monitorCount), 0)
    const timing = await view.evaluate(async el => {
      const stage = el.shadowRoot.querySelector('beamz-studio').shadowRoot.querySelector('beam-stage')
      const begin = performance.now(), n = 40
      for (let i = 0; i < n; i++) {
        stage.settings = { ...el.settings, keyPower: 4 + i }
        await stage.updateComplete
      }
      stage.settings = el.settings
      await stage.updateComplete
      return (performance.now() - begin) / n
    })
    console.log('Beamz reveal paths', paths.count, 'mean redraw ms', timing)
    for (const w of [620, 390, 240]) {
      await view.evaluate((el, width) => { el.style.width = `${width}px` }, w)
      await scan(`narrow-${w}`)
    }
  } finally {
    await view.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true })
  const errors = []
  phone.on('pageerror', e => errors.push(e.message))
  try {
    await phone.setContent('')
    await phone.addScriptTag({ content: bundle })
    const { view, app, stage, preset, scan } = await mount(phone, 374)
    await preset.selectOption('Blue hour')
    const target = stage.locator('.target')
    assert.equal(await stage.locator('canvas').evaluate(c => c.width / c.height), 16 / 9)
    await target.scrollIntoViewIfNeeded()
    const box = await target.boundingBox()
    assert.ok(box.width >= 70 && box.height >= 50)
    await phone.touchscreen.tap(box.x + box.width * .25, box.y + box.height * .8)
    assert.equal(await view.evaluate(el => el.base.keyPower), 36)
    assert.notEqual(await view.evaluate(el => el.base.keyAzimuth), -91)
    await stage.getByRole('button', { name: 'Select Fill' }).tap()
    assert.equal(await stage.getByRole('button', { name: 'Select Fill' }).getAttribute('aria-pressed'), 'true')
    await scan('phone')
    await app.getByRole('tab', { name: 'Circuit' }).tap()
    await scan('phone-circuit')
    await app.getByRole('tab', { name: 'Air & water' }).tap()
    await scan('phone-air')
    assert.deepEqual(errors, [])
  } finally {
    await phone.close()
  }
}
