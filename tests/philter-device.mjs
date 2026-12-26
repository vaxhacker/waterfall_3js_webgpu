import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkPhilter(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 1100 })
  await page.evaluate(() => {
    const { defaults, applyPatch } = window.model
    const view = document.createElement('instrument-view')
    view.id = 'test-philter'
    view.style.cssText = 'position:fixed;inset:0 auto auto 0;width:920px;max-height:100dvh;overflow:auto;z-index:500'
    view.app = 'philter'
    view.pins = []
    view.settings = view.base = { ...defaults, bashBypass: true, glitch: 0.7, filterBypass: true }
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({detail}) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const name of ['map-lfo', 'pin-setting', 'get-audio', 'toggle-audio'])
      view.addEventListener(name, ({detail}) => view.signals.push([name, detail]))
    document.body.append(view)
  })
  const host = page.locator('#test-philter')
  const panel = host.locator('philter-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const power = panel.getByRole('switch', { name: 'PHiLTER power' })
  const menu = panel.getByRole('combobox', { name: 'Video filter format' })
  const choose = async name => {
    await menu.click()
    await panel.getByRole('option', { name, exact: true }).click()
  }
  try {
    await menu.waitFor()
    assert.equal(await writes(), 0)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    await panel.screenshot({ path: '.cache/philter-clean.png' })
    assert.ok(await host.evaluate(el => window.model.revealSetting(el, 'filter')))
    await menu.click()
    await menu.press('End')
    assert.equal(await panel.locator('[role=option] .still').count(), 11)
    assert.equal(await panel.locator('app-preview .still').getAttribute('data-mode'), 'VGA')
    await panel.getByRole('option', { name: 'Halftone', exact: true }).hover()
    assert.equal(await panel.locator('app-preview .still').getAttribute('data-mode'), 'Halftone')
    await page.screenshot({ path: '.cache/philter-selector.png' })
    await menu.press('Escape')
    assert.equal(await writes(), 0, 'browsing does not tune the scene')
    await power.click()
    assert.equal(await read('filter'), 'CRT')
    await choose('CRT')
    assert.equal(await writes(), 1)
    const strength = slider('Filter strength')
    const pixel = slider('Pixel block')
    const raster = slider('Raster height')
    await strength.press('Home')
    await panel.getByText(/Raise filter strength/).waitFor()
    await strength.press('PageUp')
    await pixel.press('ArrowUp')
    await raster.press('ArrowUp')
    assert.equal(await read('rasterLines'), 241)
    assert.equal(await panel.locator('.dials button[data-bit]').count(), 15)
    await button('Pin Filter').click()
    await button('Pin Pixel block').click()
    await button('LFO A · Filter strength').click()
    await toggleSidechain(button('Sidechain · Pixel block'))
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'filter'],
      ['pin-setting', 'pixel'],
      ['map-lfo', { key: 'filterMix', bit: 1 }],
      ['map-lfo', { key: 'pixel', bit: 16 }],
    ])
    await power.click()
    assert.equal(await read('philterBypass'), true)
    assert.equal(await read('filter'), 'CRT')
    await power.click()
    assert.equal(await read('filterMix'), .1)
    assert.equal(await read('pixel'), 5)
    await strength.press('End')
    for (const width of [920,850,756,650,639,610,468,390,330,320,270,245]) {
      const fit = await host.evaluate(async (el, width) => {
        const { palette, updateWindowStyle } = window.model
        const theme = width <= 650 ? 'Windows 3.11' : 'Lagoon'
        updateWindowStyle(el.style, { ...el.settings, ...palette(theme), theme })
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(resolve))
        const root = el.shadowRoot.querySelector('philter-studio').shadowRoot
        const elements = [el, ...root.querySelectorAll('article,.monitor,header,section,.dial,flow-slider,face-picker')]
        const clips = elements.filter(n => n.scrollWidth > n.clientWidth + 1)
        const overlaps = [...root.querySelectorAll('flow-slider')].filter(n =>
          n.querySelector('.pin').getBoundingClientRect().left < n.shadowRoot.querySelector('[part=knob]').getBoundingClientRect().right)
        return [...clips, ...overlaps].map(n => n.param || n.localName)
      }, width)
      if (width === 920 || width === 245) await panel.screenshot({ path: '.cache/philter-' + width + '.png' })
      assert.deepEqual(fit, [], width + ' px')
    }
    await page.setViewportSize({ width: 280, height: 530 })
    await menu.click()
    await menu.press('Home')
    const popup = await panel.locator('#picker').boundingBox()
    assert.ok(popup.x >= 0 && popup.y >= 0 && popup.x + popup.width <= 280 && popup.y + popup.height <= 530)
    await page.screenshot({ path: '.cache/philter-mobile.png' })
    assert.equal(await panel.locator('app-preview .still').getAttribute('data-mode'), 'None')
    await menu.press('Escape')
    assert.equal(await read('filter'), 'CRT')
    await page.setViewportSize({ width: 1200, height: 1100 })
    await host.evaluate(el => {
      el.style.width = '900px'
      el.base = el.settings = { ...el.base, look: 'PlayStation' }
    })
    assert.equal(await raster.count(), 0)
    await host.evaluate(el => {
      el.base = el.settings = { ...el.base, look: window.model.defaults.look }
      el.subscriptions = []
      el.watchVideo = canvas => {
        el.subscriptions.push('start')
        el.screen = canvas
        return () => el.subscriptions.push('stop')
      }
    })
    assert.equal(await raster.count(), 1)
    const screen = panel.locator('canvas')
    await screen.waitFor()
    const pos = await screen.boundingBox()
    const knob = await strength.boundingBox()
    await host.evaluate(el => { el.settings = { ...el.base, filterMix: 0.59 } })
    await panel.getByText('CRT · 59%', { exact: true }).waitFor()
    assert.deepEqual(await strength.boundingBox(), knob, 'moving strength shifted its own controls')
    assert.deepEqual(await screen.boundingBox(), pos, 'modulation moved the stage')
    await power.click()
    for (const name of ['VHS','Game Boy','BBS ANSI','Interlaced','GIF','JPEG','DOS','VGA','Halftone']) {
      await choose(name)
      assert.equal(await read('filter'), name)
      assert.equal(await menu.innerText(), name)
      assert.ok(await panel.getByRole('img', { name: 'Illustrated video test card' }).isVisible())
      assert.equal(await read('philterBypass'), false)
      assert.equal(await raster.count(), 0)
      assert.deepEqual(await screen.boundingBox(), pos, name + ' shifted the monitor')
    }
    assert.equal(await read('bashBypass'), true)
    assert.equal(await read('glitch'), .7)
    assert.equal(await read('filterBypass'), true)
    await choose('None')
    assert.equal(await strength.count(), 0)
    assert.deepEqual(await screen.boundingBox(), pos, 'None moved the stage')
    await host.evaluate(el => { el.watchVideo = undefined })
    assert.deepEqual(await host.evaluate(el => el.subscriptions), ['start', 'stop'])
    console.log('PHiLTER · 10 formats, preview, power, routing and layouts')
  } finally {
    await host.evaluate(el => el.remove())
    if (original) await page.setViewportSize(original)
  }
}
