import assert from 'node:assert/strict'
import { build } from 'esbuild'

export async function checkDelayBypass(page) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { colorInsert } from './packages/waterfall-core/src/sim/color-insert'
      export { localPatch } from './packages/waterfall-core/src/sim/insert-design'
    ` },
    globalName: 'delayBypassTest', bundle: true, minify: true, write: false, target: 'es2022',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  for (const edit of ['audioDottedMix', 'audioDottedBypass']) {
    const result = await page.evaluate(async edit => {
      const rate = 48000
      const ctx = new OfflineAudioContext(2, rate * 2, rate)
      const delay = window.delayBypassTest.colorInsert('Dotted', 'Master', ctx.destination)
      const source = ctx.createOscillator()
      source.frequency.value = 113
      source.connect(delay.unit.input)
      const patch = { audioDottedMix: 100, audioDottedFeedback: 0 }
      const master = values => ({ audioTempo: 120, ...window.delayBypassTest.localPatch('Master', values) })
      const frame = master(patch)
      const off = master({ ...patch, [edit]: edit === 'audioDottedMix' ? 0 : 1 })
      const state = []
      try {
        delay.update(frame, true)
        await delay.unit.ready
        source.start()
        // Off for 320 ms, just short of one 375 ms repeat, then off for good.
        const changes = [[.8, off], [1.12, frame], [1.4, off], [1.95, off]]
        const edits = changes.map(([at, next]) => ctx.suspend(at).then(async () => {
          try {
            state.push(delay.unit.read().state)
            delay.update(next, true)
            await delay.unit.ready
          } finally { await ctx.resume() }
        }))
        const [audio] = await Promise.all([ctx.startRendering(), ...edits])
        const peak = (a, b) => audio.getChannelData(0).subarray(a * rate, b * rate)
          .reduce((value, x) => Math.max(value, Math.abs(x)), 0)
        return { state, dry: peak(.95, 1.05), resumed: peak(1.23, 1.34) }
      } finally { delay.unit.close() }
    }, edit)
    assert.deepEqual(result.state, ['active', 'active', 'active', 'idle'])
    assert.ok(result.dry > .9 && result.resumed > .9, JSON.stringify({ edit, ...result }))
  }
}
