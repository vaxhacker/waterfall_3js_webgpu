import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { oldGrowthIdle, oldGrowthKeys, planted, plantTrees, treeGroups, treeLooks } from './packages/waterfall-core/src/ui/old-growth-settings'
      export { tallText } from './packages/waterfall-core/src/ui/tall-letters'
      export { footRadius } from './packages/waterfall-core/src/ui/redwood-drawing'
      export { redwoodChoices, redwoods } from './packages/waterfall-core/src/sim/redwoods'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { choices } from './packages/waterfall-core/src/ui/catalog'
      export { otherLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { paintSheet } from './packages/waterfall-core/src/ui/redwood-sheets'
      export { sheetOf } from './packages/waterfall-core/src/ui/sheet-helper'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const source = `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`
const {
  oldGrowthIdle, oldGrowthKeys, planted, plantTrees, treeGroups, treeLooks, tallText, footRadius, redwoodChoices, redwoods, controls, defaults, choices,
  otherLocations, paintSheet,
} = await import(source)

test('OLD GROWTH holds every redwood setting once', () => {
  const all = [...Object.keys(redwoods.controls), ...Object.keys(redwoodChoices)].sort()
  assert.deepEqual([...oldGrowthKeys].sort(), all)
  const shown = [...Object.values(treeGroups).flatMap(group => Object.keys(group)), 'redwoodHeight', ...Object.keys(redwoodChoices)]
  assert.deepEqual(shown.sort(), all, 'one slider or list for each')
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › OLD GROWTH')).sort(), all)
})

test('eight looks set every tree setting but the arrangement, each within its range', () => {
  assert.equal(Object.keys(treeLooks).length, 8)
  const trees = oldGrowthKeys.filter(key => key !== 'redwoodSeed').sort()
  for (const [name, patch] of Object.entries(treeLooks)) {
    assert.deepEqual(Object.keys(patch).filter(key => key.startsWith('redwood')).sort(), trees, name)
    for (const key of ['frost', 'elevation']) assert.equal(typeof patch[key], 'number', `${name} leaves nothing of the look before it`)
    assert.ok(patch.redwoods > 0, `${name} grows trees`)
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'string') { assert.ok(choices[key][1].includes(value), `${name} ${key}`); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
})

test('a look and the button grow trees that can be seen, in whatever space the scene is', () => {
  for (const space of ['Gorge', choices.space[1].find(name => name !== 'Gorge')]) for (const look of [undefined, ...Object.values(treeLooks)]) {
    const s = { ...defaults, space }
    assert.ok(planted({ ...s, ...plantTrees(s, look) }), space)
  }
})

test('a slider rests, and says why, only while it would change nothing', () => {
  const idle = patch => oldGrowthKeys.filter(key => oldGrowthIdle(key, { ...defaults, ...patch })).sort()
  assert.deepEqual(idle({}), ['redwoodSeed'])
  assert.deepEqual(idle({ redwoods: 1 }), [])
})

test('the tall letters cover the name and every number', () => {
  for (const text of ['OLD GROWTH', '0123456789']) {
    const { width, glyphs } = tallText(text, { height: 100 })
    assert.equal(glyphs.length, text.replace(' ', '').length)
    assert.ok(glyphs.every(({ x, path }, i) => x < width && x > (glyphs[i - 1]?.x ?? -1) && !/NaN|undefined/.test(path)))
  }
  assert.deepEqual(tallText('', { height: 100 }), { width: 0, glyphs: [] })
  assert.ok(footRadius({ girth: 9, flare: 2 }) > footRadius({ girth: 9, flare: 1 }))
})

const look = { kind: 'Coast redwood', height: 84, girth: 5, limbs: .4, crown: .8, lean: .1, flare: 1, hollow: .3, bark: 1, color: .7, moss: .3 }
const size = { width: 280, height: 840, density: 1.5 }
const subjects = {
  foot: { of: 'foot', look, ferns: .5 },
  far: { of: 'far tree', scale: 7, look, at: 100, seed: 3, fog: .9 },
  tree: { of: 'tree', scale: 7, look, at: 100, room: 20 },
  falls: { of: 'falls', scale: 7 },
}
/** A canvas that counts its strokes, and how many of them wait until somebody looks at it. */
function sheets(t) {
  const { OffscreenCanvas: real } = globalThis, count = { all: 0, waiting: 0, most: 0, asked: [] }
  const fog = { addColorStop() {} }
  const c = new Proxy({}, { get: (_, name) => name === 'createLinearGradient' ? () => fog : (...given) => {
    if (name === 'stroke') { count.all++; count.waiting++ }
    if (name === 'clip') count.clipped = true
    if (name === 'getImageData') { count.most = Math.max(count.most, count.waiting); count.waiting = 0 }
    return given[0]
  }, set: () => true })
  globalThis.OffscreenCanvas = class {
    constructor(width, height) { Object.assign(this, { width, height }) }
    getContext(kind, options) { count.asked.push([kind, options]); return c }
  }
  t.after(() => { globalThis.OffscreenCanvas = real })
  return count
}

test('the processor paints a drawing of many strokes, a part of it in every step', t => {
  for (const [name, subject] of Object.entries(subjects)) {
    const count = sheets(t), steps = [...paintSheet({ ...size, subject })]
    assert.deepEqual(count.asked, [['2d', { willReadFrequently: true }]], 'a graphics card would hold up every frame until all strokes are done')
    assert.ok(count.all > 100 && steps.length > 1, `${name}: ${count.all} strokes in ${steps.length} steps`)
    assert.equal(count.waiting, 0, `${name} leaves none for the frame that shows it`)
    assert.ok(count.most <= 400, `${name}: ${count.most} strokes without a pause`)
    if (count.all > 2e4) assert.ok(!count.clipped, `${name}: ${count.all} strokes through a clip take seconds`)
  }
})

/** Run a drawing like the page does, with time for others wherever it waits for the next frame. */
async function draw(steps) {
  let step = steps.next(), paused = 0
  while (!step.done) {
    if (typeof step.value === 'symbol') await new Promise(done => setTimeout(done))
    else paused++
    step = steps.next()
  }
  return { sheet: step.value, paused }
}
/** Its own copy of the helper's side of the page, and what the helper was sent. */
async function helped(t, answer) {
  const { Worker: real, document: page, setTimeout: wait } = globalThis, sent = []
  // Its long wait for more work ends when the test says so.
  globalThis.setTimeout = (done, ms = 0, ...rest) => {
    if (ms < 10_000) return wait(done, ms, ...rest)
    sent.leave = done
    return 0
  }
  globalThis.document = { getElementById: () => null, querySelector: () => ({ content: 'terrain.js' }) }
  globalThis.Worker = class {
    constructor() { sent.opened = (sent.opened ?? 0) + 1 }
    postMessage({ drawing, leave }) {
      if (leave) sent.closed = (sent.closed ?? 0) + 1
      else { sent.push(drawing.subject.of); setTimeout(() => answer(this, drawing)) }
    }
    terminate() { sent.ended = true }
  }
  t.after(() => { globalThis.Worker = real; globalThis.document = page; globalThis.setTimeout = wait })
  const { sheetOf } = await import(`${source}#${Math.random()}`)
  return { sent, sheetOf }
}

test('a helper draws the redwoods, those far away last, and leaves when no more is asked for', async t => {
  const count = sheets(t)
  const { sent, sheetOf } = await helped(t, (worker, drawing) => worker.onmessage({ data: `sheet of ${drawing.subject.of}` }))
  const all = await Promise.all(['falls', 'far', 'far', 'foot', 'tree'].map(name => draw(sheetOf({ ...size, subject: subjects[name] }))))
  assert.deepEqual(sent.slice(), ['falls', 'foot', 'tree', 'far tree', 'far tree'])
  assert.deepEqual(all.map(({ sheet }) => sheet), ['sheet of falls', 'sheet of far tree', 'sheet of far tree', 'sheet of foot', 'sheet of tree'])
  assert.deepEqual([sent.opened, count.all], [1, 0], 'and the page paints nothing')
  // A slider asks again and again.
  for (let i = 0; i < 5; i++) await draw(sheetOf({ ...size, subject: subjects.falls }))
  assert.deepEqual([sent.opened, sent.closed], [1, undefined], 'the same helper goes on')
  sent.leave()
  assert.deepEqual([sent.closed, sent.ended], [1, undefined], 'it ends itself, because ending it from the page holds the page')
  await draw(sheetOf({ ...size, subject: subjects.falls }))
  assert.equal(sent.opened, 2, 'a later drawing starts it again')
})

test('without its helper the page draws the same sheets itself', async t => {
  const count = sheets(t), warn = console.warn
  console.warn = () => {}
  t.after(() => { console.warn = warn })
  const { sent, sheetOf } = await helped(t, worker => worker.onerror({ message: 'gone' }))
  const all = await Promise.all(['foot', 'far'].map(name => draw(sheetOf({ ...size, subject: subjects[name] }))))
  for (const { sheet, paused } of all) assert.ok(sheet.width === 420 && sheet.height === 1260 && paused > 1)
  assert.ok(count.all > 1000)
  await draw(sheetOf({ ...size, subject: subjects.falls }))
  assert.equal(sent.length, 1, 'nobody asks it again')
})
