import assert from 'node:assert/strict'

// An isolated reference tone. No external samples enter this fixture.
function tone(name, pitch) {
  const frames = 12000, buffer = Buffer.alloc(44 + 2 * frames)
  buffer.write('RIFF')
  buffer.writeUInt32LE(buffer.length - 8, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(48000, 24)
  buffer.writeUInt32LE(96000, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(frames * 2, 40)
  for (let i = 0; i < frames; i++)
    buffer.writeInt16LE(Math.round(18000 * Math.sin(2 * Math.PI * i * pitch / 48000)), 44 + i * 2)
  return { name, buffer, mimeType: 'audio/wav' }
}

/** Compare the actual worklet output before, during and after a card change. */
async function render(page, id) {
  return page.evaluate(async id => {
    const { audioNodes, defaults, createVoiceRack, voiceBuilders } = window.model
    const ctx = new OfflineAudioContext(2, 48000, 48000)
    const clock = id === 'Wf33' ? {
      at: () => 0, points: [{ step: 0, time: 0, swung: 0, seconds: 0.125 }],
    } : undefined
    const rack = createVoiceRack(audioNodes(ctx), { [id]: ctx.destination }, { [id]: voiceBuilders()[id] }, clock)
    const s = { ...defaults, [`audio${id}`]: 65 }
    rack.update(s, 0)
    // Like the deck, schedule the first beats before awaiting readiness.
    for (let i = 0; i < 8; i++) rack.pulse(s, i, i / 8, 0.125)
    await rack.ready
    const output = (await ctx.startRendering()).getChannelData(0)
    rack.close()
    return Math.sqrt(output.reduce((sum, v) => sum + v * v, 0) / output.length)
  }, id)
}

export async function checkSampleCard(page, editor, id) {
  const card = editor.locator('sample-card')
  const pick = async files => {
    const chooser = page.waitForEvent('filechooser')
    await card.getByText('Load set…').click()
    await (await chooser).setFiles(files)
  }
  const ordinary = await render(page, id)
  assert.ok(ordinary > 0.0001 && ordinary < 0.9, [id, ordinary])
  await card.locator('summary').click()
  try {
    await pick([tone('10 high.wav', 440), tone('2 low.wav', 220)])
    await card.getByText('2 low', { exact: true }).waitFor()
    assert.deepEqual(await card.locator('.pick span').allTextContents().then(a => a.slice(0, 2)), ['2 low', '10 high'])
    const number = card.locator('input[type=number]').first()
    if (id !== 'Duplowelt') {
      assert.ok(Math.abs(Number(await number.inputValue()) - 220) < 1)
      await number.fill('221')
      await number.press('Enter')
      assert.equal(await card.evaluate(el => el.card.at(0).pitch), 221)
    }
    const altered = await render(page, id)
    assert.ok(altered > 0.0001 && Math.abs(altered - ordinary) > 0.00001, [id, ordinary, altered])
    await pick([tone('1 valid.wav', 330), { name: '2 damaged.wav', mimeType: 'audio/wav', buffer: Buffer.from('RIFF') }])
    await card.getByRole('alert').waitFor()
    assert.equal(await card.evaluate(el => el.card.at(0).name), '2 low')
    await card.getByText('Bypass', { exact: true }).click()
    assert.equal(await card.evaluate(el => el.card.playing(0)), undefined)
    const restored = await render(page, id)
    assert.ok(Math.abs(restored - ordinary) < 0.00001, [id, ordinary, restored])
    assert.ok(await editor.evaluate(el => !JSON.stringify(el.settings).includes('2 low')))
  } finally {
    await card.getByText('Eject').click()
    await card.locator('summary').click()
  }
}

export async function checkDuplowelt(page) {
  await page.evaluate(async () => {
    const view = document.createElement('instrument-view')
    view.id = 'duplo-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:720px;height:100vh;z-index:905;overflow:auto'
    Object.assign(view, { app: 'duplowelt', standalone: true, settings: window.model.defaults, playing: true, audible: false })
    view.addEventListener('tune', e => { view.settings = { ...view.settings, ...e.detail } })
    view.addEventListener('wake-voice', e => { view.woken = e.detail; view.audible = true })
    document.body.append(view)
  })
  const view = page.locator('#duplo-test'), unit = view.locator('duplowelt-studio')
  const value = key => view.evaluate((el, name) => el.settings[`audioDuplowelt${name}`], key)
  try {
    await unit.locator('.power').click()
    assert.equal(await view.evaluate(el => el.woken), 'Duplowelt')
    const level = await value('')
    assert.ok(level > 0)
    await unit.getByText('Salt flats', { exact: true }).click()
    assert.equal(await value('A'), 1025)
    const step = unit.getByRole('button', { name: 'Track A, step 2', exact: true })
    await step.click()
    assert.equal(await value('A'), 1027)
    await step.press('ArrowDown')
    await page.keyboard.press('Space')
    assert.equal((await value('B')) & 2, 2)
    await unit.getByRole('button', { name: 'Reverse track B', exact: true }).click()
    assert.equal(await value('Reverse'), 2)
    await unit.getByLabel('Mute Track C', { exact: true }).click()
    assert.equal(await value('Mute'), 4)
    await unit.locator('.print').click()
    assert.match(await unit.locator('.lcd strong').first().innerText(), /Print/)
    await unit.getByText('Undo print').click()
    assert.equal(await unit.locator('.lcd strong').first().innerText(), 'Fog bank')
    await unit.locator('.power').click()
    assert.equal(await value(''), 0)
    await unit.locator('.power').click()
    assert.equal(await value(''), level)
    for (const w of [720, 610, 490, 390, 310]) {
      await view.evaluate((el, w) => { el.style.width = w + 'px' }, w)
      const layout = await unit.evaluate(el => [el.clientWidth, el.scrollWidth, el.shadowRoot.querySelectorAll('.step').length])
      assert.equal(layout[2], 80)
      assert.ok(layout[0] > 0 && layout[1] <= layout[0] + 1, [w, ...layout])
    }
    await checkSampleCard(page, unit, 'Duplowelt')
    await view.evaluate(el => { el.app = 'wf2080' })
    await checkSampleCard(page, view.locator('wf2080-studio'), 'Wf2080')
  } finally {
    await view.evaluate(el => el.remove())
  }
}
