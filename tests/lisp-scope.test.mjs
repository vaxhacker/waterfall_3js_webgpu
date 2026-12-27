import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// The real shell and the real prompt. Only the page, the graphics card and the
// worker that builds landscapes are stand-ins.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './src/ui/lisp-listener'
      export { CascadeLab } from './src/main'
      export { landscapes } from './src/gpu/cache'
      export { sceneToken } from './src/ui/loaded-scenes'
      export { preset, presets } from './src/sim/settings'
      export const elements = $elements
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
      const requestAnimationFrame = () => 1
      const matchMedia = () => ({ matches: false })
      const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      class IntersectionObserver { observe() {} unobserve() {} }
      class ResizeObserver { observe() {} disconnect() {} }
      const $elements = new Map
      const customElements = { define: (name, element) => $elements.set(name, element) }
      const location = { protocol: 'file:', hash: '' }
    `,
  },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(`${outputFiles[0].text}\n//# sourceURL=lisp-scope-app.mjs`).toString('base64')}`)
Object.assign(m.landscapes, { has: () => true, request: () => undefined, prefetch() {}, shaders: () => undefined })

const [home, away] = [7, 8]
/** Every stop rests for a second, and so does every change. None has lightning. */
const tour = (more) => ({
  name: 'Short', loop: true, ...more,
  cues: [0, 1].map((index) => ({ scene: m.presets[index].name, mode: 'Soft morph', hold: 1, out: 0.5, in: 0.5, settings: { ...m.preset(index), lightning: 0 } })),
})
const other = { ...tour(), name: 'Other', cues: tour().cues.slice(1) }

/** The app with one scene open. A window that is `watching` hears of every
 * change. One that is not was closed, and opens again for the next line. */
function launch(watching) {
  const shell = new m.CascadeLab(), { lab } = shell
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  shell.canvas = lab.canvas = { width: 1280, height: 720, clientWidth: 1280, clientHeight: 720, style: {}, focus() {} }
  lab.ready = true
  lab.stage.renderer = { render() {}, clear() {}, prefetch() {}, compileScene() {}, matches: () => true, carries: () => false, syncTerrain() {} }
  lab.stage.transition = lab.stage.prepare = lab.stage.scrub = () => {}
  const tuned = []
  const open = () => {
    const prompt = new (m.elements.get('lisp-listener'))
    prompt.renderRoot = { querySelector: () => null }
    prompt.readOpened = shell.readOpened
    prompt.hostApp = { clock: shell.lispClock, playback: shell.lispPlayback }
    prompt.settings = shell.editable
    prompt.addEventListener('visit-scene', shell.visitScene)
    prompt.addEventListener('tune', ({ detail }) => tuned.push(detail))
    prompt.addEventListener('glide-settings', ({ detail: { glides, now } }) => shell.startGlide(glides, now))
    return prompt
  }
  let prompt = open()
  const app = {
    shell, lab,
    get answers() { return prompt.answers },
    click(state) { void prompt.enter('(flow 17)', state) },
    get tunes() { return tuned.length },
    /** What the page does after a change. */
    update() {
      shell.edits.look()
      if (watching) prompt.shouldUpdate(new Map())
    },
    say(line) {
      if (!watching) prompt = open()
      prompt.settings = shell.editable
      prompt.shouldUpdate(new Map())
      void prompt.enter(line)
      app.update()
    },
    get names() {
      tuned.length = 0
      app.say('(flow calm)')
      return tuned.length ? 'kept' : 'gone'
    },
    run(seconds) {
      for (let i = 0; i < seconds * 20; i++) {
        shell.advanceTour(0.05)
        app.update()
      }
    },
    until(done) {
      for (let i = 0; !done(); i++) {
        assert.ok(i < 400, `still waiting for ${done}`)
        app.run(0.05)
      }
    },
    fader(position) {
      lab.crossfader.seek(position)
      shell.syncMix()
      app.update()
    },
    tune(patch) {
      shell.change({ detail: patch })
      app.update()
    },
    load(index) {
      shell.load(index)
      app.update()
    },
    /** Undo or redo, which has to lead somewhere. */
    step(way) {
      const { line } = shell.edits.history, { at } = line
      shell.edits[way]()
      assert.notEqual(line.at, at, way)
      app.update()
    },
  }
  app.load(home)
  app.say('(setq calm 4)')
  return app
}
/** Each way to get there keeps or drops the names, whether the window was open meanwhile or not. */
function check(ways, expected, prepare = () => {}) {
  for (const [way, act] of Object.entries(ways)) for (const watching of [true, false]) {
    const app = launch(watching)
    prepare(app)
    act(app)
    app.update()
    assert.equal(app.names, expected, `${way}, window ${watching ? 'open' : 'closed'}`)
  }
}

test('scene and tour changes retire mounted and sleeping Lisp panels', () => {
  for (const watching of [true, false]) {
    const app = launch(watching)
    const { shell, say, run, load, tune } = app
    const panel = () => {
      say('(column (flow) (button "Surge" (flow 17)) (embed "Mixer"))')
      const shown = app.answers.at(-1).lines[0].shown
      assert.equal(shown.kind, 'panel')
      return shown.state
    }
    const check = (change, text = 'Scene changed') => {
      const state = panel(), before = app.tunes
      change()
      if (watching) app.update()
      else say('(tour)')
      assert.deepEqual(app.answers.at(watching ? -1 : -2).lines, [{ text, quiet: true }])
      app.click(state)
      assert.equal(app.tunes, before)
    }
    const state = panel()
    tune({ mist: 35 })
    assert.equal(app.answers.at(-1).lines[0].shown.state, state)
    check(() => load(away), 'Scene changed · 2 panels closed')
    check(() => shell.openTour(tour()))
    check(() => run(2.1))
    check(() => shell.stopTour())
    check(() => shell.openTour(other))
    panel()
    say('(scene "lamp street")')
    assert.equal(app.answers.at(-2).lines[0].text, 'Scene changed')
  }
})

test('a closed listener remembers leaving A even after returning to A', () => {
  for (const watching of [true, false]) {
    const app = launch(watching)
    const { shell, say, fader, tune } = app
    shell.openMix()
    say('(column (flow) (button "Surge" (flow 17)))')
    const index = app.answers.length - 1
    const state = app.answers[index].lines[0].shown.state
    fader(.1)
    tune({ mist: 34 })
    say('(tour)')
    assert.equal(app.answers[index].lines[0].shown.state, state, 'same editing side')
    fader(1)
    fader(0)
    say('(tour)')
    assert.deepEqual(app.answers[index].lines, [{ text: 'Scene changed', quiet: true }])
    const before = app.tunes
    app.click(state)
    assert.equal(app.tunes, before, 'an earlier visit to the same slot cannot write')
    assert.equal(app.names, 'kept', 'panel lifetime is independent of scene bindings')
    say('(column (flow))')
    assert.equal(app.answers.at(-1).lines[0].shown.kind, 'panel')
  }
})

test('Stop on the same scene folds only the panels, once for the whole group', () => {
  for (const watching of [true, false]) {
    const app = launch(watching)
    const { shell, say, update } = app
    shell.openTour(tour())
    say('(defvar calm 4 :scope :scene)')
    say('(defapp weather-desk (column (mist) (button "Surge" (flow 17))))')
    const start = app.answers.length
    say('(embed "Mixer")')
    say('(flow)')
    say('(embed "weather-desk")')
    const state = app.answers.at(-1).lines[0].shown.state
    const scene = shell.lispClock().scene
    shell.stopTour()
    update()
    if (!watching) say('(tour)')
    assert.equal(shell.lispClock().scene, scene, 'no scene load at Stop')
    const [first, control, last] = app.answers.slice(start)
    assert.equal(first.input, '(embed "Mixer")')
    assert.deepEqual(first.lines, [])
    assert.equal(control.lines[0].shown.kind, 'setting')
    assert.deepEqual(last.lines, [{ text: 'Scene changed · 2 panels closed', quiet: true }])
    const before = app.tunes
    app.click(state)
    assert.equal(app.tunes, before)
    assert.equal(app.names, 'kept')
    const length = app.answers.length
    shell.openTour(tour())
    app.run(4.1)
    shell.stopTour()
    update()
    if (!watching) say('(tour)')
    assert.equal(app.answers.length, length + Number(!watching), 'no entries for empty visits')
    assert.equal(app.answers[start + 2], last)
    say('(embed "weather-desk")')
    assert.notEqual(app.answers.at(-1).lines[0].shown.state, state)
  }
})

test('closing Lisp through a cue change and Stop drops only the previous scene bindings', () => {
  for (const change of [false, true]) {
    const app = launch(false)
    app.shell.openTour(tour())
    app.say('(defvar calm 4 :scope :scene)')
    if (change) app.run(2.1)
    app.shell.stopTour()
    assert.equal(app.names, change ? 'gone' : 'kept')
  }
})

test('Lisp resumes a paused Tour Editor drag as well as a cue hold', () => {
  for (const command of ['(resume)', '(play)']) {
    const { shell, lab, say, run } = launch(true)
    shell.playFromMarker({ detail: { tour: tour(), index: 0, offset: .1, paused: true } })
    assert.equal(lab.sim.paused, true)
    say(command)
    run(.2)
    assert.equal(lab.sim.paused, false)
    assert.ok(shell.lispClock().time > .1)
  }
})

test('Lisp seek keeps a manual pause and leaves a running tour running', () => {
  for (const watching of [true, false]) {
    const { shell, say, run } = launch(watching)
    shell.openTour(tour())
    say('(pause)')
    assert.equal(shell.tour.manual, true)
    say('(seek 0.25)')
    run(.3)
    assert.equal(shell.lispClock().time, .25)
    assert.equal(shell.tour.held, true)
    say('(resume)')
    run(.2)
    assert.ok(shell.lispClock().time > .25)
    say('(seek 2.25)')
    assert.equal(shell.lispClock().cue, 1)
    assert.equal(shell.tour.held, false)
    run(.2)
    assert.ok(shell.lispClock().time > 2.25)
    say('(stop)')
    assert.equal(shell.tour, null)
  }
})

test('seeking into a transition while paused holds the arriving cue', () => {
  const { shell, say, run, until } = launch(true)
  shell.openTour(tour())
  say('(pause)')
  say('(seek 1.5)')
  assert.equal(shell.tour.manual, true)
  until(() => shell.lispClock().cue === 1)
  run(.3)
  assert.equal(shell.lispClock().time, 2)
  assert.equal(shell.tour.held, true)
  say('(resume)')
  run(.2)
  assert.ok(shell.lispClock().time > 2)
})

test('an immediate setting and a glide on one line undo and redo together', () => {
  const { shell, say, step, update } = launch(true)
  const view = () => ({ sky: shell.editable.sky, flow: shell.editable.flow, at: shell.edits.history.line.at })
  const before = view(), sky = before.sky === 'Nebula' ? 'Sunset' : 'Nebula', flow = before.flow === 18 ? 9 : 18
  say(`(sky "${sky}") (flow ${flow} :over 2)`)
  assert.equal(shell.editable.sky, sky)
  assert.equal(shell.glides.lasting, true)
  const now = performance.now()
  for (const ms of [500, 1000, 2500]) {
    shell.glides.step(now + ms)
    update()
  }
  assert.equal(shell.glides.lasting, false)
  const end = view()
  assert.deepEqual(end, { sky, flow, at: before.at + 1 })
  step('undo')
  assert.deepEqual(view(), before)
  step('redo')
  assert.deepEqual(view(), end)
})

test('names stay as long as nothing else is opened', () => {
  check({
    'a setting changes': ({ tune }) => tune({ flow: 9 }),
    'undo and redo': ({ step, tune }) => { tune({ flow: 9 }); step('undo'); step('redo') },
    'a morph to an earlier step of the scene': ({ shell, tune, until }) => {
      tune({ flow: 9 })
      const { at } = shell.edits.history.line
      tune({ mist: 70 })
      shell.edits.morph(at)
      until(() => shell.destination === null)
      assert.equal(shell.edits.history.line.at, at)
    },
    'such a morph, undone on the way': ({ shell, tune, run }) => {
      tune({ flow: 9 })
      const { at } = shell.edits.history.line
      tune({ mist: 70 })
      shell.edits.morph(at)
      run(0.2)
      assert.ok(shell.track.active)
      shell.edits.undo()
      assert.deepEqual([shell.edits.history.line.at, shell.destination, shell.editable.mist], [at + 1, null, 70])
    },
    'two such morphs, the second before the first has landed': ({ shell, tune, run, until }) => {
      tune({ flow: 9 })
      const { at } = shell.edits.history.line
      tune({ mist: 70 })
      shell.edits.morph(at)
      run(0.2)
      shell.edits.morph(at + 1)
      until(() => shell.destination === null)
    },
    'the scene starts over': ({ shell }) => shell.restartRecipe(),
  }, 'kept')
})
test('names stay through an A/B mix and what is left of it', () => {
  check({
    'to B': ({ fader }) => fader(1),
    'to B and back': ({ fader }) => { fader(1); fader(0) },
    'swapped': ({ shell, lab, fader }) => { lab.crossfader.swap(); shell.syncMix(); fader(1) },
    'another scene on the side in use': ({ shell }) => { shell.mixPicker = shell.lab.crossfader.side; shell.choosePreset(12) },
    'applied on B': ({ shell, fader }) => { fader(1); shell.finishMix('apply') },
    'cancelled on B': ({ shell, fader }) => { fader(1); shell.finishMix('cancel') },
  }, 'kept', ({ shell, update }) => { shell.openMix(); update() })
})
test('names go when something else is opened', () => {
  check({
    'a scene': ({ load }) => load(away),
    'the same scene again': ({ load }) => load(home),
    'another scene and back': ({ load }) => { load(away); load(home) },
    'the next scene': ({ shell }) => shell.stepScene(1),
    'the die': ({ shell, until }) => { shell.randomScene(); until(() => shell.destination === null) },
    'a morph': ({ shell, until }) => { shell.morphTo(away); until(() => shell.destination === null) },
    'a morph to the scene that is open': ({ shell, until }) => { shell.morphTo(home); until(() => shell.destination === null) },
    'a morph that stops halfway': ({ shell, run, tune }) => { shell.morphTo(away); run(0.5); assert.ok(shell.track.active); tune({ flow: 9 }) },
    'a remix': ({ shell }) => shell.shuffle({ detail: { seed: 'a', remix: true, wild: false, strength: 0.5, shape: 1, tilt: 0, locks: [], recipe: 'Any scene', motion: 'Scene', includeAudio: false } }),
    'a link': ({ shell, lab }) => shell.applyShared(lab.json()),
    'what was there before a link': ({ shell, lab, say }) => {
      const back = shell.sharingHost.session()
      shell.applyShared(lab.json())
      say('(setq calm 4)')
      assert.ok(back())
    },
    'a tour': ({ shell }) => shell.playTour(tour()),
    'a tour while paused': ({ shell, lab }) => { lab.sim.paused = true; shell.cueTour({ detail: tour() }) },
    'a tour from a link': ({ shell }) => shell.openTour(tour()),
    'a tour in the editor': ({ shell }) => shell.playFromMarker({ detail: { tour: tour(), index: 1, offset: 0 } }),
  }, 'gone')
  check({
    'undo into the scene before': ({ step }) => step('undo'),
    'a step of the history in another scene': ({ shell }) => shell.edits.go(0),
    'a morph to one': ({ shell, until }) => { shell.edits.morph(0); until(() => shell.destination === null) },
  }, 'gone', ({ load, say }) => { load(away); say('(setq calm 4)') })
  check({
    'a step from before the scene was opened again': ({ shell }) => shell.edits.go(shell.edits.history.back()),
    'a morph to one': ({ shell, until }) => { shell.edits.morph(shell.edits.history.back()); until(() => shell.destination === null) },
  }, 'gone', ({ load, tune, say }) => { tune({ flow: 9 }); load(home); say('(setq calm 4)') })
})
test('names set on the way to a scene go with it, when the way leads back', () => {
  const back = {
    'undo': ({ shell }) => shell.edits.undo(),
    'a morph': ({ shell, until }) => { shell.morphTo(home); until(() => shell.destination === null) },
    'a morph through the history': ({ shell, until }) => { shell.edits.morph(shell.edits.history.line.at); until(() => shell.destination === null) },
  }
  const onTheWay = (start) => (app) => {
    start(app)
    app.run(0.2)
    assert.equal(app.lab.index, home)
    app.say('(setq calm 4)')
  }
  check(back, 'gone', onTheWay(({ shell }) => shell.morphTo(away)))
  check(back, 'gone', onTheWay(({ shell, load }) => { load(away); load(home); shell.edits.morph(shell.edits.history.back()) }))
})
test('names set on the way into a tour last through its stops', () => {
  const start = ({ shell, say, update }) => {
    shell.playTour(tour())
    update()
    say('(setq calm 4)')
  }
  const stop = ({ shell, until }, position) => until(() => !shell.tour.entering && shell.tour.position === position)
  check({
    'the first stop': (app) => stop(app, 0),
    'round and round': (app) => { for (const position of [0, 1, 0, 1, 0]) stop(app, position) },
    'Next and Previous': (app) => { stop(app, 0); app.shell.stepCue(1); app.run(2); app.shell.stepCue(-1); app.run(2) },
    'Next while paused': ({ shell, lab }) => { lab.sim.paused = true; shell.stepCue(1) },
    'Hold': (app) => { stop(app, 0); app.shell.holdTour(); app.run(3); app.shell.holdTour(); app.run(3) },
    'another marker in the editor': ({ shell }) => shell.playFromMarker({ detail: { tour: shell.tour.tour, index: 1, offset: 0.5 } }),
    'a stop edited in the editor': ({ shell }) => shell.playFromMarker({ detail: { tour: { ...tour(), loop: false }, index: 1, offset: 0 } }),
    'a new name in the editor': ({ shell }) => shell.playFromMarker({ detail: { tour: { ...tour(), name: 'Shorter' }, index: 1, offset: 0 } }),
    'a new name and what follows': ({ shell }) => shell.playFromMarker({ detail: { tour: { ...tour(), name: 'Shorter', loop: false }, index: 1, offset: 0 } }),
    'a setting changed': (app) => { stop(app, 1); app.tune({ flow: 9 }); app.run(1) },
  }, 'kept', start)
  check({
    'Stop on the way in': ({ shell, run }) => { run(0.2); assert.ok(shell.tour.entering); shell.stopTour() },
    'Stop': (app) => { stop(app, 1); app.shell.stopTour() },
    'the end': ({ shell, until }) => { shell.followTour({ ...shell.tour.tour, loop: false }); until(() => !shell.tour) },
    'the scene after the end': ({ shell, until, load }) => { shell.followTour({ ...shell.tour.tour, loop: false }); until(() => !shell.tour); load(away) },
    'another tour': ({ shell }) => shell.playTour(other),
    'another tour in the editor': ({ shell }) => shell.playFromMarker({ detail: { tour: other, index: 0, offset: 0 } }),
    'a random tour that follows': ({ shell, until }) => { shell.followTour({ ...shell.tour.tour, loop: false, after: {} }); until(() => shell.tour.atRandom) },
    'Next into a random tour while paused': ({ shell, lab, run }) => {
      shell.followTour({ ...shell.tour.tour, loop: false, after: {} })
      run(0.05)
      lab.sim.paused = true
      for (let i = 0; i < 3 && !shell.tour.atRandom; i++) shell.stepCue(1)
      assert.ok(shell.tour.atRandom)
    },
    'a scene': ({ load }) => load(away),
    'a morph to the scene it shows': (app) => { stop(app, 1); app.shell.morphTo(1); app.until(() => app.shell.destination === null) },
  }, 'gone', start)
})
test('names set on the way into a random tour stay in it', () => {
  check({
    'its first stop': ({ shell, until }) => until(() => !shell.tour.entering),
  }, 'kept', ({ shell, update, until, say }) => {
    shell.playTour(tour({ loop: false, after: {} }))
    update()
    until(() => shell.tour.atRandom)
    say('(setq calm 4)')
  })
})
test('a line that loads a scene keeps what it sets after that', () => {
  const line = ({ say }) => say('(scene "lamp street") (setq calm 4) (bye)')
  check({ 'nothing else': () => {}, 'a change': ({ tune }) => tune({ flow: 9 }) }, 'kept', line)
  check({ 'the next scene': ({ load }) => load(away), 'two scenes': ({ load }) => { load(away); load(home) } }, 'gone', line)
  check({ 'only the scene': ({ say }) => say('(scene "lamp street")'), 'names, then the scene': ({ say }) => say('(setq calm 4) (scene "lamp street")') }, 'gone')
})
test('an embedded K0LORS sample goes back only to its requesting editor and scene', async () => {
  const { shell } = launch(true)
  const received = []
  const desk = zone => ({
    isConnected: true, sampleZone: zone, pickHint: zone, focusPick() {},
    receiveProbe(sample) { received.push([zone, sample]) },
  })
  const standalone = desk('Sheet'), inline = desk('Plants')
  shell.toggleProbe = () => { shell.probing = !shell.probing }
  shell.showStudio = async () => ({ querySelector: () => standalone })
  const pick = async (before = () => {}) => {
    shell.beginColorPick({ detail: 'zone', currentTarget: inline })
    before()
    await shell.sendColorSample({ target: 'zone', hex: '#1af388' })
  }
  await pick()
  await pick(() => { shell.newScene() })
  await pick(() => { inline.isConnected = false })
  assert.deepEqual(received, [['Plants', { target: 'zone', zone: 'Plants', hex: '#1af388' }]])
})

test('Stacks still hears of every scene', () => {
  const { shell, lab, until, fader } = launch(true)
  const look = () => [m.sceneToken(shell.sceneOwner), shell.readOpened()]
  shell.openMix()
  const a = look()
  fader(1)
  const b = look()
  assert.deepEqual([a[0] === b[0], a[1] === b[1]], [false, true], 'the other side of a mix')
  assert.ok(lab.crossfader)
  shell.openTour(tour())
  const first = look()
  until(() => shell.tour.position === 1)
  const second = look()
  assert.deepEqual([first[0] === second[0], first[1] === second[1]], [false, true], 'the next stop of a tour')
})
test('Undo in a tour takes back an edit of the stop on screen, or else the tour', () => {
  const { shell, tune, until, update } = launch(true)
  const said = []
  shell.say = (message) => said.push(message)
  const undo = () => {
    const { undoesEdit } = shell.edits
    shell.edits.undo()
    update()
    assert.equal(shell.tour, null)
    return [undoesEdit, said.pop().split(/ (?:to|rate)/)[0]]
  }
  const stop = (position) => until(() => !shell.tour.entering && shell.tour.position === position)
  shell.playTour(tour())
  stop(0)
  assert.deepEqual(undo(), [false, 'Back'])
  shell.playTour(tour())
  stop(0)
  tune({ flow: 9 })
  assert.deepEqual(undo(), [true, 'Undid Flow'])
  shell.playTour(tour())
  stop(0)
  tune({ flow: 9 })
  stop(1)
  assert.deepEqual(undo(), [false, 'Back'])
})
