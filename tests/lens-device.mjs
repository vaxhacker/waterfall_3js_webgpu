import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { repainted } from './repainted.mjs'

export async function checkLens(page) {
  await page.evaluate(() => {
    const { defaults, applyPatch } = window.model
    const view = document.createElement('instrument-view')
    view.id = 'lens-test'
    view.style.cssText = 'display:block;position:fixed;inset:0 auto auto 0;width:902px;max-height:100dvh;overflow:auto;z-index:500'
    view.target = 8.625
    view.subscriptions = []
    view.writes = []
    view.actions = []
    Object.assign(view, {
      app: 'lens', playing: false, settings: { ...defaults, gravity: 2.33 },
      readTargetDistance: () => view.target, readTime: () => 0,
      watchVideo: () => {
        view.subscriptions.push('start')
        return () => view.subscriptions.push('stop')
      },
    })
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = applyPatch(view.settings, detail)
    })
    for (const name of ['pick-lens', 'map-lfo', 'get-audio', 'toggle-audio'])
      view.addEventListener(name, ({ detail }) => view.actions.push([name, detail]))
    document.body.append(view)
  })
  const view = page.locator('#lens-test')
  const host = view.locator('lens-controls')
  const button = (name) => host.getByRole('button', { name, exact: true })
  const slider = (name) => host.getByRole('slider', { name, exact: true })
  const read = (key) => view.evaluate((el, key) => el.settings[key], key)
  const writes = () => view.evaluate(el => el.writes.length)
  const last = () => view.evaluate(el => el.writes.at(-1))
  const leaf = host.locator('.leaf').first()
  const pupil = () => leaf.getAttribute('d')
  const rays = () => host.locator('.ray').first().getAttribute('points')
  const focal = host.getByLabel('Focal length preset', { exact: true })
  const iris = host.getByLabel('Aperture preset', { exact: true })
  try {
    await focal.waitFor()
    assert.equal(await writes(), 0)
    assert.equal(await host.locator('input[type=range][data-setting]').count(), 31)
    assert.equal(await host.locator('button[data-bit]').count(), 155)
    const pins = 'button[aria-label^="Pin "]'
    assert.equal(await host.locator(pins).count(), 42)
    const motion = host.locator('.motion-optics')
    assert.deepEqual(await motion.locator('[data-param]').evaluateAll(rows => rows.map(row => row.dataset.param)),
      ['lensMotion', 'lensDrag', 'lensBearing', 'lensRush', 'lensTwirl'])
    assert.equal(await motion.locator(pins).count(), 5)
    for (const row of await motion.locator('[data-param]').all()) {
      assert.ok(await row.locator(pins).isVisible())
      assert.ok(await row.getByRole('slider').isVisible())
    }
    assert.equal(await host.locator('.leaf').count(), 8)
    assert.equal(await host.locator('.element').count(), 7)
    assert.equal(await focal.inputValue(), 'Auto')
    const blur = await read('aperture')
    const set = (aperture) => view.evaluate((el, aperture) => { el.settings = { ...el.settings, aperture } }, aperture)
    assert.deepEqual(await repainted(page, () => set(60)), ['iris'], 'A slider paints only its bank')
    await set(blur)
    const profile = host.getByRole('combobox', { name: 'Lens profile' })
    const glass = host.getByRole('combobox', { name: 'Optical filter' })
    const power = name => host.getByRole('switch', { name, exact: true })
    const options = host.locator('face-picker [role=option]')
    await page.route('**/preview.webp', route => route.fulfill({ path: 'packages/waterfall-core/public/preview.webp' }))
    await profile.press('End')
    assert.equal(await options.count(), 7)
    assert.equal(await options.locator('svg[aria-hidden=true]').count(), 7)
    assert.equal(await options.locator('i.swatch').count(), 7)
    assert.equal(await options.last().getAttribute('data-active'), '')
    assert.equal(await options.first().getAttribute('aria-selected'), 'true')
    await page.screenshot({ path: '.cache/lens-profiles.png' })
    await profile.press('Escape')
    assert.equal(await profile.getAttribute('aria-expanded'), 'false')
    assert.equal(await writes(), 0)
    await profile.press('ArrowDown')
    await profile.press('ArrowDown')
    await profile.press('Enter')
    assert.equal(await writes(), 1)
    assert.deepEqual(await last(), { lensProfile: '17 mm Ultra wide' })
    assert.equal(await focal.inputValue(), '17 mm')
    assert.equal(await read('lensMm'), 0)
    assert.equal(await read('fov'), 48)
    assert.equal(await slider('Focal length').inputValue(), '17')
    assert.equal(await host.locator('lens-optics').evaluate(el => el.mm), 17)
    await slider('Lens character').press('Home')
    assert.equal(await read('lensCharacter'), 0)
    await slider('Lens character').press('End')
    await glass.click()
    assert.equal(await options.count(), 6)
    await page.screenshot({ path: '.cache/lens-filters.png' })
    await options.filter({ hasText: 'Graduated ND' }).click()
    await slider('Graduated ND density').press('ArrowUp')
    assert.equal(await read('gradStops'), 2.1)
    await slider('Filter rotation').press('ArrowUp')
    assert.equal(await read('filterAngle'), 1)
    await checkLayout(host, { lensProfile:'80–200 mm Tele zoom', opticalFilter:'Graduated ND' })
    await view.evaluate(el => { el.settings = { ...window.model.defaults, gravity: 2.33, lensProfile:'17 mm Ultra wide', opticalFilter:'Graduated ND' } })
    await view.screenshot({ path: '.cache/lens-glass.png' })
    await power('Added optics').click()
    assert.equal(await focal.inputValue(), 'Auto')
    assert.equal(await read('lensProfile'), '17 mm Ultra wide')
    assert.equal(await read('opticalFilter'), 'Graduated ND')
    await power('Added optics').click()
    await power('Lens profile').click()
    assert.equal(await focal.inputValue(), 'Auto')
    assert.equal(await read('filterBypass'), false)
    await power('Optical filter').click()
    assert.equal(await read('filterBypass'), true)
    await profile.press('End')
    await profile.press('Space')
    assert.equal(await read('profileBypass'), false)
    assert.equal(await slider('Tele zoom').inputValue(), '135')
    await slider('Tele zoom').press('End')
    assert.equal(await read('lensZoom'), 200)
    assert.equal(await read('lensMm'), 0)
    await slider('Field of view').press('ArrowUp')
    assert.deepEqual(await last(), { fov: 49, lensMm: 0, profileBypass: true })
    await profile.press('m')
    await profile.press('Enter')
    assert.equal(await read('lensProfile'), '100 mm Macro')
    assert.equal(await read('macroRatio'), 0)
    await slider('Focal length').press('ArrowUp')
    assert.equal(await read('profileBypass'), true)
    assert.equal(await read('lensMm'), 100.1)
    await view.evaluate(el => {
      el.settings = { ...window.model.defaults, gravity: 2.33 }
      el.writes = []
    })
    const shape = await pupil()
    const path = await rays()
    await focal.selectOption('50 mm')
    await focal.selectOption('50 mm')
    assert.equal(await writes(), 1)
    assert.deepEqual(await last(), { lensMm: 50 })
    await iris.selectOption('ƒ/1.4')
    await page.waitForFunction(() => {
      const host = document.querySelector('#lens-test').shadowRoot.querySelector('lens-controls')
      return host.shadowRoot.querySelector('lens-optics').opening === 0.5
    })
    assert.notEqual(await pupil(), shape)
    assert.notEqual(await rays(), path)
    await slider('Iris blades').press('ArrowDown')
    assert.equal(await host.locator('.leaf').count(), 7)
    await slider('Field of view').press('ArrowUp')
    assert.deepEqual(await last(), { fov: 49, lensMm: 0 })
    assert.equal(await focal.inputValue(), 'Auto')
    await button('Edit value · Aperture · f-number').click()
    const exact = host.getByLabel('Exact value · Aperture · f-number')
    await exact.fill('2.75')
    await exact.press('Enter')
    assert.equal(await read('fStop'), 2.75)
    assert.equal(await iris.inputValue(), '')
    await button('Follow waterfall').click()
    await button('Follow waterfall').click()
    assert.deepEqual(await last(), { followFocus: true })
    await host.getByText('AF 8.63 m', { exact: true }).waitFor()
    await view.evaluate(el => { el.target = 11.25 })
    await host.getByText('AF 11.25 m', { exact: true }).waitFor()
    const beforePick = await writes()
    await button('Pick once').click()
    await button('Pick macro · 1∶8').click()
    assert.equal(await writes(), beforePick)
    await button('Manual').click()
    assert.deepEqual(await last(), { followFocus: false })
    assert.equal(await read('focus'), 14)
    await button('Follow waterfall').click()
    await slider('Focus distance').press('Home')
    assert.deepEqual(await last(), { focus: 0.5, followFocus: false })
    await button('LFO A · Focus distance').click()
    await checkSidechain(button('Sidechain · Aperture · f-number'), 'fStop')
    assert.deepEqual(await view.evaluate(el => el.actions), [
      ['pick-lens', 'focus'], ['pick-lens', 'macro'],
      ['map-lfo', { key: 'focus', bit: 1 }],
    ])

    const barrel = slider('Focal length')
    await barrel.scrollIntoViewIfNeeded()
    const bounds = await barrel.boundingBox()
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    const before = await writes()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 42, y, { steps: 5 })
    assert.ok(await writes() >= before + 4)
    assert.ok(await read('lensMm') > 27)
    await page.mouse.up()
    assert.deepEqual(await barrel.boundingBox(), bounds)
    await button('Follow waterfall').click()
    const focusBox = await slider('Focus distance').boundingBox()
    const focusX = focusBox.x + focusBox.width / 2
    const focusY = focusBox.y + focusBox.height / 2
    await page.mouse.move(focusX, focusY)
    await page.mouse.down()
    assert.equal(await slider('Focus distance').getAttribute('data-manual-hold'), null)
    await page.mouse.move(focusX + 15, focusY)
    assert.equal(await slider('Focus distance').getAttribute('data-manual-hold'), '')
    assert.equal(await read('followFocus'), false)
    assert.ok(await read('focus') > 11.25)
    const manual = await read('focus')
    await slider('Focus distance').dispatchEvent('pointercancel', { pointerId: 72, pointerType: 'pen' })
    assert.equal(await read('focus'), manual, 'a second pointer cannot cancel the focus ring')
    assert.equal(await read('followFocus'), false)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('focus'), 0.5)
    assert.equal(await read('followFocus'), true)
    // A newer focus edit also takes ownership of the choice of Manual.
    await page.mouse.move(focusX, focusY)
    await page.mouse.down()
    await page.mouse.move(focusX + 16, focusY)
    await view.evaluate(el => { el.settings = { ...el.settings, focus: 6 } })
    const newer = await writes()
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await writes(), newer)
    assert.equal(await read('focus'), 6)
    assert.equal(await read('followFocus'), false)

    // Crossing zero swaps the focus ring and trim while preserving their DOM.
    await page.mouse.move(focusX, focusY)
    await page.mouse.down()
    await page.mouse.move(focusX + 18, focusY)
    await view.evaluate(el => { el.settings = { ...el.settings, macroRatio: .25 } })
    const swapped = await writes()
    const fine = slider('Fine focus')
    assert.equal(await fine.getAttribute('data-manual-hold'), null)
    await fine.evaluate(el => {
      el.value = '13'
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await page.mouse.move(focusX + 29, focusY)
    await page.mouse.up()
    assert.equal(await writes(), swapped)
    assert.equal(await read('macroFocus'), 0)
    await view.evaluate(el => { el.settings = { ...el.settings, macroRatio: 0, followFocus: true } })
    await host.getByLabel('Macro lens preset', { exact: true }).selectOption('1∶4')
    assert.equal(await read('macroRatio'), 0.25)
    assert.equal(await read('followFocus'), true)
    await button('Manual').click()
    await slider('Fine focus').press('ArrowUp')
    assert.equal(await read('macroFocus'), 0.1)
    await page.keyboard.down('ArrowRight')
    assert.equal(await fine.getAttribute('data-manual-hold'), '')
    await view.evaluate(el => { el.owner = {} })
    const afterCut = await writes()
    await page.keyboard.down('ArrowRight')
    await page.keyboard.up('ArrowRight')
    assert.equal(await writes(), afterCut, 'a held focus key cannot follow the next visit')
    assert.equal(await fine.getAttribute('data-manual-hold'), null)
    assert.equal(await read('gravity'), 2.33)
    const reachable = await view.evaluate(async el => {
      const results = []
      for (const key of window.model.instruments.lens.keys)
        if (!await window.model.revealSetting(el, key)) results.push(key)
      return results
    })
    assert.deepEqual(reachable, [])
    await checkLayout(host)
    const shots = host.locator('.multnomah-strip button')
    assert.equal(await shots.count(), 0)
    await view.evaluate(el => {
      el.settings = { ...el.settings, region: 'Basalt gorge', flow: 9.5, mist: 22 }
    })
    await shots.first().waitFor()
    assert.deepEqual((await shots.allTextContents()).map(text => text.trim()), [
      'Overlook', 'Both tiers', 'Upper fall', 'Upper pool', 'Spillway',
      'Benson Bridge', 'On the deck', 'Railing', 'Wet stone', 'Lower pool',
    ])
    for (const shot of await shots.all()) {
      await shot.locator('img').evaluate(img => img.decode())
      await shot.click()
      await host.locator('.multnomah-strip button[aria-pressed=true]').waitFor()
      assert.equal(await shot.getAttribute('aria-pressed'), 'true')
      assert.deepEqual([await read('flow'), await read('mist')], [9.5, 22])
    }
    await checkLayout(host, { region: 'Basalt gorge', bridgeModel: 'Concrete arch' })
    await view.evaluate(el => { el.settings = { ...el.settings, bridgeModel: 'None' } })
    await host.locator('.multnomah-strip button').nth(7).waitFor({ state: 'detached' })
    assert.deepEqual((await shots.allTextContents()).map(text => text.trim()), ['Overlook', 'Both tiers', 'Upper fall', 'Upper pool', 'Spillway', 'Wet stone', 'Lower pool'])
    await checkLayout(host, { region: 'Basalt gorge', bridgeModel: 'None' })
    await view.evaluate(el => { el.watchVideo = undefined })
    await host.getByText('Scene preview unavailable').waitFor()
    assert.deepEqual(await view.evaluate(el => el.subscriptions), ['start', 'stop'])
    console.log('LENS presets, optical diagrams, AF, picking, routing and layout passed')
  } finally {
    await view.evaluate(el => el.remove())
  }
}

async function checkLayout(host, extra = {}) {
  const issues = await host.evaluate(async (el, extra) => {
    const { controls, defaults, updateWindowStyle, palette } = window.model
    const view = el.getRootNode().host
    const errors = []
    const fields = [...el.shadowRoot.querySelectorAll('input[data-setting]')].map(n => n.dataset.setting)
    const boxes = [el, ...el.shadowRoot.querySelectorAll('article, header, .lens-rack, .mounts, .mount, .glass-dials, face-picker, .bench, .finder, .modes, .meter, .plate, .banks, section, .trim, .legend, parameter-routes, preset-picker, .multnomah-strip button')]
    for (const [i, theme] of [[1, defaults.theme], [2, 'Mac OS X Aqua']]) {
      view.settings = { ...defaults, ...extra, ...Object.fromEntries(fields.map(key => [key, controls[key][i]])) }
      updateWindowStyle(view.style, { ...defaults, ...palette(theme), theme })
      await view.updateComplete
      await el.updateComplete
      for (const width of [902, 901, 850, 838, 837, 770, 769, 650, 560, 559, 390, 328, 327, 290, 270, 245]) {
        view.style.width = `${width}px`
        for (const box of boxes) {
          if (box.clientWidth && box.scrollWidth > box.clientWidth + 1)
            errors.push([theme, width, box.className || box.localName, box.clientWidth, box.scrollWidth])
        }
      }
    }
    view.style.width = '902px'
    return errors.slice(0, 12)
  }, extra)
  assert.deepEqual(issues, [])
}
