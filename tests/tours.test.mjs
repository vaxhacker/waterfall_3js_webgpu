import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { measureHandoffs } from './studio-tours.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/tours'
      export { sessionPresets } from './src/sim/audio-design'
      export { dubNotes } from './src/sim/dub-sessions'
      export { highlights } from './src/sim/show'
      export * from './src/sim/transition'
      export { present } from './src/ui/present'
      export { transitions, SlideTrack } from './src/sim/slides'
      export { preset } from './src/sim/settings'
      export { saverScenes } from './src/sim/saver'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  highlights,
  sessionPresets,
  dubNotes,
  galleryTour,
  galleryCue,
  cue,
  cueSettings,
  parseTour,
  tourShelf,
  preset,
  saverScenes,
  sceneIndex,
  SlideTrack,
  TourPlayer,
  tours,
  modeFields,
  transitionFields,
  transitionUniforms,
  transitions,
  transitionDuration,
  present,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const example = {
  name: 'Field notes',
  loop: false,
  cues: [
    cue('The Emerald Window', 2, 'Cascade morph', 0.5, 1.5),
    { ...cue('Victoria Falls', 10, 'Cut'), wait: true },
    cue('The Manta Garden', 3),
  ],
}

test('manual presentation holds animated scenes and plays the programmed exit on advance', () => {
  const player = new TourPlayer(example, true)
  const track = new SlideTrack()
  const source = sceneIndex(player.current.scene)
  const next = sceneIndex(player.next.scene)
  const render = (dt) => {
    const elapsed = player.tick(dt)
    return elapsed === undefined
      ? undefined
      : track.advance(
          elapsed,
          source,
          preset(source),
          { ...player.current, hold: 0 },
          next,
          cueSettings(player.next, preset(source)),
        )
  }
  assert.equal(render(100), undefined)
  assert.equal(player.progress, 0)
  player.depart()
  const midway = render(0.5)
  assert.equal(midway.mode, 'Cascade morph')
  assert.equal(midway.progress, 0.5)
  assert.equal(midway.complete, false)
  assert.equal(player.remaining, 1.5)
  assert.equal(render(1.5).complete, true)
  player.advance()
  assert.equal(player.tick(200), undefined)
  player.advance()
  assert.equal(player.held, true)
  assert.equal(player.tick(200), undefined)
})

test('holding the timer preserves elapsed time and never strands a half-finished transition', () => {
  const player = new TourPlayer(example)
  assert.equal(player.tick(1), undefined)
  player.toggleHold()
  assert.equal(player.tick(70), undefined)
  assert.equal(player.remaining, 3)
  player.toggleHold()
  assert.equal(player.tick(1.25), 0.25)
  assert.equal(player.departing, true)
  player.toggleHold()
  assert.equal(player.tick(1.75), 1.75)
  assert.equal(player.progress, 1)
  player.advance()
  assert.equal(player.departing, false)
  assert.equal(player.held, true)
  assert.equal(player.tick(10), undefined)
})

test('wait cues survive JSON and release into automatic playback', () => {
  const tour = parseTour(JSON.stringify(example))
  assert.deepEqual(tour, example)
  const player = new TourPlayer(tour)
  player.advance()
  assert.equal(player.held, true)
  assert.equal(player.tick(30), undefined)
  player.depart()
  assert.equal(player.tick(0.1), 0.1)
  player.advance()
  assert.equal(player.held, false)
  assert.equal(player.remaining, 3)
  assert.equal(player.tick(2), undefined)
  assert.equal(player.tick(1), 0)
  assert.equal(player.next, undefined)
  for (const wait of [null, 'yes', 1, []]) {
    assert.throws(() => parseTour(JSON.stringify({ ...tour, cues: [{ ...tour.cues[0], wait }] })))
  }
})

test('cue jumps reset the clock, rearm waits and honor the last non-looping scene', () => {
  const player = new TourPlayer(example)
  player.depart()
  assert.equal(player.seek(2), true)
  assert.equal(player.progress, 0)
  player.advance()
  for (const invalid of [-1, 3, 0.5, NaN]) assert.equal(player.seek(invalid), false)
  assert.equal(player.position, 2)
  player.seek(1)
  player.toggleHold()
  assert.equal(player.held, false)
  player.seek(0)
  player.seek(1)
  assert.equal(player.held, true)
})

test('all factory tours, both showcases and the gallery keep the listening level, including zero', () => {
  const gallery = galleryTour(0, cue('Hidden Sanctuary'))
  for (const tour of [...tours, highlights(false), highlights(true), gallery]) {
    const master = { ...preset(0), audioLevel: 0 }
    for (const c of tour.cues) {
      assert.equal(c.keepVolume, true, `${tour.name} / ${c.scene}`)
      assert.equal(cueSettings(c, master).audioLevel, 0)
    }
  }
  const authored = { ...cue('Hidden Sanctuary'), settings: { ...preset(0), audioLevel: 28 } }
  assert.equal(cueSettings(authored, preset(0)).audioLevel, 28)
})

test('Dub at Low Water uses five editable session mixes in whole two-bar phrases', () => {
  const dub = tours.find((t) => t.name === 'Dub at Low Water')
  const names = Object.keys(dubNotes)
  assert.deepEqual(parseTour(JSON.stringify(dub)), dub)
  assert.equal(dub.cues.length, 5)
  for (const [i, c] of dub.cues.entries()) {
    const mix = sessionPresets[names[i]]
    const live = cueSettings(c, preset(0))
    for (const [key, value] of Object.entries(mix)) assert.equal(live[key], value, `${c.scene} ${key}`)
    assert.equal(live.audioTempo, 108)
    assert.equal(live.tempo, live.audioTempo)
    const bar = 240 / live.tempo
    assert.equal(transitionDuration(c), 2 * bar)
    assert.equal(c.hold, 14 * bar)
  }
})

test('tour meters compare the holds across a loop and skip passages without a hold', () => {
  const blocks = (count, db) => Array(count).fill(db)
  const levels = [
    ...blocks(5, -100),
    ...blocks(34, -20),
    ...blocks(5, -7),
    ...blocks(34, -24),
    ...blocks(5, -7),
    ...blocks(10, -20),
  ]
  const edges = [
    { from: 'A', to: 'B', start: 3.9, end: 4.4 },
    { from: 'B', to: 'A', start: 7.8, end: 8.3 },
  ]
  assert.deepEqual(measureHandoffs({ edges, levels }), [
    { from: 'A', to: 'B', db: -4 },
    { from: 'B', to: 'A', db: 4 },
  ])
  edges[1].start = edges[0].end
  assert.deepEqual(measureHandoffs({ edges, levels }), [])
})

test('showcase tours include directed cameras, and Midnight desktop visits every saver once', () => {
  for (const name of ['The Orrery', 'From ice to ocean']) {
    const tour = tours.find((t) => t.name === name)
    assert.deepEqual(parseTour(JSON.stringify(tour)), tour)
    assert.ok(new Set(tour.cues.map((c) => c.settings.path)).size >= 3)
    assert.ok(tour.cues.every((c) => sceneIndex(c.scene) >= 0))
  }
  const desktop = tours.find((t) => t.name === 'Midnight desktop')
  assert.equal(desktop.loop, true)
  assert.equal(desktop.cues.length, 6)
  assert.deepEqual(
    desktop.cues.map((c) => c.scene),
    saverScenes.map((s) => s.name),
  )
})

test('every transition control has bounded defaults, survives a script and rejects invalid values', () => {
  for (const mode of Object.keys(transitions)) {
    const fields = modeFields[mode]
    assert.ok(fields.length >= 3)
    const cueData = cue('The Manta Garden', 1, mode)
    const script = (patch) => JSON.stringify({ ...example, cues: [{ ...cueData, ...patch }] })
    const defaults = new SlideTrack().advance(1, 0, preset(0), cueData).shape
    for (const key of fields) {
      const { min, max, initial } = transitionFields[key]
      assert.equal(defaults[key], initial)
      assert.ok(initial >= min && initial <= max)
      for (const value of [min, max]) {
        const item = parseTour(script({ [key]: value })).cues[0]
        assert.equal(item[key], value)
        assert.equal(new SlideTrack().advance(1, 0, preset(0), item).shape[key], value)
      }
      for (const value of [min - 1, max + 1, null, '2'])
        assert.throws(() => parseTour(script({ [key]: value })))
    }
  }
})

test('cuts switch immediately and only run a release when flash or punch is enabled', () => {
  const track = new SlideTrack()
  const shot = cue('The Manta Garden', 1, 'Cut')
  assert.equal(transitionDuration(shot), 0)
  assert.equal(track.advance(1, 0, preset(0), shot).complete, true)
  const customized = { ...shot, cutZoom: 35, cutFlash: 10, cutRelease: 0.5 }
  const start = track.advance(1, 0, preset(0), customized)
  assert.ok(start.swap && !start.complete)
  assert.equal(start.index, 1)
  assert.equal(start.progress, 0)
  assert.deepEqual(transitionUniforms(start.shape, start.mode), [0.35, 0.1, 0, 0])
  const end = track.advance(0.5, 1, start.settings, customized)
  assert.ok(!end.swap && end.complete)
})

test('GPU parameters preserve the classic strip, carrier and ripple defaults', () => {
  const frame = (mode) => new SlideTrack().advance(1, 0, preset(0), cue('Victoria Falls', 1, mode))
  const shape = frame('Bitshift').shape
  assert.deepEqual(transitionUniforms(shape, 'Bitshift'), [64, 18, 1, 6])
  assert.deepEqual(transitionUniforms(shape, 'Ring mod'), [12, 2, 0.09, 0.95])
  assert.deepEqual(transitionUniforms(shape, 'Soft morph'), [1, 1, 0, 0])
  assert.deepEqual(
    transitionUniforms({ ...shape, waveRate: -2, bias: 25 }, 'Cascade morph'),
    [1, -2, 0.25, 0],
  )
  assert.deepEqual(
    transitionUniforms({ ...shape, ringBend: 0, ringCycles: -3 }, 'Ring mod'),
    [12, -3, 0, 0.95],
  )
})

test('compositor masks and focus clear between auditions and after interruption', () => {
  const canvas = { style: {} }
  const audition = (mode, patch) => {
    const options = { ...cue('Victoria Falls', 1, mode, 1, 1), ...patch }
    present(canvas, new SlideTrack().advance(1.5, 0, preset(0), options))
  }
  audition('Iris', { irisX: 20, irisEdge: 30 })
  assert.match(canvas.style.maskImage, /at 20% 50%/)
  audition('Wipe', { wipeAngle: 45, wipeSlats: 5 })
  assert.match(canvas.style.maskImage, /315deg.*20%/)
  audition('Fade', { fadeCurve: 2, fadeBlur: 8, fadeColor: 0 })
  assert.equal(canvas.style.maskImage, '')
  assert.equal(canvas.style.filter, '')
  assert.equal(canvas.style.opacity, '')
  present(canvas)
  assert.ok(Object.values(canvas.style).every((v) => v === ''))
})

test('fade curves meet at one colored frame independent of the two durations', () => {
  const exit = {
    ...cue('Victoria Falls', 1, 'Fade', 2, 4),
    fadeHue: 240,
    fadeTint: 100,
    fadeLight: 80,
    fadeColor: 40,
    fadeOutEase: 2,
    fadeInEase: 0.5,
  }
  const at = (seconds) => new SlideTrack().advance(seconds, 0, preset(0), exit)
  assert.equal(at(1).visibility, 1)
  assert.equal(at(2).visibility, 0.25)
  assert.equal(at(3).visibility, 0)
  assert.equal(at(5).visibility, Math.sqrt(0.5))
  assert.equal(at(7).visibility, 1)
  assert.deepEqual(transitionUniforms(at(2).shape, 'Fade'), [0, 0, 0.8, 0.4])
  const old = new SlideTrack().advance(2, 0, preset(0), cue('Victoria Falls', 1, 'Fade', 2, 2))
  assert.deepEqual(transitionUniforms(old.shape, 'Fade'), [0, 0, 0, 1])
  assert.equal(old.visibility, 0.5)
})

test('generated slideshows use the tour player, starting here and visiting each scene once', () => {
  const base = { ...cue('Victoria Falls', 1, 'Soft morph', 0.2, 0.3), swirl: 37 }
  for (const shuffle of [true, false]) {
    const raw = galleryTour(6, { ...base, shuffle }, () => 0.25)
    const edited = raw.cues.map(({scene})=>galleryCue(scene, { ...base, shuffle, hold: 6.5 }))
    const muted = { ...preset(1), audioLevel: 0 }
    for(const [i, item] of edited.entries()){
      assert.equal(item.scene, raw.cues[i].scene)
      assert.equal(item.hold, 6.5)
      assert.ok(!('shuffle' in item))
      assert.equal(cueSettings(item, muted).audioLevel, 0)
    }
    const tour = parseTour(JSON.stringify(raw))
    assert.equal(new Set(tour.cues.map((c) => c.scene)).size, tour.cues.length)
    const p = new TourPlayer(tour)
    assert.equal(p.position, 0)
    assert.equal(p.current.swirl, 37)
    assert.equal(p.tick(0.71), undefined)
    assert.ok(Math.abs(p.tick(0.4) - 0.11) < 1e-5)
    const one = p.current.scene
    p.advance()
    assert.notEqual(p.current.scene, one)
    p.seek(tour.cues.length - 1)
    assert.equal(p.next.scene, one)
  }
})

test('Showcase ends at the declared minute within one frame at every refresh rate', () => {
  for (const fps of [10, 24, 30, 60, 90, 144]) {
    const player = new TourPlayer(highlights(true))
    const track = new SlideTrack()
    let frame = 0
    for (; frame <= 61 * fps;) {
      frame++
      const dt = player.tick(1 / fps)
      if (dt === undefined) continue
      if (!player.next) break
      const result = track.advance(
        dt,
        sceneIndex(player.current.scene),
        player.current.settings,
        { ...player.current, hold: 0 },
        sceneIndex(player.next.scene),
        player.next.settings,
      )
      if (result.complete) player.advance()
    }
    assert.ok(Math.abs(frame / fps - 60) < 1 / fps + 1e-8, `${frame} frames at ${fps} Hz`)
  }
})

test('malformed settings are preserved on the shelf even when the payload is falsy', () => {
  for (const settings of [null, false, 0, '', [], {}]) {
    const broken = { ...example, cues: [{ ...example.cues[0], settings }] }
    assert.throws(() => parseTour(JSON.stringify(broken)))
    const shelf = tourShelf(JSON.stringify([broken, example]))
    assert.deepEqual(shelf.unavailable, [broken])
    assert.deepEqual(shelf.tours, [example])
  }
})

test('tour loop toggles preserve the dwell clock and never edit the library or cut off a return', () => {
  assert.ok(tours.every((t) => t.loop))
  const library = tours[0]
  const copy = structuredClone(library)
  const player = new TourPlayer(library)
  player.seek(library.cues.length - 1)
  player.tick(0.6)
  const remaining = player.holdRemaining
  player.setLoop(false)
  assert.equal(player.holdRemaining, remaining)
  assert.equal(player.next, undefined)
  assert.equal(player.remaining, remaining)
  assert.equal(parseTour(JSON.stringify(player.tour)).loop, false)
  player.setLoop(true)
  assert.equal(player.next, library.cues[0])
  player.depart()
  player.tick(0.1)
  player.setLoop(false)
  assert.equal(player.next, library.cues[0])
  player.advance()
  assert.equal(player.position, 0)
  player.seek(library.cues.length - 1)
  assert.equal(player.next, undefined)
  assert.deepEqual(library, copy)
})
