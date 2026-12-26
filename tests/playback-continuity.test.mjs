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
