import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Optional reference tree for comparing a release to the current code.
// Otherwise freeze only the reference pool's clock to force fresh paths.
export async function checkTonePools(page, referenceRoot) {
  async function bundle(resolveDir) {
    const { outputFiles } = await build({
      stdin: {
        resolveDir, contents: `
          ${resolveDir === referenceRoot ? '' : "export { preset, presets } from './packages/waterfall-core/src/sim/settings'"}
          export { audioNodes, noiseBuffer } from './packages/waterfall-core/src/sim/audio-nodes'
          export { createSequencer } from './packages/waterfall-core/src/sim/sequencer'
          export { createPercussion } from './packages/waterfall-core/src/sim/percussion'
          export { PulseClock } from './packages/waterfall-core/src/sim/pulse-clock'
          export { scheduleAhead } from './packages/waterfall-core/src/sim/audio-playback'
        `,
      },
      format: 'esm', target: 'es2022', minify: true, bundle: true, write: false,
    })
    return `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
  }
  const report = await page.evaluate(async ([current, prior]) => {
    const m = await import(current)
    const reference = prior ? await import(prior) : m
    const s = Object.freeze(m.preset(m.presets.findIndex(p => p.name === 'Into K-Space')))
    function seeded(seed, run) {
      const random = Math.random
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
      try { return run() } finally { Math.random = random }
    }
    async function render(rate) {
      const ctx = new OfflineAudioContext(8, 5 * rate, rate)
      const noise = seeded(42, () => m.noiseBuffer(ctx))
      const merge = ctx.createChannelMerger(8)
      merge.connect(ctx.destination)
      const panners = [0, 0]
      const players = [reference, m].map((model, i) => {
        const raw = model.audioNodes(ctx)
        const nodes = { ...raw, pan(side) { panners[i]++; return raw.pan(side) } }
        if (!i && !prior) nodes.ctx = {
          currentTime: 0, sampleRate: rate, createOscillator: () => ctx.createOscillator(),
          createBufferSource: () => ctx.createBufferSource(),
        }
        function output(offset) {
          const split = ctx.createChannelSplitter(2)
          for (let ear = 0; ear < 2; ear++) split.connect(merge, ear, i * 4 + offset + ear)
          return split
        }
        const synth = model.createSequencer(nodes, output(0))
        const kit = model.createPercussion(nodes, noise, output(2))
        synth.update(s)
        kit.update(s)
        return p => seeded(71 + p.step, () => {
          synth.pulse(s, p.step, p.swung, p.seconds)
          kit.pulse(s, p.step, p.swung)
        })
      })
      const clock = new m.PulseClock()
      clock.resume(0, .008)
      function refill() {
        const now = ctx.currentTime
        clock.schedule(now, now + .008 + m.scheduleAhead, 15 / s.audioTempo, s.audioSwing, p => {
          if (p.step < 32) for (const play of players) play(p)
        })
      }
      refill()
      const stops = Array.from({ length: 31 }, (_, i) => ctx.suspend(.12 * (i + 1)))
      const rendered = ctx.startRendering()
      for (const stop of stops) {
        await stop
        refill()
        await ctx.resume()
      }
      const pcm = await rendered
      const channels = Array.from({ length: 4 }, (_, ch) => {
        const expected = pcm.getChannelData(ch), actual = pcm.getChannelData(ch + 4)
        let error = 0, peak = 0
        for (let i = 0; i < pcm.length; i++) {
          error = Math.max(error, Math.abs(expected[i] - actual[i]))
          peak = Math.max(peak, Math.abs(expected[i]))
        }
        return { error, peak }
      })
      return { rate, panners, channels }
    }
    return [await render(44100), await render(48000)]
  }, [await bundle(process.cwd()), referenceRoot && await bundle(referenceRoot)])
  for (const result of report) {
    const { panners, channels } = result
    assert.ok(panners[1] < panners[0] / 2, JSON.stringify(result))
    for (const { error, peak } of channels) assert.ok(peak > .01 && error < 1e-5, JSON.stringify(result))
  }
  console.log('Tone pools',JSON.stringify(report))
  return report
}
