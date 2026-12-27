import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch, load, trial } from './driven-app.mjs'

const m = await load()
const options = { mode: 'Match', hold: 0, out: 1, in: 1 }

function listening(level = 12) {
  const app = launch(m)
  app.lab.audio.enabled = true
  app.tune({ audioLevel: level, audioEuclid: 0 })
  return app
}

function incoming(app, mode = 'Match') {
  const target = { ...m.preset(1), audioLevel: app.base.audioLevel, audioEuclid: 68, audioSynth: 45 }
  app.shell.startMorph(1, target, { ...options, mode })
  app.run(1.3, .1)
  assert.ok(app.track.active)
}

for (const patch of [{ quality: 'Low' }, { size: '4K' }, { hdr: false, audioLevel: 0 }]) {
  test(`display and master controls keep the incoming instruments: ${Object.keys(patch)}`, () => {
    const app = listening()
    incoming(app)
    app.tune(patch)
    assert.ok(app.track.active)
    app.run(1, .1)
    assert.deepEqual([app.lab.index, app.base.audioEuclid, app.base.audioSynth], [1, 68, 45])
    for (const [key, value] of Object.entries(patch)) assert.equal(app.base[key], value)
  })
}

test('a gradual master change crosses the end of a morph without stopping either one', () => {
  const app = listening(55)
  incoming(app)
  app.shell.startGlide(new Map([['audioLevel', { to: 5, seconds: 2 }]]))
  assert.ok(app.track.active)
  app.run(1, .1)
  assert.deepEqual([app.lab.index, app.base.audioLevel, app.base.audioEuclid], [1, 30, 68])
  app.run(1.1, .1)
  assert.equal(app.base.audioLevel, 5)
})

test('a patch that edits an instrument still takes over the scene', () => {
  const app = listening()
  incoming(app)
  app.tune({ audioLevel: 7, audioEuclid: 23 })
  app.run(1, .1)
  assert.deepEqual([app.lab.index, app.base.audioLevel, app.base.audioEuclid], [0, 7, 23])
})

for (const move of ['pass', 'loop', 'drag', 'beat']) {
  test(`master changes keep an A/B ${move} on its original schedule`, () => {
    const app = listening()
    app.shell.openMix(1)
    const mix = app.lab.crossfader
    mix.loop = move === 'loop'
    if (move === 'beat') {
      mix.switchTo({ beats: 4 })
      mix.readBeat = () => ({ tick: 2, tempo: 60 })
    }
    if (move === 'drag') mix.follow(.85)
    else mix.play()
    mix.advance(.05)
    const position = mix.position
    app.tune({ audioLevel: 0 })
    assert.ok(mix.moving)
    assert.equal(mix.waiting, move === 'beat')
    assert.equal(mix.position, position)
    for (const side of ['A', 'B']) assert.equal(mix.slot(side).settings.audioLevel, 0)
    app.tune({ audioLevel: 9 })
    app.run(1, .1)
    assert.ok(mix.position > position)
    // At 60 BPM the half-beat wait lasts .5 s, leaving .55 s of a four-second pass.
    if (move === 'beat') assert.ok(Math.abs(mix.position - .55 / 4) < 1e-8)
    if (move === 'loop') {
      app.run(4, .1)
      assert.ok(mix.running)
    }
    if (move === 'drag') assert.equal(mix.position, .85)
    for (const side of ['A', 'B']) assert.equal(mix.slot(side).settings.audioLevel, 9)
  })
}

test('a master fade crosses the A/B midpoint and finishes on the new deck', () => {
  const app = listening(55)
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  mix.seconds = 2
  mix.play()
  app.shell.startGlide(new Map([['audioLevel', { to: 5, seconds: 2 }]]))
  app.run(1.4, .1)
  assert.equal(mix.side, 'B')
  assert.ok(mix.moving)
  assert.ok(app.base.audioLevel > 5 && app.base.audioLevel < 30)
  app.run(.8, .1)
  assert.equal(mix.position, 1)
  for (const side of ['A', 'B']) assert.equal(mix.slot(side).settings.audioLevel, 5)
})

for (const glide of [false, true]) {
  test(`undo and redo a master ${glide ? 'fade' : 'edit'} as one step across A/B`, () => {
    const app = listening()
    app.shell.openMix(1)
    const mix = app.lab.crossfader
    mix.slot('B').settings = { ...mix.slot('B').settings, audioLevel: 40 }
    app.update()
    const levels = () => ['A', 'B'].map(side => mix.slot(side).settings.audioLevel)
    mix.play()
    if (glide) app.shell.startGlide(new Map([['audioLevel', { to: 0, seconds: 1 }]]))
    else app.tune({ audioLevel: 0 })
    app.run(1.2, .1)
    assert.deepEqual(levels(), [0, 0])
    app.undo()
    assert.deepEqual(levels(), [12, 40])
    app.run(1.2, .1)
    assert.equal(mix.side, 'B')
    app.redo()
    assert.deepEqual(levels(), [0, 0])
    assert.ok(mix.moving)
  })
}

test('undoing a master edit leaves later work on the other side intact', () => {
  const app = listening()
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  app.update()
  app.tune({ audioLevel: 4 })
  mix.seek(1)
  app.shell.syncMix()
  app.update()
  app.tune({ audioEuclid: 73 })
  mix.seek(0)
  app.shell.syncMix()
  app.update()
  app.undo()
  assert.equal(mix.slot('A').settings.audioLevel, 12)
  assert.equal(mix.slot('B').settings.audioEuclid, 73)
  assert.equal(mix.slot('B').settings.audioLevel, 4)
})

test('changing the display or replacing a preset preserves distinct A/B levels', () => {
  const app = listening()
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  mix.slot('B').settings = { ...mix.slot('B').settings, audioLevel: 40 }
  mix.play()
  app.tune({ size: '4K' })
  assert.ok(mix.moving)
  for (const side of ['A', 'B']) assert.equal(mix.slot(side).settings.size, '4K')
  app.shell.mixPicker = 'B'
  app.shell.choosePreset(5)
  assert.deepEqual(['A', 'B'].map(side => mix.slot(side).settings.audioLevel), [12, 40])
})

test('a running mix keeps both levels when a replacement is still loading', () => {
  const app = listening()
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  mix.choose('A', 2, true)
  app.tune({ audioLevel: 3 })
  assert.equal(mix.shown('A').settings.audioLevel, 3)
  assert.equal(mix.slot('A').settings.audioLevel, 3)
  assert.equal(mix.slot('B').settings.audioLevel, 3)
})

test('factory scene changes do not turn a quiet or silent master back up', () => {
  for (const level of [0, 12]) {
    const app = listening(level)
    app.shell.load(1)
    assert.equal(app.base.audioLevel, level, 'gallery')
    app.shell.stepScene(1)
    assert.equal(app.base.audioLevel, level, 'scene arrow')
    app.shell.morphTo(3, options)
    app.run(2.2, .1)
    assert.equal(app.base.audioLevel, level, 'quick morph')
    app.shell.openMix(4)
    const mix = app.lab.crossfader
    assert.equal(mix.slot('B').settings.audioLevel, level, 'second deck')
    app.shell.mixPicker = 'B'
    app.shell.choosePreset(5)
    assert.equal(mix.slot('B').settings.audioLevel, level, 'deck replacement')
  }
})

test('stopping a Match tour keeps the visible scene and its playing instruments', () => {
  for (const seconds of [5, 7]) {
    const tour = trial(m, { mode: 'Match', own: { audioEuclid: [0, 68, 0] } })
    const app = launch(m, { tour })
    app.run(seconds, .1)
    const arrived = seconds > 6
    // The test renderer does not draw the hard cut.
    app.lab.stage.matchLevel = +arrived
    const expected = arrived ? app.lab.stage.incoming.sim : app.lab.sim
    app.shell.stopTour()
    assert.equal(app.lab.index, +arrived)
    assert.equal(app.base.audioEuclid, arrived ? 68 : 0)
    assert.equal(app.lab.sim, expected)
    assert.equal(app.tour, null)
  }
})

function uneven() {
  const app = listening()
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  mix.slot('B').settings = { ...mix.slot('B').settings, audioLevel: 40 }
  app.update()
  const levels = () => ['A', 'B'].map(side => mix.slot(side).settings.audioLevel)
  mix.play()
  return { app, mix, levels }
}

for (const level of [12, 40]) {
  test(`a master gesture to ${level}% can be undone from the unchanged side`, () => {
    const { app, mix, levels } = uneven()
    app.tune({ audioLevel: level })
    if (level === 40) app.run(2.4, .1)
    assert.deepEqual(levels(), [level, level])
    assert.equal(app.shell.edits.next.undo, 'Master volume')
    const at = mix.position
    app.undo()
    assert.deepEqual(levels(), [12, 40])
    assert.equal(mix.position, at)
    mix.swap()
    app.update()
    app.redo()
    assert.deepEqual(levels(), [level, level])
    assert.ok(mix.moving)
  })
}

test('two quick master gestures undo and redo together across the midpoint', () => {
  const { app, levels } = uneven()
  app.tune({ audioLevel: 7 })
  app.tune({ audioLevel: 3 })
  app.run(2.4, .1)
  for (const expected of [[7, 7], [12, 40]]) {
    app.undo()
    assert.deepEqual(levels(), expected)
  }
  for (const expected of [[7, 7], [3, 3]]) {
    app.redo()
    assert.deepEqual(levels(), expected)
  }
})

test('a drag through the midpoint ending at the old B level stays one gesture', () => {
  const { app, levels } = uneven()
  const slider = app.grab('audioLevel')
  slider.move(2)
  app.run(2.4, .1)
  slider.move(40).release()
  app.update()
  app.undo()
  assert.deepEqual(levels(), [12, 40])
  app.redo()
  assert.deepEqual(levels(), [40, 40])
})

for (const kind of ['manual', 'tour']) {
  test(`undo and redo of listener volume do not stop a ${kind} transition`, () => {
    const tour = kind === 'tour' && trial(m, { mode: 'Match', own: { audioEuclid: [0, 68, 0] } })
    const app = tour ? launch(m, { tour }) : listening(55)
    app.lab.audio.enabled = true
    if (tour) app.run(6.7, .1)
    else incoming(app)
    const before = app.base.audioLevel
    const stage = app.lab.stage
    const scene = stage.incoming
    let cancelled = 0
    app.lab.audio.cancelTransition = () => { cancelled++ }
    app.tune({ audioLevel: 0 })
    app.undo()
    assert.equal(app.base.audioLevel, before)
    assert.ok(app.track.active)
    app.redo()
    assert.equal(app.base.audioLevel, 0)
    assert.equal(stage.incoming, scene)
    assert.equal(cancelled, 0)
    app.run(2, .1)
    assert.equal(app.base.audioEuclid, 68)
    assert.equal(app.base.audioLevel, 0)
  })
}

test('speaker and display changes never cancel pending audio or count as scene work', () => {
  for (const patch of [{ audioLevel: 7 }, { size: '4K' }, { quality: 'Low' }, { hdr: false }]) {
    const app = launch(m)
    let cancelled = 0
    app.lab.audio.cancelTransition = () => { cancelled++ }
    app.tune(patch)
    assert.equal(cancelled, 0, JSON.stringify(patch))
    assert.equal(!!app.shell.sceneOwner.edited, false)
  }
})

test('discarding an empty or invalid edit leaves the transition alone', () => {
  const app = listening()
  incoming(app)
  for (const patch of [{}, { audioLevel: NaN }, { audioLevel: Infinity }]) {
    app.tune(patch)
    assert.ok(app.track.active)
    assert.equal(app.base.audioLevel, 12)
  }
  app.shell.startGlide(new Map([['audioLevel', { to: 2, seconds: 1 }]]), {})
  app.run(1.2, .1)
  assert.deepEqual([app.lab.index, app.base.audioLevel, app.base.audioEuclid], [1, 2, 68])
})

test('separate automation commands stay separate even in the same frame', () => {
  const { app, levels, mix } = uneven()
  app.shell.agentHost.change({ audioLevel: 6 })
  app.shell.agentHost.change({ audioLevel: 3 })
  app.update()
  app.undo()
  assert.deepEqual(levels(), [6, 6])
  app.undo()
  assert.deepEqual(levels(), [12, 40])
  assert.ok(mix.moving)
})

test('starting a new scene or A/B pass during a master fade keeps its deadline', () => {
  for (const action of ['browse', 'morph', 'mix', 'apply', 'tour']) {
    const app = listening(55)
    const { shell, lab } = app
    shell.startGlide(new Map([['audioLevel', { to: 5, seconds: 2 }]]))
    app.run(.5, .1)
    assert.equal(app.base.audioLevel, 47)
    if (action === 'browse') shell.load(1)
    else if (action === 'morph') shell.morphTo(1, options)
    else if (action === 'tour') shell.openTour(trial(m))
    else {
      shell.openMix(1)
      lab.crossfader.play()
      if (action === 'apply') shell.finishMix('apply')
    }
    app.run(.5, .1)
    assert.equal(app.base.audioLevel, 30, action)
    app.run(1, .1)
    assert.equal(app.base.audioLevel, 5, action)
    if (action === 'mix') assert.ok(lab.crossfader.moving)
  }
})

test('a change of the listener level still takes over a fade', () => {
  const app = listening(55)
  app.shell.startGlide(new Map([['audioLevel', { to: 5, seconds: 2 }]]))
  app.run(.5, .1)
  app.shell.openMix(1)
  app.tune({ audioLevel: 0 })
  app.run(2, .1)
  assert.equal(app.base.audioLevel, 0)
  assert.equal(app.shell.glides.targets.size, 0)
})

test('a master move on a paused scene leaves the rendered picture alone', () => {
  const app = listening()
  app.lab.sim.paused = true
  let draws = 0
  app.lab.invalidate = () => { draws++ }
  app.tune({ audioLevel: 0 })
  assert.equal(app.base.audioLevel, 0)
  assert.equal(draws, 0)
})

test('undoing a volume change leaves an unrelated instrument fade running', () => {
  const app = listening()
  app.shell.startGlide(new Map([['audioEuclid', { to: 70, seconds: 2 }]]))
  app.run(.6, .1)
  app.tune({ audioLevel: 0 })
  app.undo()
  assert.equal(app.base.audioLevel, 12)
  app.run(1.5, .1)
  assert.equal(app.base.audioEuclid, 70)
})

test('undo on an unchanged deck cannot interrupt a pass after an edit on the other deck', () => {
  const { app, mix, levels } = uneven()
  app.tune({ audioLevel: 12 })
  mix.seek(1)
  app.shell.syncMix()
  app.update()
  app.tune({ audioEuclid: 65 })
  mix.seek(0)
  app.shell.syncMix()
  app.update()
  mix.play()
  app.undo()
  assert.deepEqual(levels(), [12, 12])
  assert.equal(mix.slot('B').settings.audioEuclid, 65)
  assert.ok(mix.moving)
})

for (const level of [0, 6]) {
  test(`Cancel restores the original scene while keeping the listener at ${level}%`, () => {
    const app = listening(50)
    const { lab, shell } = app
    const start = lab.index
    shell.openMix(1)
    const mix = lab.crossfader
    app.update()
    app.tune({ audioEuclid: 68 })
    app.tune({ audioLevel: level, size: '4K', quality: 'Low' })
    mix.seek(1)
    mix.swap()
    shell.syncMix()
    app.update()
    shell.finishMix('cancel')
    app.update()
    assert.equal(lab.crossfader, undefined)
    assert.deepEqual([lab.index, app.base.audioEuclid], [start, 0])
    assert.deepEqual([app.base.audioLevel, app.base.size, app.base.quality], [level, '4K', 'Low'])
    app.undo()
    assert.deepEqual([app.base.audioLevel, app.base.audioEuclid], [50, 0])
    app.redo()
    assert.deepEqual([app.base.audioLevel, app.base.audioEuclid], [level, 0])
  })
}

test('a display change cannot promote the waiting scene’s volume to the deck still playing', () => {
  const app = listening(0)
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  mix.choose('A', 2, true)
  mix.slot('A').settings = { ...mix.slot('A').settings, audioLevel: 40 }
  app.tune({ quality: 'Low' })
  assert.deepEqual([mix.shown('A').settings.audioLevel, mix.slot('A').settings.audioLevel], [0, 40])
  assert.equal(mix.shown('A').settings.quality, 'Low')
  app.tune({ audioLevel: 3 })
  assert.deepEqual([mix.shown('A').settings.audioLevel, mix.slot('A').settings.audioLevel], [3, 3])
})

test('muting the app before Cancel cannot lose a deliberate master change', () => {
  for (const reload of [false, true]) {
    const app = listening(50)
    app.shell.openMix(1)
    app.update()
    app.tune({ audioLevel: 0 })
    app.lab.audio.enabled = false
    const back = reload ? launch(m) : app
    if (reload) back.shell.restoreSession(app.shell.session())
    back.shell.finishMix('cancel')
    back.update()
    assert.equal(back.base.audioLevel, 0, reload ? 'after a reload' : 'in the same session')
  }
})

test('visiting another deck with sound off keeps the original level on Cancel', () => {
  const app = launch(m)
  app.tune({ audioLevel: 0 })
  app.shell.openMix(1)
  const mix = app.lab.crossfader
  mix.seek(1)
  app.shell.syncMix()
  app.update()
  assert.ok(app.base.audioLevel > 0)
  app.shell.finishMix('cancel')
  app.update()
  assert.equal(app.base.audioLevel, 0)
})

test('Undo after Cancel cannot raise the master to the level in a muted shared scene', () => {
  const sender = listening(100)
  for (const sound of [true, false]) {
    const app = launch(m)
    const { lab, shell } = app
    app.tune({ audioLevel: 12 })
    shell.applyShared(sender.lab.json())
    app.update()
    assert.deepEqual([app.base.audioLevel, lab.ownLevel], [100, 12])
    shell.openMix(1)
    app.update()
    lab.audio.enabled = sound
    lab.holdVolume()
    app.tune({ audioLevel: 0 })
    shell.finishMix('cancel')
    app.update()
    assert.equal(lab.ownLevel, 0)
    app.undo()
    assert.deepEqual([app.base.audioLevel, lab.ownLevel], [12, 12])
    app.redo()
    assert.deepEqual([app.base.audioLevel, lab.ownLevel], [0, 0])
  }
})

test('a glide keeps its control when an A/B preview is cancelled in the same frame', () => {
  for (const wait of [false, true]) {
    const app = launch(m)
    const { shell, lab } = app
    const before = app.base.bloom
    shell.glides.start(new Map([['bloom', { to: 143, seconds: .4 }]]))
    const held = () => shell.drivers.above('tour')?.has('bloom') ?? false
    assert.ok(held())
    shell.openMix()
    lab.crossfader.seek(.7)
    shell.syncMix()
    app.tune({ mist: 12 })
    assert.ok(!held(), 'the glide must stay off the preview deck')
    if (wait) app.tick(.1)
    shell.finishMix('cancel')
    assert.equal(held(), !wait)
    app.run(.6, .05)
    assert.equal(app.base.bloom, wait ? before : 143)
    assert.ok(!held())
  }
})

test('a routed slider held across tour stops still owns the final scene until release', () => {
  const tour = trial(m, { hold: 1, out: 0, back: 0, loop: false, more: { routes: { mist: 1 } } })
  const app = launch(m, { tour })
  const hand = app.grab('mist')
  app.shell.jumpToCue(1)
  app.update()
  hand.move(158)
  app.run(2.2, .05)
  assert.equal(app.tour, null)
  assert.ok(hand.held)
  assert.equal(app.base.mist, 158)
  assert.ok(app.shell.inHand?.has('mist'))
  assert.equal(m.modulate(app.base, app.lab.sim.signalTime, app.lab.chain).mist, 158)
  hand.release()
  assert.ok(!app.shell.inHand?.has('mist'))
})

test('cancelling a requested scene before it draws cannot revive a previous glide', () => {
  for (const action of ['edit', 'stop']) {
    const app = launch(m)
    const { shell } = app
    const original = app.base.bloom
    shell.glides.start(new Map([['bloom', { to: 143, seconds: .4 }]]))
    const held = () => shell.drivers.above('tour')?.has('bloom') ?? false
    assert.ok(held())
    shell.morphTo(2, options)
    app.update()
    assert.equal(held(), false)
    if (action === 'stop') shell.stopTour()
    else app.tune({ mist: 12 })
    app.update()
    assert.equal(held(), false, action)
    app.run(.6, .05)
    assert.equal(app.base.bloom, original, action)
    assert.equal(shell.glides.targets.size, 0)
  }
})

test('Undo on a replacement tour never brings a glide from the previous player back', () => {
  const app = launch(m, { tour: trial(m) })
  const { shell } = app
  shell.glides.start(new Map([['bloom', { to: 143, seconds: 2 }]]))
  app.run(.1, .05)
  const before = app.base.bloom
  const other = { ...trial(m, { scenes: [11, 12, 13] }), name: 'New tour' }
  shell.playTour(other)
  app.update()
  assert.equal(app.tour.tour.name, other.name)
  assert.equal(shell.drivers.above('tour')?.has('bloom') ?? false, false)
  app.undo()
  assert.equal(app.tour, null)
  assert.equal(shell.drivers.above('tour')?.has('bloom') ?? false, false)
  app.run(2.2, .1)
  assert.equal(app.base.bloom, before)
})

test('Undo that only stops a tour keeps a glide begun in that tour', () => {
  const app = launch(m)
  const { shell } = app
  shell.playTour(trial(m))
  app.update()
  shell.glides.start(new Map([['bloom', { to: 143, seconds: .4 }]]))
  app.undo()
  assert.equal(app.tour, null)
  assert.ok(shell.drivers.above('tour')?.has('bloom'))
  app.run(.6, .05)
  assert.equal(app.base.bloom, 143)
})
