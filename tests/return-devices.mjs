import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// The interface fixture has no audio context. Feed meter values directly
// while exercising the real Lit controls and their composed edit events.
export async function checkReturnDevices(page) {
  await page.evaluate(async () => {
    const { defaults, palette, updateWindowStyle } = window.model
    const host = document.createElement('main')
    host.id = 'return-journey'
    host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(890px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    host.theme = theme => updateWindowStyle(host.style, { ...defaults, ...palette(theme), theme })
    host.theme('Lagoon')
    host.settings = {
      ...defaults, audioLevel: 41, audioTapeALevel: -8, audioTapeBLevel: -11,
      audioTapeASpeed: 7.5, audioMixFallsTapeB: -11, audioTapeAMid: 4, audioTapeABypass: 1,
    }
    host.show = async (tag, track) => {
      const device = document.createElement(tag)
      device.pins = []
      device.running = device.enabled = true
      device.settings = host.settings
      if (track) device.track = track
      if (tag === 'clock-studio') device.audio = { readStep: () => host.step }
      host.replaceChildren(device)
      host.scrollTop = 0
      await device.updateComplete
    }
    host.step = 0
    host.writes = []
    host.commands = []
    host.addEventListener('get-audio', e => e.detail({
      limiter: { state: 'active', reduction: 3.2, input: 0.45, left: 0.205, right: 0.12 },
      meterLevels: () => [0.18, 0.29],
      tapeMeter: () => ({
        state: 'active', cents: 0, inputL: 0, inputR: 0,
        outputL: 10 ** -1.8, outputR: 10 ** -1.6, peakL: .9, peakR: 1,
      }),
    }))
    host.addEventListener('tune', ({ detail }) => {
      host.writes.push(detail)
      host.settings = host.firstElementChild.settings = { ...host.settings, ...detail }
    })
    for (const event of ['toggle-audio', 'map-lfo', 'pin-setting'])
      host.addEventListener(event, ({ detail }) => host.commands.push([event, detail]))
    document.body.append(host)
    await host.show('echo-device')
  })
  const panel = page.locator('#return-journey')
  const show = (name, track) => panel.evaluate((el, args) => el.show(...args), [name, track])
  const read = key => panel.evaluate((el, field) => el.settings[field], key)
  const writes = () => panel.evaluate(el => el.writes.length)
  const last = () => panel.evaluate(el => el.writes.at(-1))
  const role = (kind, name) => panel.getByRole(kind, { name, exact: true })
  const power = name => role('switch', name)
  const dial = name => role('slider', name)
  async function load(subject, name, scope) {
    const pick = role('combobox', `${subject} preset`)
    const changes = await writes()
    assert.equal(await role('button', `Apply ${subject} preset`).count(), 0)
    await pick.selectOption({ label: name })
    assert.equal(await writes(), changes + 1)
    assert.equal(await pick.inputValue(), name)
    assert.ok(Object.keys(await last()).every(key => key.startsWith(scope)))
    await pick.selectOption({ label: name })
    assert.equal(await writes(), changes + 1)
  }
  async function layout() {
    const overflow = await panel.evaluate(async (el) => {
      const device = el.firstElementChild
      const result = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [1080, 900, 716, 650, 600, 410, 390, 354, 320, 303, 270, 242]) {
          el.style.width = `${width}px`
          const faces = device.shadowRoot.querySelectorAll('.chassis, .bank, .screen, .signal, .pattern, .master, .instruments, .counter, .controls, device-strip, flow-slider')
          const origin = () => device.shadowRoot.querySelector('.bank, .time, .shared').getBoundingClientRect().top
          const top = origin()
          for (const patch of [
            { audioMixFallsTapeA: -14, audioLimiterBypass: 0, audioReturnEchoMs: 950, audioReturnEchoBeats: 12 },
            { audioTapeBSolo: 1, audioLimiterBypass: 0, audioReturnEchoMs: 0, audioReturnEchoBeats: 0 },
            {},
          ]) {
            device.settings = { ...el.settings, ...patch }
            await device.updateComplete
            for (const node of [device, ...faces]) {
              if (node.scrollWidth > node.clientWidth + 1)
                result.push([theme, width, node.param ?? node.className, node.clientWidth, node.scrollWidth])
            }
            if (Math.abs(origin() - top) > 1) result.push([theme, width, 'vertical shift', origin() - top])
          }
        }
      }
      el.style.width = 'min(890px,100vw)'
      el.theme('Lagoon')
      return result
    })
    assert.deepEqual(overflow, [])
  }
  try {
    assert.equal(await writes(), 0)
    assert.equal(await power('Echo').getAttribute('aria-checked'), 'true')
    assert.match(await panel.locator('.status').innerText(), /send to A/)
    await load('Return A Echo', 'Slapback', 'audioReturnEcho')
    assert.equal(await read('audioReturnEchoMs'), 86)
    assert.match(await role('status', 'Total echo time').innerText(), /86/)
    await dial('Offset').press('ArrowRight')
    assert.equal(await read('audioReturnEchoMs'), 87)
    const beats = dial('Beat delay')
    for (let i = 1; i <= 16; i++) {
      await beats.press('ArrowRight')
      assert.equal(await read('audioReturnEchoBeats'), i)
      assert.doesNotMatch(await beats.getAttribute('aria-valuetext'), /\//)
    }
    assert.match(await beats.getAttribute('aria-valuetext'), /^2 beats · \d+ ms$/)
    await beats.press('Home')
    assert.equal(await read('audioReturnEchoBeats'), 0)
    assert.equal(await read('audioReturnEchoMs'), 87)
    assert.equal(await role('combobox', 'Return A Echo preset').inputValue(), '')
    await role('button', 'Edit value · Feedback').click()
    await panel.getByLabel('Exact value · Feedback').fill('21.375')
    await panel.getByLabel('Exact value · Feedback').press('Enter')
    await role('button', 'LFO B · Feedback').click()
    await role('button', 'Pin Bounce').click()
    await power('Echo').press('Space')
    assert.deepEqual(await last(), { audioReturnEchoBypass: 1 })
    await power('Echo').click()
    assert.equal(await read('audioReturnEchoFeedback'), 21.375)
    assert.equal(await read('audioMixFallsTapeA'), -60)
    await layout()

    const untouchedB = await read('audioTapeBHeadBypass')
    // Give Tape a real open send after checking Echo's no-send state.
    await panel.evaluate(el => { el.settings = { ...el.settings, audioRoar: 25, audioMixFallsTapeA: -14 } })
    await show('tape-studio', 'TapeA')
    await power('Tape').click()
    assert.deepEqual(await last(), { audioTapeAHeadBypass: 1 })
    assert.equal(await read('audioTapeABypass'), 1)
    assert.equal(await read('audioTapeASpeed'), 7.5)
    assert.equal(await read('audioTapeBHeadBypass'), untouchedB)
    await load('Return A tape', 'Pocket tape', 'audioTapeA')
    assert.equal(await read('audioTapeAHeadBypass'), 0)
    assert.equal(await read('audioTapeAMid'), 4)
    assert.equal(await read('audioTapeALevel'), -8)
    await panel.locator('tape-meters [data-on]').waitFor()
    assert.equal(await role('meter', 'Left tape output').getAttribute('aria-valuenow'), '0.0')
    assert.equal(await role('meter', 'Right tape output').getAttribute('aria-valuetext'), '+2.0 VU')
    const lamps = () => panel.locator('tape-meters needle-gauge').evaluateAll(nodes => nodes.map(node => node.lamp))
    assert.deepEqual(await lamps(), [false, true])
    await role('button', 'Meter tape input').click()
    assert.deepEqual(await lamps(), [false, false])
    assert.equal(await role('meter', 'Left tape input').getAttribute('aria-valuetext'), '−∞ VU')
    await show('reverb-device')
    const space = await read('audioRoom')
    await power('Reverb').click()
    assert.deepEqual(await last(), { audioReturnReverbBypass: 1 })
    assert.equal(await read('audioRoom'), space)
    assert.match(await panel.locator('.signal').innerText(), /Bypassed/)
    await load('Reverb', 'Studio plate', 'audio')
    assert.equal(await read('audioReturnReverbBypass'), 0)
    assert.equal(await read('audioMixFallsTapeB'), -11)
    assert.equal(await read('audioTapeBLevel'), -11)

    await show('limiter-device')
    assert.equal(await power('Limiter').getAttribute('aria-checked'), 'false')
    await load('Master limiter', 'Short strikes', 'audioLimiter')
    assert.equal(await role('meter', 'Limiter gain reduction').getAttribute('aria-valuenow'), '3.2')
    for (const [name, db] of [['driven input', '-6.9'], ['left output', '-13.8'], ['right output', '-18.4']])
      assert.equal(await role('meter', `Limiter ${name}`).getAttribute('aria-valuenow'), db)
    await dial('Ceiling').press('ArrowLeft')
    assert.equal(await read('audioLimiterCeiling'), -12.1)
    assert.equal(await role('combobox', 'Master limiter preset').inputValue(), '')
    const markers = await panel.locator('limiter-gauge peak-bank level-gauge [part="marker"]').evaluateAll(nodes =>
      nodes.map(node => parseFloat(node.style.getPropertyValue('--at'))))
    assert.equal(markers.length, 3)
    for (const position of markers) assert.ok(Math.abs(position - 100 * (48 - 12.1) / 66) < .01)
    await power('Limiter').click()
    assert.deepEqual(await last(), { audioLimiterBypass: 1 })
    assert.equal(await read('audioLimiterCeiling'), -12.1)
    assert.equal(await role('meter', 'Limiter gain reduction').getAttribute('aria-valuenow'), '0.0')
    assert.equal(await role('meter', 'Limiter left output').getAttribute('aria-valuetext'), '−∞ dBFS')
    assert.equal(await panel.locator('limiter-gauge [role=status]').textContent(), 'Bypassed')
    assert.equal(await read('audioLevel'), 41)
    assert.equal(await read('audioGlueMix'), 0)
    assert.deepEqual(await panel.evaluate(el => el.commands), [
      ['map-lfo', { key: 'audioReturnEchoFeedback', bit: 2 }], ['pin-setting', 'audioReturnEchoCross'],
    ])
    await layout()
    const prior = await writes()
    await show('clock-studio')
    assert.equal(await writes(), prior)
    assert.deepEqual(await panel.locator('flow-slider').evaluateAll(items=>items.map(el=>el.param)), ['audioTempo','audioSwing','audioRoot'])
    assert.equal(await panel.locator('flow-slider .letters button').count(), 15)
    const readout = name => role('img', name).waitFor()
    await dial('Audio tempo').press('End')
    assert.deepEqual(await last(), { audioTempo: 200 })
    await readout('Audio tempo 200 BPM · 300 ms per beat')
    await dial('Swing').press('Home')
    assert.deepEqual(await last(), { audioSwing: 0 })
    await readout('Swing 0%')
    await role('button', 'Edit value · Root pitch').click()
    await panel.getByLabel('Exact value · Root pitch').fill('220')
    await panel.getByLabel('Exact value · Root pitch').press('Enter')
    assert.deepEqual(await last(), { audioRoot: 220 })
    await readout('Root pitch 220 Hz · A3')
    const heard = panel.locator('clock-studio output[aria-label="Effective root"]')
    assert.equal(await heard.count(), 0)
    const clock = panel.locator('clock-studio')
    await clock.evaluate(el => { el.base = el.settings = { ...el.settings, audioRoot: 110 } })
    await readout('Root pitch 110 Hz · A2')
    assert.equal(await heard.count(), 0)
    for (const [root, name, effective] of [[110, 'A2', 'B2 · 123.47 Hz'], [220, 'A3', 'B3 · 246.94 Hz']]) {
      await clock.evaluate((el, audioRoot) => { el.settings = { ...el.base, audioRoot, audioMood: 1 } }, root)
      await readout('Root pitch ' + root + ' Hz · ' + name)
      assert.equal(await heard.textContent(), 'Bright root · ' + effective)
      assert.equal(await clock.locator('flow-slider').last().evaluate(dial => dial.value), 110)
    }
    assert.deepEqual(await last(), { audioRoot: 220 })
    await clock.evaluate(el => { el.base = undefined; el.settings = el.parentElement.settings })
    const beforeSC = await panel.evaluate(el => el.commands.length)
    await checkSidechain(role('button', 'Sidechain · Swing'), 'audioSwing')
    await role('button', 'Pin Audio tempo').click()
    assert.deepEqual(await panel.evaluate((el, start) => el.commands.slice(start), beforeSC), [
      ['pin-setting', 'audioTempo'],
    ])
    await panel.evaluate(el => { el.step = 27 })
    await panel.getByText('Step 12', { exact: true }).waitFor()
    await panel.evaluate(el => { el.firstElementChild.paused = true })
    await panel.getByText('Paused', { exact: true }).waitFor()
    await layout()
    console.log('Clock, Echo, Reverb, Tape and Limiter controls, readouts, routing and compact widths passed')
  } finally {
    await panel.evaluate(el => el.remove())
  }
}
