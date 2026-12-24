import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { leavesAt, momentAt, resting } from './src/ui/titles/timeline'
      export { fitName, places, safeArea, unitOf } from './src/ui/titles/layout'
      export { firstChoices, holds, readChoices, sizes, writeChoices } from './src/ui/titles/choices'
      export { SceneTitles } from './src/ui/titles/scene-titles'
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
  const app = { ready: true, scene: 'Golden Hour', tour: undefined, moving: false, calm: false, ...start }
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

test('a tour adds its name when it starts and at every stop', () => {
  const { titles, update, wait, words } = stage()
  update()
  wait(20)
  update({ tour: 'Night Bus' })
  wait(1)
  assert.equal(words(), 'Golden Hour / Night Bus', 'the tour is news on the same scene')
  wait(20)
  update({ moving: true })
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
  update({ moving: true })
  titles.showNow()
  wait(1)
  assert.equal(words(), undefined)
  update({ moving: false, scene: 'Red Maple' })
  wait(1)
  assert.equal(words(), 'Red Maple')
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
    const mine = { on: true, style: 'trail', place: 'Top', size: 'Large', hold: 0 }
    m.writeChoices(mine)
    assert.deepEqual(m.readChoices(), mine)
    const [key] = store.keys()
    for (const text of ['{', 'null', '7', '[]', '"on"', '{"on":"yes","style":"toString","place":"Moon","size":"__proto__","hold":"4"}']) {
      store.set(key, text)
      assert.deepEqual(m.readChoices(), m.firstChoices, text)
    }
    store.set(key, '{"on":true,"style":"gone","size":"Small"}')
    assert.deepEqual(m.readChoices(), { ...m.firstChoices, on: true, size: 'Small' }, 'what still makes sense is kept')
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
  // Long names, long words and every accent.
  const some = new Set([...longest(scenes, 40), ...scenes.filter(name => /[^ -~·’–]|\S{11}/.test(name)), 'Brïn Éo'])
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
