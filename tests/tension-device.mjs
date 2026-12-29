import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'
import { checkMovedLevels } from './moved-levels.mjs'
import { openWindows } from './setting-jumps.mjs'

/** Use the app shell and simulator without a running GPU. The two instruments
 * must agree on A, and only the explicit scene action may create a ring. */
export async function checkTensionScene(browser) {
  const { page, errors } = await openWindows(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const app = page.locator('window-fixture'), menu = launcher(app)
    const panel = app.locator('studio-window#tension tension-studio')
    const tap = name => panel.getByRole('button', { name, exact: true }).tap()
    const hits = () => app.evaluate(el => Array.from(el.lab.sim.rings).filter((size, i) => i % 4 === 3 && size > 0).length)
    await app.evaluate(async el => {
      if (el.explorerOpen) el.toggleExplorer()
      el.change(new CustomEvent('tune', { detail: {
        liquid: 'Water', liquidB: 'Oil', tension: 72, liquidMix: 50, mixDoseC: 0, mixDoseD: 0, mixBias: 0,
        mixSurface: 0, capillaryWaves: 1, burstPower: 1, burstWake: 1,
      } }))
      await el.updateComplete
    })
    await menu.trigger.tap()
    await menu.search.fill('water surface tension')
    await menu.dialog.locator('[data-app="tension"]').waitFor()
    assert.equal(await menu.search.getAttribute('aria-activedescendant'), 'app-tension')
    await menu.search.press('Enter')
    await panel.waitFor()
    const reading = panel.locator('.reading output')
    assert.equal(await reading.innerText(), '52 mN/m', 'the shell supplies the unblended scene')
    await tap('High 200')
    assert.equal(await app.evaluate(el => el.lab.settings.tension), 200)
    assert.equal(await reading.innerText(), '116 mN/m')
    const before = await hits()
    await tap('Release drop')
    assert.equal(await hits(), before)
    await tap('Show ripples from above')
    if (process.argv.includes('--tension')) await page.screenshot({ path: '.cache/tension/touch.png' })
    await tap('Send ripples')
    assert.equal(await hits(), before)
    await tap('Test splash')
    assert.ok(await hits() > before)
    await menu.trigger.tap()
    await menu.search.fill('Liquid Love')
    await menu.dialog.locator('[data-app="liquid"]').click()
    const other = app.locator('studio-window#liquid liquid-mixer')
    await other.waitFor()
    const fromMixer = await other.locator('flow-slider').evaluateAll(dials => dials.find(dial => dial.param === 'tension')?.value)
    assert.equal(fromMixer, 200)
    // A modulation tick changes only the live frame. The beaker must
    // resample the blend even though Explorer opens this dial in TENSION.
    const blend = await other.evaluate(async mixer => {
      const current = mixer.live
      const scope = mixer.shadowRoot.querySelector('pour-scope')
      const read = async live => {
        mixer.live = live
        await mixer.updateComplete
        await scope.updateComplete
        return scope.model.s.tension
      }
      return [await read({ ...current, tension: 72 }), await read(current)]
    })
    assert.deepEqual(blend, [52, 116])
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

export async function checkTension(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'tension'
    shell.className = 'instrument'
    shell.heading = 'TENSION'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'tension'
    view.standalone = true
    view.pins = []
    view.settings = view.base = { ...defaults }
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const event of ['pin-setting', 'test-splash', 'open-instrument'])
      view.addEventListener(event, ({ detail }) => view.signals.push([event, detail]))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#tension'), host = shell.locator('instrument-view'), panel = shell.locator('tension-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = key => panel.locator(`[data-param=${key}] input[type=range]`)
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const writes = () => host.evaluate(el => el.writes.splice(0))
  const set = patch => host.evaluate((el, patch) => { el.settings = el.base = window.model.applyPatch(el.base, patch) }, patch)
  const value = () => panel.locator('.reading output').innerText()
  const drop = button('Release drop'), glass = panel.locator('tension-glass')
  const picture = async () => {
    await wait()
    return glass.evaluate(el => el.shadowRoot.querySelector('canvas').toDataURL())
  }
  const save = async name => {
    if (process.argv.includes('--tension'))
      await shell.screenshot({ path: `.cache/tension/${name}.png`, animations: 'disabled' })
  }
  try {
    await drop.waitFor()
    assert.equal(await value(), '72 mN/m')
    const water = await picture()
    assert.ok(water.length > 20000)
    assert.equal(await picture(), water, 'a still sample draws the same image')
    await save('water')
    await button('Show ripples from above').click()
    const rings = await picture()
    assert.ok(rings !== water)
    assert.match(await panel.locator('.wave-reading').innerText(), /17.05 mm.*spacing\s+0.231 m\/s/)
    await save('ripples')
    await button('Low 32').click()
    assert.ok(await picture() !== rings)
    await save('low')
    await set({ tension: 72, capillaryWaves: 0 })
    assert.ok(await picture() !== rings)
    await set({ capillaryWaves: 1 })
    await button('Send ripples').click({ position: { x: 110, y: 190 } })
    assert.ok(await picture() !== rings, 'a tap moves the impact')
    assert.deepEqual(await writes(), [{ tension: 32 }])
    await button('Show hanging drop').click()
    assert.equal(await picture(), water)
    if (process.argv.includes('--tension')) {
      for (const ms of [100, 255, 475, 680, 840, 1090]) {
        await glass.evaluate((el, ms) => {
          el.start = performance.now() - ms
          el.draw()
          el.start = -Infinity
        }, ms)
        await glass.screenshot({ path: `.cache/tension/drop-${ms}.png` })
      }
    }
    await button('High 200').click()
    assert.deepEqual(await writes(), [{ tension: 200 }])
    assert.equal(await value(), '200 mN/m')
    assert.ok(await picture() !== water, 'tension changes the drop')
    await save('high')
    await button('Water 72').click()
    await slider('contactAngle').press('End')
    assert.deepEqual(await writes(), [{ tension: 72 }, { contactAngle: 175 }])
    assert.ok(await picture() !== water, 'the edge dips')
    await save('dip')
    await set({ contactAngle: 90 })
    assert.equal(await panel.locator('dd').nth(1).innerText(), '0.00 mm')
    await set({ contactAngle: 60 })
    await slider('capillaryWaves').press('ArrowRight')
    assert.deepEqual(await writes(), [{ capillaryWaves: 1.01 }])
    await button('Pin Capillary ripples').click()

    // The pointer stays on the glass even while its drawing changes.
    const box = await drop.boundingBox(), x = box.x + box.width / 2, y = box.y + .35 * box.height
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 55, { steps: 4 })
    assert.ok(Number.parseFloat(await value()) > 72)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await value(), '72 mN/m')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 30)
    await page.mouse.up()
    assert.ok(Number.parseFloat(await value()) < 72)
    await writes()
    await set({ tension: 72 })
    await drop.click()
    await page.waitForFunction(() => {
      const el = document.querySelector('#tension instrument-view').shadowRoot.querySelector('tension-studio')
      const sample = el.shadowRoot.querySelector('tension-glass')
      // Release sets the clock before the next 32 ms meter update. Two display
      // frames can finish while the canvas still shows the resting drop.
      return Number.isFinite(sample.start) && sample.last - sample.start >= 32
    })
    assert.ok(await picture() !== water, 'a tap releases the drop')
    assert.deepEqual(await writes(), [], 'a release leaves the scene alone')
    await button('Test splash').click()
    assert.equal(await button('Liquid Love ↗').count(), 0)
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'capillaryWaves'], ['test-splash', null],
    ])

    await set({ liquidB: 'Oil', liquidMix: 50 })
    assert.equal(await value(), '52 mN/m')
    assert.equal(await slider('tension').inputValue(), '72')
    await set({ liquidMix: 100 })
    assert.equal(await value(), '32 mN/m')
    assert.ok(await slider('tension').isDisabled())
    assert.ok(await button('High 200').isDisabled())
    await set({ liquidMix: 0 })
    await host.evaluate(el => { el.owner = {} })
    await wait()
    assert.ok(await glass.evaluate(el => !Number.isFinite(el.start)), 'a new scene ends the old release')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await wait()
    await drop.press('Enter')
    assert.ok(await glass.evaluate(el => !Number.isFinite(el.start) && el.still !== undefined),
      'reduced motion shows one impact instead of starting a moving drop')
    await button('Show ripples from above').press('Space')
    await wait()
    assert.ok(await glass.evaluate(el => el.still === undefined), 'changing view cancels the pending reset')
    await button('Send ripples').press('Enter')
    assert.ok(await glass.evaluate(el => !Number.isFinite(el.start)), 'the overhead sample stays still')
    await button('Show hanging drop').press('Enter')
    await page.emulateMedia({ reducedMotion: null })
    await wait()
    assert.equal(await picture(), water)
    assert.deepEqual(await writes(), [], 'keyboard previews do not edit the scene')
    assert.deepEqual(await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.tension.keys) if (!await revealSetting(el, key)) lost.push(key)
      return lost
    }), [])
    await checkMovedLevels(page, shell, panel, { tension: 72, capillaryWaves: 1, contactAngle: 60 })
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await wait()
      assert.ok(await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('article, section, .panel, .level, .references')]
        .every(part => part.scrollWidth <= part.clientWidth + 1)), `fits at ${width}`)
      const view = panel.locator('.change-view')
      for (let i = 0; i < 2; i++) {
        const release = await panel.locator('.drop, .disturb').boundingBox()
        const toggle = await view.boundingBox()
        assert.ok(toggle.y + toggle.height <= release.y, 'the view button sits clear of the tray')
        await view.click()
      }
      await save(`phone-${width}`)
    }
  } finally {
    await page.emulateMedia({ reducedMotion: null })
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
