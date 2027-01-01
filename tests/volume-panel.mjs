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
  const pitch = panel.getByRole('spinbutton', { name: 'Concert A in Hz' })
  const previous = await pitch.inputValue()
  await pitch.fill('432')
  await pitch.press('Enter')
  assert.equal(await pitch.inputValue(), '432')
  await pitch.fill('415.3')
  await pitch.press('Escape')
  assert.equal(await pitch.inputValue(), '432')
  await panel.getByRole('button', { name: 'Reset concert A to 440 Hz' }).click()
  assert.equal(await pitch.inputValue(), '440')
  const dial = panel.getByRole('slider', { name: 'Concert A', exact: true })
  assert.equal(await dial.evaluate(el => el.parentElement.style.getPropertyValue('--turn')), '135deg')
  await dial.press('ArrowUp')
  assert.equal(await pitch.inputValue(), '440.1')
  await dial.press('Home')
  assert.equal(await pitch.inputValue(), '400')
  await dial.press('End')
  assert.equal(await pitch.inputValue(), '480')
  await dial.dblclick()
  assert.equal(await pitch.inputValue(), '440')
  await pitch.fill(previous)
  await pitch.press('Enter')
  assert.equal(await level(), lowered, 'concert pitch leaves the master fader alone')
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
    route.fulfill({ path: 'packages/waterfall-core/public' + new URL(route.request().url()).pathname }))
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
    const wall = performance.now(), before = audio.timing?.underruns
    do {
      audio.update(17, 1, lab.sim.paused, lab.settings, ctx.currentTime, undefined, lab.crossfader)
      if (ctx.currentTime > start + .45) {
        rings = Math.max(rings, ...audio.meterLevels('Rings', 'Source'))
        falls = Math.max(falls, ...audio.meterLevels('Falls', 'Source'))
        master = Math.max(master, ...audio.meterLevels('Master'))
      }
      if (performance.now() - wall > 5000) {
        // Distinguish a stopped clock from slow output or a busy tab.
        const after = audio.timing?.underruns
        throw Error(`Playback sampling timed out ${JSON.stringify({
          state: ctx.state, wallMs: Math.round(performance.now() - wall), audioMs: Math.round((ctx.currentTime - start) * 1000),
          underruns: before === undefined || after === undefined ? null : after - before, volume: el.editable.audioLevel,
        })}`)
      }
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
      if (key?.endsWith('Home') || key?.endsWith('PageUp')) {
        // No audio.update or drawing between the gesture and the meter.
        // A busy renderer must not delay silence or a return from zero.
        const peak = await fixture.evaluate(async el => {
          const audio = el.lab.audio
          await new Promise(resolve => setTimeout(resolve, 250))
          let high = 0
          for (let i = 0; i < 15; i++) {
            high = Math.max(high, ...audio.meterLevels('Master'))
            await new Promise(resolve => setTimeout(resolve, 20))
          }
          return high
        })
        assert.ok(volume ? peak > .001 : peak < .001, JSON.stringify({ mode, key, peak }))
      }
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
    await checkRepeatedHolds(page, fixture, listen, mode === 'A/B')
  } finally {
    await fixture.evaluate(el => el.lab.audio.close())
  }
}

/** The panel stays open between presses. Touch moves can arrive together
 * in one event, so the first movement of the next hold must count. */
async function checkRepeatedHolds(page, fixture, listen, mobile) {
  await page.keyboard.press('Escape')
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 780 })
    await fixture.evaluate(el => { el.explorerOpen = false; el.help(); return el.updateComplete })
  }
  const selector = mobile ? '.mobile-options .volume' : '.utilities .volume'
  const button = page.locator(selector)
  const dialog = page.getByRole('dialog', { name: 'Volume', exact: true })
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  const hold = async moves => {
    await touch('touchStart', { x, y })
    await page.locator(`${selector}[data-holding]`).waitFor({ state: 'detached' })
    await dialog.waitFor()
    for (const dy of moves) await touch('touchMove', { x, y: y + dy })
    await touch('touchEnd')
    assert.ok(await dialog.isVisible())
    return listen()
  }
  try {
    const quiet = await hold([6, 18, 36])
    assert.ok(quiet.volume === 0 && quiet.master < .001 && quiet.rings > .001, JSON.stringify(quiet))
    const back = await hold([-19])
    assert.ok(back.volume > 0 && back.master > .001 && back.rings > .001 && back.step > quiet.step, JSON.stringify(back))
  } finally {
    await client.detach()
  }
}

/** A power switch can open its own muted strip without turning up every
 * other instrument, or the waterfall, at the same time. */
export async function checkInstrumentMaster(fixture) {
  const results = await fixture.evaluate(el => {
    const results = []
    for (const [tag, bus] of [
      ['wf33-studio', 'Wf33'], ['wf2080-studio', 'Wf2080'],
      ['pan-ford-studio', 'PanFord'], ['leakypipe-studio', 'LeakyPipe'],
    ]) {
      const panel = document.createElement(tag)
      const key = `audio${bus}`, mute = `audioMix${bus}Mute`, dry = `audioMix${bus}Dry`
      const settings = { ...el.lab.settings, audioLevel: 0, [key]: 0, [mute]: 1, [dry]: -60 }
      panel.settings = settings
      panel.running = true
      const patch = {}
      panel.addEventListener('tune', event => Object.assign(patch, event.detail))
      const press = () => {
        panel.startedAt = -Infinity // Two separate gestures outside the double-click guard.
        if (bus === 'PanFord') panel.power()
        else if (bus === 'LeakyPipe') panel.toggleValve()
        else panel.press(1, 1)
        panel.settings = { ...panel.settings, ...patch }
      }
      press()
      const state = { tag, level: panel.settings.audioLevel, voice: panel.settings[key],
        mute: panel.settings[mute], dry: panel.settings[dry] }
      press()
      results.push({ ...state, off: panel.settings[key], after: panel.settings.audioLevel,
        mixerEdits: Object.keys(patch).filter(k => /^audio(Mix|Tape[AB]Solo|Level)/.test(k)) })
    }
    return results
  })
  for (const state of results) {
    const detail = JSON.stringify(results)
    assert.ok(state.voice > 0, detail)
    assert.equal(state.mute, 1, detail)
    assert.equal(state.dry, -60, detail)
    assert.deepEqual(state.mixerEdits, [], detail)
    assert.equal(state.level, 0, detail)
    assert.equal(state.off, 0, detail)
    assert.equal(state.after, 0, detail)
  }
}

/** An open stream and the local speaker can hear different things. Use
 * the live controls without starting a stream or requesting any input. */
export async function checkStreamInstruments(fixture) {
  const reports = await fixture.evaluate(async el => {
    const reports = []
    const air = Object.assign(new EventTarget(), { active: false, sound: true, streamLevel: 45 })
    for (const [tag, bus, key, button] of [
      ['wind-drone', 'Didgeridoo', 'audioDidgeridoo', '.accent'],
      ['sankyoku-studio', 'Sankyoku', 'audioSankyoku', '[data-string="0"]'],
      ['scripture-studio', 'Scripture', 'audioScripture', '.play'],
      ['pan-ford-studio', 'PanFord', 'audioPanFord'],
      ['rhythm-studio', 'Rings', 'audioEuclid'],
    ]) {
      const panel = document.createElement(tag)
      const mute = `audioMix${bus}Mute`
      panel.settings = { ...el.lab.settings, [key]: 30, audioSankyokuKotoMix: 80,
        audioLevel: 0, [mute]: 0, [`audioMix${bus}Dry`]: 0 }
      panel.running = true
      panel.beatClock = () => 5
      panel.pins = []
      let notes = 0
      panel.addEventListener('get-broadcast', e => e.detail(air))
      panel.addEventListener('instrument-note', () => notes++)
      document.body.append(panel)
      const play = async patch => {
        Object.assign(air, patch).dispatchEvent(new Event('change'))
        await panel.updateComplete
        if (bus === 'PanFord') {
          // A broadcast must never bring back the old preview or fire a note.
          if (panel.shadowRoot.querySelector('.trigger, .strike') || notes) throw Error('PAN•FORD preview returned')
          return
        }
        if (!button) return panel.shadowRoot.querySelector('.status').textContent
        const before = notes
        panel.shadowRoot.querySelector(button).click()
        return notes - before
      }
      try {
        const preview = await play({ active: false, streamLevel: 45, speakersMuted: false })
        const live = await play({ active: true })
        const label = panel.shadowRoot.textContent.includes('Stream only')
        const videoOnly = await play({ sound: false })
        const linked = await play({ sound: true, streamLevel: undefined })
        const silent = await play({ streamLevel: 0 })
        panel.settings = { ...panel.settings, audioLevel: 60 }
        const localOff = await play({ speakersMuted: true })
        const remote = await play({ streamLevel: 45 })
        panel.settings = { ...panel.settings, [mute]: 1 }
        const blocked = await play({})
        panel.settings = { ...panel.settings, [mute]: 0 }
        panel.running = false
        const paused = await play({})
        panel.running = true
        const resumed = await play({})
        // A cached window can miss changes while away.
        panel.remove()
        air.streamLevel = 0
        document.body.append(panel)
        const reopened = await play({})
        if (bus === 'PanFord') continue
        reports.push({ bus, preview, live, label, videoOnly, linked, silent, localOff, remote, blocked,
          paused, resumed, reopened })
      } finally {
        panel.remove()
      }
    }
    return reports
  })
  for (const { bus, ...r } of reports) {
    if (bus === 'Rings') {
      assert.equal(r.preview, 'Master volume at zero')
      assert.equal(r.live, 'Stream only')
      assert.equal(r.videoOnly, 'Master volume at zero')
      assert.equal(r.linked, 'Master volume at zero')
      assert.equal(r.silent, 'Master volume at zero')
      assert.equal(r.localOff, 'Outputs muted')
      assert.equal(r.remote, 'Stream only')
      assert.equal(r.blocked, 'Rings muted')
      assert.equal(r.paused, 'Audio off or paused')
      assert.equal(r.resumed, 'Stream only')
      assert.equal(r.reopened, 'Outputs muted')
    } else assert.deepEqual(r, {
      preview: 0, live: 1, label: true, videoOnly: 0, linked: 0, silent: 0, localOff: 0, remote: 1,
      blocked: 0, paused: 0, resumed: 1, reopened: 0,
    }, bus)
  }
}

/** The local fader alone must not freeze the readouts of audible sources. */
export async function checkStreamMeters(fixture) {
  const checks = await fixture.evaluate(async el => {
    const inserts = ['gate-device', 'audiowarmer-device', 'fumarole-device']
    const tags = [
      'brin-studio', 'infinity-looper', 'city-studio', 'synth-studio', 'chant-studio', 'carrier-studio',
      'grain-studio', 'rainmaker-studio', 'drone-studio', 'bells-studio', 'fire-studio', 'field-recorder',
      'metal-studio', 'falls-studio', 'aviary-studio', 'choir-studio', 'mushikago-studio', 'break-editor', 'spirit-studio',
      'leakypipe-studio', 'reverb-device', 'echo-device', ...inserts,
    ]
    const samples = []
    // Attach through a real studio window so the app must supply the
    // listener route. No broadcast is started and no peer is created.
    el.mixerOpen = true
    el.requestUpdate()
    await el.updateComplete
    const frame = el.shadowRoot.getElementById('mixer')
    const air = Object.assign(el.broadcast, { state: 'live', streamLevel: 0 })
    for (const tag of tags) {
      const editor = document.createElement(tag)
      editor.pins = []
      editor.running = true
      if (tag === 'reverb-device') editor.enabled = true
      const insert = inserts.includes(tag)
      if (insert) editor.track = 'Master'
      editor.settings = { ...el.lab.settings, audioLevel: 0, audioLeakyPipe: 40, audioCarrier: 40, audioGrains: 40,
        audioSpirit: 40, audioChant: 40, audioRainmaker: 40, audioSynth: 40, audioBrin: 40, audioCity: 40 }
      if (tag === 'echo-device') {
        // The controls can show the authored level while the live mix
        // has already moved. Read the destination of the live mix.
        editor.live = { ...editor.settings, audioRoar: 30, audioMixFallsTapeA: -6,
          audioTapeALevel: -8, audioReturnEchoMode: 0, audioReturnEchoBypass: 0 }
        editor.settings = { ...editor.live, audioLevel: 50 }
      }
      frame.append(editor)
      const blocked = async (level, { sound = true, speakersMuted = false } = {}) => {
        Object.assign(air, { streamLevel: level, sound, speakersMuted })
        air.dispatchEvent(new Event('change'))
        await editor.updateComplete
        const root = editor.shadowRoot
        const display = root.querySelector('carrier-scope,grain-display')
        const silent = /Master (?:level )?(?:at )?(?:zero|0)|Raise Master level|Outputs muted/i
          .test(display?.status ?? root.textContent)
        if (insert) {
          const meter = root.querySelector('gate-lane,spring-pool,vent-lens')
          if (meter?.active !== !silent) throw Error(tag + ' meter disagrees with its label at stream level ' + level)
        }
        return silent
      }
      try {
        samples.push({ tag, quiet: await blocked(0), stream: await blocked(45), back: await blocked(0) })
        if (insert) {
          // Neither fader alone tells whether its destination is muted.
          const quiet = await blocked(45, { sound: false })
          editor.settings = { ...editor.settings, audioLevel: 50 }
          const stream = await blocked(45, { speakersMuted: true })
          const back = await blocked(0, { speakersMuted: true })
          samples.push({ tag: tag + ' muted outputs', quiet, stream, back })
        }
      } finally {
        editor.remove()
      }
    }
    Object.assign(air, { state: 'idle', streamLevel: undefined, sound: true, speakersMuted: false })
    return samples
  })
  for (const { tag, ...levels } of checks)
    assert.deepEqual(levels, { quiet: true, stream: false, back: true }, tag)
}

/** Rewind with a finger in Volume, then continue on the same tape in SCRUBZ. */
export async function checkSpeakerTape(fixture, page) {
  await page.route('https://cascade.test/audio/**', route =>
    route.fulfill({ path: 'packages/waterfall-core/public' + new URL(route.request().url()).pathname }))
  const speaker = fixture.locator('.utilities .volume')
  const panel = fixture.locator('volume-panel')
  const wheel = panel.getByRole('slider', { name: 'Tape position' })
  const app = fixture.locator('studio-window#scrubz')
  const deck = app.getByRole('slider', { name: 'Tape position' })
  const checkFace = async () => {
    const face = app.locator('scrubz-studio')
    const hint = await face.locator('p').boundingBox()
    const frame = await app.boundingBox()
    assert.ok(hint.y + hint.height <= frame.y + frame.height, 'gesture hint clipped by the window')
    const grid = await face.evaluate(el => {
      const box = name => el.shadowRoot.querySelector(name).getBoundingClientRect()
      const rows = [...el.shadowRoot.querySelectorAll('label')].map(label => {
        const dial = label.querySelector('.dial').getBoundingClientRect()
        const name = label.querySelector('.name').getBoundingClientRect()
        return [dial.x + dial.width / 2, dial.y + dial.height / 2, name.left, name.right]
      })
      return { rows, edges: ['.mechanism', '.dials', '.keys'].map(name => [box(name).left, box(name).right]) }
    })
    assert.equal(grid.rows.length, 4)
    const [first, second] = grid.rows
    for (const [i, [x, y, left]] of grid.rows.entries()) {
      assert.ok(Math.abs(y - first[1]) < 1 && Math.abs(x - first[0] - i * (second[0] - first[0])) < 1, JSON.stringify(grid))
      if (i) assert.ok(left > grid.rows[i - 1][3], 'dial labels overlap')
    }
    for (const [left, right] of grid.edges) {
      assert.ok(Math.abs(left - grid.edges[0][0]) < 1 && Math.abs(right - grid.edges[0][1]) < 1, JSON.stringify(grid))
    }
  }
  const capture = async name => {
    if (process.env.PICTURES) await app.screenshot({ path: process.env.PICTURES + '/scrubz-' + name + '.png' })
  }
  const touch = await page.context().newCDPSession(page)
  const finger = (type, ...touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await fixture.evaluate(async el => {
      const { lab } = el
      lab.sim.paused = false
      await lab.audio.resume()
      lab.audio.update(17, 1, false, lab.settings)
      el.requestUpdate()
      await el.updateComplete
    })
    await speaker.press('ArrowDown')
    await page.waitForFunction(el => Number(el.getAttribute('aria-valuemin')) < -1, await wheel.elementHandle())
    const { x, y, width, height } = await wheel.boundingBox()
    const point = offset => ({ x: x + width * offset, y: y + height / 2 })
    await finger('touchStart', point(.75))
    for (const offset of [.69, .61, .5, .39, .31]) await finger('touchMove', point(offset))
    await finger('touchEnd')
    await page.waitForFunction(el => el.position.behind > .25 && el.position.speed === 1,
      await panel.locator('tape-jog').elementHandle())
    const delay = await wheel.getAttribute('aria-valuetext')
    assert.equal(await speaker.getAttribute('data-tape'), '')
    await panel.getByRole('button', { name: 'Open SCRUBZ tape settings' }).click()
    await app.locator('.roller[aria-disabled=false]').waitFor()
    assert.equal(await deck.getAttribute('aria-valuetext'), delay)
    assert.equal(await wheel.isVisible(), false)
    await deck.press('End')
    await app.locator('.roller[aria-valuetext=LIVE]').waitFor()
    await fixture.locator('.utilities .volume[data-tape]').waitFor({ state: 'detached' })
    await deck.press('ArrowLeft')
    await deck.press('Shift+ArrowRight')
    await page.waitForFunction(el => Math.abs(el.position.behind - .9) < .001 && el.position.speed === 1,
      await app.locator('tape-jog').elementHandle())
    await speaker.press('ArrowDown')
    await panel.locator('.roller[aria-disabled=false]').waitFor()
    assert.equal(await wheel.getAttribute('aria-valuetext'), await deck.getAttribute('aria-valuetext'))
    await panel.getByRole('button', { name: 'Return to live sound' }).click()
    await app.locator('.roller[aria-valuetext=LIVE]').waitFor()
    // A click on Live must leave the keyboard on the roller. Back on
    // the other wheel recalls the same point while the writer advances.
    assert.ok(await wheel.evaluate(el => el.matches(':focus')))
    await wheel.press('Escape')
    await wheel.waitFor({ state: 'hidden' })
    await app.getByRole('button', { name: 'Back to previous tape position' }).click()
    await page.waitForFunction(el => el.position.behind >= .89 && el.position.speed === 1,
      await app.locator('tape-jog').elementHandle())
    // The centre still accepts the horizontal gesture. The rim is
    // angular. Changing its scale must not brake the passing tape.
    const replay = await deck.getAttribute('aria-valuenow')
    await deck.dblclick()
    const vinyl = app.getByRole('button', { name: 'Vinyl', exact: true })
    const reel = app.getByRole('button', { name: 'Reel', exact: true })
    assert.equal(await vinyl.getAttribute('aria-pressed'), 'true')
    assert.equal(await deck.getAttribute('aria-valuenow'), replay)
    await checkFace()
    await capture('replay')
    await page.setViewportSize({ width: 820, height: 600 })
    await checkFace()
    await page.setViewportSize({ width: 1420, height: 810 })
    await reel.click()
    assert.equal(await deck.getAttribute('aria-valuenow'), replay)
    await app.getByRole('button', { name: 'Return to live sound' }).click()
    await app.getByRole('button', { name: 'Back to previous tape position' }).waitFor()
    await capture('live')
    await page.keyboard.press('ArrowLeft')
    await page.waitForFunction(el => Math.abs(el.position.behind - 1) < .001,
      await app.locator('tape-jog').elementHandle())
    await deck.press('End')
    await app.locator('.roller[aria-valuetext=LIVE]').waitFor()
    const area = await deck.boundingBox()
    const at = fraction => ({ x: area.x + area.width * fraction, y: area.y + area.height / 2 })
    await finger('touchStart', at(.7))
    for (const offset of [.6, .5, .4, .3]) await finger('touchMove', at(offset))
    await finger('touchEnd')
    await page.waitForFunction(el => el.position.behind > .2, await app.locator('tape-jog').elementHandle())
    await deck.press('End')
    await page.setViewportSize({ width: 320, height: 640 })
    for (const item of [deck, app.getByRole('button', { name: 'Glide' })]) {
      const box = await item.boundingBox()
      assert.ok(box.x >= 0 && box.x + box.width <= 320, JSON.stringify(box))
    }
    await reel.tap()
    await app.getByRole('button', { name: 'Reel', pressed: true }).waitFor()
    await checkFace()
    await capture('reel-320')
    await vinyl.tap()
    await app.getByRole('button', { name: 'Vinyl', pressed: true }).waitFor()
    await capture('vinyl-320')
    const rim = await deck.boundingBox()
    assert.ok(Math.abs(rim.width - rim.height) < 1)
    const radial = angle => ({
      x: rim.x + rim.width * (.5 + .4 * Math.cos(angle)),
      y: rim.y + rim.height * (.5 + .4 * Math.sin(angle)),
    })
    // Cross the angle seam in reverse. A discontinuity here would
    // spend a whole forward turn at Live and swallow the rewind.
    await finger('touchStart', radial(3.7))
    for (const a of [3.5, 3.3, 3.1, 2.9, 2.7, 2.5]) await finger('touchMove', radial(a))
    await finger('touchEnd')
    await page.waitForFunction(el => el.position.behind > .12 && el.position.speed === 1,
      await app.locator('tape-jog').elementHandle())
    await deck.press('End')
    await app.locator('.roller[aria-valuetext=LIVE]').waitFor()
    await app.getByRole('button', { name: 'Glide' }).tap()
    await app.getByRole('button', { name: 'Glide', pressed: true }).waitFor()
    assert.equal(await app.getByRole('slider', { name: 'Inertia' }).inputValue(), '78')

    // A new scene starts a fresh tape. The wheel keeps its settings
    // and Back can remember a new position within the new scene.
    await deck.press('ArrowLeft')
    await page.waitForFunction(el => el.position.behind >= .99, await app.locator('tape-jog').elementHandle())
    await fixture.evaluate(el => el.stepScene(-1))
    await app.locator('.roller[aria-disabled=true]').waitFor()
    const back = app.getByRole('button', { name: 'Back to previous tape position' })
    assert.equal(await back.count(), 0)
    // The toolbar fixture has no frame loop to signal the end of the fade.
    await fixture.evaluate(el => el.lab.audio.jog.recordScene())
    await app.locator('.roller[aria-valuetext=LIVE]').waitFor()
    await page.waitForFunction(el => el.position.available > 1.1, await app.locator('tape-jog').elementHandle())
    await deck.press('ArrowLeft')
    await page.waitForFunction(el => el.position.behind >= .99, await app.locator('tape-jog').elementHandle())
    await deck.press('End')
    await back.click()
    await page.waitForFunction(el => el.position.behind >= .99, await app.locator('tape-jog').elementHandle())
    assert.equal(await app.getByRole('slider', { name: 'Inertia' }).inputValue(), '78')
    assert.equal(await vinyl.getAttribute('aria-pressed'), 'true')
    await deck.press('End')
    await app.locator('.roller[aria-valuetext=LIVE]').waitFor()

    // Measure the commands from real pointer drags, before the motor adds
    // momentum or the read head runs into an end of the tape.
    const sensitivity = app.getByRole('slider', { name: 'Sensitivity' })
    const travel = await fixture.evaluateHandle(el => {
      const jog = el.lab.audio.jog, move = jog.move
      let total = 0
      jog.move = function (command) {
        if (command.type === 'turn') total += command.seconds
        return move.call(this, command)
      }
      return { take() { const seconds = total; total = 0; return seconds }, stop() { delete jog.move } }
    })
    const drag = async (control, expected, rim = false) => {
      await control.scrollIntoViewIfNeeded()
      const { x, y, width, height } = await control.boundingBox()
      const cx = x + width / 2, cy = y + height / 2
      await page.mouse.move(cx + (rim ? .4 * width : 0), cy)
      await page.mouse.down()
      await page.mouse.move(rim ? cx : cx - 24, rim ? cy - .4 * height : cy, { steps: 6 })
      await page.mouse.up()
      const seconds = await travel.evaluate(log => log.take())
      assert.ok(Math.abs(seconds - expected) < Math.abs(expected) * .03, `expected ${expected} s, got ${seconds}`)
      await control.press('End')
    }
    try {
      assert.equal(await sensitivity.getAttribute('aria-valuetext'), '1×')
      await sensitivity.press('Home')
      assert.equal(await sensitivity.getAttribute('aria-valuetext'), '0.25×')
      assert.equal(await app.evaluate(() => JSON.parse(localStorage.getItem('cascade.scrubz.v1')).sensitivity), 0)
      await capture('fine-320')
      await drag(deck, -.25)
      await drag(deck, -1.8 / 16, true)
      await reel.tap()
      await drag(deck, -6 / 16, true)
      await sensitivity.press('End')
      await app.getByRole('button', { name: 'Direct' }).tap()
      assert.equal(await sensitivity.getAttribute('aria-valuetext'), '4×')
      assert.equal(await app.locator('.calibration').textContent(), '24 s / rev')
      await drag(deck, -6, true)
      await drag(deck, -4)
      await deck.press('ArrowLeft')
      await page.waitForFunction(el => Math.abs(el.position.behind - 1) < .001,
        await app.locator('tape-jog').elementHandle())
      await deck.press('End')
      await page.setViewportSize({ width: 820, height: 556 })
      // Resize dismisses Volume. Let Chrome deliver it before we open the panel.
      await page.evaluate(() => new Promise(requestAnimationFrame))
      await speaker.press('ArrowDown')
      await panel.locator('.roller[aria-disabled=false]').waitFor()
      await drag(wheel, -4)
      await wheel.press('Escape')
      await sensitivity.dblclick()
      assert.equal(await sensitivity.getAttribute('aria-valuetext'), '1×')
    } finally {
      await travel.evaluate(log => log.stop())
      await travel.dispose()
    }

    // Two commands in the same task reach the worklet before its next
    // position report. Wait for fresh audio frames, not the cached LIVE badge.
    const fresh = await fixture.evaluate(el => {
      const jog = el.lab.audio.jog
      jog.move({ type: 'step', seconds: -1 })
      el.stepScene(1)
      jog.move({ type: 'back' })
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          stop()
          reject(new Error('No tape position reports after Next'))
        }, 5000)
        let reports = 0
        const stop = jog.watch(position => {
          if (++reports < 10) return
          clearTimeout(timer)
          stop()
          resolve(position)
        })
      })
    })
    assert.equal(fresh.behind, 0, 'a scene pick supersedes even an unreported rewind')
    assert.equal(fresh.returnDelay, undefined, 'Back cannot reach the previous scene')
    assert.ok(fresh.available < 1, 'only the new scene can be recorded')
  } finally {
    await touch.detach()
    await fixture.evaluate(el => el.lab.audio.close())
  }
}
