import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { repainted } from './repainted.mjs'
import { explorerRows } from './explorer-rows.mjs'

export async function checkSuno(page) {
  const size = page.viewportSize()
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'suno', standalone: true, id: 'suno-test', playing: false })
    view.style.cssText = 'display:block;position:fixed;top:0;left:0;width:min(902px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    view.base = view.settings = { ...defaults, sun: 12, backdrop: 'Sunset clouds', skyYaw: 67, orreryDay: 78 }
    view.theme = name => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.time = 0
    view.reads = 0
    view.readTime = () => { view.reads++; return view.time }
    view.events = []
    view.apply = patch => { view.settings = view.base = applyPatch(view.base, patch) }
    for (const name of ['tune', 'pin-setting', 'map-lfo', 'get-audio', 'toggle-audio', 'open-instrument']) {
      view.addEventListener(name, ({ detail }) => {
        view.events.push([name, detail])
        if (name === 'tune') view.apply(detail)
      })
    }
    document.body.append(view)
  })
  const view = page.locator('#suno-test')
  const app = view.locator('suno-studio')
  const monitor = app.locator('suno-sky')
  const select = name => app.getByLabel(name, { exact:true })
  const button = name => app.getByRole('button', { name, exact:true })
  const lighting = select('Sunlight preset')
  const ice = select('Ice preset')
  const read = key => view.evaluate((el, k) => el.base[k], key)
  const drain = () => view.evaluate(el => el.events.splice(0))
  const apply = patch => view.evaluate((el, changes) => el.apply(changes), patch)
  const screen = () => monitor.locator('svg').boundingBox()
  const status = () => monitor.locator('figcaption span').last().textContent()
  const measure = async () => [await lighting.boundingBox(), await ice.boundingBox(), await screen()]
  try {
    await monitor.locator('svg').waitFor()
    assert.equal(await view.locator('.app-chain').count(), 0)
    assert.equal(await view.getByRole('tab').count(), 0)
    assert.equal(await view.getByLabel('Orbit preset').count(), 0)
    assert.deepEqual(await drain(), [])
    const owned = await page.evaluate(() => window.model.instruments.suno.keys)
    const all = await app.evaluate(el => {
      const root = el.shadowRoot
      return [
        ...[...root.querySelectorAll('flow-slider')].map(n => n.param),
        ...[...root.querySelectorAll('flow-select')].map(n => n.field),
        ...[...root.querySelectorAll('[data-setting]')].map(n => n.dataset.setting),
      ]
    })
    assert.deepEqual(all.sort(), [...owned].sort())
    for (const width of [902, 810, 755, 650, 616, 490, 390, 352, 320, 270, 245]) {
      await page.setViewportSize({ width, height: 820 })
      if (width === 650) await view.evaluate(el => el.theme('Aero glass'))
      const issues = await app.evaluate(el => {
        const root = el.shadowRoot
        const nodes = [el, ...root.querySelectorAll('article,header,main,section,.pair,.desk,preset-picker,flow-slider,flow-select,suno-sky')]
        const overflow = nodes.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName)
        for (const dial of root.querySelectorAll('flow-slider[rotary]')) {
          const knob = dial.shadowRoot.querySelector('[part=knob]').getBoundingClientRect()
          const pin = dial.querySelector('.pin').getBoundingClientRect()
          if (pin.left < knob.right - 1) overflow.push(dial.param + ' pin')
        }
        return overflow
      })
      assert.deepEqual(issues, [], width + 'px')
      if (width === 902) assert.ok(await view.evaluate(el => el.scrollHeight < 620))
      if (width === 902 || width === 390) await view.screenshot({ path: '.cache/suno-ui-' + width + '.png' })
    }
    await page.setViewportSize(size)
    const { haloRadius } = await view.evaluate(el => el.base)
    assert.deepEqual(await repainted(page, () => apply({ haloRadius: 30 })), ['ice'], 'A slider paints only its column')
    await apply({ haloRadius })
    const geometry = await measure()
    const initial = await view.evaluate(el => JSON.stringify(el.base))
    for (const picker of [lighting, ice]) {
      for (const name of await picker.locator('option').evaluateAll(names => names.map(n => n.value).filter(Boolean))) {
        const same = await picker.inputValue() === name
        await picker.selectOption(name)
        assert.equal(await picker.inputValue(), name)
        const writes = await drain()
        assert.equal(writes.length, same ? 0 : 1)
        if (!same) {
          assert.equal(writes[0][0], 'tune')
          assert.ok(Object.keys(writes[0][1]).every(key => owned.includes(key)))
        }
        assert.deepEqual(await measure(), geometry)
        await picker.selectOption(name)
        assert.deepEqual(await drain(), [])
      }
    }
    assert.deepEqual(await view.evaluate((el, saved) => {
      const before = JSON.parse(saved)
      return Object.keys(before).filter(key => !window.model.instruments.suno.keys.includes(key)
        && JSON.stringify(el.base[key]) !== JSON.stringify(before[key]))
    }, initial), [])
    await lighting.selectOption('Last rays')
    const sunHalo = await read('sunHalo')
    await ice.selectOption('Diamond dust')
    assert.equal(await read('sunHalo'), sunHalo)
    assert.deepEqual(await monitor.locator('.halos b').allTextContents(), [sunHalo.toFixed(2) + '×', (await read('halo')).toFixed(2) + '×'])
    assert.equal(await select('Lighting').inputValue(), 'Sunset')
    assert.equal(await status(), 'Sundogs ±34.7°')
    assert.equal(await monitor.locator('.sundogs').count(), 3)
    await view.screenshot({ path: '.cache/suno-sundogs.png' })
    await apply({ elevation: 80 })
    assert.equal(await status(), 'No refraction')
    assert.equal(await monitor.locator('.sundogs').count(), 0)
    await apply({ sunlight: 0 })
    assert.equal(await status(), 'Light off')
    await apply({ sunBPower: 1, sunBSpill: 1, sunBAlt: 8 })
    assert.match(await monitor.locator('figcaption').textContent(), /Sun B 8.0°/)
    const updates = await view.evaluate(async el => {
      const panel = el.shadowRoot.querySelector('suno-studio')
      const sky = panel.shadowRoot.querySelector('suno-sky')
      let commits = 0
      const hook = { hostUpdated() { commits++ } }
      panel.addController(hook)
      sky.addController(hook)
      const route = async key => {
        el.settings = window.model.modulate({ ...el.base, routes: { [key]: 1 } }, 1)
        await el.updateComplete
        await panel.updateComplete
        await sky.updateComplete
        return commits
      }
      const wind = await route('wind')
      const changed = el.settings.wind !== el.base.wind
      const companion = await route('sunBAlt') - wind
      panel.removeController(hook)
      sky.removeController(hook)
      return { changed, wind, companion, altitude: el.settings.sunBAlt.toFixed(1) }
    })
    assert.deepEqual([updates.changed, updates.wind, updates.companion], [true, 0, 2])
    assert.notEqual(updates.altitude, '8.0')
    assert.equal(await monitor.locator('figcaption span').first().textContent(), `Sun B ${updates.altitude}°`)
    await apply({ sunBPower: 0, elevation: 38, sunlight: 1 })
    await button('Edit value · Sunlight').click()
    const entry = select('Exact value · Sunlight')
    await entry.fill('1.37')
    await entry.press('Enter')
    assert.equal(await read('sunlight'), 1.37)
    assert.equal(await lighting.inputValue(), '')
    assert.equal(await ice.inputValue(), 'Diamond dust')
    await button('Sun shadows').click()
    assert.equal(await read('shadows'), false)
    const focus = await view.evaluate(async el => {
      const { instrumentEntry, revealSetting, instruments } = window.model
      const missed = []
      for (const key of instruments.suno.keys) {
        const {focus} = instrumentEntry(key, el.base)
        if (!instruments.suno.keys.includes(focus) || !await revealSetting(el, focus)) missed.push(key)
      }
      return missed
    })
    assert.deepEqual(focus, [])
    await drain()
    const pin = app.getByRole('button', { name: /^(Unpin|Pin) Sunlight$/ })
    await pin.click()
    await pin.click()
    await button('LFO A · Sunlight').click()
    await checkSidechain(button('Sidechain · Sundogs'), 'sundogs')
    await button('Map LFO · Sunbeams').click()
    await button('LFO C · Sunbeams').click()
    assert.deepEqual(await drain(), [
      ['pin-setting', 'sunlight'], ['pin-setting', 'sunlight'], ['map-lfo', { key:'sunlight', bit:1 }],
      ['map-lfo', { key:'shafts', bit:4 }],
    ])
    await button('Map LFO · Sunbeams').click()
    await view.evaluate(el => {
      el.apply({ routes: { sunlight: 1, shafts: 4 } })
      el.settings = { ...el.base, sunlight: .72, shafts: 123 }
    })
    assert.equal(await app.locator('.dial output').first().textContent(), '→ 0.72×')
    assert.equal(await app.locator('.rail output').first().textContent(), '→ 123%')
    assert.equal(await read('sunlight'), 1.37)
    assert.deepEqual(await measure(), geometry)
    await view.evaluate(el => {
      el.apply({ orreryEnabled: true, orreryDay: 0, orreryRate: 0, orreryLatitude: 0, orreryHour: 73,
        orreryMoonInclination: 5.15, orreryMoonEcc: 0, orreryMoonNode: 0, orreryMoonMean: 0,
        orrerySun: 3.1, orreryMoonRadius: 3.36, orreryPlanetRadius: 0 })
      el.playing = true
    })
    assert.equal(await status(), 'Total eclipse')
    await view.evaluate(el => { el.settings = { ...el.base, orreryMoonRadius: 0 } })
    assert.notEqual(await status(), 'Total eclipse')
    await view.evaluate(el => { el.settings = el.base })
    assert.equal(await status(), 'Total eclipse')
    const reads = () => view.evaluate(el => el.reads)
    const held = await reads()
    await page.waitForTimeout(210)
    assert.equal(await reads(), held)
    await apply({ orreryRate: .01 })
    await view.evaluate(el => { el.time = 50 })
    await monitor.getByText('Below horizon', {exact:true}).waitFor()
    assert.ok(await reads() > held)
    await view.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(115)
    const hidden = await reads()
    await view.evaluate(el => { el.settings = window.model.modulate({ ...el.base, routes: { wind: 1 } }, 1) })
    await page.waitForTimeout(215)
    assert.equal(await reads(), hidden)
    await view.evaluate(el => { el.time = 0; el.style.display = '' })
    await monitor.getByText('Total eclipse', { exact: true }).waitFor()
    await view.evaluate(el => { el.playing = false })
    await view.evaluate(el => { el.time = 50; el.settings = el.base })
    assert.equal(await status(), 'Below horizon', 'A manual step refreshes the paused orbit')
    assert.deepEqual(await drain(), [])
  } finally {
    await view.evaluate(el => el.remove())
    await page.setViewportSize(size)
  }
  const explorer = explorerRows(page), { search } = explorer
  await search.fill('SunO)))')
  assert.deepEqual((await explorer.found()).sort(), await page.evaluate(() => [...window.model.instruments.suno.keys].sort()))
  await explorer.button('Apps › SunO))) · Sun shadows').waitFor()
  await search.press('Escape')
  console.log('SunO))) isolated presets, placement, manual and orbit readings, pins, mapping, search and layout passed')
}
