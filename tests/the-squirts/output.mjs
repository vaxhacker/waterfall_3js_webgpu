// Replay the two ordinary chains that exceeded full scale in the deep
// suite and the hottest deliberate overload. Listen after the shared guard
// in an offline context, including the default limiter-bypassed path.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { plan, render } from './lab.mjs'
import { prepare } from './rack.mjs'

export async function checkProtectedPeaks(page) {
  const bench = await prepare()
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { createOutputGuard, masterLimiter } from './packages/waterfall-core/src/sim/limiter'
      export { limiter } from './packages/waterfall-core/src/sim/limiter-design'
      export { meterKernel, meterPlan } from './packages/waterfall-core/src/audio/meter-kernel'
    ` },
    bundle: true, write: false, target: 'es2022', format: 'esm',
  })
  const source = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  const wanted = new Set(['bloom tape/2 tape/2', 'whistle vent/2 vent/2', 'overload tape/2 tape/4'])
  for (const trial of plan(bench.banks, 'deep', 1973)) {
    const name = [trial.probe, ...trial.chain.map(pair => pair.join('/'))].join(' ')
    if (!wanted.delete(name)) continue
    const { output, rows } = render(bench, trial, {}, true)
    const encode = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
    const results = await page.evaluate(async ({ source, rate, l, r }) => {
      const { createOutputGuard, masterLimiter, limiter, meterKernel, meterPlan } = await import(source)
      const decode = b => new Float32Array(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer)
      const left = decode(l), right = decode(r)
      function measure(a, b) {
        if (!a.every(Number.isFinite) || !b.every(Number.isFinite)) throw Error('Invalid output sample')
        let peak = 0, truePeak = 0
        const plan = meterPlan(rate, { matrix: 'L/R', weight: 'Flat', integration: 300 })
        const read = meterKernel(rate, plan, block => {
          peak = Math.max(peak, block.rawPeak)
          truePeak = Math.max(truePeak, block.rawTrue)
        })
        read(a, b)
        // Flush interpolation history and the last partial 50 ms block.
        const tail = new Float32Array(Math.ceil(.06 * rate))
        read(tail, tail)
        return { peak, truePeak }
      }
      async function play(bypass) {
        const ctx = new OfflineAudioContext(2, left.length + Math.ceil(rate * .1), rate)
        const signal = ctx.createBufferSource()
        signal.buffer = ctx.createBuffer(2, left.length, rate)
        signal.buffer.copyToChannel(left, 0)
        signal.buffer.copyToChannel(right, 1)
        const guard = createOutputGuard(ctx)
        guard.connect(ctx.destination)
        const master = masterLimiter(signal, guard)
        try {
          master.update({ ...limiter.defaults, audioLimiterBypass: bypass })
          await master.ready
          if (!bypass && master.meter?.state !== 'active') throw Error('Master limiter unavailable')
          signal.start()
          const out = await ctx.startRendering()
          return measure(out.getChannelData(0), out.getChannelData(1))
        } finally {
          master.close()
        }
      }
      return { raw: measure(left, right), guard: await play(1), limited: await play(0) }
    }, { source, rate: trial.rate, l: encode(output.l), r: encode(output.r) })
    const info = name + ' ' + JSON.stringify(results)
    assert.ok(Math.abs(results.raw.peak - rows.at(-1)[0]) < .00001, info)
    assert.ok(results.raw.peak > .6, info)
    for (const r of [results.guard, results.limited]) {
      assert.ok(r.peak > .1 && r.peak < 1 && r.truePeak >= r.peak && r.truePeak < 1, info)
    }
    assert.ok(Math.abs(20 * Math.log10(results.limited.peak) + 9) < .01, info)
    console.log('TheSquirts protected output', info)
  }
  assert.equal(wanted.size, 0, [...wanted].join(', '))
}
