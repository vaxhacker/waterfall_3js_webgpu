import assert from 'node:assert/strict'

/** Run the voice as the deck does and measure what it plays. */
async function renderWf2080(page) {
  const result = await page.evaluate(async () => {
    const { defaults, audioNodes, createVoiceRack, voiceBuilders } = window.model
    const rate = 48000, seconds = 9, ctx = new OfflineAudioContext(2, rate * seconds, rate)
    const rack = createVoiceRack(audioNodes(ctx), { Wf2080: ctx.destination }, { Wf2080: voiceBuilders().Wf2080 })
    rack.update({ ...defaults, audioWf2080: 0 }, 0)
    const silent = rack.read('Wf2080')
    const s = { ...defaults, audioWf2080: 72 }
    rack.update(s, 0)
    await rack.ready
    const suspended = ctx.suspend(3), last = ctx.suspend(7), render = ctx.startRendering()
    await suspended
    const first = rack.read('Wf2080').sound
    rack.update({ ...s, audioWf2080Sound: 0 }, 3)
    // The new sound waits for its own loops while the old one plays on.
    for (let i = 0; i < 100 && rack.read('Wf2080').sound !== 0; i++) await new Promise(done => setTimeout(done, 50))
    const next = rack.read('Wf2080').sound
    await new Promise(done => setTimeout(done, 100))
    await ctx.resume()
    await last
    rack.silence()
    await ctx.resume()
    const buffer = await render, l = buffer.getChannelData(0)
    rack.close()
    const level = (from, to) => {
      let sum = 0
      for (let i = Math.floor(from * rate); i < to * rate; i++) sum += l[i] ** 2
      return Math.sqrt(sum / ((to - from) * rate))
    }
    const steps = []
    for (let t = 2; t < 6.8; t += 0.2) steps.push(level(t, t + 0.2))
    return { silent, first, next, early: level(0.4, 0.5), usual: level(1.5, 3), least: Math.min(...steps), end: level(8.5, 9) }
  })
  assert.equal(result.silent, undefined, 'nothing runs at zero')
  assert.deepEqual([result.first, result.next], [1, 0])
  assert.ok(result.early > result.usual * 0.3, `late ${JSON.stringify(result)}`)
  assert.ok(result.least > result.usual * 0.15, `gap ${JSON.stringify(result)}`)
  assert.equal(result.end, 0)
}

/** Drive the rack through its own buttons, faders and keys. */
export async function checkWf2080(page) {
  await renderWf2080(page)
  await page.evaluate(() => {
    const view = document.createElement('instrument-view')
    view.id = 'wf-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:640px;z-index:900'
    view.tuned = []
    view.woken = []
    view.addEventListener('wake-voice', e => view.woken.push(e.detail))
    Object.assign(view, { app: 'wf2080', standalone: true, settings: window.model.defaults, playing: true, audible: true })
    view.addEventListener('tune', e => {
      view.tuned.push(e.detail)
      view.settings = { ...view.settings, ...e.detail }
    })
    document.body.append(view)
  })
  const rack = page.locator('#wf-test wf2080-studio'), tuned = () => page.locator('#wf-test').evaluate(el => el.tuned.splice(0))
  const button = name => rack.getByRole('button', { name, exact: true })
  try {
    await rack.locator('canvas').waitFor()
    assert.deepEqual(await tuned(), [], 'opening changes nothing')
    assert.equal(await rack.locator('.sound[aria-pressed=true]').count(), 0)
    await button('Strings').click()
    const [strings] = await tuned()
    assert.equal(strings.audioWf2080Sound, 1)
    assert.ok(strings.audioWf2080 > 0)
    await button('Drone').dblclick()
    const [drone, ...more] = await tuned()
    assert.deepEqual([drone.audioWf2080Sound, more], [0, []], 'a double click does not stop what it started')
    assert.ok(drone.audioWf2080 > 0, 'nobody has set the volume yet, so each sound comes in at its own')
    assert.equal(await button('Drone').getAttribute('aria-pressed'), 'true')
    await page.waitForTimeout(650)
    // The browser can deliver the second click after a long paint.
    await button('Drone').dispatchEvent('click', { detail: 2 })
    assert.deepEqual(await tuned(), [], 'a delayed second click still belongs to the first press')
    await button('Drone').click()
    assert.deepEqual(await tuned(), [{ audioWf2080: 0 }])
    const put = volume => page.locator('#wf-test').evaluate(async (el, audioWf2080) => {
      el.settings = { ...el.settings, audioWf2080 }
      await el.updateComplete
      await el.shadowRoot.querySelector('wf2080-studio').updateComplete
    }, volume)
    // A slow drag to zero is not remembered as 1%. The button's own switch
    // brings back the volume it turned off.
    for (const volume of [3, 2, 1, 0]) await put(volume)
    await button('Drone').click()
    assert.deepEqual(await tuned(), [drone])
    await put(40)
    await page.waitForTimeout(650)
    await button('Drone').click()
    await button('Both').click()
    assert.deepEqual(await tuned(), [{ audioWf2080: 0 }, { audioWf2080Sound: 2, audioWf2080: 40 }])
    // That volume is used once. A drag to zero afterwards ends it.
    await put(0)
    await button('Drone').click()
    assert.deepEqual(await tuned(), [drone])
    // Voice switches leave a different strip's solo intact.
    await page.locator('#wf-test').evaluate(el => { el.settings = { ...el.settings, audioWf2080: 0, audioMixDroneSolo: 1 } })
    await button('Drone').click()
    assert.equal((await tuned())[0].audioMixWf2080Solo, undefined)
    await page.waitForTimeout(650)
    await button('Drone').click()
    const left = await page.locator('#wf-test').evaluate(el => [el.settings.audioWf2080, el.settings.audioMixWf2080Solo])
    assert.deepEqual([await tuned(), left], [[{ audioWf2080: 0 }], [0, 0]])
    await page.locator('#wf-test').evaluate(el => { el.settings = { ...el.settings, audioMixDroneSolo: 0 } })
    await button('Drone').click()
    assert.equal((await tuned())[0].audioWf2080, drone.audioWf2080)
    // A press maps the sound on the strip, but the wheel never holds it.
    await rack.getByRole('slider', { name: 'Value · WF-2080 brightness', exact: true }).waitFor()
    await rack.getByRole('button', { name: 'Routing', exact: true }).click()
    await rack.getByRole('button', { name: 'LFO B · WF-2080 sound' }).waitFor()
    await rack.getByRole('button', { name: 'Back to instrument' }).click()

    // With the app's sound off a press asks for playback while preserving the strip mute.
    const woken = () => page.locator('#wf-test').evaluate(el => el.woken.splice(0))
    assert.deepEqual(await woken(), [])
    await page.locator('#wf-test').evaluate(el => Object.assign(el, { audible: false, settings: { ...el.settings, audioMixWf2080Mute: 1 } }))
    assert.equal(await rack.locator('.sound[aria-pressed=true]').count(), 0)
    await button('Both').dblclick()
    const both = await tuned()
    assert.deepEqual([both.length, both[0].audioWf2080Sound, both[0].audioMixWf2080Mute, await woken()], [1, 2, undefined, ['Wf2080']], 'a double click starts it once')
    assert.ok(both[0].audioWf2080 > 0)
    assert.equal(await button('Both').getAttribute('aria-pressed'), 'true', 'lit while the sound starts')
    await page.locator('#wf-test').evaluate(el => { el.audible = true })

    // Every setting is on the face, whichever picture is showing.
    for (const [at, name] of ['Tone', 'Swell', 'Motion', 'Chord'].entries()) {
      const want = 30 + 20 * at
      await button(name + ' page').click()
      for (let i = 1; i <= 4; i++) {
        const bar = await rack.locator(`[data-key=audioWf2080Layer${i}]`).first().boundingBox()
        await page.mouse.click(bar.x + bar.width * want / 120, bar.y + bar.height / 2)
        const level = (await tuned()).at(-1)[`audioWf2080Layer${i}`]
        assert.ok(Math.abs(level - want) < 5, `layer ${i} on ${name}: ${level}`)
      }
      assert.equal(await button(name + ' page').getAttribute('aria-pressed'), 'true')
    }

    // Chord length reads, steps and types in bars.
    await button('Edit value · Length').click()
    await rack.getByLabel('Exact value · Length').fill('4')
    await page.keyboard.press('Enter')
    assert.deepEqual(await tuned(), [{ audioWf2080Hold: 4 / 3 }])
    const length = rack.getByRole('slider', { name: 'Length', exact: true })
    assert.equal(await length.getAttribute('aria-valuetext'), '4 bars')
    await length.focus()
    await page.keyboard.press('ArrowUp')
    assert.equal(await length.getAttribute('aria-valuetext'), '5 bars')
    const wheel = name => rack.getByRole('slider', { name: `Value · ${name}`, exact: true })
    await wheel('WF-2080 chord length').press('ArrowDown')
    assert.equal(await length.getAttribute('aria-valuetext'), '4 bars')
    await tuned()

    // A fader: keyboard, pointer and exact value. It opens its own page.
    const attack = rack.getByRole('slider', { name: 'Attack', exact: true })
    await attack.focus()
    await page.keyboard.press('ArrowUp')
    assert.ok((await tuned())[0].audioWf2080Attack > 1)
    assert.equal(await button('Swell page').getAttribute('aria-pressed'), 'true')
    const sweep = await rack.locator('[data-key=audioWf2080Sweep]').boundingBox()
    await page.mouse.click(sweep.x + sweep.width / 2, sweep.y + 60)
    const { audioWf2080Sweep } = (await tuned()).at(-1)
    assert.ok(audioWf2080Sweep > 150, String(audioWf2080Sweep))
    await button('Edit value · Width').click()
    await rack.getByLabel('Exact value · Width').fill('57')
    await page.keyboard.press('Enter')
    assert.deepEqual(await tuned(), [{ audioWf2080Width: 57 }])

    // The Value wheel follows the control touched last, as does the strip.
    await wheel('WF-2080 width').press('ArrowUp')
    assert.deepEqual(await tuned(), [{ audioWf2080Width: 58 }])
    await button('Layer 3, Glass').click()
    await button('Edit value · Value · WF-2080 layer 3').click()
    await rack.getByLabel('Exact value · Value · WF-2080 layer 3').fill('41')
    await page.keyboard.press('Enter')
    assert.deepEqual(await tuned(), [{ audioWf2080Layer3: 41 }])
    assert.equal(await rack.getByRole('button', { name: /^(Lower|Raise) / }).count(), 0)
    await rack.getByRole('button', { name: 'Routing', exact: true }).click()
    await rack.getByRole('button', { name: 'LFO B · WF-2080 layer 3' }).waitFor()
    await rack.getByRole('button', { name: 'Back to instrument' }).click()
    await checkLayout(page.locator('#wf-test'), rack, false)
    assert.equal(await rack.locator('input[type="file"]').count(), 0, 'the instrument uses its built-in sounds')
  } finally {
    await page.evaluate(() => document.getElementById('wf-test')?.remove())
  }
  await checkMixerRack(page)
  console.log('WF-2080 playback, controls, standalone face and mixer rack passed')
}

/** Select the actual channel strip. The mixer owns the rack, including on phones. */
async function checkMixerRack(page) {
  await page.evaluate(() => {
    const mixer = document.createElement('sound-mixer')
    mixer.id = 'wf-mixer'
    mixer.style.cssText = 'position:fixed;left:0;top:0;width:1100px;height:760px;z-index:900'
    mixer.settings = { ...window.model.defaults, audioWf2080: 45 }
    document.body.append(mixer)
  })
  const mixer = page.locator('#wf-mixer')
  try {
    await mixer.getByRole('button', { name: 'Select WF-2080 channel', exact: true }).click()
    const rack = mixer.locator('rack-device[data-device="Source"] wf2080-studio')
    await rack.locator('canvas').waitFor()
    await checkLayout(mixer, rack, true)
    await rack.getByRole('button', { name: 'Swell page' }).click()
    await mixer.getByRole('button', { name: 'Fold WF-2080' }).click()
    await mixer.getByRole('button', { name: 'Expand WF-2080' }).click()
    assert.equal(await rack.getByRole('button', { name: 'Swell page' }).getAttribute('aria-pressed'), 'true')
  } finally {
    await mixer.evaluate(el => el.remove())
  }
}

async function checkLayout(host, rack, inMixer) {
  const widths = inMixer ? [1100, 924, 784, 700, 640, 590, 420, 360, 288, 1100] : [302, 320, 342, 356, 370, 374, 565, 600, 617, 618, 627, 640]
  for (const width of widths) {
    await host.evaluate(async (el, width) => {
      el.style.width = `${width}px`
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    }, width)
    const layout = await rack.evaluate(el => {
      const box = css => [...el.shadowRoot.querySelectorAll(css)].map(item => item.getBoundingClientRect()).filter(item => item.width)
      const [face] = box('.main'), [screen] = box('.glass')
      const ears = box('.ear'), controls = box('header > *, .pad, .value .knob')
      return {
        phone: el.shadowRoot.querySelector('article').hasAttribute('data-phone'),
        width: el.clientWidth,
        overflow: el.scrollWidth > el.clientWidth || [...el.shadowRoot.querySelectorAll('.bank')].some(bank => bank.scrollWidth > bank.clientWidth + 1),
        layerWidth: Math.min(...box('.layers .pad').map(key => key.width)),
        out: controls.some(item => item.right > face.right || item.left < face.left),
        over: controls.some(item => item.left < screen.right && item.right > screen.left && item.top < screen.bottom && item.bottom > screen.top),
        left: ears.filter(ear => ear.right <= face.left).length,
        right: ears.filter(ear => ear.left >= face.right).length,
        clipped: box('.ear .sticker, .screw').some(item => !ears.some(ear =>
          item.left >= ear.left && item.right <= ear.right && item.top >= ear.top && item.bottom <= ear.bottom)),
        marks: box('.ear maker-mark').length,
        screws: box('.ear .screw').length,
      }
    })
    const { phone, width: panelWidth, out, over, left, right, clipped, marks, screws } = layout
    const label = `${inMixer ? 'Mixer' : 'App'} ${width}px, panel ${panelWidth}px`
    assert.equal(layout.overflow, false, label)
    assert.equal(phone, panelWidth < 618, label)
    if (!inMixer) assert.ok(layout.layerWidth >= 44, label + ' layer key width ' + layout.layerWidth)
    assert.deepEqual({ out, over, clipped }, { out: false, over: false, clipped: false }, label)
    assert.deepEqual([left, right, marks, screws], inMixer ? [2, 2, 2, 8] : [0, 0, 0, 0], label)
  }
}
