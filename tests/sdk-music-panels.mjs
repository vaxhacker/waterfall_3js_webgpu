import { picked, pickOption } from './music-dropdown.mjs'
import { play, routeMenu } from './sdk-music-routes.mjs'
import { closeDevice, deviceWindow, fillTracks, openDevice } from './sdk-music-tracks.mjs'
import assert from 'node:assert/strict'

// Presets are chosen in the device's titlebar, the same one for every device.
async function preset(mixer, id, name) {
  const bar = mixer.locator('rack-device[data-device="' + id + '"] face-picker').first()
  await bar.locator('button').first().click()
  await bar.getByRole('option', { name, exact: true }).click()
}

// Exercise the actual packaged editors, including the non-MIDI effects and
// modulators. Opening or closing a face must not create a patch or start audio.
export async function musicPanelChecks(page) {
  await fillTracks(page)
  await wavePanelChecks(page)
  await abyssalChecks(page)
  await illustratedRigChecks(page)
  await triggerChecks(page)
  await insertChecks(page)
  const baseline = await page.evaluate(async () => {
    const { desktop, launcher, project, transport } = window.waterfallMusic
    desktop.close('midi')
    return {
      song: window.waterfallMusic.documents.save(),
      ids: launcher.apps.map(app => app.id).filter(id => id.startsWith('constellation-')),
      rack: JSON.stringify(project.constellation),
      playing: transport.playing,
      context: !!project.audio.context,
    }
  })
  assert.equal(baseline.ids.length, 67)
  assert.equal(new Set(baseline.ids).size, baseline.ids.length)
  assert.equal(baseline.playing || baseline.context, false)
  for (const app of baseline.ids) {
    const id = app.slice('constellation-'.length)
    await openDevice(page, app)
    await page.evaluate(() => window.waterfallMusic.desktop.close('midi'))
    // Closing a detached effect puts its editor back in the open Audio Mixer.
    const panel = deviceWindow(page).locator('[data-instrument="' + id + '"]')
    await panel.waitFor({ state: 'visible' })
    const { width, height } = await panel.boundingBox()
    assert.ok(width >= 120 && height > 25, app + ' has no usable face')
    assert.equal(await panel.locator('music-toolbar, input[type=file], [aria-label="Sequence input"], [aria-label="Trigger source"]').count(), 0, id)
    assert.equal(await panel.getByRole('button', {name:/download|export/i}).count(), 0, id)
    assert.equal(await page.locator('music-toolbar').count(), 1, app)
    if (id === 'foldwater') await foldwaterChecks(panel)
    await closeDevice(page, app)
    await panel.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(id => window.waterfallMusic.launcher.isOpen(id), app), false, app)
    // A device that went on a track to be seen comes off again.
    await page.evaluate(song => window.waterfallMusic.documents.load(song), baseline.song)
  }
  const result = await page.evaluate(() => {
    const { project, transport } = window.waterfallMusic
    return [JSON.stringify(project.constellation), transport.playing, !!project.audio.context]
  })
  assert.deepEqual(result, [baseline.rack, false, false])
}

// Exercise a burst in a single task so no render separates the edits.
async function foldwaterChecks(panel) {
  for (const name of ['Pulses', 'Hold root'])
    assert.ok(await panel.getByRole('button', {name, exact:true}).isVisible())
  const ribbon = panel.locator('svg[aria-label^="Ribbon"]')
  const trace = () => ribbon.locator('path').evaluateAll(paths => paths.map(path => path.getAttribute('d')))
  const before = await trace()
  const { initial, edited } = await panel.evaluate(root => {
    const read = () => window.waterfallMusic.project.constellation.foldwater.patch
    const initial = read()
    for (const step of [2, 3]) root.querySelector(`[aria-label="Strand A pulse ${step}"]`).click()
    const ribbon = root.querySelector('svg[aria-label^="Ribbon"]')
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowUp'])
      ribbon.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true }))
    return { initial, edited:read() }
  })
  assert.equal(edited.hits0, initial.hits0 ^ 0b110)
  assert.equal(edited.bend, initial.bend + 2)
  assert.equal(edited.fold, initial.fold + 2)
  await panel.getByLabel(`Ribbon · Bend ${edited.bend} percent · Fold ${edited.fold} percent`, {exact:true}).waitFor()
  assert.notDeepEqual(await trace(), before)
}

// The titlebar owns the programs. The Lit panel must never add a
// second parameter bank or route its own MIDI, even after a strip change.
export async function wavePanelChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  const choose = async n => {
    await mixer.getByRole('button', {name: 'Select MIDI channel ' + n, exact:true}).click()
    await play(page, n, 'device:onewave')
  }
  const face = mixer.locator('[data-model="onewave"]')
  const tone = face.locator('music-one-wave').getByLabel('Tone', {exact:true})
  const patch = n => page.evaluate(n => window.waterfallMusic.sequence.chain(n).patches.onewave, n)
  await choose(3)
  await preset(mixer, 'onewave', 'Tine drop')
  await tone.waitFor()
  assert.equal(await picked(tone), 'Tine')
  assert.equal((await patch(3)).tone, 6)
  assert.equal(await face.locator('.deviceControls, .panelMode, input[type=file]').count(), 0)
  assert.equal(await face.getByLabel(/MIDI (From|To|channel)|Receive channel/).count(), 0)
  assert.equal(await face.getByLabel('One Wave program', {exact:true}).count(), 0)
  assert.equal(await face.getByRole('button', {name:'Reset', exact:true}).count(), 0)
  assert.equal(await face.locator('music-one-wave').evaluate(el => el.clientWidth > 0 && el.scrollWidth <= el.clientWidth + 1), true)
  const filter = face.locator('music-one-wave face-picker[data-setting=filterType]')
  const button = filter.getByRole('combobox', {name:'Filter type', exact:true})
  const beforeFilter = await patch(3)
  await button.click()
  const bounds = await filter.evaluate(async el => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    const trigger = el.shadowRoot.querySelector('button').getBoundingClientRect()
    const menu = el.shadowRoot.querySelector('#picker').getBoundingClientRect()
    return {
      width:trigger.width, height:trigger.height, popup:menu.width,
      gap:Math.min(Math.abs(trigger.bottom - menu.top), Math.abs(trigger.top - menu.bottom)),
      aligned:Math.min(Math.abs(trigger.left - menu.left), Math.abs(trigger.right - menu.right)),
      inside:menu.top >= 0 && menu.left >= 0 && menu.right <= innerWidth && menu.bottom <= innerHeight,
    }
  })
  assert.ok(bounds.width <= 160 && bounds.height <= 36 && bounds.popup <= 170, JSON.stringify(bounds))
  assert.ok(bounds.inside && bounds.gap <= 3 && bounds.aligned <= 6, JSON.stringify(bounds))
  await button.press('End')
  await button.press('Escape')
  assert.deepEqual(await patch(3), beforeFilter)
  await button.click()
  const band = filter.getByRole('option', {name:'Band-pass', exact:true})
  assert.equal(await band.locator('svg').count(), 1)
  await band.click()
  assert.deepEqual(await patch(3), {...beforeFilter, filterType:2})
  await pickOption(tone, 3)
  const saved = await patch(3)
  assert.equal(saved.tone, 3)
  await choose(4)
  await preset(mixer, 'onewave', 'Default')
  assert.equal((await patch(4)).tone, 0)
  assert.deepEqual(await patch(3), saved)
  await page.evaluate(() => {
    const { sequence } = window.waterfallMusic
    for (const n of [3, 4]) sequence.editChain(n, {remove:'onewave'})
  })
}

// The picker adds the device to the instrument's audio strip.
async function insertChecks(page) {
  const saved = await page.evaluate(() => window.waterfallMusic.documents.save())
  await openDevice(page, 'constellation-millwheel')
  const panel = deviceWindow(page).locator('[data-instrument="millwheel"]')
  await panel.waitFor()
  assert.equal(await panel.getByLabel('Input strip', { exact: true }).count(), 0)
  const [strip, destination, on] = await page.evaluate(() => {
    const { project, sequence } = window.waterfallMusic
    const { strip, on } = project.constellation.millwheel
    return [strip, project.audioTo(sequence.selectedChannel), on]
  })
  assert.equal(strip, destination)
  assert.equal(on, true)
  await closeDevice(page, 'constellation-millwheel')
  await page.evaluate(song => window.waterfallMusic.documents.load(song), saved)
}

// A modulation trigger listens without taking the channel's audio destination.
async function triggerChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  const choose = (n, on) => play(page, n, 'trigger:cascade8', on)
  const before = await page.evaluate(() => window.waterfallMusic.project.constellation)
  const read = () => page.evaluate(() => {
    const {channel, on, patch} = window.waterfallMusic.project.constellation.cascade8
    return [channel, on, patch.noteSource]
  })
  await choose(3)
  assert.deepEqual(await read(), [3, false, 1])
  await routeMenu(mixer, 'MIDI channel 3 MIDI To').field.waitFor({state:'attached'})
  await choose(4)
  assert.deepEqual(await read(), [4, false, 1])
  await choose(4, false)
  assert.deepEqual(await read(), [0, false, 0])
  await page.evaluate(rack => window.waterfallMusic.project.setConstellation(rack), before)
}

async function abyssalChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  await mixer.getByRole('button', {name: 'Select MIDI channel 3', exact:true}).click()
  await play(page, 3, 'device:abyssal')
  const face = mixer.locator('[data-model="abyssal"]')
  const shown = mixer.locator('rack-device[data-device="abyssal"] face-picker').first().locator('button').first()
  await preset(mixer, 'abyssal', 'Blue Descent')
  await face.locator('.ab-strip-lane:not([data-picked]) button').first().click()
  // Looking at another lane is not an edit.
  assert.equal((await shown.innerText()).trim(), 'Blue Descent')
  assert.equal(await face.locator('.ab-strip-lane').count(), 8)
  assert.equal(await face.locator('.deviceControls, .panelMode, input[type=file]').count(), 0)
  const fader = face.locator('.ab-strip-lane[data-picked] input[type=range]').first()
  const previous = Number(await fader.inputValue())
  await fader.press(previous < 100 ? 'ArrowUp' : 'ArrowDown')
  assert.notEqual(Number(await fader.inputValue()), previous)
  assert.match(await shown.innerText(), /edited/)
  await page.evaluate(() => window.waterfallMusic.sequence.editChain(3, {remove:'abyssal'}))
}

async function illustratedRigChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  await mixer.getByRole('button', {name: 'Select MIDI channel 3', exact:true}).click()
  for (const id of ['pedal', 'amp', 'cabinet']) {
    await page.evaluate(id => window.waterfallMusic.sequence.editChain(3, {add:id}), id)
    // The titlebar has the presets, so the face under it shows none.
    const bar = mixer.locator('rack-device[data-device="' + id + '"] face-picker').first()
    const box = bar.locator('button').first()
    const snapshot = () => page.evaluate(() => window.waterfallMusic.sequence.chain(3))
    await box.waitFor()
    const before = await snapshot()
    await box.click()
    const choices = bar.getByRole('option')
    await choices.first().waitFor()
    await box.press('Escape')
    assert.deepEqual(await snapshot(), before)
    await box.click()
    await choices.last().click()
    assert.equal(await box.getAttribute('aria-expanded'), 'false')
    assert.notDeepEqual(await snapshot(), before, id)
    await page.evaluate(id => window.waterfallMusic.sequence.editChain(3, {remove:id}), id)
  }
}
