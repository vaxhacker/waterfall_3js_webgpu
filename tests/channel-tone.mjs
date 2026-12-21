import assert from 'node:assert/strict'

// Exercise the same DSP and FFT tap as the UI. Opposite-polarity stereo
// catches accidentally analysing a mono sum. Bypass the legacy filters,
// then switch the running strip to a 1.4 Mid/Side curve. The side-only
// 820 Hz tone must receive both the +5 dB bell and the width multiplier.
export async function checkChannelTone(page, source, strips) {
  const rates = [32000, 44100, 48000]
  const report = await page.evaluate(async ({ source, rates }) => {
    const { channelPoints, toneCurve, mixKey, mixerDefaults, mixerBuses, audioNodes, createMixer } =
      await import('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source))))
    const frequencies = [60, 820, 8200]
    const results = []
    for (const rate of rates) {
      const samples = rate * 1.5
      for (const { id } of mixerBuses) {
        const ctx = new OfflineAudioContext(4, samples, rate)
        const nodes = audioNodes(ctx)
        const merge = ctx.createChannelMerger(4)
        merge.connect(ctx.destination)
        const paths = [0, 1].map((i) => {
          const pair = ctx.createChannelSplitter(2)
          pair.connect(merge, 0, 2 * i)
          pair.connect(merge, 1, 2 * i + 1)
          return pair
        })
        const desk = createMixer(nodes, paths[0], paths[1], merge)
        const setting = {
          ...mixerDefaults,
          [mixKey(id, 'Bass')]: 5,
          [mixKey(id, 'BassHz')]: 165,
          [mixKey(id, 'Mid')]: -9,
          [mixKey(id, 'MidQ')]: 2.8,
          [mixKey(id, 'MidHz')]: 820,
          [mixKey(id, 'Air')]: 7,
          [mixKey(id, 'AirHz')]: 5500,
          [mixKey(id, 'TapeB')]: -6,
        }
        const expected = toneCurve(channelPoints(setting, id), frequencies, rate)
        const data = ctx.createBuffer(2, samples, rate)
        const l = data.getChannelData(0),
          r = data.getChannelData(1)
        for (let n = 0; n < samples; n++) {
          for (const f of frequencies) {
            const tone = 0.035 * Math.sin((2 * Math.PI * n * f) / rate)
            l[n] += tone
            r[n] += n < rate || f === 820 ? -tone : tone
          }
        }
        const src = ctx.createBufferSource()
        src.buffer = data
        src.connect(desk.inputs[id])
        desk.update(setting)
        const values = new Float32Array(80)
        desk.spectrum(id, values)
        src.start()
        const half = ctx.suspend(0.5)
        const split = ctx.suspend(1)
        const rendering = ctx.startRendering()
        await half
        desk.spectrum(id, values)
        const height = Math.max(...values)
        desk.update({ ...setting, [mixKey(id, 'Bypass')]: 1 })
        await ctx.resume()
        await split
        desk.update({
          ...mixerDefaults,
          [mixKey(id, 'TapeB')]: -6,
          ['audioFx' + id + 'EqMode']: 1,
          ['audioFx' + id + 'EqWidth']: 122,
          ['audioFx' + id + 'EqTrim']: -3,
          ['audioFx' + id + 'EqSideCHz']: 820,
          ['audioFx' + id + 'EqSideCGain']: 5,
        })
        await ctx.resume()
        const buffer = await rendering
        let error = 0,
          flatError = 0,
          splitError = 0
        for (let out = 0; out < 4; out++) {
          const pcm = buffer.getChannelData(out)
          for (const [index, f] of frequencies.entries()) {
            const read = (start) => {
              let re = 0,
                im = 0
              for (let n = start; n < start + rate / 5; n++) {
                const a = (2 * Math.PI * n * f) / rate
                re += pcm[n] * Math.cos(a)
                im += pcm[n] * Math.sin(a)
              }
              return 20 * Math.log10((10 * Math.hypot(re, im)) / (0.035 * rate)) + (out >= 2 ? 6 : 0)
            }
            error = Math.max(error, Math.abs(read(rate / 5) - expected[index]))
            flatError = Math.max(flatError, Math.abs(read(rate * 0.8)))
            const target = -3 + (f === 820 ? 5 + 20 * Math.log10(1.22) : 0)
            splitError = Math.max(splitError, Math.abs(read(rate * 1.3) - target))
          }
        }
        results.push({ id, rate, error, flatError, splitError, height })
      }
    }
    return results
  }, { source, rates })
  assert.deepEqual(
    report.map(({ rate, id }) => [rate, id]),
    rates.flatMap((rate) => strips.map(({ id }) => [rate, id])),
    'Every strip must render once at each sample rate',
  )
  for (const test of report) {
    assert.ok(test.error < 0.04 && test.flatError < 0.015 && test.splitError < 0.04, JSON.stringify(test))
    assert.ok(test.height > 0.12 && test.height <= 1, JSON.stringify(test))
  }
  const worst = (key) => Math.max(...report.map((entry) => entry[key])).toFixed(6)
  console.log(
    `Channel EQ ${strips.length} strips × ${rates.length} rates × stereo dry and room · max error dB`,
    worst('error'),
    'bypass',
    worst('flatError'),
    'Mid/Side',
    worst('splitError'),
  )
}
