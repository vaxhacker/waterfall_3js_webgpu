import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { EditHistory, difference, opens } from './packages/waterfall-core/src/sim/edit-history'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { timeline } from './packages/waterfall-core/src/ui/timeline-layout'
      export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
      export { default as formerSettings } from './packages/waterfall-core/src/sim/removed-scenes.json'
      export { choices } from './packages/waterfall-core/src/ui/catalog'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { EditHistory, applyPatch, preset } = m
const matches = (a, b, message) => assert.deepEqual(m.difference(a, b).after, {}, message)
const start = (index = 0, limit) => {
  const now = preset(index)
  return { history: new EditHistory(index, now, 0, limit), now }
}

test('undo and redo follow the edits, and going back deletes nothing', () => {
  const { history, now } = start()
  const { line } = history
  const states = [now]
  for (const flow of [3, 5, 7]) {
    states.push(applyPatch(states.at(-1), { flow }))
    history.edit(line, states.at(-1))
  }
  assert.equal(history.back(), 2)
  assert.equal(history.ahead(), undefined)
  for (const id of [2, 1]) {
    history.go(line, id, states[id])
    matches(history.state(id, now), states[id])
  }
  assert.equal(history.ahead(), 2, 'Redo goes one step')
  const other = applyPatch(states[1], { mist: 77 })
  history.edit(line, other)
  assert.deepEqual(history.trail(line.at), [4, 1, 0])
  assert.equal(history.size, 4, 'the steps left behind are kept')
  matches(history.state(3, now), states[3])
  // Standing on the version left behind makes Redo follow that one.
  history.go(line, 2, states[2])
  assert.equal(history.ahead(), 3)
  history.go(line, 1, states[1])
  assert.equal(history.ahead(), 2)
  history.go(line, 4, other)
  history.go(line, 1, states[1])
  assert.equal(history.ahead(), 4, 'Redo returns to the version last followed')
})
test('opening a scene is a step, and undo brings back the edits of the scene before', () => {
  const { history, now } = start(4)
  const { line } = history
  const edited = applyPatch(now, { flow: 11, theme: 'Polar' })
  history.edit(line, edited)
  history.open(line, 9, preset(9), 'open')
  assert.deepEqual([line.visit.index, history.back()], [9, 1])
  assert.deepEqual(line.visit.loaded, {}, 'a library scene is stored by its name alone')
  matches(history.state(1, now), edited)
  history.go(line, 1, edited)
  assert.equal(line.visit.index, 4)
  matches(history.loaded(line.visit, now), preset(4))
  // Browsing is one step, however many scenes go by.
  for (const index of [5, 6, 7]) history.open(line, index, preset(index), 'browse')
  assert.equal(history.size, 3)
  assert.equal(history.back(), 1)
  matches(history.state(line.at, now), preset(7))
})
test('edits that belong together join, and one that ends where it began leaves nothing', () => {
  const { history, now } = start()
  const { line } = history
  const at = (flow) => applyPatch(now, { flow })
  for (const flow of [1, 2, 3]) history.edit(line, at(flow), { join: true })
  assert.equal(history.size, 1)
  assert.deepEqual(history.step(1).after, { flow: 3 })
  assert.equal(history.step(1).before.flow, now.flow)
  history.edit(line, { ...line.seen, mist: 88 }, { join: true })
  assert.equal(history.size, 2, 'another setting is another step')
  history.go(line, 1, at(3))
  history.edit(line, at(4), { join: true })
  assert.equal(history.size, 3, 'an edit after going back starts a version')
  history.edit(line, at(3), { join: true })
  assert.deepEqual([history.size, line.at], [2, 1])
})
test('a run of arrow keys that passes its start never takes an older drag with it', () => {
  const { history, now } = start()
  const { line } = history
  const at = (flow) => applyPatch(now, { flow })
  history.edit(line, at(9))
  // Up, down, up, up. The first key starts the run.
  for (const [i, flow] of [9.1, 9, 9.1, 9.2].entries()) history.edit(line, at(flow), { join: i > 0 })
  assert.deepEqual([history.size, history.step(1).after, history.step(line.at).before], [2, { flow: 9 }, { flow: 9 }])
  history.edit(line, at(9), { join: true })
  assert.deepEqual([history.size, line.at], [1, 1])
})
test('the display and the clock of the oscillators are not edits', () => {
  const { history, now } = start()
  history.edit(history.line, { ...now, quality: 'Low', size: '4K', hdr: true, lfoClock: { ...now.lfoClock, time: 9 } })
  assert.equal(history.size, 0)
  const louder = { ...now, audioLevel: now.audioLevel + 5 }
  history.edit(history.line, louder, { skip: 'audioLevel' })
  assert.equal(history.size, 0)
  assert.equal(history.state(0, { ...now, quality: 'Low' }).quality, 'Low', 'an old state keeps the display in use')
})
test('only a step that changed the volume can change it back', () => {
  const { history, now } = start()
  const { line } = history
  history.edit(line, { ...now, flow: 3 })
  // The app turns the scene down to the listener's own volume.
  history.edit(line, { ...line.seen, audioLevel: 30 }, { skip: 'audioLevel' })
  history.edit(line, { ...line.seen, audioLevel: 45 })
  history.edit(line, { ...line.seen, flow: 4 })
  assert.equal(history.volume(3, 2, 45), 45)
  assert.equal(history.volume(3, 1, 45), 30)
  assert.equal(history.volume(1, 0, 30), 30)
  assert.equal(history.volume(0, 3, 30), 45)
})
test('the timeline runs forward and keeps every step in its lane', () => {
  const { history, now } = start()
  const { line } = history
  const at = (flow) => applyPatch(now, { flow })
  assert.deepEqual(m.timeline(history).dots.map(({ x }) => x), [0])
  history.edit(line, at(1), { at: 1000 })
  history.edit(line, at(2), { at: 2000 })
  const before = m.timeline(history).dots.map(({ lane }) => lane)
  history.go(line, 1, at(1))
  history.edit(line, at(3), { at: 3_600_000 })
  const { dots, lanes } = m.timeline(history)
  assert.deepEqual([lanes, dots.map(({ lane }) => lane)], [2, [...before, 1]])
  assert.equal(dots[3].from, dots[1])
  assert.ok(dots.every(({ x }, i) => !i || x > dots[i - 1].x))
  assert.equal(dots[3].x, 1)
  assert.ok(dots[1].x > 0.1, 'an hour away leaves room for the rest')
})
test('a macro is one step with everything it moved, under its own name', () => {
  const { history, now } = start()
  const [key] = m.macroKeys
  const next = applyPatch(now, { [key]: now[key] > 50 ? 5 : 95 })
  history.edit(history.line, next)
  const step = history.step(1)
  assert.ok(Object.keys(step.after).length > 1)
  assert.ok(step.macro)
  matches(history.state(0, now), now)
  matches(history.state(1, now), next)
})
const named = (name) => m.presets.findIndex((p) => p.name === name)
/** Close the page and open it again. What is stored goes through the database as a copy. */
const reopen = (history, between = () => {}) => {
  const { put, history: saved } = structuredClone(history.take())
  between()
  return EditHistory.restore(saved, put, preset(0))
}

test('an update that changes a scene leaves the history of it as it was', () => {
  const index = named('Rainforest A.M.'), { options } = m.presets[index], now = preset(index)
  const edited = applyPatch(now, { flow: 3 }), history = new EditHistory(index, now, 0)
  history.edit(history.line, edited)
  history.open(history.line, index, applyPatch(now, { mist: 71 }), 'link')
  matches(reopen(history).state(1, now), edited)
  history.all()
  const [setting] = Object.keys(options).filter((key) => typeof options[key] === 'number' && !['flow', 'mist'].includes(key))
  const was = { ...options }
  try {
    const later = reopen(history, () => {
      delete options[setting]
      options.realSurges = 1
      options.realHeight = 45
    })
    assert.notEqual(preset(index)[setting], now[setting])
    matches(later.state(0, now), now)
    matches(later.state(1, now), edited)
    matches(later.state(2, now), applyPatch(now, { mist: 71 }))
  } finally {
    delete options.realSurges
    delete options.realHeight
    Object.assign(options, was)
  }
})

test('a history from version 1.6 keeps the falls and the view its scenes had then', () => {
  const kept = (scene, loaded = {}) => EditHistory.restore({ root: { scene, loaded }, began: 0, count: 1, at: 1, tip: 1 },
    [{ id: 1, parent: 0, at: 0, kind: 'edit', before: { bloom: 33 }, after: { bloom: 55 }, origin: {} }], preset(0))
  const fitted = { resortReplace: 0, hallCut: 1 }
  const calm = { ...fitted, realSurges: 0, realHeight: 6.4, realPace: 0, surgeKind: m.defaults.surgeKind, surgeRate: 1 }
  const some = (s, like) => Object.fromEntries(Object.keys(like).map((key) => [key, s[key]]))
  for (const name of ['Jade Monsoon', 'Niagara · Horseshoe Falls', 'The Glass Is Falling']) {
    assert.equal(preset(named(name)).realSurges, name === 'Niagara · Horseshoe Falls' ? .42 : 1, name)
    for (const id of [0, 1]) assert.deepEqual(some(kept(name).state(id, preset(0)), calm), calm, name)
  }
  matches(kept('Jade Monsoon').state(1, preset(0)), { ...preset(named('Jade Monsoon')), bloom: 55, ...calm, ...some(m.defaults, { surgeSize: 1 }) })
  matches(kept('Skógafoss').state(0, preset(0)), { ...preset(named('Skógafoss')), ...fitted }, 'it had surges already')
  matches(kept('Jade Monsoon', { realSurges: .5 }).state(0, preset(0)), { ...preset(named('Jade Monsoon')), ...calm, realSurges: .5, surgeSize: 1 })
  const hemp = { frameRadius: 6.1, focus: 5.6, aperture: 20, hempForm: 'Classic fans', hempFlower: 72, ao: true }
  assert.deepEqual(some(kept('Hemp Garden').state(1, preset(0)), hemp), hemp)
  const bronze = kept('The Bronze Meridian', { flow: 9 }).state(0, preset(0))
  matches(bronze, { ...m.defaults, ...fitted, ...m.formerSettings['The Bronze Meridian'], flow: 9 }, 'a scene that was taken out')
  const flat = { bloomReach: 0, sunRelief: 0, contactShade: 0, localContrast: 0 }
  for (const name of ['The Sunken Forum', 'River Glass', 'The Only Warm Thing']) {
    assert.ok(regressionScene(m, name).contactShade, name)
    assert.deepEqual(some(kept(name).state(0, preset(0)), flat), flat, name)
  }
})

test('whole history visits keep a retired scene’s automatic panel and any custom choice', () => {
  const display = preset(0)
  const custom = { wallpaper: 'Graphite', control: 'Slider', label: 'Masking tape' }
  for (const [scene, { macroLook, ...original }] of Object.entries(m.formerSettings)) {
    // An automatic panel was never written to the visit. The saved settings
    // otherwise describe the whole scene, including any changes on arrival.
    for (const choice of [{}, { macroLook: custom }]) {
      const root = { scene, loaded: { ...original, flow: 7.25, ...choice }, whole: true }
      const history = EditHistory.restore({ root, began: 0, count: 0, at: 0, tip: 0 }, [], display)
      const state = history.state(0, display)
      assert.deepEqual(state.macroLook, choice.macroLook ?? macroLook, scene)
      assert.equal(state.flow, 7.25, scene)
      assert.deepEqual(reopen(history).state(0, display).macroLook, state.macroLook, scene)
    }
  }
})

test('history before standalone pools keeps the banks when undoing a control change', () => {
  const scene = 'Open All Winter', now = preset(named(scene))
  const loaded = { ...now, hallCut: 1 }
  delete loaded.resortReplace
  const visit = value => EditHistory.restore({ root: { scene, loaded: value, whole: true }, began: 0, count: 1, at: 1, tip: 1 },
    [{ id: 1, parent: 0, at: 0, kind: 'edit', before: { bloom: 33 }, after: { bloom: 55 }, origin: {} }], now)
  for (const id of [0, 1]) {
    const old = visit(loaded).state(id, now)
    assert.equal(old.resortEnabled, true)
    assert.deepEqual([old.resortReplace, old.hallCut], [0, 1])
    const fresh = visit(now).state(id, now)
    assert.deepEqual([fresh.resortReplace, fresh.hallCut], [1, 2])
  }
})

test('both sides of a mix have their own undo', () => {
  const { history, now } = start()
  const a = history.line
  const edited = applyPatch(now, { flow: 9 })
  history.edit(a, edited)
  const b = history.fork(a, 12, preset(12))
  assert.equal(history.back(b), undefined, 'undo stays on its side')
  history.edit(b, applyPatch(preset(12), { mist: 60 }))
  const again = applyPatch(edited, { flow: 10 })
  history.edit(a, again, { join: true })
  assert.deepEqual([history.back(b), history.back(a)], [2, 1], 'a step the other side starts from never changes')
  matches(history.state(b.at, now), applyPatch(preset(12), { mist: 60 }))
  matches(history.state(a.at, now), again)
})
test('browsing on leaves a scene that other steps were made from', () => {
  const { history, now } = start()
  const { line } = history
  history.open(line, 3, preset(3), 'browse')
  // An A/B mix from here, with an edit of side A, that was cancelled.
  const side = history.follow({ ...line })
  history.edit(side, applyPatch(preset(3), { flow: 9 }))
  history.leave(side)
  history.open(line, 4, preset(4), 'browse')
  history.open(line, 5, preset(5), 'browse')
  assert.deepEqual([history.size, history.trail(line.at)], [3, [3, 1, 0]], 'going on is one step again')
  const { put, history: saved } = history.take()
  for (const kept of [history, EditHistory.restore(saved, put, now)]) {
    assert.deepEqual([1, 2, 3].map((id) => kept.step(id).visit.index), [3, 3, 5])
    matches(kept.state(2, now), applyPatch(preset(3), { flow: 9 }))
  }
})

/** A small generator, so a failure can be run again. */
function random(seed) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
for (const [seed, limit] of [[5, 40], [77, 5000], [901, 90], [31337, 20]])
  test(`every state can be rebuilt after random work (seed ${seed}, limit ${limit})`, () => {
    const next = random(seed)
    const pick = (list) => list[Math.floor(next() * list.length)]
    const sliders = Object.keys(m.controls)
    let { history, now } = start(0, limit)
    const { line } = history
    const copies = new Map([[0, now]])
    const stored = new Map()
    let saved
    const save = () => {
      const { put, drop, history: rest } = history.take()
      for (const id of drop) stored.delete(id)
      for (const step of put) stored.set(step.id, structuredClone(step))
      saved = structuredClone(rest)
    }
    const travel = (id) => {
      if (id === undefined) return
      now = history.state(id, now)
      matches(copies.get(id), now, `step ${id}`)
      history.go(line, id, now)
    }
    for (let i = 0; i < 350; i++) {
      const roll = next()
      if (roll < 0.5) {
        const key = roll < 0.1 ? pick(m.macroKeys) : pick(sliders)
        const [, low, high] = m.controls[key]
        now = applyPatch(now, roll > 0.44 ? { theme: pick(m.choices.theme[1]) } : { [key]: low + (high - low) * next() })
        history.edit(line, now, { join: roll < 0.2 })
      } else if (roll < 0.58) {
        const index = Math.floor(next() * m.presets.length)
        now = preset(index, now)
        if (roll > 0.55) now = applyPatch(now, { flow: 24 * next() })
        history.open(line, index, now, roll > 0.55 ? 'shuffle' : pick(['open', 'browse']), {}, undefined, roll > 0.565)
      } else if (roll < 0.76) travel(history.back())
      else if (roll < 0.82) travel(history.ahead())
      else travel(pick([0, ...[...history.children().values()].flat().map(({ id }) => id)]))
      copies.set(line.at, now)
      matches(history.state(line.at, now), now)
      assert.ok(history.size <= limit + 1)
      if (i % 7 === 0) save()
      assert.ok(history.trail(line.tip).includes(line.at))
    }
    // Store it in pieces, as the app does, and read it back.
    const before = history.line.at
    save()
    const read = EditHistory.restore(saved, [...stored.values()], now, limit)
    assert.deepEqual([read.size, read.line.at, read.line.tip, read.line.visit.index], [history.size, before, line.tip, line.visit.index])
    assert.deepEqual(read.trail(read.line.tip), history.trail(line.tip))
    const kept = [...history.children().values()].flat()
    for (const { id, visit } of kept) {
      matches(read.state(id, now), history.state(id, now), `step ${id} after a reload`)
      assert.equal(!!read.step(id).visit.shared, !!visit.shared, 'who made a scene is kept')
    }
    // The walk can end on any flow, and an edit that changes nothing is no step.
    const fresh = applyPatch(read.line.seen, { flow: read.line.seen.flow === 12.5 ? 7.5 : 12.5 })
    read.edit(read.line, fresh)
    assert.ok(!history.step(read.line.at), 'a new step never takes the number of an old one')
    for (const { id, parent } of kept) {
      assert.ok(!parent || history.step(parent), 'no step lost the one it was made from')
      matches(copies.get(id), history.state(id, now), `step ${id} at the end`)
    }
  })

test('history publishes both halves of a master gesture together', () => {
  const { history, now } = start()
  const a = history.line, b = history.fork(a, 1, { ...now, audioLevel: 40 })
  const changes = []
  history.addEventListener('change', () => {
    const left = history.step(a.at), right = history.step(b.at)
    changes.push([left?.after.audioLevel, right?.after.audioLevel, !!left && history.partner(left) === right])
  })
  history.master(a, b, 40, {}, false)
  history.master(a, b, 0, {}, true)
  assert.deepEqual(changes, [[40, 40, true], [0, 0, true]])
})
