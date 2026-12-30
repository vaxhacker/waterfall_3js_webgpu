import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { deflateSync, inflateSync } from 'node:zlib'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/shared-document'
      export * from './src/sim/flashes'
      export { morph } from './src/sim/slides'
      export { modulate } from './src/sim/modulation'
      export { Crossfader } from './src/sim/crossfader'
      export * from './src/sim/gist'
      export { plainText } from './src/sim/plain-text'
      export * from './src/sim/incoming'
      export { shareURL, tourURL, readShare, readTour } from './src/sim/share'
      export { tours, parseTour, saveTour, addTours, tourShelf, tourEntry, sameTour, sceneIndex } from './src/sim/tours'
      export { sceneJSON, restoreScene } from './src/sim/config'
      export { preset, presets } from './src/sim/settings'
      export { earlierScenes } from './src/sim/earlier-scenes'
      export { tagPNG } from './src/sim/png'
      export { CameraRig } from './src/sim/camera'
      export { Simulation } from './src/sim/dynamics'
      export { TourEditor } from './src/ui/tours'
      export { readJSON, saveJSON } from './src/ui/json-files'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.css': 'empty' },
  banner: { js: `
    const customElements = { define() {} }
    const matchMedia = () => ({ matches: false })
    const window = new EventTarget(), document = new EventTarget()
  ` },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const id = '0123456789abcdef0123456789abcdef'
const site = 'https://example.org/play/?lite=1#old'
const scene = (index = 4, change = {}) => {
  const camera = new m.CameraRig()
  const settings = { ...m.preset(index), ...change }
  camera.frame(settings)
  return m.sceneJSON(settings, camera, new m.Simulation(), index)
}
const custom = (name = 'Night walk') => ({
  name, loop: true, cues: [
    { scene: m.presets[2].name, hold: 6, mode: 'Cut', out: 0, in: 0 },
    { scene: m.presets[3].name, hold: 8, mode: 'Fade', out: 1, in: 1, settings: { ...m.preset(3), flow: 7.25 } },
  ],
})
const payload = url => JSON.parse(inflateSync(Buffer.from(new URL(url).hash.replace(/^#\w+=1\./, ''), 'base64url')))
// A title and a maker, as the Share window wrote them before it stopped asking.
const oldText = (text, credit) => JSON.stringify({ ...credit, ...JSON.parse(text) }, null, 2)
const oldLink = (url, { title = '', by = '' }) => {
  const data = payload(url)
  const named = Array.isArray(data) ? [...data, ...Array(19 - data.length).fill(null), [title, by]] : { ...data, title, by }
  const head = /^#\w+=1\./.exec(new URL(url).hash)[0]
  return url.split('#')[0] + head + deflateSync(JSON.stringify(named)).toString('base64url')
}
const fails = (run, message) => assert.rejects(async () => run(), error => {
  assert.ok(error instanceof m.SharingError, String(error?.stack))
  assert.match(error.message, message)
  return true
})

// GitHub is always faked here. A request to any other address fails.
function github(answers) {
  const calls = []
  const fetcher = async (url, init) => {
    calls.push({ url, init })
    const answer = answers[url]
    if (!answer) throw new TypeError('Unexpected request to ' + url)
    if (answer instanceof Error) throw answer
    return answer instanceof Response ? answer : new Response(typeof answer === 'string' ? answer : JSON.stringify(answer))
  }
  return { calls, fetcher }
}
const api = 'https://api.github.com/gists/' + id
const listing = files => ({
  files: Object.fromEntries(Object.entries(files).map(([name, content]) => [name, typeof content === 'string' ? { content, truncated: false } : content])),
})

test('the Open box recognizes gists, links, text and nothing else', () => {
  const gist = { kind: 'gist', gist: { id } }
  for (const text of [
    `https://gist.github.com/someone/${id}`, `https://gist.github.com/${id}`, `gist.github.com/someone/${id}`,
    `https://gist.github.com/someone/${id}/`, `https://gist.github.com/${id}.git`, id, `  ${id}\n`,
    `https://example.org/play/#gist=${id}`, `#gist=${id}`, `Look at this: <https://gist.github.com/someone/${id}>, it is great.`,
    `(https://thewaterfall.co/#gist=${id}).`, `https://gist.github.com/${id.slice(0, 20)}/${id}`,
  ]) assert.deepEqual(m.recognise(text), gist, text)
  assert.deepEqual(m.recognise(`https://gist.github.com/a/${id}#file-my-tour-json`), { kind: 'gist', gist: { id, file: 'my-tour-json' } })
  assert.deepEqual(m.recognise(`#gist=${id}/my%20tour.json`), { kind: 'gist', gist: { id, file: 'my tour.json' } })
  assert.deepEqual(m.recognise('https://thewaterfall.co/#p=lgc8c5'), { kind: 'link', hash: '#p=lgc8c5' })
  assert.deepEqual(m.recognise('#tour=1.abc-_9'), { kind: 'link', hash: '#tour=1.abc-_9' })
  assert.equal(m.recognise('\n {"a":1}').kind, 'json')
  for (const text of [
    '', 'hello', 'https://example.org/', 'https://github.com/someone/repo', 'https://gist.github.com/someone',
    `https://gist.github.com.evil.test/a/${id}`, `https://evil.test/gist.github.com/a/${id}`, `ftp://gist.github.com/a/${id}`,
    `https://gist.github.com/a/${id}zz`, '#gist=../../users/x', `#gist=${id}/%E0%A4%A`, `#gist=${id}/a/b`, `#gist=${id}?x=1`,
    `javascript:alert(1)//gist.github.com/${id}`, '#gist=' + 'a'.repeat(41),
  ]) assert.equal(m.recognise(text).kind, 'unknown', text)
})

test('a short link carries the ID and an optional file name', () => {
  assert.equal(m.gistURL({ id }, site), `https://example.org/play/#gist=${id}`)
  const url = m.gistURL({ id, file: 'été / 1.json' }, site)
  assert.deepEqual(m.readGistHash(new URL(url).hash), { id, file: 'été / 1.json' })
  assert.equal(m.fileName('A Fire in the Snow'), 'a-fire-in-the-snow.json')
  assert.equal(m.fileName('Été №1'), 'ete-no1.json')
  assert.equal(m.fileName('滝'), 'waterfall.json')
})

test('scenes, tours and packs come back unchanged from their text', async () => {
  const json = scene(4, { flow: 6.5 })
  const plain = m.readDocument(json)
  assert.deepEqual([plain.scene.index, plain.scene.changed, plain.tours.length], [4, true, 0])
  assert.equal(m.readDocument(scene()).scene.changed, false)
  // Opening a new share of a revised preset should still show an unedited scene.
  const told = m.presets.flatMap(({ name }, i) => {
    const s = m.preset(i)
    return s.hardFloor || s.signalTower || Object.hasOwn(m.earlierScenes, name) ? [i] : []
  })
  assert.ok(told.length > 3)
  for (const i of told) {
    const untouched = m.readDocument(await m.readShare(new URL(await m.shareURL(scene(i), site)).hash))
    assert.deepEqual([untouched.scene.index, untouched.scene.changed], [i, false], m.presets[i].name)
    assert.equal(m.readDocument(scene(i, { hardFloor: !m.preset(i).hardFloor })).scene.changed, true, m.presets[i].name)
  }
  const credit = { title: 'Red evening', by: 'Ada' }
  const named = m.readDocument(oldText(m.sceneText(json), credit))
  assert.deepEqual([named.title, named.by], ['Red evening', 'Ada'])
  const { title, by, ...rest } = JSON.parse(named.scene.json)
  assert.deepEqual(rest, JSON.parse(json))
  // Sharing something on leaves its credit behind.
  assert.equal(m.sceneText(named.scene.json), m.sceneText(json))

  const tour = m.parseTour(JSON.stringify(custom()))
  const text = oldText(m.tourText(tour), credit)
  assert.ok(text.length < 1500, 'a gist holds only the changes, ' + text.length)
  const read = m.readDocument(text)
  assert.equal(read.by, 'Ada')
  assert.ok(m.sameTour(read.tours[0], tour))
  assert.ok(m.sameTour(m.parseTour(text), tour), 'the Tour Editor opens the same text')

  const names = [m.presets[1].name, m.presets[9].name]
  const pack = m.readDocument(oldText(m.packText({ scene: json, tours: [tour, m.tours[0]], favorites: names }), credit))
  assert.equal(pack.title, 'Red evening')
  assert.deepEqual(JSON.parse(pack.scene.json), JSON.parse(json))
  assert.ok(m.sameTour(pack.tours[0], tour) && m.sameTour(pack.tours[1], m.tours[0]))
  assert.deepEqual([pack.favorites, pack.unreadable], [names, 0])
})

test('the Multnomah walkthrough opens three seasons and three editable tours', async () => {
  const example = name => readFile(`docs/examples/multnomah/${name}.json`, 'utf8')
  for (const [name, flow] of [['Autumn', 12.8], ['Spring', 13.5], ['Ice', 7.6]]) {
    const { scene } = await m.openFile(new Blob([await example(name)]))
    const { settings } = m.restoreScene(scene.json, new m.CameraRig(), new m.Simulation())
    assert.equal(settings.flow, flow, name)
  }
  for (const [name, stops] of [['between-the-falls', 8], ['bridge-tour', 13], ['footings-tour', 10]]) {
    const text = await example(name)
    const { tours } = await m.openFile(new Blob([text]))
    assert.equal(tours[0].cues.length, stops, name)
    assert.ok(m.sameTour(tours[0], m.parseTour(text)), name)
  }
})

test('old files, photos and links open, also through the Open box', async () => {
  const file = await readFile('tests/fixtures/mix-v1.json', 'utf8')
  assert.equal(m.readDocument(file).scene.json, JSON.stringify(JSON.parse(file)))
  assert.equal(m.readDocument(JSON.stringify(custom())).tours[0].name, 'Night walk')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==', 'base64')
  const photo = await m.openFile(await m.tagPNG(new Blob([png]), scene(7)))
  assert.equal(photo.scene.index, 7)
  await fails(() => m.openFile(new Blob([png])), /no scene inside this picture/)
  assert.equal((await m.openFile(new Blob(['\n' + file]))).scene.index, m.readDocument(file).scene.index)
  await fails(() => m.openFile(new Blob(['hello'])), /not a WaterfallSim/)

  const linked = await m.openText(await m.shareURL(file, site))
  assert.equal(linked.scene.index, m.readDocument(file).scene.index)
  assert.equal((await m.openText('https://any.site/x#p=lgc8c5')).tours.length, 0)
  assert.equal((await m.openText('#t=3yus5b')).tours[0].name, 'Light in Transit')
  await fails(() => m.openText('#scene=1.broken'), /incomplete or out of date/)
  await fails(() => m.openText('nothing much'), /Paste a gist address/)
})

test('links keep their bytes, and older ones with a title and maker still open', async () => {
  const file = await readFile('tests/fixtures/mix-v1.json', 'utf8')
  const tour = m.parseTour(JSON.stringify(custom()))
  const credit = { title: 'Evening', by: 'Ada' }
  const plain = await m.shareURL(file, site)
  assert.match(await m.tourURL(m.tours[0], site), /#t=\w+$/)
  // The wire format that every earlier version reads.
  assert.ok(payload(plain).length <= 19)
  assert.deepEqual(Object.keys(payload(await m.tourURL(tour, site))), ['name', 'loop', 'cues'])

  for (const json of [file, scene(4, { flow: 6.5 }), scene(11)]) {
    const url = oldLink(await m.shareURL(json, site), credit)
    const named = JSON.parse(await m.readShare(new URL(url).hash))
    const { title, by, ...rest } = named
    assert.deepEqual([title, by], ['Evening', 'Ada'])
    const before = JSON.parse(await m.readShare(new URL(await m.shareURL(json, site)).hash))
    const restore = data => {
      const camera = new m.CameraRig(), sim = new m.Simulation()
      const { index, settings } = m.restoreScene(JSON.stringify(data), camera, sim)
      return m.sceneJSON(settings, camera, sim, index)
    }
    assert.equal(restore(rest), restore(before))
    const found = await m.openText(url)
    assert.deepEqual([found.title, found.by], ['Evening', 'Ada'])
  }
  const shown = await m.openText(oldLink(await m.tourURL(tour, site), credit))
  assert.deepEqual([shown.title, shown.by], ['Evening', 'Ada'])
  assert.ok(m.sameTour(shown.tours[0], tour))
})

test('saving shared tours never replaces one of yours', () => {
  const mine = m.parseTour(JSON.stringify(custom()))
  const theirs = m.parseTour(JSON.stringify({ ...custom(), loop: false }))
  const shelf = m.saveTour(null, mine)
  const once = m.addTours(shelf, [mine, theirs, theirs])
  assert.deepEqual(once.added.map(t => t.name), ['Night walk (2)'])
  assert.deepEqual(m.tourShelf(once.text).tours.map(t => [t.name, t.loop]), [['Night walk (2)', false], ['Night walk', true]])
  assert.equal(m.addTours(once.text, [theirs]).added.length, 0)
  const third = m.parseTour(JSON.stringify({ ...custom(), openMacros: true }))
  assert.deepEqual(m.addTours(once.text, [third]).added.map(t => t.name), ['Night walk (3)'])
  // A save this version cannot read stays, and its name stays taken.
  const old = JSON.stringify([{ name: 'Night walk', cues: 'later' }])
  const kept = m.addTours(old, [mine])
  assert.equal(kept.added[0].name, 'Night walk (2)')
  assert.deepEqual(JSON.parse(kept.text).at(-1), JSON.parse(old)[0])
  assert.throws(() => m.addTours('{"not":"a list"}', [mine]))
})

/** Processor time in ms, which a busy machine does not stretch. */
const spent = start => {
  const { user, system } = process.cpuUsage(start)
  return (user + system) / 1000
}
test('the largest packs are saved at once, and saving them again adds nothing', () => {
  // The most the limits allow: 100 tours of one name, 2,000 edited stops.
  const pack = name => {
    const tours = Array.from({ length: 100 }, (_, t) => ({
      name: name(t), loop: true, format: 2, shots: Array.from({ length: 20 }, (_, i) => (
        { scene: m.presets[(t + i) % 40].name, hold: 6, mode: 'Cut', out: 0, in: 0, patch: { $mix: 1, flow: 1 + (t * 20 + i) / 1000 } })),
    }))
    const found = m.readDocument(JSON.stringify({ pack: 1, tours }))
    assert.deepEqual([found.tours.length, found.unreadable], [100, 0])
    return found.tours
  }
  const timed = run => {
    const start = process.cpuUsage(), result = run()
    return [result, spent(start)]
  }
  // Under 3 KB: one edited stop each, all of one name.
  const small = Array.from({ length: 25 }, (_, i) => m.parseTour(JSON.stringify({
    name: 'Same', loop: true, format: 2, shots: [{ scene: m.presets[0].name, hold: 1 + i, mode: 'Cut', out: 0, in: 0, patch: { $mix: 1 } }],
  })))
  const [few, quick] = timed(() => m.addTours(null, small))
  assert.equal(few.added.length, 25)
  assert.ok(quick < 400, `25 small tours took ${quick} ms`)
  const times = []
  for (const tours of [pack(() => 'Same'), pack(i => 'Tour ' + i)]) {
    const [first, once] = timed(() => m.addTours(null, tours))
    assert.equal(first.added.length, 100)
    assert.equal(new Set(first.added.map(t => t.name)).size, 100)
    const [again, twice] = timed(() => m.addTours(first.text, tours))
    assert.equal(again.added.length, 0)
    times.push(once, twice)
  }
  console.log('Saving the largest packs, first and again, ms:', times.map(Math.round).join(', '))
  assert.ok(Math.max(...times) < 5000, times.join())
  // Stops are saved from their edits alone. The text is the same as from a
  // full copy of the settings, whatever order the edits came in.
  const index = m.presets.findIndex(p => p.options.hardFloor)
  const patch = { $mix: 1, spray: 12, routes: { flow: 1 }, hue: m.preset(index).hue, flow: 7.25 }
  const [stop] = m.readDocument(JSON.stringify({ name: 'T', loop: true, format: 2, shots: [{ scene: m.presets[index].name, hold: 6, mode: 'Cut', out: 0, in: 0, patch }] })).tours[0].cues
  const saved = cue => JSON.stringify(m.tourEntry({ name: 'T', loop: true, cues: [cue] }))
  assert.equal(saved(stop), saved({ ...stop }))
})

test('a running clock past its limit is saved at the limit, and the reservoir keeps its own', () => {
  const sim = new m.Simulation(), camera = new m.CameraRig(), late = 1e6 + 5
  sim.time = sim.signalTime = camera.clock = camera.arrival = late
  const lfoClock = { ...m.preset(0).lfoClock, time: late, triggers: m.preset(0).lfoClock.triggers.map(() => late) }
  const settings = { ...m.preset(0), worksEnabled: true, lfoClock }
  sim.works.snapshot = () => ({ time: 5e6 })
  const saved = JSON.parse(m.sceneJSON(settings, camera, sim, 0))
  assert.equal(saved.physics.headworks.time, 5e6)
  assert.deepEqual([saved.physics.time, saved.physics.signalTime, saved.camera.clock, saved.camera.arrival, saved.settings.lfoClock.time], Array(5).fill(1e6))
  assert.ok(saved.settings.lfoClock.triggers.every(time => time === 1e6))
  delete saved.physics.headworks
  assert.equal(m.restoreScene(JSON.stringify(saved), new m.CameraRig(), new m.Simulation()).index, 0)
})

test('a scene left running for months opens again, with its wakes at their age', () => {
  const sim = new m.Simulation(), camera = new m.CameraRig(), settings = { ...m.preset(0) }
  sim.advance(0.1, settings)
  const late = 3e7
  sim.time = late + 2
  sim.restoreWakes(1, Array.from({ length: 32 }, (_, i) => i < 4 ? [1, -2, late, 0.5][i] : 0))
  Object.assign(sim.transit, { seconds: -late, cycles: 4e8, leadSeconds: -late, leadCycles: 4e8 })
  camera.yaw = 2 * Math.PI * 1e6 + 0.5
  const lfoClock = { ...settings.lfoClock, time: late, cycles: settings.lfoClock.cycles.map(() => 3e7 + 0.25) }
  const text = m.sceneJSON({ ...settings, lfoClock }, camera, sim, 0)
  const again = new m.Simulation(), view = new m.CameraRig()
  const opened = m.restoreScene(text, view, again)
  const { rings } = again.wakeSnapshot()
  assert.equal(again.time - rings[2], 2)
  assert.deepEqual([rings[0], rings[1], rings[3]], [1, -2, 0.5])
  assert.ok(Math.abs(view.yaw - 0.5) < 1e-6)
  assert.ok(opened.settings.lfoClock.cycles.every((x) => x % 1 === 0.25))
  assert.equal(m.sceneJSON(opened.settings, view, again, 0).length > 0, true)
})

test('the flash warning covers what a morph adds between two quiet scenes', () => {
  const quiet = m.presets.findIndex((_, i) => !m.sceneFlashes(m.preset(i)))
  const still = { ...m.preset(quiet), routes: { lightning: 1 }, depthA: 0 }
  const moving = { ...m.preset(quiet), routes: {}, depthA: 80 }
  const stop = (settings, mode) => ({ scene: m.presets[quiet].name, hold: 6, mode, out: 1, in: 1, settings })
  const tour = (loop, ...cues) => m.tourFlashes({ name: 'T', loop, cues })
  for (const mode of ['Soft morph', 'Cascade morph']) assert.equal(tour(false, stop(still, mode), stop(moving, 'Cut')), true, mode)
  for (const mode of ['Cut', 'Fade', 'Match']) assert.equal(tour(false, stop(still, mode), stop(moving, 'Cut')), false, mode)
  assert.equal(tour(false, stop(moving, 'Cut'), stop(still, 'Soft morph')), false, 'the last stop has nowhere to go')
  assert.equal(tour(true, stop(moving, 'Cut'), stop(still, 'Soft morph')), true, 'unless the tour loops')
  // Next pressed twice morphs from the first stop straight to the third.
  const plain = m.preset(quiet)
  assert.equal(tour(false, stop(still, 'Cut'), stop({ ...plain, routes: {}, depthA: 0 }, 'Soft morph'), stop(moving, 'Cut')), true)
  assert.equal(tour(false, stop(moving, 'Soft morph'), stop({ ...plain, routes: {}, depthA: 0 }, 'Soft morph'), stop(still, 'Cut')), false)
  const json = JSON.parse(scene(quiet))
  const slot = ({ routes, depthA }) => ({ preset: m.presets[quiet].name, patch: { $mix: 1, routes, depthA } })
  const mix = (a, b, mode) => m.readDocument(JSON.stringify({ ...json, crossfader: { a: slot(a), b: slot(b), position: 0, swapped: false, mode, shape: {}, seconds: 4, loop: false } })).scene.flashes
  for (const pair of [[still, moving], [moving, still]]) {
    assert.equal(mix(...pair, 'Soft morph'), true)
    assert.equal(mix(...pair, 'Match'), false)
  }
})

test('a constant Octopus range can light an arm only between quiet stops', () => {
  const index = m.presets.findIndex((_, i) => !m.sceneFlashes(m.preset(i)))
  const plain = { ...m.preset(index), lightning: 0, octopusInput: 50, routes: {}, routeAmounts: {}, routeRanges: {} }
  const targets = [{ key: 'lightning', low: 100, high: 100, home: 0, at: 50, curve: 1 }]
  const fixed = (source, value) => ({
    ...plain, [source]: value, octopus: { source, targets }, routes: { [source]: 1 },
    routeRanges: { [source]: { 1: { min: value, max: value, scale: 1, curve: 1 } } },
  })
  const from = fixed('octopusInput', 50), to = { ...plain, octopusInput: 100 }
  const stop = (settings, mode = 'Cut') => ({ scene: m.presets[index].name, hold: 6, mode, out: 1, in: 1, settings })
  const tour = (loop, ...cues) => m.tourFlashes({ loop, cues })
  for (const s of [from, to]) assert.equal(m.sceneFlashes(s), false)
  assert.equal(m.morphFlashes(from, plain), false)
  assert.equal(m.morphFlashes(from, to), true)
  assert.equal(m.morphFlashes({ ...from, routeAmounts: { octopusInput: { 1: 0 } } }, to), false)
  for (const mode of ['Soft morph', 'Cascade morph']) {
    const frame = m.morph(from, to, .5, mode === 'Cascade morph')
    assert.ok(m.modulate(frame, 0).lightning > 0)
    assert.equal(tour(false, stop(from, mode), stop(to)), true)
    assert.equal(tour(false, stop(to), stop(from, mode)), false)
    assert.equal(tour(true, stop(to), stop(from, mode)), true)
    assert.equal(tour(false, stop(from), stop(plain, mode), stop(to)), true, 'Next can skip the middle stop')
    assert.equal(tour(false, stop(from, mode), stop(to), stop(from, mode), stop(plain)), true, 'a nearer partner differs')
    const mix = new m.Crossfader({ index, settings: from }, index)
    mix.mode = mode
    mix.seek(1)
    mix.edit(to)
    assert.equal(m.sideFlashes(mix, 'A'), true)
    assert.equal(m.sideFlashes(mix, 'B'), false)
    assert.equal(m.sceneFlashes(plain, mix), true)
    mix.swap()
    assert.equal(m.sideFlashes(mix, 'B'), true)
    mix.mode = 'Match'
    assert.equal(m.sceneFlashes(plain, mix), false)
  }
  for (const mode of ['Cut', 'Fade', 'Match'])
    assert.equal(tour(false, stop(from, mode), stop(to)), false, mode)
  // A normal scene dial can drive Octopus too. Compare each input with
  // its own reachable values, even when the destination uses another source.
  const wind = fixed('wind', 0)
  assert.equal(tour(false, stop(wind, 'Soft morph'), stop({ ...to, wind: 0 })), false)
  assert.equal(tour(false, stop(wind, 'Soft morph'), stop({ ...plain, wind: -1 })), true)

  // A quiet run must not revisit every pair of stops looking for a different input.
  let reads = 0
  const still = Object.create(from, { octopusInput: { get() { reads++; return 50 } } })
  const cues = Array.from({ length: 512 }, () => stop(still, 'Soft morph'))
  for (const loop of [false, true]) {
    reads = 0
    assert.equal(m.tourFlashes({ loop, cues }), false)
    assert.ok(reads < 10 * cues.length, `Scanned the same input ${reads} times`)
  }
})

test('the flash warning covers the transitions a tour uses', () => {
  const scene = m.presets.find((_, i) => !m.sceneFlashes(m.preset(i))).name
  const quiet = { scene, hold: 1, mode: 'Cut', out: 0, in: 0 }
  const white = { ...quiet, cutFlash: 100, cutRelease: 0.3 }
  const fade = { ...quiet, mode: 'Fade', out: 0.2, in: 0.2, fadeLight: 100 }
  const tour = (loop, ...cues) => m.tourFlashes({ name: 'T', loop, cues })
  assert.equal(tour(true, white, white), true)
  assert.equal(tour(false, white, quiet), true)
  assert.equal(tour(false, quiet, white), false, 'the last stop has nowhere to go')
  assert.equal(tour(true, quiet, white), true, 'unless the tour loops')
  assert.equal(tour(true, white), true)
  assert.equal(tour(true, { ...white, mode: 'Fade', out: 1, in: 1 }), false, 'only a cut uses Flash')
  assert.equal(tour(true, { ...white, cutFlash: 0 }), false)
  assert.equal(tour(true, fade), true)
  assert.equal(tour(true, { ...fade, out: 2, in: 2 }), false, 'a slow fade through white')
  assert.equal(tour(true, { ...fade, fadeLight: 0 }), false, 'a quick fade through black')
})

test('the flash warning covers mixes, mappings and macros', async () => {
  const quiet = m.presets.findIndex((_, i) => !m.sceneFlashes(m.preset(i)))
  const json = JSON.parse(scene(quiet))
  const flashes = change => m.readDocument(scene(quiet, change)).scene.flashes
  const bolt = high => ({ label: 'Storm', targets: [{ key: 'lightning', low: 0, high, home: 0, at: 50, curve: 1 }] })
  const bank = (high = 90, first = bolt(high)) => [first, ...Array.from({ length: 7 }, (_, i) => ({ label: 'M' + i, targets: [] }))]
  const range = max => ({ lightning: { 1: { min: 0, max, scale: 1, curve: 1 } } })
  for (const [expected, change] of [
    [false, {}], [true, { lightning: 5 }],
    [true, { routes: { lightning: 1 }, depthA: 40 }], [false, { routes: { lightning: 1 }, depthA: 0 }],
    [true, { routes: { lightning: 1, depthA: 2 }, depthA: 0, depthB: 50 }],
    [false, { routes: { lightning: 1 }, routeAmounts: { lightning: { 1: 0 } }, depthA: 40 }],
    [true, { routes: { lightning: 16 } }],
    [true, { routes: { lightning: 1 }, routeRanges: range(60), depthA: 0 }], [false, { routes: { lightning: 1 }, routeRanges: range(0), depthA: 40 }],
    [true, { routes: { macro1: 1 }, macroMap: bank() }], [false, { routes: { macro1: 1 }, macroMap: bank(0) }], [false, { macroMap: bank() }],
  ]) {
    assert.equal(flashes(change), expected, JSON.stringify(change).slice(0, 120))
    const stop = { scene: m.presets[quiet].name, hold: 6, mode: 'Cut', out: 0, in: 0 }
    const tour = m.readDocument(JSON.stringify({ name: 'T', loop: true, cues: [stop, { ...stop, settings: { ...m.preset(quiet), ...change } }] })).tours[0]
    assert.equal(m.tourFlashes(tour), expected)
  }
  const slot = patch => ({ preset: m.presets[quiet].name, patch })
  for (const [a, b, expected] of [[{}, {}, false], [{ lightning: 50 }, {}, true], [{}, { lightning: 50 }, true]])
    for (const swapped of [false, true]) {
      const mix = { a: slot(a), b: slot(b), position: 0, swapped, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
      assert.equal(m.readDocument(JSON.stringify({ ...json, crossfader: mix })).scene.flashes, expected)
    }
})

test('long junk is recognized quickly, and links keep losing their punctuation', () => {
  for (const junk of [')'.repeat(30_000) + 'a', '('.repeat(50_000), ').'.repeat(50_000) + 'a', 'a '.repeat(50_000), '# '.repeat(50_000), '#p='.repeat(30_000)]) {
    const start = process.cpuUsage()
    m.recognise(junk)
    const time = spent(start)
    assert.ok(time < 150, `${junk.slice(0, 4)} took ${time} ms`)
  }
  assert.deepEqual(m.recognise(`Look (“https://gist.github.com/ada/${id}”).`), { kind: 'gist', gist: { id } })
  assert.deepEqual(m.recognise('see <https://example.org/#p=abc>,'), { kind: 'link', hash: '#p=abc' })
})

test('a link copied as Markdown opens like the link in it', async () => {
  const url = 'https://example.org/#p=abc', link = { kind: 'link', hash: '#p=abc' }
  for (const text of [`[my waterfall](${url})`, `  [](${url})`, `[a [very] long one](<${url}>).`, `[${url}](${url})`, `[https://example.org/#p=ab…](${url})`, `[example.org/#p=a...](${url})`, `[one](${url} "title") and more`, `see [this](${url})`, `- [this](${url})`, url, 'https://example.org/a](b/#p=abc', `[a](b) ${url}`])
    assert.deepEqual(m.recognise(text), link, text)
  assert.deepEqual(m.recognise(`[a gist](https://gist.github.com/ada/${id})`), { kind: 'gist', gist: { id } })
  assert.equal(m.recognise('[elsewhere](https://example.org/)').kind, 'unknown')
  assert.equal((await m.openText(`[night](${await m.tourURL(m.parseTour(JSON.stringify(custom())), site)})`)).tours[0].name, 'Night walk')
  for (const text of ['[1, 2]', '["a", "b"]', '[{"cues":[]}]', '[\n  "a](b"\n]', '{"name":"[a](b)"}', '[half a link']) assert.equal(m.recognise(text).kind, 'json', text)
  await fails(() => m.openText('[{"cues":['), /not complete/)
})

test('Open follows Markdown destinations even when a label mentions another waterfall', () => {
  const other = 'https://example.org/#p=other', url = 'https://example.org/#p=right'
  for (const text of [
    `[See ${other} too](${url})`, `[a [copy of ${other}] here](<${url}>)`,
    `[line one\nline two](${url})`, `Look at [${other} first](${url} "title")`,
    `${url} [another](${other})`, `[first](${url}) [second](${other})`, `[first](${url}) [copied]`,
    `[note] [then ${other}](${url})`, `[waterfall](${url}) [elsewhere](https://example.org/)`,
  ]) assert.deepEqual(m.recognise(text), { kind: 'link', hash: '#p=right' }, text)
  assert.equal(m.recognise(`[${other} label](https://example.org/)`).kind, 'unknown')
  assert.equal(m.recognise(`["[a](${url})"]`).kind, 'json')
  assert.deepEqual(m.recognise(`[${other} label](https://gist.github.com/ada/${id})`), { kind: 'gist', gist: { id } })
})

test('an address with a revision still names the gist', () => {
  const revision = 'a'.repeat(40), short = 'b'.repeat(20)
  for (const [path, found] of [
    [`${id}/${revision}`, id], [`${short}/${revision}`, short], [`ada/${id}/${revision}`, id], [`${short}/${id}`, id], [`${short}/${id}/${revision}`, id], [id, id],
  ]) assert.deepEqual(m.parseGist('https://gist.github.com/' + path), { id: found }, path)
})

test('names and titles are spelled as they were written', async () => {
  const england = '\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}'
  for (const text of [
    'می\u200cخواهم', 'نمی\u200cشود ۲۰\u200cام', 'র\u200c্যাব', 'ကြောင့်', 'မျှော်', 'བསྒྲུབས', 'اللَّٰه', 'שָׁלוֹם', 'नमस्ते', 'ที่นี่', 'Tiếng Việt'.normalize('NFD'), `Up ${england}!`, '👩‍👩‍👧 1️⃣ 🏳️‍🌈',
  ]) {
    assert.equal(m.plainText(text, 80), text)
    const tour = m.parseTour(JSON.stringify({ ...custom(text), intro: { text } }))
    for (const shared of [await m.tourURL(tour, site), m.tourText(tour), m.tourText(tour, 'file')]) {
      const [{ name, intro }] = (await m.openText(shared)).tours
      assert.deepEqual([name, intro.text], [text, text])
    }
  }
  assert.equal(m.plainText('water\u00adfall', 80), 'waterfall', 'a soft hyphen is no space')
})

test('hostile text is refused or shown as harmless words', async () => {
  const good = JSON.parse(scene())
  assert.equal(m.plainText('  a\u202Eb\u0000c\n\nd\u2066 ', 80), 'a b c d')
  assert.equal(m.plainText('x'.repeat(5000), 80).length, 80)
  assert.ok(m.plainText('a' + '\u0301'.repeat(500), 80).length <= 3)
  assert.equal(m.plainText({ toString: () => 'x' }, 80), '')
  assert.ok(m.plainText('ก' + '\u0e47'.repeat(500), 80).length <= 7)
  for (const joiner of ['\u200c', '\u200d']) for (const [mark, most] of [['\u0301', 2], ['\u0e47', 6]])
    assert.equal(m.plainText('a' + (joiner + mark).repeat(300), 80).split(mark).length - 1, most)
  // Letters of a flag say nothing without their flag, and none hide a message.
  assert.equal(m.plainText('a\u{e0067}\u{e0062}b\u{e007f}', 80), 'a b')
  assert.equal(m.plainText(' \u200c! \u200c', 80), '!')
  assert.equal(m.plainText('\u{1f3f4}' + '\u{e0061}'.repeat(40) + '\u{e007f}', 80), '\u{1f3f4}')
  const markup = '<img src=x onerror=alert(1)>'
  assert.equal(m.readDocument(JSON.stringify({ ...good, title: markup, by: ['x'] })).title, markup)
  assert.equal(m.readDocument(JSON.stringify({ ...custom(), name: 'a\n'.repeat(400) })).tours[0].name.length, 119)

  for (const [text, message] of [
    ['{"camera":', /not complete/], ['[1,2]', /no WaterfallSim/], ['null', /no WaterfallSim/], ['{}', /no WaterfallSim/],
    ['{"pack":2}', /newer version/], ['{"pack":1}', /no WaterfallSim/], ['{"pack":1,"tours":{}}', /no WaterfallSim/],
    ['{"pack":1,"tours":[1,{}]}', /Nothing in this pack/],
    [JSON.stringify({ pack: 1, tours: Array(101).fill({ ...custom(), cues: custom().cues.slice(0, 1) }) }), /more than 100 tours/],
    [JSON.stringify({ ...custom(), cues: Array(2001).fill(custom().cues[0]) }), /more than 2000 stops/],
    [JSON.stringify({ ...good, settings: { ...good.settings, flow: 1e9 } }), /could not be read/],
    [JSON.stringify({ ...good, settings: { ...good.settings, look: 'https://evil.test/x.png' } }), /could not be read/],
    [JSON.stringify({ ...good, physics: { ...good.physics, bodies: Array(5000).fill({}) } }), /could not be read/],
    [JSON.stringify({ ...good, crossfader: { a: 1 } }), /could not be read/],
    [JSON.stringify({ ...custom(), cues: [{ ...custom().cues[0], scene: '__proto__' }] }), /could not be read/],
    ['{"a":'.repeat(200_000), /not complete/], [' '.repeat(m.maxDocument + 1), /larger than 8 MB/],
  ]) await fails(() => m.readDocument(text), message)
  const polluted = JSON.stringify({ ...good }).replace('"settings":{', '"settings":{"__proto__":{"polluted":1},')
  try {
    m.readDocument(polluted)
  } catch (error) {
    assert.ok(error instanceof m.SharingError)
  }
  assert.equal({}.polluted, undefined)

  const mixed = m.readDocument(JSON.stringify({
    pack: 1, scene: { ...good, version: 9 }, tours: [custom(), { name: 'Broken' }], favorites: [m.presets[0].name, 'Nowhere', 7],
  }))
  assert.deepEqual([mixed.scene, mixed.tours.length, mixed.unreadable, mixed.favorites], [undefined, 1, 2, [m.presets[0].name]])
})

test('a gist is read with one plain request, and its files are searched for a scene', async () => {
  const { calls, fetcher } = github({ [api]: listing({ 'readme.md': 'hi {', 'a.txt': '{"no":1}', 'b.json': scene(5) }) })
  assert.equal((await m.openText(`https://gist.github.com/x/${id}`, undefined, fetcher)).scene.index, 5)
  assert.deepEqual(calls.map(c => c.url), [api])
  const { init } = calls[0]
  assert.deepEqual([init.credentials, init.referrerPolicy, init.redirect, init.headers, init.method], ['omit', 'no-referrer', 'error', undefined, undefined])

  const several = listing({ 'one.json': scene(1), 'My tour.json': JSON.stringify(custom()) })
  const pick = file => m.readGist({ id, file }, undefined, github({ [api]: several }).fetcher)
  assert.equal((await pick('My tour.json')).tours[0].name, 'Night walk')
  assert.equal((await pick('my-tour-json')).tours[0].name, 'Night walk')
  await fails(() => pick('gone.json'), /no longer in the gist/)
  await fails(() => m.readGist({ id: '../users/x' }, undefined, fetcher), /not the address of a gist/)
})

test('raw gist links keep the selected file when more than one scene is available', async () => {
  const base = 'https://gist.githubusercontent.com/someone/' + id + '/raw/'
  const { calls, fetcher } = github({ [api]: listing({ 'first.json': scene(1), 'Blue Moon.json': scene(6) }) })
  for (const prefix of [base, base + 'a'.repeat(40) + '/']) {
    const address = prefix + 'Blue%20Moon.json'
    assert.deepEqual(m.recognise(address), { kind: 'gist', gist: { id, file: 'Blue Moon.json' } })
    assert.equal((await m.openText(address, undefined, fetcher)).scene.index, 6)
  }
  for (const invalid of ['bad%zz', 'a/b.json', 'a%2Fb.json', 'x'.repeat(201)]) {
    assert.equal(m.recognise(base + invalid).kind, 'unknown')
  }
  await fails(() => m.openText(base + 'Missing.json', undefined, fetcher), /no longer in the gist/)
  assert.deepEqual(calls.map(c => c.url), [api, api, api])
})

test('a truncated file is fetched whole, and only from its own gist', async () => {
  const version = 'b'.repeat(40)
  const raw = `https://gist.githubusercontent.com/some-one/${id}/raw/${version}/big%20one.json`
  const cut = raw_url => listing({ 'big one.json': { truncated: true, content: '{"cam', raw_url } })
  const { calls, fetcher } = github({ [api]: cut(raw), [raw]: scene(6) })
  assert.equal((await m.readGist({ id }, undefined, fetcher)).scene.index, 6)
  assert.deepEqual(calls.map(c => c.url), [api, raw])
  for (const url of [
    raw.replace('gist.githubusercontent.com', 'evil.test'), raw.replace('gist.githubusercontent.com', 'gist.githubusercontent.com@evil.test'),
    raw.replace('gist.githubusercontent.com', 'gist.githubusercontent.com.evil.test'), raw.replace(id, 'c'.repeat(32)),
    raw.replace(version, '..'), raw + '/more', raw.replace('https', 'http'), 7, undefined,
  ]) {
    const { calls, fetcher } = github({ [api]: cut(url) })
    await fails(() => m.readGist({ id }, undefined, fetcher), /no WaterfallSim scene or tour in this gist/)
    assert.equal(calls.length, 1, String(url))
  }
  // Many large files stay two downloads.
  const many = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`${i}.json`, { truncated: true, raw_url: raw }]))
  const downloads = []
  await fails(() => m.readGist({ id }, undefined, async url => new Response(url === api ? JSON.stringify(listing(many)) : (downloads.push(url), '[]'))), /no WaterfallSim/)
  assert.equal(downloads.length, 2)
})

test('each problem with GitHub has its own plain message', async () => {
  const read = answer => m.readGist({ id }, undefined, github({ [api]: answer }).fetcher)
  const status = (code, headers) => new Response('{}', { status: code, headers })
  await fails(() => read(new TypeError('Failed to fetch')), /could not be reached. Check your connection/)
  await fails(() => read(status(404)), /no gist at this address/)
  const reset = String(Math.floor(Date.now() / 1000) + 900)
  await fails(() => read(status(403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': reset })), /limits how many.*after \d.*paste it here/)
  await fails(() => read(status(429, { 'x-ratelimit-reset': '99999999999999' })), /Try again in an hour/)
  await fails(() => read(status(403)), /does not allow/)
  await fails(() => read(status(502)), /had a problem \(502\)/)
  await fails(() => read('<html>'), /makes no sense/)
  await fails(() => read(listing({ 'a.txt': 'just words' })), /no WaterfallSim scene or tour in this gist/)
  await fails(() => read(listing({ 'a.json': '{"camera":' })), /not complete/)
  let sent = 0, stopped = false
  const endless = new Response(new ReadableStream({
    pull(controller) {
      sent += 1 << 20
      controller.enqueue(new Uint8Array(1 << 20).fill(32))
    },
    cancel() {
      stopped = true
    },
  }))
  await fails(() => read(endless), /larger than 8 MB/)
  assert.ok(stopped && sent < 12 << 20)
  const broken = new Response(new ReadableStream({ pull: controller => controller.error(new Error('gone')) }))
  await fails(() => read(broken), /could not be reached/)
})

test('pack export enforces the same tour, combined stop and file limits as Open', async () => {
  const one = { ...custom(), cues: [custom().cues[0]] }
  const buildPack = tours => m.packText({ tours, favorites: [] })
  const hundred = Array.from({ length: 100 }, (_, i) => ({ ...one, name: 'Trip ' + i }))
  assert.equal(m.readDocument(buildPack(hundred)).tours.length, 100)
  await fails(() => buildPack([...hundred, one]), /100 tours/)
  const thousand = { ...one, cues: Array(1000).fill(one.cues[0]) }
  const valid = buildPack([thousand, thousand])
  assert.equal(m.readDocument(valid).tours.length, 2)
  await fails(() => buildPack([thousand, thousand, one]), /2000 stops/)
  await fails(() => buildPack([{ ...one, cues: Array(2001).fill(one.cues[0]) }]), /2000 stops/)
  await fails(() => m.packText({ tours: [], favorites: ['雪'.repeat(Math.ceil(m.maxDocument / 3))] }), /8 MB/)
})

test('packs trim indentation only when necessary and enforce the exact UTF-8 byte limit', async () => {
  const name = m.presets[0].name
  const pack = padding => m.packText({ tours: [], favorites: [name, padding] })
  const base = { pack: 1, favorites: [name, ''] }
  assert.equal(pack(''), JSON.stringify(base, null, 2))
  const space = m.maxDocument - Buffer.byteLength(JSON.stringify(base))
  const padding = '雪'.repeat(Math.floor(space / 3)) + 'x'.repeat(space % 3)
  const full = pack(padding)
  assert.equal(Buffer.byteLength(full), m.maxDocument)
  assert.deepEqual(JSON.parse(full).favorites, [name, padding])
  assert.deepEqual(m.readDocument(full).favorites, [name])
  await fails(() => pack(padding + 'x'), /8 MB/)
})

test('a saved tour and its compact Gist both fit the reader, including UTF-8 bytes', async () => {
  const tour = m.parseTour(JSON.stringify(custom()))
  const large = { ...tour, cues: Array(2001).fill(tour.cues[0]) }
  for (const format of ['file', 'gist']) {
    const text = m.tourText(tour, format)
    assert.ok(m.sameTour(m.readDocument(text).tours[0], tour))
  }
  for (const format of ['gist', 'file']) await fails(() => m.tourText(large, format), /2000 stops/)
  const file = m.tourText(large, 'editor')
  assert.ok(m.sameTour(m.parseTour(file), large), 'a file that the editor can open can be saved again')
  await fails(() => m.readDocument(file), /2000 stops/)
  // Written out in full, a few dozen edited stops exceed the size limit.
  // All of these would exceed the longest string that V8 allows.
  const settings = { ...m.preset(m.sceneIndex(tour.cues[0].scene)), flow: 7.25 }
  const mixed = { ...large, cues: large.cues.map(cue => ({ ...cue, settings })) }
  assert.ok(JSON.stringify(mixed.cues[0], null, 2).length * 2001 > 2 ** 29 - 24)
  const written = m.tourText(mixed, 'editor')
  assert.equal(JSON.parse(written).shots.length, 2001)
  assert.ok(m.sameTour(m.parseTour(written), mixed), 'the compact form takes over at any stop count')
  const padding = '水'.repeat(Math.ceil(m.maxDocument / 3))
  await fails(() => m.sceneText(JSON.stringify({ notes: padding })), /8 MB/)
  await fails(() => m.tourText({ ...tour, name: padding }, 'file'), /8 MB/)
  const edited = tour.cues[1]
  // Measure the written cue. Files omit unused settings, and indentation
  // and UTF-8 both affect how many copies still fit in the full format.
  const repeat = count => ({ ...tour, cues: Array(count).fill(edited) })
  const size = count => Buffer.byteLength(m.tourText(repeat(count), 'file'))
  const one = size(1), step = size(2) - one
  const count = 2 + Math.floor((m.maxDocument - one) / step)
  const full = m.tourText(repeat(count - 1), 'file')
  assert.equal(JSON.parse(full).cues.length, count - 1)
  assert.ok(Buffer.byteLength(full) <= m.maxDocument && Buffer.byteLength(full) + step > m.maxDocument)
  const long = repeat(count)
  const compact = m.tourText(long, 'file')
  assert.equal(JSON.parse(compact).shots.length, count)
  assert.ok(m.sameTour(m.readDocument(compact).tours[0], long))
})

test('the Tour Editor reopens its North Carolina download without losing stops', async () => {
  const editor = new m.TourEditor()
  const tour = m.tours.find(tour => tour.name === 'North Carolina Waterfalls')
  editor.open(tour)
  editor.json = editor.text(editor.draft)
  const file = new File([editor.json], 'tour.json')
  assert.ok(file.size <= m.maxDocument)
  assert.ok(m.sameTour(m.parseTour(await m.readJSON(file)), tour))
  const long = { ...tour, cues: Array(2001).fill(tour.cues[0]) }
  const text = JSON.stringify(long)
  Object.defineProperty(editor, 'isConnected', { value: true })
  await editor.read(new File([text], 'long.json'))
  assert.ok(m.sameTour(m.parseTour(editor.json), m.parseTour(text)), 'an opened file can be saved again')
  assert.match(editor.message, /^Opened/)
  // The editor has its own limit. A few edited stops need the compact form.
  const settings = { ...m.preset(m.sceneIndex(tour.cues[0].scene)), flow: 7.25 }
  const edited = { ...long, cues: long.cues.map((cue, i) => i < 40 ? { ...cue, settings } : cue) }
  await editor.read(new File([JSON.stringify(m.tourEntry(edited))], 'edited.json'))
  assert.ok(m.sameTour(m.parseTour(editor.json), edited))
  assert.match(editor.message, /^Opened/)
  editor.write({ ...tour, name: '水'.repeat(Math.ceil(m.maxDocument / 3)) })
  assert.equal(editor.json, null, 'no stale download when the new draft cannot fit')
  assert.match(editor.message, /8 MB/)
  // A scene can have a longer name now, so an older file may no longer fit.
  editor.write(tour)
  editor.json = editor.text(tour)
  const old = JSON.stringify({ name: 'Old', loop: true, cues: Array(108000).fill({ scene: 'Single Thread', hold: 5, mode: 'Cut', out: 0, in: 0 }) })
  assert.ok(Buffer.byteLength(old) <= m.maxDocument)
  await editor.read(new File([old], 'old.json'))
  assert.equal(editor.draft.cues.length, 108000)
  assert.equal(editor.json, null)
  assert.match(editor.message, /^Opened “Old”, but .*8 MB/)
})

test('the JSON editors preserve pending text and use the same UTF-8 limit in both directions', async () => {
  const editor = new m.TourEditor()
  const tour = custom()
  editor.open(tour)
  const typed = ' \n{ "name": "未完成"'
  editor.pendingImport = true
  editor.json = typed
  editor.updateDraft({ loop: !tour.loop })
  assert.equal(editor.json, typed)
  const exact = '水'.repeat(Math.floor(m.maxDocument / 3)) + ' '.repeat(m.maxDocument % 3)
  assert.equal(await m.readJSON(new File([exact], 'tour.json')), exact)
  const long = exact + ' '
  assert.throws(() => m.saveJSON(long, 'tour'), /8 MB/)
  assert.throws(() => m.readJSON(new File([long], 'tour.json')), /8 MB/)
})

test('long tours compare quickly, also when one stop differs', () => {
  // As heavy as 8 MB allows: every stop changes some eighty settings.
  const names = m.presets.slice(3, 5).map(({ name }) => name)
  const plain = [m.preset(3), m.preset(4)]
  const many = Object.fromEntries(Object.entries(m.preset(9)).filter(([key, value]) => typeof value === 'number' && plain.every(s => value !== s[key])).slice(0, 80))
  const text = change => JSON.stringify({ name: 'Long', loop: true, format: 2, shots: Array.from({ length: 2000 }, (_, i) => ({
    scene: names[i % 2], hold: 6, mode: 'Cut', out: 0, in: 0, patch: { $mix: 1, ...many, flow: 1 + i / 1000, ...(i === 1999 && change) } })) })
  // A busy machine is slower at everything, so reading these tours sets the
  // measure. It takes about fifteen times as long as one comparison.
  const reading = process.cpuUsage()
  const [a, b, last] = [{}, {}, { flow: 9 }].map(change => m.readDocument(text(change)).tours[0])
  const limit = Math.max(1000, spent(reading) / 8)
  for (const [other, same] of [[b, true], [last, false], [{ ...b, openMacros: true }, false], [{ ...b, loop: false }, false]]) {
    // Other programs on the machine can only add time, so the best of three counts.
    let time = Infinity
    for (let tries = 0; tries < 3 && time >= limit; tries++) {
      const start = process.cpuUsage()
      assert.equal(m.sameTour(a, other), same)
      time = Math.min(time, spent(start))
    }
    assert.ok(time < limit, `took ${time} ms of ${limit}`)
  }
})
