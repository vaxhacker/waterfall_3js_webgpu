import { picked, pickOption } from './music-dropdown.mjs'
import { play, plays, routeMenu } from './sdk-music-routes.mjs'
import { closeDevice, deviceWindow, fillTracks, openDevice } from './sdk-music-tracks.mjs'
import assert from 'node:assert/strict'

// Start on the real desktop with MIDI Mixer open. Closing it here would hide a regression.
export async function millraceChecks(page) {
  await fillTracks(page)
  const mixer = page.locator('midi-channel-mixer')
  const face = page.locator('music-generator .mr')
  const toolbar = page.getByRole('toolbar', { name: 'Transport', exact: true })
  // The keys are slotted into the bar, so they are looked up from the element around it.
  const playback = name => page.locator('music-toolbar').getByRole('button', { name, exact: true })
  const button = name => face.getByRole('button', { name, exact: true })
  const field = name => face.getByLabel(name, { exact: true })
  const state = () => page.evaluate(() => window.waterfallMusic.transport.describe())
  const open = () => openDevice(page, 'generate-millrace')
  const showMixer = async () => {
    await page.locator('nav button[data-id="midi"]').click()
    await toolbar.waitFor()
    assert.equal(await toolbar.count(), 1)
  }
  const select = channel => mixer.getByRole('button', { name: 'Select MIDI channel ' + channel, exact: true }).click()
  await mixer.waitFor()
  await toolbar.waitFor()
  await select(3)
  // It belongs on a track, so Apps does not list it. Its old name still finds it.
  await open()
  await face.waitFor()
  assert.equal(await page.locator('music-generator').getByRole('button', { name: /export|download/i }).count(), 0)
  assert.equal(await page.evaluate(() => window.waterfallMusic.desktop.isOpen('midi')), true)
  assert.equal(await toolbar.count(), 1)
  assert.equal(await toolbar.isVisible(), true)
  const panel = deviceWindow(page).locator('music-generator')
  const source = face.getByRole('combobox', { name: 'Pattern source', exact: true })
  assert.equal(await panel.locator('.generator-strip,.routing,music-toolbar,[role=toolbar]').count(), 0)
  assert.equal(await panel.getByLabel(/Generator track|Generator send channel|Generator MIDI To|Generator Audio To/).count(), 0)
  assert.equal(await panel.getByRole('button', { name: /^(generator|enable|on|play|pause|stop|rewind|loop)( mix)?$/i }).count(), 0)
  assert.equal(await panel.locator('[title^="Play"],[title^="Stop"],[title^="Mute"]').count(), 0)
  assert.doesNotMatch(await panel.innerText(), /MIDI CH|MIDI To|Audio To|\bBPM\b/i)
  assert.equal(await picked(source), 'Phrase only')
  // The titlebar takes it off the track. A menu inside it does not.
  await source.click()
  assert.deepEqual((await source.page().locator('music-dropdown #menu:popover-open').getByRole('option').allTextContents()).map(name => name.trim()), ['Phrase only', 'Phrase + steps'])
  await source.press('Escape')
  await showMixer()
  await play(page, 3, 'Wf33')
  assert.equal(await routeMenu(mixer, 'MIDI channel 3 MIDI To').count(), 0)
  const audio = routeMenu(mixer, 'MIDI channel 3 Audio To')
  await audio.choose('Drone')
  await open()
  const stopped = await state()
  assert.equal(stopped.state, 'stopped')
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.generator(3).active), 'millrace')
  // From another track the same window comes back. That track stays as it was.
  await showMixer()
  await select(2)
  await open()
  assert.equal(await deviceWindow(page).count(), 1)
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.generator(2).active), null)
  // A second one has settings of its own.
  await closeDevice(page, 'generate-millrace')
  await page.evaluate(() => window.waterfallMusic.sequence.setGenerator(2, { active: 'millrace', patches: {} }))
  await open()
  // The titlebar has the presets, as on every device.
  const presets = deviceWindow(page).locator('face-picker').first()
  await presets.locator('button').first().click()
  await presets.getByRole('option', { name: 'Kingfisher', exact: true }).click()
  await closeDevice(page, 'generate-millrace')
  await page.evaluate(() => window.waterfallMusic.sequence.setGenerator(2, { active: null, patches: {} }))
  await showMixer()
  await select(3)
  await open()
  assert.equal(await picked(source), 'Phrase only')
  assert.match(await presets.locator('button').first().innerText(), /Default/, 'Track 3 keeps its own preset')
  // The arrows on the bottom toolbar take a whole drag back.
  const undo = () => page.locator('history-buttons[editing]').getByRole('button', { name: 'Undo', exact: true }).click()
  // Exercise the real dial across several input events, including a re-render.
  const density = field('Density dial')
  await density.scrollIntoViewIfNeeded()
  const box = await density.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const initial = Number(await density.inputValue())
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 49, y, { steps: 8 })
  await page.mouse.up()
  assert.ok(Number(await density.inputValue()) > initial + 1)
  await undo()
  assert.equal(Number(await density.inputValue()), initial)

  await button('Store B').click()
  await button('Hold 1').click()
  await button('New end').click()
  await button('Go to B').click()
  await button('Step 1').click()
  await undo()
  assert.deepEqual(await state(), stopped)

  const saved = await page.evaluate(() => window.waterfallMusic.documents.save())
  await pickOption(source, 'Phrase + steps')
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.generator(3).layer), true)
  await page.evaluate(song => window.waterfallMusic.documents.load(song), saved)
  // The device windows of the song before have closed.
  await open()
  assert.equal(await picked(source), 'Phrase only')
  await showMixer()
  assert.equal(await audio.value(), 'Drone')
  assert.equal(await plays(mixer, 3), 'WF-33')
  const wire = await page.evaluate(() => {
    const { sequence } = window.waterfallMusic
    return {
      channels: [...new Set(sequence.messages().filter(e => e.voice !== undefined).map(e => 1 + (e.bytes[0] & 15)))],
    }
  })
  assert.deepEqual(wire, { channels: [3] })

  await playback('Play mix').click()
  await page.waitForFunction(() => window.waterfallMusic.transport.playing && window.waterfallMusic.transport.position > 0)
  await open()
  await face.locator('.mr-slot[data-now="true"]').waitFor()
  assert.equal(await toolbar.count(), 1)
  assert.equal(await toolbar.isVisible(), true)
  await button('Vary').click()
  assert.equal((await state()).state, 'playing')

  // The bar and its keys work with Millrace in front.
  await playback('Pause mix').click()
  const paused = await state()
  assert.equal(paused.state, 'paused')
  await button('New end').click()
  assert.deepEqual(await state(), paused)
  await page.keyboard.press('s')
  await page.waitForFunction(() => window.waterfallMusic.transport.describe().state === 'stopped')
  assert.equal((await state()).position, 0)
  await closeDevice(page, 'generate-millrace')
  await toolbar.waitFor()
  assert.equal(await toolbar.count(), 1)
  assert.equal(await audio.value(), 'Drone')
  console.log('Passed mixer-only transport, stopped, playing and paused Millrace edits and routing recall')
}
