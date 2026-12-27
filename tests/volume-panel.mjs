import assert from 'node:assert/strict'

/** Hold the sound button, slide without letting go, then use the fader. */
export async function checkVolumePanel(page, button, level, capture) {
  const panel = page.getByRole('dialog', { name: 'Volume', exact: true })
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const label = await button.getAttribute('aria-label')
  const start = await level()
  assert.equal(await panel.isVisible(), false)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await panel.waitFor()
  assert.equal(await button.getAttribute('aria-expanded'), 'true')
  const frame = await panel.boundingBox()
  const view = page.viewportSize()
  assert.ok(frame.x >= 0 && frame.y >= 0 && frame.x + frame.width <= view.width && frame.y + frame.height <= view.height)
  const stream = panel.getByRole('slider', { name: 'Stream volume' })
  assert.equal(await stream.count(), 0, 'only a broadcast gets an output fader')
  assert.ok(frame.width <= 150, 'the slide-out is one fader wide')
  const tape = panel.locator('tape-jog')
  const roller = await tape.locator('.roller').boundingBox()
  const fader = await panel.locator('audio-fader').first().boundingBox()
  assert.ok(roller.width > 3 * roller.height && roller.height < fader.height / 2, 'small horizontal roller')
  assert.ok(roller.y > fader.y + fader.height, 'the faders come first')
  assert.ok((await tape.boundingBox()).height < fader.height, 'tape is secondary to volume')
  // Upwards could leave the window from a button in the top bar.
  await page.mouse.move(x, y + 10)
  await page.mouse.move(x, y + 30, { steps: 3 })
  const lowered = await level()
  assert.ok(lowered < start, `${lowered} should be below ${start}`)
  await page.mouse.up()
  assert.equal(await panel.isVisible(), true, 'letting go keeps the slider open')
  assert.equal(await button.getAttribute('aria-label'), label, 'a hold never switches the sound')
  await page.mouse.move(x, y + 90)
  assert.equal(await level(), lowered, 'a released pointer no longer sets the level')
  await capture?.(panel)
  const slider = panel.getByRole('slider', { name: 'Master volume' })
  await slider.press('Home')
  assert.equal(await level(), 0)
  await slider.press('End')
  assert.equal(await level(), 100)
  assert.equal(await stream.count(), 0)
  assert.ok(await tape.getByRole('button', { name: 'Open SCRUBZ tape settings' }).isVisible())
  assert.equal(await tape.getByRole('slider').count(), 1, 'only the time scrubber belongs in this drawer')
  await slider.press('Escape')
  assert.equal(await panel.isVisible(), false)
  assert.equal(await button.getAttribute('aria-expanded'), 'false')
  assert.equal(await button.evaluate(el => { const a = el.getRootNode().activeElement; return a === el || (a?.localName ?? 'nothing') + '.' + a?.className }), true)
  await button.press('ArrowDown')
  await panel.waitFor()
  await page.mouse.click(3, view.height - 3)
  assert.equal(await panel.isVisible(), false, 'pressing elsewhere closes it')
  console.log('Volume hold, slide, fader, keyboard and dismissal passed')
}

/** Keep the picture three quarters of the way through a transition while
 * the audio clock runs. Only the incoming scene plays Agate. A live Master
 * or an advancing clock alone would miss losing just that instrument. */
export async function checkVolumePlayback(fixture, page, mode) {
  await page.route('https://cascade.test/audio/**', route =>
    route.fulfill({ path: 'public' + new URL(route.request().url()).pathname }))
  await fixture.evaluate(async (el, mode) => {
    const { lab } = el
    el.canvas = lab.canvas = el.shadowRoot.querySelector('canvas')
    lab.sim.paused = false
    lab.settings = { ...lab.settings, audioLevel: 55, audioRoar: 25, audioEuclid: 0, audioTempo: 120 }
    const incoming = { ...lab.settings, audioEuclid: 68, audioRing1Steps: 16, audioRing1Pulses: 8 }
    await lab.audio.resume()
    lab.audio.update(17, 1, false, lab.settings)
    if (mode === 'Match') {
      el.startMorph(1, incoming, { mode, hold: 0, out: 2, in: 2 })
      for (let i = 0; i < 15; i++) el.advanceTour(.2)
    } else {
      lab.ready = true
      el.openMix(1)
      const mix = lab.crossfader
      mix.slot('B').settings = incoming
      mix.seconds = 4
      mix.play()
      // This fixture has no GPU stage to signal that both views are ready.
      mix.advance(3)
      el.syncMix()
    }
    el.requestUpdate()
  }, mode)

  // Read from the actual Web Audio graph, well past any notes queued
  // before the edit. Source levels are before the master fader.
  const listen = () => fixture.evaluate(async el => {
    const { lab } = el, { audio } = lab
    const ctx = audio.output.context, start = ctx.currentTime
    let rings = 0, falls = 0, master = 0
    const deadline = performance.now() + 5000
    do {
      audio.update(17, 1, lab.sim.paused, lab.settings, ctx.currentTime, undefined, lab.crossfader)
      if (ctx.currentTime > start + .45) {
        rings = Math.max(rings, ...audio.meterLevels('Rings', 'Source'))
        falls = Math.max(falls, ...audio.meterLevels('Falls', 'Source'))
        master = Math.max(master, ...audio.meterLevels('Master'))
      }
      if (performance.now() > deadline) throw Error('Playback clock stopped')
      await new Promise(resolve => setTimeout(resolve, 20))
    } while (ctx.currentTime < start + 1.2)
    const decks = lab.crossfader && ['A', 'B'].map(side => lab.crossfader.slot(side).settings.audioLevel)
    return { rings, falls, master, step: audio.readStep(), volume: el.editable.audioLevel, decks,
      moving: lab.crossfader?.moving ?? el.track.active }
  })
  try {
    await page.locator('.utilities .volume').press('ArrowDown')
    const slider = page.locator('volume-panel').getByRole('slider', { name: 'Master volume' })
    let previous = -1
    const verify = async (key, volume) => {
      const result = await listen()
      const detail = JSON.stringify({ mode, key, ...result })
      assert.equal(result.volume, volume, detail)
      if (mode === 'A/B') assert.deepEqual(result.decks, [volume, volume], detail)
      assert.ok(result.rings > .001 && result.falls > .001, detail)
      assert.ok(result.moving && result.step > previous, detail)
      if (volume) assert.ok(result.master > .001, detail)
      else assert.ok(result.master < .001, detail)
      previous = result.step
    }
    for (const [key, volume] of [[null, 55], ['ArrowDown', 54], ['Home', 0], ['PageUp', 10]]) {
      if (key) await slider.press(key)
      await verify(key, volume)
    }
    if (mode === 'A/B') {
      // The pinned Master in Mixer must silence both studios, even when
      // editing B. A can still be audible with both displays reading 0%.
      await slider.press('Escape')
      await fixture.evaluate(el => {
        el.explorerOpen = false
        el.mixerOpen = true
        el.requestUpdate()
        return el.updateComplete
      })
      const strip = page.locator('#mixer .console mix-strip[track=Master]')
      const master = strip.getByRole('slider', { name: 'Master volume' })
      for (const [key, volume] of [['Home', 0], ['PageUp', 10]]) {
        await master.press(key)
        await verify('Mixer ' + key, volume)
      }
    }
    await fixture.evaluate(el => {
      if (el.lab.crossfader) {
        el.lab.crossfader.advance(1)
        el.syncMix()
      } else for (let i = 0; i < 6; i++) el.advanceTour(.2)
    })
    const end = await listen()
    assert.equal(end.moving, false)
    assert.equal(end.volume, 10)
    assert.ok(end.rings > .001 && end.step > previous, JSON.stringify(end))
  } finally {
    await fixture.evaluate(el => el.lab.audio.close())
  }
}
