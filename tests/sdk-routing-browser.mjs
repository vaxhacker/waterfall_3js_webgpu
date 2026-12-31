import { play, routeMenu } from './sdk-music-routes.mjs'
import { fillTracks } from './sdk-music-tracks.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

async function downloaded(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  return readFile(await file.path())
}

/** Start with a fresh installed WaterfallMusic page at each viewport. */
export async function routingChecks(page, mobile) {
  await fillTracks(page)
  const mixer = page.locator('midi-channel-mixer')
  const field = name => mixer.getByLabel(name, { exact: true })
  const button = name => mixer.getByRole('button', { name, exact: true })
  const audible = () => page.evaluate(() =>
    window.waterfallMusic.sequence.messages().filter(e => e.bytes[0] === 0x90).map(e => e.bytes[1]),
  )
  await mixer.waitFor()
  await checkSoloAndDelivery(page)
  const original = await page.evaluate(() => {
    const { sequence: s } = window.waterfallMusic
    s.clock(120, 4)
    s.setStep(1, 1, { note: 60, velocity: 100, gate: 50 })
    s.setStep(2, 1, { note: 65, velocity: 80, gate: 100 })
    s.setStep(2, 2, { note: 62, velocity: 70, gate: 50 })
    s.setEffects(2, { lowNote: 64 })
    return s.steps(1)
  })
  const from = n => routeMenu(mixer, 'MIDI channel ' + n + ' MIDI From')
  assert.equal(await button('Routing').count(),0)
  await from(1).choose('track:2')
  assert.deepEqual(await audible(), [65])
  await from(1).choose('track:2', 'pre')
  assert.deepEqual(await audible(), [65, 62])
  assert.equal(await from(1).point(), 'pre')
  assert.equal((await field('MIDI channel 1 MIDI tap').innerText()).trim(), 'Pre FX')
  await from(1).choose('')
  assert.deepEqual(await audible(), [60])
  await from(1).choose('track:2', 'pre')

  // A return path is shown with its reason and cannot be chosen.
  assert.match((await from(2).row('track:1')).blocked, /Makes a loop · CH 0[12] → CH 0[12]/)
  await from(2).field.click()
  await from(2).menu.locator('[role=option][data-id="track:1"]').click({ force: true })
  await page.keyboard.press('Escape')
  assert.equal(await from(2).value(), '')
  assert.equal(await mixer.getByRole('alert').count(), 0)
  assert.ok(await mixer.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Mixer routing overflows')
  const snapshot = await page.evaluate(() => {
    const { sequence: s, documents, desktop } = window.waterfallMusic
    if (s.routing(2).feed) throw Error('Invalid route survived validation')
    desktop.close('midi')
    return documents.save()
  })

  // The Export window saves the notes of a track. What belongs to sound goes away.
  await page.evaluate(() => window.waterfallMusic.desktop.open('export'))
  const saving = page.locator('music-export')
  await saving.locator('summary').click()
  await saving.getByLabel('File', { exact: true }).click()
  await saving.locator('[role=option][data-id="midi2"]').click()
  assert.equal(await saving.getByRole('spinbutton').count() + await saving.getByRole('checkbox').count(), 0)
  assert.ok(await saving.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'The Export window overflows')
  if (!mobile) {
    const midi = await downloaded(page, saving.getByRole('button', { name: 'Export', exact: true }))
    assert.equal(midi.toString('ascii', 0, 4), 'MThd')
    assert.equal(midi.readUInt16BE(12), 480)
    // Channel two, the one passing note, an exact sixteenth, then 360 ticks of rest.
    assert.deepEqual([...midi.subarray(29)], [0, 0x91, 65, 80, 120, 0x81, 65, 0, 0x82, 104, 255, 47, 0])
  }
  const final = await page.evaluate(() => {
    const { sequence, documents, transport, desktop } = window.waterfallMusic
    desktop.close('export')
    return { song: documents.save(), steps: sequence.steps(1), armed: transport.midi.describe().armed }
  })
  assert.deepEqual(final, { song: snapshot, steps: original, armed: [] })
  if (!mobile) await audioTapChecks(page)
  console.log('Passed internal MIDI routing and MIDI files on', mobile ? 'phone' : 'desktop')
}

// Drive both directions of the same connection through the strip controls.
// Every note arriving at the instrument needs one attack and its own release.
async function checkSoloAndDelivery(page) {
  const mixer = page.locator('midi-channel-mixer')
  const click = name => mixer.getByRole('button', { name, exact:true }).click()
  const wire = () => page.evaluate(() => window.waterfallMusic.sequence.messages()
    .filter(({bytes}) => bytes[0] === 0x91 || bytes[0] === 0x81)
    .map(({bytes}) => bytes))
  const saved = await page.evaluate(() => {
    const {documents, sequence} = window.waterfallMusic
    const song = documents.save()
    sequence.setStep(1,1,{note:60,velocity:87})
    return song
  })
  const one = [[0x91,60,87],[0x81,60,0]]
  await routeMenu(mixer, 'MIDI channel 1 MIDI To').choose('2')
  await play(page, 2, 'Wf33')
  assert.deepEqual(await wire(), one)
  for (const n of [1,2]) {
    await click('MIDI channel ' + n + ' solo')
    assert.deepEqual(await wire(), one, 'Solo broke delivery on channel ' + n)
    await click('MIDI channel ' + n + ' solo')
  }
  await routeMenu(mixer, 'MIDI channel 2 MIDI From').choose('channel:1')
  assert.deepEqual(await wire(), one, 'Parallel From and To doubled a note')
  const routed = await page.evaluate(() => window.waterfallMusic.documents.save())
  await page.evaluate(song => window.waterfallMusic.documents.load(song), saved)
  await page.evaluate(song => window.waterfallMusic.documents.load(song), routed)
  assert.deepEqual(await wire(), one, 'Song recall doubled a note')
  await routeMenu(mixer, 'MIDI channel 1 MIDI To').choose('0')
  await click('MIDI channel 2 solo')
  assert.deepEqual(await wire(), one, 'Solo lost the monitored Post FX input')
  await page.evaluate(song => window.waterfallMusic.documents.load(song), saved)
  await click('Select MIDI channel 1')
}

/** Measure each tap through the same stereo output. Strip 3 listens to strip 2
 * with flat controls. Remove the parallel dry path only while measuring a tap. */
async function audioTapChecks(page) {
  await page.evaluate(() => {
    const { project, sequence } = window.waterfallMusic
    sequence.setChannel(1, { mute: true })
    // Keep both clicks quiet. The fixed soft clipper on the way to Main
    // would change the gain ratios of louder peaks before we measure them.
    const clicks = new AudioBuffer({ length: 24000, numberOfChannels: 2, sampleRate: 48000 })
    clicks.getChannelData(0)[4800] = 0.04
    clicks.getChannelData(1)[9600] = -0.02
    project.sampler.loadBuffer(1, clicks)
    project.sampler.route({ channel: 3, keyPad: 1 })
    project.routeAudio(3, 'Field')
    sequence.setStep(3, 1, { note: 60, velocity: 127 })
    project.tune({
      audioMixFieldBypass: 0, audioFxFieldEqTrim: -6, audioFxFieldEqMix: 100,
      audioMixFieldDry: -12, audioMixFieldPan: 0, audioMixFieldTapeA: -60, audioMixFieldTapeB: -60,
      audioMixBirdsDry: 0, audioMixBirdsPan: 0, audioMixBirdsTapeA: -60, audioMixBirdsTapeB: -60, audioMixBirdsMute: 0, audioMixBirdsBypass: 1,
    })
  })
  const desk = page.locator('sound-mixer')
  const front = id => page.evaluate(id => window.waterfallMusic.desktop.open(id), id)
  // Both windows cover each other, so bring forward the one that is used next.
  const route = async (menu, ...choice) => {
    await front('mixer')
    await menu.choose(...choice)
  }
  const input = routeMenu(desk, 'Audio 03 Audio From'), output = routeMenu(desk, 'Audio 02 Audio To'), group = routeMenu(desk, 'Audio 03 Audio To')
  const saving = page.locator('music-export')
  const peak = async track => {
    await front('export')
    const prior = await page.evaluate(track => {
      if (track === 'main') return
      const { project } = window.waterfallMusic
      const other = track === 'Field' ? 'Birds' : 'Field'
      const route = project.submix[other] ?? 'main'
      if (route !== 'main') return
      project.routeStrip(other, 'sends')
      return other
    }, track)
    let file
    try {
      file = await downloaded(page, saving.getByRole('button', { name: 'Export', exact: true }))
    } finally {
      if (prior) await page.evaluate(bus => window.waterfallMusic.project.routeStrip(bus, 'main'), prior)
    }
    assert.equal(file.toString('ascii', 0, 4), 'RIFF')
    assert.equal(file.readUInt16LE(22), 2)
    assert.equal(file.readUInt32LE(24), 48000)
    assert.equal(file.readUInt16LE(34), 16)
    assert.equal(file.length, 44 + 24000 * 4)
    let maximum = 0
    for (let i = 44; i < file.length; i += 2) maximum = Math.max(maximum, Math.abs(file.readInt16LE(i)))
    return maximum
  }
  try {
    const main = await peak('main')
    assert.ok(main > 0, 'Main did not contain the sampler')
    await route(input, 'Field', 'pre')
    const pre = await peak('Birds')
    await route(input, 'Field', 'post')
    const post = await peak('Birds')
    const mixed = await peak('Field')
    // The sampler has a gain of its own. Compare ratios between adjacent taps.
    assert.ok(pre > 100, 'No input on Audio 02')
    assert.ok(Math.abs(post - pre * 10 ** (-6 / 20)) < 3, JSON.stringify({ pre, post }))
    assert.ok(Math.abs(mixed - post * 10 ** (-12 / 20)) < 3, JSON.stringify({ post, mixed }))
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFieldMute: 1 }))
    assert.equal(await peak('Field'), 0)
    assert.equal(await peak('Birds'), post, 'Mute must not reach a tap before it')
    await route(input, 'Field', 'pre')
    assert.equal(await peak('Birds'), pre)
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFieldMute: 0 }))
    await route(input, 'Field', 'mixer')
    assert.equal(await peak('Birds'), mixed)
    assert.equal(await output.value(), 'main', 'Receiving a tap must keep the primary output')
    await route(input, '')
    assert.equal(await peak('Birds'), 0)
    await route(output, 'Birds')
    assert.equal(await peak('Birds'), mixed, 'Submix input must receive the previous dry output')
    await front('mixer')
    assert.match((await group.row('Field')).blocked, /loop/)
    assert.equal(await group.value(), 'main')
    const routed = await peak('main')
    assert.ok(routed > 0 && Math.abs(routed - main) < 4, JSON.stringify({ routed, main }))
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixBirdsSolo: 1 }))
    assert.equal(await peak('main'), routed, 'Solo lost an upstream source')
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixBirdsSolo: 0, audioMixFieldSolo: 1 }))
    assert.equal(await peak('main'), routed, 'Solo lost its downstream bus')
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFieldSolo: 0 }))
    await route(group, 'sends')
    assert.equal(await peak('main'), 0, 'A dry path leaked past Sends Only')
    await page.locator('history-buttons[editing]').getByRole('button', { name: 'Undo', exact: true }).click()
    assert.equal(await peak('main'), routed)
    // A new song sends to both after the level.
    await front('mixer')
    await desk.getByRole('button', { name: 'Return A Pre', exact: true }).click()
    await page.evaluate(() => {
      const { documents, project } = window.waterfallMusic
      const previous = documents.save()
      if (project.sendModes.TapeA !== 'pre' || project.sendModes.TapeB !== 'post') throw Error('A/B modes')
      project.routeStrip('Birds', 'Grains')
      const next = documents.save()
      if (documents.inspect(next).audio.paths !== 2) throw Error('Summary lost nested bus')
      documents.load(previous)
      documents.revert()
      if (documents.save() !== next || project.submix.Birds !== 'Grains') throw Error('Nested route lost')
      for (const submix of [{ Field: 'Birds', Birds: 'Grains', Grains: 'Field' }, { Unknown: 'Field' }, { Field: 'Master' }, {}, null]) {
        const bad = JSON.stringify({ ...JSON.parse(next), submix })
        for (const action of ['load', 'inspect']) {
          let rejected = false
          try { documents[action](bad) } catch { rejected = true }
          if (!rejected || documents.save() !== next) throw Error('Invalid audio graph was accepted')
        }
      }
      documents.load(previous)
    })
    const state = await page.evaluate(() => {
      const { project, transport } = window.waterfallMusic
      return {
        printed: project.clips.takes().some(({ buffer }) => buffer),
        live: !!project.audio.context,
        armed: transport.midi.describe().armed,
      }
    })
    assert.deepEqual(state, { printed: false, live: false, armed: [] })
    console.log('Passed strip taps and mixer mute', { main, pre, post, mixed })
  } finally {
    await page.evaluate(() => {
      window.waterfallMusic.desktop.close('export')
      window.waterfallMusic.desktop.close('mixer')
    })
  }
}
