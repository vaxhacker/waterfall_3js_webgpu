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
  const from = n => field('MIDI channel ' + n + ' MIDI From')
  assert.equal(await button('Routing').count(),0)
  await from(1).selectOption('track:2')
  assert.equal(await button('MIDI channel 1 Monitor Auto').getAttribute('aria-pressed'), 'true')
  await button('MIDI channel 1 Monitor In').click()
  assert.deepEqual(await audible(), [65])
  await field('MIDI channel 1 MIDI tap').selectOption('pre')
  assert.deepEqual(await audible(), [65, 62])
  await button('MIDI channel 1 Monitor Auto').click()
  await button('MIDI channel 1 Arm').click()
  assert.deepEqual(await audible(), [60], 'Auto monitoring must respect a playing local pattern')
  await button('MIDI channel 1 Monitor Off').click()
  assert.equal(await button('MIDI channel 1 Arm').getAttribute('aria-pressed'), 'true')
  assert.equal(await field('MIDI channel 1 MIDI tap').inputValue(), 'pre')
  await mixer.locator('.takes summary').click()
  await field('Print source').selectOption('2')
  await button('Print MIDI').click()
  const printed = await page.evaluate(() => window.waterfallMusic.sequence.routing(1).take)
  assert.equal(printed.active, false)
  assert.deepEqual(printed.notes.map(n => [n.note, n.velocity, n.at, n.length]), [[65, 80, 0, 1], [62, 70, 1, 0.5]])
  assert.deepEqual(await audible(), [60], 'An input print must not monitor or replace the pattern')
  const pitch = mixer.getByRole('spinbutton', { name: 'Pitch', exact: true })
  await pitch.fill('67')
  await pitch.press('Enter')
  assert.deepEqual(await audible(), [60], 'Editing an inactive take changed playback')
  await button('Use take').click()
  assert.deepEqual(await audible(), [67, 62])
  await button('Undo routing').click()
  assert.deepEqual(await audible(), [60])
  await button('Use take').click()
  await button('MIDI channel 1 Monitor In').click()
  assert.deepEqual(await audible(), [65, 62], 'Live input should override a selected take')
  await button('MIDI channel 1 Monitor Auto').click()
  assert.deepEqual(await audible(), [67, 62], 'The edited take should still be available')
  await button('MIDI channel 1 Monitor Off').click()
  await button('Use take').click()
  assert.deepEqual(await audible(), [60])

  // A rejected return path must leave both the DOM and the graph intact.
  await from(2).selectOption('track:1')
  await mixer.getByRole('alert').waitFor()
  assert.equal(await from(2).inputValue(), '')
  assert.ok(await mixer.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Mixer routing overflows')
  const snapshot = await page.evaluate(() => {
    const { sequence: s, documents, desktop } = window.waterfallMusic
    if (s.routing(2).feed) throw Error('Invalid route survived validation')
    desktop.close('midi')
    return documents.save()
  })

  await page.evaluate(() => window.waterfallMusic.desktop.open('notes'))
  const monitor = page.locator('midi-note-monitor')
  const points = monitor.locator('rect[data-note]')
  const stage = monitor.getByLabel('Monitor tap', { exact: true })
  await stage.selectOption({ label: 'Pre Track FX' })
  await monitor.getByLabel('Monitor track', { exact: true }).selectOption('2')
  assert.equal(await points.count(), 2)
  await stage.selectOption({ label: 'After Track FX' })
  assert.equal(await points.count(), 1)
  assert.ok(await monitor.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Tap monitor overflows')
  if (!mobile) {
    const midi = await downloaded(page, monitor.getByRole('button', { name: 'Export MIDI' }))
    assert.equal(midi.toString('ascii', 0, 4), 'MThd')
    assert.equal(midi.readUInt16BE(12), 480)
    // Channel two, the one passing note, an exact sixteenth, then 360 ticks of rest.
    assert.deepEqual([...midi.subarray(29)], [0, 0x91, 65, 80, 120, 0x81, 65, 0, 0x82, 104, 255, 47, 0])
  }
  const final = await page.evaluate(() => {
    const { sequence, documents, transport, desktop } = window.waterfallMusic
    desktop.close('notes')
    return { song: documents.save(), steps: sequence.steps(1), armed: transport.midi.describe().armed }
  })
  assert.deepEqual(final, { song: snapshot, steps: original, armed: [] })
  if (!mobile) await audioTapChecks(page)
  console.log('Passed internal MIDI routing, armed input print, take audition and tap monitor on', mobile ? 'phone' : 'desktop')
}

// Drive both directions of the same connection through the strip controls.
// Every note arriving at the instrument needs one attack and its own release.
async function checkSoloAndDelivery(page) {
  const mixer = page.locator('midi-channel-mixer')
  const field = name => mixer.getByLabel(name, { exact:true })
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
  await field('MIDI channel 1 MIDI To').selectOption('2')
  await field('MIDI channel 2 Instrument').selectOption('Wf33')
  assert.deepEqual(await wire(), one)
  for (const n of [1,2]) {
    await click('MIDI channel ' + n + ' solo')
    assert.deepEqual(await wire(), one, 'Solo broke delivery on channel ' + n)
    await click('MIDI channel ' + n + ' solo')
  }
  await field('MIDI channel 2 MIDI From').selectOption('channel:1')
  await click('MIDI channel 2 Monitor In')
  assert.deepEqual(await wire(), one, 'Parallel From and To doubled a note')
  const routed = await page.evaluate(() => window.waterfallMusic.documents.save())
  await page.evaluate(song => window.waterfallMusic.documents.load(song), saved)
  await page.evaluate(song => window.waterfallMusic.documents.load(song), routed)
  assert.deepEqual(await wire(), one, 'Song recall doubled a note')
  await field('MIDI channel 1 MIDI To').selectOption('0')
  await click('MIDI channel 2 solo')
  assert.deepEqual(await wire(), one, 'Solo lost the monitored Post FX input')
  await page.evaluate(song => window.waterfallMusic.documents.load(song), saved)
  await click('Select MIDI channel 1')
}

/** Exercise renderTap through the installed panel with a host-supplied in-memory deck. */
async function audioTapChecks(page) {
  await page.evaluate(() => {
    const { project, sequence } = window.waterfallMusic
    sequence.setChannel(1, { mute: true })
    const clip = new AudioBuffer({ length: 24000, numberOfChannels: 2, sampleRate: 48000 })
    clip.getChannelData(0)[4800] = 0.25
    clip.getChannelData(1)[9600] = -0.125
    project.routeClip(0, 'Field')
    project.clips.loadBuffer(0, clip)
    project.tune({
      audioMixFieldBypass: 0, audioFxFieldEqTrim: -6, audioFxFieldEqMix: 100,
      audioMixFieldDry: -12, audioMixFieldPan: 0, audioMixFieldTapeA: -60, audioMixFieldTapeB: -60,
    })
    window.waterfallMusic.desktop.open('mixer')
  })
  const desk = page.locator('sound-mixer')
  await desk.locator('.print summary').click()
  const panel = page.locator('music-audio-print')
  const source = panel.getByLabel('Audio From', { exact: true })
  const stage = panel.getByLabel('Audio tap', { exact: true })
  await panel.evaluate(async el => {
    const { project } = window.waterfallMusic
    const track = {
      print(_name, buffer) {
        if (!(buffer instanceof AudioBuffer) || buffer.numberOfChannels !== 2 ||
          buffer.sampleRate !== 48000 || buffer.length !== 24000) throw Error('Unexpected take format')
        let maximum = 0
        for (const channel of [0, 1]) {
          for (const value of buffer.getChannelData(channel)) maximum = Math.max(maximum, Math.abs(value))
        }
        // Keep the existing tap tolerances in 16-bit sample units.
        this.peak = Math.round(maximum * 32768)
      },
    }
    el.clips = { deck: project.clips, tracks: [{}, track] }
    await el.updateComplete
  })
  const destination = panel.getByLabel('Print to', { exact: true })
  assert.deepEqual(await destination.locator('option').allTextContents(), ['Track 1', 'Track 2'])
  await destination.selectOption({ label: 'Track 2' })
  const print = panel.getByRole('button', { name: 'Print pattern to Track 2' })
  const peak = async () => {
    await panel.evaluate(el => { delete el.clips.tracks[1].peak })
    await print.click()
    await panel.locator('fieldset:enabled button').waitFor()
    const value = await panel.evaluate(el => el.clips.tracks[1].peak)
    if (!Number.isFinite(value)) assert.fail(await panel.locator('footer [role=status]').textContent())
    return value
  }
  try {
    const main = await peak()
    assert.ok(main > 0, 'Main did not contain the imported recording')
    await source.selectOption({ label: 'Audio 02' })
    await stage.selectOption({ label: 'Pre FX' })
    const pre = await peak()
    await stage.selectOption({ label: 'Post FX' })
    const post = await peak()
    await stage.selectOption({ label: 'Post Mixer' })
    const mixed = await peak()
    // The clip itself has its own gain. Compare ratios between adjacent taps.
    assert.ok(pre > 100, 'No input on Audio 02')
    assert.ok(Math.abs(post - pre * 10 ** (-6 / 20)) < 3, JSON.stringify({ pre, post }))
    assert.ok(Math.abs(mixed - post * 10 ** (-12 / 20)) < 3, JSON.stringify({ post, mixed }))
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFieldMute: 1 }))
    assert.equal(await peak(), 0)
    await stage.selectOption({ label: 'Post FX' })
    assert.equal(await peak(), post)
    await stage.selectOption({ label: 'Pre FX' })
    assert.equal(await peak(), pre)

    const output = desk.getByLabel('Audio 02 Audio To', { exact: true })
    const group = desk.getByLabel('Audio 03 Audio To', { exact: true })
    await page.evaluate(() => window.waterfallMusic.project.tune({
      audioMixFieldMute: 0, audioMixBirdsDry: 0, audioMixBirdsPan: 0, audioMixBirdsTapeA: -60,
      audioMixBirdsTapeB: -60, audioMixBirdsMute: 0, audioMixBirdsBypass: 1,
    }))
    const input = desk.getByLabel('Audio 03 Audio From', {exact:true})
    const listen = mode => desk.getByRole('button',{name:'Audio 03 '+mode,exact:true}).click()
    await input.selectOption('Field')
    await source.selectOption({label:'Audio 03'})
    await stage.selectOption({label:'Pre FX'})
    assert.equal(await peak(),0,'Off must not pass the tap')
    await listen('Monitor Auto')
    assert.equal(await peak(),0,'Unarmed Auto must remain silent')
    await listen('Arm')
    assert.equal(await peak(),post,'Auto must open the selected tap when armed')
    await desk.getByLabel('Audio 03 tap',{exact:true}).selectOption({label:'Post Mixer'})
    assert.equal(await peak(),mixed)
    await listen('Monitor In')
    await listen('Arm')
    assert.equal(await peak(),mixed,'In must remain open without arm')
    assert.equal(await output.inputValue(),'main','Receiving a tap must keep the primary output')
    await input.selectOption('')
    assert.equal(await peak(),0)
    await output.selectOption('Birds')
    await source.selectOption({ label: 'Audio 03' })
    await stage.selectOption({ label: 'Pre FX' })
    assert.equal(await peak(), mixed, 'Submix input must receive the previous dry output')
    assert.equal(await group.locator('option[value="Field"]').isDisabled(),true)
    assert.equal(await group.inputValue(), 'main')
    await source.selectOption({ label: 'Main' })
    const routed = await peak()
    assert.ok(routed > 0 && Math.abs(routed - main) < 4, JSON.stringify({ routed, main }))
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixBirdsSolo: 1 }))
    assert.equal(await peak(), routed, 'Solo lost an upstream source')
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixBirdsSolo: 0, audioMixFieldSolo: 1 }))
    assert.equal(await peak(), routed, 'Solo lost its downstream bus')
    await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFieldSolo: 0 }))
    await group.selectOption('sends')
    assert.equal(await peak(), 0, 'A dry path leaked past Sends Only')
    await desk.getByRole('button', { name: 'Undo strip routing' }).click()
    assert.equal(await peak(), routed)
    await panel.getByLabel('Send A · all strips').selectOption('1')
    await panel.getByLabel('Send B · all strips').selectOption('2')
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
    await panel.evaluate(async el => {
      el.clips = undefined
      await el.updateComplete
    })
    assert.equal(await panel.getByText(/Track [12]|Clip [12]/).count(), 0, 'Private takes leaked into the desk')
    const state = await page.evaluate(() => {
      const { project, transport } = window.waterfallMusic
      return {
        input: project.clips.clipBuffer(0)?.getChannelData(0)[4800],
        doubled: !!project.clips.clipBuffer(1),
        live: !!project.audio.context,
        armed: transport.midi.describe().armed,
      }
    })
    assert.deepEqual(state, { input: 0.25, doubled: false, live: false, armed: [] })
    console.log('Passed print taps, mixer mute and clip isolation', { main, pre, post, mixed })
  } finally {
    await page.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
  }
}
