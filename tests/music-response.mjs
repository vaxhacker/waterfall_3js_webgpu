import assert from 'node:assert/strict'

export async function checkMusicResponse(page) {
  const bank = page.locator('music-response')
  const choose = (name) => bank.getByRole('button', { name, exact: true }).click()
  const read = () =>
    page.locator('side-chain').evaluate(({ settings: s }) => ({
      routes: s.routes,
      amounts: s.routeAmounts,
      ranges: s.routeRanges,
      gain: s.chainGain,
      adaptive: s.chainAdapt,
      depth: s.chainDepth,
      level: s.audioLevel,
    }))
  const before = await read()
  await choose('Whole track')
  const first = await read()
  assert.equal(first.adaptive, 100)
  assert.equal(first.gain, 0)
  assert.equal(first.routes.vibrance & 16, 16)
  assert.equal(first.amounts.flow[16], before.amounts.flow[16])
  assert.equal(first.level, before.level)
  await choose('Bass hits')
  const bass = await read()
  assert.equal(bass.routes.foam & 16, 16)
  assert.equal(bass.routes.vibrance, before.routes.vibrance)
  await choose('Cymbals')
  assert.equal((await read()).routes.glitterGain & 16, 16)
  await choose('Long swells')
  assert.equal((await read()).routes.tintWaterAmount & 16, 16)
  await choose('Undo music response')
  assert.deepEqual(await read(), before)
  assert.ok(await page.locator('side-chain').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
}

// Use the full browser graph. These fixtures run in parallel on the audio
// clock and sample it at the cadence of 10, 24, 60 and 120 Hz displays.
export async function checkMusicLevels(page) {
  const rows = await page.evaluate(async () => {
    const { Sidechain, defaults, chainPresets } = window.detector
    const rate = 48000,
      duration = 3.6,
      n = rate * duration
    const ctx = new OfflineAudioContext(2, n, rate)
    const rigs = []
    for (const [name, hz, crowded] of [
      ['Kick', 62, false],
      ['Loud playback', 215, true],
      ['Sub pressure', 61, false],
      ['Needle drops', 7630, false],
    ]) {
      const s = { ...defaults, ...chainPresets.find((r) => r.name === name).patch }
      for (const db of [-39, -17, -3]) {
        const source = ctx.createBufferSource()
        const buffer = ctx.createBuffer(2, n, rate)
        source.buffer = buffer
        const scale = 10 ** (db / 20)
        const left = buffer.getChannelData(0),
          right = buffer.getChannelData(1)
        for (let i = 0; i < n; i++) {
          const t = i / rate
          const age = (t + 0.06) % 0.48
          const drum = age < 0.125 ? Math.exp(-age * 24) * (1 - Math.exp(-age * 800)) : 0
          const level = crowded ? 0.63 + 0.2 * drum : 0.018 + 0.9 * drum
          const sample = level * Math.sin(t * 2 * Math.PI * hz) + 0.046 * Math.sin(2 * Math.PI * 257 * t)
          left[i] = t < 3.12 ? scale * sample : 0
          right[i] = -left[i]
        }
        for (const fps of [10, 24, 60, 120]) {
          const chain = new Sidechain(
            () => source,
            () => s,
          )
          await chain.connect('Mix')
          rigs.push({ chain, s, db, fps, name, levels: [], times: [] })
        }
        source.start()
      }
    }
    const ticks = []
    for (let k = 1; k < duration * 120; k++) {
      ticks.push(
        ctx.suspend(k / 120).then(() => {
          for (const r of rigs) {
            if (k % (120 / r.fps)) continue
            r.chain.tick(r.s, 1 / r.fps)
            r.levels.push(r.chain.value)
            r.times.push(ctx.currentTime)
          }
          return ctx.resume()
        }),
      )
    }
    const [rendered] = await Promise.all([ctx.startRendering(), ...ticks])
    if (rendered.getChannelData(0).some(Boolean)) throw Error('Music detector leaked into speakers')
    return rigs.map(({ chain, db, fps, name, levels, times }) => {
      chain.disconnect()
      const highs = [],
        lows = []
      for (let k = 2; k <= 6; k++) {
        const beat = k * 0.48 - 0.06
        const points = levels.filter((_, i) => times[i] >= beat && times[i] < beat + 0.2)
        highs.push(Math.max(...points))
        lows.push(Math.min(...levels.filter((_, i) => times[i] > beat + 0.22 && times[i] < beat + 0.47)))
      }
      const mean = (values) => values.reduce((a, b) => a + b) / values.length
      return {
        db,
        fps,
        name,
        peak: mean(highs),
        valley: mean(lows),
        swing: mean(highs) - mean(lows),
        weakest: Math.min(...highs),
        rest: levels.at(-1),
      }
    })
  })
  const round = (n) => +n.toFixed(3)
  for (const name of new Set(rows.map((r) => r.name))) {
    const set = rows.filter((r) => r.name === name)
    const range = (key) => [
      round(Math.min(...set.map((r) => r[key]))),
      round(Math.max(...set.map((r) => r[key]))),
    ]
    console.log(
      name,
      'motion',
      range('swing'),
      'peaks',
      range('peak'),
      'valleys',
      range('valley'),
      'weakest',
      range('weakest'),
      'rest',
      range('rest'),
    )
  }
  for (const r of rows) {
    assert.ok(r.swing > 0.12 && r.weakest > 0.19 && r.peak < 0.92 && r.rest < 0.08, JSON.stringify(r))
    const pair = rows.find((o) => o.name === r.name && o.fps === r.fps && o.db === -3)
    assert.ok(Math.abs(pair.peak - r.peak) < 0.1, JSON.stringify([r, pair]))
  }
}
