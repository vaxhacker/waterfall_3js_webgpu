import assert from 'node:assert/strict'
import { build } from 'esbuild'

export async function checkMovingDelays(page) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { createInsert } from './packages/waterfall-core/src/sim/insert'
      export { localPatch } from './packages/waterfall-core/src/sim/insert-design'
    ` },
    globalName: 'moveTest', bundle: true, minify: true, write: false, target: 'es2022',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  for (const id of ['Master', 'Falls']) {
    const result = await page.evaluate(async id => {
      const { createInsert, localPatch } = window.moveTest
      const rate = 48000
      const before = ['Drive', 'Dotted'], after = ['Dotted', 'Drive']
      async function render(moves, initial = before, roomMix = 0, predelay = 18) {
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
        // Fixed reflections keep the level checks independent of room noise.
        const gorge = ctx.createBuffer(2, 4096, rate)
        for (const c of [0, 1]) gorge.getChannelData(c)[480 + 96 * c] = 1
        const rack = createInsert(id, src, ctx.destination, undefined, undefined, {
          gorge, rooms: new Map(), read: async () => gorge,
        })
        async function apply(order, patch) {
          const frame = { audioTempo: 120, effectChains: { [id]: order }, ...localPatch(id, {
            audioReverbMix: roomMix, audioPredelay: predelay,
            audioDottedMix: 100, audioDottedFeedback: 65, audioBurnMix: 80, audioBurnDrive: 12, ...patch,
          }) }
          if (id === 'Master') rack.updateMaster(frame, order)
          else rack.update(frame)
          await rack.ready
        }
        try {
          await apply(initial)
          src.start()
          const changes = moves.map(([at, order, patch]) => ctx.suspend(at).then(async () => {
            try { await apply(order, patch) } finally { await ctx.resume() }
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
      const room = ['Reverb', 'Dotted'], echo = ['Dotted', 'Reverb']
      const crossings = []
      for (const [from, to] of [[echo, room], [room, echo]]) {
        for (const [mix, predelay] of [[0, 18], [100, 18], [100, 260]]) {
          const [tone, tail] = await render([[.88, to]], from, mix, predelay)
          // Both routes must pass the held tone throughout the refill interval.
          // With the room dry, the other channel contains only the old echo.
          const levels = Array.from({ length: 20 }, (_, i) => peak(tone, .94 + i * .04, .98 + i * .04))
          crossings.push({ from, mix, predelay, minimum: Math.min(...levels), tail: peak(tail, 1.01, 1.10) })
        }
      }
      // Bypassing both effects must reach the audible route during warmup.
      const bypass = { audioDottedBypass: 1, audioReverbBypass: 1 }
      const [, muted] = await render([[.88, room], [.96, room, bypass]], echo, 100, 260)
      const resumed = []
      for (const patch of [bypass, { audioDottedBypass: 1 }, { audioDottedMix: 0 }]) {
        const [held] = await render([[.8, echo, patch], [.88, room, patch], [.94, room]], echo, 100)
        const levels = Array.from({ length: 22 }, (_, i) => peak(held, 1 + i * .04, 1.04 + i * .04))
        resumed.push({ patch, minimum: Math.min(...levels) })
      }
      // Channel two stopped at 350 ms. Only a retained second repeat can arrive here.
      return { crossings, resumed, bypass: peak(muted, 1.27, 1.39), tone: peak(moved[0], .95, 1.05), tail: peak(moved[1], 1.01, 1.10),
        undo: error(undo), changed: error(moved), reverse: peak(reverse[0], .97, 1.09) }
    }, id)
    assert.ok(result.bypass < .001, JSON.stringify({ id, ...result }))
    for (const edit of result.resumed) assert.ok(edit.minimum > .001, JSON.stringify({ id, ...edit }))
    for (const crossing of result.crossings) {
      assert.ok(crossing.minimum > .001 && (crossing.mix || crossing.tail > .01), JSON.stringify({ id, ...crossing }))
    }
    assert.ok(result.tone > .05 && result.tail > .01 && result.reverse > .05, JSON.stringify({ id, ...result }))
    assert.ok(result.undo < 1e-6 && result.changed > .01, JSON.stringify({ id, ...result }))
  }
}
