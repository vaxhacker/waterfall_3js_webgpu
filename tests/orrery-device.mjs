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
    const setMode = async (label)=>host.getByRole('radio',{name:label,exact:true}).check()
    assert.equal(await host.locator('[aria-label="Body"],[aria-label="Surface controls"]').count(),0)
    const measure = () => host.evaluate(el => {
      const rect = node => {
        const {x, y, width, height} = node.getBoundingClientRect()
        return [x,y,width,height].map(Math.round)
      }
      return [rect(el),rect(el.shadowRoot.querySelector('orrery-compass').shadowRoot.querySelector('svg')),rect(el.shadowRoot.querySelector('footer'))]
    })
    const tab = name => host.getByRole('tab', { name, exact: true }).click()
    const params = () => host.locator('flow-slider').evaluateAll(el=>el.map(d=>d.param))
    const all = [
      ['Sun', 'sun', 'elevation', 'sunRadius'],
      ['Moon', 'moonX', 'moonY', 'moonPhase', 'moonClearance'],
      ['Planet', 'longitude', 'latitude', 'planet'],
      ['Clouds & rings', 'rings', 'stormEye', 'limbHue'],
      ['Extra suns', 'sunBAzimuth', 'sunCAzimuth'], ['Great moon', 'lunarAzimuth'],
    ]
    const disc = () => compass.locator('svg').boundingBox()
    const manualDisc = await disc()
    assert.ok(manualDisc.width >= 280 && manualDisc.height >= 275)
    assert.equal(await writes(),0)
    assert.equal(await read('orreryEnabled'),false)
    assert.equal(await status(),'Manual')
    assert.equal(await button('Apply Orbit preset').count(), 0)
    for (const [name, ...keys] of all) {
      await tab(name)
      assert.deepEqual(await disc(), manualDisc)
      const fields = await params()
      assert.equal(new Set(fields).size, fields.length)
      for (const key of keys) assert.ok(fields.includes(key),key)
    }
    await tab('Sun')
    assert.ok(await host.evaluate(el => el.scrollHeight < 640))
    await setMode('Orbit')
    assert.equal(await read('orreryEnabled'),true)
    assert.equal(await read('orreryPhaseLock'),true)
    const controls = new Set()
    for (const [name] of all) {
      await tab(name)
      assert.deepEqual(await disc(), manualDisc)
      for(const key of await params()) if(key.startsWith('orrery')) controls.add(key)
    }
    await tab('Moon')
    await host.evaluate(el => { el.settings = { ...el.settings, orreryPhaseLock: false } })
    assert.ok((await params()).includes('orreryShadow'))
    controls.add('orreryShadow')
    await host.evaluate(el => { el.settings = { ...el.settings, orreryPhaseLock: true } })
    await tab('Sun')
    assert.deepEqual([...controls].sort(), await page.evaluate(()=>Object.keys(window.model.controls).filter(k=>k.startsWith('orrery')).sort()))
    assert.equal(await writes(),1)
    for (const width of [902, 810, 755, 652, 490, 390, 320, 270, 245]) {
      await page.setViewportSize({ width, height: 800 })
      if (width === 652) await host.evaluate((el) => el.theme('Aero glass'))
      if ([902, 390].includes(width) || process.env.ORRERY_CAPTURE)
        await host.screenshot({ path: '.cache/orrery-' + width + '.png' })
      // A body-specific program used to move the Orbit select into a
      // different responsive layout. Test the native select itself.
      const position = async () => [await picker.boundingBox(), await disc()]
      const geometry = await position()
      for (const [name] of all) {
        await tab(name)
        assert.deepEqual(await position(), geometry, name + ' moved selection at ' + width)
      }
      await tab('Sun')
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
      if (width === 902) {
        const [frame,disc,clock]=await measure()
        assert.ok(clock[1]+clock[3]-frame[1]<725, JSON.stringify([frame,disc,clock]))
        assert.ok(result[1] <= frame[3] + 1)
      }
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
    await exact('Year length', 365.256363)
    assert.equal(await read('orreryYear'), 365.256363)
    await tab('Moon')
    const moonPeriod = host.locator('.moon').getByRole('slider', { name: 'Period', exact: true })
    await moonPeriod.press('Home')
    assert.equal(await read('orreryMoonPeriod'), 0.1)
    await moonPeriod.press('End')
    assert.equal(await read('orreryMoonPeriod'), 400)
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
    assert.ok(await button('New').isDisabled())
    await picker.selectOption('Copper moon')
    assert.match(await compass.locator('.event').textContent(), /Lunar shadow/)
    await tab('Planet')
    await button('Solar orbit').click()
    await tab('Moon')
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
    assert.equal(await host.locator('.moon .dial > output').textContent(), '→ 109.3°')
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
    await host.evaluate(el=>{el.style.display='';el.live=undefined})
    await setMode('Manual')
    assert.equal(await read('orreryEnabled'),false)
    assert.equal(await status(),'Manual')
    await setMode('Orbit')
    assert.equal(await read('orreryEnabled'),true)
    await tab('Sun')
    assert.equal(await host.getByLabel('Sunlight preset').count(), 0)
    assert.equal(await host.getByLabel('Ice preset').count(), 0)
    const placement = host.getByLabel('Position preset', { exact:true })
    assert.equal(await placement.count(), 0)
    const fixed = () => host.evaluate(el => window.model.instruments.suno.keys.map(key => el.settings[key]))
    const prior = await fixed()
    const anchor = await picker.boundingBox()
    const compassBox = await disc()
    await setMode('Manual')
    await placement.selectOption('Last rays')
    assert.equal(await placement.inputValue(), 'Last rays')
    assert.deepEqual(await Promise.all(['sun','elevation','sunRadius'].map(read)), [21,7,1])
    const chosen = await writes()
    await placement.selectOption('Last rays')
    assert.equal(await writes(), chosen)
    assert.deepEqual(await picker.boundingBox(), anchor)
    assert.deepEqual(await disc(), compassBox)
    await host.screenshot({ path: '.cache/orrery-placement.png' })
    for (const name of await picker.locator('option').evaluateAll(items => items.map(el => el.value).filter(Boolean))) {
      await picker.selectOption(name)
      assert.equal(await picker.inputValue(), name)
      assert.deepEqual(await fixed(), prior)
      assert.deepEqual(await picker.boundingBox(), anchor)
      assert.deepEqual(await disc(), compassBox)
      assert.deepEqual(await Promise.all(['sun','elevation','sunRadius'].map(read)), [21,7,1])
      if (name === 'Totality') await host.screenshot({ path: '.cache/orrery-eclipse.png' })
    }
    const missed = await host.evaluate(async el => {
      const missed = []
      for (const [orreryEnabled,orreryPhaseLock] of [[false, true], [true, true], [true, false]]) {
        el.settings = { ...el.settings, orreryEnabled, orreryPhaseLock }
        for (const key of window.model.instruments.orrery.keys)
          if (!await el.reveal(key)) missed.push([key,orreryEnabled,orreryPhaseLock])
      }
      return missed
    })
    assert.deepEqual(missed, [])
    console.log('Orrery manual and orbital controls, instant programs, geometry, routing and meter passed')
  } finally {
    await host.evaluate((el) => el.remove())
    await page.setViewportSize(size)
  }
  await checkSkyHandles(page)
}

async function checkSkyHandles(page) {
  const view = page.locator('#handle-test')
  const dial = view.locator('orrery-compass')
  const marker = id => dial.locator(`.marker[data-body="${id}"]:not(.phase)`)
  const mount = async (scene, patch = {}) => {
    await page.evaluate(({scene, patch}) => {
      document.getElementById('handle-test')?.remove()
      const { defaults, presets, preset, applyPatch, updateWindowStyle } = window.model
      const el = document.createElement('orrery-studio')
      const index = presets.findIndex(p => p.name === scene)
      if (scene && index < 0) throw Error('No scene ' + scene)
      el.settings = { ...(scene ? preset(index) : defaults), ...patch }
      el.id = 'handle-test'
      el.style.cssText = 'position:fixed;left:0;top:0;width:min(902px,100vw);max-height:100dvh;overflow:auto;z-index:900'
      updateWindowStyle(el.style, el.settings)
      el.readTime = () => 41
      el.writes = []
      el.pins = []
      el.addEventListener('tune', ({ detail }) => {
        el.writes.push(detail)
        el.settings = applyPatch(el.settings, detail)
      })
      document.body.append(el)
    }, {scene,patch})
    await dial.locator('svg').waitFor()
  }
  const settings = () => view.evaluate(el => JSON.stringify(el.settings))
  const writes = () => view.evaluate(el => el.writes.splice(0))
  const drag = async (id, cancel = false) => {
    const handle = marker(id)
    const plate = await dial.locator('svg').boundingBox()
    const p = await handle.boundingBox()
    const ox = plate.x + plate.width / 2
    const oy = plate.y + plate.height * 173 / 348
    const x = (p.x + p.width / 2 - ox) / plate.width
    const y = (p.y + p.height / 2 - oy) / plate.height
    await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2)
    await page.mouse.down()
    // A physical 30° turn and a small pull towards the pivot.
    for (let i = 1; i <= 6; i++) {
      const a = i * Math.PI / 36
      const scale = 1 - i * .022
      await page.mouse.move(ox + (x * Math.cos(a) - y * Math.sin(a)) * plate.width * scale,
        oy + (y * Math.cos(a) + x * Math.sin(a)) * plate.height * scale)
    }
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
  }
  try {
    for (const [scene, id, title, fields] of [
      ['Lunar Falls', 'planet', 'Earth', ['longitude','latitude']],
      ['The Dreaming Reef', 'planet', 'Earth', ['longitude','latitude']],
      ['Amber Downpour', 'planet', 'Saturn', ['orreryPlanetNode','orreryPlanetInclination','orreryPlanetPeri']],
      ['Two Dawns at Longdendale', 'B', 'Sun B', ['sunBAzimuth','sunBAlt']],
    ]) {
      await mount(scene)
      const before = await settings()
      assert.equal(await marker(id).getAttribute('aria-pressed'), 'true')
      assert.ok((await dial.locator('.subject').textContent()).includes(title))
      await view.screenshot({ path: '.cache/orrery-' + scene.replaceAll(' ', '-') + '.png' })
      await marker('moon').click()
      assert.equal(await dial.locator('.subject span').textContent(), 'Radius off')
      await marker(id).click()
      assert.equal(await settings(), before)
      assert.deepEqual(await writes(), [])
      await drag(id, true)
      assert.equal(await settings(), before, scene + ' escape')
      await drag(id)
      const updates = await writes()
      assert.ok(updates.length > 3 && updates.every(edit => Object.keys(edit).every(k => fields.includes(k))), scene)
      assert.notEqual(await settings(),before)
      assert.equal(await marker(id).getAttribute('aria-pressed'),'true')
    }
    const crowded = { moon: 4, planet: 8, sunBPower:.01, sunCPower:.9, lunarRadius:11, moonSpeed:0, orbitSpeed:0,
      sun: 14, moonX:14, longitude:14, sunBAzimuth:14, sunCAzimuth:14, lunarAzimuth:14,
      elevation:14, moonY:14, latitude:14, sunBAlt:14, sunCAlt:14, lunarElevation:14 }
    await mount('', crowded)
    await view.screenshot({path:'.cache/orrery-conjunction.png'})
    const fields = { sun:['sun','elevation'], moon:['moonX','moonY'], B:['sunBAzimuth','sunBAlt'],
      C:['sunCAzimuth','sunCAlt'], lunar:['lunarAzimuth','lunarElevation'], planet:['longitude','latitude'] }
    for (const [id, keys] of Object.entries(fields)) {
      const before = await settings()
      await marker(id).click()
      assert.equal(await marker(id).getAttribute('aria-pressed'), 'true')
      assert.deepEqual(await writes(), [])
      await drag(id,true)
      assert.equal(await settings(),before)
      const updates = await writes()
      assert.ok(updates.length > 2 && updates.every(edit => Object.keys(edit).every(k => keys.includes(k))),id)
    }
    await dial.locator('.phase').press('ArrowUp')
    assert.deepEqual(await writes(), [{moonY:15}])
    await mount('', {...crowded, moonY:-35, lunarElevation:-20, sky:'Moonlight'})
    await marker('moon').click()
    assert.equal(await dial.locator('.subject span').textContent(), 'Below horizon')
    await marker('moon').press('Shift+ArrowRight')
    assert.deepEqual(await writes(), [{moonX:14.1}])
    await view.screenshot({path:'.cache/orrery-below.png'})
    await mount('', { ...crowded, orreryEnabled:true, orreryPhaseLock:true, orreryDay:1.1, sunBTrack:1,
      sunCTrack:-.5, orreryLunarTrack:.8, orreryPlanetRadius:4, orreryMoonRadius:5 })
    for (const id of ['sun','moon','planet','B','C','lunar']) {
      const before = await settings()
      await drag(id,true)
      const updates = await writes()
      const allowed = id === 'sun' ? ['orrerySeason'] : id === 'moon' || id === 'planet'
        ? ['Node','Peri','Inclination'].map(k => 'orrery' + (id === 'moon' ? 'Moon' : 'Planet') + k)
        : fields[id]
      assert.ok(updates.length > 2 && updates.every(edit => Object.keys(edit).every(k => allowed.includes(k))),id)
      assert.equal(await settings(), before, id + ' orbit escape')
    }
    console.log('Orrery selectable markers passed in four saved scenes, conjunction, below horizon and tracked orbits')
  } finally {
    await view.evaluate(el => el.remove())
  }
}
