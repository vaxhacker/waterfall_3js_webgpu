import { checkSidechain, toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { explorerRows } from './explorer-rows.mjs'

export async function checkSkyboxDevice(page) {
  const size = page.viewportSize()
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const view = document.createElement('skybox-studio')
    view.id = 'skybox-test'
    view.style.cssText =
      'position:fixed;inset:0 auto auto 0;width:min(902px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    view.theme = (name) => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.pins = []
    view.settings = { ...defaults, gravity: 1.62, planetType: 'Saturn', moonType: 'Earth' }
    view.running = false
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = applyPatch(view.settings, detail, view.held)
    })
    view.addEventListener('map-lfo', ({ detail: { key, bit } }) => {
      const routes = { ...view.settings.routes }
      routes[key] = (routes[key] ?? 0) ^ bit
      view.settings = applyPatch(view.settings, { routes })
    })
    view.addEventListener('route-amount', ({ detail }) => {
      view.settings = applyPatch(view.settings, window.model.editMapping(view.settings, detail))
    })
    for (const type of ['pin-setting', 'map-lfo', 'route-amount', 'get-audio', 'toggle-audio'])
      view.addEventListener(type, ({ detail }) => view.signals.push([type, detail]))
    document.body.append(view)
  })
  const host = page.locator('#skybox-test')
  const button = (name) => host.getByRole('button', { name, exact: true })
  const read = (key) => host.evaluate((el, key) => el.settings[key], key)
  const writes = () => host.evaluate((el) => el.writes.length)
  const picker = host.getByLabel('Sky preset', { exact: true })
  const skybox = host.getByLabel('Skybox', { exact: true })
  const undo = button('Undo sky edit')
  const lighting = host.getByLabel('Lighting', { exact: true })
  const screen = host.locator('sky-screen')
  const light = host.getByLabel('Place light', { exact: true })
  const plane = host.getByLabel('Move panorama', { exact: true })
  try {
    await picker.waitFor()
    assert.equal(await writes(), 0)
    assert.ok(await undo.isDisabled())
    assert.equal(await skybox.inputValue(), 'Landscape')
    assert.equal(await light.count(), 0)
    assert.equal(await lighting.count(), 0)
    assert.ok(await plane.isVisible())
    assert.equal(await screen.locator('[data-mode]').textContent(), 'Offline')
    assert.equal(await host.locator('flow-slider').count(), 8)
    assert.equal(await host.locator('flow-slider button[data-bit]').count(), 40)
    for (const width of [902, 810, 755, 665, 650, 490, 390, 320, 270, 245]) {
      await page.setViewportSize({ width, height: 800 })
      if (width === 650) await host.evaluate((el) => el.theme('Aero glass'))
      if (width === 390 && await page.evaluate(() => navigator.maxTouchPoints > 0)) {
        await button('Pin Brightness').tap()
        assert.deepEqual(await host.evaluate(el => el.signals.splice(0)), [['pin-setting', 'skyPower']])
      }
      await host.screenshot({ path: `.cache/sky-ui-${width}.png` })
      const result = await host.evaluate((el) => {
        const items = [
          el,
          ...el.shadowRoot.querySelectorAll(
            '.console,section,header,sky-screen,.rack,.row,flow-slider,.knobs,flow-select,preset-picker',
          ),
        ]
        const issues = items
          .filter((n) => n.clientWidth + 1 < n.scrollWidth)
          .map((n) => n.param || n.className || n.localName)
        const overlap = [...el.shadowRoot.querySelectorAll('flow-slider')]
          .filter((f) => {
            const pin = f.querySelector('.pin').getBoundingClientRect()
            const knob = f.shadowRoot.querySelector('[part=knob]').getBoundingClientRect()
            return knob.right > pin.left
          })
          .map((f) => f.param)
        return [issues, el.scrollHeight, overlap]
      })
      assert.deepEqual(result[2], [], `pins cover dials at ${width}`)
      assert.deepEqual(result[0], [], `clipped at ${width}: ${result[0].join(', ')}`)
      if (width === 902) assert.ok(result[1] <= 555)
      const picture = await screen.locator('.picture').boundingBox()
      assert.ok(Math.abs(picture.width * 108 / 360 - picture.height) < 1, 'stretched sky')
      assert.equal(await host.locator('.rack').evaluate(el=>el.scrollHeight - el.clientHeight),0)
      console.log('Sky layout', width, result[1], 'px, clips',result[0].length, 'overlaps',result[2].length)
    }
    await page.setViewportSize(size)
    await host.evaluate((el) => (el.scrollTop = 0))
    const sun = ['sky', 'sun', 'elevation', 'sunlight', 'sunRadius', 'sunHalo', 'halo', 'sundogs']
    const original = await Promise.all(sun.map(read))
    await picker.selectOption('Last rays')
    assert.equal(await writes(), 1)
    assert.equal(await picker.inputValue(), 'Last rays')
    assert.equal(await read('backdrop'), 'Sunset clouds')
    assert.deepEqual(await Promise.all(sun.map(read)), original)
    assert.equal(await read('gravity'), 1.62)
    await picker.selectOption('Last rays')
    assert.equal(await writes(), 1, 'Reapplying a selected preset created another edit')
    assert.ok(await undo.isEnabled())
    await undo.click()
    assert.equal(await read('backdrop'), 'Landscape')
    assert.equal(await read('sky'), 'Sunlight')
    assert.ok(await undo.isDisabled())
    const brightness = host.getByRole('slider', { name: 'Brightness', exact: true })
    const dial = await brightness.boundingBox()
    const power = await read('skyPower')
    await page.mouse.move(dial.x + dial.width / 2, dial.y + dial.height / 2)
    await page.mouse.down()
    await page.mouse.move(dial.x + dial.width / 2, dial.y - 28, { steps: 8 })
    await page.mouse.up()
    assert.ok((await read('skyPower')) > power)
    assert.match(await brightness.getAttribute('data-tip'), /Drag/)
    await undo.click()
    assert.equal(await read('skyPower'), power)
    await host.evaluate(el => { el.settings = { ...el.settings, sky: 'Moonlight' } })
    assert.equal(await plane.count(), 0)
    await host.evaluate(el => { el.settings = { ...el.settings, sky: 'Sunlight' } })
    assert.ok(await plane.isVisible())
    await picker.selectOption('Night game')
    assert.equal(await read('skyYaw'), 138)
    assert.equal(await read('skyRise'), 0)
    const { x, y, width, height } = await plane.boundingBox()
    await page.mouse.move(x + width * 0.25, y + height * 0.5)
    await page.mouse.down()
    await page.mouse.move(x + width * 0.4, y + height * 0.5, { steps: 5 })
    assert.equal(await read('skyYaw'), 84)
    await page.mouse.move(x + width * 0.4, y + height * 0.3, { steps: 5 })
    assert.equal(await read('skyRise'), 0.12)
    await page.mouse.up()
    await host.evaluate(el => { el.settings = { ...el.settings, gravity: 4.2 } })
    await undo.click()
    assert.equal(await read('gravity'), 4.2, 'panorama Undo leaves unrelated edits in place')
    assert.equal(await read('skyYaw'), 138)
    assert.equal(await read('skyRise'), 0)
    for (const yaw of [84, 27]) {
      await page.mouse.move(x + width * .25, y + height * .5)
      await page.mouse.down()
      await page.mouse.move(x + width * .4, y + height * .3, { steps: 3 })
      await page.mouse.up()
      assert.deepEqual([await read('skyYaw'), await read('skyRise')], [84, .12])
      assert.ok(await undo.isEnabled())
      await host.evaluate((el, skyYaw) => { el.scene = {}; el.settings = { ...el.settings, skyYaw } }, yaw)
      assert.ok(await undo.isDisabled())
      assert.deepEqual([await read('skyYaw'), await read('skyRise')], [yaw, .12])
      await host.evaluate(el => { el.scene = {}; el.settings = { ...el.settings, skyYaw: 138, skyRise: 0, gravity: 1.62 } })
    }
    // A different control can send a tune while the panorama has capture.
    // Only moves from the same control belong to a single drag in Undo.
    const drift = await read('skyDrift')
    const other = drift === .25 ? .5 : .25
    await page.mouse.move(x + width * 0.25, y + height * 0.5)
    await page.mouse.down()
    await page.mouse.move(x + width * 0.3, y + height * 0.5)
    await host.evaluate((el, skyDrift) => {
      el.shadowRoot.querySelector('flow-slider').dispatchEvent(new CustomEvent('tune', {
        bubbles: true, composed: true, detail: { skyDrift },
      }))
    }, other)
    await page.mouse.move(x + width * 0.4, y + height * 0.5)
    await page.mouse.up()
    await undo.click()
    assert.equal(await read('skyYaw'), 138)
    assert.equal(await read('skyDrift'), other, 'Undo leaves a second control alone')
    await host.evaluate((el, skyDrift) => { el.settings = { ...el.settings, skyDrift } }, drift)
    await page.mouse.move(x + width * 0.25, y + height * 0.5)
    await page.mouse.down()
    await page.mouse.move(x + width * 0.35, y + height * 0.5)
    await host.evaluate(el => { el.settings = { ...el.settings, skyYaw: 27 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('skyYaw'), 27, 'Escape leaves a newer yaw edit alone')
    await host.evaluate(el => { el.settings = { ...el.settings, skyYaw: 138 } })
    await page.mouse.move(x + width * 0.25, y + height * 0.5)
    await page.mouse.down()
    await page.keyboard.down('Shift')
    await page.mouse.move(x + width * 0.5, y + height * 0.5, { steps: 5 })
    assert.equal(await read('skyYaw'), 129)
    await page.keyboard.up('Shift')
    await host.evaluate(el => { el.settings = { ...el.settings, skyRise: .2 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('skyYaw'), 138)
    assert.equal(await read('skyRise'), .2, 'cancelling yaw leaves an unrelated horizon edit alone')
    await host.evaluate(el => { el.settings = { ...el.settings, skyRise: 0 } })
    assert.ok(await undo.isDisabled())
    await plane.press('ArrowUp')
    assert.equal(await read('skyRise'), 0.01)
    await plane.press('Shift+ArrowRight')
    assert.equal(await read('skyYaw'), 137.9)
    await button('Edit value · Drift').click()
    const exact = host.getByLabel('Exact value · Drift', { exact: true })
    await exact.fill('1.335')
    await exact.press('Enter')
    assert.equal(await read('skyDrift'), 1.335)
    assert.equal(await picker.inputValue(), '')
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await button('Pin Drift').tap()
    else await button('Pin Drift').click()
    await button('LFO A · Drift').click()
    await checkSidechain(button('Sidechain · Drift'), 'skyDrift')
    assert.deepEqual(await host.evaluate((el) => el.signals), [
      ['pin-setting', 'skyDrift'],
      ['map-lfo', { key: 'skyDrift', bit: 1 }],
    ])
    // Opening the socket only inspects it. Selecting a source makes the fifth connection.
    assert.equal((await read('routes')).skyDrift, 1)
    await toggleSidechain(button('Sidechain · Drift'), 'skyDrift')
    assert.equal((await read('routes')).skyDrift, 17)
    assert.equal((await read('chainLanes')).skyDrift, 8)
    for (const letter of 'BCD') await button(`LFO ${letter} · Drift`).click()
    assert.equal((await read('routes')).skyDrift, 31)
    await button('LFO D · Drift').press('ArrowDown')
    const amount = host.getByLabel('LFO D amount · Drift', { exact: true })
    await amount.press('Home')
    await host.locator('route-range').getByRole('checkbox').check()
    await amount.press('Escape')
    assert.equal((await read('routeAmounts')).skyDrift[8], -1)
    assert.equal((await read('routeRanges')).skyDrift[8].min, -6)
    await host.evaluate((el) => {
      el.live = { ...el.settings, skyDrift: 2.32 }
    })
    await host.getByText('→ 2.32°/s', { exact: true }).waitFor()
    assert.equal(await read('skyDrift'), 1.335)
    await host.evaluate((el) => (el.live = undefined))
    assert.equal(await host.locator('.jump, .bowl, [aria-label="Control bank"]').count(),0)
    const sliders = () => host.locator('flow-slider').evaluateAll(list => list.map(slider => slider.param))
    const choose = (name, value) => host.getByLabel(`${name} preset`, { exact: true }).selectOption(value)
    const panel = screen.locator('.picture')
    const before = await panel.boundingBox()
    const checkVisible = async (value) => {
      const count = await writes()
      await host.locator('#'+value).waitFor({state:'visible'})
      assert.equal(await writes(), count)
    }
    await picker.selectOption('Scoreboard')
    assert.equal((await read('routes')).skyDrift, 31)
    assert.equal((await sliders()).filter(k => k.startsWith('code')).length, 12)
    await checkVisible('digital')
    await host.getByRole('slider',{name:'Glow',exact:true}).focus()
    assert.equal(await host.locator('flow-slider:focus-within').evaluate(el => el.param), 'codeGlow')
    await host.screenshot({ path: '.cache/sky-ui-terminal.png' })
    await host.getByRole('slider', { name: 'Glow', exact: true }).press('Home')
    assert.equal((await sliders()).filter(k => k.startsWith('code')).length, 2)
    await undo.click()
    assert.equal((await sliders()).filter(k => k.startsWith('code')).length, 12)
    await skybox.selectOption('ASCII sky')
    assert.equal((await sliders()).filter(k => k.startsWith('code')).length, 11)
    await skybox.selectOption('Red eclipse')
    assert.equal(await host.locator('.stars flow-slider').count(), 5)
    await checkVisible('stars')
    await host.evaluate((el) => {
      el.settings = { ...el.settings, orreryEnabled: true, sunRadius: 2.3 }
    })
    assert.equal(await host.locator('.stars flow-slider').count(), 4)
    assert.equal(await light.count(), 0)
    for (const key of ['orreryBearing', 'orreryHour', 'orrerySun']) assert.ok(!(await sliders()).includes(key))
    const sunKeys = ['sun', 'elevation', 'sunRadius', 'orreryEnabled', 'orrerySun', 'eclipse']
    const position = await Promise.all(sunKeys.map(read))
    await picker.selectOption('High noon')
    assert.deepEqual(await Promise.all(sunKeys.map(read)), position)
    await host.evaluate(el=>{el.settings={...el.settings,sunCPower:1,sunCTrack:1,sunCAlt:10,sunCAzimuth:20}})
    assert.equal(await host.getByLabel('Place third sun').count(), 0)
    await host.evaluate((el) => {
      el.settings = { ...el.settings, orreryEnabled: false }
    })
    assert.ok(!(await sliders()).includes('sunCTrack'))
    assert.equal(await host.getByLabel('Place third sun').count(), 0)
    assert.equal(await host.getByLabel('Ice preset').count(), 0)
    await plane.press('ArrowRight')
    await plane.press('ArrowUp')
    assert.equal(await read('sunCAzimuth'), 20)
    assert.equal(await read('sunCAlt'), 10)
    assert.deepEqual(await Promise.all(sun.map(read)), original.map((v,i) => sun[i] === 'sunRadius' ? 2.3 : v))
    await checkVisible('image')
    const haze = host.getByRole('slider', { name: 'Haze', exact: true })
    await choose('Haze', 'Clear horizon')
    const anchor = await haze.boundingBox()
    await haze.press('ArrowUp')
    await haze.press('ArrowUp')
    assert.deepEqual(await haze.boundingBox(), anchor)
    assert.ok((await sliders()).includes('hazeClouds'))
    await host.evaluate(el => { el.live = { ...el.settings, aerialHaze: 0, skyPower: 1.74 } })
    assert.ok((await sliders()).includes('hazeClouds'))
    assert.equal(await screen.locator('[data-channel=skyPower]').getAttribute('aria-valuenow'), '1.74')
    await host.evaluate(el => { el.live = undefined })
    await choose('Haze', 'Frost')
    await choose('Digital sky', 'Cold boot')
    assert.equal(await read('backdrop'), 'Matrix rain')
    assert.equal(await read('codeSpeed'), -.55)
    assert.equal(await read('hazeHue'), 210)
    const all = await page.evaluate(() => window.model.instruments.skybox.keys)
    const reached = new Set()
    for (const backdrop of ['Matrix rain', 'Red eclipse']) {
      for (const orreryEnabled of [false, true]) {
        await host.evaluate((el, patch) => { el.settings = { ...el.settings, ...patch } }, { backdrop, orreryEnabled })
        const controls = await sliders()
        assert.equal(new Set(controls).size, controls.length)
        const focused = await host.evaluate(async (el, keys) => {
          const hits = []
          for (const key of keys) {
            const found = await window.model.revealSetting(el, key)
            const root = el.shadowRoot.activeElement
            if (found && (root?.param === key || root?.field === key)) hits.push(key)
          }
          return hits
        }, ['backdrop', ...controls])
        for (const key of focused) reached.add(key)
      }
    }
    assert.deepEqual(all.filter(k => !reached.has(k)), [])
    await host.evaluate(el => { el.settings = { ...el.settings, orreryEnabled: false } })
    for (const name of await picker.locator('option').evaluateAll(list => list.map(el => el.value).filter(Boolean))) {
      await picker.selectOption(name)
      assert.equal(await picker.inputValue(), name)
      assert.equal((await panel.boundingBox()).width, before.width)
    }
    for (const patch of await host.evaluate((el) => el.writes))
      assert.ok(Object.keys(patch).every(k => all.includes(k)), 'Sky edited an unlisted setting ' + Object.keys(patch).join(','))
    assert.ok(await host.evaluate((el) => !el.signals.some(([type]) => type.endsWith('audio'))))
    // A second hand can keep the wind still while the panorama moves.
    // Undo restores the old pivot without tuning that stationary dial.
    await host.evaluate(el => {
      const target = { key: 'wind', low: -1, home: 0, high: 1, at: 50, curve: 1 }
      el.held = new Map([['wind', { valueIn: () => .7 }]])
      el.settings = { ...el.settings, sky: 'Sunlight', backdrop: 'Landscape', skyYaw: 0, wind: 0,
        octopus: { source: 'skyYaw', targets: [target] } }
    })
    await plane.press('ArrowRight')
    assert.equal(await read('skyYaw'), -1)
    assert.equal(await read('wind'), 0)
    assert.notEqual((await read('octopus')).targets[0].at, 50)
    await host.evaluate(el => { el.held = undefined })
    await undo.click()
    assert.equal(await read('skyYaw'), 0)
    assert.equal((await read('octopus')).targets[0].at, 50)
    assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1)).sort()), ['octopus', 'skyYaw'])
    await plane.press('ArrowRight')
    await host.evaluate(el => { el.settings = window.model.applyPatch(el.settings, { wind: .32 }) })
    assert.ok(await undo.isDisabled(), 'a later arm edit supersedes the panorama undo')
    console.log('Skybox gestures, presets, undo, responsive layout, routing, pins and Orrery passed')
  } finally {
    await host.evaluate((el) => el.remove())
    await page.setViewportSize(size)
  }
  const explorer = explorerRows(page), { el, search } = explorer
  await search.fill('SKYYB0X1000')
  const sky = await page.evaluate(() => window.model.instruments.skybox)
  const keys = await explorer.found()
  assert.equal(keys[0], 'backdrop')
  assert.deepEqual(keys.slice().sort(), sky.keys.slice().sort())
  const jump = explorer.button('Apps › SKYYB0X1000 · Skybox')
  await el.evaluate((el) =>
    el.addEventListener(
      'open-apps',
      (e) => {
        el.testDestination = e.detail
      },
      { once: true },
    ),
  )
  await jump.click()
  assert.equal(await el.evaluate((el) => el.testDestination), 'backdrop')
  await search.fill('Sun azimuth')
  await explorer.button('Apps › Orrery · Sun azimuth').waitFor()
  await search.press('Escape')
}
