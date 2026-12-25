import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'instruments/scripture/scripture-design', 'instruments/scripture/scripture', 'instruments/scripture/scripture-delay', 'instruments/recording-shelf',
      'settings/settings', 'scenes/sharing/config', 'modulation/modulation', 'sound/mixer/strip-catalog',
    ].map(name => `export * from './src/simulation/${name}'`).join('\n') + "\nexport * from './src/interface/instruments/scripture/scripture-code'",
  },
  platform: 'node', format: 'esm', bundle: true, write: false, minify: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.scripture.defaults)

test('SCRIPTURE starts muted in old scenes and recipes preserve selection and level', () => {
  const legacy = { ...m.defaults }
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key), key)
    assert.deepEqual(m.controls[key], m.scripture.controls[key])
  }
  assert.equal(m.validateSettings(legacy).audioScripture, 0)
  const strips = m.mixerBuses.filter(bus => bus.sources.includes('audioScripture'))
  assert.deepEqual(strips.map(bus => bus.id), ['Scripture'])
  const local = keys.filter(key => !['audioScripture', 'audioScriptureCut', 'audioScriptureCollection',
    'audioScriptureMode', 'audioScriptureLead', 'audioScriptureCue'].includes(key))
  for (const { name, patch } of m.scripturePresets) {
    assert.deepEqual(Object.keys(patch).sort(), local.sort(), name)
    const scene = { ...m.defaults, ...patch, audioScripture: 52, audioScriptureCut: 23,
      audioScriptureCollection: 4, routes: { audioScripture: 8, audioScriptureWidth: 2 } }
    assert.deepEqual(m.validateSettings(scene), scene)
  }
})

test('The skip-letter display and voice clock cover every recorded word once', () => {
  let count = 0
  for (const [i, cut] of m.scriptureCuts.entries()) {
    const plate = m.phrasePlate(i)
    const {text, starts, lines, paths, words, chapter, verse, subject} = plate
    assert.equal(m.phrasePlate(i), plate)
    assert.equal(chapter + ':' + verse, cut.verse)
    assert.ok(subject.length && subject.every(n => words[n]))
    assert.equal(text, words.join(' '))
    assert.equal(lines.length, m.rows)
    assert.ok(lines.every(line => line.length === m.columns))
    const cells = new Set()
    let last
    for (const [n, path] of paths.entries()) {
      assert.equal(path.map(({char}) => char).join(''), words[n].toUpperCase().replace(/[^A-Z]/g, ''))
      for (const {row, column, char} of path) {
        const cell = row * m.columns + column
        if (last !== undefined) assert.equal(cell, (last + m.skip) % (m.rows * m.columns))
        assert.equal(lines[row][column], char)
        assert.ok(!cells.has(cell))
        cells.add(cell)
        last = cell
      }
    }
    assert.equal(starts.length, words.length)
    assert.equal(m.spokenWord(plate), -1)
    starts.forEach((t, n) => {
      assert.ok(t >= 0 && t < cut.seconds)
      assert.equal(m.spokenWord(plate, t), n)
      assert.equal(m.spokenWord(plate, t - .001), n - 1)
    })
    count += words.length
  }
  assert.equal(count, 505)
})

test('All recordings are addressable and each collection skips its current phrase', async () => {
  const { scriptureCuts: cuts, scripturePool: pool, nextPhrase } = m
  assert.equal(cuts[0].file, 'sweet-wine')
  assert.equal(new Set(cuts.map(cut => cut.file)).size, 44)
  assert.equal(cuts[24].file, 'god-said')
  const passages = pool(m.defaults.audioScriptureCollection)
  assert.equal(passages.length, 24)
  assert.ok(passages.includes(0))
  assert.ok(!passages.includes(cuts.findIndex(x => x.file === 'light')))
  for (const i of passages) assert.ok(cuts[i].seconds >= 4 && cuts[i].seconds <= 6)
  const all = pool(0)
  assert.deepEqual([1, 2, 3].flatMap(id => pool(id)).sort((a,b) => a-b), all)
  for (const [index, cut] of cuts.entries()) {
    assert.match(cut.verse, /^\d+:\d+$/)
    assert.deepEqual(pool(4,index), [index])
    const size = (await stat(`public/audio/scripture/${cut.file}.mp3`)).size
    assert.ok(Math.abs(size / 12000 - cut.seconds) < .1)
  }
  for (const [collection, label] of m.scriptureCollections.entries()) {
    const list = pool(collection, 4)
    const seen = new Set()
    let p = { cut: list[0], seed: 100 }
    for (let n = 0; n < 100000; n++) {
      const next = nextPhrase(list, p)
      if (list.length > 1) assert.notEqual(next.cut, p.cut, label)
      seen.add(next.cut)
      assert.ok(next.scatter >= -1 && next.scatter <= 1)
      assert.ok(next.swing >= -1 && next.swing <= 1)
      p = next
    }
    assert.deepEqual(seen, new Set(list), label)
  }
})

test('Timing, positioning and bloom stay bounded across the complete dial ranges', () => {
  const s = { ...m.scripture.defaults, audioScriptureGap: 10, audioScriptureJitter: 50 }
  assert.deepEqual([-1,0,1].map(n => m.phraseGap(s,n)), [5,10,15])
  s.audioScriptureSpread = 100
  for (let axis = -100; axis <= 100; axis++) {
    s.audioScripturePan = axis
    assert.equal(m.phrasePan(s,0), axis/100)
    for (const sign of [-1,1]) assert.ok(Math.abs(m.phrasePan(s,sign)) <= 1)
  }
  for (const voice of [s, { ...s, audioScriptureAttack: 0, audioScriptureDuck: 100 },
    { ...s, audioScriptureAttack: 1500, audioScriptureDuck: 0 }]) {
    const shape = m.bloomShape(voice)
    assert.equal(m.bloomAt(shape,-1), shape.floor)
    assert.equal(m.bloomAt(shape,shape.attack), 1)
    assert.equal(m.bloomAt(shape,shape.hold), 1)
    assert.ok(Math.abs(m.bloomAt(shape,shape.hold + shape.release / 2) - .5) < 1e-7)
    assert.equal(m.bloomAt(shape,shape.hold + shape.release + .001), 0)
  }
})

test('Two scene decks share pending reads, abort the last release and retain only two cuts', async t => {
  const calls = []
  const original = { document: globalThis.document, OfflineAudioContext: globalThis.OfflineAudioContext }
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  globalThis.document = { getElementById: () => null }
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() { return {} }
  }
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    calls.push({ url, signal })
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) }
  })
  const shelf = m.recordingShelf('scripture', m.scriptureCuts, 44100)
  const a = shelf.borrow(0), b = shelf.borrow(0)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'audio/scripture/sweet-wine.mp3')
  a.release()
  assert.equal(calls[0].signal.aborted, false)
  b.release()
  assert.equal(calls[0].signal.aborted, true)
  await assert.rejects(b.ready, { name: 'AbortError' })
  for (const n of [0,1,0,2,0,1]) {
    const read = shelf.borrow(n)
    await read.ready
    read.release()
  }
  assert.equal(calls.length, 5)
  shelf.clear()
  await shelf.borrow(1).ready
  assert.equal(calls.length, 6)
})
