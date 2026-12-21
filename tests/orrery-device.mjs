import assert from 'node:assert/strict'

export async function checkOrrery(page) {
  const size = page.viewportSize()
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const view = document.createElement('orrery-studio')
    view.id = 'sky-test'
    view.style.cssText =
      'position:fixed;inset:0 auto auto 0;width:min(902px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    view.theme = (name) => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.pins = []
    view.settings = { ...defaults, gravity: 1.62, planetType: 'Saturn', moonType: 'Earth' }
    view.running = false
    view.time = 0
    view.reads = 0
    view.readTime = () => {
      view.reads++
      return view.time
    }
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = applyPatch(view.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'open-section', 'get-audio', 'toggle-audio'])
      view.addEventListener(type, ({ detail }) => view.signals.push([type, detail]))
    document.body.append(view)
  })
  const host = page.locator('#sky-test')
  const button = (name) => host.getByRole('button', { name, exact: true })
  const compass = host.locator('orrery-compass')
  const read = (key) => host.evaluate((el, k) => el.settings[k], key)
  const writes = () => host.evaluate((el) => el.writes.length)
  const exact = async (label, value) => {
    await button('Edit value · ' + label).click()
    const field = host.getByLabel('Exact value · ' + label, { exact: true })
    await field.fill(String(value))
    await field.press('Enter')
  }
  const picker = host.getByLabel('Orbit preset', { exact: true })
  const status = () => compass.locator('.meter b').textContent()
  const reads = () => host.evaluate((el) => el.reads)
  try {
    await compass.locator('svg').waitFor()
    const motion = host.getByRole('combobox',{name:'Motion',exact:true})
    const body = host.getByRole('combobox',{name:'Body',exact:true})
    const select = key=>body.selectOption(key)
    const params = () => host.locator('flow-slider').evaluateAll(el=>el.map(d=>d.param))
    assert.equal(await writes(),0)
    assert.equal(await read('orreryEnabled'),false)
    assert.equal(await status(),'Manual')
    assert.equal(await button('Apply Orbit preset').count(), 0)
    const manual = {planet:'longitude',moon:'moonX',B:'sunBAzimuth',C:'sunCAzimuth',lunar:'lunarAzimuth',sun:'sun'}
    for(const [id,key] of Object.entries(manual)){
      await select(id)
      assert.ok((await params()).includes(key),id)
      assert.equal(await writes(),0)
    }
    await motion.selectOption('Orbit')
    assert.equal(await read('orreryEnabled'),true)
    assert.equal(await read('orreryPhaseLock'),true)
    const controls = new Set()
    for(const id of Object.keys(manual)){
      await select(id)
      for(const key of await params()) if(key.startsWith('orrery')) controls.add(key)
    }
    assert.deepEqual([...controls].sort(), await page.evaluate(()=>Object.keys(window.model.controls).filter(k=>k.startsWith('orrery')).sort()))
    assert.equal(await writes(),1)
    await select('moon')
    for (const width of [902, 810, 755, 652, 490, 390, 320, 270, 245]) {
      await page.setViewportSize({ width, height: 800 })
      if (width === 652) await host.evaluate((el) => el.theme('Aero glass'))
      if ([902, 390].includes(width) || process.env.ORRERY_CAPTURE)
        await host.screenshot({ path: '.cache/orrery-' + width + '.png' })
      const result = await host.evaluate((el) => {
        const items = [
          el,
          ...el.shadowRoot.querySelectorAll(
            '.instrument,section,header,footer,main,flow-slider,.pair,orrery-compass',
          ),
        ]
        const issues = items
          .filter((n) => n.clientWidth + 1 < n.scrollWidth)
          .map((n) => n.param || n.className || n.localName)
        return [issues, el.scrollHeight]
      })
      assert.deepEqual(result[0], [], 'clipped at ' + width + ': ' + result[0].join(', '))
      if (width === 902) assert.ok(result[1] < 716)
    }
    await page.setViewportSize(size)
    assert.equal(await writes(), 1)
    assert.deepEqual(await host.evaluate(el=>el.signals),[])
    await exact('North',48)
    const turn = compass.getByRole('slider', { name: 'Turn sky compass' })
    await turn.press('ArrowRight')
    assert.equal(await read('orreryBearing'), 48.1)
    const { x, y, width, height } = await turn.boundingBox()
    const cx = x + width / 2,
      cy = y + height / 2,
      r = 0.4 * width
    await page.mouse.move(cx, cy - r)
    await page.mouse.down()
    await page.mouse.move(cx + r, cy, { steps: 6 })
    await page.mouse.up()
    assert.ok(Math.abs((await read('orreryBearing')) - 138.1) < 1)
    await page.keyboard.down('Shift')
    await page.mouse.down()
    await page.mouse.move(cx, cy + r, { steps: 6 })
    await page.mouse.up()
    await page.keyboard.up('Shift')
    assert.ok(Math.abs((await read('orreryBearing')) - 147.1) < 1)
    await page.mouse.move(cx - r, cy)
    assert.ok(Math.abs((await read('orreryBearing')) - 147.1) < 1)
    await exact('Clock rate', -0.0017)
    assert.equal(await read('orreryRate'), -0.0017)
    const moonPeriod = host.locator('.moon').getByRole('slider', { name: 'Period', exact: true })
    await moonPeriod.press('Home')
    assert.equal(await read('orreryMoonPeriod'), 0.1)
    await moonPeriod.press('End')
    assert.equal(await read('orreryMoonPeriod'), 400)
    await select('sun')
    await exact('Year length', 365.256363)
    await select('moon')
    assert.equal(await read('orreryYear'), 365.256363)
    await exact('Spin', 1.00274)
    await button('Pin Moon angle').click()
    await button('LFO A · Moon angle').click()
    await button('Sidechain · Moon angle').click()
    await button('Map LFO · Pool tide').click()
    await button('LFO C · Pool tide').click()
    assert.deepEqual(await host.evaluate((el) => el.signals.slice(-4)), [
      ['pin-setting', 'orreryMoonMean'],
      ['map-lfo', { key: 'orreryMoonMean', bit: 1 }],
      ['map-lfo', { key: 'orreryMoonMean', bit: 16 }],
      ['map-lfo', { key: 'orreryTide', bit: 4 }],
    ])
    const before = await writes()
    await picker.selectOption('Totality')
    assert.equal(await writes(), before + 1)
    assert.equal(await status(), 'Paused')
    assert.equal(await read('orreryRate'), 0)
    assert.equal(await picker.inputValue(), 'Totality')
    assert.equal(await compass.locator('.event').textContent(), 'Solar eclipse 100.0%')
    await button('Half').click()
    assert.equal(await read('orreryMoonNode'), 90)
    assert.equal(await picker.inputValue(), '')
    await button('Full').click()
    assert.equal(await read('orreryMoonNode'), -180)
    await button('New').click()
    assert.equal(await read('orreryMoonNode'), 0)
    await picker.selectOption('Titan clock')
    assert.equal(await button('New').count(),0)
    await picker.selectOption('Copper moon')
    assert.match(await compass.locator('.event').textContent(), /Lunar shadow/)
    await select('planet')
    await button('Solar orbit').click()
    await select('moon')
    assert.equal(await read('orrerySolar'), true)
    assert.equal(await read('moonType'), 'Earth')
    assert.equal(await read('planetType'), 'Saturn')
    assert.equal(await read('gravity'), 1.62)
    assert.ok(
      await host.evaluate((el) =>
        el.writes.every((patch) => Object.keys(patch).every((k) => k.startsWith('orrery') || k==='sunBTrack' || k==='sunCTrack')),
      ),
    )
    await host.evaluate((el) => {
      el.running = true
    })
    await compass.getByText('Held', { exact: true }).waitFor()
    const still = await reads()
    await page.waitForTimeout(195)
    assert.equal(await reads(), still)
    await picker.selectOption('Twin arcs')
    await compass.getByText('Live', { exact: true }).waitFor()
    const playing = await reads()
    await host.evaluate((el) => {
      el.time = 200
    })
    await compass.getByText('Day 0.100', { exact: true }).waitFor()
    assert.ok((await reads()) > playing)
    await host.evaluate((el) => {
      el.settings = { ...el.settings, routes: { orreryMoonMean: 1, orreryTide: 4 } }
      el.live = { ...el.settings, orreryMoonMean: 109.3, orreryTide: 0.13, orreryRate: -0.005 }
    })
    await compass.getByText('Reverse', { exact: true }).waitFor()
    assert.equal(await host.locator('.dial > output').textContent(), '→ 109.3°')
    assert.equal(await host.locator('.rail > output').textContent(),'→ 0.13m')
    assert.equal(await read('orreryMoonMean'), 46)
    if (process.env.ORRERY_CAPTURE) await host.screenshot({ path: '.cache/orrery-mapped.png' })
    await host.evaluate((el) => {
      el.style.display = 'none'
    })
    await page.waitForTimeout(120)
    const hidden = await reads()
    await page.waitForTimeout(196)
    assert.equal(await reads(), hidden)
    assert.ok(await host.evaluate((el) => !el.signals.some(([name]) => name.endsWith('audio'))))
    console.log('Orrery manual and orbital controls, instant programs, geometry, routing and meter passed')
  } finally {
    await host.evaluate((el) => el.remove())
    await page.setViewportSize(size)
  }
}
