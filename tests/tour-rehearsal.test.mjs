import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { tours, cue, parseTour } from './src/sim/tours'
      export { tourTiming } from './src/sim/tour-timing'
      export { preset } from './src/sim/settings'
      export { readShot } from './src/sim/shot'
      export * from './src/sim/tour-rehearsal'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, platform: 'node', format: 'esm', write: false, loader: { '.bin': 'binary' },
})
const { tours, cue, parseTour, tourTiming, preset, readShot, inspectPath, direct, rehearse } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('directing the library preserves authored shots, timing and scene settings', t => {
  let total = 0, authored = 0, added = 0, changed = 0
  for (const tour of tours) {
    const plan = direct(tour)
    if (plan !== tour) changed++
    assert.equal(direct(plan) === plan, true, tour.name)
    assert.equal(tourTiming(tour).total, tourTiming(plan).total)
    assert.equal(direct(tour, 80, true), tour)
    for (const [i, c] of tour.cues.entries()) {
      total++
      const d = plan.cues[i]
      if (c.shot) {
        authored++
        assert.equal(c, d)
      }
      if (d === c) continue
      added++
      const { shot, ...rest } = d
      assert.deepEqual(rest, c)
      assert.deepEqual(shot, readShot(shot))
      assert.ok(inspectPath(d).every(p => p.edge <= .91))
    }
    for (const r of rehearse(plan, 42)) {
      assert.ok(r.index >= 0 && r.index < tour.cues.length)
      assert.ok(r.offset >= 0 && r.offset <= tour.cues[r.index].hold)
    }
  }
  assert.ok(added && authored)
  t.diagnostic(JSON.stringify({ tours: tours.length, total, authored, added, changed }))
})

const settings = { ...preset(0), path: 'Manual', flow: 10, diveEnabled: false, macroRatio: 0, audioLevel: 80 }
const draft = { name: 'Two holds', loop: false, cues: [
  { ...cue('Hidden Sanctuary', 10), settings },
  { ...cue('Hidden Sanctuary', 10, 'Cut'), settings: { ...settings, audioLevel: 1 }, cutFlash: 100 },
] }

test('a saved proposal is reversible and skips short holds, presenter stops and moving cameras', () => {
  const plan = direct(draft, 80)
  assert.ok(plan.cues[0].shot)
  assert.equal(direct(draft, 0), draft)
  assert.equal(direct(plan), plan)
  assert.equal(draft.cues[0].shot, undefined)
  assert.deepEqual(parseTour(JSON.stringify(plan)).cues[0].shot, plan.cues[0].shot)
  for (const patch of [{ hold: 3 }, { wait: true }, ...[
    { diveEnabled: true }, { macroRatio: 1 }, { flow: 0 }, { path: 'Upstream', drift: 1 },
  ].map(values => ({ settings: { ...settings, ...values } }))]) {
    const source = { ...draft, cues: [{ ...draft.cues[0], ...patch }] }
    assert.equal(direct(source), source)
  }
})

test('rehearsal follows actual exits, inherited master volume and optional bank heights', () => {
  const plan = direct(draft)
  const loop = { ...plan, loop: true }
  assert.ok(rehearse(plan, 20).some(r => r.why.includes('mix step')))
  assert.equal(rehearse(plan, 20).filter(r => r.why.includes('flash')).length, 0)
  assert.equal(rehearse(loop, 20).filter(r => r.why.includes('flash')).length, 1)
  const high = () => ({ at: () => 100, sightHeight: () => 0 })
  assert.ok(rehearse(plan, 20, high).some(r => r.why.includes('bank')))
  const kept = { ...loop, cues: [{ ...plan.cues[0], keepVolume: true }, plan.cues[1]] }
  assert.deepEqual(rehearse(kept, 80).filter(r => r.why.includes('mix step')).map(r => r.index), [0])
  const muted = { ...loop, cues: plan.cues.map(c => ({ ...c, keepVolume: true })) }
  assert.ok(!rehearse(muted, 0).some(r => /Sound|mix/.test(r.why)))
})
