import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'settings', 'glue-design', 'glue-processor', 'bus-glue', 'modulation',
      'share', 'config', 'camera', 'dynamics', 'sidechain', 'environmental-design',
    ].map((name) => `export * from './src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const near = (v, wanted, epsilon = 0.001) => assert.ok(Math.abs(v - wanted) <= epsilon, `${v} ≠ ${wanted}`)
const db = (v) => 20 * Math.log10(v)
const amp = (v) => 10 ** (v / 20)
const patch = {
  ...m.glue.defaults, audioGlueMix: 100, audioGlueHPF: 0, audioGlueRange: 36,
  audioGlueAttack: 0.1, audioGlueAuto: 0, audioGlueRatio: 4, audioGlueKnee: 0, audioGlueThreshold: -30,
}

function processor(settings = {}, rate = 48000) {
  const dsp = m.glueKernel(rate)
  const s = { ...patch, ...settings }
  const delta = () => new Float32Array(128)
  const l = delta(), r = delta(), dl = delta(), dr = delta()
  return (duration, key = -1, level = 0.5, other = -level / 2) => {
    l.fill(level)
    r.fill(other)
    let n = Math.round(rate * duration)
    while (n > 0) {
      if (n < 128) dsp.process(s, key, l.subarray(0, n), r.subarray(0, n), dl.subarray(0, n), dr.subarray(0, n))
      else dsp.process(s, key, l, r, dl, dr)
      if (n <= 128) return { ...dsp.meter, l: level + dl[n - 1], r: other + dr[n - 1] }
      n -= 128
    }
  }
}

test('linked Bus glue keeps the stereo image and follows ratio, range, knee, makeup and dry blend', () => {
  const gain = (db(0.5) + 30) * 0.75
  for (const rate of [32000, 44100, 48000, 96000]) {
    const active = processor({}, rate)(0.25)
    near(active.reduction, gain)
    near(db(active.l / 0.5), -gain)
    near(active.r / active.l, -0.5)
    const inverted = processor({}, rate)(0.25, -1, 0.5, -0.5)
    near(inverted.l, active.l)
    near(inverted.l, -inverted.r)
  }
  const parallel = processor({ audioGlueMix: 25, audioGlueRange: 6, audioGlueMakeup: 3 })(0.2)
  near(parallel.l, 0.5 * (0.75 + 0.25 * amp(-3)))
  near(parallel.reduction, 6)
  const hit = processor({ audioGlueKnee: 8, audioGlueSource: 1 })
  near(hit(0.1, amp(-34)).reduction, 0)
  near(hit(0.1, amp(-30)).reduction, 0.75)
  near(hit(0.1, amp(-26)).reduction, 3)
  near(processor({ audioGlueRatio: 1 })(0.2).l, 0.5)
  near(processor({ audioGlueMix: 0, audioGlueMakeup: 12 })(0.2).l, 0.5)
})

test('fixed attack and release follow their time constants while Auto remembers a sustained hit', () => {
  const hit = processor({ audioGlueSource: 1, audioGlueAttack: 10, audioGlueRelease: 100 })
  near(hit(0.01, 1).reduction, 22.5 * (1 - 1 / Math.E))
  near(hit(0.28, 1).reduction, 22.5)
  near(hit(0.1, 0).reduction, 22.5 / Math.E)
  const tail = (duration) => {
    const auto = processor({ audioGlueSource: 1, audioGlueAuto: 100, audioGlueThreshold: -25 })
    near(auto(duration, 0.8).reduction, 17.296, 0.01)
    return auto(0.18, 0).reduction
  }
  assert.ok(tail(0.05) < 4)
  assert.ok(tail(1) > 10)
})

test('matched power respects the 6 dB cap, and missing or silent keys cannot inject signal', () => {
  const light = processor({ ...m.gluePresets[0].patch, audioGlueHPF: 0 })(2)
  near(light.reduction, 2)
  near(light.match, 2, 0.05)
  near(light.l, 0.5, 0.003)
  const deep = processor({ audioGlueMatch: 100 })(2)
  near(deep.match, 6, 0.01)
  assert.ok(deep.l < 0.15)
  const duck = processor({ ...m.gluePresets.at(-1).patch, audioGlueMakeup: 12 })
  near(duck(0.2, 1, 0).l, 0)
  near(duck(0.2, 1).reduction, 30)
  near(duck(0.2).l, 0.5)
})

test('Bus glue opens lazily and physical bypass survives a missing worklet implementation', async () => {
  let attempts = 0
  const source = {
    context: {
      audioWorklet: { async addModule() { attempts++; throw Error('Unsupported') } },
    },
    connect() { assert.fail('No node should be connected') },
    disconnect() { assert.fail('The dry path must remain intact') },
  }
  const insert = m.busGlue(source, {})
  insert.update(m.defaults)
  assert.equal(insert.meter, undefined)
  assert.equal(insert.ready, undefined)
  assert.equal(attempts, 0)
  insert.update(patch)
  await insert.ready
  assert.equal(insert.meter.state, 'unavailable')
  insert.update(patch)
  insert.close()
  assert.equal(insert.meter, undefined)
  assert.equal(attempts, 1)
})

test('each Bus glue dial is routable and survives a compressed scene link, legacy scenes stay dry', async () => {
  let s = { ...m.defaults, ...patch }
  const legacy = { ...m.defaults }
  for (const key of m.glueKeys) {
    assert.ok(m.assignable(key))
    delete legacy[key]
    s = { ...s, ...m.editMapping(s, { key, bit: 1, amount: 0.01 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, lane: 2, amount: -0.17 }) }
  }
  assert.equal(m.validateSettings(legacy).audioGlueMix, 0)
  for (const preset of m.gluePresets) m.validateSettings({ ...s, ...preset.patch })
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const scene = await m.readShare(new URL(link).hash)
  const result = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
  for (const key of m.glueKeys) {
    assert.equal(result[key], s[key])
    assert.equal(result.chainLanes[key], 2)
    assert.equal(result.routes[key], 17)
  }
  const frame = m.modulate(result, 0, { value: 0, lane: (i) => i === 2 ? 0.5 : 0 })
  assert.ok(frame.audioGlueThreshold < s.audioGlueThreshold - 5)
  assert.ok(frame.audioGlueMix < s.audioGlueMix - 7)
})

test('a positive water key precedes visual depth and disconnect clears the detector', async () => {
  const chain = new m.Sidechain(() => assert.fail('An environmental key must not open audio'))
  const sim = new m.Simulation()
  const s = { ...m.defaults, ...m.waterfallPresets['Whole falls'], ...patch, audioGlueSource: 2, chainDepth: 0 }
  assert.equal(chain.keyLevel(1), undefined)
  await chain.connect('Water')
  chain.bindWater(sim)
  for (let i = 0; i < 100; i++) sim.tick(s)
  assert.ok(chain.keyLevel(2) > 0)
  assert.equal(chain.keyLevel(1), chain.level)
  assert.equal(chain.lane(1), 0)
  sim.tick({ ...s, chainDepth: -70 })
  near(chain.lane(1), -0.7 * chain.keyLevel(2))
  chain.disconnect()
  assert.equal(chain.keyLevel(2), undefined)
})
