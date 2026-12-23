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
    Object.assign(view, { app: 'wf2080', settings: window.model.defaults, playing: true, audible: true })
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
    assert.deepEqual(await tuned(), [{ audioWf2080Sound: 1, audioWf2080: 72 }])
    await button('Drone').click()
    assert.deepEqual(await tuned(), [{ audioWf2080Sound: 0 }])
    assert.equal(await button('Drone').getAttribute('aria-pressed'), 'true')
    await button('Drone').click()
    assert.deepEqual(await tuned(), [{ audioWf2080: 0 }])
    await button('Both').click()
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

    // Value, Up and Down follow the control touched last, as does the strip.
    await button('Raise WF-2080 width').click()
    assert.ok((await tuned())[0].audioWf2080Width > 57)
    await button('Layer 3, Glass').click()
    await button('Lower WF-2080 layer 3').click()
    assert.ok((await tuned())[0].audioWf2080Layer3 < 100)
    await rack.locator('.strip').getByRole('button', { name: 'LFO B · WF-2080 layer 3' }).waitFor()
  } finally {
    await page.evaluate(() => document.getElementById('wf-test')?.remove())
  }
  console.log('WF-2080 sounds, handover, faders, exact values, keys and strip passed')
}
