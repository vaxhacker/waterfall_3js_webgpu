import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { measureHandoffs } from './studio-tours.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/tours'
      export * from './src/sim/shot'
      export * from './src/sim/welcome'
      export { CameraRig } from './src/sim/camera'
      export { sessionPresets } from './src/sim/audio-design'
      export { dubNotes } from './src/sim/dub-sessions'
      export { highlights } from './src/sim/show'
      export * from './src/sim/transition'
      export { present } from './src/ui/present'
      export { transitions, SlideTrack } from './src/sim/slides'
      export { preset } from './src/sim/settings'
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
  highlights, shots, ShotPath, waterMark, CameraRig, introduction, takeFirstVisit, welcomeKey,
  sessionPresets,
  dubNotes,
  galleryTour,
  galleryCue,
  cue,
  cueSettings,
  parseTour,
  tourShelf,
  preset,
  lanes,
  laneSettings,
  euclideanHit,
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
  const figures = (name) => {
    const s = preset(sceneIndex(name))
    assert.ok(s.audioEuclid && !s.audioMixRingsMute)
    return lanes.map((id) => laneSettings(s, id)).filter((p) => p.pulses && p.level).map((p) => {
      const hits = Array.from({ length: p.steps }, (_, step) => euclideanHit(step, p)).filter(Boolean)
      return [p.instrument, hits.length]
    })
  }
  const chalk = 'Three Measures of Chalk'
  const spine = 'The Singing Spine'
  assert.deepEqual(figures(chalk), [['Glass', preset(sceneIndex(chalk)).fallBands]])
  assert.deepEqual(figures(spine), [['Glass', preset(sceneIndex(spine)).machineRibs]])
  assert.deepEqual(figures('Helical Spring'), [['Glass', 2], ['Water tap', 3]])
  const kiln = preset(sceneIndex('Kiln Run'))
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

test('first arrival is an ordinary editable tour, starts at preset zero and only claims one fresh visit', () => {
  const opening = tours.find(t=>t.name===introduction.name)
  assert.equal(sceneIndex(opening.cues[0].scene),0)
  assert.ok(opening.loop && opening.cues.every(c=>c.keepVolume && c.shot))
  assert.ok(opening.cues.some(c=>c.mode==='Match'))
  assert.deepEqual(parseTour(JSON.stringify(opening)),opening)
  const url = new URL('https://example.local/falls/')
  const profile = new Map()
  const write=()=>({getItem:k=>profile.get(k)??null,setItem:(k,v)=>profile.set(k,v)})
  assert.equal(takeFirstVisit(url,false,write),true)
  assert.equal(profile.get(welcomeKey),'seen')
  assert.equal(takeFirstVisit(url,false,write),false)
  for (const link of ['#p=2','#scene=abc','#tour=abc','#t=abcd','?lite=1','?cascade-update=1']) {
    profile.clear()
    assert.equal(takeFirstVisit(new URL(link,url),false,write),false,link)
  }
  for (const key of ['cascade.tours.v1','cascade.pins.v1','cascade.device.v1','cascade.scene-stars.v1']) {
    profile.clear()
    profile.set(key,'saved')
    assert.equal(takeFirstVisit(url,false,write),false,key)
  }
  profile.clear()
  assert.equal(takeFirstVisit(url,true,write),false,'reduced motion, resumed or already interacting')
  assert.equal(takeFirstVisit(url,false,()=>{throw Error('private window')}),false)
  assert.equal(takeFirstVisit(url,false,()=>({getItem:()=>null,setItem(){throw Error('quota')}})),false)
})
