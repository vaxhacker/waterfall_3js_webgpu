import assert from 'node:assert/strict'

/** Firefox has no cancelAndHoldAtTime. Without it, a string that is damped at a
 * time booked ahead must not swell first. */
export async function checkSankyokuDamping(page, source) {
  const [held, plain] = await page.evaluate(async source => {
    const { audioNodes, createSankyoku, audioDefaults } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const rate = 48000, native = AudioParam.prototype.cancelAndHoldAtTime, out = []
    const s = { ...audioDefaults, audioSankyoku: 80, audioSankyokuRing: 3 }
    for (const own of [true, false]) {
      if (!own) delete AudioParam.prototype.cancelAndHoldAtTime
      const ctx = new OfflineAudioContext(2, 4 * rate, rate), voice = createSankyoku(audioNodes(ctx), ctx.destination)
      voice.update(s, 0)
      // Every step is booked before the sound starts, so all damping is ahead.
      // Fast steps make every player run out of strings.
      for (let i = 0; i < 64; i++) voice.pulse(s, i, 0.1 + i * 0.055, 0.055)
      const x = (await ctx.startRendering()).getChannelData(0), levels = []
      for (let n = 0; n + 960 <= x.length; n += 960) {
        levels.push(10 * Math.log10(x.subarray(n, n + 960).reduce((sum, v) => sum + v * v, 0) / 960 + 1e-9))
      }
      out.push(levels)
    }
    if (native) AudioParam.prototype.cancelAndHoldAtTime = native
    return out
  }, source)
  assert.ok(Math.max(...held) > -45, `${Math.max(...held)} dB`)
  const worst = Math.max(...held.map((level, i) => Math.abs(level - plain[i])))
  assert.ok(worst < 0.5, `${worst} dB apart without cancelAndHoldAtTime`)
  console.log('Sankyoku damping without cancelAndHoldAtTime', { worst })
}
