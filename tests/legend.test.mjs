import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { leavesAt, momentAt, resting } from './src/ui/titles/timeline'
      export { fitName, places, piecesOf, safeArea, spacedWidth, unitOf } from './src/ui/titles/layout'
      export { firstChoices, holds, readChoices, sizes, tourNames, writeChoices } from './src/ui/titles/choices'
      export { fleeting, SceneTitles } from './src/ui/titles/scene-titles'
      export { spaced } from './src/ui/titles/brushes'
      export { TitlePress } from './src/ui/titles/press'
      export { StreamPicture } from './src/ui/stream-picture'
      export { styleIds } from './src/ui/titles/style-list'
      export { titleStyles } from './src/ui/titles/styles'
      export { centreLines } from './src/ui/lettering/pen'
      export { scriptLines } from './src/ui/lettering/script'
      export { presets } from './src/sim/settings'
      export { tours } from './src/sim/tours'
      export { findApps } from './src/ui/app-directory'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' }, bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('LEGEND is found by what it does', () => {
  for (const words of ['scene names', 'titles', 'captions', 'lower third', 'stream', 'overlay'])
    assert.ok(m.findApps(words).ids.includes('legend'), words)
})

test('a name arrives, rests, leaves by itself and is gone', () => {
  const pace = { enter: 2, leave: 1 }, showing = { from: 1000, hold: 4 }
  const at = now => m.momentAt(showing, pace, now)
  assert.equal(at(999), undefined, 'not before its time')
  assert.deepEqual(at(1000), { age: 0, gone: 0 })
  assert.deepEqual(at(2000), { age: 1, gone: 0 })
  assert.equal(m.resting(at(2999), pace), false)
  assert.equal(m.resting(at(3000), pace), true)
  assert.equal(m.leavesAt(showing, pace), 7000)
  assert.deepEqual(at(7500), { age: 6, gone: .5 })
  assert.equal(at(8000), undefined)
})

test('a name that stays on leaves only when it is told to, and then briskly', () => {
  const pace = { enter: 2, leave: 1.2 }, stays = { from: 0, hold: Infinity }
  assert.deepEqual(m.momentAt(stays, pace, 1e8), { age: 1e5, gone: 0 })
  assert.equal(m.leavesAt(stays, pace), Infinity)
  const cut = { ...stays, cut: 10_000 }
  assert.ok(Math.abs(m.momentAt(cut, pace, 10_225).gone - .5) < 1e-9)
  assert.equal(m.momentAt(cut, pace, 10_450), undefined)
  // In the middle of its entrance it goes from where it was.
  assert.equal(m.momentAt({ ...stays, cut: 500 }, pace, 600).age, .5)
  assert.equal(m.momentAt({ from: 1000, hold: 4, cut: 900 }, pace, 1100), undefined, 'called off before anyone saw it')
  // Told to leave while it is leaving, it does not start again.
  assert.equal(m.leavesAt({ from: 0, hold: 4, cut: 6500 }, pace), 6000)
})

/** The controller with a clock and an app that the test moves by hand. */
function stage(choices = {}, start = {}) {
  const app = { ready: true, scene: 'Golden Hour', tour: undefined, fleeting: false, moving: false, calm: false, ...start }
  let now = 5000
  const titles = new m.SceneTitles({ addController() {} }, () => app, () => now)
  titles.choices = { ...m.firstChoices, on: true, ...choices }
  const wait = seconds => { now += seconds * 1000 }
  const update = (change = {}) => {
    Object.assign(app, change)
    titles.hostUpdated()
  }
  const words = () => titles.picture && [titles.picture.words.scene, titles.picture.words.tour].filter(Boolean).join(' / ')
  return { app, titles, wait, update, words }
}

test('a name shows once its transition has landed, not when it starts', () => {
  const { update, wait, words } = stage()
  update()
  wait(.4)
  assert.equal(words(), undefined, 'the scene stands for a moment first')
  wait(.2)
  assert.equal(words(), 'Golden Hour')
  wait(20)
  assert.equal(words(), undefined)
  update({ moving: true })
  update({ moving: true, scene: 'Red Maple' })
  wait(8)
  update()
  assert.equal(words(), undefined, 'the scene is still on its way')
  update({ moving: false })
  wait(1)
  assert.equal(words(), 'Red Maple')
})

test('a transition sends the name away early', () => {
  const { titles, update, wait, words } = stage()
  update()
  wait(5)
  assert.equal(titles.picture.moment.gone, 0)
  update({ moving: true })
  wait(.2)
  assert.ok(titles.picture.moment.gone > 0)
  wait(.4)
  assert.equal(words(), undefined)
  assert.equal(titles.due, Infinity, 'nothing is left to draw')
})

test('the same scene again is no news, unless names stay on', () => {
  for (const [hold, back] of [[8, undefined], [0, 'Golden Hour']]) {
    const { update, wait, words } = stage({ hold })
    update()
    wait(20)
    assert.equal(words(), back, 'after its time')
    update({ moving: true })
    wait(2)
    assert.equal(words(), undefined)
    update({ moving: false })
    wait(1)
    assert.equal(words(), back, 'after a transition to the same scene')
  }
})

test('a scene that turns out to be loading shows its name only when it is there', () => {
  const { update, wait, words } = stage()
  update()
  wait(20)
  // A cold scene is reported as loading a moment after it was chosen.
  update({ scene: 'First Snow' })
  wait(.2)
  update({ moving: true })
  wait(3)
  assert.equal(words(), undefined)
  update({ moving: false })
  wait(1)
  assert.equal(words(), 'First Snow')
})

test('a name that was cut before anyone could read it comes when its scene is there', () => {
  const { titles, update, wait, words } = stage()
  update()
  wait(20)
  // Opened directly, a slow scene says only now that it is still loading.
  update({ scene: 'First Snow' })
  wait(.7)
  assert.equal(words(), 'First Snow', 'its name has begun')
  update({ moving: true })
  wait(.2)
  assert.ok(titles.picture.moment.gone > 0)
  wait(3)
  update()
  assert.equal(words(), undefined)
  update({ moving: false })
  wait(1)
  assert.equal(words(), 'First Snow')
  // Once it has been read, the same scene is no news.
  wait(5)
  update({ moving: true })
  wait(3)
  update({ moving: false })
  wait(1)
  assert.equal(words(), undefined)
})

/** The next scene, with a transition before it. */
function go({ update, wait }, change, seconds = 1) {
  update({ moving: true })
  wait(1)
  update({ moving: true, ...change })
  wait(.5)
  update({ moving: false })
  wait(seconds)
  update()
}

test('a tour shows its own name once, when its first scene has arrived', () => {
  const show = stage(), { titles, update, wait, words } = show
  update()
  wait(20)
  // A cold first scene is reported as loading only after a moment.
  update({ tour: 'Night Bus' })
  wait(.2)
  update({ moving: true })
  wait(3)
  assert.equal(words(), undefined, 'its first scene is still on its way')
  update({ moving: false, scene: 'Red Maple' })
  wait(1)
  assert.equal(words(), 'Night Bus', 'the tour is the main line, and the only one')
  // The first stop is short. The name of the tour is no less true at the second.
  update({ moving: true })
  wait(1)
  assert.equal(words(), 'Night Bus')
  assert.equal(titles.picture.moment.gone, 0)
  update({ moving: false, scene: 'First Snow' })
  wait(20)
  for (const scene of ['After Midnight', 'Red Maple', 'Red Maple']) {
    go(show, { scene })
    assert.equal(words(), undefined, 'a later stop shows nothing, nor does a loop that starts again')
  }
  titles.showNow()
  assert.equal(words(), 'Night Bus', 'Show now says what is on')
})

test('a tour that never stands still shows its name once', () => {
  assert.deepEqual(m.tours.filter(m.fleeting).map(({ name }) => name), ['Fractal Fever'])
  assert.equal(m.fleeting({ cues: [{ hold: 0 }, { hold: 0, wait: true }] }), false)
  for (const tours of m.tourNames) {
    const { titles, update, wait, words } = stage({ tours })
    update()
    wait(20)
    update({ tour: 'Fractal Fever', fleeting: true, moving: true })
    wait(8)
    // It lands and leaves again with the next picture.
    const seen = []
    for (const scene of ['Glass Harmonica', 'Mycelium Engine', 'Infinite Fold', 'Exit Through Europa', 'Glass Harmonica']) {
      update({ moving: false, scene })
      wait(.016)
      update({ moving: true })
      for (let i = 0; i < 16; i++) {
        wait(.5)
        update()
        if (words() !== seen.at(-1)) seen.push(words())
      }
    }
    assert.deepEqual(seen, ['Fractal Fever', undefined], tours)
    // Nor does it come back for a scene that shows no name.
    titles.silence(true)
    update({ moving: false })
    wait(1)
    assert.equal(words(), undefined)
  }
})

test('the next tour shows its name, and so does a scene after a tour', () => {
  const show = stage(), { update, wait, words } = show
  update()
  go(show, { tour: 'Night Bus', scene: 'Red Maple' })
  assert.equal(words(), 'Night Bus')
  // One tour leads into the next while the old name is still up.
  update({ moving: true, tour: 'Chasing daylight' })
  wait(.1)
  assert.equal(words(), 'Night Bus')
  wait(.5)
  update({ moving: true })
  assert.equal(words(), undefined, 'the old one leaves with its tour')
  update({ moving: false, scene: 'First Snow' })
  wait(1)
  assert.equal(words(), 'Chasing daylight')
  go(show, { tour: undefined, scene: 'After Midnight' })
  assert.equal(words(), 'After Midnight')
  wait(20)
  go(show, { tour: 'Chasing daylight', scene: 'First Snow' })
  assert.equal(words(), 'Chasing daylight', 'played again after something else, it is news again')
  // It ends where it is.
  update({ tour: undefined })
  wait(1)
  update()
  wait(1)
  assert.equal(words(), undefined, 'its last scene is no news')
})

test('the name of a tour that stays on does not come in again at each stop', () => {
  const show = stage({ hold: 0 }), { titles, update, wait, words } = show
  update()
  go(show, { tour: 'Night Bus', scene: 'Red Maple' }, 10)
  assert.equal(words(), 'Night Bus')
  const { stamp } = titles
  for (const scene of ['First Snow', 'After Midnight', 'Red Maple']) {
    update({ moving: true })
    wait(1)
    assert.equal(titles.stamp, stamp, 'it stands still through the transition')
    update({ moving: false, scene })
    wait(5)
    update()
    assert.equal(titles.stamp, stamp, 'and at the stop')
  }
  update({ tour: undefined })
  wait(.6)
  assert.equal(words(), undefined)
  update()
  wait(1)
  assert.equal(words(), 'Red Maple', 'after the tour the scene has its name')
})

test('with Every scene a tour adds its name when it starts and at every stop', () => {
  const { titles, update, wait, words } = stage({ tours: 'Every scene' })
  update()
  wait(20)
  update({ tour: 'Night Bus' })
  wait(1)
  assert.equal(words(), 'Golden Hour / Night Bus', 'the tour is news on the same scene')
  update({ moving: true })
  wait(.5)
  assert.equal(words(), undefined, 'the name of a scene leaves with it')
  update({ moving: false, scene: 'Red Maple' })
  wait(5)
  assert.equal(words(), 'Red Maple / Night Bus')
  update({ tour: undefined })
  assert.equal(words(), 'Red Maple', 'the end of a tour takes its line away')
  assert.equal(titles.picture.moment.age > 4, true, 'without a new entrance')
  wait(20)
  update()
  assert.equal(words(), undefined, 'and is not announced')
})

test('with Every scene a stop with no name does not bring back the name of the tour', () => {
  // The stop before it was read, or it left during its entrance.
  for (const rest of [6, 1.5]) {
    const show = stage({ tours: 'Every scene', silent: ['Red Maple'] }), { update, words } = show
    update()
    go(show, { tour: 'Night Bus', scene: 'First Snow' }, 20)
    go(show, { scene: 'After Midnight' }, rest)
    assert.equal(words(), 'After Midnight / Night Bus')
    go(show, { scene: 'Red Maple' })
    assert.equal(words(), undefined, `after ${rest} s`)
    go(show, { scene: 'After Midnight' })
    assert.equal(words(), 'After Midnight / Night Bus')
  }
})

test('Every scene, chosen on the way to the next stop, waits for that stop', () => {
  const show = stage(), { titles, update, wait, words } = show
  update()
  go(show, { tour: 'Night Bus', scene: 'Red Maple' }, 4)
  update({ moving: true })
  wait(1)
  assert.equal(words(), 'Night Bus')
  titles.choose({ tours: 'Every scene' })
  for (let i = 0; i < 6; i++) {
    assert.ok(!words()?.includes('Red Maple'), 'the scene that leaves gets no name')
    wait(.1)
    update()
  }
  assert.equal(words(), undefined)
  update({ moving: false, scene: 'First Snow' })
  wait(1)
  assert.equal(words(), 'First Snow / Night Bus')
})

test('a scene can go without a name, however names are shown', () => {
  for (const tours of m.tourNames) for (const hold of [8, 0]) {
    const show = stage({ tours, hold, silent: ['Red Maple'] }), { titles, update, wait, words } = show
    update()
    wait(1)
    assert.equal(titles.silent, false)
    go(show, { scene: 'Red Maple' }, 3)
    assert.equal(titles.silent, true)
    assert.equal(words(), undefined, tours)
    // A cut with no transition takes the name before it away.
    go(show, { scene: 'First Snow' })
    assert.equal(words(), 'First Snow')
    update({ scene: 'Red Maple' })
    wait(1)
    update()
    wait(1)
    assert.equal(words(), undefined)
    // Other choices do not bring it back. Show now does, for a while.
    titles.choose({ size: 'Large' })
    assert.equal(words(), undefined)
    titles.showNow()
    wait(4)
    update()
    assert.equal(words(), 'Red Maple')
    wait(20)
    update()
    wait(1)
    assert.equal(words(), undefined, 'it does not stay on here')
    // The tour still says its own name.
    go(show, { tour: 'Night Bus' })
    assert.equal(words(), 'Night Bus')
    go(show, { scene: 'After Midnight' })
    assert.equal(words(), tours === 'Every scene' ? 'After Midnight / Night Bus' : 'Night Bus')
  }
})

test('the switch for a scene works at once and is remembered', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  try {
    const { titles, update, wait, words } = stage()
    update()
    wait(4)
    titles.silence(true)
    titles.silence(true)
    wait(1)
    update()
    wait(1)
    assert.equal(words(), undefined)
    assert.deepEqual(m.readChoices().silent, ['Golden Hour'])
    titles.silence(false)
    wait(.1)
    assert.equal(words(), 'Golden Hour')
    assert.deepEqual(m.readChoices().silent, [])
    // A tour that shows its name is not touched by it.
    update({ tour: 'Night Bus' })
    wait(1)
    titles.silence(true)
    assert.equal(words(), 'Night Bus')
    assert.equal(titles.picture.moment.gone, 0)
  } finally {
    delete globalThis.localStorage
  }
})

test('nothing shows while names are off, and turning them on shows the scene that is there', () => {
  const { titles, update, wait, words } = stage({ on: false })
  update()
  wait(1)
  assert.equal(words(), undefined)
  titles.choose({ on: true })
  wait(.1)
  assert.equal(words(), 'Golden Hour')
  wait(4)
  titles.choose({ on: false })
  wait(1)
  assert.equal(words(), undefined)
  update({ scene: 'Red Maple' })
  wait(1)
  assert.equal(words(), undefined)
})

test('Show now plays the name, also while names are off or a scene is on its way', () => {
  const { titles, update, wait, words } = stage({ on: false, hold: 0 })
  update()
  titles.showNow()
  wait(1)
  assert.equal(words(), 'Golden Hour')
  wait(20)
  assert.equal(words(), undefined, 'it cannot stay on while names are off')
  titles.showNow()
  wait(1)
  titles.choose({ size: 'Large' })
  wait(20)
  assert.equal(words(), undefined, 'nor by a change of size')
  update({ moving: true })
  titles.showNow()
  wait(1)
  assert.equal(words(), undefined)
  update({ moving: false, scene: 'Red Maple' })
  wait(1)
  assert.equal(words(), 'Red Maple')
  // Names go off before it has landed, and the wish goes with them.
  titles.choose({ on: true })
  update({ moving: true })
  wait(1)
  titles.showNow()
  titles.choose({ on: false })
  wait(1)
  update({ moving: false, scene: 'First Snow' })
  wait(1)
  assert.equal(words(), undefined)
})

test('a name that stands still asks for no picture', () => {
  const { titles, update, wait } = stage({ hold: 4 })
  update()
  assert.equal(titles.due, 450)
  assert.equal(titles.stamp, undefined)
  wait(1)
  assert.equal(titles.due, 0)
  const { enter } = m.titleStyles.kingdom
  wait(enter)
  const still = titles.stamp
  wait(1)
  assert.equal(titles.stamp, still)
  assert.ok(titles.due > 1000 && titles.due < 4000)
  wait(4)
  assert.notEqual(titles.stamp, still)
  wait(4)
  assert.equal(titles.stamp, undefined)
  assert.equal(titles.due, Infinity)
})

test('saved choices survive nonsense', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  try {
    assert.deepEqual(m.readChoices(), m.firstChoices)
    assert.equal(m.readChoices().on, false, 'names are off until somebody asks for them')
    const mine = { on: true, style: 'trail', place: 'Top', size: 'Large', hold: 0, tours: 'Every scene', silent: ['Red Maple'] }
    m.writeChoices(mine)
    assert.deepEqual(m.readChoices(), mine)
    const [key] = store.keys()
    for (const text of ['{', 'null', '7', '[]', '"on"', '{"on":"yes","style":"toString","place":"Moon","size":"__proto__","hold":"4","tours":1,"silent":"Red Maple"}', '{"silent":{"length":2}}', '{"silent":[1,null,["Red Maple"]]}']) {
      store.set(key, text)
      assert.deepEqual(m.readChoices(), m.firstChoices, text)
    }
    store.set(key, '{"on":true,"style":"gone","size":"Small"}')
    assert.deepEqual(m.readChoices(), { ...m.firstChoices, on: true, size: 'Small' }, 'what still makes sense is kept')
    // As they were saved before there was a choice for tours, or for one scene.
    store.set(key, '{"on":true,"style":"trail","place":"Top","size":"Large","hold":0}')
    assert.deepEqual(m.readChoices(), { ...mine, tours: 'Only its name', silent: [] })
    store.set(key, '{"silent":["Red Maple",7,"Red Maple","A scene that is gone"]}')
    assert.deepEqual(m.readChoices().silent, ['Red Maple', 'A scene that is gone'])
    globalThis.localStorage = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } }
    assert.deepEqual(m.readChoices(), m.firstChoices)
    m.writeChoices(mine)
  } finally {
    delete globalThis.localStorage
  }
})

test('names break where they are read', () => {
  const rules = { width: 1000, height: 400, size: 100, leading: 1.2, lines: 4 }, em = text => text.length * .6
  const lines = name => m.fitName(name, em, rules).rows.map(({ text }) => text)
  assert.deepEqual(lines('Golden Hour'), ['Golden Hour'])
  assert.deepEqual(lines('Grand Canyon · The Lost Spillway'), ['Grand Canyon', 'The Lost Spillway'])
  assert.deepEqual(lines('Green Screen at the End of the World'), ['Green Screen at the', 'End of the World'])
  assert.equal(m.fitName('Seljalandsfoss', em, { ...rules, width: 200 }).wide, 200, 'a single word shrinks')
})

test('a name of any length is set at once, and ends in dots', () => {
  const rules = { width: 1000, height: 400, size: 100, leading: 1.2, lines: 5 }
  const words = count => Array.from({ length: count }, (_, i) => 'river'.slice(i % 4)).join(' ')
  for (const name of [words(40), words(10_000), 'n'.repeat(100_000), '🌊'.repeat(5000)]) {
    let measured = 0
    const { rows } = m.fitName(name, text => { measured += 1; return text.length * .6 }, rules)
    assert.ok(measured < 4000, `${measured} measures`)
    const all = rows.map(({ text }) => text).join(' ')
    assert.ok(all.length < 250 && all.isWellFormed())
    assert.ok(all.endsWith('…'))
  }
  // Each style asks for its own letters. All of them together take a moment.
  const start = performance.now()
  for (const id of m.styleIds) m.titleStyles[id].compose({ scene: words(60), tour: words(5000) }, { frame: { width: 1280, height: 720 }, place: 'Top', scale: 1 }, text => text.length * .6)
  assert.ok(performance.now() - start < 1500, `${performance.now() - start} ms`)
})

test('spaced letters do not break scripts that join them', () => {
  for (const [text, pieces] of [['Red π 7', 7], ['Žižkov', 6], ['Žižkov'.normalize('NFD'), 6], ['春の雪', 3], ['شلال الليل', 1], ['रात की बारिश', 1], ['נהר', 1], ['ẍ̣ y', 1], ['🏳️‍🌈 day', 1], ['🇨🇭', 1]]) {
    const written = [], paper = { font: '', measureText: text => ({ width: 10 * text.length }) }
    m.spaced(paper, text, 0, 0, { family: 'serif', weight: 400 }, 20, .5, (letter, x) => written.push([letter, x]))
    assert.equal(written.length, pieces, text)
    assert.equal(written.map(([letter]) => letter).join(''), text.normalize('NFC'))
    // What was measured is what is drawn.
    const [last, x] = written.at(-1)
    assert.ok(Math.abs(m.spacedWidth(text, {}, .5, text => text.length / 2) * 20 - (x + 10 * last.length)) < 1e-6, text)
  }
})

/** Just enough of a page to paint without one. It counts what is painted. */
function fakePage() {
  let painted = 0
  const light = { addColorStop() {} }
  const paper = new Proxy({}, {
    get: (own, key) => own[key] ?? (key === 'measureText' ? text => ({ width: 55 * text.length, actualBoundingBoxAscent: 70 })
      : key === 'getImageData' ? (_x, _y, width, height) => ({ data: new Uint8ClampedArray(4 * width * height) })
        : key.startsWith('create') ? () => light
          : () => { if (/^(fill|stroke|draw)/.test(key)) painted++ }),
    set: (own, key, value) => { own[key] = value; return true },
  })
  const canvases = []
  globalThis.document = { createElement: () => {
    const canvas = { width: 300, height: 150, getContext: () => paper }
    canvases.push(canvas)
    return canvas
  } }
  globalThis.Path2D = function () { return paper }
  return { paper, canvases, count: () => painted, close: () => { delete globalThis.document; delete globalThis.Path2D } }
}

test('a window too low for letters gets none, and nothing breaks', () => {
  const page = fakePage()
  try {
    for (const style of m.styleIds) for (const [width, height, some] of [[900, 100, false], [900, 140, false], [20, 700, false], [900, 230, true], [900, 700, true]]) {
      const before = page.count()
      new m.TitlePress().paint(page.paper, { words: { scene: 'Golden Hour', tour: 'Night Bus' }, look: { style, size: 'Medium' }, moment: { age: 9, gone: 0 }, calm: false }, { width, height, top: 76, bottom: 88 })
      assert.equal(page.count() > before, some, `${style} at ${width} x ${height}`)
    }
  } finally { page.close() }
})

test('a stream keeps a second picture only while a name is over it', () => {
  const page = fakePage()
  let now = 1000
  const { now: real } = performance
  performance.now = () => now
  try {
    const picture = new m.StreamPicture(), [, clean] = page.canvases, layer = { stamp: undefined, paint() {} }
    picture.layer = layer
    const size = () => [clean.width, clean.height], draw = () => { now += 100; picture.draw({}, { width: 1280, height: 720 }) }
    assert.deepEqual(size(), [0, 0])
    draw()
    assert.deepEqual(size(), [0, 0])
    layer.stamp = 1
    draw()
    assert.deepEqual(size(), [1280, 720])
    layer.stamp = undefined
    draw()
    assert.deepEqual(size(), [0, 0], 'gone from a running scene')
    // Over a paused scene it comes and goes without a new picture of the scene.
    for (const [stamp, kept] of [[2, [1280, 720]], [undefined, [0, 0]], [3, [1280, 720]]]) {
      layer.stamp = stamp
      now += 1000
      picture.hold()
      assert.deepEqual(size(), kept)
    }
  } finally {
    performance.now = real
    page.close()
  }
})

const scenes = m.presets.map(({ name }) => name), tours = m.tours.map(({ name }) => name)
const longest = (names, count) => [...names].sort((a, b) => b.length - a.length).slice(0, count)

test('the two alphabets can write every scene and tour', () => {
  for (const name of [...scenes, ...tours]) {
    assert.ok(m.scriptLines(name), name)
    assert.ok(m.centreLines(name), name)
  }
})

test('every name fits in every style, inside the safe edges and large enough to read', () => {
  // A narrow and a wide face, for the fonts that a computer may have instead.
  const rulers = [.46, .74].map(em => text => [...text].length * em)
  const frames = [
    { width: 1280, height: 720, least: 20 },
    { width: 390, height: 844, top: 62, bottom: 74, least: 11 },
  ]
  const check = (id, words, frame, place, scale, ruler) => {
    const style = m.titleStyles[id], { box, lines, size } = style.compose(words, { frame, place: place ?? style.home, scale }, ruler)
    const area = m.safeArea(frame), where = `${id} · ${words.scene} · ${place} · ${scale} · ${frame.width}`
    assert.ok(box.x >= area.x - 1 && box.y >= area.y - 1, `${where} starts inside`)
    assert.ok(box.x + box.width <= area.x + area.width + 1 && box.y + box.height <= area.y + area.height + 1, `${where} ends inside`)
    assert.ok(size >= frame.least * Math.min(1, scale), `${where} is ${size} px`)
    const letters = text => text.toUpperCase().replace(/[\s·•]/g, '')
    assert.equal(letters(lines.join('')), letters(words.scene), `${where} is complete`)
  }
  const [tour] = longest(tours, 1), hard = [...longest(scenes, 5), 'Seljalandsfoss', 'Brïn Éo']
  // Long names, long words and every accent, and tours, which can stand alone.
  const some = new Set([...longest(tours, 8), ...longest(scenes, 40), ...scenes.filter(name => /[^ -~·’–]|\S{11}/.test(name)), 'Brïn Éo'])
  for (const id of m.styleIds) for (const frame of frames) for (const ruler of rulers) {
    for (const scene of some) check(id, { scene, tour }, frame, undefined, 1, ruler)
    for (const scene of hard) for (const place of m.places) for (const scale of Object.values(m.sizes)) {
      check(id, { scene, tour }, frame, place, scale, ruler)
      check(id, { scene }, frame, place, scale, ruler)
    }
  }
})

test('styles have their own names, places and pace', () => {
  const styles = m.styleIds.map(id => m.titleStyles[id])
  assert.equal(new Set(styles.map(({ name }) => name)).size, m.styleIds.length)
  for (const { name, note, home, enter, leave } of styles) {
    assert.ok(m.places.includes(home), name)
    assert.ok(note.length < 70, name)
    assert.ok(enter > 0 && enter < 4 && leave > 0 && leave < 2, name)
  }
})
