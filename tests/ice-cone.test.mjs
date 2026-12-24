import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/sim/ice-cone'
      export * from './src/sim/ice-shape'
      export { icicleIndices, packIcicles, shellIndices } from './src/gpu/ice-cone'
      export { applyAir, iceThickness } from './src/sim/environment'
      export { controls, defaults, draftFrame, copySettings } from './src/sim/settings'
      export { liveSettings } from './src/sim/modulation'`,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm', loader: { '.wgsl': 'text' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const cold = { ...m.defaults, freeze: 40, airTemp: -10, frost: 80, iceGlaze: .9, sideJets: 0, iceColumn: 1, iceCone: .8, iceSeeps: .7 }
const path = m.waterPath(cold, 0)
// A wall with two ledges, as Terrain keeps it: the highest stone at a depth of z - y.
const wall = (x, d) => {
  for (let y = 6; y > -2; y -= .02) if (d + y < (y > 3 ? -3.3 : y > 1.6 ? -2.9 : -2.3) + .05 * Math.sin(3 * x)) return y
  return -2
}
const ice = (age, detail) => [...m.columnIcicles(cold, path, age, detail), ...m.seepIcicles(cold, wall, path, 0, age, detail)]

test('every mesh is closed, and all its faces turn the same way', () => {
  const icicles = [[7, 14], [11, 28], [14, 40]].map(([sides, rings]) => [m.icicleIndices(sides, rings), 1 + sides * rings])
  const shells = [[104, 56], [224, 120]].map(([around, down]) => [m.shellIndices(around, down), around * down - 1])
  for (const [list, last] of [...icicles, ...shells]) {
    const edges = new Set()
    assert.equal(list.reduce((a, b) => Math.max(a, b)), last)
    for (let i = 0; i < list.length; i += 3)
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
        const key = `${list[i + a]}>${list[i + b]}`
        assert.ok(!edges.has(key), `${key} twice`)
        edges.add(key)
      }
    for (const key of edges) assert.ok(edges.has(key.split('>').reverse().join('>')), `${key} is open`)
  }
})

test('cold only adds ice', () => {
  const key = (i) => `${i.seed} ${i.turn}`
  let last = new Map(), ground = m.frozenGround(cold, path, 0)
  for (let age = 0; age <= 1.0001; age += .05) {
    const now = new Map(ice(age).map((i) => [key(i), i]))
    for (const [k, was] of last) {
      const is = now.get(k)
      assert.ok(is, `an icicle went missing at ${age}`)
      assert.ok(is.length >= was.length - 1e-9 && is.radius >= was.radius - 1e-9 && is.growth >= was.growth, `${k} shrank at ${age}`)
    }
    const next = m.frozenGround(cold, path, age)
    assert.ok(next.height >= ground.height && next.radius >= ground.radius && next.cover >= ground.cover)
    last = now
    ground = next
  }
  assert.ok(last.size > 40)
  assert.ok(ground.height > 3)
})

test('the column closes with cold, opens again with warmth, and the front closes last', () => {
  const at = (age) => new Map(m.columnShell(cold, path, age).pillars.map((p) => [p.at, p]))
  let last = at(0)
  assert.equal(last.size, 0)
  for (let age = .05; age <= 1.0001; age += .05) {
    const now = at(age)
    for (const [k, was] of last) {
      const is = now.get(k)
      assert.ok(is && is.reach >= was.reach && is.half >= was.half && is.out >= was.out, `a pillar shrank at ${age}`)
    }
    last = now
  }
  assert.equal(last.size, m.pillarCount)
  assert.ok(at(.3).size < m.pillarCount, 'gaps stay open early on')
  assert.ok([...last.values()].every((p) => Object.values(p).every(Number.isFinite)))
  assert.deepEqual(m.columnShell(JSON.parse(JSON.stringify(cold)), path, .7), m.columnShell(cold, path, .7))
  assert.deepEqual(m.columnShell({ ...cold, iceColumn: 0 }, path, 1).pillars, [])
  assert.equal(m.iceShelter({ ...m.defaults, freeze: 100 }), 0, 'other scenes keep their light')
})

test('the ice clock drives it in both directions', () => {
  const age = (s, t) => m.iceAge(m.applyAir(m.draftFrame(s), t))
  const freezing = { ...cold, iceHours: 1, iceGrowth: .5 }, thawing = { ...cold, freeze: 90, airTemp: 8, iceHours: 1, iceGrowth: .5 }
  for (let t = 0; t < 20; t++) {
    assert.ok(age(freezing, t + 1) >= age(freezing, t))
    assert.ok(age(thawing, t + 1) <= age(thawing, t))
  }
  assert.ok(age(freezing, 20) > age(freezing, 0) && age(thawing, 20) < age(thawing, 0))
  assert.ok(Math.abs(age(freezing, 7) - 5 * m.iceThickness(freezing, 7)) < 1e-9, 'the same clock, not a second one')
})

test('the water inside stays liquid, and reading a frame twice changes nothing', () => {
  const frame = m.applyAir(m.draftFrame(cold), 3)
  assert.equal(frame.freeze, 0)
  assert.ok(Math.abs(m.iceAge(frame) - .4) < 1e-9)
  assert.ok(Math.abs(m.iceAge(m.applyAir(frame, 3)) - .4) < 1e-9)
  assert.ok(Math.abs(m.iceAge(m.copySettings(frame)) - .4) < 1e-9)
  assert.equal(cold.freeze, 40)
})

test('ice calms the pool, once, and warmth gives its waves back', () => {
  const waves = (freeze, s = cold) => m.applyAir(m.draftFrame({ ...s, freeze }), 0)
  assert.equal(waves(0).ripple, cold.ripple)
  assert.ok(waves(50).ripple < cold.ripple && waves(95).ripple < waves(50).ripple)
  const frame = waves(60), once = frame.ripple
  assert.equal(m.applyAir(frame, 0).ripple, once)
  assert.equal(m.applyAir(m.copySettings(frame), 0).ripple, once)
  frame.freeze = 0
  m.thawFrame(frame)
  assert.equal(frame.ripple, cold.ripple)
  const open = { iceColumn: 0, iceCone: 0 }
  assert.equal(waves(95, { ...cold, ...open }).ripple, cold.ripple, 'scenes without a cone keep their waves')
})

test('a saved scene gives the same ice every time', () => {
  const again = JSON.parse(JSON.stringify(cold))
  assert.deepEqual(m.packIcicles(ice(.7)), m.packIcicles([
    ...m.columnIcicles(again, m.waterPath(again, 0), .7), ...m.seepIcicles(again, wall, m.waterPath(again, 0), 0, .7)]))
  assert.ok(ice(1).every((i) => Object.values(i).flat().every(Number.isFinite)))
})

test('low quality leaves small icicles out and moves none', () => {
  const place = (i) => [i.x, i.y, i.z, i.length, i.radius].join()
  const all = new Set(ice(.8, 1).map(place)), few = ice(.8, .45)
  assert.ok(few.length < .75 * all.size && few.every((i) => all.has(place(i))))
})

test('drops fall from real tips and stay few', () => {
  const list = ice(.8), drops = m.drips(list, 0)
  assert.ok(drops.length > 20 && drops.length <= 48)
  for (const d of drops) {
    assert.ok(list.some((i) => Math.abs(i.y - i.length - d.y) < 1e-9 && Math.abs(i.x + i.drift[0] - d.x) < 1e-9))
    assert.ok(d.y > .3 && Math.abs(d.length - d.y) < 1e-9 && d.drop === 1)
  }
})

test('it starts off, and scenes that have ice today keep it', () => {
  assert.deepEqual(Object.keys(m.iceCone.defaults), ['iceColumn', 'iceCone', 'iceConeWidth', 'iceSeeps'])
  assert.ok(!m.hasIceCone(m.defaults))
  const today = { ...m.defaults, freeze: 60, airTemp: -8, iceHours: 2, iceGrowth: .3 }
  for (const t of [0, 5, 40]) assert.ok(Math.abs(m.applyAir(m.draftFrame(today), t).freeze - 500 * m.iceThickness(today, t)) < 1e-9)
  assert.deepEqual(m.columnIcicles(today, path, 1), [])
  assert.deepEqual(m.seepIcicles(today, wall, path, 0, 1), [])
  const ground = m.frozenGround(today, path, 1)
  assert.ok(!ground.height && !ground.cover)
  assert.ok(!m.frozenGround({ ...today, iceSeeps: 1 }, path, 1).cover, 'rock icicles leave the pool alone')
})
