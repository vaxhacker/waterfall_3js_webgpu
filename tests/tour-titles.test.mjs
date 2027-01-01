import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/tour-intro'
      export { addTours, compactTour, parseTour, readTourEntry, renameTour, sameStops, sameTour, saveFollow, saveTour, tourEntry, TourPlayer, tours, tourShelf, withFollow, withIntro } from './packages/waterfall-core/src/sim/tours'
      export { packText, readDocument, tourText } from './packages/waterfall-core/src/sim/shared-document'
      export { readTour, tourURL } from './packages/waterfall-core/src/sim/share'
      export { presets } from './packages/waterfall-core/src/sim/settings'
      export { tourFlashes } from './packages/waterfall-core/src/sim/flashes'
      export { fitName, piecesOf, safeArea, spacedWidth } from './packages/waterfall-core/src/ui/titles/layout'
      export { leavesAt, momentAt, resting } from './packages/waterfall-core/src/ui/titles/timeline'
      export { TourTitles } from './packages/waterfall-core/src/ui/titles/tour-titles'
      export { spaced } from './packages/waterfall-core/src/ui/titles/brushes'
      export { TitlePress } from './packages/waterfall-core/src/ui/titles/press'
      export { titleStyles } from './packages/waterfall-core/src/ui/titles/styles'
      export { StreamPicture } from './packages/waterfall-core/src/ui/stream-picture'
      export { centreLines } from './packages/waterfall-core/src/ui/lettering/pen'
      export { scriptLines } from './packages/waterfall-core/src/ui/lettering/script'
      export { appDirectory, findApps, savedApps } from './packages/waterfall-core/src/ui/app-directory'
      export { agentTools, runTool } from './packages/waterfall-core/src/webmcp/tools'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' }, bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const intro = { text: 'Night Bus', style: 'motel', place: 'Top', size: 'Large', hold: 4 }
const scenes = m.presets.map(({ name }) => name)
const plain = { name: 'Night bus home', loop: true, cues: scenes.slice(0, 3).map(scene => ({ scene, hold: 6, mode: 'Fade', out: 1, in: 1 })) }
const titled = m.withIntro(plain, intro)
const site = 'https://example.com/'
const byLink = async tour => m.readTour(new URL(await m.tourURL(tour, site)).hash)

test('a title is saved with its tour and travels in links, files and packs', async () => {
  const ways = {
    shelf: tour => m.tourShelf(m.saveTour(null, tour)).tours[0],
    file: tour => m.readDocument(m.tourText(tour, 'file')).tours[0],
    gist: tour => m.readDocument(m.tourText(tour)).tours[0],
    pack: tour => m.readDocument(m.packText({ tours: [plain, tour], favorites: [] })).tours[1],
    link: byLink,
    json: tour => m.parseTour(JSON.stringify(tour)),
    'added pack': tour => m.tourShelf(m.addTours(null, [tour]).text).tours[0],
  }
  const [builtIn] = m.tours, copy = { ...m.withIntro(builtIn, intro), name: 'My copy' }
  for (const [way, there] of Object.entries(ways)) for (const tour of [titled, copy, m.withIntro(copy, { ...intro, text: 'Mine' }), { ...titled, loop: false, after: {} }]) {
    const read = await there(tour)
    assert.deepEqual(read.intro, tour.intro, way)
    assert.ok(m.sameTour(read, tour), way)
  }
  // A built-in tour keeps its short link, and one with a title gets a full one.
  assert.match(await m.tourURL(builtIn, site), /#t=/)
  assert.match(await m.tourURL(m.withIntro(builtIn, intro), site), /#tour=/)
  assert.deepEqual((await byLink(m.withIntro(builtIn, intro))).intro, intro)
})

test('the lead-in follows the tour name in files, shared links and numbered copies', async () => {
  const on = m.withIntro(plain, m.tourTitle(plain.name, intro))
  const renamed = m.renameTour(on, 'After  rain')
  assert.deepEqual(renamed.intro, { ...intro, text: 'After rain' })
  assert.deepEqual((await byLink(renamed)).intro, renamed.intro)
  assert.deepEqual(m.parseTour(JSON.stringify(renamed)), renamed)
  assert.equal(m.renameTour(plain, 'Untitled').intro, undefined)
  assert.equal(m.renameTour(on, 'a'.repeat(100)).intro.text.length, m.maxIntro)
  const { added, text } = m.addTours(m.saveTour(null, plain), [on])
  assert.equal(added[0].name, 'Night bus home (2)')
  assert.equal(added[0].intro.text, added[0].name)
  assert.deepEqual(m.addTours(text, [on]).added, [])
  assert.equal(m.addTours(text, [titled]).added[0].intro.text, intro.text, 'preserve older custom titles')
})

test('another title makes an edited tour, but still the same one in the list', () => {
  const other = m.withIntro(titled, { ...intro, hold: 15 })
  assert.ok(!m.sameTour(titled, other) && !m.sameTour(titled, plain) && !m.sameTour(plain, titled))
  assert.ok(m.sameStops(titled, other) && m.sameStops(plain, m.withFollow(titled, { loop: false, after: {} })))
  assert.ok(!m.sameStops(titled, { ...other, cues: other.cues.slice(1) }))
  assert.ok(m.sameTour(titled, m.withIntro(titled, { ...intro, text: ' Night  Bus ' })), 'a space at the end is no edit')
  assert.ok(m.sameTour(plain, m.withIntro(plain, { ...intro, text: ' ' })), 'nor is a title without words')
  // In a pack it counts as another tour, as with another follow action.
  const mine = m.saveTour(null, titled)
  assert.deepEqual(m.addTours(mine, [titled]).added, [])
  assert.deepEqual(m.addTours(mine, [other]).added.map(({ name }) => name), ['Night bus home (2)'])
  // The follow action changes in its place and leaves the title alone.
  assert.deepEqual(m.tourShelf(m.saveFollow(mine, { ...titled, loop: false })).tours[0], { ...titled, loop: false })
})

test('a tour without a title is saved and sent as before', async () => {
  const text = JSON.stringify(plain)
  assert.equal(m.saveTour(null, plain), `[${text}]`)
  assert.equal(JSON.stringify(m.parseTour(text)), text)
  assert.equal(JSON.stringify(m.withIntro(titled, undefined)), text)
  assert.equal(m.tourText(plain, 'file'), JSON.stringify(plain, null, 2))
  const hash = new URL(await m.tourURL(plain, site)).hash
  assert.deepEqual(await m.readTour(`#tour=1.${deflateSync(text).toString('base64url')}`), plain)
  assert.ok(!('intro' in await m.readTour(hash)))
  // Older texts named a title and a maker for the whole document. That is no title of the tour.
  const { title, by, tours: [old] } = m.readDocument(JSON.stringify({ title: 'For you', by: 'Someone', ...plain }))
  assert.deepEqual([title, by, 'intro' in old], ['For you', 'Someone', false])
})

test('a title from a stranger or another version opens with what makes sense', () => {
  const read = value => m.parseTour(JSON.stringify({ ...plain, intro: value })).intro
  const usual = { ...m.plainLook, text: 'Hello' }
  assert.deepEqual(read({ text: 'Hello' }), usual)
  assert.deepEqual(read({ text: 'Hello', style: 'toString', place: 'Moon', size: '__proto__', hold: 0 }), usual)
  assert.deepEqual(read({ text: 'Hello', style: 3, place: null, size: {}, hold: '8' }), usual)
  assert.deepEqual(read({ text: 'Hello', style: 'hologram', size: 'Small', voice: 'loud' }), { ...usual, size: 'Small' }, 'a style of a later version')
  for (const none of [undefined, null, 7, 'Hello', true, [], ['Hello'], {}, { text: 7 }, { text: '' }, { text: ' \n\u202e ' }, { text: { length: 3 } }]) {
    assert.equal(read(none), undefined, JSON.stringify(none))
    assert.equal(JSON.stringify(m.parseTour(JSON.stringify({ ...plain, intro: none }))), JSON.stringify(plain))
  }
  assert.equal(read({ text: ' a\u202Eb\u0000c\n\nd\u2066 ' }).text, 'a b c d')
  assert.equal(read({ text: '<img src=x onerror=alert(1)>' }).text, '<img src=x onerror=alert(1)>', 'only ever drawn')
  assert.equal(read({ text: 'n'.repeat(1e6) }).text.length, m.maxIntro)
  assert.ok(read({ text: '🌊'.repeat(1e4) }).text.isWellFormed())
  assert.ok(read({ text: 'a' + '\u0301'.repeat(5000) }).text.length <= 3)
})

/** The controller with a clock and an app that the test moves by hand. */
function stage(start = {}) {
  const app = { ready: true, start: undefined, intro: undefined, moving: false, paused: false, calm: false, ...start }
  let now = 5000
  const titles = new m.TourTitles({ addController() {} }, () => app, () => now)
  const wait = seconds => { now += seconds * 1000 }
  const update = (change = {}) => {
    Object.assign(app, change)
    titles.hostUpdated()
  }
  const text = () => titles.picture?.intro.text
  /** Another scene of the tour, or the first of the next, with a transition before it. */
  const go = (change, seconds = 1) => {
    update({ moving: true, ...change })
    wait(1.5)
    update({ moving: false })
    wait(seconds)
    update()
  }
  return { app, titles, wait, update, text, go }
}
const tour = (text, more) => ({ start: {}, intro: text && { ...m.plainLook, text, ...more } })

test('a tour shows its title once, when its first scene has arrived', () => {
  const { titles, wait, update, text, go } = stage()
  update()
  wait(20)
  assert.equal(text(), undefined, 'a scene by itself has none')
  update({ ...tour('Night Bus'), moving: true })
  wait(3)
  update()
  assert.equal(text(), undefined, 'its first scene is still on its way')
  update({ moving: false })
  wait(1)
  assert.equal(text(), 'Night Bus')
  // The first stop is short. The title is no less true at the second.
  update({ moving: true })
  wait(1)
  update()
  assert.equal(titles.picture.moment.gone, 0)
  update({ moving: false })
  wait(20)
  for (let i = 0; i < 4; i++) {
    go({})
    assert.equal(text(), undefined, 'a later stop shows nothing, nor does a new lap')
  }
})

test('a tour without a title shows nothing', () => {
  const { titles, wait, text, go } = stage()
  go(tour(undefined))
  assert.equal(text(), undefined)
  assert.equal(titles.due, Infinity)
  go(tour('Night Bus'))
  assert.equal(text(), 'Night Bus')
  go(tour(undefined), 0)
  wait(1)
  assert.equal(text(), undefined, 'and takes away the title before it')
})

test('a tour that follows shows its own title, and the one before leaves', () => {
  const { titles, wait, update, text, go } = stage()
  go(tour('Night Bus'))
  assert.equal(text(), 'Night Bus')
  update({ moving: true, ...tour('Chasing Daylight') })
  wait(.1)
  assert.equal(text(), 'Night Bus')
  assert.ok(titles.picture.moment.gone > 0)
  wait(.5)
  update()
  assert.equal(text(), undefined)
  assert.equal(titles.due, Infinity, 'nothing is left to draw')
  update({ moving: false })
  wait(1)
  assert.equal(text(), 'Chasing Daylight')
  wait(20)
  go(tour('Chasing Daylight'))
  assert.equal(text(), 'Chasing Daylight', 'played again, it starts again')
  update({ start: undefined, intro: undefined })
  wait(1)
  assert.equal(text(), undefined, 'a tour that ends takes its title with it')
})

test('a tour that never stands still shows its title, and once', () => {
  const { wait, update, text } = stage(), seen = []
  update({ ...tour('Fractal Fever'), moving: true })
  wait(8)
  // It lands and leaves again with the next picture.
  for (let stop = 0; stop < 9; stop++) {
    update({ moving: false })
    wait(.016)
    update({ moving: true })
    for (let i = 0; i < 16; i++) {
      wait(.5)
      update()
      if (text() !== seen.at(-1)) seen.push(text())
    }
  }
  assert.deepEqual(seen, ['Fractal Fever', undefined])
})

test('a first scene that turns out to be loading keeps the title waiting', () => {
  const { wait, update, text } = stage()
  update(tour('Night Bus'))
  wait(.2)
  // Opened from a link, a cold scene says only now that it is loading.
  update({ moving: true })
  wait(3)
  update()
  assert.equal(text(), undefined)
  update({ moving: false })
  wait(.1)
  assert.equal(text(), 'Night Bus')
  wait(20)
  update()
  assert.equal(text(), undefined)
})

test('a tour that is set to its beginning while it is paused keeps its title until it runs', () => {
  const { wait, update, text } = stage({ paused: true, ...tour('Night Bus') })
  update()
  wait(9)
  update()
  assert.equal(text(), undefined)
  update({ paused: false })
  wait(1)
  assert.equal(text(), 'Night Bus')
  // Paused in the middle, it stays for its time and does not come again.
  update({ paused: true })
  assert.equal(text(), 'Night Bus')
  wait(30)
  update({ paused: false })
  wait(1)
  assert.equal(text(), undefined)
})

test('Show now plays any title at once, and leaves the one of the tour alone', () => {
  const { titles, wait, update, text, go } = stage()
  update()
  titles.show({ ...m.plainLook, text: 'A draft' })
  wait(1)
  update()
  assert.equal(text(), 'A draft')
  go(tour('Night Bus'))
  assert.equal(text(), 'Night Bus')
  titles.show({ ...m.plainLook, text: 'A draft', hold: 4 })
  go({}, 2)
  assert.equal(text(), 'A draft')
  wait(20)
  update()
  assert.equal(text(), undefined)
})

test('a title rests for its time and asks for no picture while it stands still', () => {
  for (const hold of m.holds) for (const style of m.styleIds) {
    const { titles, wait, update } = stage(), { enter, leave } = m.titleStyles[style]
    update(tour('Night Bus', { hold, style }))
    assert.equal(titles.due, 450)
    assert.equal(titles.stamp, undefined)
    wait(.45)
    assert.equal(titles.due, 0)
    wait(enter + .01)
    const still = titles.stamp
    wait(hold - .1)
    assert.equal(titles.stamp, still)
    assert.ok(titles.due > 0 && titles.due < 200)
    wait(.2)
    assert.notEqual(titles.stamp, still)
    wait(leave)
    assert.deepEqual([titles.stamp, titles.due], [undefined, Infinity], 'none stays up for a whole tour')
  }
})

test('only a tour that starts at its beginning has a title to show', () => {
  const player = new m.TourPlayer(titled), first = player.start
  assert.ok(first)
  player.enter({ mode: 'Fade', hold: 0, out: 1, in: 1 })
  assert.ok(player.start && player.start !== first)
  const { start } = player
  for (let i = 0; i < 400; i++) if (player.tick(.1) !== undefined && player.elapsed > 8) player.advance()
  assert.equal(player.start, start, 'not at a stop, nor on another lap')
  player.follow = { tour: plain, exit: { mode: 'Fade', hold: 0, out: 1, in: 1 } }
  for (let i = 0; i < 400 && player.tour !== plain; i++) if (player.tick(.1) !== undefined && player.elapsed > 8) player.advance()
  assert.equal(player.tour, plain)
  assert.notEqual(player.start, start)
})

test('a title arrives, rests, leaves by itself and is gone', () => {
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

test('LEGEND is no app any more, and what was kept for it opens nothing', async () => {
  assert.ok(!('legend' in m.appDirectory))
  assert.deepEqual([...m.savedApps('["legend","lfo"]')], ['lfo'])
  for (const words of ['title', 'intro text', 'lead-in', 'lead in text']) assert.ok(m.findApps(words).ids.includes('timeline'), words)
  const host = { apps: new Set(), setApp() { assert.fail('nothing opens') } }, use = (name, args) => m.runTool(m.agentTools.find(tool => tool.name === name), host, args)
  assert.match((await use('set_app', { id: 'legend', open: true })).error, /no app/)
  assert.ok(!JSON.stringify(await use('find_apps', { query: 'legend' })).includes('"legend"'))
})

test('names break where they are read', () => {
  const rules = { width: 1000, height: 400, size: 100, leading: 1.2, lines: 4 }, em = text => text.length * .6
  const lines = name => m.fitName(name, em, rules).rows.map(({ text }) => text)
  assert.deepEqual(lines('Golden Hour'), ['Golden Hour'])
  assert.deepEqual(lines('Grand Canyon · The Lost Spillway'), ['Grand Canyon', 'The Lost Spillway'])
  assert.deepEqual(lines('Green Screen at the End of the World'), ['Green Screen at the', 'End of the World'])
  assert.equal(m.fitName('Seljalandsfoss', em, { ...rules, width: 200 }).wide, 200, 'a single word shrinks')
})

test('lines of a Hebrew or Arabic title run from the right, with their full stop at the end', () => {
  const rules = { width: 1000, height: 400, size: 100, leading: 1.2, lines: 4 }, em = text => text.length * .4
  const rows = name => m.fitName(name, em, rules).rows.map(({ text }) => text), right = text => `\u2067${text}\u2069`
  for (const text of ['חג שמח!', 'عيد ميلاد مجيد.', '"שלום" 2026?', '🎄 חג שמח, Mom!']) assert.deepEqual(rows(text), [right(text)])
  assert.deepEqual(rows('גרנד קניון · The Lost Spillway'), [right('גרנד קניון'), 'The Lost Spillway'])
  // A canvas already writes these the right way round.
  for (const text of ['Merry Christmas, Mom!', 'Shalom שלום!', '春の雪!', '2026!', '۲۰۲۶ Happy New Year!']) assert.deepEqual(rows(text), [text])
  // The signs take no room.
  assert.equal(m.fitName('חג שמח!', em, rules).wide, em('חג שמח!') * 100)
})

test('a title of any length is set at once, and ends in dots', () => {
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
  for (const id of m.styleIds) m.titleStyles[id].compose(words(5000), { frame: { width: 1280, height: 720 }, place: 'Top', scale: 1 }, text => text.length * .6)
  assert.ok(performance.now() - start < 1500, `${performance.now() - start} ms`)
})

test('spaced letters do not break scripts that join them', () => {
  for (const [text, pieces] of [['Red π 7', 7], ['Žižkov', 6], ['Žižkov'.normalize('NFD'), 6], ['春の雪', 3], ['شلال الليل', 1], ['रात की बारिश', 1], ['נהר', 1], ['ẍ̣ y', 1], ['🏳️‍🌈 day', 1], ['🇨🇭', 1], ['Up \u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}!', 1]]) {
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

test('letters that the pixel styles set in type are all there', () => {
  // Letters are blocks as wide as their advance: a full em for these scripts, and less for others.
  const em = text => [...text].reduce((sum, sign) => sum + (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}☂]/u.test(sign) ? 1 : .6), 0)
  const inks = ['#f3f5ee', '#ffe93c'], sheets = []
  globalThis.document = { createElement() {
    const canvas = { width: 0, height: 0, ink: 0 }, clips = [Infinity]
    let edge = Infinity, letters
    const own = {
      save: () => { clips.push(clips.at(-1)) }, restore: () => { clips.pop() },
      rect: (x, _y, width) => { edge = x + width }, clip: () => { clips[clips.length - 1] = Math.min(clips.at(-1), edge) },
      fillText: (text, x) => { letters = [x, x + em(text) * Number(/([\d.]+)px/.exec(own.font)[1])] },
      getImageData(_x, _y, width, height) {
        const data = new Uint8Array(4 * width * height)
        if (letters) for (let y = 8; y < height - 8; y++) for (let x = Math.ceil(letters[0]); x < Math.min(width, letters[1]); x++) data[4 * (y * width + x) + 3] = 255
        return { data }
      },
      fillRect(x, _y, width) { if (inks.includes(own.fillStyle)) canvas.ink = Math.max(canvas.ink, Math.min(x + width, clips.at(-1), canvas.width)) },
    }
    const paper = new Proxy(own, { get: (_, key) => own[key] ?? (() => ({ addColorStop() {} })) })
    canvas.getContext = () => paper
    sheets.push(canvas)
    return canvas
  } }
  try {
    for (const [style, capital, margin] of [['stage', 25, 6], ['tape', 13, 4]]) for (const text of ['黄山云海瀑布', '春の雪と滝', '밤의 폭포와 안개', 'Живой водопад', 'Night ☂ Bus']) {
      sheets.length = 0
      const art = m.titleStyles[style].compose(text, { frame: { width: 1280, height: 720 }, place: 'Bottom left', scale: 1 }, em)
      art.paint(globalThis.document.createElement('canvas').getContext('2d'), 30)
      const wide = em(art.lines[0]) * capital * 1.38, shown = Math.max(...sheets.map(({ ink }) => ink)) - margin
      assert.equal(art.lines.length, 1)
      assert.ok(shown >= Math.floor(wide), `${style} shows ${shown} of ${wide} dots of ${text}`)
      assert.ok(art.box.width / art.size * capital >= wide, `${style} has room for ${text}`)
    }
  } finally { delete globalThis.document }
})

test('a window too low for letters gets none, and nothing breaks', () => {
  const page = fakePage()
  try {
    for (const style of m.styleIds) for (const [width, height, some] of [[900, 100, false], [900, 140, false], [20, 700, false], [900, 230, true], [900, 700, true]]) {
      const before = page.count()
      new m.TitlePress().paint(page.paper, { intro: { text: 'Golden Hour', style, size: 'Medium' }, moment: { age: 9, gone: 0 }, calm: false }, { width, height, top: 76, bottom: 88 })
      assert.equal(page.count() > before, some, `${style} at ${width} x ${height}`)
    }
  } finally { page.close() }
})

test('a stream keeps a second picture only while a title is over it', () => {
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

test('no built-in tour has a title, so nothing appears that nobody wrote', () => {
  assert.ok(m.tours.length > 70)
  assert.deepEqual(m.tours.filter((tour) => 'intro' in tour).map(({ name }) => name), [], 'the owner wants no titles on built-in tours')
})

const longest = (names, count) => [...names].sort((a, b) => b.length - a.length).slice(0, count)

test('the two alphabets can write every built-in name', () => {
  for (const text of [...scenes, ...m.tours.map(({ name }) => name)]) {
    assert.ok(m.scriptLines(text), text)
    assert.ok(m.centreLines(text), text)
  }
})

test('every title fits, inside the safe edges and large enough to read', () => {
  // A narrow and a wide face, for the fonts that a computer may have instead.
  const rulers = [.46, .74].map(em => text => [...text].length * em)
  const frames = [
    { width: 1280, height: 720, least: 20 },
    { width: 390, height: 844, top: 62, bottom: 74, least: 11 },
  ]
  const check = ({ text, style, place, size: name }, frame, ruler) => {
    const { compose, home } = m.titleStyles[style], scale = m.sizes[name]
    const { box, lines, size } = compose(text, { frame, place: place ?? home, scale }, ruler)
    const area = m.safeArea(frame), where = [style, text, place, name, frame.width].join(' · ')
    assert.ok(box.x >= area.x - 1 && box.y >= area.y - 1, `${where} starts inside`)
    assert.ok(box.x + box.width <= area.x + area.width + 1 && box.y + box.height <= area.y + area.height + 1, `${where} ends inside`)
    assert.ok(size >= frame.least * Math.min(1, scale), `${where} is ${size} px`)
    const letters = text => text.toUpperCase().replace(/[\s·•]/g, '')
    assert.equal(letters(lines.join('')), letters(text), `${where} is complete`)
  }
  // Long names, long words and every accent, for the tours that people make.
  const names = [...scenes, ...m.tours.map(({ name }) => name)]
  const some = new Set([...longest(names, 40), ...names.filter(name => /[^ -~·’–]|\S{11}/.test(name)), 'Brïn Éo'])
  const hard = [...longest(names, 5), 'Seljalandsfoss', 'Brïn Éo']
  for (const frame of frames) for (const ruler of rulers) {
    for (const style of m.styleIds) {
      for (const text of some) check({ text, style, size: 'Medium' }, frame, ruler)
      for (const text of hard) for (const place of m.places) for (const size of m.sizeNames) check({ text, style, place, size }, frame, ruler)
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


test('a live blackout takes stream titles down and keeps the last paused frame in each direction', () => {
  const page = fakePage()
  let now = 2000, titles = 0
  const { now: real } = performance
  performance.now = () => now
  try {
    const picture = new m.StreamPicture()
    const layer = { stamp: 1, paint() { titles++ } }
    picture.layer = layer
    const draw = amount => {
      picture.blackout = amount
      picture.draw({}, { width: 1280, height: 720 })
    }
    draw(0)
    const frame = Math.ceil(1000 / picture.fps)
    now++
    draw(.9)
    assert.equal(titles, 1, 'intermediate fade frames still obey the stream rate')
    now += frame
    draw(.9)
    assert.equal(titles, 2)
    now++
    draw(1)
    assert.equal(picture.made, 3, 'last black frame, even inside the throttle interval')
    assert.equal(titles, 2)
    layer.stamp++
    now += 1000
    picture.hold()
    assert.equal(titles, 2, 'a new title cannot relight the held stream')
    draw(.3)
    now += frame
    draw(.1)
    const before = picture.made
    now++
    draw(0)
    assert.equal(picture.made, before + 1, 'last frame back up')
    assert.equal(titles, 5)
    draw(0)
    assert.equal(picture.made, before + 1, 'ordinary pacing resumes')
  } finally {
    performance.now = real
    page.close()
  }
})
