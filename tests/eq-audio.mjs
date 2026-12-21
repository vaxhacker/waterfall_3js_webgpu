import assert from 'node:assert/strict'

async function changingTrace(canvas) {
  // Sample actual pixels, so a disconnected painter cannot pass by keeping
  // valid data in memory. Read a copy to leave the display GPU-accelerated.
  return canvas.evaluate(async (view) => {
    const image = document.createElement('canvas')
    image.width = 128
    image.height = 32
    const ctx = image.getContext('2d', { willReadFrequently: true })
    const frames = new Set()
    for (let i = 0; i < 20; i++) {
      await new Promise((done) => setTimeout(done, 100))
      ctx.clearRect(0, 0, 128, 32)
      ctx.drawImage(view, 0, 0, 128, 32)
      const pixels = ctx.getImageData(0, 0, 128, 32).data
      const hash = pixels.reduce((a, b) => (a * 33 + b) >>> 0, 0)
      if (hash) frames.add(hash)
      if (frames.size >= 3) return true
    }
    return false
  })
}

export async function visiblePlot(eq) {
  return eq.locator('eq-plot').evaluate((plot) => new Promise((resolve) => {
    const observer = new IntersectionObserver(([entry]) => {
      observer.disconnect()
      resolve(entry.intersectionRatio > 0.99)
    })
    observer.observe(plot)
  }))
}

// Exercise the actual console, from a constant source to the signal sent to
// playback and capture. The analyser is a read-only tap on the final output.
export async function checkEqAudio({ mixer, visit, power, click, slider, select, exact }) {
  const eq = mixer.locator('eq-studio')
  const output = power('Master audio')
  await output.click()
  for (const track of ['Falls', 'Master']) {
    await visit(track, 'EQ')
    const mini = mixer.locator('mix-strip[track=' + track + '] strip-eq canvas')
    await mini.waitFor()
    assert.equal(await mixer.locator('strip-eq canvas').count(), 1)
    assert.ok(await visiblePlot(eq), track + ' EQ shortcut must reveal the whole plot')
    assert.ok(await changingTrace(eq.locator('eq-plot canvas')), track + ' EQ traces should move')
    assert.ok(await changingTrace(mini), track + ' strip should mirror the spectrum')
  }
  await click('Expand EQ graph')
  assert.ok(await visiblePlot(eq), 'Expanded graph must fit in the rack')
  await click('Compact EQ graph')
  await output.click()
  assert.equal(await mixer.locator('strip-eq canvas').count(), 0)
  await visit('TapeB', 'Reverb')
  await mixer.locator('mix-strip[track=TapeB] input[data-setting=audioTapeBLevel]').press('Home')
  await visit('Carrier', 'Source')
  await select('Carrier preset', { label: 'Pure carrier' })
  if ((await power('Carrier source').getAttribute('aria-checked')) !== 'true') await power('Carrier source').click()
  await click('Solo Carrier')
  await visit('Carrier', 'EQ')
  await select('EQ band', '2')
  await exact('Frequency', 220)
  await output.click()
  await eq.getByText(/After EQ/).waitFor()

  const meter = await mixer.evaluateHandle((desk) => {
    let output
    desk.dispatchEvent(new CustomEvent('get-audio', { detail: (engine) => { output = engine.output } }))
    const analyser = output.context.createAnalyser()
    analyser.fftSize = 8192
    analyser.smoothingTimeConstant = 0
    output.connect(analyser)
    return analyser
  })
  const levels = {}
  async function read(name) {
    const db = await meter.evaluate(async (analyser) => {
      const ctx = analyser.context
      // Wait for smoothing, topology crossfades and a complete fresh FFT.
      const end = ctx.currentTime + 0.35 + analyser.fftSize / ctx.sampleRate
      const deadline = performance.now() + 4000
      while (ctx.currentTime < end && performance.now() < deadline)
        await new Promise((done) => setTimeout(done, 30))
      const bins = new Float32Array(analyser.frequencyBinCount)
      analyser.getFloatFrequencyData(bins)
      return bins[Math.round((220 * analyser.fftSize) / ctx.sampleRate)]
    })
    levels[name] = db
    return db
  }
  const baseline = await read('flat')
  assert.ok(Number.isFinite(baseline) && baseline > -85, 'Carrier must reach the final output')
  async function expect(name, expected) {
    const db = await read(name)
    assert.ok(Math.abs(db - baseline - expected) < 0.35, name + ' ' + JSON.stringify(levels))
  }

  const active = eq.getByRole('checkbox', { name: 'Enable band 3', exact: true })
  await exact('Gain', -12)
  await expect('source', -12)
  await active.uncheck()
  await expect('sourceOff', 0)
  await active.check()
  await expect('sourceOn', -12)
  await power('EQ').click()
  await expect('sourceBypass', 0)
  await power('EQ').click()
  await visit('Master', 'EQ')
  await select('EQ band', '2')
  await exact('Frequency', 220)
  await exact('Gain', -9)
  await expect('both', -21)
  await active.uncheck()
  await expect('masterOff', -12)
  await active.check()
  await power('EQ').click()
  await expect('masterBypass', -12)
  await power('EQ').click()
  await visit('Carrier', 'EQ')
  await power('EQ').click()
  await expect('masterOnly', -9)
  await output.click()
  await meter.dispose()
  console.log('220 Hz console output (dBFS)', levels)
}
