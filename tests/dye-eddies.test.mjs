import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { globalsLength, m } from './gpu-commands.mjs'

const candy = m.preset(m.presets.findIndex((p) => p.name === 'Ribbon Candy, Still Warm'))
const run = (s, seconds) => {
  const sim = new m.Simulation()
  for (let i = 0; i < seconds / m.STEP; i++) sim.tick(s)
  return sim
}
const read = (s, sim, active) => {
  const data = m.dyeEddies(s, sim.dye, sim.transit, sim.time, active)
  const eddies = []
  const n = m.dyeEddyStride
  for (let i = n; i < data.length && data[i + 2]; i += n) eddies.push([...data.subarray(i, i + 6)])
  return { box: data.subarray(0, 4), eddies, data }
}

test('landing eddies are off unless a scene asks for them', () => {
  const s = { ...candy, dyeCurls: 0 }
  const sim = run(s, 4)
  assert.equal(m.defaults.dyeCurls, 0)
  assert.ok(read(s, sim).data.every((x) => x === 0))
  assert.ok(read(candy, sim, false).data.every((x) => x === 0))
  assert.ok(read({ ...candy, dyeEnabled: false }, sim).data.every((x) => x === 0))
})

test('the candy pool holds many small eddies that turn both ways inside their bounds', () => {
  const { box, eddies } = read(candy, run(candy, 8))
  assert.ok(eddies.length > 120 && eddies.length <= m.dyeEddyLimit, `${eddies.length} eddies`)
  assert.ok(eddies.some((e) => e[3] > 1) && eddies.some((e) => e[3] < -1))
  assert.ok(eddies.some((e) => e[4] > 1.3), 'some are folds')
  for (const [x, z, round, turn, stretch] of eddies) {
    const radius = round * stretch
    assert.ok(radius >= 0.008 && radius < 0.65, `radius ${radius}`)
    assert.ok(Math.abs(turn) < 9)
    assert.ok(x - radius > box[0] - 1e-3 && x + radius < box[2] + 1e-3)
    assert.ok(z - radius > box[1] - 1e-3 && z + radius < box[3] + 1e-3)
  }
})

test('eddies drift and wind up without a jump, and a held or restored print keeps them', () => {
  const sim = run(candy, 8)
  let before = read(candy, sim).eddies
  for (let n = 0; n < 60; n++) {
    sim.tick(candy)
    const now = read(candy, sim).eddies
    for (const e of now) {
      // An eddy is new when it lands. Everything wound up has to come from somewhere.
      // The farthest ones open and close by size, too small to see.
      if (Math.abs(e[3]) < 1.6 || e[2] < 0.03) continue
      const near = Math.min(...before.map((b) => Math.hypot(b[0] - e[0], b[1] - e[1]) + 0.05 * Math.abs(b[3] - e[3])))
      assert.ok(near < 0.09, `jump of ${near}`)
    }
    before = now
  }
  const copy = new m.DyeFlow()
  copy.restore(sim.dye.snapshot())
  assert.deepEqual(m.dyeEddies(candy, copy, sim.transit, sim.time), read(candy, sim).data)
})

test('the shader reads every eddy without growing the shared uniforms', () => {
  assert.ok(readFileSync('src/gpu/dye.wgsl', 'utf8').includes(`i<=${m.dyeEddyLimit}`))
  assert.ok(m.dyeEddyLimit < 256 && m.dyeEddyLimit < 192 * 1.5, 'the rows fit the smallest atlas')
  assert.ok(globalsLength <= 4096)
})
