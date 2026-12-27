import assert from 'node:assert/strict'

// Real pointer capture and keyboard events. No microphone, system sound
// capture or permission request is involved in hearing a strip.
export async function checkProbeHold(page) {
  await page.evaluate(async () => {
    const probe = document.createElement('scene-probe')
    Object.assign(probe, {
      settings: { ...window.model.defaults, audioRoar: 35 },
      reading: {
        x: 0.35,
        y: 0.4,
        hex: '#478188',
        audio: 'Falls',
        target: 'Water',
        label: 'Water',
        position: '2 m',
        detail: 'Waterfall',
      },
      playing: true,
      pinned: true,
      listen(id) {
        probe.history.push(id)
        return () => probe.history.push('restore')
      },
      history: [],
    })
    document.body.append(probe)
    await probe.updateComplete
  })
  const probe = page.locator('scene-probe')
  const hold = probe.getByRole('button', { name: 'Hold to hear Falls' })
  const steps = () => probe.evaluate((el) => el.history)
  await hold.focus()
  await page.keyboard.down('Space')
  assert.deepEqual(await steps(), ['Falls'])
  await page.keyboard.press('Enter')
  assert.deepEqual(await steps(), ['Falls'], 'Space still owns the audition')
  await page.keyboard.up('Space')
  await page.keyboard.down('Enter')
  await page.keyboard.press('Escape')
  await page.keyboard.up('Enter')
  await hold.hover()
  await page.mouse.down()
  await page.mouse.move(1180, 710)
  await page.mouse.up()
  await hold.hover()
  await page.mouse.down()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  await hold.focus()
  await page.keyboard.down('Space')
  await probe.evaluate((el) => {
    el.pinned = false
  })
  await page.keyboard.up('Space')
  assert.deepEqual(await steps(), Array.from({ length: 5 }, () => ['Falls', 'restore']).flat())
  await probe.evaluate((el) => {
    el.pinned = true
    el.settings = { ...el.settings, audioMixFallsMute: 1 }
  })
  await probe.evaluate((el)=>el.updateComplete)
  assert.equal(await hold.count(), 0)
  await probe.evaluate((el) => {
    el.settings = { ...el.settings, audioMixFallsMute: 0 }
    el.playing = false
  })
  await probe.evaluate((el)=>el.updateComplete)
  assert.equal(await probe.getByRole('button',{name:/Enable sound|Hold to hear|Mixer/}).count(),0)
  await probe.evaluate((el) => el.remove())
  console.log('Probe hold, pointer release, Escape, blur, unpin, muted and off states passed')
}

export async function checkProbeAudio(page, source) {
  const report = await page.evaluate(async (source) => {
    const { createMixer, mixerDefaults, audioNodes } = await import(
      'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source)))
    )
    const data = []
    for (const rate of [32000, 44100, 48000]) {
      const context = new OfflineAudioContext(2, rate, rate)
      const nodes = audioNodes(context)
      const direct = nodes.gain(1),
        send = nodes.gain(1)
      const split = context.createChannelMerger(2)
      direct.connect(split, 0, 0)
      send.connect(split, 0, 1)
      split.connect(context.destination)
      const desk = createMixer(nodes, direct, send, nodes.gain(0))
      const settings = Object.freeze({ ...mixerDefaults, audioMixDrumsSolo: 1, audioMixBirdsTapeB: -12 })
      desk.update(settings)
      for (const [bus, value] of [
        ['Birds', 0.25],
        ['Drums', 0.125],
        ['Falls', 0.5],
      ]) {
        const osc = context.createConstantSource()
        osc.offset.value = value
        osc.connect(desk.inputs[bus])
        osc.start()
      }
      const actions = [
        () => desk.monitor('Birds'),
        () => desk.update({ ...settings, audioMixBirdsMute: 1 }),
        () => desk.monitor(),
        () => desk.monitor('Falls'),
      ]
      const checkpoints = actions.map((_, i) => context.suspend(0.2 * (i + 1)))
      const audio = context.startRendering()
      for (const [i, action] of actions.entries()) {
        await checkpoints[i]
        action()
        await context.resume()
      }
      const result = await audio
      data.push(
        [0, 1].map((side) =>
          [0.16, 0.36, 0.56, 0.76, 0.96].map((t) => result.getChannelData(side)[Math.floor(t * rate)]),
        ),
      )
    }
    return data
  }, source)
  for (const [dry, send] of report) {
    const check = (s, v) => {
      assert.equal(s.length, v.length)
      for (const [i, n] of v.entries()) assert.ok(Math.abs(s[i] - n) < 0.0001, JSON.stringify(s))
    }
    check(dry, [0.125, 0.25, 0, 0.125, 0.5])
    check(send, [0.125, 0.25 * 10 ** (-6 / 20), 0, 0.125, 0.5].map(value => value * 10 ** (-6 / 20)))
  }
  console.log('Probe monitor gain and restoration passed at 32, 44.1 and 48 kHz on dry and send')
}
