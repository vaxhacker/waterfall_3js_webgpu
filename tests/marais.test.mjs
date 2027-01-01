import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { IceConeDraw } from './packages/waterfall-core/src/gpu/ice-cone'
      export { slideShape } from './packages/waterfall-core/src/sim/rock-slide'
      export { stainActive } from './packages/waterfall-core/src/sim/water-stain'
      export { fallTime } from './packages/waterfall-core/src/sim/nappe'
      export { liveSettings } from './packages/waterfall-core/src/sim/modulation'
      export { morph, pairedMorph } from './packages/waterfall-core/src/sim/slides'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { laterDefaults } from './packages/waterfall-core/src/sim/later-settings'
      export { rockSlide } from './packages/waterfall-core/src/sim/rock-slide'
      export { lakeCliff } from './packages/waterfall-core/src/sim/lake-cliff'
      export { waterStain } from './packages/waterfall-core/src/sim/water-stain'
      export { iceCone } from './packages/waterfall-core/src/sim/ice-cone'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.wgsl': 'text', '.bin': 'binary', '.css': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

// Rock slide, lake cliff, stain and ice, each with falls of its own.
const scenes = {
  'free falls': { ...m.defaults, lip: .9 },
  'rock slide': { ...m.defaults, slideRun: 3.2, lip: .6, flow: 12 },
  'lake cliff': { ...m.defaults, region: 'Lake cliff', lip: .4, reach: 1.2, flow: 5 },
  'slide on the cliff': { ...m.defaults, region: 'Lake cliff', slideRun: 5.6, slideSteps: 1, lip: .4, flow: 4 },
  'stained water': { ...m.defaults, stainTannin: .6, lip: 1.4 },
  'ice cone': { ...m.defaults, freeze: 88, iceColumn: 1, iceCone: .6, iceSeeps: .7, lip: .32, reach: .7, flow: 3 },
}
const pairs = Object.entries(scenes).flatMap(([a, from]) => Object.entries(scenes)
  .filter(([b]) => a !== b).map(([b, to]) => [`${a} to ${b}`, from, to]))
const frames = 120

test('a morph between any two of the four builds each land and each rock once', () => {
  for (const [name, from, to] of pairs) {
    const pair = m.pairedMorph(from, to), land = [new Set(), new Set()], rock = [new Set(), new Set()], single = new Set()
    for (let i = 1; i < frames; i++) {
      pair.at(i / frames, true, .36).forEach((s, deck) => {
        land[deck].add(m.fieldKey(s))
        rock[deck].add(m.slideShape(s))
      })
      const s = m.morph(from, to, i / frames, true)
      single.add(`${m.fieldKey(s)} ${m.slideShape(s)}`)
    }
    assert.deepEqual(land.map((keys) => [...keys]), [[m.fieldKey(from)], [m.fieldKey(to)]], `${name}: land`)
    assert.deepEqual(rock.map((keys) => [...keys]), [[m.slideShape(from)], [m.slideShape(to)]], `${name}: rock`)
    assert.equal(single.size, 1, name)
  }
})

test('a modulator moves the falls and builds no land, and rests where rock is made for the width', () => {
  const swing = { routes: { lip: 1, reach: 1 }, depthA: 100, rateA: .25 }
  for (const [name, holds] of [['free falls', false], ['stained water', false], ['lake cliff', false], ['slide on the cliff', true]]) {
    const own = scenes[name], times = [.2, .7, 1.1, 1.9]
    const live = times.map((signalTime) => m.liveSettings({ ...own, ...swing }, { signalTime, time: signalTime }))
    assert.equal(new Set(live.map((s) => s.lip)).size > 1, !holds, `${name}: width`)
    assert.ok(new Set(live.map((s) => s.reach)).size > 1, `${name}: throw`)
    if (own.region === 'Lake cliff') assert.deepEqual([...new Set(live.map(m.fieldKey))], [m.fieldKey(own)], name)
  }
})

test('ice grows through a morph on meshes and a course of water that are made once', () => {
  globalThis.GPUBufferUsage ??= { UNIFORM: 1, COPY_DST: 2, VERTEX: 4, INDEX: 8 }
  for (const [name, from, to] of pairs.filter(([name]) => name.includes('ice cone'))) {
    const made = {}, pair = m.pairedMorph(from, to), land = [m.prepare(from).terrain, m.prepare(to).terrain]
    const device = {
      createBuffer({ label }) {
        made[label] = (made[label] ?? 0) + 1
        return { label, destroy() {} }
      },
      createBindGroup: () => ({}), queue: { writeBuffer() {} },
    }
    const ice = land.map(() => new m.IceConeDraw(device, {})), courses = [new Set(), new Set()]
    for (let i = 1; i < frames; i++) pair.at(i / frames, true, .36).forEach((s, deck) => {
      ice[deck].update(s, land[deck], 0, 1, m.fallTime(s))
      if (ice[deck].path) courses[deck].add(ice[deck].path)
    })
    for (const mesh of ['Icicle faces', 'Frozen ground', 'Ice column faces']) assert.ok(made[mesh] <= 2, `${name}: ${mesh} ${made[mesh]} times`)
    // Room for more icicles is taken a quarter at a time as they grow.
    assert.ok(made.Icicles < frames / 4, `${name}: ${made.Icicles} buffers for icicles`)
    // A scene without ice never asks for the course.
    assert.deepEqual(courses.map((set) => set.size), [from, to].map((s) => s.freeze > 0 ? 1 : 0), `${name}: the course of the water`)
  }
})

test('the settings of the four parts start off and stand together, in the order they were joined', () => {
  const parts = [m.rockSlide, m.lakeCliff, m.waterStain, m.iceCone].flatMap((part) => Object.keys(part.defaults))
  // Only later plants may follow them, so old links keep their meaning.
  for (const list of [m.controls, m.laterDefaults, m.defaults]) {
    const keys = Object.keys(list), first = keys.indexOf(parts[0])
    assert.deepEqual(keys.slice(first, first + parts.length), parts)
  }
  assert.ok(!m.stainActive(m.defaults) && !m.slideShape(m.defaults))
  for (const key of ['slideRun', 'stainTannin', 'stainSilt', 'iceColumn', 'iceCone', 'iceSeeps']) assert.equal(m.defaults[key], 0, key)
})
