import assert from 'node:assert/strict'

// Exercise the same public operations as the mixer. Fixtures that require
// a full desk should explicitly create it, independently of factory defaults.
export async function fillTracks(page) {
  await page.evaluate(() => {
    const {project} = window.waterfallMusic
    for (let n = project.tracks.audio.length; n < 31; n++) project.addAudioTrack()
    for (let n = project.tracks.midi.length; n < 16; n++) project.addMidiTrack()
    project.sequence.selectChannel(1)
  })
}

export async function emptyTrackChecks(page) {
  const midi = page.locator('midi-channel-mixer')
  const audio = page.locator('sound-mixer')
  const button = (panel, name) => panel.getByRole('button', {name, exact:true})
  const strips = audio.locator('.generators mix-strip')
  await midi.waitFor()
  assert.equal(await midi.locator('.strip').count(), 0)
  assert.ok(await button(midi, 'Remove MIDI track').isDisabled())
  const initial = await page.evaluate(() => window.waterfallMusic.documents.save())
  await button(midi, 'Add MIDI track').click()
  assert.equal(await midi.locator('.strip').count(), 1)
  const field = title => midi.getByLabel('MIDI channel 1 ' + title, {exact:true})
  await field('Instrument').selectOption('Wf33')
  assert.equal(await field('Audio To').locator('option:checked').innerText(), 'No Output')
  await field('Audio To').selectOption({label:'+ Add audio track'})
  assert.equal(await field('Audio To').locator('option:checked').innerText(), 'Audio 01')
  await button(midi,'Add MIDI track').click()
  assert.equal(await field('Audio To').locator('option:checked').innerText(), 'Audio 01')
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
  assert.equal(await midi.locator('.strip').count(), 0)
  await page.evaluate(song => window.waterfallMusic.documents.load(song),initial)
  assert.equal(await page.evaluate(() => window.waterfallMusic.documents.save()), initial)
}
