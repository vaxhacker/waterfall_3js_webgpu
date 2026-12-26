import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

// Exercise consecutive edits on the same mixer, including the return to
// the original value. Keep all signals inside an offline audio context.
export async function checkStudioControls(page) {
  const result = await page.evaluate(async () => {
    const { controls, preset, mixerBuses, areaResponse, SoundMixer } = window.mixes
    const settings = {
      ...preset(0), audioArea: 20, audioGlueMix: 32, audioTapeBypass: 0,
      audioMixFallsTapeA: -16, audioMixFieldTapeB: -16, audioGrainLive: 40,
      // Every bus is sounding, even during +18 dB Master EQ boosts. Use
      // Peak guard so the limiter controls are live during their own sweep.
      audioLimiterBypass: 0, audioLimiterGain: 0, audioLimiterCeiling: -6, audioLimiterRelease: 90,
    }
    for (const { sources } of mixerBuses)
      if (!sources.some((key) => settings[key])) settings[sources[0]] = 18
    const keys = Object.keys(controls).filter((k) => k.startsWith('audio'))
    const edits = keys.flatMap((key) => {
      const [, low, high] = controls[key]
      return [low, high, settings[key]].map((value) => ({ key, value }))
    })
    const rate = 32000
    const ticks = 6 // 240 ms at 25 updates per second
    const block = rate * ticks / 25
    const count = edits.length + 2
    const ctx = new OfflineAudioContext(2, block * count, rate)
    let seed = 77
    const random = Math.random
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const mixer = new SoundMixer(ctx)
    const output = mixer.output
    const processors = new Set()
    let current = settings, area
    async function tick(i) {
      if (i % ticks === 0) {
        const edit = edits[i / ticks - 1]
        current = edit ? { ...settings, [edit.key]: edit.value } : settings
        area = areaResponse(current)
      }
      mixer.update(13.6, 10, current, i / 25, area)
      mixer.schedule(i / 25)
      await window.checkStudio(mixer, processors)
      if (!current.audioLimiterBypass && mixer.limiter?.state !== 'active')
        throw Error('Master limiter did not start')
      if (current.audioLimiterBypass && mixer.limiter) throw Error('Master limiter did not bypass')
      if (mixer.output !== output) throw Error('Capture output changed during an edit')
    }
    try {
      await mixer.ready
      await tick(0)
      const pending = []
      for (let i = 1; i < count * ticks; i++)
        pending.push(ctx.suspend(i / 25).then(async () => {
          try {
            await tick(i)
          } finally {
            await ctx.resume()
          }
        }))
      const [buffer] = await Promise.all([ctx.startRendering(), ...pending])
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      const levels = Array.from({ length: count }, (_, i) => {
        const edit = edits[i - 1]
        let peak = 0, power = 0
        for (let j = 0; j < block; j++) {
          const a = l[i * block + j], b = r[i * block + j]
          if (!Number.isFinite(a + b)) throw Error(`Non-finite output at ${edit?.key} = ${edit?.value}`)
          peak = Math.max(peak, Math.abs(a), Math.abs(b))
          if (j >= block / 2) power += a * a + b * b
        }
        const rms = 10 * Math.log10(Math.max(1e-14, power / block))
        return { ...edit, rms, peak }
      })
      return { count: keys.length, processors: [...processors], levels }
    } finally {
      mixer.close()
      Math.random = random
    }
  })
  await writeFile('.cache/studio-controls.json', JSON.stringify(result, null, 2))
  const { levels, processors, count } = result
  const max = levels.reduce((a, b) => a.peak > b.peak ? a : b)
  const restores = levels.filter((_, i) => i > 0 && i % 3 === 0)
  const quiet = restores.reduce((a, b) => a.rms < b.rms ? a : b)
  console.log(count, 'controls · min / max / restore · peak dBFS', (20 * Math.log10(max.peak)).toFixed(2),
    'quietest restoration dBFS', quiet.rms.toFixed(2))
  assert.deepEqual(processors.sort(), ['Glue', 'Grains', 'Tape', 'TapeA', 'TapeB'])
  assert.ok(max.peak < 0.68, JSON.stringify(max))
  assert.equal(restores.length, count)
  assert.ok(quiet.rms > -70, JSON.stringify(quiet))
}
