import assert from 'node:assert/strict'

// Exercise the same DSP and FFT tap as the UI. Opposite-polarity stereo
// catches accidentally analysing a mono sum. The second half bypasses the
// filters without silencing the room or disturbing the channel balance.
export async function checkChannelTone(page, source) {
  const report = await page.evaluate(async (source) => {
    const { channelPoints, toneCurve, mixKey, mixerDefaults, mixerBuses, audioNodes, createMixer } =
      await import('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source))))
    const frequencies = [60, 820, 8200]
    const results = []
    for (const rate of [32000, 44100, 48000]) {
      const samples = rate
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
          [mixKey(id, 'Room')]: -6,
        }
        const expected = toneCurve(channelPoints(setting, id), frequencies, rate)
        const data = ctx.createBuffer(2, samples, rate)
        const l = data.getChannelData(0),
          r = data.getChannelData(1)
        for (let n = 0; n < samples; n++) {
          for (const f of frequencies) l[n] += 0.035 * Math.sin((2 * Math.PI * n * f) / rate)
          r[n] = -l[n]
        }
        const src = ctx.createBufferSource()
        src.buffer = data
        src.connect(desk.inputs[id])
        desk.update(setting)
        const values = new Float32Array(80)
        desk.spectrum(id, values)
        src.start()
        const half = ctx.suspend(0.5)
        const rendering = ctx.startRendering()
        await half
        desk.spectrum(id, values)
        const height = Math.max(...values)
        desk.update({ ...setting, [mixKey(id, 'Bypass')]: 1 })
        await ctx.resume()
        const buffer = await rendering
        let error = 0,
          flatError = 0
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
          }
        }
        results.push({ id, rate, error, flatError, height })
      }
    }
    return results
  }, source)
  assert.equal(report.length, 45)
  for (const test of report) {
    assert.ok(test.error < 0.04 && test.flatError < 0.015, JSON.stringify(test))
    assert.ok(test.height > 0.12 && test.height <= 1, JSON.stringify(test))
  }
  const worst = (key) => Math.max(...report.map((entry) => entry[key])).toFixed(6)
  console.log(
    `Channel EQ ${report.length / 3} strips × 3 rates × stereo dry and room · max error dB`,
    worst('error'),
    'bypass',
    worst('flatError'),
  )
}
