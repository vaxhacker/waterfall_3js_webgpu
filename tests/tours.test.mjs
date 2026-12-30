import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { measureHandoffs } from './studio-tours.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { presetIndex, formerScene, sceneConfig } from './src/sim/config'
      export * from './src/sim/tours'
      export * from './src/sim/tour-timing'
      export * from './src/sim/tour-scrub'
      export { videoTransitions } from './src/sim/switcher'
      export { tourURL, readTour } from './src/sim/share'
      export { reels } from './src/sim/reels'
      export { bowSource, bowAngle } from './src/sim/water-light'
      export { slideFront, slides } from './src/sim/rock-slide'
      export * from './src/sim/shot'
      export { inOneBreath } from './src/sim/in-one-breath'
      export { CameraRig } from './src/sim/camera'
      export { Simulation } from './src/sim/dynamics'
      export { airState } from './src/sim/environment'
      export { sessionPresets } from './src/sim/audio-design'
      export { dubNotes } from './src/sim/dub-sessions'
      export * from './src/sim/transition'
      export { present } from './src/ui/present'
      export { transitions, SlideTrack, morphTravel } from './src/sim/slides'
      export { morphTraces } from './src/ui/morph-traces'
      export { preset, presets } from './src/sim/settings'
      export { category } from './src/sim/gallery'
      export { tourFlashes } from './src/sim/flashes'
      export { modulate } from './src/sim/modulation'
      export { lanes, laneSettings, euclideanHit } from './src/sim/rhythm'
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
  shots, ShotPath, waterMark, CameraRig, Simulation, airState, inOneBreath, bowSource, bowAngle, slideFront, slides,
  positionShot, TourCursor, reels, videoTransitions, tourURL, readTour,
  sessionPresets,
  dubNotes,
  cue,
  cueSettings,
  parseTour, sceneConfig, tourConfig, tourEntry,
  atTime, liveOffset, tourTiming, trimHold, splitJoin,
  tourShelf,
  saveTour, cueView, compactTour, sameTour,
  preset, presets, modulate, presetIndex, formerScene, category, tourFlashes,
  lanes,
  laneSettings,
  euclideanHit,
  saverScenes,
  sceneIndex,
  SlideTrack,
  TourPlayer,
  tours,
  modeFields,
  morphTravel,
  morphTraces,
  morphRecipes,
  transitionClock,
  transitionFields,
  transitionUniforms,
  transitions,
  transitionDuration,
  present,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('scene and tour catalogs keep their own readers and reject workspace automation', () => {
  assert.equal(sceneConfig.scope, 'scene')
  assert.equal(tourConfig.scope, 'tour')
  assert.equal(sceneConfig.presets, presets)
  assert.equal(tourConfig.presets, tours)
  for (const tour of tours) {
    const saved = JSON.parse(JSON.stringify(tourEntry(tour)))
    assert.ok(sameTour(tour, tourConfig.read(saved)), tour.name)
  }
  const visit = preset(0)
  const target = 'workspace.layout.bars.tools.x'
  const scene = sceneConfig.read({ ...visit, [target]: .25 })
  assert.equal(Object.hasOwn(scene, target), false)
  for (const mask of [1, 2, 4, 8]) {
    assert.throws(() => sceneConfig.read({ ...visit, routes: { ...visit.routes, [target]: mask } }), /Invalid LFO route/)
  }
})

test('a new reel follows the existing tours and scenes', () => {
  assert.deepEqual(tours.slice(80, 89).map(tour => tour.name), [
    'Where the Tide Turns',
    'The Deer Were Here First',
    'Bring a Coat',
    'Eight Ways to Say No',
    'Once Around the Power Station',
    'Environments',
    'Dub at Low Water',
    'Night Glass FM',
    'Crossing Multnomah Creek',
  ])
  assert.equal(presetIndex('Multnomah Falls'), 86)
  assert.equal(presetIndex('Closed Until the Thaw'), 519)
})

const example = {
  name: 'Field notes',
  loop: false,
  cues: [
    cue('The Emerald Window', 2, 'Cascade morph', 0.5, 1.5),
    { ...cue('Victoria Falls', 10, 'Cut'), wait: true },
    cue('The Manta Garden', 3),
  ],
}

test('each show in the guide opens the named tour, including titles shared with a scene', async () => {
  const guide = await readFile('docs/GUIDE.md', 'utf8')
  const table = guide.split('| Tour | What happens |')[1].split('\n\n')[0]
  const shows = [...table.matchAll(/^\| \[([^\]]+)\]\(([^)]+)\)/gm)]
  assert.ok(shows.length > 0)
  for (const [, title, url] of shows) {
    const tour = await readTour(new URL(url).hash)
    assert.equal(tour.name, title)
    assert.equal(await tourURL(tour), url)
  }
})

test('a retired tour leaves its other scenes in the gallery and its bookmark opens a related tour', async () => {
  // Some scenes also belong to another tour. Only those should still appear in a show.
  const shared = new Map([
    ['Parallax at Dam Seven', ['Dub at Low Water']],
    ['Nothing on Channel Three', ['Dub at Low Water', 'Night Glass FM']],
    ['The Drowned Choir', ['Macro Sessions']],
    ['A Pocket of Air', ['Macro Sessions']],
    ['The Sun at Your Back', ['Macro Sessions']],
  ])
  for (const [name, code, target, titles] of [
    ['Minimalist', '1gi8xes', 'The Quiet Brush', [
      'The Sand Clock', 'Nothing but Rings',
    ]],
    ['In the Light', '1bvleg5', 'After Rain', [
      'The Two Operators', 'Sundog Passage', 'Parallax at Dam Seven', 'The Aperture Opens',
    ]],
    ['After Hours', '1on5a02', 'Midnight desktop', [
      'Green Screen at the End of the World', 'Nothing on Channel Three', 'Escape Key Observatory',
    ]],
    ['Moonfall', '1tiai4p', 'After dark', [
      'The Blue Inheritance', 'The Drowned Choir', 'A Crown for the Deep', 'The Last Ferryman',
    ]],
    ['Headwaters', '1aa6fur', 'Water study', [
      'The Last Bend', 'Clear Over the Lip', 'In the White Room', 'The Downstream Side',
    ]],
    ['Inside the Drop', '16c248b', 'Sugar House', [
      'One Step from the Edge', 'First Light in Amber', 'A Pocket of Air', 'Liquid Negative', 'The Sun at Your Back',
    ]],
  ]) {
    assert.ok(!tours.some(t => t.name === name), name)
    assert.deepEqual(presets.filter(p => category(p.name) === name).map(p => p.name), titles, name)
    const replacement = await readTour(`#t=${code}`)
    assert.equal(replacement.name, target)
    assert.ok(tours.includes(replacement))
    assert.ok(!tourFlashes(replacement), target)
    for (const scene of titles) {
      const shows = tours.filter(t => t.cues.some(c => c.scene === scene)).map(t => t.name)
      assert.deepEqual(shows, shared.get(scene) ?? [], scene)
      assert.equal(presets[sceneIndex(scene)].name, scene)
    }
  }
})

test('a saved tour with a retired title keeps its own stops and edits', async () => {
  const tour = {
    name: 'Minimalist', loop: false, format: 2, shots: [
      cue('Single Thread', 17, 'Cut'),
      { ...cue('Blue by Degrees', 16, 'Fade', 2), patch: { $mix: 1, flow: 7.25 } },
      cue('The Sand Clock', 18, 'Cut'),
    ],
  }
  const saved = tourShelf(JSON.stringify([tour])).tours[0]
  assert.equal(saved.name, 'Minimalist')
  assert.deepEqual(saved.cues.map(c => [c.scene, c.hold]), [
    ['Please Do Not Pull the Thread', 17], ['Ice Cathedral', 16], ['The Sand Clock', 18],
  ])
  assert.equal(saved.cues[1].settings.flow, 7.25)
  assert.equal(saved.cues[1].settings.terrainSeed, regressionScene({ preset, presetIndex, formerScene }, 'Blue by Degrees').terrainSeed)
  const url = new URL(await tourURL(saved))
  assert.match(url.hash, /^#tour=1\./)
  assert.ok(sameTour(saved, await readTour(url.hash)))
  assert.ok(sameTour(saved, tourShelf(saveTour(null, saved)).tours[0]))
})

test('older tour files keep automatic and custom panels on edited stops from a retired scene', () => {
  const name = 'The Diner at Light Speed'
  const settings = regressionScene({ preset, presetIndex, formerScene }, name)
  const custom = { wallpaper: 'Graphite', control: 'Slider', label: 'Masking tape' }
  const stop = cue(name, 15, 'Cut')
  const tour = parseTour(JSON.stringify({
    name: 'After Hours', loop: false, cues: [
      { ...stop, settings: { ...settings, flow: 7.25, macroLook: undefined } },
      { ...stop, settings: { ...settings, macroLook: custom } },
      stop,
    ],
  }))
  assert.ok(tour.cues.every(c => c.scene === 'Butter Beyond Orion'))
  assert.equal(tour.cues[0].settings.flow, 7.25)
  assert.deepEqual(tour.cues[0].settings.macroLook, { wallpaper: 'Champagne', control: 'Machined knob', label: 'Engraved' })
  assert.deepEqual(tour.cues[1].settings.macroLook, custom)
  assert.equal(tour.cues[2].settings, undefined)
  assert.ok(sameTour(tour, tourShelf(saveTour(null, tour)).tours[0]))
})

test('Last Call at the Pier stays on the waterfront and lands every cut on a bar', () => {
  const night = tours.find(t => t.name === 'Last Call at the Pier')
  const locations = ['Sodium Over the Cut', 'No Clocks Downstairs', 'The Pier Keeps Time']
  assert.ok(night?.loop)
  assert.deepEqual([...new Set(night.cues.map(c => c.scene))], locations)
  assert.equal(night.cues.length, 8)
  const { total, intervals } = tourTiming(night)
  const bar = 240 / 128
  assert.equal(total, 64 * bar)
  for (const { cue, end } of intervals) {
    const release = cue.mode === 'Cut' ? cue.cutRelease ?? 0 : 0
    assert.equal(cueSettings(cue, preset(0)).tempo, 128)
    assert.ok(Math.abs((end - release) / bar - Math.round(end / bar)) < 1e-8)
  }
})

test('The Low Ceiling of Morning keeps its rings visible across downbeats on each visit', () => {
  const tour = tours.find(t => t.name === 'A House Without a Roof')
  const morning = tour.cues.filter(c => c.scene === 'The Low Ceiling of Morning')
  assert.equal(morning.length, 3)
  for (const cue of morning) {
    const settings = cueSettings(cue, preset(0))
    const bar = 240 / settings.audioTempo
    let previous = modulate(settings, 0).rings
    for (let i = 1; i <= 2 * bar * 60; i++) {
      const rings = modulate(settings, i / 60).rings
      assert.ok(rings >= .9)
      assert.ok(Math.abs(rings - previous) < .005, 'ring opacity jumped at ' + i / 60)
      previous = rings
    }
    assert.ok(modulate(settings, bar).rings > modulate(settings, bar / 2).rings)
  }
})

test('a valley keeps its original cliffs and a tour can edit a single face', () => {
  const name = 'Sliding Rock', settings = preset(sceneIndex(name))
  const cliff = { cliffShore: 65, cliffBelly: -52, cliffTrees: 92, cliffLedges: 24, cliffCap: .38,
    cliffSeeps: 28, cliffCaves: 0, cliffShallows: 0 }
  const tour = { name: 'Look closer', loop: false, cues: [
    { ...cue(name), settings: { ...settings, ...cliff, cliffShore: 42 } },
    { ...cue(name), settings: { ...settings, ...cliff, cliffBelly: 0 } },
  ] }
  const text = saveTour(null, tour)
  const [a, b] = JSON.parse(text)[0].shots
  for (const key of Object.keys(cliff)) {
    assert.equal(Object.hasOwn(a.patch, key), key === 'cliffShore')
    assert.equal(Object.hasOwn(b.patch, key), key === 'cliffBelly')
  }
  const [first, second] = tourShelf(text).tours[0].cues
  assert.deepEqual(first.settings, tour.cues[0].settings)
  assert.deepEqual(second.settings, tour.cues[1].settings)
})

test('all directed tours fit in a single shelf and reopen with every camera and sound control intact', () => {
  const titles = new Set(reels.filter(reel => reel.cues).map(reel => reel.name))
  const directed = tours.filter(t => titles.has(t.name))
  assert.ok(directed.length >= 10)
  let saved = null
  for (const t of directed) {
    for (const c of t.cues) {
      const summary = cueView(c)
      if (!summary) continue
      assert.equal(summary.lightning, c.settings.lightning)
      assert.deepEqual(summary.routes, c.settings.routes)
    }
    saved = saveTour(saved, parseTour(JSON.stringify(t)))
  }
  assert.ok(saved.length < 128 * 1024)
  const { tours: loaded, unavailable } = tourShelf(saved)
  assert.deepEqual(unavailable, [])
  assert.equal(loaded.length, directed.length)
  for (const [i, t] of directed.entries()) {
    const copy = loaded.at(-1 - i)
    assert.deepEqual(structuredClone(copy), parseTour(JSON.stringify(t)))
    assert.deepEqual(parseTour(JSON.stringify(copy)), structuredClone(copy))
  }
})

test('saving a captured scene keeps unrelated, legacy and unreadable entries intact', () => {
  const base = example.cues[0]
  const settings = { ...preset(sceneIndex(base.scene)), flow: 2.137, hardFloor: true, audioLevel: 22 }
  const tour = { ...example, openMacros: true, cues: [{ ...base, settings }] }
  const legacy = { ...tour, name: 'Existing capture' }
  const future = { name: tour.name, format: 3, shots: [] }
  const initial = JSON.stringify([legacy, null, future, example])
  const saved = saveTour(initial, tour)
  assert.equal(JSON.parse(saved)[0].format, 2)
  // Unset settings are not written, so compare with what was stored.
  assert.deepEqual(JSON.parse(saved).slice(1), JSON.parse(initial).slice(0, 3))
  const { tours: loaded, unavailable } = tourShelf(saved)
  assert.deepEqual(unavailable, [null, future])
  assert.equal(loaded.length, 2)
  assert.ok(sameTour(loaded[0], tour))
  assert.deepEqual(loaded[0].cues[0].settings, settings)
  assert.deepEqual(compactTour(loaded[0]), compactTour(tour))
  assert.equal(saveTour(saved, tour), saved)
  assert.throws(() => saveTour('{', tour))
  assert.throws(() => saveTour('{}', tour))
  const shots = compactTour(tour).cues
  const invalid = [
    { ...shots[0], patch: { $mix: 77 } },
    { ...shots[0], patch: { $mix: 1, unknown: true } },
    { ...shots[0], patch: { $mix: 1, flow: -999 } },
    { ...shots[0], patch: { $mix: 1, routes: { unknown: 1 } } },
    { ...shots[0], settings },
  ].map(shot => ({ name: tour.name, loop: false, format: 2, shots: [shot] }))
  assert.deepEqual(tourShelf(JSON.stringify(invalid)), { tours: [], unavailable: JSON.parse(JSON.stringify(invalid)) })
})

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

test('all factory tours keep the listening level, including zero', () => {
  for (const tour of tours) {
    const master = { ...preset(0), audioLevel: 0 }
    for (const c of tour.cues) {
      assert.equal(c.keepVolume, true, `${tour.name} / ${c.scene}`)
      assert.equal(cueSettings(c, master).audioLevel, 0)
    }
  }
  const authored = { ...cue('Hidden Sanctuary'), settings: { ...preset(0), audioLevel: 28 } }
  assert.equal(cueSettings(authored, preset(0)).audioLevel, 28)
})

test('Briarfall withholds the abbey bell and brings it back above the original drone', () => {
  const tour = tours.find((t) => t.name === 'The Bell of Briarfall')
  const at = (i) => cueSettings(tour.cues.at(i), { ...preset(0), audioLevel: 17 })
  const opening = at(0), toll = at(2), peal = at(-1)
  assert.equal(opening.audioBells, 0)
  assert.ok(opening.audioPad > 0)
  assert.equal(laneSettings(toll, 1).instrument, 'Water tap')
  assert.ok(peal.audioBells > toll.audioBells)
  assert.equal(peal.audioRoot / opening.audioRoot, 1.5)
  assert.equal(peal.audioLevel, 17)
})

test('the score follows the visible counts in the chalk bands, ribs and helical stream', () => {
  const settings = name => regressionScene({ preset, presetIndex, formerScene }, name)
  const figures = (name) => {
    const s = settings(name)
    assert.ok(s.audioEuclid && !s.audioMixRingsMute)
    return lanes.map((id) => laneSettings(s, id)).filter((p) => p.pulses && p.level).map((p) => {
      const hits = Array.from({ length: p.steps }, (_, step) => euclideanHit(step, p)).filter(Boolean)
      return [p.instrument, hits.length]
    })
  }
  const chalk = 'Three Measures of Chalk'
  const spine = 'The Singing Spine'
  assert.deepEqual(figures(chalk), [['Glass', settings(chalk).fallBands]])
  assert.deepEqual(figures(spine), [['Glass', settings(spine).machineRibs]])
  assert.deepEqual(figures('Helical Spring'), [['Glass', 2], ['Water tap', 3]])
  const kiln = settings('Kiln Run')
  assert.ok(kiln.audioPulse > 0)
  assert.equal(kiln.audioTempo, kiln.tempo)
})

test('the motel beat returns after distinct scenes on the 120 BPM grid', () => {
  const tour = tours.find((t) => t.name === 'Hotline Broward County')
  const parts = tour.cues.map((c) => cueSettings(c, preset(0)))
  for (const s of parts) {
    assert.ok(s.audioBeat > 0 && !s.audioMixDrumsMute)
    assert.equal(s.audioTempo, 120)
    assert.equal(s.audioTempo, s.tempo)
  }
  assert.equal(parts[0].audioBreakPattern, parts.at(-1).audioBreakPattern)
  assert.equal(parts[0].audioBreakRate, parts.at(-1).audioBreakRate)
  assert.equal(new Set(parts.slice(0, 6).map((s) => s.audioBreakPattern)).size, 6)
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

test('named tours include directed cameras, and Midnight desktop visits every saver once', () => {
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

test('selecting a held tour keeps its first scene until Play, even with loud input', () => {
  const tour = tours.find(t=>t.name==='Chasing daylight')
  assert.ok(tour)
  const player = new TourPlayer(tour, true)
  for (let i=0;i<360;i++) player.tick(1, 1)
  assert.equal(player.position, 0)
  assert.equal(player.elapsedHold, 0)
  player.toggleHold()
  player.tick(1)
  assert.equal(player.elapsedHold, 1)
  assert.ok(!tours.some(t => ['Showcase','Gallery slideshow','Shuffled gallery'].includes(t.name)))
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
  player.setFollow({ loop: false })
  assert.equal(player.holdRemaining, remaining)
  assert.equal(player.next, undefined)
  assert.equal(player.remaining, remaining)
  assert.equal(parseTour(JSON.stringify(player.tour)).loop, false)
  player.setFollow({ loop: true })
  assert.equal(player.next, library.cues[0])
  player.depart()
  player.tick(0.1)
  player.setFollow({ loop: false })
  assert.equal(player.next, library.cues[0])
  player.advance()
  assert.equal(player.position, 0)
  player.seek(library.cues.length - 1)
  assert.equal(player.next, undefined)
  assert.deepEqual(library, copy)
})

test('Hold the drop hears a new attack only inside the final window, then carries the real overshoot', () => {
  const tour = parseTour(JSON.stringify({
    ...example,
    cues: example.cues.map(c => ({ ...c, wait: false, accentWindow: 0.75 })),
  }))
  const p = new TourPlayer(tour)
  assert.equal(p.tick(1.2, 2), undefined)
  assert.equal(p.tick(0.05, 3), undefined, 'ignore attack sampled before window')
  assert.equal(p.listening, true)
  assert.equal(p.tick(0.1, 3), undefined, 'a sustained level is not a new beat')
  assert.equal(p.tick(0.04, 4), 0)
  assert.equal(p.remaining, 2)
  assert.equal(p.tick(2.025, 5), 2.025)
  p.advance()
  assert.ok(Math.abs(p.holdRemaining - 9.975) < 1e-9)
  p.seek(2)
  assert.equal(p.tick(2.7, 10), undefined)
  assert.equal(p.tick(0.25, 11), undefined, 'never shorten a terminal cue')
  assert.equal(p.tick(0.05, 11), 0)
})

test('Hold the drop cannot stall on missing input, silence, reconnect, pause or a late attack', () => {
  for (const muted of [true, false]) {
    const p = new TourPlayer({ ...example, cues: example.cues.map(c => ({ ...c, accentWindow: 1 })) })
    p.tick(1, 100)
    p.toggleHold()
    assert.equal(p.tick(20, 101), undefined)
    p.toggleHold()
    assert.equal(p.tick(0.25, 102), undefined)
    p.disarm()
    assert.equal(p.tick(0.25, 103), undefined)
    assert.equal(p.tick(0.25, undefined), undefined)
    assert.equal(p.tick(0.125, muted ? undefined : 109), undefined)
    assert.equal(p.tick(0.25, muted ? undefined : 110), 0.125)
  }
  const p = new TourPlayer(example)
  p.tick(1.75, 4)
  assert.equal(p.tick(0.125, 5), undefined, 'off by default')
  assert.equal(p.tick(0.125, 6), 0)
  for (const accentWindow of [null, -1, 5.01, '1', true]) {
    assert.throws(() => parseTour(JSON.stringify({ ...example, cues:[{ ...example.cues[0], accentWindow }] })))
  }
})

test('all shot paths are frame-rate independent, resumable and give way to reduced motion', () => {
  const s = preset(0)
  const { cues } = parseTour(JSON.stringify({ ...example, cues: Object.values(shots).map(shot=>({ ...example.cues[0],shot })) }))
  function run(shot,n,reduced=false) {
    let path = new ShotPath()
    const rig = new CameraRig()
    rig.frame(s)
    rig.reducedMotion = reduced
    for(let i=0;i<n;i++){
      if(i===n/2) path = new ShotPath()
      path.advance(rig,s,shot,i/n,(i+1)/n)
    }
    return [rig.radius,rig.pitch,rig.yaw,...rig.target.toArray()]
  }
  for(const {shot} of cues) {
    const one = run(shot,1)
    const many = run(shot,240)
    for (const [i, v] of one.entries()) assert.ok(Number.isFinite(v) && Math.abs(many[i] - v) < 1e-9)
    assert.deepEqual(run(shot,30,true),run(shot,0))
    assert.notDeepEqual(one,run(shot,0))
  }
  const timed = { ...shots['Into the spray'],start:35,finish:75 }
  const path = new ShotPath(), rig = new CameraRig()
  rig.frame(s)
  const initial = rig.radius
  path.advance(rig,s,timed,0,.3)
  assert.equal(rig.radius,initial)
  rig.zoom(10)
  const manual = rig.radius
  path.advance(rig,s,timed,.3,.75)
  const end = rig.radius
  assert.ok(Math.abs(end-manual*.36)<1e-9)
  path.advance(rig,s,timed,.75,1)
  assert.equal(rig.radius,end)
  for (const shot of [null, {}, {...timed,start:75}, {...timed,tilt:-90},{...timed,target:'Foo'}, {...timed,push:null}]) {
    assert.throws(()=>parseTour(JSON.stringify({...example,cues:[{ ...example.cues[0],shot }]})))
  }
})

test('water landmarks track the same physical landing as the pool and are safe for a closed tap', () => {
  const s = { ...preset(0), freeze:0, flow:10.5, riverEnabled:false, waterfallShape:'Curtain',fallStrength:0, reach:1,jetLaunch:0,wind:0 }
  const hit=waterMark(s,'Impact')
  assert.ok(Math.abs(hit.x + .53)<1e-8 && Math.abs(hit.z + .91)<1e-8)
  const shifted=waterMark({...s,wind:1},'Impact')
  assert.ok(Math.abs(shifted.x - hit.x - .38)<1e-8)
  for(const kind of ['Impact','Lip'])
    for(const waterfallShape of ['Horseshoe','Victoria','Latourell','Multnomah'])
      for(const u of [-1,0,1])
        assert.ok(waterMark({...s,waterfallShape,freeze:100,flow:0,riverEnabled:true},kind,u).toArray().every(Number.isFinite))
})

test('In One Breath remains an editable named tour at preset zero', () => {
  const opening = tours.find(t=>t.name===inOneBreath.name)
  assert.equal(sceneIndex(opening.cues[0].scene),0)
  assert.ok(opening.loop && opening.cues.every(c=>c.keepVolume && c.shot))
  assert.ok(opening.cues.some(c=>c.mode==='Match'))
  assert.deepEqual(parseTour(JSON.stringify(opening)),opening)

})

test('timeline counts each exit once, preserves a disabled final exit and keeps a fade balanced', () => {
  const cues = [
    cue('Multnomah Falls', 8, 'Soft morph', 1, 1),
    cue('Victoria Falls', 10, 'Fade', .5, 1.5),
    cue('Latourell Falls', 8, 'Cut'),
  ]
  const draft = { name: 'Three falls', loop: false, cues }
  const timing = tourTiming(draft)
  assert.equal(timing.total, 30)
  assert.deepEqual(timing.intervals.map(c => [c.start, c.exit, c.end]), [[0,8,10],[10,20,22],[22,30,30]])
  assert.deepEqual([0,8,10,20.5,22,30].map(t => atTime(timing, t).index), [0,0,1,1,2,2])
  assert.deepEqual(splitJoin(cues[1], 1), { out: 1, in: 1 })
  assert.deepEqual(splitJoin({ out: 9, in: 8 }, 12), { out: 10, in: 7 })
  assert.deepEqual(splitJoin({ out: 9, in: 8 }, 1), { out: 7, in: 10 })
  assert.equal(trimHold(cues[0], -1), 0)
  assert.equal(trimHold(cues[1], -1), 1)
  assert.equal(trimHold(cues[1], 999), 180)
  cues[2].cutFlash = 5
  cues[2].cutRelease = .75
  assert.equal(tourTiming(draft).total, 30)
  assert.equal(tourTiming({ ...draft, loop: true }).total, 30.75)
  assert.equal(tourTiming({ ...draft, cues: [{...cues[0],hold:0}] }).total, 0)
})

// In a blend every number moves in both scenes, and kinds stay with their scene.
const seen = stop => cueView(stop) ?? preset(sceneIndex(stop.scene))
const blends = (tour) => {
  const views = tour.cues.map(seen)
  return tour.cues.flatMap((cue, i) => /morph|Match/.test(cue.mode)
    ? [{ cue, before: tour.cues.at(i - 1), from: views[i], to: views[(i + 1) % views.length] }]
    : [])
}

test('a blend shows no planet or moon that is in neither scene', () => {
  // The style of a stop between two planets or moons can only match one of them.
  const between = ['Opening night: The Sunken Sun', 'Orbital drift: Two Oceans', 'After dark: Firefly Garden']
  const bodies = [
    ['planetType', s => s.orreryEnabled ? s.orreryPlanetRadius : s.planet],
    ['moonType', s => s.orreryEnabled ? s.orreryMoonRadius : s.moon],
  ]
  const strangers = tours.flatMap(tour => blends(tour).flatMap(({ cue, from, to }) => bodies
    .filter(([style, size]) => from[style] !== to[style] && size(from) > 0 !== size(to) > 0)
    .map(() => `${tour.name}: ${cue.scene}`)))
  assert.deepEqual(strangers, between)
})

test('no pattern races through a blend into a scene that has another speed', () => {
  const patterns = {
    effect: [s => s.demo !== 'Off' && s.demoMix > 0.1, s => s.demoRate],
    bend: [s => s.pattern !== 'None' && s.amplitude > 0.05, s => s.rate * s.pi * 2],
    pulse: [s => s.look === 'Pulse', s => s.pulseRate * Math.PI * 2],
    fractal: [s => s.julia > 0.05, s => s.detailDrift],
  }
  const racing = tours.flatMap(tour => blends(tour).flatMap(({ cue, before, from, to }) =>
    Object.entries(patterns).flatMap(([name, [shown, speed]]) => {
      if (!shown(from)) return []
      const seconds = cue.hold + before.in + (before.mode === 'Cut' ? 0 : before.out)
      const extra = Math.abs(speed(to) - speed(from)) * seconds * 1.5 / (cue.out + cue.in)
      return extra > 2 ? [`${tour.name}: ${cue.scene}, ${name}, ${extra.toFixed(1)} rad/s`] : []
    })))
  assert.deepEqual(racing, [])
})

test('all built-in timelines match player hold and departure clocks', () => {
  for (const tour of tours) {
    const { intervals, total, waits } = tourTiming(tour)
    const player = new TourPlayer(tour)
    assert.equal(waits, tour.cues.some(c => c.wait))
    for (const item of intervals) {
      assert.equal(player.position, item.index)
      assert.ok(Math.abs(player.remaining - (item.end - item.start)) < 1e-9, tour.name)
      if (player.held) player.toggleHold()
      player.tick(item.cue.hold + item.duration)
      assert.equal(player.remaining, 0)
      if (player.next) player.advance()
    }
    assert.equal(total, intervals.at(-1).end)
  }
})

test('Random Follow keeps the last hold on the ruler clock when the next tour is queued', () => {
  const last = cue('Victoria Falls', 10, 'Soft morph', 1, 2)
  const tour = { name: 'Follow', loop: false, after: {}, cues: [last] }
  const player = new TourPlayer(tour)
  const [item] = tourTiming(tour).intervals
  player.tick(5)
  assert.equal(liveOffset(player, item), 5)
  player.follow = { tour: example, exit: last }
  assert.equal(liveOffset(player, item), 5)
  player.playAt(0, 8)
  player.playAt(0, liveOffset(player, item))
  assert.equal(player.elapsedHold, 8)
  player.tick(2.5)
  assert.equal(player.tour, example)
  assert.equal(liveOffset(player, tourTiming(example).intervals[0]), 0)

  const loop = new TourPlayer({ ...tour, after: undefined, loop: true })
  loop.tick(11)
  assert.equal(liveOffset(loop, tourTiming(loop.tour).intervals[0]), 11)
  assert.equal(liveOffset({ entering: false, progress: .8 }, item), 8)
})

test('playhead addresses any hold or transition without reapplying elapsed time', () => {
  const from = sceneIndex(example.cues[0].scene)
  const to = sceneIndex(example.cues[1].scene)
  for (const mode of Object.keys(transitions)) {
    const start = { ...example.cues[0], mode, wait: true }
    const player = new TourPlayer({ ...example, cues: [start, ...example.cues.slice(1)] }, true)
    assert.equal(player.playAt(0, 1.25), true)
    assert.equal(player.held, false)
    assert.equal(player.holdRemaining, .75)
    assert.equal(player.tick(.5), undefined)
    assert.equal(player.tick(.25), 0)
    const exit = transitionDuration(start)
    const half = exit / 2
    assert.ok(player.playAt(0, start.hold + half))
    assert.equal(player.elapsedHold, start.hold)
    const t = player.tick(0)
    assert.ok(Math.abs(t - half) < 1e-10, mode)
    assert.equal(player.departing, true)
    const slide = new SlideTrack()
    const state = slide.advance(t, from, preset(from), { ...start, hold: 0 }, to, cueSettings(player.next, preset(from)))
    assert.equal(state.complete, exit === 0, mode)
    assert.equal(player.tick(.01), .01)
    assert.ok(player.playAt(0, 1000000))
    assert.equal(player.remaining, 0)
    assert.ok(Math.abs(player.tick(0) - exit) < 1e-10)
    player.advance()
    assert.equal(player.position, 1)
    assert.equal(player.held, true, 'the next programmed wait survives a jump')
  }
})

test('the cursor samples every exit in both directions on the playback clock', () => {
  const display = { ...preset(0), audioLevel: 14, quality: 'Low' }
  const cursor = new TourCursor(display)
  for (const mode of Object.keys(transitions)) {
    const first = { ...example.cues[0], mode, keepVolume: true, ...(mode === 'Cut' ? { cutZoom: 12, cutRelease: .45 } : {}) }
    const tour = { ...example, cues: [first, ...example.cues.slice(1)] }
    const duration = transitionDuration(first)
    const at = fraction => cursor.sample({ tour, index: 0, offset: first.hold + fraction * duration })
    assert.equal(at(-.25).frame, undefined)
    assert.equal(at(.75).base.audioLevel, 14)
    assert.equal(at(.75).frame.target.quality, 'Low')
    const before = at(.25)
    const after = at(.75)
    const playback = new TourPlayer(tour)
    playback.playAt(0, after.offset)
    const shot = new SlideTrack().advance(playback.tick(0), sceneIndex(first.scene), after.base,
      { ...first, hold: 0 }, sceneIndex(playback.next.scene), cueSettings(playback.next, display))
    assert.deepEqual(after.frame, shot, mode)
    assert.deepEqual(at(.25), before, `reverse ${mode}`)
    assert.ok(at(1).frame.complete, mode)
  }
  const at = (tour, offset) => cursor.sample({ tour, index: 2, offset })
  assert.equal(at(example, 3).frame, undefined)
  assert.equal(at({ ...example, loop: true }, 3).frame.progress, 0)
  assert.ok(!at(example, NaN) && !at(example, -1))
})

test('revisiting a marker restores shot, water travel, camera, LFO and partner clocks', () => {
  let cleared = 0
  const mossGrowth = { clear: () => { cleared++ } }
  const world = () => ({ camera: new CameraRig(), sim: { mossGrowth }, arriving: null })
  const stage = { ...world(), arriving: world() }
  const path = new ShotPath()
  const tour = structuredClone(inOneBreath)
  const source = tour.cues[0]
  source.settings = { ...preset(sceneIndex(source.scene)), drift: .5, timeScale: .25, path: 'Drift' }
  const cursor = new TourCursor(preset(0))
  const sample = offset => {
    const { cue, base, frame } = cursor.sample({ tour, index: 0, offset })
    positionShot(stage, path, cue, base, offset, frame)
    const { camera, sim } = stage
    return { radius: camera.radius, angle: camera.yaw, target: camera.target.toArray(),
      clock: camera.clock, arrival: camera.arrival, ...sim }
  }
  const point = sample(1)
  assert.equal(cleared, 1, 'Moss grown before a jump does not come along')
  const later = sample(5)
  assert.ok(later.radius < point.radius)
  assert.equal(later.clock, 2.5)
  assert.equal(later.time, 1.25)
  assert.equal(later.signalTime, 5)
  assert.equal(later.arrival, 5)
  const rig = stage.camera
  assert.equal(rig.advance(.1, source.settings, new Set(), true), false)
  assert.equal(rig.arrival, 5)
  assert.equal(rig.clock, 2.5)
  assert.equal(rig.advance(.1, source.settings, new Set(['a']), true), true)
  assert.equal(rig.clock, 2.5)
  sample(7)
  assert.equal(stage.arriving.sim.signalTime, 1)
  assert.equal(stage.arriving.camera.arrival, 1)
  assert.deepEqual(sample(1), point)
  source.mode = 'Fade'
  assert.ok(Math.abs(sample(7.4).signalTime - .25) < 1e-8)
  stage.camera.reducedMotion = true
  assert.equal(sample(1).radius, sample(5).radius)
})

test('seeking across the end of an entrance keeps the world running and starts the shot at zero', () => {
  const world = () => ({ camera: new CameraRig(), sim: { mossGrowth: { clear() {} } }, arriving: null })
  const stage = { ...world(), arriving: world() }
  const cursor = new TourCursor(preset(0)), path = new ShotPath()
  const settings = { ...preset(0), path: 'Orbit', drift: .3, timeScale: .25, frameRadius: 14 }
  const second = { ...example.cues[1], settings, shot: shots['Slow push'] }
  for (const [mode, age] of [['Fade', 2], ['Soft morph', 2.5], ['Cut', .4], ['Cut', 0]]) {
    const first = { ...example.cues[0], mode, hold: 4, out: .5, in: 2, cutZoom: age ? 12 : 0, cutRelease: .4 }
    const tour = { ...example, cues: [first, second] }
    const timing = tourTiming(tour)
    const visit = seconds => {
      const { index, start } = atTime(timing, seconds)
      const { cue, previous, base, offset, frame } = cursor.sample({ tour, index, offset: seconds - start })
      positionShot(stage, path, cue, base, offset, frame, previous)
      return frame && !frame.swap ? stage.arriving : stage
    }
    const boundary = timing.intervals[1].start
    for (const delta of age ? [-.01, 0, .01, 0, -.01] : [0, .01]) {
      const { sim, camera } = visit(boundary + delta)
      assert.ok(Math.abs(sim.signalTime - (age + delta)) < 1e-8, mode)
      assert.equal(sim.time, sim.signalTime * settings.timeScale)
      assert.equal(camera.clock, sim.signalTime * settings.drift)
      if (!delta) assert.equal(camera.radius, settings.frameRadius)
    }
    assert.equal(visit(0).camera.arrival, 0)
  }
})

test('a seek leaves a river still that the weather has frozen', () => {
  const base = { ...preset(0), riverEnabled: true, riverLinked: false, riverVelocity: 1.2, timeScale: 1, freeze: 0, iceHours: 0, iceGrowth: 0 }
  const frozen = { ...base, seasonStrength: 10, airTemp: -12, iceHours: 100 }
  const previous = { ...example.cues[0], mode: 'Soft morph', out: 0, in: 3 }
  const travel = settings => {
    const world = { camera: new CameraRig(), sim: { mossGrowth: { clear() {} } }, arriving: null }
    positionShot(world, new ShotPath(), { ...example.cues[1], settings }, settings, 0, undefined, previous)
    return world.sim.riverTravel
  }
  assert.ok(Math.abs(travel(base) - 3.6) < 1e-8)
  assert.equal(travel(frozen), 0)
})

test('a seek through changing weather follows live playback and never moves the river backward', () => {
  const base = { ...preset(0), riverEnabled: true, riverLinked: false, riverVelocity: 1.2, timeScale: 1, freeze: 0, iceHours: 0, iceGrowth: 0 }
  const weathers = {
    'ice that grows': { airTemp: -12, iceGrowth: 6 },
    'ice that grows on a linked river': { airTemp: -12, iceGrowth: 6, riverLinked: true, fallDirection: 1 },
    'short seasons': { seasonStrength: 100, seasonLength: 12 },
    'seasons over old ice': { seasonStrength: 60, seasonLength: 30, iceHours: 3, iceGrowth: 1 },
    'no weather': {},
    'the last moments before a thaw': { riverVelocity: 8, freeze: 100, iceHours: 240, seasonStrength: 100, seasonLength: 14 },
    'fast seasons and a fast river': { riverVelocity: 4, freeze: 100, iceHours: 240, seasonStrength: 100, seasonLength: 12 },
    'a sheltered river that never quite stops': { riverVelocity: 8, freeze: 95, iceColumn: .05, iceHours: 240, seasonStrength: 100, seasonLength: 12 },
  }
  for (const [name, patch] of Object.entries(weathers)) {
    const settings = Object.freeze({ ...base, ...patch })
    const seek = offset => {
      const world = { camera: new CameraRig(), sim: { mossGrowth: { clear() {} } }, arriving: null }
      positionShot(world, new ShotPath(), { ...example.cues[0], hold: 100 }, settings, offset)
      return world.sim.riverTravel
    }
    if (settings.freeze === 100) {
      let frozen = 0, thawed = settings.seasonLength / 2
      while (thawed - frozen > 1e-4) {
        const at = (frozen + thawed) / 2
        if (airState(settings, at).freeze === 100) frozen = at
        else thawed = at
      }
      assert.ok(frozen > 1)
      assert.equal(seek(frozen), 0, `${name}: still frozen at ${frozen} s`)
    }
    let last = 0
    for (let at = 0; at <= 26; at += .13) {
      const travel = seek(at)
      assert.ok(travel >= last, `${name}: ${travel} m at ${at} s is less than ${last} m before it`)
      last = travel
    }
    const live = new Simulation()
    // Live steps are the slow part of this test. An error would add up most in the fast river.
    for (let n = 1; n <= (settings.riverVelocity === 4 ? 720 : 420); n++) {
      live.advance(1 / 30, airState(settings, live.time))
      if (n % 10) continue
      const travel = seek(live.time)
      // Playback keeps the speed from the start of each step.
      const slack = .05 + .01 * live.riverTravel + settings.riverVelocity / 30
      assert.ok(Math.abs(travel - live.riverTravel) < slack, `${name}: ${travel} m and live ${live.riverTravel} m at ${live.time} s`)
    }
  }
})

test('a bad ruler event never interrupts the current shot, and wrap belongs to looping tours only', () => {
  const player = new TourPlayer(example)
  assert.ok(player.playAt(1, 2.75))
  for (const [index, offset] of [[1,NaN],[1,Infinity],[0,-Infinity],[.5,1],[-1,0],[3,0]]) {
    assert.equal(player.playAt(index, offset), false)
    assert.equal(player.position, 1)
    assert.equal(player.elapsedHold, 2.75)
    assert.equal(player.held, false)
  }
  assert.ok(player.playAt(2,-1))
  assert.equal(player.elapsedHold, 0)
  assert.ok(player.playAt(2,999))
  assert.equal(player.tick(0), 0)
  assert.equal(player.next, undefined)
  player.setFollow({ loop: true })
  assert.ok(player.playAt(2,999))
  assert.equal(player.next, example.cues[0])
  assert.ok(Math.abs(player.tick(0) - transitionDuration(player.current)) < 1e-10)
  player.advance()
  assert.equal(player.position, 0)
})

test('Morpheus and playback share the cue clock with zero, one or two timed halves', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) {
    for (const [out, entrance] of [[0,0],[0,1.9],[0.2,0],[2.7,0.6],[0.1,10],[10,10]]) {
      const options = { mode, hold: 6, out, in: entrance }
      const total = out + entrance
      const phases = Array.from({length: 101}, (_, i) => transitionClock(options, i / 100 * total).progress)
      assert.equal(phases[0], total ? 0 : 1)
      assert.equal(phases.at(-1), 1)
      assert.ok(phases.every((p,i) => p >= (phases[i-1] ?? 0) && p <= 1))
      if (out && entrance) assert.equal(transitionClock(options, out).progress, .5)
      else if (total) assert.equal(phases[50], .5)
    }
  }
  assert.equal(morphTravel(.2, .6, 1), 0)
  assert.equal(morphTravel(.2, .6, 0), .5)
  assert.equal(morphTravel(.6, .6, 0), 1)
  assert.ok(morphTravel(.6, .6, .5) > morphTravel(.6, .6, 1))
})

test('Morpheus traces follow every shape control, preserve the cue and meet at the endpoints', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) {
    const cue = Object.freeze({ mode, hold: 3, out: 1.5, in: 0.75 })
    const base = morphTraces(cue)
    assert.equal(base.curves.length, mode === 'Cascade morph' ? 3 : 1)
    for (const key of modeFields[mode]) {
      for (const value of [transitionFields[key].min, transitionFields[key].max]) {
        const shape = morphTraces({ ...cue, [key]: value })
        if (value !== transitionFields[key].initial) assert.notDeepEqual(shape, base, key)
      }
    }
    for (const recipe of [ {}, ...Object.values(morphRecipes)]) {
      for (const [out, entrance] of [[0,0],[0,2],[3,0],[2,1]]) {
        const scope = morphTraces(Object.freeze({ ...cue, ...recipe, out, in: entrance }))
        for (const d of [...scope.curves, ...scope.streams]) {
          assert.match(d, /^M0,56\.00 .*300,8\.00$/)
          assert.doesNotMatch(d, /NaN|Infinity/)
        }
      }
    }
  }
})

test('video exits round-trip as a choice of the outgoing cue, even when a scene repeats', async () => {
  const stop = { ...example.cues[0], mode: 'Video transition', wait: true, keepVolume: true, accentWindow: .25 }
  const custom = { ...preset(sceneIndex(stop.scene)), vtChroma: 75 }
  const made = { ...example, cues: [{ ...stop, video: { name: 'Heart', x: 15, soft: 7 } },
    { ...stop, video: { name: 'Page peel' }, settings: custom }, example.cues[2]] }
  const round = parseTour(JSON.stringify(made))
  assert.equal(sameTour(made, round), true)
  const shelf = saveTour(null, round)
  assert.equal(JSON.parse(shelf)[0].format, 2)
  assert.equal(sameTour(made, tourShelf(shelf).tours[0]), true)
  const url = await tourURL(round, 'https://example.org/')
  assert.ok(sameTour(made, await readTour(new URL(url).hash)))
  round.cues[0].video.x++
  assert.equal(sameTour(made, round), false)
  const one = (video, mode = 'Video transition') => JSON.stringify({ ...made, cues: [{ ...stop, mode, video }] })
  for (const video of [null, undefined, {}, { name: 'Inset' }, { name: 'Chroma key' }, { name: 'Luma key' },
    { name: 'Clock', beats: 1 }, { name: 'Toast', x: 30 }, { name: 'Circle', y: 101 }, { name: 'Future' }])
    assert.throws(() => parseTour(one(video)))
  assert.throws(() => parseTour(one({ name: 'Across' }, 'Wipe')))
  assert.throws(() => parseTour(JSON.stringify({ ...example, after: { morph: made.cues[0] } })))
})

test('all finite video styles keep settings separate, follow the Out/In split and promote B once', () => {
  const a = { ...preset(0), vtFeedback: 88 }, b = { ...preset(1), vtFeedback: 20 }
  for (const name of videoTransitions) for (const [out, timeIn] of [[1, 2], [1, 0], [0, 1], [0, 0]]) {
    const options = { mode: 'Video transition', video: { name }, hold: 0, out, in: timeIn }
    const track = new SlideTrack()
    const length = out + timeIn
    const half = out && timeIn ? out : length / 2
    if (length) {
      const frame = track.advance(half, 0, a, options, 1, b)
      assert.equal(frame.progress, .5)
      assert.equal(frame.visibility, 1)
      assert.equal(frame.swap, false)
      assert.equal(frame.settings, a)
      assert.equal(frame.target, b)
      assert.equal(frame.switcher.name, name)
    }
    const end = track.advance(length - half, 0, a, options, 1, b)
    assert.equal(end.settings, b)
    assert.equal(end.swap, true)
    assert.equal(end.complete, true)
    assert.equal(end.index, 1)
    assert.equal(end.progress, 1)
    assert.equal(track.active, false)
  }
})

test('picture fades share the hold clock with scrubbing, preserve length and leave legacy files alone', async () => {
  const shown = { ...example, fadeIn: 1, fadeOut: 2 }
  const player = new TourPlayer(shown), cursor = new TourCursor(preset(0))
  assert.equal(tourTiming(shown).total, tourTiming(example).total)
  assert.ok(!sameTour(shown, example))
  assert.ok(sameTour(shown, tourShelf(saveTour(null, shown)).tours[0]))
  assert.ok(sameTour(shown, await readTour(new URL(await tourURL(shown, 'https://example.org')).hash)))
  assert.deepEqual(parseTour(JSON.stringify({ ...example, fadeIn: 0, fadeOut: 0 })), example)
  for (const seconds of [11, -.1, null, '1']) assert.throws(() => parseTour(JSON.stringify({ ...example, fadeIn: seconds })))
  for (const [index, offset, amount] of [[0, 0, 1], [0, .5, .5], [0, 1, 0], [0, 2.2, 0], [2, 1, 0], [2, 2, .5], [2, 3, 1]]) {
    player.playAt(index, offset)
    assert.equal(player.blackout, amount)
    assert.equal(cursor.sample({ tour: shown, index, offset }).blackout, amount)
  }
  player.tick(.1)
  assert.ok(player.ended && player.held)
  assert.equal(player.tick(5), undefined)
  assert.equal(player.blackout, 1)
  player.seek(1)
  assert.ok(!player.ended)
  assert.equal(player.blackout, 0)
})

test('short shows reach full brightness once, waits can see the picture and loop wraps never fade', () => {
  const show = { ...example, cues: [cue('Victoria Falls', 1, 'Soft morph', 1, 1)], fadeIn: 2, fadeOut: 2 }
  const single = new TourPlayer(show)
  for (const amount of [.5, 0, .5, 1]) {
    single.tick(.25)
    assert.equal(single.blackout, amount)
  }
  const loop = new TourPlayer({ ...show, loop: true }, true)
  assert.equal(loop.blackout, 0)
  loop.toggleHold()
  assert.equal(loop.blackout, 1)
  loop.tick(1)
  assert.equal(loop.blackout, 0)
  loop.tick(2)
  loop.advance()
  assert.equal(loop.blackout, 0)
  assert.ok(!loop.ended)
  const followed = new TourPlayer(show)
  followed.follow = { tour: show, exit: show.cues[0] }
  followed.tick(1)
  assert.equal(followed.blackout, 0)
  followed.tick(2)
  followed.advance()
  assert.equal(followed.blackout, 0)
})

test('surface tours pair each wide view with a sharp material study', () => {
  function studies(name, beds) {
    const reel = tours.find(t => t.name === name)
    assert.equal(reel.loop, true)
    assert.equal(tourTiming(reel).total, beds.length * 20)
    const frames = reel.cues.map(c => preset(sceneIndex(c.scene)))
    assert.deepEqual(frames.map(s => s.bed), beds.flatMap(bed => [bed, bed]))
    return beds.map((bed, i) => {
      const pair = frames.slice(2 * i, 2 * i + 2)
      const close = pair.find(s => s.path === 'Manual')
      const wide = pair.find(s => s.path !== 'Manual')
      assert.ok(close.frameRadius < wide.frameRadius && close.fov < wide.fov, bed)
      assert.equal(close.aperture, 0)
      assert.equal(close.terrainSeed, wide.terrainSeed)
      return close
    })
  }
  const stones = studies('The River Collects Rocks', ['Travertine', 'Rose granite', 'Malachite', 'Blue agate'])
  for (const i of [0, 2]) {
    for (const key of ['frameX', 'frameY', 'frameZ', 'frameYaw', 'framePitch', 'frameRadius', 'fov', 'terrainSeed', 'sun', 'elevation'])
      assert.equal(stones[i][key], stones[i + 1][key], key)
  }
  studies('Where the Tide Turns', ['Rippled sand'])
})

test('North Carolina keeps the same water and land across three camera positions at each of 27 falls', async () => {
  const tour = tours.find(t => t.name === 'North Carolina Waterfalls')
  assert.equal(tour.cues.length, 81)
  assert.equal(new Set(tour.cues.map(c => c.scene)).size, 27)
  assert.deepEqual(tour.cues.filter((_, i) => i % 3 === 0).slice(0, 3).map(c => c.scene),
    ['Sliding Rock', 'Linville Falls', 'Rainbow Falls'])
  const cameras = new Set(['frameYaw', 'framePitch', 'frameRadius', 'frameX', 'frameY', 'frameZ', 'fov'])
  for (let i = 0; i < tour.cues.length; i += 3) {
    const group = tour.cues.slice(i, i + 3), name = group[0].scene
    const base = preset(sceneIndex(name))
    assert.equal(category(name), tour.name)
    assert.equal(new Set(group.map(c => (c.settings ?? base).frameYaw)).size, 3, name)
    for (const c of group) {
      assert.equal(c.scene, name)
      const s = c.settings ?? base
      for (const key of Object.keys(base)) if (!cameras.has(key)) assert.deepEqual(s[key], base[key], name + ' ' + key)
      assert.ok(s.frameRadius > 0 && s.path === 'Manual')
      assert.equal(slides(s), s.slideRun > 0)
    }
  }
  const slide = slideFront(preset(sceneIndex('Sliding Rock')))
  assert.ok(Math.abs(Math.atan2(slide.top, slide.run) * 180 / Math.PI - 17.5) < .1)
  const linville = slideFront(preset(sceneIndex('Linville Falls')))
  assert.ok(linville.boss && linville.steps[1].middle < -0.8 && linville.steps[2].y > 3)
  assert.ok(sameTour(tour, await readTour(new URL(await tourURL(tour)).hash)))
  assert.ok(sameTour(tour, tourShelf(saveTour(null, tour)).tours[0]))
})

test('Rainbow Falls crosses the primary cone at the spray with the rain off and sun fixed', () => {
  const tour = tours.find(t => t.name === 'North Carolina Waterfalls')
  const misses = tour.cues.filter(c => c.scene === 'Rainbow Falls').map(c => {
    const s = c.settings ?? preset(sceneIndex(c.scene))
    assert.ok(s.bowGain > 0 && s.mist > 0 && s.spray > 0 && s.rain === 0)
    const yaw = s.frameYaw * Math.PI / 180, pitch = s.framePitch * Math.PI / 180
    const x = s.frameX + s.frameRadius * Math.sin(yaw) * Math.cos(pitch) - s.bowX
    const y = s.frameY + s.frameRadius * Math.sin(pitch) - s.bowLift
    const z = s.frameZ + s.frameRadius * Math.cos(yaw) * Math.cos(pitch) - s.bowZ
    const [u, v, w] = bowSource(s)
    const angle = Math.acos((u * x + v * y + w * z) / Math.hypot(x, y, z))
    return Math.abs(angle - bowAngle(1.333, 1)) * 180 / Math.PI
  })
  assert.ok(misses[0] < 4 && misses[1] > 35 && misses[2] < 2, misses.join(', '))
})
