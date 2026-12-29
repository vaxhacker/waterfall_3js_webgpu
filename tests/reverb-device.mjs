import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Drive the real Lit controls in the interface fixture. The test supplies
// scene geometry, but no audio context, media grants or connected speakers.
export async function checkReverbDevice(page) {
  const host = page.locator('#reverb-test')
  await page.evaluate(() => {
    const { defaults, areaResponse, updateWindowStyle, palette } = window.model
    const device = document.createElement('reverb-device')
    device.id = 'reverb-test'
    device.style.cssText =
      'position:fixed;inset:0 auto auto 0;width:min(930px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    device.theme = (name) => updateWindowStyle(device.style, { ...defaults, ...palette(name), theme: name })
    device.theme('Lagoon')
    device.pins = []
    device.enabled = true
    device.writes = []
    device.signals = []
    device.settings = {
      ...defaults,
      region: 'Cavern',
      audioTempo: 120,
      audioLevel: 23,
      audioMixFallsSolo: 1,
      audioMixFallsTapeB: -6,
      audioMixFallsDry: -60,
      routes: { audioTail: 4 },
    }
    const chain = new window.model.Sidechain(() => undefined, () => device.baseSettings ?? device.settings)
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
    assert.equal(await apply.count(), 0)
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

    const slot = host.locator('.motion .pair > :last-child')
    const idle = await slot.boundingBox()
    assert.match(await slot.innerText(), /Raise Mod depth/)
    const savedRate = await read('audioWanderRate')
    await dial('Mod depth').press('ArrowRight')
    await dial('Modulation rate').waitFor()
    const active = await slot.boundingBox()
    assert.ok(Math.abs(active.x - idle.x) <= 1 && Math.abs(active.width - idle.width) <= 1)
    await dial('Mod depth').press('Home')
    assert.equal(await dial('Modulation rate').count(), 0)
    assert.equal(await read('audioWanderRate'), savedRate)

    // Every preset is a single scoped write. A scene program keeps both
    // the impulse and modulation rate from the last impulse program.
    const programs = await preset.locator('optgroup option').allTextContents()
    assert.equal(programs.length, 28)
    assert.deepEqual(await preset.locator('optgroup[label="Vintage spaces"] option').allTextContents(),
      ['Hall at dusk', 'Steel mist', 'Spring runoff', 'Flash flood'])
    const digital = 'optgroup[label="1980s digital"] option'
    assert.deepEqual(await preset.locator(digital).allTextContents(), ['’80s kit', 'Reverse hit', 'Stepped bloom', 'Neon hall'])
    assert.equal(await room.locator(digital).count(), 4)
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

    const beats = dial('Beat delay')
    await beats.press('End')
    assert.equal(await read('audioDelayBeats'), 8)
    assert.equal(await beats.getAttribute('aria-valuetext'), '1 beat · 500 ms')
    await beats.press('ArrowLeft')
    await host.getByRole('button', { name: 'Shorter · Beat delay', exact: true }).click()
    assert.equal(await read('audioDelayBeats'), 6)
    await load('Spring runoff')
    assert.equal(await read('audioTankModel'), 3)
    assert.equal(await read('audioTankValve'), 1)
    await host.locator('.socket[data-hot]').filter({ hasText: '12AX7' }).waitFor()
    assert.equal(await scope.locator('.outline').count(), 0)
    assert.match(await scope.locator('header').innerText(), /Decay\s+2.1 s/)
    const vintage = field('Vintage space')
    await vintage.click()
    await host.getByRole('option', { name: 'Gated bloom', exact: true }).click()
    assert.match(await scope.locator('header').innerText(), /Gate\s+206 ms/)
    await dial('Tank blend').press('Home')
    assert.equal(await read('audioTankBlend'), 0)
    assert.equal(await scope.locator('.outline').count(), 1)
    assert.equal(await scope.locator('g.tank').count(), 0)
    await load('Flash flood')
    assert.match(await scope.locator('header').innerText(), /Gate\s+141 ms/)
    await load('Stepped bloom')
    assert.equal(await read('audioTankModel'), 0)
    assert.equal(await room.inputValue(), '13')
    assert.equal(await host.locator('.family[data-active]').count(), 1)
    assert.match(await scope.locator('header').innerText(), /1.15 s/)
    await load('’80s kit')
    await host.screenshot({ path: '.cache/reverb-return.png' })
    assert.equal(await room.inputValue(), '11')
    assert.match(await scope.locator('header').innerText(), /395 ms/)
    assert.match(await scope.locator('footer').innerText(), /L\s+63 ms\s+R\s+63 ms/)
    assert.equal(await room.locator('optgroup').count(), 7)
    const outlines = new Set()
    for (const id of [12, 13, 14, 15, 16, 17, 18, 19, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      await room.selectOption(String(id))
      assert.deepEqual(await host.evaluate((el) => el.writes.at(-1)), { audioRoom: id })
      const path = await scope.locator('.outline').getAttribute('d')
      assert.doesNotMatch(path, /NaN|undefined/)
      outlines.add(path)
    }
    assert.equal(outlines.size, 20)
    await load('Wandering hall')
    assert.equal(await room.inputValue(), '20')
    assert.match(await scope.locator('header').innerText(), /Network.*4.8 s/i)
    assert.equal(await scope.locator('.outline').count(), 0)
    const evolving = field('Evolving IR')
    await evolving.selectOption({ label: 'Second space' })
    assert.equal(await field('Second impulse').locator('option').count(), 20)
    await field('Second impulse').selectOption('12')
    assert.equal(await read('audioIRTarget'), 12)
    await dial('IR morph').press('End')
    assert.equal(await read('audioIRMorph'), 100)
    await dial('IR position').press('ArrowRight')
    await dial('IR granulation').press('ArrowRight')
    assert.equal(await read('audioIRPosition'), .1)
    assert.equal(await read('audioIRGrain'), .1)
    await evolving.selectOption({ label: 'Live capture' })
    await button('Hold capture').click()
    await button('Spectral freeze').click()
    assert.equal(await read('audioIRHold'), 1)
    assert.equal(await read('audioIRFreeze'), 1)
    assert.equal(await read('audioRoom'), 20)
    assert.deepEqual(await host.evaluate(el => {
      const failures = []
      for (const w of [930, 460, 320, 255]) {
        el.style.width = w + 'px'
        for (const node of el.shadowRoot.querySelectorAll('.ir, .ir > *, .ir-controls > *'))
          if (node.scrollWidth > node.clientWidth + 1) failures.push([node.className, w, node.scrollWidth, node.clientWidth])
      }
      el.style.width = 'min(930px,100vw)'
      return failures
    }), [])
    await evolving.selectOption({ label: 'Off' })
    await dial('Decay').press('Home')
    assert.match(await scope.locator('header').innerText(), /4.8 s/)
    await load('’80s kit')
    await room.selectOption('3')
    await dial('Room size').press('End')
    assert.match(await scope.locator('header').innerText(), /12.00 s cap|12 s cap/)
    await button('Pin Reverb space').click()
    await button('LFO D · Reverb space').click()
    await checkSidechain(button('Sidechain · Tail extension'), 'audioTail')
    const roomSignals = [
      ['pin-setting', 'audioRoom'],
      ['map-lfo', { key: 'audioRoom', bit: 8 }],
    ]
    assert.deepEqual(await host.evaluate((el) => el.signals), roomSignals)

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
    assert.ok((await writes()) >= before + 2)
    assert.ok((await read('audioTail')) > 21.125)
    await dial('Tail extension').dblclick()
    assert.equal(await read('audioTail'), 0)
    assert.equal(await dial('Reverb mix').count(), 0)
    await host.evaluate((el) => {
      el.settings = { ...el.settings, audioTapeBMute: 1 }
    })
    assert.match(await signal.innerText(), /Muted/)
    await host.evaluate((el) => {
      el.settings = { ...el.settings, audioTapeBMute: 0 }
    })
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

    // The same rack stays mounted while its visit and live sample change.
    await host.evaluate(el => {
      el.banks = [{}, {}]
      el.editVisit = el.banks[0]
      el.authored = { ...el.settings, audioArea: 23, audioRoom: 4, audioReturnReverbBypass: 0 }
      el.settings = { ...el.settings, audioArea: 42, audioReturnReverbBypass: 1 }
    })
    assert.equal(await room.inputValue(), '4')
    assert.equal(await host.getByRole('switch', { name: 'Reverb', exact: true }).getAttribute('aria-checked'), 'true')
    assert.match(await signal.innerText(), /Bypassed/)
    await toggle.click()
    assert.equal(await read('audioArea'), 0)
    await host.evaluate(el => {
      el.authored = undefined
      el.editVisit = el.banks[1]
      el.settings = { ...el.settings, audioReturnReverbBypass: 0 }
    })
    await toggle.click()
    assert.equal(await read('audioArea'), 100, 'a new bank starts with the full scene')
    await host.evaluate(el => { el.settings = { ...el.settings, audioArea: 78 } })
    await toggle.click()
    for (const [bank, amount] of [[0, 23], [1, 78]]) {
      await host.evaluate((el, bank) => { el.editVisit = el.banks[bank] }, bank)
      await toggle.click()
      assert.equal(await read('audioArea'), amount)
      await toggle.click()
    }
    await host.evaluate(el => { el.editVisit = undefined })
    await toggle.click()
    assert.equal(await read('audioArea'), 99.9)

    assert.deepEqual(await host.evaluate((el) => el.signals), roomSignals, 'changing Area banks must leave the mappings alone')

    const checkWidths = () =>
      host.evaluate((el) => {
        const previous = el.style.cssText
        const result = []
        for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
          el.theme(theme)
          for (const width of [1080, 930, 790, 710, 550, 390, 300, 280, 242]) {
            el.style.width = `${width}px`
            for (const node of [
              el,
              ...el.shadowRoot.querySelectorAll(
                'section, flow-slider, .console, reverb-scope, preset-picker, environmental-meter',
              ),
            ]) {
              if (node.scrollWidth > node.clientWidth + 1)
                result.push([theme, width, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
            }
          }
        }
        el.style.cssText = previous
        return result
      })
    assert.deepEqual(await checkWidths(), [])

    // The optional room needs the local addresses everywhere, including
    // preset recall, individual reflections, the preview and both link types.
    const start = await writes()
    await host.evaluate((el) => {
      el.track = 'Birds'
      el.settings = { ...el.settings, audioFxBirdsReverbMix: 27, audioFxBirdsRoom: 5 }
      el.addEventListener('get-audio', (event) =>
        event.detail({
          ping(test) {
            el.audition = { track: test.track, delay: test.area.predelay }
            return true
          },
        }),
      )
    })
    assert.equal(await writes(), start)
    const local = field('Reverb insert preset')
    assert.equal(await room.inputValue(), '5')
    await local.selectOption({ label: 'Steel mist' })
    assert.equal(await read('audioFxBirdsTankModel'), 2)
    assert.equal(await read('audioFxBirdsTankValve'), 2)
    assert.equal(await read('audioFxBirdsReverbMix'), 27)
    assert.equal(await read('audioTankModel'), 0)
    await local.selectOption({ label: '’80s kit' })
    assert.match(await scope.locator('header').innerText(), /395 ms/)
    await button('Pin Reverb space').click()
    await button('LFO B · Reverb mix').click()
    await checkSidechain(button('Sidechain · Reverb bypass'), 'audioFxBirdsReverbBypass')
    await button('Edit value · Tail extension').click()
    await host.getByLabel('Exact value · Tail extension').fill('11.125')
    await host.getByLabel('Exact value · Tail extension').press('Enter')
    assert.equal(await read('audioFxBirdsTail'), 11.125)
    assert.match(await scope.locator('header').innerText(), /11.13 s/)
    await local.selectOption({ label: 'Stone chamber' })
    assert.equal(await read('audioFxBirdsRoom'), 11)
    assert.equal(await read('audioFxBirdsReverbMix'), 27)
    await dial('Pre-delay').press('End')
    const map = host.locator('echo-map')
    await map.getByRole('button', { name: 'Ping mix', exact: true }).click()
    const ping = await host.evaluate((el) => el.audition)
    assert.equal(ping.track, 'Birds')
    assert.equal(ping.delay, 1)
    assert.equal(await read('audioArea'), 99.9)
    assert.equal(await read('audioRoom'), 19)
    assert.equal(await read('audioTail'), 0)
    assert.ok(
      await host.evaluate(
        (el, start) =>
          el.writes.slice(start).every((patch) => Object.keys(patch).every((key) => key.startsWith('audioFxBirds'))),
        start,
      ),
    )
    assert.deepEqual(await host.evaluate((el) => el.signals.slice(2, 4)), [
      ['pin-setting', 'audioFxBirdsRoom'],
      ['map-lfo', { key: 'audioFxBirdsReverbMix', bit: 2 }],
    ])
    await area.press('ArrowLeft')
    await host.evaluate((el) => {
      el.scrollTop = 0
    })
    await host.screenshot({ path: '.cache/reverb-insert-scene.png' })
    assert.deepEqual(await checkWidths(), [])
    await local.selectOption({ label: 'Endless observatory' })
    for (const width of [930, 650, 390, 245]) {
      await host.evaluate((el, width) => {
        el.style.width = width + 'px'
        el.style.maxHeight = 'none'
        el.theme(width === 650 ? 'Windows 3.11' : 'Lagoon')
        el.scrollTop = 0
      }, width)
      await host.screenshot({ path: '.cache/reverb-insert-' + width + '.png' })
    }
    // A selected rack can see a different survey from the main simulation.
    // The return, the local insert and the click must all agree with the scope.
    await host.evaluate(el => {
      const { areaResponse } = window.model
      el.remove()
      el.style.width = '930px'
      el.style.maxHeight = '100dvh'
      el.track = undefined
      el.editVisit = {}
      el.settings = { ...el.settings, audioArea: 100 }
      const area = areaResponse({ ...el.settings, audioEchoLeft: 0, audioImmersion: 0, airTemp: 34 })
      el.deck = { area, ping: test => { el.heard = test.area; return true } }
      el.addEventListener('get-rack-audio', event => event.detail(() => el.deck))
      document.body.append(el)
    })
    assert.equal(await scope.locator('.reflection').count(), 5)
    assert.ok(await map.evaluate(node => node.area === document.querySelector('#reverb-test').deck.area))
    await map.getByRole('button', { name: 'Ping mix', exact: true }).click()
    assert.ok(await host.evaluate(el => el.heard === el.deck.area))
    await host.evaluate(el => {
      el.track = 'Birds'
      el.settings = { ...el.settings, audioFxBirdsArea: 100, audioFxBirdsEchoLeft: 100, audioFxBirdsImmersion: 0 }
    })
    await map.getByRole('button', { name: 'Ping mix', exact: true }).click()
    assert.ok(await host.evaluate(el => el.heard !== el.deck.area && el.heard.taps[0].gain > 0 &&
      el.heard.speed === el.deck.area.speed))
    await host.evaluate(el => {
      el.track = undefined
      el.editVisit = {}
      el.settings = { ...el.settings }
      el.deck = undefined
    })
    assert.equal(await scope.locator('.reflection').count(), 6, 'the silent global preview returns')
    assert.ok(await map.evaluate(node => node.area.taps[0].gain > 0))
    console.log('Reverb presets, impulse previews, scene blend, routing and responsive layout passed')
  } finally {
    await host.evaluate((el) => el.remove())
  }
}
