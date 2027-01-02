import { pickOption } from './music-dropdown.mjs'
import { play, plays, routeMenu, routeMenuChecks } from './sdk-music-routes.mjs'
import { stripKeyChecks, stripTouchChecks } from './sdk-music-strips.mjs'
import { closeDevice, deviceWindow, fillTracks, openDevice } from './sdk-music-tracks.mjs'
import { musicPanelChecks } from './sdk-music-panels.mjs'
import {coreAutomationChecks,studioAutomationChecks} from './sdk-automation-browser.mjs'
import { mapAutomationChecks } from './sdk-map-automation.mjs'
import { sensorHostChecks } from './sdk-sensor-host.mjs'
import { toolbarChecks } from './sdk-music-toolbar.mjs'
import { hostChecks } from './sdk-music-host-browser.mjs'
import { musicAppearanceChecks } from './sdk-music-appearance.mjs'
import { millraceChecks } from './sdk-millrace-browser.mjs'
import { routingChecks } from './sdk-routing-browser.mjs'
import { pianoRollChecks } from './sdk-music-piano-roll-browser.mjs'
import { timedCCChecks } from './sdk-cc-browser.mjs'
import { generatorTimingChecks } from './sdk-generator-timing-browser.mjs'
import { midiEffectsChecks, channelChainChecks, stripRoutingChecks, channelNameChecks, networkChecks, instrumentGateChecks, channelDeviceChecks } from './sdk-midi-effects-browser.mjs'
import { mixerScrollBarChecks } from './sdk-music-mixer-browser.mjs'
import { documentChecks } from './sdk-music-documents.mjs'
import { checkHostedTransport, musicSessionChecks, musicTimingChecks, musicInternalMidiChecks } from './sdk-music-browser.mjs'
import { calaChecks } from './sdk-cala-browser.mjs'
import { mapChecks } from './sdk-map-browser.mjs'
import { checkPhosphor } from './sdk-phosphor.mjs'
import { fourXChecks } from './sdk-4x-browser.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { transferEQ } from '../build/sdk-eq.mjs'
import { launchChrome } from './launch-chrome.mjs'
import { reloadDesk, startEmpty, waitForDesk } from './empty-desk.mjs'
import { checkInstalledEQ } from './sdk-audio-browser.mjs'

async function controls(page, mobile) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/sdk/controls.html')).href)
  const css = page.locator('#css')
  const initial = await css.innerText()
  assert.match(initial, /135deg, #ff482e, 46%, #ffea83/)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.locator('#swap').click()
  assert.match(await css.innerText(), /#ffea83, 46%, #ff482e/)
  await page.getByLabel('Custom start color').fill('#336699')
  assert.match(await css.innerText(), /#336699/)
  await page.locator('#reset').click()
  const start = page.locator('#start')
  await start.selectOption({ label: 'Cobalt' })
  await page.locator('#end').selectOption({ label: 'Mint' })
  assert.equal(await start.inputValue(), '5')
  await page.getByLabel('Angle', { exact: true }).fill('90')
  const midpoint = page.getByLabel('Midpoint', { exact: true })
  await midpoint.fill('69')
  await midpoint.press('ArrowRight')
  const edited = 'background: linear-gradient(90deg, #2843ef, 70%, #84efd0);'
  assert.equal(await css.innerText(), edited)
  const motion = page.getByRole('button', { name: 'Animate preview' })
  if (mobile) await motion.tap()
  else await motion.click()
  assert.equal(await motion.getAttribute('aria-pressed'), 'true')
  const seconds = page.getByRole('spinbutton')
  await seconds.fill('90')
  await seconds.press('Tab')
  assert.equal(await seconds.inputValue(), '60')
  assert.equal(await page.locator('#preview').evaluate(el => el.style.animationDuration), '60s')
  assert.equal(await css.innerText(), edited)
  await page.locator('#reset').click()
  assert.equal(await css.innerText(), initial)
  assert.equal(await motion.getAttribute('aria-pressed'), 'false')
  assert.deepEqual(errors, [])
  if (process.env.SDK_PICTURES) {
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, mobile ? 'phone.png' : 'desktop.png'), fullPage: true })
  }
}

async function notes(page, mobile) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/sdk/notes.html')).href)
  const editor = page.locator('#editor')
  const timeline = page.locator('#timeline')
  const ideas = page.locator('[data-note="ideas"]')
  const journal = page.locator('[data-note="field"]')
  const status = page.locator('#status')
  const text = 'Low tide at sunrise'
  assert.ok(await page.locator('#undo').isDisabled())
  await editor.pressSequentially(text)
  assert.equal(await timeline.inputValue(), '1')
  await editor.press('Control+z')
  assert.equal(await editor.inputValue(), '')
  await editor.press('Control+Shift+z')
  assert.equal(await editor.inputValue(), text)
  if (mobile) await ideas.tap()
  else await ideas.click()
  await editor.fill('Develop the film')
  await journal.click()
  assert.equal(await editor.inputValue(), text)
  await editor.fill('Low tide at sunrise. The herons are back.')
  await timeline.fill('1')
  assert.equal(await editor.inputValue(), text)
  await page.reload()
  assert.equal(await editor.inputValue(), text)
  assert.ok(await page.locator('#redo').isEnabled())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.SDK_PICTURES) {
    const file = mobile ? 'notes-phone.png' : 'notes-desktop.png'
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, file), fullPage: true })
  }
  const saving = page.waitForEvent('download')
  await page.locator('#save').click()
  const saved = await saving
  assert.equal(saved.suggestedFilename(), 'daybook.json')
  const path = await saved.path()
  const parsed = JSON.parse(await readFile(path, 'utf8'))
  assert.deepEqual(parsed.notes.ideas.values, ['', 'Develop the film'])
  parsed.notes.field.values[1] = 'Should never appear'
  parsed.notes.list.values.push(3)
  const input = page.locator('#file')
  await input.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(parsed)) })
  await status.getByText(/Cannot open/).waitFor()
  assert.equal(await editor.inputValue(), text)
  await page.locator('#redo').click()
  assert.match(await editor.inputValue(), /herons/)
  await page.locator('#undo').click()
  await editor.fill('A new draft')
  assert.ok(await page.locator('#redo').isDisabled())
  await page.locator('#undo').click()
  assert.equal(await editor.inputValue(), text)
  await page.locator('#undo').click()
  assert.match(await editor.inputValue(), /herons/)
  await timeline.fill('1')
  assert.equal(await page.locator('#excerpt').innerText(), 'A new draft')
  await input.setInputFiles(path)
  await status.getByText('Opened notebook').waitFor()
  assert.equal(await editor.inputValue(), text)
  assert.ok(await page.locator('#redo').isEnabled())
  await page.locator('#restore').click()
  assert.equal(await editor.inputValue(), text)
  assert.ok(await page.locator('#redo').isDisabled())
  await page.locator('#undo').click()
  assert.match(await editor.inputValue(), /herons/)
  await page.locator('#search').fill('film')
  assert.ok(await journal.isHidden())
  await ideas.click()
  assert.equal(await editor.inputValue(), 'Develop the film')
  assert.deepEqual(errors, [])
}

// A single impulse, at a different frame and ear on each track. No device.
function clip(channel, frame, length) {
  const buffer = Buffer.alloc(44 + 4 * length)
  buffer.write('RIFF')
  buffer.writeUInt32LE(buffer.length - 8, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(2, 22)
  buffer.writeUInt32LE(48000, 24)
  buffer.writeUInt32LE(192000, 28)
  buffer.writeUInt16LE(4, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(buffer.length - 44, 40)
  buffer.writeInt16LE(16000, 44 + 4 * frame + 2 * channel)
  return { name: 'Impulse-' + channel + '.wav', mimeType: 'audio/wav', buffer }
}

async function mixer(page, mobile, work) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/sdk/mixer.html')).href)
  const left = page.locator('[data-track="0"]')
  const right = page.locator('[data-track="1"]')
  const curve = track => track.locator('.response').getAttribute('d')
  const downloads = []
  const save = async button => {
    // Chrome can drop the eleventh download in a one-second burst.
    // Pace the clicks and still check every exported file.
    if (downloads.length === 10) {
      const wait = downloads.shift() + 1050 - performance.now()
      if (wait > 0) await delay(wait)
    }
    const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
    downloads.push(performance.now())
    return file.path()
  }
  assert.ok(await page.locator('#play').isDisabled())
  assert.ok(await page.locator('#export').isDisabled())
  const initial = await curve(right)
  assert.ok(initial.startsWith('M4.00,'))
  await left.locator('select').selectOption({ label: 'Wide banks' })
  const preset = await curve(left)
  await left.getByLabel('Track 1 Trim').fill('-6')
  const edited = await curve(left)
  assert.notEqual(edited, preset)
  await left.locator('.undo').click()
  assert.equal(await curve(left), preset)
  await left.locator('.redo').click()
  assert.equal(await curve(left), edited)
  assert.equal(await curve(right), initial)
  assert.ok(await right.locator('.undo').isDisabled())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.SDK_PICTURES) {
    const file = mobile ? 'mixer-phone.png' : 'mixer-desktop.png'
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, file), fullPage: true })
  }
  const setup = await save(left.locator('.save'))
  const parsed = JSON.parse(await readFile(setup, 'utf8'))
  const fields = Object.keys(parsed.values)
  const moving = fields.filter(key => /(?:Range|Threshold|Attack|Release|Spectral|Firm)$/.test(key))
  assert.equal(moving.length, 16 * 6)
  assert.equal(fields.length - moving.length, 91)
  assert.equal(parsed.values.audioEqTrim, -6)
  await right.locator('.setup').setInputFiles(setup)
  await right.getByText('EQ loaded').waitFor()
  assert.equal(await curve(right), edited)
  await right.locator('.setup').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await right.getByText(/Invalid EQ/).waitFor()
  assert.equal(await curve(right), edited)
  await right.locator('.undo').click()
  assert.equal(await curve(right), initial)
  for (const [channel, track] of [left, right].entries()) {
    await track.locator('select').selectOption({ label: 'Flat' })
    const file = clip(channel, channel ? 1024 : 256, channel ? 4096 : 2048)
    await track.locator('.audio').setInputFiles(file)
    await track.getByText(/Impulse-/).waitFor()
  }
  await left.locator('.level input').fill('50')
  assert.ok(await page.locator('#play').isEnabled())
  async function render() {
    const result = await readFile(await save(page.locator('#export')))
    assert.equal(result.toString('ascii', 0, 4), 'RIFF')
    assert.equal(result.readUInt32LE(24), 48000)
    assert.equal(result.length, 44 + 4096 * 4)
    return [result.readInt16LE(44 + 256 * 4), result.readInt16LE(46 + 1024 * 4)]
  }
  assert.deepEqual(await render(), [8000, 6400])
  assert.equal(await page.locator('.lanes svg').count(), 2)
  const solo = left.locator('[data-setting="solo"]')
  if (mobile) await solo.tap()
  else await solo.click()
  assert.deepEqual(await render(), [8000, 0])
  await left.locator('.undo').click()
  assert.deepEqual(await render(), [8000, 6400])
  await left.getByLabel('Track 1 Pan').fill('100')
  const panned = await readFile(await save(page.locator('#export')))
  assert.equal(panned.readInt16LE(44 + 256 * 4), 0)
  assert.equal(panned.readInt16LE(46 + 256 * 4), 8000)
  await left.locator('.undo').click()
  await page.locator('#seek').fill('0.01')
  assert.equal(await page.locator('#status').innerText(), 'Paused')
  assert.deepEqual(await render(), [8000, 6400])
  await page.locator('#stop').click()
  assert.equal(await page.locator('#position').innerText(), '0:00.00')
  const mute = right.locator('[data-setting="mute"]')
  if (mobile) await mute.tap()
  else await mute.click()
  assert.deepEqual(await render(), [8000, 0])
  await left.getByLabel('Track 1 Trim').fill('-6')
  // WAV decoding, float processing and PCM rounding can differ by one 16-bit step.
  const [trimmed, silent] = await render()
  assert.ok(Math.abs(trimmed - 8000 * 10 ** (-6 / 20)) <= 1, 'Incorrect -6 dB trim')
  assert.equal(silent, 0)
  await left.locator('[data-setting="bypass"]').click()
  assert.deepEqual(await render(), [8000, 0])

  // Exercise the Play and Stop handlers using a controllable offline clock.
  // The browser never opens a speaker route, even when the test fails.
  await page.evaluate(() => {
    window.AudioContext = class extends OfflineAudioContext {
      constructor({ sampleRate }) {
        super(2, 16384, sampleRate)
        window.playback = this
      }
      async resume() {}
      async close() {}
    }
  })
  await page.locator('#play').click()
  assert.ok(await page.locator('#stop').isEnabled())
  await page.locator('#stop').click()
  assert.ok(await page.locator('#play').isEnabled())
  await mute.click()
  await page.locator('#play').click()
  const peaks = await page.evaluate(async () => {
    const mix = await window.playback.startRendering()
    return [0, 1].map(channel => mix.getChannelData(channel).findIndex(sample => Math.abs(sample) > 0.01))
  })
  assert.deepEqual(peaks, [2400 + 256, 2400 + 1024])
  await page.getByText('Ready', { exact: true }).waitFor()
  assert.ok(await page.locator('#play').isEnabled())

  // Max resolution has more latency than this entire clip. Its last
  // impulse must still line up with the dry channel in both outputs.
  const delayed = JSON.parse(await readFile(await save(right.locator('.save')), 'utf8'))
  delayed.values.audioEqEngine = 4
  await right.locator('.setup').setInputFiles({
    name: 'delayed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(delayed)),
  })
  await right.getByText('EQ loaded').waitFor()
  const last = 4095
  for (const [channel, track] of [left, right].entries()) {
    await track.locator('.audio').setInputFiles(clip(channel, last, last + 1))
    await page.locator('#export:enabled').waitFor()
  }
  const aligned = await readFile(await save(page.locator('#export')))
  assert.equal(aligned.length, 44 + 4096 * 4)
  assert.equal(aligned.readInt16LE(44 + last * 4), 8000)
  assert.ok(Math.abs(aligned.readInt16LE(46 + last * 4) - 6400) <= 1)
  await page.locator('#play').click()
  const audible = await page.evaluate(async () => {
    const mix = await window.playback.startRendering()
    return [0, 1].map(channel => mix.getChannelData(channel).findIndex(sample => Math.abs(sample) > 0.01))
  })
  assert.deepEqual(audible, [2400 + 8192 + last, 2400 + 8192 + last])
  await page.getByText('Ready', { exact: true }).waitFor()

  // Transfer a real studio strip through the installed app and back to Master.
  const scene = 'tests/fixtures/mix-v1.json'
  const setupPath = resolve(work, 'falls-' + mobile + '.json')
  const resultPath = resolve(work, 'edited-' + mobile + '.json')
  const masterPath = resolve(work, 'master-' + mobile + '.json')
  await transferEQ(['export', scene, 'Falls', setupPath])
  await left.locator('.setup').setInputFiles(setupPath)
  await left.getByText('EQ loaded').waitFor()
  await left.getByLabel('Track 1 Trim').fill('-7.5')
  const saved = await save(left.locator('.save'))
  await transferEQ(['apply', scene, 'Master', saved, resultPath])
  await transferEQ(['export', resultPath, 'Master', masterPath])
  const original = JSON.parse(await readFile(setupPath, 'utf8'))
  const master = JSON.parse(await readFile(masterPath, 'utf8'))
  assert.deepEqual(master.values, { ...original.values, audioEqTrim: -7.5 })
  await right.locator('.clear').click()
  await left.locator('.clear').click()
  assert.ok(await page.locator('#play').isDisabled())
  assert.ok(await page.locator('#export').isDisabled())
  assert.ok(await page.locator('.lanes').isHidden())
  assert.deepEqual(errors, [])
}

async function input(page, mobile) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  // No hardware access. A denied request is one of the supported host paths.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', { writable: true, value() { throw Error('Unavailable') } })
  })
  await page.goto(pathToFileURL(resolve('.cache/sdk/input.html')).href)
  const physical = page.locator('#physical')
  const active = page.locator('#active')
  const demo = page.locator('#step')
  const advance = () => mobile ? demo.tap() : demo.click()
  const reading = panel => panel.locator('.channels').innerText()
  await advance()
  assert.match(await reading(physical), /Cross/)
  assert.equal(await reading(active), 'Idle')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.SDK_PICTURES) {
    const file = mobile ? 'input-phone.png' : 'input-desktop.png'
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, file), fullPage: true })
  }
  await advance()
  assert.equal(await reading(physical), 'Idle')
  await advance()
  assert.equal(await reading(physical), await reading(active))
  assert.match(await active.locator('output').innerText(), /0.71.*-0.71/)
  await advance()
  assert.equal(await reading(active), 'Idle')
  await page.keyboard.down('ArrowLeft')
  assert.match(await reading(active), /Left stick/)
  await page.keyboard.down('Control')
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.up('Control')
  assert.equal(await reading(active), 'Idle')
  await page.keyboard.down('ArrowRight')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await reading(active), 'Idle')
  await page.keyboard.up('ArrowRight')
  await page.locator('#zone').fill('60')
  const stick = physical.locator('svg')
  await stick.scrollIntoViewIfNeeded()
  const box = await stick.boundingBox()
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width * 0.6, y)
  await page.mouse.down()
  assert.equal(await reading(active), 'Idle')
  await page.mouse.move(box.x + box.width * 0.9, y)
  assert.match(await reading(active), /Left stick/)
  await page.mouse.up()
  assert.equal(await reading(active), 'Idle')
  await page.locator('#connect').click()
  assert.match(await page.locator('#status').innerText(), /unavailable/)
  assert.equal(await page.locator('#connect').getAttribute('aria-pressed'), 'false')
  await page.locator('#drift').click()
  await page.locator('#zone').fill('11')
  assert.match(await reading(active), /Left stick/)
  await page.locator('#zone').fill('12')
  assert.equal(await reading(active), 'Idle')
  if (!mobile) {
    await page.evaluate(() => {
      navigator.getGamepads = () => [{ id: 'Virtual', connected: true, index: 0, mapping: 'standard', axes: [.125, 0], buttons: [] }]
    })
    await page.locator('#connect').click()
    await page.locator('#drift').click()
    await page.locator('#apply').click()
    assert.equal(await page.locator('#zone').inputValue(), '13')
    assert.equal(await reading(active), 'Idle')
  }
  assert.deepEqual(errors, [])
}

export async function checkBrowser(installedSource, work) {
  const reference = await build({
    entryPoints: ['src/sim/equalizer.ts'], bundle: true, write: false, format: 'esm',
  })
  const browser = await launchChrome({
    channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-webgl'],
  })
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 360, height: 780 } : { width: 1152, height: 768 },
        hasTouch: mobile, offline: true,
      })
      page.setDefaultTimeout(5000)
      await controls(page, mobile)
      console.log('Passed installed controls on', mobile ? 'phone' : 'desktop')
      await notes(page, mobile)
      console.log('Passed installed history on', mobile ? 'phone' : 'desktop')
      await mixer(page, mobile, work)
      console.log('Passed EQ exchange and WAV export on', mobile ? 'phone' : 'desktop')
      await input(page, mobile)
      console.log('Passed controller demo and keyboard release on', mobile ? 'phone' : 'desktop')
      await page.close()
    }
    await coreAutomationChecks(browser, resolve('.cache/sdk'))
    const page = await browser.newPage({ offline: true })
    console.log('Offline audio comparison', await checkInstalledEQ(page, installedSource, reference.outputFiles[0].text))
  } finally {
    await browser.close()
  }
}

async function duet(page, mobile) {
  const button = name => page.getByRole('button', { name, exact: true })
  const level = page.getByLabel('Track 1 Level', { exact: true })
  await button('Apps').press('ArrowDown')
  const launcher = page.getByRole('dialog', { name: 'Apps' })
  assert.equal(await launcher.getByRole('button').count(), 4)
  await launcher.getByText('Equalizer').click()
  const trim = page.getByLabel('Track 1 Trim', { exact: true })
  await trim.fill('-4')
  await button('Track 2').click()
  await page.getByLabel('Track 2 Trim', { exact: true }).fill('-7')
  await button('Track 1').click()
  assert.equal(await trim.inputValue(), '-4')
  await button('Fold Equalizer').click()
  assert.ok(await trim.isHidden())
  await button('Equalizer').click()
  assert.equal(await trim.inputValue(), '-4')
  await button('Close Equalizer').click()
  await level.fill('63')
  await button('History').click()
  const changes = page.locator('[slot=history] [data-track="0"]')
  await changes.getByText('Initial settings').click()
  assert.equal(await level.inputValue(), '40')
  await changes.getByText(/Level · 63/).click()
  assert.equal(await level.inputValue(), '63')
  await button('Close History').click()
  if (!mobile) {
    const panel = page.locator('#desktop-mixer')
    const before = await panel.boundingBox()
    await page.getByLabel('Move Mixer', { exact: true }).press('ArrowRight')
    assert.ok((await panel.boundingBox()).x > before.x)
    await page.getByLabel('Resize the window').press('ArrowLeft')
    assert.ok((await panel.boundingBox()).width < before.width)
    await page.getByLabel('Resize the window').press('Home')
    await page.getByLabel('Move Mixer', { exact: true }).press('Home')
  }
  await button('Show desktop').click()
  assert.ok(await level.isHidden())
  await button('Show desktop').click()
  assert.ok(await level.isVisible())
  const preview = page.locator('[slot=mixer] [data-track="0"] .eq-preview')
  await preview.click()
  assert.equal(await page.locator('desktop-window').count(), 1)
  await button('Equalizer').click()
  assert.equal(await trim.inputValue(), '-4')
  assert.equal(await page.locator('desktop-window').count(), 2)
  if (process.env.SDK_PICTURES) {
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, mobile ? 'duet-phone.png' : 'duet-desktop.png') })
  }
  await button('Close Equalizer').click()
  await page.locator('#audio-0').setInputFiles(clip(0, 256, 4096))
  await page.getByText(/Impulse-/).waitFor()
  await page.evaluate(() => {
    window.AudioContext = class extends OfflineAudioContext {
      constructor({ sampleRate }) { super(2, 8192, sampleRate) }
      async resume() {}
      async close() { window.stopped = true }
    }
  })
  await button('Play').click()
  await button('Close Mixer').click()
  assert.equal(await page.evaluate(() => window.stopped), true)
  await button('Mixer').click()
  assert.ok(await button('Play').isEnabled())
  assert.equal(await level.inputValue(), '63')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}

export async function musicInstruments(page, mobile) {
  await fillTracks(page, [16])
  const button = name => page.getByRole('button',{name,exact:true})
  const model = () => page.evaluate(()=>window.waterfallMusic.sequence.describe())
  const midi=page.locator('midi-channel-mixer')
  await midi.waitFor()
  assert.equal(await midi.getByRole('slider',{name:'Data wheel'}).count(),0)
  assert.equal(await midi.locator('.strip').getByRole('meter').count(),16)
  const before=await page.evaluate(()=>window.waterfallMusic.mixer.tracks[0].state.level)
  await button('Select MIDI channel 16').click()
  await midi.getByRole('slider',{name:'MIDI channel 16 Pan'}).press('ArrowRight')
  assert.equal((await model()).channels[15].pan,65)
  await midi.getByRole('slider',{name:'MIDI channel 16 Expression'}).press('ArrowLeft')
  assert.equal((await model()).channels[15].expression,126)
  await button('MIDI channel 16 mute').click()
  assert.equal((await model()).channels[15].mute,true)
  await button('MIDI channel 16 mute').click()
  assert.equal(await page.evaluate(()=>window.waterfallMusic.mixer.tracks[0].state.level),before)
  await page.evaluate(()=>window.waterfallMusic.controls.set('@midi16.volume',71))
  assert.equal((await model()).channels[15].volume,71)
  if(process.env.SDK_PICTURES)
    await page.screenshot({path:resolve(process.env.SDK_PICTURES,mobile?'hardware-phone.png':'hardware.png')})
  await play(page,16,'Wf33')
  await button('Close MIDI Mixer').click()
  await openDevice(page,'steps')
  await page.locator('px24-studio .matrix').waitFor({state:'attached'})
  await page.locator('px24-studio').getByText('CH 16 · WF-33',{exact:true}).waitFor()
  assert.equal(await page.locator('music-toolbar').count(),1)
  assert.equal(await page.locator('midi-step-editor').getByLabel(/Sequencer track|Send channel|WF-33 input|MIDI To|Audio To/).count(),0)
  await button('Add note').click()
  assert.equal(await page.locator('midi-step-editor').getByRole('button',{name:/Print WF-33/}).count(),0)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.playing),false)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.audioTo(16)),'Steel')
  // A print, file input or second device here would conceal broken live playback.
  assert.ok(await page.evaluate(()=>window.waterfallMusic.mixer.tracks.every(track=>!track.loaded)))
  await page.evaluate(()=>window.waterfallMusic.desktop.open('midi'))
  await page.locator('music-toolbar').getByRole('button',{name:'Play mix',exact:true}).click()
  await page.waitForFunction(()=>{
    const {project,transport}=window.waterfallMusic
    return transport.playing && project.audio.meterLevels(project.destination(16,'Wf33')).some(x=>x>.0001) &&
      project.audio.meterLevels('Master').some(x=>x>.0001)
  })
  await button('Pause mix').click()
  const paused=await page.evaluate(()=>window.waterfallMusic.transport.position)
  assert.ok(paused>0)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),paused)
  await page.evaluate(()=>window.waterfallMusic.transport.seek(.5))
  await button('Play mix').click()
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  await button('Stop mix').click()
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),0)
  await button('Close MIDI Mixer').click()
  assert.ok(await page.evaluate(()=>window.waterfallMusic.mixer.tracks.every(track=>!track.loaded)))
  await button('Close PX19Lite · CH 16 · WF-33').click()
  await page.evaluate(()=>window.waterfallMusic.controls.invoke('@open.wf33'))
  await page.locator('wf33-studio article').waitFor()
  const instrument = deviceWindow(page)
  assert.equal(await instrument.getByRole('button', { name: /Open Mixer/ }).count(), 0)
  // Native editors may be embedded in a host with different navigation.
  // Only a launcher event can switch windows on this desktop.
  const stayed = await instrument.evaluate(async node => {
    const desk = window.waterfallMusic
    const before = JSON.stringify(desk.project.describe())
    const opened = () => desk.launcher.apps.filter(a => desk.launcher.isOpen(a.id)).map(a => a.id)
    const ids = opened()
    for (const [name, detail] of [['open-mixer', null], ['open-instrument', 'lfo'], ['open-input', null]]) {
      node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
      await desk.shell.updateComplete
    }
    return { ids, final: opened(), active: desk.launcher.active, same: before === JSON.stringify(desk.project.describe()) }
  })
  assert.deepEqual(stayed.final, stayed.ids)
  assert.equal(stayed.active, 'wf33')
  assert.equal(stayed.same, true)
  const synth = instrument.locator('wf33-studio')
  await synth.getByRole('button',{name:'Routing',exact:true}).click()
  const attack = synth.getByRole('button',{name:'LFO B · Attack',exact:true})
  await attack.waitFor()
  assert.equal(await synth.locator('parameter-routes').count(),12)
  // The native route switch and the public script command see the same patch.
  const readRoute = () => page.evaluate(()=>window.waterfallMusic.automation.run('route("audioWf33Attack","B")'))
  assert.equal(await readRoute(),'false')
  await attack.click()
  assert.equal(await readRoute(),'true')
  // Connecting keeps the device in front. LFO Studio would hide it.
  assert.equal(await page.locator('#desktop-lfo').count(),0)
  // An active socket opens its amount editor. Only Disconnect removes it.
  await attack.click()
  await page.getByRole('button',{name:'Disconnect',exact:true}).click()
  assert.equal(await readRoute(),'false')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(mobile)return
  const proof=await page.evaluate(()=>{
    const {sequence:s,receiver:r,mixer}=window.waterfallMusic
    const peak=(b,channel=0)=>b.getChannelData(channel).reduce((n,x)=>Math.max(n,Math.abs(x)),0)
    const sound=()=>peak(r.render())
    const wire=s.messages().filter(m=>m.voice!==undefined)
    s.setTrack(16,{transpose:12,velocityScale:50})
    const transposed=s.messages().find(m=>m.voice!==undefined)
    const audible=sound()
    r.receive(2)
    const silence=sound()
    r.receive(16)
    // The fader of the track has volume and pan. WF-33 itself only follows expression.
    const level=s.channel(16).expression
    const raw=r.render()
    s.setChannel(16,{volume:0,pan:0})
    const moved=r.render()
    const unmoved=[0,1].every(side=>raw.getChannelData(side).every((v,i)=>v===moved.getChannelData(side)[i]))
    s.setChannel(16,{expression:0})
    const off=sound()
    s.setChannel(16,{volume:110,pan:64,expression:level})
    const plain=sound()
    for(const bit of [1,2,4,8])r.connect('audioWf33X',bit,true)
    const mapped=sound()
    r.route({key:'audioWf33Bright',bit:16,amount:1})
    const dry=r.render()
    const sc=new AudioBuffer({numberOfChannels:1,sampleRate:48000,length:48000})
    sc.getChannelData(0).fill(.5)
    const driven=r.render(sc)
    const sidechain=dry.getChannelData(0).some((v,i)=>v!==driven.getChannelData(0)[i])
    const original=s.messages()
    mixer.tracks[0].toggle('muted')
    const independent=JSON.stringify(original)===JSON.stringify(s.messages())
    const patch=s.describe()
    let rejected=0
    for(const edit of [()=>s.setChannel(0,{volume:1}),()=>s.clock(121,25),()=>s.setStep(1,24,{velocity:128}),()=>s.setTrack(1,{channel:17})]){
      try{edit()}catch{rejected++}
    }
    return {wire,transposed,audible,silence,off,unmoved,plain,mapped,sidechain,independent,rejected,atomic:JSON.stringify(patch)===JSON.stringify(s.describe())}
  })
  assert.deepEqual(proof.wire.map(e=>e.bytes),[[159,60,100],[143,60,0]])
  assert.deepEqual(proof.transposed.bytes,[159,72,50])
  assert.ok(proof.audible>0&&proof.plain>0)
  assert.notEqual(proof.plain,proof.mapped)
  assert.equal(proof.silence,0)
  assert.equal(proof.off,0)
  assert.ok(proof.unmoved)
  assert.ok(proof.sidechain)
  assert.ok(proof.independent&&proof.atomic)
  assert.equal(proof.rejected,4)
}

export async function channelTwoChecks(page,mobile) {
  await fillTracks(page, [2])
  const mixer=page.locator('midi-channel-mixer')
  const px=page.locator('midi-step-editor')
  const desk=page.locator('music-toolbar')
  const open=id=>page.evaluate(id=>window.waterfallMusic.launcher.open(id),id)
  const close=id=>page.evaluate(id=>window.waterfallMusic.launcher.close(id),id)
  const select=async n=>{
    const channel=mixer.getByRole('button',{name:'Select MIDI channel '+n,exact:true})
    if(mobile)await channel.tap()
    else await channel.click()
  }
  assert.equal(await desk.count(),1)
  await select(2)
  const name=mixer.getByLabel('MIDI channel 2 name',{exact:true})
  await name.fill('Keys')
  await name.press('Enter')
  await play(page,2,'Wf33')
  await page.evaluate(()=>{
    const {sequence:s}=window.waterfallMusic
    s.setStep(1,1,{note:42,velocity:83})
    s.editChain(2,{add:'pitch'})
    s.editChain(2,{set:{semitones:7}})
  })
  await close('midi')
  await open('steps')
  await px.getByText('CH 02 · Keys',{exact:true}).waitFor()
  assert.equal(await desk.count(),1)
  const add=px.getByRole('button',{name:'Add note',exact:true})
  if(mobile)await add.tap()
  else await add.click()
  const read=()=>page.evaluate(()=>{
    const {sequence:s,receiver,transport}=window.waterfallMusic
    const attacks=stage=>s.messages(stage).filter(e=>e.bytes[0]>>4===9).map(e=>e.bytes.slice(0,2))
    return [attacks('input'),attacks('output'),receiver.channel,transport.playing]
  })
  const expected=[[[144,42],[145,60]],[[144,42],[145,67]],2,false]
  assert.deepEqual(await read(),expected)
  await open('midi')
  assert.equal(await mixer.locator('.strips').getByRole('button',{name:'Routing',exact:true}).count(),0)
  assert.equal(await routeMenu(mixer,'MIDI channel 2 MIDI To').count(),0)
  assert.equal(await routeMenu(mixer,'MIDI channel 2 Audio To').value(),'Field')
  assert.equal(await plays(mixer,2),'WF-33')
  // The window stays with its track.
  await select(1)
  await deviceWindow(page).locator('midi-step-editor').getByText('CH 02 · Keys',{exact:true}).waitFor({state:'attached'})
  await select(2)
  await close('midi')
  await page.evaluate(()=>{
    const {sequence,documents}=window.waterfallMusic
    const song=documents.save()
    sequence.setStep(2,1,{velocity:0})
    documents.load(song)
  })
  assert.deepEqual(await read(),expected)
  await open('midi')
  assert.equal(await name.inputValue(),'Keys')
  await desk.getByRole('button',{name:'Play mix',exact:true}).click()
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  await close('midi')
  // Loading the song closed the windows of its devices.
  await open('steps')
  await px.getByRole('button',{name:'Enable automation lanes'}).click()
  assert.equal(await desk.count(),1)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.playing),true)
  await open('midi')
  await desk.getByRole('button',{name:'Stop mix',exact:true}).click()
  assert.deepEqual(await read(),expected)
  console.log('Passed mixer-only playback, channel 2 processing, channel 1 isolation, routing and reload')
}

export async function checkXXL(page, mobile) {
  await fillTracks(page, [1, 16])
  await play(page,1,'Wf33')
  await openDevice(page,'steps')
  const face = page.locator('midi-step-editor')
  const notes = face.locator('article[slot="performance"]')
  const button = name => notes.getByRole('button', { name, exact:true })
  const field = name => notes.getByLabel(name, { exact:true })
  const tap = async name => mobile ? button(name).tap() : button(name).click()
  const enter = async (name, value) => {
    await field(name).fill(String(value))
    await field(name).press('Enter')
  }
  const playing = () => page.evaluate(() => {
    const s = window.waterfallMusic.sequence
    return [s.performanceVersion, s.messages(), s.playingSlot(1), s.playingSlot(16)]
  })
  await face.getByRole('heading', { name:'PX19Lite' }).waitFor()
  // Measure the performance grid inside the real rack. A touch display
  // may put the last eight below the first eight, with no sideways scroll.
  const fits = await face.evaluate(editor => {
    const original = editor.style.cssText
    const notes = editor.shadowRoot.querySelector('article[slot=performance]')
    const pane = notes.querySelector('.velocity')
    const steps = notes.querySelectorAll('.steps button')
    try {
      editor.style.flex = 'none'
      editor.style.maxWidth = 'none'
      return [560, 698, 1100].map(width => {
        editor.style.width = width + 'px'
        const end = steps[15]?.getBoundingClientRect()
        return steps.length === 16 && pane.clientWidth > 0 && pane.scrollWidth <= pane.clientWidth + 1 &&
          end.width > 0 && end.right <= pane.getBoundingClientRect().right + 1
      })
    } finally { editor.style.cssText = original }
  })
  assert.deepEqual(fits, [true, true, true], '16 visible steps at 560, 698 and 1100 CSS px')
  assert.equal(await face.getByRole('button',{name:/^(Play|Pause|Stop|Run|Mute|Solo)$/}).count(),0)
  assert.equal(await face.getByLabel(/Sequencer track|Send channel|WF-33 input|MIDI To|Audio To|Mix transport/).count(),0)
  await tap('Add note')
  const live = await playing()
  await tap('Copy')
  await enter('Pitch step 1',7)
  await enter('Bar step 1',2)
  await enter('Shift step 1',1)
  await enter('N.Dly step 1',8)
  await enter('Time step 1',3)
  await enter('Dur. ms',24)
  await enter('Base note',48)
  await tap('Rotate right')
  assert.deepEqual(await playing(),live)
  assert.equal(await field('Pitch step 2').inputValue(),'7')
  await tap('Launch 02')
  const wire = await playing()
  assert.deepEqual(wire.slice(2),[2,1])
  assert.deepEqual(wire[1].filter(e=>e.voice!==undefined).map(e=>[Math.round(e.seconds*1000),e.bytes]),
    [[2133,[144,55,100]],[2205,[128,55,0]]])
  await tap('Pattern 0')
  assert.deepEqual(await playing(),wire)
  await tap('Follow')
  assert.equal(await field('Pitch step 2').inputValue(),'7')
  await page.evaluate(()=>window.waterfallMusic.desktop.open('midi'))
  await page.getByRole('button',{name:'Select MIDI channel 16',exact:true}).click()
  await closeDevice(page,'steps')
  await openDevice(page,'steps')
  await page.evaluate(()=>window.waterfallMusic.desktop.close('midi'))
  await face.getByText('MIDI 16',{exact:true}).waitFor()
  await tap('Pattern 16')
  const toolbar = page.locator('music-toolbar')
  const clock = toolbar.getByRole('button', { name: 'Bars, time signature and loop' })
  if (mobile) await clock.tap()
  else await clock.click()
  await pickOption(toolbar.getByRole('combobox', { name: 'Time signature' }), '6/4')
  await page.keyboard.press('Escape')
  assert.equal(await face.locator('.row .measure').innerText(), '24 steps · 6/4')
  await enter('Vel step 24',74)
  await enter('Bar step 24',3)
  await enter('Delay ms',4)
  await tap('Rotate right')
  await tap('Rotate left')
  assert.equal(await field('Vel step 24').inputValue(),'74')
  const proof = await page.evaluate(() => {
    const { documents, sequence:s, project } = window.waterfallMusic
    const snapshot=documents.save(), wire=JSON.stringify(s.messages())
    s.launch(1,0)
    s.setStep(16,24,{velocity:0})
    documents.load(snapshot)
    const correct = documents.save()===snapshot && JSON.stringify(s.messages())===wire
    const bad = JSON.parse(snapshot)
    bad.tracks[0].bank.other[0].steps[23].shift=-1
    let rejected=false
    try { documents.load(JSON.stringify(bad)) } catch { rejected=true }
    const before = s.performanceVersion
    const sound=project.receiver.render()
    const left=sound.getChannelData(0)
    const early=left.subarray(0,3*sound.sampleRate).some(x=>Math.abs(x)>0.00001)
    const later=left.subarray(3*sound.sampleRate,6*sound.sampleRate).some(x=>Math.abs(x)>0.00001)
    return [correct,rejected,documents.save()===snapshot,s.bars,s.playingSlot(16),s.steps(1,1)[0].velocity,
      s.playhead(1,3.125),s.barNumber(3.125),before===s.performanceVersion,early,later]
  })
  assert.deepEqual(proof,[true,true,true,6,16,100,1,2,true,false,true])
  if (!mobile) {
    const wav = await page.evaluate(async () => {
      const { sequence:s, encode, transport } = window.waterfallMusic
      s.launch(16,0)
      s.clock(120,4)
      const {blob}=await encode()
      const samples=new Int16Array(await blob.arrayBuffer(),44)
      const split=48000
      const audible=data=>data.some(v=>Math.abs(v)>2)
      await transport.play()
      try {
        const before=s.performanceVersion
        s.setStep(1,1,{velocity:35},0)
        const intact=transport.playing && before===s.performanceVersion
        s.copyPattern(1,2,3)
        s.launch(1,3)
        return [samples.length,audible(samples.subarray(0,split)),audible(samples.subarray(split)),
          intact,transport.playing,s.playingSlot(1)]
      } finally { transport.stop() }
    })
    assert.deepEqual(wav,[96000,false,true,true,true,3])
  }
  // Loading the song closed the windows of its devices.
  await openDevice(page,'steps')
  assert.ok(await face.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
  console.log('Passed PX19Lite launch, edit, rotate, reload and conditional audio',mobile?'touch':'desktop')
}

async function checkMusicMapping(page) {
  await fillTracks(page, [1, 16])
  await openDevice(page,'steps')
  // The chain shows the PX of the selected track as well.
  const face = deviceWindow(page).locator('px24-studio')
  await face.locator('step-values[label=Velocity]').waitFor()
  assert.equal(await face.locator('step-values:not([dials])').count(), 3)
  assert.equal(await face.getByRole('button', { name: /^(Bars|Dials)$/ }).count(), 0)
  assert.equal(await face.getByLabel(/Audio BPM|Swing/).count(), 0)
  const clock = await page.evaluate(() => {
    const { sequence } = window.waterfallMusic
    const test = new sequence.constructor()
    test.setStep(1, 2, { velocity: 80 })
    const p = test.pattern(1)
    test.setPattern(1, { ...p, division: 4, swing: 25 })
    const events = test.messages()
    return [events.every(e => Number.isFinite(e.seconds)), 'swing' in test.pattern(1),
      events.some(e => e.bytes[0] === 144 && e.bytes[2] > 0 && e.seconds === 15 / test.tempo)]
  })
  assert.deepEqual(clock, [true, false, true])
  // Follow the actual MIDI note-on stream across straight, swung and triplet
  // subdivisions. With eight steps per beat one song loop spans two rows.
  const counts = await page.evaluate(() => {
    const { sequence, project, script } = window.waterfallMusic
    const initial = window.waterfallMusic.documents.save()
    const verified = []
    try {
      script.run('clock(120, 24)')
      for (let step=1;step<=24;step++) sequence.setStep(1,step,{velocity:72})
      for (const swing of [0,25,50]) {
        project.tune({audioSwing:swing})
        for (const division of [1,2,3,4,6,8]) {
          sequence.setPattern(1,{...sequence.pattern(1),division})
          const hits=sequence.messages().filter(event=>event.bytes[0]===144 && event.bytes[2]>0)
          for (const [index,hit] of hits.entries()) {
            const tick=4*index/division
            const offset = division===4 || division===8 ? Math.min(tick%2,2-tick%2)*swing/100 : 0
            if (Math.abs(hit.seconds-(tick+offset)*15/120)>1e-9 ||
                sequence.playhead(1,hit.seconds)!==index%24 ||
                (division===4 && sequence.sixteenth(hit.seconds)!==index))
              throw Error('MIDI timing mismatch at division '+division+' swing '+swing+' cell '+index)
          }
          verified.push(hits.length)
        }
      }
      return verified
    } finally { window.waterfallMusic.documents.load(initial) }
  })
  assert.deepEqual(counts,Array(3).fill([6,12,18,24,36,48]).flat())
  const select = n => page.evaluate(n=>window.waterfallMusic.sequence.selectChannel(n),n)
  const map = face.getByRole('button', { name: 'Map lane A', exact: true })
  const layer = face.getByRole('checkbox', { name: 'Layer LFO and SC on lane A' })
  const prompt = page.locator('.sc-mapping')
  const lane = n => page.evaluate(n => window.waterfallMusic.sequence.pattern(n).lanes[0], n)
  const original = await lane(1)
  // Opening a song closed the window of the last one.
  await openDevice(page,'steps')
  // Mapping exposes both dormant lanes without starting them.
  const lanes = face.locator('.matrix')
  const reveal = async () => {
    if (await lanes.isHidden()) await deviceWindow(page).getByRole('button', { name: /^Modulation ·/ }).click()
    await lanes.waitFor()
  }
  assert.ok(await lanes.isHidden())
  await reveal()
  assert.equal(await face.locator('.run').getAttribute('aria-pressed'), 'false')
  await map.click()
  await prompt.getByText('Mapping PX19Lite lane A').waitFor()
  // The window belongs to track 1, so another track may hold the control.
  await select(16)
  await prompt.getByRole('button', { name: 'Cancel', exact: true }).click()
  await prompt.waitFor({ state: 'hidden' })
  const turn = async n => {
    await deviceWindow(page).getByRole('button', { name: /^Close PX19Lite/ }).click()
    await select(n)
    await openDevice(page, 'steps')
    await reveal()
  }
  await turn(16)
  await layer.check()
  assert.ok((await lane(16)).layered)
  assert.deepEqual(await lane(1), original)
  await turn(1)
  assert.equal(await layer.isChecked(), false)
  await map.click()
  await page.getByRole('button', { name: 'Apps', exact: true }).click()
  const search = page.getByRole('combobox', { name: 'Find an app' })
  await search.fill('Audio Mixer')
  await search.press('Enter')
  // The first strip of a full desk.
  const fader = page.locator('sound-mixer .console input[data-setting="audioMixFallsDry"]').first()
  const read = () => page.evaluate(() => {
    const s = window.waterfallMusic.project.settings
    return [s.audioMixFallsDry, s.routes, s.chainLanes, s.routeAmounts]
  })
  const before = await read()
  await fader.click()
  await prompt.waitFor({ state: 'hidden' })
  assert.equal((await lane(1)).key, 'audioMixFallsDry')
  assert.equal((await lane(16)).key, original.key)
  assert.deepEqual(await read(), before)
  await page.getByRole('button', { name: 'Close Audio Mixer', exact: true }).click()
  // Unconnected keys come and go with the Modulation key, which is still down from the lanes.
  const unused = face.locator('.patch-row').first().getByRole('button', { name: /^LFO A ·/ })
  const modulation = page.getByRole('button', { name: /^Modulation · PX19Lite/ })
  await unused.waitFor()
  await modulation.click()
  await unused.waitFor({ state: 'detached' })
  await modulation.click()
  await unused.click()
  const socket = face.locator('.patch-row').first().getByRole('button', { name: /^Sidechain ·/ })
  const { toggleSidechain } = await import('./sidechain-controls.mjs')
  const mask = () => page.evaluate(() => window.waterfallMusic.project.settings.routes.audioMixFallsDry ?? 0)
  // The sidechain hears the mix from the start, so its panel begins there. Connect
  // the mix, then remove it without losing the independently mapped LFO.
  await toggleSidechain(socket, 'audioMixFallsDry', { bank: 'Input', name: 'Mixer level' })
  assert.equal((await mask()) & 17, 17)
  await toggleSidechain(socket, 'audioMixFallsDry')
  assert.equal((await mask()) & 17, 1)
  await layer.check()
  const proof = await page.evaluate(() => {
    const { project, sequence } = window.waterfallMusic
    const key = 'audioMixFallsDry'
    const pattern = sequence.pattern(1)
    const lane = pattern.lanes[0]
    const routed = project.settings.routes[key]
    project.tune({ shapeA: 'Square', depthA: 20 })
    lane.values = Array(24).fill(50)
    pattern.on = true
    sequence.setPattern(1, pattern)
    const live = project.frame(0)[key]
    const exported = project.frame(0, true)[key]
    delete lane.layered
    sequence.setPattern(1, pattern)
    const plain = project.frame(0)[key]
    return { routed, live, exported, plain }
  })
  assert.ok(proof.routed & 1)
  assert.notEqual(proof.live, proof.plain)
  assert.equal(proof.live, proof.exported)
  console.log('PX19Lite mapping, per-channel Layer, cancellation and mixer preservation passed')
}

async function studioMusic(page) {
  const { apps, count, channels }=await page.evaluate(()=>{
    const {launcher,project}=window.waterfallMusic
    return {apps:launcher.apps.map(a=>a.id),count:project.describe().inputs.length,channels:project.sequence.describe().channels.length}
  })
  assert.equal(channels,16)
  assert.ok(count>=31)
  for(const id of ['synth','sankyoku','didgeridoo','infinity','apollo','scripture','field','sensor','tekher','spectra','drums'])
    assert.ok(apps.includes(id),id)
  await page.getByRole('button',{name:'Apps',exact:true}).click()
  const field=page.getByRole('combobox',{name:'Find an app'})
  await field.fill('Audio Mixer')
  await field.press('Enter')
  await page.locator('sound-mixer').first().waitFor()
  await page.getByRole('button',{name:'Close Audio Mixer',exact:true}).click()
  const song=await page.evaluate(()=>{
    const {desktop,documents}=window.waterfallMusic
    desktop.close('midi')
    return documents.save()
  })
  for(const [id,title,selector] of [['octopus','Octopus','octopus-studio'],['lfo','LFO Studio','lfo-rack'],['sensor','Sens0R','sensor-studio']]){
    await page.getByRole('button',{name:'Apps',exact:true}).click()
    await field.fill(title)
    await field.press('Enter')
    const frame=page.locator('#desktop-'+id)
    await frame.locator(selector).first().waitFor()
    await frame.getByRole('button',{name:'Next preset of '+title,exact:true}).waitFor()
    await frame.getByRole('button',{name:title+' power',exact:true}).waitFor()
    if(id==='lfo')assert.deepEqual(await frame.locator('lfo-rack [data-voice]').evaluateAll(nodes=>nodes.map(node=>node.dataset.voice)),['A','B','C','D'])
    await frame.getByRole('button',{name:'Close '+title,exact:true}).click()
  }
  assert.equal(await page.evaluate(()=>window.waterfallMusic.desktop.isOpen('midi')),false)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.documents.save()),song)
  const proof=await page.evaluate(async()=>{
    const {sequence,project,encode}=window.waterfallMusic
    sequence.setStep(1,1,{velocity:95})
    const p=sequence.pattern(1)
    sequence.setPattern(16,{...p,on:true})
    const independent=sequence.pattern(16).on && !sequence.pattern(1).on
    sequence.setPattern(16,p)
    const peak=async()=>{
      const {blob}=await encode()
      return new Int16Array(await blob.arrayBuffer(),44).reduce((n,x)=>Math.max(n,Math.abs(x)),0)
    }
    const empty=await peak()
    project.receive('Wf33',1)
    const wf=await peak()
    project.tune({audioMixFallsMute:1})
    const muted=await peak()
    project.tune({audioEuclid:70})
    const unpatched=await peak()
    project.routeAudio(1,'Field')
    project.receive('Wf33',0)
    project.receive('Rings',1)
    const agate=await peak()
    project.receive('Rings',2)
    const gated=await peak()
    return {empty,wf,muted,unpatched,agate,gated,independent}
  })
  assert.equal(proof.empty,0)
  assert.equal(proof.unpatched,0)
  assert.ok(proof.independent&&proof.wf>0&&proof.agate>0)
  assert.equal(proof.muted,0)
  assert.equal(proof.gated,0)
  console.log('Passed PX19Lite, original instruments, mixer and modulators, live routing and WAV checks',proof)
}
async function midiBindings(page) {
  await fillTracks(page)
  const ui = page.locator('controller-studio')
  const choose = name => ui.getByRole('button',{name,exact:true})
  const launch = name => page.getByRole('button',{name,exact:true})
  await launch('KEYBINDINGZ').click()
  await choose('MIDI').click()
  await page.evaluate(()=>{
    const access = Object.assign(new EventTarget(),{ inputs:new Map() })
    const names = ['Stage Keys','Drum Pad','Live Faders','Knob Box','Foot Pedal','Unidentified']
    for(const name of names) access.inputs.set(name,Object.assign(new EventTarget(),{name,id:name,state:'connected'}))
    window.inbox=access
    Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:async options=>{
      if(options.sysex!==false)throw Error('Unexpected system exclusive request')
      return access
    }})
  })
  await choose('Connect MIDI').click()
  await choose('MIDI 3 · Live Faders').waitFor()
  assert.deepEqual(await ui.locator('controller-list svg[data-midi-icon]').evaluateAll(nodes=>nodes.map(n=>n.dataset.midiIcon)),['Keys','Pads','Faders','Knobs','Pedal','MIDI'])
  await choose('MIDI 3 · Live Faders').click()
  const send = (name,bytes) => page.evaluate(([device,data])=>{
    const message=Object.assign(new Event('midimessage'),{data:new Uint8Array(data)})
    window.inbox.inputs.get(device).dispatchEvent(message)
  },[name,bytes])
  await choose('+ Learn').click()
  await send('Live Faders',[0xb3,74,5])
  const destination=ui.getByLabel('Destination',{exact:true})
  // The catalog is paged. Find the channel fader the same way a player would.
  await ui.getByLabel('Filter destinations').fill('midi1.volume')
  await destination.selectOption('+@midi1.volume')
  await choose('Absolute').click()
  await choose('Add output').click()
  const level = () => page.evaluate(()=>window.waterfallMusic.controls.read('@midi1.volume'))
  assert.equal(await level(),100)
  await send('Drum Pad',[0xb3,74,127])
  await send('Live Faders',[0xb2,74,127])
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.equal(await level(),100)
  await send('Live Faders',[0xb3,74,127])
  await page.waitForFunction(()=>window.waterfallMusic.controls.read('@midi1.volume')===127)
  await choose('Test').click()
  await send('Live Faders',[0xb3,74,0])
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.equal(await level(),127)
  await choose('End test').click()
  await send('Live Faders',[0xb3,74,48])
  await page.waitForFunction(()=>window.waterfallMusic.controls.read('@midi1.volume')===48)
  if(process.env.SDK_PICTURES) await page.screenshot({path:resolve(process.env.SDK_PICTURES,'WM-midi-sources.png')})
  await ui.getByLabel('Device icon').selectOption({label:'Pedal'})
  await choose('MIDI 3 · Live Faders').locator('svg[data-midi-icon="Pedal"]').waitFor()
  await page.evaluate(()=>{
    const device=window.inbox.inputs.get('Live Faders')
    device.state='disconnected'
    window.inbox.dispatchEvent(new Event('statechange'))
  })
  await page.waitForFunction(()=>!window.waterfallMusic.controls.devices.busy)
  assert.equal(await level(),48)
  await choose('Disconnect MIDI').click()
  await reloadDesk(page)
  const [binding]=await page.evaluate(()=>window.waterfallMusic.controls.describe().routes['midi:3:4:cc74'])
  assert.equal(binding.target,'+@midi1.volume')
  assert.equal(binding.mode,'Absolute')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.controls.describe().midi[2].icon),'Pedal')
}

async function playMusicControllers(page, controller) {
  const preview = controller.locator('music-piano-keys')
  const destination = preview.getByLabel('Play into', { exact: true })
  await preview.getByText('No MIDI track selected', { exact: true }).waitFor()
  assert.ok(await preview.locator('.pads button').first().isDisabled())
  await pickOption(destination, 'WF-33 preview')
  await page.waitForFunction(() => window.waterfallMusic.controls.keys.target() === 'preview')
  assert.ok(await preview.locator('.pads button').first().isEnabled())
  const held = n => page.waitForFunction(count => window.waterfallMusic.controls.keys.held.size === count, n)
  const press = (port, index, value) => page.evaluate(([p, i, v]) => {
    navigator.getGamepads()[p].buttons[i] = { pressed: !!v, value: v }
  }, [port, index, value])
  await page.evaluate(() => {
    const pads = [0, 1].map(index => ({ id: index ? 'DualSense' : 'Virtual Xbox', connected: true, mapping: 'standard', index,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }))
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads })
  })
  await page.waitForFunction(() => window.waterfallMusic.controls.devices.ports.connected.size === 2)
  await controller.getByRole('button', { name: 'Controller 2 · DualSense' }).click()
  await controller.getByRole('button', { name: 'DualSense', exact: true }).click()
  const gyro = controller.getByLabel('Gyro', { exact: true })
  assert.equal(await gyro.inputValue(), 'Bend')
  await gyro.selectOption('Tone')
  await controller.getByRole('button', { name: 'DualSense', exact: true }).click()
  await controller.getByRole('button', { name: 'Gamepad', exact: true }).click()
  await page.keyboard.press('m')
  const speaker = page.locator('music-speaker-strip')
  await speaker.getByRole('button', { name: 'Link speaker' }).waitFor()
  await pickOption(speaker.getByLabel('Controller 2 speaker source'), 'Main mix')
  await page.waitForFunction(() => window.waterfallMusic.controls.keys.speakers.get(1).source === 'Main mix')
  await speaker.getByLabel('Mute Controller 2 speaker').click()
  await page.waitForFunction(() => window.waterfallMusic.controls.keys.speakers.get(1).muted)
  await page.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
  await press(0, 0, 1)
  await held(1)
  await press(1, 0, 1)
  await held(2)
  await preview.getByText('P1 C4 · P2 C4').waitFor()
  await page.evaluate(() => { navigator.getGamepads()[1] = null })
  await held(1)
  await preview.getByText('P1 C4', { exact: true }).waitFor()
  await press(0, 0, 0)
  await held(0)
  await page.evaluate(() => { Reflect.deleteProperty(navigator, 'getGamepads') })
  await controller.getByRole('button', { name: 'Keyboard', exact: true }).click()
  await preview.getByRole('button', { name: /Map .* free keys/ }).click()
  await page.keyboard.down('w')
  await held(1)
  await preview.getByRole('button', { name: 'Keys assigned' }).waitFor()
  await held(1)
  await page.keyboard.up('w')
  await held(0)
  await controller.getByRole('button', { name: 'Gamepad', exact: true }).click()
  await pickOption(destination, 'Selected track')
  await page.waitForFunction(() => window.waterfallMusic.controls.keys.target() === 'selected')
  assert.equal(await page.evaluate(() => window.waterfallMusic.transport.playing), false)
}

async function musicControls(page, mobile) {
  const button = name => page.getByRole('button', { name, exact: true })
  const controller = page.locator('controller-studio')
  const devices = controller.getByRole('button')
  const mute = () => page.evaluate(() => window.waterfallMusic.sequence.channel(1).mute)
  const level = () => page.evaluate(() => window.waterfallMusic.sequence.channel(1).volume)
  // The toolbar of a phone has room for the first shortcuts only. Apps has the rest.
  if (mobile) {
    await button('Apps').click()
    const search = page.getByRole('combobox', { name: 'Find an app' })
    await search.fill('KEYBINDINGZ')
    await search.press('Enter')
  } else await button('KEYBINDINGZ').click()
  await controller.locator('input-mirror').waitFor()
  await controller.locator('controller-list').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (!mobile) await controller.locator('music-piano-keys').waitFor()
  // Both viewport passes share the same browser. The phone reloads the desk preset.
  assert.equal(await controller.getByLabel('Controller preset', { exact: true }).inputValue(), mobile ? 'Crossfade' : 'Play notes')
  if (process.env.SDK_PICTURES)
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, mobile ? 'music-phone.png' : 'music-desktop.png') })
  assert.equal(await button('Haptics & sound').count(), 0)
  await button('Sound cues').click()
  await controller.getByText('Sound on the beat').waitFor()
  assert.equal(await controller.getByText(/vibration|resistance|haptics|rumble/i).count(), 0)
  await button('Bindings').click()
  await button('DualSense').click()
  await controller.getByText('Control automation').waitFor()
  assert.equal(await controller.getByText(/vibration|resistance|haptics|pulse on the beat/i).count(), 0)
  await button('Choose speaker').waitFor()
  if (mobile) {
    await page.evaluate(() => window.waterfallMusic.desktop.close('bindings'))
    return
  }
  await button('DualSense').click()
  assert.ok(await devices.count() > 10)
  await playMusicControllers(page, controller)
  // A mapped key acts on a track that exists. It never makes one.
  assert.deepEqual(await page.evaluate(() => window.waterfallMusic.project.tracks.midi), [])
  const snapshot = await page.evaluate(() => window.waterfallMusic.controls.describe())
  assert.equal(snapshot.namespace, 'waterfallmusic')
  assert.ok(snapshot.commands['@transport.stop'])
  assert.ok(snapshot.dials['@studio.audioEqLowCut'])
  assert.equal(snapshot.dials['@midi2.pan'].max, 127)
  const ids = [...Object.keys(snapshot.commands), ...Object.keys(snapshot.dials)]
  assert.deepEqual(ids.filter(id => /^@track|^@open\.(?:clips|eq)$/.test(id)), [])
  assert.ok(ids.includes('@open.history') && ids.includes('@open.explorer'))
  assert.equal(await level(), 100)
  const old = await page.evaluate(() => localStorage.getItem('waterfallsim.bindings.v2'))
  await button('+ Learn').click()
  await page.keyboard.press('j')
  const target = controller.getByLabel('Destination', { exact: true })
  await target.waitFor()
  assert.equal(await target.locator('option[value="home"]').count(), 0)
  await controller.getByLabel('Filter destinations').fill('midi1.mute')
  await target.selectOption('@midi1.mute')
  await button('Add output').click()
  await page.keyboard.press('j')
  assert.deepEqual(await page.evaluate(() => window.waterfallMusic.project.tracks.midi), [])
  await fillTracks(page)
  assert.equal(await mute(), false)
  await page.keyboard.press('j')
  assert.equal(await mute(), true)
  await button('Test').click()
  await page.keyboard.press('j')
  assert.equal(await mute(), true)
  await button('End test').click()
  await page.keyboard.press('j')
  assert.equal(await mute(), false)
  // The shortcut comes back with the page.
  await reloadDesk(page)
  await fillTracks(page)
  const restored = await page.evaluate(() => window.waterfallMusic.controls.describe().routes)
  assert.deepEqual(restored['key:j'].map(link => link.target), ['@midi1.mute'])
  await page.keyboard.press('j')
  assert.equal(await mute(), true)
  await page.keyboard.press('j')
  assert.equal(await page.evaluate(() => localStorage.getItem('waterfallsim.bindings.v2')), old)
  await page.keyboard.press('k')
  await controller.locator('input-mirror').waitFor()
  // The transport belongs to the song, whichever window is in front.
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.waterfallMusic.transport.playing)
  await page.keyboard.press('s')
  await page.waitForFunction(() => window.waterfallMusic.transport.describe().state === 'stopped')
  await controller.getByLabel('Controller preset', { exact: true }).selectOption('Crossfade')
  await page.evaluate(() => {
    const pad = { id: 'Virtual Xbox', connected: true, mapping: 'standard', index: 0,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] })
  })
  await page.waitForFunction(() => window.waterfallMusic.controls.describe().connected.length === 1)
  const pad = (index, value) => page.evaluate(([i, v]) => {
    const b = navigator.getGamepads()[0].buttons[i]
    b.value = v
    b.pressed = v >= .5
  }, [index, value])
  await pad(6, 1)
  await page.waitForFunction(() => {
    const { sequence } = window.waterfallMusic
    return sequence.channel(1).volume > 100 && sequence.channel(2).volume === 0
  })
  await pad(6, 0)
  await page.waitForFunction(() => [1, 2].every(n => window.waterfallMusic.sequence.channel(n).volume === 100))
  await page.evaluate(() => { navigator.getGamepads()[0].axes[1] = 1 })
  await page.waitForFunction(() => window.waterfallMusic.controls.read('@midi1.volume') <= 95)
  await page.evaluate(() => { navigator.getGamepads()[0].axes[1] = 0 })
  await page.waitForFunction(() => !window.waterfallMusic.controls.devices.busy)
  const edited = await level()
  assert.ok(edited < 100)
  await page.evaluate(() => window.waterfallMusic.controls.set('@midi1.volume', 100))
  assert.equal(await level(), 100)
  await pad(6, 1)
  await page.waitForFunction(() => window.waterfallMusic.sequence.channel(1).volume > 100)
  await page.evaluate(() => { Reflect.deleteProperty(navigator, 'getGamepads') })
  await page.waitForFunction(() => [1, 2].every(n => window.waterfallMusic.sequence.channel(n).volume === 100))
  await page.evaluate(() => {
    const { mixer } = window.waterfallMusic
    for (const i of [0, 1]) {
      const buffer = new AudioBuffer({ sampleRate: 48000, length: 96000, numberOfChannels: 1 })
      buffer.getChannelData(0)[256 * (i + 1)] = .5
      mixer.tracks[i].print('Test take ' + (i + 1), buffer)
    }
  })
  await page.waitForFunction(() => window.waterfallMusic.mixer.ready && window.waterfallMusic.mixer.tracks.every(t => t.loaded))
  assert.deepEqual(await page.evaluate(() => [0, 1].map(i => !!window.waterfallMusic.project.clips.clipBuffer(i))), [false, false])
  await page.evaluate(() => window.waterfallMusic.desktop.close('bindings'))
  await page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.waterfallMusic.mixer.playing && window.waterfallMusic.mixer.position > 0)
  await page.keyboard.press('s')
  assert.equal(await page.evaluate(() => window.waterfallMusic.mixer.position), 0)
  assert.equal(await page.evaluate(() => window.waterfallMusic.mixer.playing), false)
}

// Exercise real storage before the independent examples opt out of song recovery.
async function checkKeptSong(page) {
  const count = await page.evaluate(() => {
    const { project } = window.waterfallMusic
    project.addMidiTrack()
    project.tune({ audioLevel: 41 })
    return project.tracks.midi.length
  })
  await page.waitForFunction(() => localStorage.getItem('waterfallmusic.songs') && sessionStorage.getItem('waterfallmusic.songs'))
  await reloadDesk(page)
  const restored = await page.evaluate(() => {
    const { project, transport, history } = window.waterfallMusic
    return [project.tracks.midi.length, project.settings.audioLevel, transport.playing, history.canUndo]
  })
  assert.deepEqual(restored, [count, 41, false, false], 'The installed desk should reopen the saved song stopped')
  // Reload with the last edit still inside the autosave interval.
  const song = await page.evaluate(() => {
    const { sequence, documents } = window.waterfallMusic
    sequence.setStep(1, 3, { note: 57, velocity: 99 })
    return documents.save()
  })
  await reloadDesk(page)
  assert.equal(await page.evaluate(() => window.waterfallMusic.documents.save()), song)
  const audio = await page.evaluate(() => {
    const { documents, project } = window.waterfallMusic
    documents.clear()
    project.addAudioTrack()
    project.renameAudio(1, 'River recording')
    return documents.save()
  })
  for (let pass = 0; pass < 2; pass++) {
    await reloadDesk(page)
    const state = await page.evaluate(() => {
      const { desktop, documents, history, transport } = window.waterfallMusic
      return [documents.save(), desktop.isOpen('mixer'), desktop.isOpen('midi'), transport.playing, history.canUndo]
    })
    assert.deepEqual(state, [audio, true, false, false, false], 'An audio-only song should show its audio strips')
  }
}

// The installed project must boot without checkout files or a graphics device.
// Exercise the public error paths deliberately. Pixel checks need a real adapter.
export async function checkStudioBrowser(folder) {
  const browser = await launchChrome({
    channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-webgl'],
  })
  try {
    await checkHostedMusic(browser,folder)
    await mixerScrollBarChecks(pathToFileURL(resolve(folder, 'local', 'waterfallmusic.html')).href)
    await studioAutomationChecks(browser, resolve(folder,'local'))
    const page = await browser.newPage({ offline: true })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'gpu', { value: undefined })
      window.cameraRequests = 0
      // Only the camera is stubbed. Audio settings listen to the real device list.
      // A page that is not secure, such as about:blank, has no devices at all.
      if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: async () => { window.cameraRequests++; throw Error('Camera access disabled') },
      })
    })
    const open = async name => {
      await page.goto(pathToFileURL(resolve(folder, 'local', name + '.html')).href)
      if (name === 'waterfallmusic') await waitForDesk(page)
    }
    await checkPhosphor(browser, resolve(folder, 'local/phosphor.html'))
    await open('waterfallmusic')
    await checkMusicIcons(page)
    await checkKeptSong(page)
    await startEmpty(page)
    await open('index')
    await page.waitForFunction(() => {
      const host = document.querySelector('cascade-lab')
      return host?.matches(':defined') && host.shadowRoot?.querySelector('canvas') && !!host.error
    })
    assert.match(await page.locator('cascade-lab').evaluate(host => host.error), /WebGPU is unavailable/)
    const lab = page.locator('cascade-lab')
    const status = await lab.evaluate(async host => {
      const api = host.waterfallScript
      const state = await api.call('get_status')
      const answer = await api.session().run('get_status().scene')
      return { scene: state.scene, script: answer.value, hasSurge: api.commands.some(c => c.name === 'send_surge') }
    })
    assert.ok(status.hasSurge)
    assert.equal(status.scene, status.script)
    await assert.rejects(lab.evaluate(host => host.waterfallScript.session().run('send_surge()')), /graphics failure|not running/)
    // A host can supply its own mark without replacing the simulator's
    // button or reaching into an editor to swap its internal markup.
    const mark = lab.locator('instrument-menu waterfall-orb')
    await mark.locator('svg').waitFor({ state: 'attached' })
    const original = await mark.locator('svg').evaluate(svg => svg.outerHTML)
    const image = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="22" fill="teal"/></svg>')
    await lab.evaluate((host, glass) => { host.desktop.artwork = { glass } }, image)
    const custom = mark.locator('img')
    await custom.evaluate(img => img.decode())
    assert.equal(await custom.getAttribute('src'), image)
    assert.equal(await custom.getAttribute('alt'), '')
    await lab.evaluate(host => { host.desktop.artwork = { glass: 'data:image/png;base64,AAAA' } })
    await mark.locator('svg').waitFor({ state: 'attached' })
    assert.equal(await mark.locator('svg').evaluate(svg => svg.outerHTML), original)
    await lab.evaluate((host, glass) => { host.desktop.artwork = { glass } }, image)
    await custom.evaluate(img => img.decode())
    await lab.evaluate(host => { host.desktop.artwork = undefined })
    await mark.locator('svg').waitFor({ state: 'attached' })
    assert.equal(await mark.locator('svg').evaluate(svg => svg.outerHTML), original)
    console.log('Passed installed simulator orb customization, fallback and reset')
    const tools = [
      ['duet', '#play'], ['phosphor', '#stage'], ['webcam', '#start'], ['gamepad', '#connect'], ['notes', '#editor'],
      ['waterfallmusic', 'music-dock > music-toolbar'], ['mapsimulator', 'map-desktop [data-sample=hex][data-painted]'],
      ['fourxsimulator', 'four-x-desktop canvas#wallpaper'],
    ]
    assert.deepEqual(await lab.evaluate(host => host.desktop.apps.map(app => app.id)), tools.map(([id]) => id))
    assert.equal(await page.locator('desktop-window iframe').count(), 0)
    await assert.rejects(lab.evaluate(host => host.desktop.install(host.desktop.apps[0])), /duplicate desktop app/)
    await assert.rejects(lab.evaluate(host => host.desktop.open('unregistered')), /Unknown desktop app/)
    // Raising, reopening and closing a neighbour must preserve the first
    // document. Check identity inside the frame without touching app state.
    await lab.evaluate(host => host.desktop.open('notes'))
    const notebook = page.frameLocator('#desktop-notes iframe').locator('#editor')
    await notebook.evaluate(el => el.dataset.testVisit = 'one')
    await lab.evaluate(async host => {
      await host.desktop.open('gamepad')
      await host.desktop.open('notes')
      host.desktop.close('gamepad')
      await host.updateComplete
    })
    assert.equal(await notebook.getAttribute('data-test-visit'), 'one')
    assert.equal(await lab.evaluate(host => host.desktop.active), 'notes')
    await lab.evaluate(host => host.desktop.close('notes'))
    for (const [id, selector] of tools) {
      await lab.evaluate((host, id) => host.desktop.open(id), id)
      const frame = page.frameLocator('#desktop-' + id + ' iframe')
      await frame.locator(selector).waitFor({ state: 'attached' })
      await lab.evaluate((host, id) => host.desktop.close(id), id)
      await page.locator('#desktop-' + id).waitFor({ state: 'detached' })
    }
    assert.equal(await page.evaluate(() => window.cameraRequests), 0)
    for (const mobile of [false, true]) {
      await page.setViewportSize(mobile ? { width: 360, height: 780 } : { width: 1280, height: 800 })
      await open('duet')
      await duet(page, mobile)
      console.log('Passed installed Duet desktop on', mobile ? 'phone' : 'desktop')
      await open('waterfallmusic')
      await musicControls(page, mobile)
      await open('waterfallmusic')
      await musicInstruments(page,mobile)
      await open('waterfallmusic')
      await musicPanelChecks(page)
      await open('waterfallmusic')
      await channelNameChecks(page)
      await open('waterfallmusic')
      await stripRoutingChecks(page)
      await open('waterfallmusic')
      await stripKeyChecks(page)
      await open('waterfallmusic')
      await routeMenuChecks(page)
      await open('waterfallmusic')
      await musicAppearanceChecks(page)
      await open('waterfallmusic')
      await millraceChecks(page)
      await open('waterfallmusic')
      await channelDeviceChecks(page)
      await open('waterfallmusic')
      await networkChecks(page)
      await open('waterfallmusic')
      await routingChecks(page, mobile)
      await open('waterfallmusic')
      await pianoRollChecks(page, mobile)
      if (!mobile) {
        await open('waterfallmusic')
        await generatorTimingChecks(page)
        await open('waterfallmusic')
        await timedCCChecks(page)
        await open('waterfallmusic')
        await checkMusicMapping(page)
        await open('waterfallmusic')
        await studioMusic(page)
        await open('waterfallmusic')
        await musicSessionChecks(page)
        await open('waterfallmusic')
        await musicTimingChecks(page)
        await open('waterfallmusic')
        await musicInternalMidiChecks(page)
        await open('waterfallmusic')
        await documentChecks(page)
        await open('waterfallmusic')
        await midiEffectsChecks(page)
        await open('waterfallmusic')
        await channelChainChecks(page)
        await open('waterfallmusic')
        await instrumentGateChecks(page)
        await open('waterfallmusic')
        await toolbarChecks(page)
        await page.setViewportSize({width:1280,height:800})
        await open('waterfallmusic')
        await hostChecks(page)
        await page.setViewportSize({width:1280,height:800})
        await open('waterfallmusic')
        await sensorHostChecks(page)
        await open('waterfallmusic')
        await midiBindings(page)
      }
      console.log('Passed installed KEYBINDINGZ and WaterfallMusic on', mobile ? 'phone' : 'desktop')
      if (!mobile) {
        await open('map')
        await mapAutomationChecks(page)
      }
      await open('map')
      await mapChecks(page, mobile)
      // A narrow viewport alone cannot dispatch taps. Keep touch emulation
      // local to these launchers so the shared desktop keeps its mouse input.
      const demoPage = await browser.newPage({
        offline: true, hasTouch: mobile, viewport: page.viewportSize(), serviceWorkers: 'block',
      })
      try {
        demoPage.on('pageerror', error => errors.push(error.message))
        await startEmpty(demoPage)
        const music = pathToFileURL(resolve(folder, 'local', 'waterfallmusic.html')).href
        const openMusic = async () => {
          await demoPage.goto(music)
          await waitForDesk(demoPage)
        }
        await openMusic()
        await channelTwoChecks(demoPage, mobile)
        if (mobile) {
          await openMusic()
          await stripTouchChecks(demoPage)
        }
        await openMusic()
        await checkXXL(demoPage, mobile)
        await demoPage.goto(pathToFileURL(resolve(folder, 'local', 'cala.html')).href)
        await calaChecks(demoPage, mobile)
        await demoPage.goto(pathToFileURL(resolve(folder, 'local', '4x.html')).href)
        await fourXChecks(demoPage, mobile)
      } finally {
        await demoPage.close()
      }
      console.log('Passed installed MapSimulator on', mobile ? 'phone' : 'desktop')
    }
    await page.setViewportSize({ width: 1152, height: 768 })
    await open('waterfall')
    await page.getByText(/WebGPU is unavailable/).waitFor()
    const initial = await page.locator('h2').innerText()
    await page.locator('#next').click()
    assert.notEqual(await page.locator('h2').innerText(), initial)
    await page.locator('img').waitFor({ state: 'visible' })
    await page.locator('#previous').click()
    assert.equal(await page.locator('h2').innerText(), initial)
    await open('video')
    const mosaic = page.getByLabel('Mosaic', { exact: true })
    await mosaic.fill('71')
    assert.equal(await mosaic.getAttribute('aria-valuetext'), '71 %')
    await page.getByRole('button', { name: 'Clean', exact: true }).click()
    assert.equal(await mosaic.inputValue(), '0')
    await page.getByRole('button', { name: 'Echo', exact: true }).click()
    assert.equal(await mosaic.inputValue(), '40')
    await page.locator('#start').click()
    await page.getByText(/WebGPU is unavailable/).waitFor()
    assert.equal(await page.locator('#camera').isDisabled(), true)
    assert.equal(await page.evaluate(() => window.cameraRequests), 0)
    assert.deepEqual(errors, [])
    console.log('Passed offline startup without a GPU for the installed shell, viewer and video controls')
  } finally {
    await browser.close()
  }
  await checkVideoDesk(folder)
}

/** Render on software WebGPU. No media permission or physical device. */
export async function checkVideoDesk(folder) {
  const browser = await launchChrome({
    channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-webgpu',
      '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
  })
  try {
    const page = await browser.newPage({ offline: true })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      window.requests = []
      Object.defineProperty(navigator, 'mediaDevices', { value: {
        getUserMedia: options => new Promise(resolve => {
          window.requests.push(options)
          window.grant = () => {
            const source = document.createElement('canvas')
            source.width = 160
            source.height = 90
            const ctx = source.getContext('2d')
            ctx.fillStyle = '#ffcc55'
            ctx.fillRect(0, 0, 160, 90)
            const stream = source.captureStream(10)
            window.track = stream.getVideoTracks()[0]
            resolve(stream)
            requestAnimationFrame(() => ctx.fillRect(0, 0, 160, 90))
          }
        }),
      } })
    })
    await page.goto(pathToFileURL(resolve(folder, 'local/video.html')).href)
    await page.locator('#start').click()
    await page.locator('#camera').click()
    await page.evaluate(() => window.grant())
    await page.locator('#source').getByText('Camera', { exact: true }).waitFor()
    await page.locator('#freeze').click()
    assert.equal(await page.evaluate(() => window.track.readyState), 'ended')
    await page.getByLabel('Mosaic', { exact: true }).fill('62')
    const saved = page.waitForEvent('download')
    await page.locator('#save').click()
    const png = await readFile(await (await saved).path())
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16), 960)
    assert.equal(png.readUInt32BE(20), 540)
    const pixel = await page.evaluate(async base64 => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + base64
      await image.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.drawImage(image, -480, -270)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    }, png.toString('base64'))
    assert.ok(pixel[3] === 255 && pixel[0] > pixel[2], 'Expected the gold input frame in the exported image')
    await page.locator('#camera').click()
    await page.locator('#stop').click()
    await page.evaluate(() => window.grant())
    await page.waitForFunction(() => window.track.readyState === 'ended')
    assert.deepEqual(await page.evaluate(() => window.requests), Array(2).fill({ video: true, audio: false }))
    assert.equal(await page.locator('#source').textContent(), 'Standby')
    // Folding a window hides its iframe without navigating the page or
    // necessarily changing document.visibilityState inside the frame.
    await page.evaluate(() => {
      const frame = document.createElement('iframe')
      frame.src = location.href
      document.body.replaceChildren(frame)
    })
    const embedded = page.frameLocator('iframe')
    await embedded.locator('#start').click()
    await embedded.locator('#camera').click()
    await page.locator('iframe').evaluate(frame => { frame.hidden = true })
    await embedded.locator('#stop:disabled').waitFor({ state: 'attached' })
    assert.equal(await embedded.locator('#source').textContent(), 'Standby')
    assert.equal(await embedded.locator('body').evaluate(async () => {
      window.grant()
      await Promise.resolve()
      return window.track.readyState
    }), 'ended')
    assert.deepEqual(errors, [])
    console.log('Passed software video effects, frozen PNG pixels, camera release, folding and late permission')
  } finally {
    await browser.close()
  }
}

// Loading the page alone doesn't make a headless browser fetch a tab or home-screen icon.
async function checkMusicIcons(page) {
  const widths = await page.evaluate(() => Promise.all(
    [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(async link => {
      const image = new Image()
      image.src = link.href
      await image.decode()
      return image.naturalWidth
    }),
  ))
  assert.deepEqual(widths, [32, 64, 180])
}

// Simulate a release host without opening a port or giving the browser
// network access. The top-level directory is chosen by the site owner.
export async function checkHostedMusic(browser, folder) {
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block' })
  const host = 'https://example.invalid'
  const errors = []
  const assets = []
  const files = resolve(folder, 'local')
  const pages = new Map([
    ['/examples/waterfallmusic/', 'waterfallmusic-hosted.html'],
    ['/examples/mapsimulator/', 'map.html'],
    ['/examples/4xsimulator/', '4x.html'],
    ['/examples/duet/', 'duet.html'],
    ['/examples/phosphor/', 'phosphor.html'],
  ])
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === host) {
      const name = pages.get(url.pathname)
      if (name) return route.fulfill({ path: resolve(files, name) })
      if (/^\/(?:music-icon(?:\.svg|-(?:32|180)\.png)|preview\.webp|wallpapers\/[a-z-]+\.webp|audio\/[a-z0-9./_-]+\.(?:wav|mp3|ogg))$/i.test(url.pathname)) {
        assets.push(url.pathname)
        return route.fulfill({ path: resolve(files, url.pathname.slice(1)) })
      }
    }
    errors.push('Unexpected request ' + url.pathname)
    return route.abort()
  })
  try {
    await page.goto(host + '/examples/phosphor/')
    await page.locator('#play:enabled').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).count(), 1)
    assert.deepEqual(assets, [], 'Phosphor must be self-contained')
    await page.goto(host + '/examples/mapsimulator/')
    await page.waitForFunction(() => window.mapSimulator?.shadowRoot?.querySelector('[data-painted]'))
    await page.getByRole('button', { name: 'Apps', exact: true }).waitFor()
    await page.goto(host + '/examples/4xsimulator/')
    await page.waitForFunction(() => window.fourXSimulator?.bridge.position(0))
    await page.goto(host + '/examples/duet/')
    await page.getByLabel('Track 1 Level', { exact: true }).waitFor({ state: 'attached' })
    assert.deepEqual(assets, [], 'The galaxy, map and clip editors must be self-contained')
    await page.goto(host + '/examples/waterfallmusic/')
    await waitForDesk(page)
    await checkMusicIcons(page)
    await page.locator('music-dock > music-toolbar').waitFor({ state: 'attached' })
    assert.equal(await page.evaluate(() => document.baseURI), host + '/')
    assert.ok(assets.includes('/preview.webp'))
    const fullSize = () => assets.filter(name => name.startsWith('/wallpapers/') && !name.endsWith('-small.webp'))
    await page.locator('img.backdrop').evaluate(img => img.decode())
    assert.deepEqual(fullSize(), ['/wallpapers/hidden-sanctuary.webp'])
    await page.getByRole('button', {name:'Desktop pictures', exact:true}).click()
    const thumbs = page.locator('.wallpapers img')
    await thumbs.first().waitFor()
    assert.equal(await thumbs.evaluateAll(async images => {
      await Promise.all(images.map(img => img.decode()))
      return images.filter(img => img.naturalWidth === 480).length
    }), 15)
    assert.equal(fullSize().length, 1)
    await page.locator('.wallpapers').getByRole('button', {name:'Dusk', exact:true}).click()
    await page.locator('img.backdrop').evaluate(img => img.decode())
    assert.deepEqual(fullSize(), ['/wallpapers/hidden-sanctuary.webp','/wallpapers/golden-hour.webp'])
    assert.equal(await page.evaluate(() => window.waterfallMusic.transport.playing), false)
    assert.equal(assets.filter(path => path.startsWith('/audio/')).length, 0)
    await checkKeptSong(page)
    await checkHostedTransport(page)
    assert.deepEqual(errors, [])
    console.log('Passed the hosted desktops under /examples/ with on-demand site assets')
  } finally {
    await page.close()
  }
}
