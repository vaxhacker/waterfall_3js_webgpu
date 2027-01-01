import assert from 'node:assert/strict'
import { build } from 'esbuild'

// At 120 BPM a dotted eighth takes 375 ms. Moving an idle EQ at 800 ms
// must leave the second echo of the burst audible at 1010 ms.
export async function checkDelayEQ(page) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { createInsert } from './packages/waterfall-core/src/sim/insert'
      export { localPatch } from './packages/waterfall-core/src/sim/insert-design'
    ` },
    globalName: 'delayTest', bundle: true, minify: true, write: false, target: 'es2022',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  for (const id of ['Master', 'Falls']) {
    const result = await page.evaluate(async id => {
      const { createInsert, localPatch } = window.delayTest
      const rate = 48000, before = ['EQ', 'Dotted'], after = ['Dotted', 'EQ']
      const peak = samples => samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      async function render(move, target) {
        const ctx = new OfflineAudioContext(2, 2 * rate, rate)
        const source = ctx.createBufferSource()
        source.buffer = ctx.createBuffer(2, ctx.length, rate)
        for (let ear = 0; ear < 2; ear++) {
          const samples = source.buffer.getChannelData(ear)
          for (let i = 0; i < samples.length; i++) {
            const t = i / rate
            if ((t >= .26 && t < .35) || t > .85) samples[i] = .2 * Math.sin(2 * Math.PI * (113 + 44 * ear) * t)
          }
        }
        const rack = createInsert(id, source, ctx.destination)
        async function apply(order, bypass = 1, trim = -12) {
          const s = { audioTempo: 120, effectChains: { [id]: order }, ...localPatch(id, {
            audioEqBypass: bypass, audioEqTrim: trim, audioDottedMix: 100, audioDottedFeedback: 65,
          }) }
          if (id === 'Master') rack.updateMaster(s, order)
          else rack.update(s, .005)
          await rack.ready
          if (!rack.processing) throw Error('Dotted did not load')
        }
        await apply(move ? after : target, 1, 3)
        const reader = rack.scope.open(true)
        try {
          source.start()
          const edits = [[.8, before], [.9, ['Dotted']], [.95, target], [1.12, target, 0]]
          const changes = edits.map(([t, order, bypass]) => ctx.suspend(t).then(async () => {
            try {
              await apply(move ? order : target, bypass)
              if (reader.read() !== (!move || order.includes('EQ'))) throw Error('EQ reader lost its position')
            } finally { await ctx.resume() }
          }))
          const [audio] = await Promise.all([ctx.startRendering(), ...changes])
          return [audio.getChannelData(0), audio.getChannelData(1)]
        } finally {
          reader.close()
          rack.close()
        }
      }
      const control = await render(false, before)
      const edited = await render(true, before)
      const downstream = await render(false, after)
      const difference = other => Math.max(...control.map((ear, c) => peak(ear.map((x, i) => x - other[c][i]))))
      return { tail: peak(control[0].subarray(rate, 1.12 * rate)), error: difference(edited),
        separation: difference(downstream) }
    }, id)
    assert.ok(result.tail > .05 && result.separation > .05 && result.error < 1e-6, JSON.stringify({ id, ...result }))
    console.log(id, 'bypassed EQ move', result)
  }
}
