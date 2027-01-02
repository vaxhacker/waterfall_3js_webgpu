import assert from 'node:assert/strict'
import { play, routeMenu } from './sdk-music-routes.mjs'

// Exercise the same public operations as the mixer. Fixtures that require
// a full desk should explicitly create it, independently of factory defaults.
// Sixteen of each is the limit. The audio tracks come first, so that every
// MIDI track finds its own and plays into it.
// A blank track has no PX. Install it on the tracks the test will edit so
// the launcher cannot fall back to the only sequencer on a different track.
export async function fillTracks(page, sequencers = []) {
  await page.evaluate(channels => {
    const { project, sequence } = window.waterfallMusic
    project.batch(() => {
      while (project.tracks.audio.length < 16) project.addAudioTrack()
      while (project.tracks.midi.length < 16) project.addMidiTrack()
    })
    // The full-desk fixtures use the original 24-step songs.
    for (const channel of channels)
      sequence.setGenerator(channel, { active: null, patches: {}, px: true })
    sequence.selectChannel(1)
  }, sequencers)
}

/** The windows that hold one device or a whole chain. */
export const deviceWindow = page => page.locator('desktop-window[data-guest]')

/** Open a device by its name, on the selected track or on the only track that has
 * it. For a device on no track the picker opens at it, and a person presses Add. */
export async function openDevice(page, name) {
  const open = () => page.evaluate(async name => {
    const { launcher } = window.waterfallMusic
    await launcher.open(name)
    return launcher.isOpen(name)
  }, name)
  if (await open()) return
  await page.locator('music-device-browser .case > footer > button.add').click()
  assert.ok(await open(), name + ' did not open on its track')
}
export const closeDevice = (page, name) => page.evaluate(name => window.waterfallMusic.launcher.close(name), name)

export async function emptyTrackChecks(page) {
  const midi = page.locator('midi-channel-mixer')
  const audio = page.locator('sound-mixer')
  const button = (panel, name) => panel.getByRole('button', {name, exact:true})
  // PX19Lite in the chain below has parts called strip as well.
  const tracks = midi.locator('.strips > .strip')
  const strips = audio.locator('.generators mix-strip')
  await midi.waitFor()
  assert.equal(await tracks.count(), 0)
  assert.ok(await button(midi, 'Remove MIDI track').isDisabled())
  const initial = await page.evaluate(() => window.waterfallMusic.documents.save())
  await button(midi, 'Add MIDI track').click()
  assert.equal(await tracks.count(), 1)
  const name = midi.getByLabel('MIDI channel 1 name', {exact:true})
  assert.equal(await name.inputValue(), 'MIDI 1')
  await play(page, 1, 'Wf33')
  assert.equal(await name.inputValue(), 'WF-33')
  const audioTo = routeMenu(midi, 'MIDI channel 1 Audio To')
  // Its first instrument brings an audio channel along.
  assert.equal(await audioTo.text(), 'WF-33')
  assert.equal(await audioTo.value(), 'Falls')
  await button(midi,'Add MIDI track').click()
  assert.equal(await audioTo.value(), 'Falls')
  await button(midi,'Remove MIDI track').click()
  await page.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
  await audio.waitFor()
  assert.equal(await strips.count(), 1)
  await button(audio, 'Remove audio track').click()
  assert.equal(await strips.count(), 0)
  assert.ok(await button(audio, 'Remove audio track').isDisabled())
  assert.equal(await page.evaluate(() => window.waterfallMusic.project.audioTo(1)), 'off')
  await button(audio,'Add audio track').click()
  await button(audio,'Add audio track').click()
  assert.equal(await strips.count(), 2)
  const add = await button(audio,'Add audio track').boundingBox()
  const remove = await button(audio,'Remove audio track').boundingBox()
  assert.equal(add.y, remove.y, 'Audio track buttons belong together')
  await button(audio,'Remove audio track').click()
  assert.equal(await strips.count(), 1)
  await page.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
  await button(midi, 'Remove MIDI track').click()
  assert.equal(await tracks.count(), 0)
  await page.evaluate(song => window.waterfallMusic.documents.load(song),initial)
  assert.equal(await page.evaluate(() => window.waterfallMusic.documents.save()), initial)
}
