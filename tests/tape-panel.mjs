import { checkTapeService } from './tape-service-panel.mjs'
import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

// The real strip graph drives the panel's worklet meters into a silent sink.
// No WebGPU scene, loudspeaker playback or microphone is needed.
export async function checkTapePanel(page) {
  await mkdir('.cache', { recursive: true })
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1390, height: 1040 })
  await page.evaluate(async () => {
    const { defaults, audioNodes, createMixer, tapeRack, palette, updateWindowStyle } = window.model
    const ctx = new AudioContext({ sampleRate: 48000 })
    await ctx.resume()
    const nodes = audioNodes(ctx)
    const sum = nodes.gain(1), out = nodes.gain(1)
    sum.connect(out).connect(nodes.gain(0)).connect(ctx.destination)
    const rack = tapeRack(nodes, sum, out)
    const audio = createMixer(nodes, sum, rack.b.input, out, rack)
    for (const [input, frequency, amount] of [['Falls', 245, 0.12], ['Drone', 118, 0.069]]) {
      nodes.oscillator(frequency).connect(nodes.gain(amount)).connect(audio.inputs[input])
    }
    const root = document.createElement('main')
    const shell = document.createElement('studio-window')
    shell.id = 'mixer'
    shell.heading = 'Channel mixer'
    const desk = document.createElement('sound-mixer')
    desk.showAll = true
    const state = {
      root, ctx, nodes, desk, rack, audio,
      theme: (theme) => updateWindowStyle(root.style, { ...defaults, ...palette(theme), theme, desktopOpen: 0 }),
    }
    window.tapeCheck = state
    state.theme('Lagoon')
    desk.audioState = 'running'
    desk.settings = { ...defaults, audioPad: 21, audioLevel: 44, effectChains: { Master:['Tape','EQ'], TapeA:['Tape','EQ'], TapeB:['Tape','EQ'] } }
    desk.reader = audio.meterLevels
    audio.update(desk.settings)
    root.addEventListener('get-audio', (e) => e.detail({ tapeMeter: rack.read, insert: audio.insert }))
    root.addEventListener('tune', ({ detail }) => {
      desk.settings = { ...desk.settings, ...detail }
      audio.update(desk.settings)
    })
    root.addEventListener('map-lfo', (e) => { state.route = e.detail })
    root.addEventListener('route-amount', (e) => {
      desk.settings = { ...desk.settings, ...window.model.editMapping(desk.settings, e.detail) }
    })
    shell.append(desk)
    root.append(shell)
    document.body.append(root)
  })
  const mixer = page.locator('studio-window sound-mixer')
  const desk = mixer.locator('tape-studio')
  const click = (name, scope = desk) => scope.getByRole('button', { name, exact: true }).click()
  const read = (field) => mixer.evaluate((el, key) => el.settings[key], field)
  const openTape = async id => {
    await track(id).locator('.owner').click()
    await desk.evaluate(el=>el.scrollIntoView({block:'start'}))
  }
  const use = async (preset,label,name) => {
    await preset.getByRole('combobox',{name,exact:true}).selectOption({label})
    const confirm=preset.getByRole('button',{name:'Apply '+name})
    assert.equal(await confirm.count(),0)
  }
  const track=id=>mixer.locator('.console mix-strip[track="'+id+'"]')
  const setSend = async (id, key, value) => {
    const prior = await mixer.evaluate(el => el.track)
    await track(id).locator('.owner').click()
    const send = mixer.locator('.editor mix-strip[horizontal]').locator('input[data-setting="audioMix'+id+key+'"]')
    await send.focus()
    await send.evaluate((el,v)=>{el.valueAsNumber=v;el.dispatchEvent(new Event('input'))},value)
    await track(prior).locator('.owner').click()
  }
  const preset=label=>use(desk,label,'Master tape preset')
  const power=()=>desk.getByRole('switch',{name:'Tape'}).click()
  const knob = (name) => desk.getByRole('slider', { name, exact: true })
  await openTape('Master')
  assert.equal(await read('audioTapeBypass'),1)
  assert.equal(await read('audioTapeSpeed'),15)
  await preset('Master · 30')
  assert.equal(await read('audioTapeSpeed'), 30)
  await preset('Pocket tape')
  assert.equal(await read('audioTapeSpeed'), 1.875)
  await preset('Valve reel')
  assert.equal(await read('audioTapeRecordValve'), 1)
  assert.equal(await read('audioTapePlayValve'), 2)
  assert.equal(await read('audioTapeStock'), 1)
  await page.waitForFunction(() => window.tapeCheck.rack.read('Tape')?.outputL > .0001)
  await desk.getByRole('combobox', { name:'Playback valve' }).click()
  await desk.getByRole('option', {name: '12AX7', exact: true}).click()
  assert.equal(await read('audioTapePlayValve'), 1)
  assert.equal(await read('audioTapeAPlayValve'), 0)
  await preset('Studio · 15')
  assert.equal(await read('audioTapeRecordValve'), 0)
  assert.equal(await read('audioTapeStock'), 0)
  const left = desk.getByRole('meter', { name: 'Left tape output' })
  await page.waitForFunction(() => window.tapeCheck.rack.read('Tape')?.outputL > 0.001)
  await desk.locator('.metering[data-on]').waitFor()
  await desk.locator('[aria-label="Left tape output"]:not([aria-valuenow="-30.0"])').waitFor()
  assert.ok(Number(await left.getAttribute('aria-valuenow')) > -30)
  await page.mouse.move(0, 0)
  await desk.screenshot({ path: '.cache/tape-studio.png' })
  await mixer.locator('.console:has(> .channels)').screenshot({ path: '.cache/tape-strips.png' })
  await click('Meter tape input')
  assert.equal(await desk.getByRole('meter', { name: 'Left tape input' }).count(), 1)
  await power()
  assert.equal(await read('audioTapeBypass'), 1)
  await power()
  assert.equal(await read('audioTapeBypass'), 0)
  await desk.getByLabel('Standard tape speed').selectOption('7.5')
  assert.equal(await read('audioTapeSpeed'), 7.5)
  await knob('Hiss').press('ArrowUp')
  assert.equal(await read('audioTapeHiss'), 0.1)
  await click('Edit value · Tube pre')
  const typed = desk.getByLabel('Exact value · Tube pre')
  await typed.fill('6.125')
  await typed.press('Enter')
  assert.equal(await read('audioTapeTubePre'), 6.125)
  const dial = knob('Warble')
  const box = await dial.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y - 23, { steps: 4 })
  await page.mouse.up()
  assert.ok(await read('audioTapeWarble') > 30)
  await dial.dblclick()
  assert.equal(await read('audioTapeWarble'), 0)
  await click('LFO C · Flutter')
  assert.deepEqual(await page.evaluate(() => window.tapeCheck.route), { key: 'audioTapeFlutter', bit: 4 })
  await checkSidechain(desk.getByRole('button', { name: 'Sidechain · Flutter', exact:true }), 'audioTapeFlutter', 'ArrowDown')
  await click('Select Return A channel', mixer)
  await setSend('Falls','TapeA',-12)
  await use(desk,'Slow dub','Return A tape preset')
  await page.waitForFunction(() => window.tapeCheck.rack.read('TapeA')?.outputL > 0.00005)
  assert.equal(await read('audioTapeASpeed'), 7.5)
  assert.equal(await read('audioMixFallsTapeA'), -12)
  assert.equal(await read('audioTapeTubePre'), 6.125)
  await page.evaluate(() => window.tapeCheck.theme('Mac OS X Aqua'))
  await page.mouse.move(0, 0)
  await desk.screenshot({ path: '.cache/tape-return.png' })
  await page.evaluate(() => window.tapeCheck.theme('Lagoon'))
  await openTape('TapeB')
  assert.ok(await mixer.evaluate((el) => el.reveal('audioTapeAMid')))
  const eq = mixer.locator('eq-studio')
  const mid = eq.getByRole('slider', { name: 'Gain', exact: true })
  await mid.press('ArrowLeft')
  assert.equal(await read('audioTapeAMid'), -0.1)
  assert.equal(await read('audioTapeBMid'), 0)
  await eq.getByRole('switch',{name:'EQ',exact:true}).click()
  assert.equal(await read('audioTapeABypass'), 1)
  assert.equal(await read('audioTapeBypass'), 0)
  await use(eq,'Flat','Return A EQ preset')
  assert.equal(await read('audioTapeAMid'), 0)
  assert.equal(await read('audioTapeABypass'), 0)
  await openTape('TapeB')
  await setSend('Drone','TapeB',-12)
  await use(desk,'Sun faded','Return B tape preset')
  assert.equal(await read('audioTapeBSpeed'), 3.75)
  assert.equal(await read('audioTapeASpeed'), 7.5)
  await click('Solo Return B',track('TapeB'))
  assert.equal(await read('audioTapeBSolo'), 1)
  await click('Clear solos', mixer)
  assert.equal(await read('audioTapeBSolo'), 0)
  await click('Clear sends to Return B',mixer)
  assert.equal(await read('audioMixDroneTapeB'), -60)
  assert.equal(await read('audioMixFallsTapeA'), -12)
  assert.equal(await read('audioLevel'), 44)
  await track('Falls').locator('.owner').click()
  const channel = mixer.locator('.editor mix-strip[horizontal]')
  await channel.getByRole('slider', { name: 'Falls · Return A send', exact: true }).press('ArrowLeft')
  assert.equal(await read('audioMixFallsTapeA'), -12.1)
  const aux = mixer.getByRole('group', { name: 'Return A channel', exact: true })
  await aux.getByRole('slider', { name: 'Return A · Level', exact: true }).press('ArrowUp')
  assert.equal(await read('audioTapeALevel'), -8.9)
  await click('Mute Return A', mixer)
  assert.equal(await read('audioTapeAMute'), 1)
  await use(mixer,'Dawn canopy','Sound preset')
  assert.equal(await read('audioTapeAMute'), 1)
  assert.equal(await read('audioTapeASpeed'), 7.5)
  assert.equal(await read('audioMixFallsTapeA'), -12.1)
  assert.equal(await read('audioTapeTubePre'), 6.125)
  await click('Clear mutes', mixer)
  assert.equal(await read('audioTapeAMute'), 0)
  await click('Select Falls channel', mixer)
  await channel.getByRole('slider', { name: 'Falls · Return A send', exact: true }).press('ArrowRight')
  assert.equal(await read('audioMixFallsTapeA'), -12)
  await click('Reset Falls strip', mixer)
  assert.equal(await read('audioMixFallsTapeA'), -60)
  await openTape('Master')
  await checkTapeService(desk)
  for (const width of [1088, 920, 785, 710, 592, 448, 390, 320, 278, 238]) {
    const overflow = await desk.evaluate((el, width) => {
      el.style.width = width + 'px'
      return [el, ...el.shadowRoot.querySelectorAll('.deck, .head, .tabs, .speed, .row, .valve-bank, .valve-controls, .device-choice, flow-slider')]
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => [node.param || node.className || node.localName, node.clientWidth, node.scrollWidth])
    }, width)
    assert.deepEqual(overflow, [], 'Tape width ' + width + ' ' + JSON.stringify(overflow))
  }
  await desk.evaluate((el) => el.style.removeProperty('width'))
  await page.setViewportSize({ width: 390, height: 1780 })
  await desk.screenshot({ path: '.cache/tape-mobile.png' })
  await page.setViewportSize({ width: 390, height: 850 })
  await click('Fold Channel mixer', page.locator('studio-window'))
  await page.waitForFunction(() => {
    const vu = window.tapeCheck.desk.shadowRoot.querySelector('tape-studio').shadowRoot.querySelector('tape-meters')
    return !vu.visible && !vu.timer
  })
  await page.evaluate(async () => {
    const { root, ctx, nodes, rack, audio } = window.tapeCheck
    root.remove()
    nodes.stop()
    audio.close()
    rack.close()
    await ctx.close()
    delete window.tapeCheck
  })
  await page.setViewportSize(previous)
  console.log('Tape controls, exact values, presets, returns, mapping, stereo VU and responsive layouts passed')
}
