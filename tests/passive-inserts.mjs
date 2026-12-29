import assert from 'node:assert/strict'

// Test the actual mixer menu, including effects outside the fingerprint
// banks. Each rack gets a fresh, initially silent source. Give it a pulse
// only after the idle window to prove the path reaches the destination.
export async function checkPassiveInserts(page) {
  const results = await page.evaluate(async () => {
    const { defaults, createInsert, deviceControls, deviceKeys, availableEffects, vintageUnits, starting } = window.model
    const id = 'Bells', keys = deviceKeys(id)
    const reports = []
    const choices = new Set([...availableEffects(id), ...availableEffects('Master')])
    for (const name of choices) {
      const [power, wet] = deviceControls(name)
      const settings = { ...defaults, effectChains: { [id]: [name] } }
      if (power) settings[keys[power]] = 0
      if (wet) settings[keys[wet]] = 60
      if (name === 'EQ+') {
        const unit = vintageUnits[0]
        settings.vintageFX = { [id]: { [name]: { id: unit.id, on: true, values: starting(unit) } } }
      }
      const rate = 48000
      const ctx = new OfflineAudioContext(2, rate, rate)
      const input = ctx.createBufferSource()
      input.buffer = ctx.createBuffer(2, rate, rate)
      for (const ear of [0, 1]) input.buffer.getChannelData(ear).fill(.25, rate / 2, rate / 2 + 512)
      const chain = createInsert(id, input, ctx.destination)
      try {
        chain.update(settings)
        await chain.ready
        input.start()
        const pcm = await ctx.startRendering()
        const peak = data => data.reduce((p, sample) => Math.max(p, Math.abs(sample)), 0)
        for (const ear of [0, 1]) {
          const data = pcm.getChannelData(ear)
          reports.push({ name, ear, idle: peak(data.subarray(0, rate / 2)), driven: peak(data.subarray(rate / 2)) })
        }
      } finally {
        chain.close()
      }
    }
    return reports
  })
  assert.ok(results.some(row => row.name === 'BLKH0LE'))
  for (const row of results) {
    assert.equal(row.idle, 0, JSON.stringify(row))
    assert.ok(Number.isFinite(row.driven) && row.driven > 0, JSON.stringify(row))
  }
  console.log('Silent stereo inputs and external pulses passed on', results.length / 2, 'inserts')
}
