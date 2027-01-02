import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { test } from 'node:test'
import { amplitude, capture, compare, harmonics, serialize, transient } from './the-squirts/fingerprint.mjs'
import { jogChecks } from './the-squirts/jog.mjs'
import { passiveEffects } from './the-squirts/passive.mjs'
import { plan, render } from './the-squirts/lab.mjs'
import { runTrials } from './the-squirts/trials.mjs'
import { checkSuites, suiteLanes } from './the-squirts/suites.mjs'
import { discoveries } from './the-squirts/pairs.mjs'
import { prepare } from './the-squirts/rack.mjs'

const reference = JSON.parse(readFileSync(new URL('./the-squirts/reference.json', import.meta.url), 'utf8'))

test('release suites respect the CPU, memory and dedicated device budgets', () => {
  const GiB = 2 ** 30
  assert.equal(suiteLanes({}, 16, 8 * GiB), 3)
  assert.equal(suiteLanes({}, 16, 6 * GiB), 2)
  assert.equal(suiteLanes({}, 16, 3 * GiB), 1)
  assert.equal(suiteLanes({}, 2, 16 * GiB), 2)
  assert.equal(suiteLanes({ CASCADE_TEST_WORKERS: '1' }, 8, 16 * GiB), 1)
  assert.equal(suiteLanes({ GOMAXPROCS: '2' }, 8, 16 * GiB), 2)
  assert.equal(suiteLanes({ CASCADE_DAWN: 'dawn' }, 8, 16 * GiB), 1)
  assert.equal(suiteLanes({ CASCADE_AUDIO_BROWSER: '1' }, 8, 16 * GiB), 1)
  assert.throws(() => suiteLanes({ CASCADE_TEST_WORKERS: '0' }), /CASCADE_TEST_WORKERS/)
})

async function attempt(t) {
  await mkdir('.cache', { recursive: true })
  const folder = await mkdtemp('.cache/release-suites-')
  t.after(() => rm(folder, { recursive: true, force: true }))
  return folder
}

test('release suites run once with bounded concurrency and report in the original order', async t => {
  const order = ['hardware', 'jog', 'blkhole', 'multitap', 'environmental', 'scene-sensors', 'audio-nodes']
  for (const lanes of [1, 2, 3]) {
    const started = []
    let active = 0, peak = 0, output = ''
    await checkSuites(await attempt(t), lanes, async (name, log) => {
      started.push(name)
      active++
      peak = Math.max(peak, active)
      await Promise.resolve()
      writeFileSync(log, name + '\n')
      active--
    }, { write(chunk) { output += chunk; return true } })
    assert.equal(peak, lanes)
    assert.deepEqual(started.slice(0, lanes), lanes === 1 ? ['hardware'] : order.slice(4, 4 + lanes))
    assert.deepEqual(output.trim().split('\n'), order)
    assert.deepEqual(started.sort(), [...order].sort())
  }
})

test('a failed release suite stops dispatch and drains its running sibling before rejecting', async t => {
  const started = []
  let finished = false, output = ''
  await assert.rejects(checkSuites(await attempt(t), 2, async (name, log) => {
    started.push(name)
    writeFileSync(log, name + '\n')
    if (name === 'environmental') throw Error('environmental failed')
    await new Promise(resolve => setImmediate(resolve))
    finished = true
  }, { write(chunk) { output += chunk; return true } }), /environmental failed/)
  assert.ok(finished)
  assert.deepEqual(started, ['environmental', 'scene-sensors'])
  assert.equal(output, 'environmental\nscene-sensors\n')
})

test('parallel rack trials preserve plan order, exact measurements, patches and failures', async () => {
  const bench = await prepare()
  const [first, second] = plan(bench.banks, 'quick', 1973)
  const broken = { ...first, id: 3, chain: [['missing', 1]] }
  const trials = [first, second, broken, ...Array.from({ length: 8 }, (_, i) => ({ ...first, id: 4 + i, seconds: .035, active: .02 }))]
  async function run(jobs) {
    const records = []
    await runTrials(bench, trials, jobs, (trial, result) => {
      assert.equal(trial, trials[records.length])
      records.push(result)
    })
    return records
  }
  const serial = await run(1)
  assert.equal(serial.length, trials.length)
  assert.ok(serial[0].rows.length && serial.at(-1).rows.length)
  assert.match(serial[2].failure, /trial 3 stage 1 missing/)
  assert.deepEqual(await run(2), serial)
  await assert.rejects(runTrials(bench, [first], 2, () => { throw Error('write failed') }), /write failed/)
})

test('TheSquirts resolves a known harmonic, opposite channels and a delayed sample', () => {
  const l = Float32Array.from({ length: 4096 }, (_, i) =>
    .5 * Math.sin(Math.PI * i / 64) + .05 * Math.cos(Math.PI * i / 32))
  const tone = { l, r: l.map(x => -x) }
  assert.ok(Math.abs(amplitude(tone, 375) - .5) < 1e-6)
  assert.ok(Math.abs(harmonics(tone, 375) + 20) < 1e-5)
  l.fill(0)
  l[48] = 1
  assert.deepEqual(transient({ l, r: l }), { onsetMs: 1, attackDb: 0, transientDb: 0 })
})

test('every preset matches its reviewed response, including isolated wet returns', async () => {
  const actual = capture(await prepare())
  assert.deepEqual(compare(reference, actual), [])
  assert.deepEqual(JSON.parse(serialize(actual)), actual)
})

test('TheSquirts flags tonal drift, a lost wet channel, a missing machine and invalid input', () => {
  const edited = structuredClone(reference)
  edited.devices['room/1'].values.wetRmsDb -= 3
  edited.devices['tape/2'].values['6000Hz'] += 2
  edited.devices['glue/1'].values.sideRatio += .001
  delete edited.devices['vent/5']
  assert.deepEqual(compare(reference, edited).map(c => c.metric).sort(), ['6000Hz', 'identity', 'wetRmsDb'])
  edited.devices['room/2'].values.attackDb = null
  assert.throws(() => compare(reference, edited), /Missing measurement room\/2 attackDb/)
  assert.throws(() => compare(reference, { ...reference, rate: 44100 }), /Incompatible/)
})

test('a dead second stage cannot pass as a valid pair', () => {
  const stage = (_family, id) => ({
    process(l, r, outL, outR) {
      if (id === 1) {
        outL.set(l)
        outR.set(r)
      } else {
        outL.fill(0)
        outR.fill(0)
      }
    },
  })
  assert.throws(() => render({ stage }, { id: 42, rate: 48000, probe: 'blips', field: 'mono', seed: 7,
    active: .03, seconds: .1, motion: 'fixed', chain: [['test', 1], ['test', 2]] }), /stage 2 test\/2: unexpected silence/)
})

test('order comparisons reject overload and pure gain and preserve the stronger trial for listening', () => {
  const names = ['A', 'B'].map((name, i) => ({ name, family: 'desk', key: 'desk/' + (i + 1) }))
  const row = [.5, .2, 0, 0, 0, 0, .02, 0, .01]
  const a = { rate: 48000, motion: 'fixed', probe: 'bloom', field: 'mono', id: 7, row }
  const b = { ...a, id: 8, row: row.map(x => x / 2) }
  const map = { names, grid: [[], [a], [b], []] }
  assert.deepEqual(discoveries(map), [])
  b.row[8] = .08
  assert.equal(discoveries(map)[0].trial, 8)
  assert.deepEqual(discoveries(map)[0].chain, [['desk', 2], ['desk', 1]])
  a.hot = true
  assert.deepEqual(discoveries(map), [])
})

test('TheSquirts rejects crosstalk in the speaker history and a signal on an idle rack', async () => {
  const bench = await prepare()
  const { seed } = reference
  assert.equal(jogChecks(bench, seed, false).motion[0].count, 128)
  const idle = passiveEffects(bench, seed, false)
  assert.equal(idle.maxIdlePeak, 0)
  assert.equal(idle.sweeps, Object.keys(reference.devices).length)
  const faultyJog = (...args) => {
    const tape = bench.jogKernel(...args)
    return { ...tape, process(a, b, l, r) {
      tape.process(a, b, l, r)
      r.set(l)
    } }
  }
  assert.throws(() => jogChecks({ jogKernel: faultyJog }, seed, false), /gesture|history/)
  const faultyStage = (...args) => {
    const unit = bench.stage(...args)
    return { ...unit, process(a, b, l, r, frame) {
      unit.process(a, b, l, r, frame)
      if (frame === 128) r[31] = .001
    } }
  }
  assert.throws(() => passiveEffects({ ...bench, stage: faultyStage }, seed, false), /idle leak/)
})
