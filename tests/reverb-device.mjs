import assert from 'node:assert/strict'

// Drive the real Lit controls in the interface fixture. The test supplies
// scene geometry, but no audio context, media grants or connected speakers.
export async function checkReverbDevice(page) {
  const host = page.locator('#reverb-test')
  await page.evaluate(() => {
    const { defaults, areaResponse, updateWindowStyle, palette } = window.model
    const device = document.createElement('reverb-device')
    device.id = 'reverb-test'
    device.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(930px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    device.theme = (name) => updateWindowStyle(device.style, { ...defaults, ...palette(name), theme: name })
    device.theme('Lagoon')
    device.pins = []
    device.enabled = true
    device.writes = []
    device.signals = []
    device.settings = { ...defaults, region: 'Cavern', audioTempo: 120, audioLevel: 23,
      audioMixFallsSolo: 1, audioMixFallsTapeB: -6, audioMixFallsDry: -60, routes: { audioTail: 4 } }
    const chain = { base: () => device.baseSettings ?? device.settings }
    device.addEventListener('get-chain', (event) => event.detail(chain))
    device.addEventListener('tune', ({ detail }) => {
      device.writes.push(detail)
      device.settings = { ...device.settings, ...detail }
      chain.area = areaResponse(device.settings)
    })
    for (const type of ['map-lfo', 'pin-setting', 'toggle-audio', 'get-audio'])
      device.addEventListener(type, ({ detail }) => device.signals.push([type, detail]))
    document.body.append(device)
  })
  const button = (name) => host.getByRole('button', { name, exact: true })
  const dial = (name) => host.getByRole('slider', { name, exact: true })
  const field = (name) => host.getByRole('combobox', { name, exact: true })
  const read = (key) => host.evaluate((el, field) => el.settings[field], key)
  const writes = () => host.evaluate((el) => el.writes.length)
  const inspect = (key) => host.evaluate((el, field) => el.inspect(field), key)
  const preset = field('Reverb preset')
  const apply = button('Apply Reverb preset')
  const room = field('Reverb space')
  const scope = host.locator('reverb-scope')
  const signal = host.locator('.signal')
  const area = dial('Area blend')
  const toggle = button('Use scene reflections')
  const load = async (name) => {
    const count = await writes()
    await preset.selectOption({ label: name })
    assert.equal(await writes(), count + 1)
    assert.equal(await preset.inputValue(), name)
    assert.equal(await apply.count(),0)
  }

  try {
    assert.match(await signal.innerText(), /Return B · Reverb/)
    assert.equal(await dial('Listening depth').count(), 0)
    assert.equal(await dial('Modulation rate').count(), 0)
    await inspect('audioImmersion')
    await dial('Listening depth').waitFor()
    await inspect('audioWanderRate')
    await dial('Modulation rate').waitFor()
    await inspect(undefined)
    await preset.focus()
    await preset.press('Escape')
    assert.equal(await preset.inputValue(), '')
    assert.equal(await writes(), 0)

    // Every preset is a single scoped write. A scene program keeps both
    // the impulse and modulation rate from the last impulse program.
    const programs = await preset.locator('optgroup option').allTextContents()
    assert.equal(programs.length, 17)
    for (const name of programs) {
      const before = [await read('audioRoom'), await read('audioWanderRate')]
      await load(name)
      if (await read('audioArea')) {
        assert.deepEqual([await read('audioRoom'), await read('audioWanderRate')], before)
        assert.equal(await room.count(), 0)
      }
      assert.equal(await read('audioLevel'), 23)
      assert.equal(await read('audioTempo'), 120)
      assert.equal(await read('audioMixFallsTapeB'), -6)
      assert.deepEqual(await read('routes'), { audioTail: 4 })
    }

    await load('’80s kit')
    assert.equal(await room.inputValue(), '11')
    assert.match(await scope.locator('header').innerText(), /395 ms/)
    assert.match(await scope.locator('footer').innerText(), /L\s+63 ms\s+R\s+63 ms/)
    assert.equal(await room.locator('optgroup').count(), 6)
    const outlines = new Set()
    for (const id of [12, 13, 14, 15, 16, 17, 18, 19, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      await room.selectOption(String(id))
      assert.deepEqual(await host.evaluate((el) => el.writes.at(-1)), { audioRoom: id })
      const path = await scope.locator('.outline').getAttribute('d')
      assert.doesNotMatch(path, /NaN|undefined/)
      outlines.add(path)
    }
    assert.equal(outlines.size, 20)
    await room.selectOption('3')
    await dial('Room size').press('End')
    assert.match(await scope.locator('header').innerText(), /20.28 s cap/)
    await button('Pin Reverb space').click()
    await button('LFO D · Reverb space').click()
    await button('Sidechain · Tail extension').click()
    assert.deepEqual(await host.evaluate((el) => el.signals), [
      ['pin-setting', 'audioRoom'],
      ['map-lfo', { key: 'audioRoom', bit: 8 }],
      ['map-lfo', { key: 'audioTail', bit: 16 }],
    ])

    await load('Endless observatory')
    assert.equal(await read('audioTail'), 60)
    assert.match(await scope.locator('header').innerText(), /60 s/)
    await dial('Tail extension').press('ArrowLeft')
    assert.equal(await read('audioTail'), 59.9)
    assert.equal(await preset.inputValue(), '')
    await button('Edit value · Tail extension').click()
    const exact = host.getByLabel('Exact value · Tail extension')
    await exact.fill('21.125')
    await exact.press('Enter')
    assert.equal(await read('audioTail'), 21.125)

    const before = await writes()
    const box = await dial('Tail extension').boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 30, { steps: 4 })
    await page.mouse.up()
    assert.ok(await writes() >= before + 2)
    assert.ok(await read('audioTail') > 21.125)
    await dial('Tail extension').dblclick()
    assert.equal(await read('audioTail'), 0)
    assert.equal(await dial('Reverb mix').count(), 0)
    await host.evaluate(el=>{el.settings={...el.settings,audioTapeBMute:1}})
    assert.match(await signal.innerText(), /Muted/)
    await host.evaluate(el=>{el.settings={...el.settings,audioTapeBMute:0}})
    assert.match(await signal.innerText(), /Reverb/)

    await toggle.press('Space')
    assert.equal(await read('audioArea'), 100)
    assert.equal(await room.count(), 0)
    assert.equal(await scope.locator('.outline').count(), 0)
    assert.equal(await scope.locator('.reflection').count(), 6)
    await host.locator('echo-map').getByRole('button', { name: 'Height', exact: true }).click()
    await inspect('audioRoom')
    assert.equal(await room.inputValue(), '19')
    assert.equal(await read('audioArea'), 100)
    await inspect(undefined)
    await area.press('ArrowLeft')
    assert.equal(await read('audioArea'), 99.9)
    assert.equal(await room.inputValue(), '19')
    await host.evaluate((el) => {
      el.baseSettings = el.settings
      el.settings = { ...el.settings, audioArea: 0, audioWander: 0 }
    })
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
    assert.equal(await dial('Listening depth').count(), 1)
    assert.equal(await dial('Modulation rate').count(), 1)
    await host.evaluate((el) => {
      el.settings = el.baseSettings
      delete el.baseSettings
    })
    await toggle.click()
    assert.equal(await read('audioArea'), 0)
    await toggle.click()
    assert.equal(await read('audioArea'), 99.9)

    const overflow = await host.evaluate((el) => {
      const result = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [1080, 930, 790, 710, 550, 390, 300, 280, 242]) {
          el.style.width = `${width}px`
          for (const node of [el, ...el.shadowRoot.querySelectorAll('section, flow-slider, .console, reverb-scope, preset-picker, environmental-meter')]) {
            if (node.scrollWidth > node.clientWidth + 1)
              result.push([theme, width, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
          }
        }
      }
      return result
    })
    assert.deepEqual(overflow, [])
    assert.equal(await host.evaluate((el) => el.signals.length), 3)
    console.log('Reverb presets, impulse previews, scene blend, routing and responsive layout passed')
  } finally {
    await host.evaluate((el) => el.remove())
  }
}
