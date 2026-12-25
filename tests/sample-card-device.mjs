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
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      card.getByText('Load set…').click(),
    ])
    await chooser.setFiles(files)
  }
  const ordinary = await render(page, id)
  assert.ok(ordinary > 0.0001 && ordinary < 0.9, [id, ordinary])
  await card.locator('summary').click()
  try {
    await pick([tone('10 high.wav', 440), tone('2 low.wav', 220)])
    await card.getByText('2 low', { exact: true }).waitFor()
    assert.deepEqual(await card.locator('.pick span').allTextContents().then(a => a.slice(0, 2)), ['2 low', '10 high'])
    const number = card.locator('input[type=number]').first()
    assert.ok(Math.abs(Number(await number.inputValue()) - 220) < 1)
    await number.fill('221')
    await number.press('Enter')
    assert.equal(await card.evaluate(el => el.card.at(0).pitch), 221)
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
    // If opening the file chooser itself failed, leave that error visible.
    const eject = card.getByText('Eject', { exact: true })
    if (await eject.isEnabled()) await eject.click()
    await card.locator('summary').click()
  }
}
