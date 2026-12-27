import assert from 'node:assert/strict'
import { build } from 'esbuild'

export async function checkMovingDelays(page) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { createInsert } from './src/sim/insert'
      export { localPatch } from './src/sim/insert-design'
    ` },
    globalName: 'moveTest', bundle: true, minify: true, write: false, target: 'es2022',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  for (const id of ['Master', 'Falls']) {
    const result = await page.evaluate(async id => {
      const { createInsert, localPatch } = window.moveTest
      const rate = 48000
      const before = ['Drive', 'Dotted'], after = ['Dotted', 'Drive']
      async function render(moves) {
        const ctx = new OfflineAudioContext(2, 2 * rate, rate)
        const src = ctx.createBufferSource()
        src.buffer = ctx.createBuffer(2, ctx.length, rate)
        for (const c of [0, 1]) {
          const data = src.buffer.getChannelData(c)
          for (let i = 0; i < data.length; i++) {
            const t = i / rate
            if (c === 0 || (t >= .26 && t < .35)) data[i] = .19 * Math.sin(2 * Math.PI * 113 * t)
          }
        }
        const rack = createInsert(id, src, ctx.destination)
        async function apply(order) {
          const frame = { audioTempo: 120, effectChains: { [id]: order }, ...localPatch(id, {
            audioDottedMix: 100, audioDottedFeedback: 65, audioBurnMix: 80, audioBurnDrive: 12,
          }) }
          if (id === 'Master') rack.updateMaster(frame, order)
          else rack.update(frame)
          await rack.ready
        }
        try {
          await apply(before)
          src.start()
          const changes = moves.map(([at, order]) => ctx.suspend(at).then(async () => {
            try { await apply(order) } finally { await ctx.resume() }
          }))
          const [buf] = await Promise.all([ctx.startRendering(), ...changes])
          return [buf.getChannelData(0), buf.getChannelData(1)]
        } finally { rack.close() }
      }
      const original = await render([])
      const moved = await render([[.8, after]])
      const undo = await render([[.8, after], [.82, before]])
      const reverse = await render([[.8, after], [.846, before]])
      const peak = (x, a, b) => x.subarray(a * rate, b * rate).reduce((v, s) => Math.max(v, Math.abs(s)), 0)
      const error = x => Math.max(...x.map((ear, c) => peak(ear.map((v, i) => v - original[c][i]), 0, 2)))
      // Channel two stopped at 350 ms. Only a retained second repeat can arrive here.
      return { tone: peak(moved[0], .95, 1.05), tail: peak(moved[1], 1.01, 1.10),
        undo: error(undo), changed: error(moved), reverse: peak(reverse[0], .97, 1.09) }
    }, id)
    assert.ok(result.tone > .05 && result.tail > .01 && result.reverse > .05, JSON.stringify({ id, ...result }))
    assert.ok(result.undo < 1e-6 && result.changed > .01, JSON.stringify({ id, ...result }))
  }
}
