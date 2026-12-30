import assert from 'node:assert/strict'
import { changeSource } from './sidechain-browser.mjs'

export async function checkMusicResponse(page) {
  const bank = page.locator('music-response')
  await page.evaluate(() => document.body.append(window.sensor))
  const side = page.locator('sensor-studio')
  const tab = name => side.getByRole('tab',{name,exact:true}).click()
  await tab('Input response')
  const preset = bank.getByLabel('Response preset', {exact:true})
  const map = bank.getByRole('button',{ name:'Map controls', exact:true })
  const undo = () => side.getByRole('button',{name:/^Undo /}).click()
  let edits = 0
  const choose = async (name, picture = false) => {
    const start = await settings()
    await preset.selectOption({label:name})
    const tuned = await settings()
    // A selection can change only the response, even on a visual preset.
    for (const key of Object.keys(tuned)) {
      if (JSON.stringify(start[key]) === JSON.stringify(tuned[key])) continue
      assert.ok(key.startsWith('chain') && key !== 'chainLanes' && !key.startsWith('chainEq'), key)
    }
    if (JSON.stringify(start) !== JSON.stringify(tuned)) edits++
    await (picture ? bank.getByRole('button',{ name:'Map and change picture' }) : map).click()
    edits++
  }
  const revert = async () => {
    while (edits > 0) { await undo(); edits-- }
    assert.deepEqual(await read(), before)
  }
  const read = () =>
    page.locator('side-chain').evaluate(({ settings: s }) => ({
      routes: s.routes,
      amounts: s.routeAmounts,
      ranges: s.routeRanges,
      lanes: s.chainLanes,
      julia: s.julia,
      shutter: s.shutter,
      glitter: s.glitter,
      gain: s.chainGain,
      adaptive: s.chainAdapt,
      depth: s.chainDepth,
      level: s.audioLevel,
    }))
  const before = await read()
  const settings = () => side.evaluate(el=>el.settings)
  const base = await settings()
  assert.equal(await bank.getByLabel('Response scope').count(), 0)
  assert.equal(await bank.getByRole('button',{ name:'Apply response' }).count(), 0)
  await preset.selectOption('Afterimage')
  assert.equal(await bank.locator('.changes, table').count(), 0)
  const tuned = await settings()
  assert.notEqual(tuned.chainDepth, base.chainDepth)
  const different = (a,b) => Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]))
  assert.ok(different(tuned,base).every(k => k.startsWith('chain') && k !== 'chainLanes'))
  await map.click()
  const mapped = different(await settings(),tuned)
  assert.ok(mapped.includes('routes'))
  assert.ok(mapped.every(k=>['routes','routeAmounts','routeRanges','chainLanes'].includes(k)))
  await undo()
  assert.deepEqual(await settings(),tuned)
  await undo()
  assert.deepEqual(await settings(),base)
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
  await revert()
  await choose('Kick test')
  assert.equal((await read()).lanes.ripple, 2)
  await revert()
  await choose('Afterimage', true)
  assert.equal(await bank.getByRole('button',{ name:'Map and change picture' }).count(), 0)
  const fractal = await read()
  assert.ok(fractal.shutter > 0 && fractal.julia > 0 && fractal.julia < 1)
  assert.equal(fractal.lanes.orbitTurn, 2)
  assert.equal(fractal.lanes.jetTail, 3)
  assert.equal(fractal.lanes.julia, 1)
  await choose('Colour organ', true)
  assert.equal((await read()).shutter, before.shutter)
  await choose('Julia glass', true)
  assert.equal((await read()).glitter, before.glitter)
  assert.equal(await side.locator('chain-meters').getByRole('meter').count(), 3)
  await tab('Matrix')
  await revert()
  const matrix = side.locator('input-targets[matrix]')
  const edit = matrix.getByRole('button', { name: 'Edit Spray connection' })
  await edit.click()
  await changeSource(matrix, 3)
  assert.equal((await read()).lanes.spray, 3)
  assert.deepEqual((await read()).amounts, before.amounts)
  await changeSource(matrix, 0)
  assert.deepEqual(await read(), before)
  assert.ok(await side.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await matrix.getByLabel('Sidechain amount · Spray', { exact: true }).press('Escape')
  assert.equal(await matrix.locator('sidechain-fields').count(), 0)
  assert.ok(await edit.evaluate(el => el.matches(':focus')))
  await tab('Input response')
  await bank.evaluate((el) => el.addEventListener('play-tour', ({ detail }) => {
    window.played = [detail.name, detail.cues.length, !!detail.openMacros]
  }, { once: true }))
  await bank.getByRole('button',{name:'Play Music in Three Colours'}).click()
  assert.deepEqual(await page.evaluate(() => window.played), ['Music in Three Colours', 7, false])
  assert.deepEqual(await read(), before)
  await side.screenshot({ path: '.cache/music-looks.png' })
  await side.evaluate(el => el.remove())
}

// Use the full browser graph. These fixtures run in parallel on the audio
// clock and sample it at the cadence of 10, 24, 60 and 120 Hz displays.
export async function checkMusicLevels(page) {
  await checkStereoBands(page)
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

// A single track alternates three instruments. The right channel is in
// antiphase. A stereo mixer that downmixes before analysis would hear none.
async function checkStereoBands(page) {
  const report = await page.evaluate(async () => {
    const { Sidechain, defaults, kickTest, addChainRoutes } = window.detector
    const rate = 44100
    const ctx = new OfflineAudioContext(2, rate * 3, rate)
    const rigs = []
    for (const db of [-42, -3]) {
      const s = { ...defaults, ...kickTest.patch, ...addChainRoutes(defaults, kickTest) }
      const source = ctx.createBufferSource()
      const buffer = ctx.createBuffer(2, ctx.length, rate)
      source.buffer = buffer
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      for (let i = 0; i < l.length; i++) {
        const t = i / rate
        const age = (t + 0.3) % 0.45
        const hz = [65, 745, 7600][Math.floor((t + 0.3) / 0.45) % 3]
        const env = age > 0.16 ? 0 : Math.exp(-age * 21) * (1 - Math.exp(-age * 540))
        l[i] = Math.sin(2 * Math.PI * hz * age) * env * 10 ** (db / 20)
        r[i] = -l[i]
      }
      for (const fps of [10, 24, 60]) {
        const chain = new Sidechain(() => source, () => s)
        await chain.connect('Mix')
        rigs.push({ chain, s, fps, db, pulses: Array.from({ length: 6 }, () => [0, 0, 0]) })
      }
      source.start()
    }
    const events = Array.from({ length: 359 }, (_, i) => ctx.suspend((i + 1) / 120).then(() => {
      for (const { fps, chain, s, pulses } of rigs) {
        if ((i + 1) % (120 / fps)) continue
        chain.tick(s, 1 / fps)
        const t = ctx.currentTime - 0.15
        const pulse = pulses[Math.floor(t / 0.45)]
        if (!pulse || t % 0.45 > 0.2) continue
        for (let j = 0; j < 3; j++) pulse[j] = Math.max(pulse[j], chain.lane(j + 1))
      }
      return ctx.resume()
    }))
    const [rendered] = await Promise.all([ctx.startRendering(), ...events])
    if (rendered.getChannelData(0).some(Boolean)) throw Error('A music lane reached the output')
    return rigs.map(({ chain, db, fps, pulses }) => {
      const count = chain.accent
      chain.disconnect()
      return { db, fps, count, pulses: pulses.map((p) => p.map((n) => +n.toFixed(3))) }
    })
  })
  for (const r of report) {
    assert.equal(r.count, 7, JSON.stringify(r))
    for (const [i, levels] of r.pulses.entries()) {
      const active = (i + 1) % 3
      assert.ok(levels[active] > 0.29, JSON.stringify(r))
      assert.ok(levels.every((v, j) => j === active || v < 0.17), JSON.stringify(r))
    }
  }
  console.log('Stereo bass, midrange and treble at 44.1 kHz', JSON.stringify(report))
}
