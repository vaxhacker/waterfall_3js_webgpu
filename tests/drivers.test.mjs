import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// The real shell and its waterfall, with a bare page and no graphics card.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { CascadeLab } from './packages/waterfall-core/src/launch'
      export { landscapes } from './packages/waterfall-core/src/gpu/cache'
      export { Drivers } from './packages/waterfall-core/src/sim/drivers'
      export { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { addArm } from './packages/waterfall-core/src/sim/octopus'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
      export { macroTour } from './packages/waterfall-core/src/sim/macro-sessions'
      export { modulate, renderSettings } from './packages/waterfall-core/src/sim/modulation'
      export { seatRocks } from './packages/waterfall-core/src/sim/rock-seat'
      export { authoredSettings, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { tours } from './packages/waterfall-core/src/sim/tours'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
      const requestAnimationFrame = () => 1
      const cancelAnimationFrame = () => {}
      const matchMedia = () => ({ matches: false })
      const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      class IntersectionObserver { observe() {} unobserve() {} }
      const customElements = { define() {} }
      const location = { protocol: 'file:' }
    `,
  },
})
// Keep a failing assertion from printing the whole bundled app in every stack frame.
const m = await import(
  'data:text/javascript;base64,' + Buffer.from(`${outputFiles[0].text}\n//# sourceURL=drivers-app.mjs`).toString('base64')
)

const bare = { lfoClock: m.preset(0).lfoClock, routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
/** Three stops with mist at 20, 80 and 40, and the flow at 2, 6 and 4. */
const stops = (mode, more = {}) => ({
  name: 'Trial', loop: true,
  cues: [[0, 20, 2], [1, 80, 6], [2, 40, 4]].map(([index, mist, flow]) => ({
    scene: m.presets[index].name, settings: { ...m.preset(index), ...bare, mist, flow, ...more }, mode, hold: 4, out: 2, in: 2,
  })),
})

function start(tour) {
  const shell = new m.CascadeLab()
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  const { lab } = shell
  shell.canvas = lab.canvas = { width: 1280, height: 720, clientWidth: 1280, clientHeight: 720, style: {}, focus() {} }
  lab.ready = true
  lab.stage.renderer = { clear() {}, prefetch() {}, matches: () => true, bring: () => true, carries: () => false }
  lab.stage.prepare = (target) => { lab.stage.planned = target }
  // Keep what the arriving world is drawn from, without drawing it.
  lab.stage.transition = (frame) => {
    assert.ok(!lab.stage.planned || lab.stage.planned === frame.target, 'the world that was made ready is the one that arrives')
    if (frame.swap) lab.stage.cancel()
    else lab.stage.blend = frame.mode.endsWith('morph') || frame.switcher ? frame : null
  }
  shell.edits.look()
  if (tour) shell.openTour(tour)
  shell.edits.look()
  const app = {
    shell, lab,
    get history() { return shell.edits.history },
    get base() { return lab.settings },
    get live() { return lab.live },
    /** The same without the weather of the scene. */
    get swung() { return m.modulate(lab.settings, lab.sim.signalTime, lab.chain) },
    /** What the arriving world shows. */
    get coming() { return lab.stage.blend?.target },
    run(seconds) {
      for (let i = 0; i < Math.round(seconds * 20); i++) {
        shell.advanceTour(0.05)
        if (!lab.sim.paused) lab.sim.signalTime += 0.05
        shell.edits.look()
      }
    },
    tune(patch) { shell.change({ detail: patch }) },
    /** Take hold of a slider where it stands. */
    grab(key) {
      const hold = { value: lab.live[key], moved: false }
      const tell = () => shell.dispatchEvent(new CustomEvent('hold-setting', { detail: { key, hold } }))
      tell()
      shell.edits.gesture.serial++
      return {
        /** `kept` is what the app makes of it. */
        move(value, kept = value) { hold.value = value; hold.moved = true; app.tune({ [key]: kept }) },
        release() { hold.value = undefined; tell() },
      }
    },
  }
  return app
}
class CustomEvent extends Event {
  constructor(name, { detail }) { super(name); this.detail = detail }
}

test('releasing the rock slider shows the final shape on the next draw', () => {
  const app = start(), { rock } = app.lab
  app.tune({ slideRun: 3 })
  rock.next(app.base, 1)
  const hand = app.grab('slideRun')
  hand.move(4)
  assert.equal(rock.next(app.base, 1.01).slideRun, 3, 'pace edits while dragging')
  const other = app.grab('mist')
  other.move(44)
  other.release()
  assert.equal(rock.next(app.base, 1.02).slideRun, 3, 'a different control cannot flush the drag')
  hand.move(5)
  hand.release()
  assert.equal(rock.view(app.base).slideRun, 3, 'readers wait for the camera')
  assert.equal(rock.next(app.base, 1.03).slideRun, 5)
  assert.equal(rock.view(app.base).slideRun, 5)
  assert.equal(rock.view(app.base).mist, 44)
  const next = app.grab('slideRun')
  next.move(6)
  assert.equal(rock.next(app.base, 1.04).slideRun, 5, 'the next drag is still paced')
  next.release()
  assert.equal(rock.next(app.base, 1.05).slideRun, 6)
})

test('the strongest driver wins, and a hold ends with its value', () => {
  const drivers = new m.Drivers()
  const hand = { value: 30, moved: false }, glide = { value: 5, moved: true }
  const base = { mist: 20, flow: 5 }
  drivers.take('hand', { key: 'mist', hold: hand }, base, { mist: 29, flow: 7 })
  drivers.take('move', { key: 'flow', hold: glide }, base, base)
  assert.equal(drivers.above('hand'), undefined)
  assert.deepEqual([...drivers.above('move').keys()], ['mist'])
  assert.deepEqual([...drivers.above('tour').keys()], ['mist', 'flow'])
  const value = (scene) => drivers.above('move').get('mist').valueIn(scene)
  assert.equal(value(base), 29, 'where the LFO had it, until something sets it')
  assert.equal(value({ mist: 40 }), 40, 'by someone else')
  hand.moved = true
  assert.equal(value(base), 20, 'or by the hand, also to the value it had')
  hand.value = undefined
  assert.equal(drivers.above('move'), undefined)
  assert.deepEqual([...drivers.above('tour').keys()], ['flow'])
})

test('a tour raises the mist, a hand takes it and lets go, and the next scene takes it back', () => {
  const app = start(stops('Soft morph'))
  app.run(5.5)
  const rising = app.base.mist
  assert.ok(app.shell.track.active && rising > 20 && rising < 50, `the mist is on its way up, at ${rising}`)

  const hand = app.grab('mist')
  const flow = app.base.flow
  app.run(0.2)
  assert.ok(app.shell.tour, 'the tour plays on')
  assert.equal(app.base.mist, rising, 'the tour lost the mist when the slider was grabbed')
  assert.ok(app.base.flow > flow, 'and moves everything else')
  hand.move(55)
  app.run(0.3)
  hand.move(57)
  assert.deepEqual([app.base.mist, app.coming.mist], [57, 57], 'both worlds of the blend show it')
  hand.release()
  app.run(3)
  assert.equal(app.shell.tour.position, 1)
  assert.equal(app.shell.track.active, false)
  assert.deepEqual([app.base.mist, app.base.flow], [57, 6], 'it stays where the hand left it')

  app.run(4)
  assert.ok(app.shell.track.active && app.base.mist < 57 && app.base.mist > 40, 'the next scene takes it back without a jump')
  app.run(3)
  assert.equal(app.shell.tour.position, 2)
  assert.deepEqual([app.base.mist, app.base.flow], [40, 4])
  app.run(8)
  assert.deepEqual([app.shell.tour.position, app.base.mist], [0, 20], 'and the tour itself never changed')
})

test('a setting changed while a scene holds stays until the tour moves on, with no jump', () => {
  const app = start(stops('Cascade morph'))
  app.run(1)
  app.tune({ mist: 5 })
  app.run(2.8)
  assert.deepEqual([app.base.mist, app.shell.tour.position], [5, 0])
  let last = app.base.mist, step = 0
  for (let i = 0; i < 90; i++) {
    app.run(0.05)
    step = Math.max(step, Math.abs(app.base.mist - last))
    last = app.base.mist
  }
  assert.equal(last, 80)
  assert.ok(step < 5, `the largest step is ${step}`)
})

test('the first scene of a tour that follows takes a setting back too', (t) => {
  const { cues } = stops('Soft morph')
  // Random takes the first tour of the list.
  t.mock.method(Math, 'random', () => 0)
  m.tours.unshift({ name: 'Next', loop: true, cues: [cues[2], cues[1]] })
  t.after(() => m.tours.shift())
  const tours = () => {
    const app = start({ name: 'First', loop: false, after: {}, cues: cues.slice(0, 1) })
    app.run(3)
    return app
  }
  const at = ({ shell, base }) => [shell.tour.tour.name, shell.tour.position, base.mist, base.flow]
  const app = tours()
  app.tune({ mist: 5 })
  app.run(7)
  assert.deepEqual(at(app), ['Next', 0, 40, 4])

  const held = tours(), hand = held.grab('mist')
  hand.move(5)
  held.run(7)
  assert.deepEqual(at(held), ['Next', 0, 5, 4], 'still held as the next tour began')
  hand.release()
  held.run(8)
  assert.deepEqual(at(held), ['Next', 1, 80, 6])

  // A glide goes on into the next tour as well.
  const gliding = tours(), { glides } = gliding.shell, from = performance.now()
  glides.start(new Map([['mist', { to: 60, seconds: 6 }]]))
  for (let t = 0.05; t < 7; t += 0.05) {
    glides.step(from + t * 1000)
    gliding.run(0.05)
  }
  assert.deepEqual(at(gliding), ['Next', 0, 60, 4])
  gliding.run(8)
  assert.deepEqual(at(gliding), ['Next', 1, 80, 6])
})

test('the die ends the tour, and the scene it opens has its own values', () => {
  for (const act of [(app) => app.grab('mist').move(33), ({ shell }) => shell.glides.start(new Map([['mist', { to: 60, seconds: 60 }]])), () => {}]) {
    const app = start(stops('Soft morph')), { shell, lab } = app
    app.run(1)
    act(app)
    shell.randomScene()
    assert.equal(shell.tour, null)
    app.run(3)
    shell.glides.step(performance.now() + 30000)
    assert.deepEqual([shell.track.active, app.base.mist], [false, m.preset(lab.index).mist])
    assert.ok(!shell.sceneOwner.edited)
  }
})

test('in a fade the scene on screen keeps the change, and the scene after it starts fresh', () => {
  const before = start(stops('Fade'))
  before.run(4.5)
  assert.equal(before.shell.track.arriving, false)
  before.tune({ mist: 5 })
  before.run(1)
  assert.equal(before.base.mist, 5)
  before.run(1)
  assert.deepEqual([before.shell.track.arriving, before.base.mist], [true, 80], 'let go before the scene changed')

  const after = start(stops('Fade'))
  after.run(6.5)
  assert.equal(after.shell.track.arriving, true)
  after.tune({ mist: 5 })
  after.run(3)
  assert.deepEqual([after.shell.tour.position, after.base.mist], [1, 5], 'changed while the new scene faded in')
  after.run(8)
  assert.deepEqual([after.shell.tour.position, after.base.mist], [2, 40])

  for (const mode of ['Fade', 'Cut']) {
    const held = start(stops(mode))
    held.run(3)
    const hand = held.grab('mist')
    hand.move(5)
    held.run(mode === 'Cut' ? 3 : 6)
    assert.deepEqual([held.shell.tour.position, held.base.mist, held.base.flow], [1, 5, 6], `${mode}: still held as the scene changed`)
    hand.release()
    held.run(mode === 'Cut' ? 3 : 8)
    assert.deepEqual([held.shell.tour.position, held.base.mist], [2, 40])
  }
})

test('what the hand holds goes along when Next, Previous or End cuts to a scene', () => {
  for (const [go, position] of [
    [({ shell, lab }) => { lab.sim.paused = true; shell.stepCue(1) }, 1],
    [({ shell }) => shell.stepCue(-1), 2],
    [({ shell }) => shell.jumpToCue(2), 2],
  ]) for (const moved of [true, false]) {
    const app = start(stops('Soft morph', { routes: { flow: 1 }, depthA: 10 }))
    app.run(1)
    const hand = app.grab('mist'), value = moved ? 33 : 20
    if (moved) hand.move(33)
    go(app)
    assert.deepEqual([app.shell.tour.position, app.base.mist, app.swung.mist], [position, value, value])
    const { sceneOwner, loadedScenes } = app.shell
    assert.deepEqual([sceneOwner.edited, loadedScenes.known(sceneOwner).mist], [true, [20, 80, 40][position]], 'Reset knows the scene')
    hand.release()
    assert.equal(app.swung.mist, value, 'it stays where the hand left it')
    app.shell.jumpToCue(0)
    assert.equal(app.base.mist, 20, 'and the next scene takes it back')
  }
  const app = start(stops('Soft morph'))
  app.shell.jumpToCue(1)
  assert.deepEqual([app.base.mist, app.shell.sceneOwner.edited], [80, undefined])
})

test('every slider that is changed in a blend lasts through the next scene, but rock, framing, patterns and choices do not', () => {
  const app = start(stops('Soft morph'))
  app.run(5)
  app.tune({ mist: 5, patternSeed: 656, macro1: 90, look: 'Film', frameRadius: 20 })
  assert.deepEqual([app.base.look, app.base.frameRadius, app.base.patternSeed], ['Film', 20, 656])
  app.run(4)
  const { look, frameRadius, patternSeed } = m.preset(1)
  const now = () => [app.base.mist, app.base.patternSeed, app.base.macro1, app.base.look, app.base.frameRadius]
  assert.equal(app.shell.tour.position, 1)
  assert.deepEqual(now(), [5, patternSeed, 90, look, frameRadius])
  app.run(8)
  const third = m.preset(2)
  assert.equal(app.shell.tour.position, 2)
  assert.deepEqual(now(), [40, third.patternSeed, third.macro1, third.look, third.frameRadius], 'the scene after that has its own again')
})

test('a click, a drag and a glide in a blend all last through the next scene, but not for a seed or a count', () => {
  const [low, high] = [3, 9], picks = ['patternSeed', 'fallBands']
  for (const key of ['mist', 'macro2', 'roundness', 'accentHue', ...picks]) for (const way of ['click', 'drag', 'release', 'glide']) {
    const app = start(stops('Soft morph', { roundness: 11 })), { glides } = app.shell
    app.run(5)
    if (way === 'click') app.tune({ [key]: high })
    else if (way === 'glide') {
      glides.start(new Map([[key, { to: high, seconds: 1 }]]))
      for (const part of [300, 600]) { glides.step(performance.now() + part); app.run(0.1) }
      glides.step(performance.now() + 5000)
    } else {
      const hand = app.grab(key)
      hand.move(low)
      app.run(0.1)
      hand.move(high)
      if (way === 'release') hand.release()
    }
    assert.equal(app.base[key], high, `${key} right after a ${way}`)
    app.run(4)
    const arrived = picks.includes(key) ? m.preset(1)[key] : high
    assert.deepEqual([app.shell.tour.position, app.shell.track.active, app.base[key]], [1, false, arrived], `${key} after a ${way}`)
  }
})

test('a frozen orbit during a blend leaves the boulders and the land where they are', () => {
  const tour = m.tours.find(({ cues }) => cues.some(({ scene }) => scene === 'Miners Falls')), app = start(tour)
  app.shell.jumpToCue(tour.cues.findIndex(({ scene }) => scene === 'Miners Falls'))
  app.run(14)
  const before = app.base, rocks = m.seatRocks(before)
  assert.ok(app.shell.track.blend && rocks.length, 'half way between two falls, with boulders')
  app.lab.bullet()
  assert.deepEqual([app.lab.sim.paused, app.base.path], [true, 'Manual'])
  assert.equal(m.authoredSettings(app.base), m.authoredSettings(before))
  assert.deepEqual(m.seatRocks(app.base), rocks)
})

test('quality and volume belong to the person, in every phase', () => {
  for (const seconds of [1, 4.5, 6.5]) for (const mode of ['Fade', 'Soft morph']) {
    const app = start(stops(mode, { audioLevel: 60 }))
    app.lab.audio.enabled = true
    app.run(seconds)
    app.tune({ quality: 'Low', audioLevel: 33 })
    app.run(10 - seconds)
    assert.equal(app.shell.tour.position, 1)
    assert.deepEqual([app.base.quality, app.base.audioLevel], ['Low', 33], `${mode} after ${seconds} s`)
    assert.equal(!!app.shell.sceneOwner.edited, false, 'neither is work on the scene')
  }
})

test('the volume moves without making the next scene ready again', () => {
  const app = start(stops('Soft morph'))
  app.lab.audio.enabled = true
  app.run(1)
  let cancelled = 0
  app.lab.stage.cancel = () => { cancelled++ }
  for (const audioLevel of [30, 31, 32]) {
    app.tune({ audioLevel })
    app.run(0.1)
    assert.equal(app.lab.stage.planned.audioLevel, audioLevel)
  }
  assert.equal(cancelled, 0)
})

test('LFOs wait on a held setting and start again around the value it was left at', () => {
  const tour = stops('Soft morph', { routes: { mist: 1, flow: 1 }, rateA: 0.5, depthA: 20, shapeA: 'Sine' })
  const app = start(tour)
  app.shell.tour.toggleHold()
  app.run(1.3)
  assert.notEqual(app.live.mist, app.base.mist, 'the LFO moves it')
  const at = app.live.mist
  const hand = app.grab('mist')
  assert.equal(app.live.mist, at, 'taking hold moves nothing')
  app.run(0.4)
  assert.ok(Math.abs(app.live.mist - at) < 0.1, 'it stands still under the hand')
  assert.notEqual(app.live.flow, app.base.flow, 'and moves the rest')
  assert.equal(app.base.mist, 20, 'a press alone changes nothing')
  for (const value of [21, 20, 50]) {
    hand.move(value)
    app.run(0.1)
    assert.ok(Math.abs(app.live.mist - value) < 0.1, `it is where the hand puts it, at ${value}`)
  }
  hand.release()
  const seen = []
  for (let i = 0; i < 20; i++) {
    app.run(0.1)
    seen.push(app.live.mist)
  }
  assert.equal(app.base.mist, 50)
  assert.ok(Math.min(...seen) < 45 && Math.max(...seen) > 55, `around 50, from ${Math.min(...seen)} to ${Math.max(...seen)}`)
})

test('pressing the rate of an LFO, or a macro that one plays, leaves alone what those move', () => {
  const [slot] = m.macros(m.preset(0))
  const { key: child } = slot.targets[0]
  for (const [held, moved, routes] of [['rateA', 'mist', { rateA: 2, mist: 1 }], ['macro1', child, { macro1: 1 }]]) {
    const app = start(stops('Soft morph', {
      routes, mist: 100, shapeA: 'Sine', shapeB: 'Sine', rateA: 1, rateB: 0.2, depthA: 30, depthB: 20,
    }))
    app.shell.tour.toggleHold()
    app.run(20.3)
    const { [moved]: before } = app.swung
    const hand = app.grab(held)
    const { [moved]: pressed } = app.swung
    assert.ok(Math.abs(pressed - before) < 1e-6, `${moved} at the press of ${held}, from ${before} to ${pressed}`)
    app.run(0.35)
    const { [moved]: last } = app.swung
    if (held === 'rateA') assert.notEqual(last, pressed, 'the LFO runs on at that rate')
    else assert.equal(last, pressed, 'the macro stands still')
    hand.release()
    if (held === 'rateA') assert.ok(Math.abs(app.swung[moved] - last) < 1e-6, 'and at release')
  }
})

test('A/B hands follow the loaded deck through a morph, a swap and a replacement', () => {
  const app = start()
  const scene = () => ({ ...m.preset(0), ...bare, mist: 65, routes: { mist: 1 },
    shapeA: 'Square', phaseA: 0, rateA: 1, depthA: 20, syncA: false, envelopeA: false })
  const mix = new m.Crossfader({ index: 0, settings: scene() }, 0)
  app.lab.crossfader = mix
  const a = mix.slot('A'), b = mix.slot('B')
  b.settings = scene()
  mix.seek(.25)
  app.lab.settings = mix.frame().settings
  const sample = (s, time) => m.modulate(s, time, app.lab.chain).mist
  const pressed = sample(a.settings, 0)
  const hand = app.grab('mist')
  const later = sample(b.settings, .75)
  assert.notEqual(later, pressed)
  assert.equal(sample(a.settings, .75), pressed)
  const frame = mix.frame()
  assert.equal(sample(frame.settings, .75), pressed)
  assert.equal(sample(frame.target, .75), later)
  mix.swap()
  assert.equal(sample(mix.slot('B').settings, .75), pressed, 'the same deck changed sides')
  assert.equal(sample(mix.slot('A').settings, .75), later)
  mix.choose('B', 0, false)
  mix.slot('B').settings = scene()
  assert.equal(sample(mix.slot('B').settings, .75), later, 'reloading the same preset is a fresh visit')
  hand.release()
})

test('an Octopus input and arm release independently on the same A/B deck', () => {
  const scene = () => {
    let s = { ...m.preset(0), ...bare, mist: 60, wind: 0, octopusInput: 50, routes: { octopusInput: 1 },
      shapeA: 'Square', phaseA: 0, rateA: 1, depthA: 25, syncA: false, envelopeA: false }
    for (const key of ['mist', 'wind']) s = m.applyPatch(s, m.addArm(s, key))
    return s
  }
  for (const first of ['mist', 'octopusInput']) {
    const app = start()
    const mix = new m.Crossfader({ index: 0, settings: scene() }, 0)
    app.lab.crossfader = mix
    const a = mix.slot('A'), b = mix.slot('B')
    b.settings = scene()
    mix.seek(.25)
    app.lab.settings = mix.frame().settings
    const sample = (s, time) => {
      const { mist, wind, octopusInput } = m.modulate(s, time, app.lab.chain)
      return [mist, wind, octopusInput]
    }
    const pressed = sample(a.settings, 0)
    const input = app.grab('octopusInput'), arm = app.grab('mist')
    const later = sample(b.settings, .75)
    assert.ok(later.every((value, i) => value !== pressed[i]), 'both arms on the other deck keep moving')
    assert.deepEqual(sample(a.settings, .75), pressed)
    mix.swap()
    if (first === 'mist') {
      arm.release()
      assert.deepEqual(sample(a.settings, .75), pressed, 'both arms still follow the held input')
      input.release()
    } else {
      input.release()
      assert.deepEqual(sample(a.settings, .75), [pressed[0], later[1], later[2]], 'only the held arm stays put')
      arm.release()
    }
    assert.deepEqual(sample(a.settings, .75), later)
    assert.deepEqual(a.settings.octopus, b.settings.octopus)
  }
})

test('an aborted hold cannot remain active in a detached window', () => {
  const drivers = new m.Drivers(), stop = new AbortController()
  const hold = { value: 12, moved: false, signal: stop.signal }
  const scene = m.preset(0), deck = {}
  drivers.take('hand', { key: 'mist', hold }, scene, scene, deck)
  assert.ok(drivers.above('move', deck)?.has('mist'))
  assert.equal(drivers.above('move', {}), undefined)
  stop.abort()
  assert.equal(drivers.above('tour'), undefined)
})

test('a setting in two hands is free when both let go', () => {
  const app = start(stops('Soft morph', { routes: { mist: 1 }, depthA: 20 }))
  app.run(1)
  const one = app.grab('mist')
  one.move(50)
  const two = app.grab('mist')
  two.release()
  app.run(0.3)
  assert.equal(app.swung.mist, 50, 'the first still holds it')
  one.release()
  app.run(0.3)
  assert.notEqual(app.swung.mist, 50)
})

test('what is saved is what is on screen while a slider is held', () => {
  const app = start(stops('Soft morph', { routes: { mist: 1, flow: 1 }, depthA: 20, audioFieldIn: 10, audioFieldOut: 40 }))
  app.run(1)
  // A window can keep a value within bounds that the slider knows nothing of.
  const loop = app.grab('audioFieldIn')
  loop.move(39)
  loop.move(80, 39)
  assert.deepEqual([app.base.audioFieldIn, app.live.audioFieldIn], [39, 39])
  loop.release()
  // A glide goes on while its slider is only pressed.
  const mist = app.grab('mist')
  for (const value of [30, 40]) {
    app.tune({ mist: value })
    assert.equal(app.swung.mist, value)
  }
  mist.release()
  assert.equal(app.base.mist, 40)
})

test('taking hold changes nothing in weather that thins the mist', () => {
  const mist = (weatherCycle) => {
    const app = start(stops('Soft morph', { routes: { mist: 1 }, depthA: 20, weather: 'Rain', weatherCycle }))
    app.run(1.3)
    const at = app.live.mist
    const hand = app.grab('mist')
    assert.equal(app.live.mist, at)
    hand.release()
    assert.equal(app.live.mist, at)
    return at
  }
  const wet = mist(true), dry = mist(false)
  assert.ok(wet < dry * 0.95, `the storm has only begun, with mist at ${wet} of ${dry}`)
})

test('a macro takes its settings from the tour, but not one that the hand holds', () => {
  const base = m.preset(0)
  const [slot] = m.macros(base)
  const [one, two] = slot.targets.map(({ key }) => key)
  const app = start({ ...stops('Soft morph'), cues: [0, 1, 2].map((index) => ({
    scene: m.presets[index].name, settings: { ...m.preset(index), ...bare }, mode: 'Soft morph', hold: 4, out: 2, in: 2,
  })) })
  app.run(5)
  const hand = app.grab(two)
  const { [one]: first, [two]: second } = app.base
  app.tune({ macro1: 95 })
  const moved = app.base[one]
  assert.notEqual(moved, first, 'the macro moves its slider')
  assert.equal(app.base[two], second, 'and leaves the held one alone')
  app.run(4)
  assert.equal(app.shell.tour.position, 1)
  assert.equal(app.base[one], moved, 'the tour does not pull it back on the way')
  assert.equal(app.base.macro1, 95, 'and its fader stays where it was put')
  hand.release()
  app.run(8)
  assert.deepEqual([app.base[one], app.base.macro1], [m.preset(2)[one], m.preset(2).macro1])
})

test('Stop lets go of everything at any point, with the macros of the tour', () => {
  const { macroTour } = m
  const [cue] = macroTour.cues
  for (const mode of ['Fade', 'Soft morph', 'Cascade morph']) for (const part of [-0.2, 0.2, 0.5, 0.8, 0.97]) {
    const app = start({ ...macroTour, cues: macroTour.cues.map((c) => ({ ...c, mode, out: 2, in: 2 })) })
    app.run(cue.hold + part * 4)
    assert.equal(app.shell.track.active, part > 0)
    const playing = m.macroKeys.filter((key) => app.base.routes[key])
    assert.ok(playing.length)
    // One of them is in the hand already.
    app.tune({ [playing[0]]: 71 })
    const { live } = app
    app.shell.stopTour()
    assert.equal(app.shell.tour, null)
    assert.equal(app.shell.track.active, false)
    assert.deepEqual(m.macroKeys.filter((key) => app.base.routes[key]), [], `${mode} at ${part}`)
    assert.equal(app.base[playing[0]], 71)
    assert.ok(Math.abs(app.base[playing[1]] - live[playing[1]]) < 1e-6, 'the others stay where they were')
    const { settings } = app.lab
    app.run(3)
    assert.equal(app.lab.settings, settings, 'and nothing moves after it')
  }
})

test('holding a picture input keeps the other oscillators at their pressed position on restricted arms', () => {
  const drivers = new m.Drivers()
  const base = {
    ...m.preset(0), audioTempo: 100, octopusInput: 50, routes: { octopusInput: 17 },
    shapeA: 'Square', phaseA: 0, depthA: 100, envelopeA: false,
    chainLanes: { octopusInput: 33 }, routeAmounts: { octopusInput: { 1: .25, 16: -.25 } },
  }
  const s = m.applyPatch(base, m.addArm(base, 'audioTempo'))
  const input = { value: 0, lane: () => 1, held: () => drivers.above('move') }
  const live = m.modulate(s, 0, input)
  assert.equal(live.octopusInput, 50)
  assert.ok(live.audioTempo > 100)
  const hold = { value: live.octopusInput, moved: false }
  drivers.take('hand', { key: 'octopusInput', hold }, s, live)
  const later = { ...s, phaseA: 180 }
  assert.equal(m.modulate(later, 0, input).audioTempo, live.audioTempo)
  hold.moved = true
  assert.equal(m.modulate(later, 0, input).audioTempo, s.audioTempo)
  hold.value = undefined
  assert.ok(m.modulate(later, 0, input).audioTempo < s.audioTempo)
})

test('rewiring a held input preserves its pressed picture and the independent score reading', () => {
  let scene = {
    ...m.preset(0), ...bare, audioTempo: 100, mist: 20, octopusInput: 50,
    shapeA: 'Square', phaseA: 0, depthA: 100, envelopeA: false,
    routeAmounts: { octopusInput: { 1: .125, 16: .25 } },
  }
  for (const key of ['audioTempo', 'mist']) scene = m.applyPatch(scene, m.addArm(scene, key))
  const lfo = { ...scene, routes: { octopusInput: 1 } }
  const picture = { ...scene, routes: { octopusInput: 17 }, chainLanes: { octopusInput: 33 } }
  const switched = { ...picture, chainLanes: { octopusInput: 4 } }
  const values = frame => [frame.octopusInput, frame.audioTempo, frame.mist]
  for (const start of [picture, lfo]) {
    const drivers = new m.Drivers()
    const input = { value: 0, lane: () => 1, held: () => drivers.above('move') }
    const live = m.modulate(start, 0, input)
    const hold = { value: live.octopusInput, moved: false }
    drivers.take('hand', { key: 'octopusInput', hold }, start, live)
    assert.equal(live.octopusInput, start === picture ? 87.5 : 62.5)
    assert.ok(live.audioTempo > 100)
    assert.equal(live.audioTempo, m.modulate(lfo, 0).audioTempo)
    for (const next of [switched, lfo, picture, scene]) {
      const changed = { ...next, phaseA: 180 }
      assert.deepEqual(values(m.modulate(changed, 0, input)), values(live))
      const frame = m.renderSettings(changed, { time: 0, signalTime: 0 }, input)
      assert.deepEqual([frame.octopusInput, frame.audioTempo], [live.octopusInput, live.audioTempo])
    }
    const child = { value: live.mist, moved: false }
    drivers.take('hand', { key: 'mist', hold: child }, scene, m.modulate(scene, 0, input))
    hold.value = undefined
    assert.deepEqual(values(m.modulate(scene, 0, input)), [50, 100, live.mist])
    child.value = undefined
    assert.equal(m.modulate(scene, 0, input), scene)
    assert.deepEqual(values(scene), [50, 100, 20])
  }
})

test('a picture-driven dial pressed before it became the input cannot feed a newly linked score', () => {
  const drivers = new m.Drivers()
  const base = { ...m.preset(0), ...bare, mist: 20, audioTempo: 100 }
  const scene = { ...base, routes: { mist: 16 }, chainLanes: { mist: 33 } }
  const input = { value: 0, lane: () => 1, held: () => drivers.above('move') }
  const live = m.modulate(scene, 0, input)
  const hold = { value: live.mist, moved: false }
  drivers.take('hand', { key: 'mist', hold }, scene, live)
  const source = { ...base, octopus: { source: 'mist', targets: [] } }
  const linked = m.applyPatch(source, m.addArm(source, 'audioTempo'))
  assert.ok(live.mist > 20)
  const readings = () => {
    const frame = m.modulate(linked, 0, input)
    return [frame.mist, frame.audioTempo]
  }
  assert.deepEqual(readings(), [live.mist, 100])

  // A different editor takes the same dial after its picture route
  // is unplugged. An unrelated oscillator is still playing.
  const unplugged = { ...base, routes: { wind: 1 } }
  const pressed = m.modulate(unplugged, 0, input)
  assert.equal(pressed.mist, live.mist)
  const second = { value: pressed.mist, moved: false }
  drivers.take('hand', { key: 'mist', hold: second }, unplugged, pressed)
  hold.value = undefined
  assert.deepEqual(readings(), [live.mist, 100])
  second.value = undefined
  assert.deepEqual(readings(), [20, 100])
})

function playingInput() {
  const dial = { key: 'octopusInput', low: 0, high: 100, at: 50, home: 50, curve: 1 }
  return {
    ...m.preset(0), ...bare, mist: 60, macro1: 50, octopusInput: 50,
    macroMap: m.macroKeys.map((label, i) => ({ label, targets: i ? [] : [dial] })),
    routes: { macro1: 1 }, shapeA: 'Square', depthA: 100, phaseA: 0, syncA: false, envelopeA: false, rateA: 1,
  }
}

function playOnce(settings) {
  const cue = { ...stops('Cut').cues[0], settings }
  return start({ ...m.macroTour, loop: false, cues: [cue] })
}

test('a tour stop respects rock width as a destination and as the input of a held arm', () => {
  const rock = {
    space: 'Gorge', region: 'Cedar ravine', pattern: 'None', waterfallShape: 'Curtain',
    hardFloor: false, riverEnabled: false, slideRun: 3, lip: 1, wind: 0,
  }
  const arm = (s, key) => m.applyPatch(s, m.addArm(s, key))
  const settings = arm(arm({ ...playingInput(), ...rock }, 'lip'), 'wind')
  const stopped = playOnce(settings)
  stopped.run(.2)
  const { lip, wind } = stopped.swung
  assert.ok(lip === 1 && wind > 0)
  stopped.shell.stopTour()
  assert.deepEqual([stopped.base.lip, stopped.base.wind], [1, wind])
  const manual = playOnce(settings)
  manual.run(.2)
  manual.tune({ macro1: 100 })
  assert.ok(manual.base.lip > 1, 'an explicit fader edit can still set the width')

  // The first fader cannot pass through the rock. The second still
  // reaches mist directly, and the surviving LFO adds 20 exactly once.
  const source = {
    ...playingInput(), ...rock, octopus: { source: 'lip', targets: [] }, macro2: 50,
    routes: { macro1: 1, macro2: 1, mist: 2, lip: 2 }, routeAmounts: { mist: { 2: .1 } },
    shapeB: 'Square', depthB: 100, phaseB: 0, syncB: false, envelopeB: false, rateB: .05,
  }
  source.macroMap[0].targets = [{ key: 'lip', low: .5, home: 1, high: 1.5, at: 50, curve: 1 }]
  source.macroMap[1].targets = [{ key: 'mist', low: 40, home: 60, high: 80, at: 50, curve: 1 }]
  const app = playOnce(arm(source, 'mist'))
  app.run(.2)
  const width = app.grab('lip'), mist = app.grab('mist')
  assert.deepEqual([app.swung.lip, app.swung.mist], [1, 100])
  app.run(.5)
  app.shell.stopTour()
  assert.deepEqual([app.base.lip, app.base.mist], [1, 80])
  width.release()
  mist.release()
  assert.deepEqual([app.swung.lip, app.swung.mist], [1, 100])
})

test('stopping a macro tour settles a held Octopus arm without a jump on release', () => {
  const source = playingInput()
  const settings = m.applyPatch(source, m.addArm(source, 'mist'))
  for (const finish of [false, true]) {
    const app = playOnce(settings)
    app.run(.2)
    const hand = app.grab('mist')
    const held = app.swung.mist
    assert.ok(held > settings.mist)
    if (finish) app.run(4)
    else {
      app.run(.5)
      app.shell.stopTour()
    }
    assert.equal(app.shell.tour, null)
    assert.equal(app.base.mist, held)
    hand.release()
    assert.equal(app.swung.mist, held)
    assert.equal(app.base.routes.macro1, undefined)
    const other = m.applyPatch(app.base, { octopusInput: 50 })
    assert.equal(m.applyPatch(other, { octopusInput: app.base.octopusInput }).mist, held)
  }
})

test('a surviving LFO is heard once across Stop, completion and a manual fader takeover', () => {
  for (const how of ['stop', 'finish', 'take']) for (const arm of [false, true]) for (const amount of [.1, .5]) {
    const source = {
      ...playingInput(), routes: { macro1: 1, mist: 2 }, routeAmounts: { mist: { 2: amount } },
      shapeB: 'Square', depthB: 100, phaseB: 0, syncB: false, envelopeB: false, rateB: .05,
    }
    if (!arm) source.macroMap[0].targets = [{ key: 'mist', low: 0, high: 124, at: 50, home: 60, curve: 1 }]
    const settings = arm ? m.applyPatch(source, m.addArm(source, 'mist')) : source
    const app = playOnce(settings)
    app.run(.2)
    const hand = app.grab('mist')
    const pressed = Math.min(200, 124 + 200 * amount)
    assert.equal(app.swung.mist, pressed)
    app.run(.5) // A has reversed. B still points up.
    if (how === 'take') app.tune({ macro1: 75 })
    else if (how === 'finish') app.run(4)
    else app.shell.stopTour()
    assert.equal(app.base.routes.macro1, undefined)
    assert.equal(app.base.routes.mist, 2)
    assert.equal(app.base.mist, 124, 'only the fader contribution was committed, even when the sum clipped')
    assert.equal(app.swung.mist, pressed, 'the hand keeps the final reading')
    hand.release()
    assert.equal(app.swung.mist, pressed, 'the route resumes once')
    assert.equal(m.modulate({ ...app.base, phaseB: 180 }, app.lab.sim.signalTime).mist, 124 - 200 * amount)
    assert.equal(settings.mist, 60)
  }
})

test('a held input settles before its picture route, keeping restricted arms clean', () => {
  for (const amount of [.25, -.25]) {
    const source = {
      ...playingInput(), audioTempo: 100, depthA: 25, routes: { macro1: 1, octopusInput: 16 },
      chainLanes: { octopusInput: 33 }, routeAmounts: { octopusInput: { 16: amount } },
    }
    const settings = m.applyPatch(source, m.addArm(source, 'audioTempo'))
    const app = playOnce(settings)
    app.lab.chain.lane = id => id === 33 ? 1 : 0
    app.run(.2)
    const hand = app.grab('octopusInput')
    const tempo = m.applyPatch(settings, { octopusInput: 75 }).audioTempo
    const pressed = 75 + 100 * amount
    assert.ok(tempo > 100)
    assert.deepEqual([app.swung.octopusInput, app.swung.audioTempo], [pressed, tempo])
    app.run(.5)
    app.shell.stopTour()
    assert.deepEqual([app.base.octopusInput, app.base.audioTempo], [75, tempo])
    assert.deepEqual([app.swung.octopusInput, app.swung.audioTempo], [pressed, tempo])
    hand.release()
    assert.deepEqual([app.swung.octopusInput, app.swung.audioTempo], [pressed, tempo])
    app.lab.chain.lane = () => 0
    assert.deepEqual([app.swung.octopusInput, app.swung.audioTempo], [75, tempo])
  }
})

test('an indirect edit preserves the saved value of a held, independently routed child', () => {
  const source = playingInput()
  source.macroMap[0].targets = [{ key: 'mist', low: 0, high: 124, at: 50, home: 60, curve: 1 }]
  const app = start(stops('Cut', { ...source, routes: { mist: 1 }, routeAmounts: { mist: { 1: .1 } } }))
  app.run(.2)
  const hand = app.grab('mist')
  app.tune({ macro1: 100 })
  assert.deepEqual([app.base.mist, app.swung.mist], [60, 80])
  hand.release()
  assert.equal(app.swung.mist, 80)
})

test('a macro tour that ends or is stopped leaves a held slider where it is', () => {
  const { macroTour } = m
  const [cue] = macroTour.cues
  const [{ key }] = m.macros(cue.settings)[0].targets
  for (const stop of [false, true]) for (const moved of [true, false]) {
    const app = start({ ...macroTour, loop: false, cues: [cue] })
    app.run(5)
    const hand = app.grab(key)
    if (moved) hand.move(cue.settings[key])
    const { [key]: value } = app.swung
    if (stop) app.shell.stopTour()
    else app.run(cue.hold)
    assert.equal(app.shell.tour, null)
    assert.deepEqual([app.base[key], app.swung[key]], [value, value], `${key} when the tour ${stop ? 'is stopped' : 'ends'}`)
    hand.release()
    assert.equal(app.swung[key], value)
  }
})

test('a glide that starts during a tour reaches its end, and a later scene takes the setting back', () => {
  for (const mode of ['Soft morph', 'Fade', 'Cut']) {
    const app = start(stops(mode)), { glides, tour } = app.shell
    app.run(2)
    const from = performance.now()
    glides.start(new Map([['mist', { to: 60, seconds: 8 }]]))
    for (let t = 0.05, last = 20; t < 8.1; t += 0.05) {
      glides.step(from + t * 1000)
      const { mist } = app.base
      assert.ok(mist >= last, `${mode}: ${last} to ${mist}`)
      last = mist
      app.run(0.05)
      assert.equal(app.base.mist, last, `${mode}: the tour leaves it alone`)
    }
    assert.equal(app.base.mist, 60)
    assert.equal(app.shell.tour, tour)
    const { position } = tour
    assert.ok(position > 0)
    for (let i = 0; i < 200 && tour.position === position; i++) app.run(0.05)
    assert.notEqual(tour.position, position)
    assert.equal(app.base.mist, [20, 80, 40][tour.position], `${mode}: the scene after it`)
  }
  // One from before a tour does not go along into it.
  const app = start(), { glides } = app.shell
  glides.start(new Map([['mist', { to: 90, seconds: 10 }]]))
  glides.step(performance.now() + 5000)
  assert.notEqual(app.base.mist, 20)
  app.shell.openTour(stops('Cut'))
  assert.equal(app.base.mist, 20)
})

test('the rock of the next scene is asked for again when an edited one is built, also on a phone', () => {
  const app = start(stops('Soft morph')), { lab } = app, asked = []
  app.run(0.5)
  assert.equal(lab.stage.planned.mist, 80)
  let building = true
  Object.assign(m.landscapes, {
    has: () => !building,
    request: () => () => building,
    // A phone builds nothing that is not chosen.
    prefetch: (settings, chosen = false) => { asked.push([settings.mist, chosen]) },
  })
  try {
    lab.stage.renderer.matches = () => false
    app.tune({ mist: 25 })
    assert.equal(lab.settingsToDraw().mist, 20)
    assert.deepEqual(asked, [], 'the edit goes first')
    building = false
    assert.equal(lab.settingsToDraw().mist, 25)
    lab.settingsToDraw()
    assert.deepEqual(asked, [[80, true]])
  } finally {
    for (const key of ['has', 'request', 'prefetch']) delete m.landscapes[key]
  }
})

test('a window look that is changed in a blend stays, also before the windows take the next look', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) for (const late of [true, false]) {
    const app = start(stops(mode, { roundness: 11 }))
    app.run(late ? 6.5 : 5)
    app.tune({ roundness: 3 })
    app.run(0.1)
    assert.ok(app.shell.track.active)
    assert.equal(app.base.roundness, 3, `${mode} a moment later`)
    app.run(3)
    assert.deepEqual([app.shell.tour.position, app.base.roundness], [1, 3], `${mode} in the next scene`)
  }
})

test('going back to a scene that was changed as it faded in keeps the edit and its Reset', () => {
  for (const changed of [true, false]) {
    const app = start(stops('Fade'))
    app.run(6.6)
    assert.ok(app.shell.track.arriving)
    if (changed) app.tune({ mist: 5 })
    const back = app.shell.sharingHost.session()
    app.shell.load(2)
    assert.equal(back(), true)
    const { sceneOwner, loadedScenes } = app.shell
    assert.deepEqual([app.base.mist, !!sceneOwner.edited, loadedScenes.known(sceneOwner).mist], [changed ? 5 : 80, changed, 80])
  }
})

test('a pause keeps what was changed in either phase', () => {
  for (const seconds of [2, 5]) {
    const app = start(stops('Soft morph'))
    app.run(seconds)
    app.lab.sim.paused = true
    const hand = app.grab('mist')
    hand.move(5)
    app.run(1)
    hand.release()
    assert.ok(app.shell.tour)
    assert.equal(app.base.mist, 5)
    if (seconds > 4) assert.equal(app.coming.mist, 5, 'the arriving world shows it at once')
    app.lab.sim.paused = false
    app.run(0.5)
    assert.equal(app.base.mist, 5)
    app.run(16 - seconds)
    assert.deepEqual([app.shell.tour.position, app.base.mist], [2, 40])
  }
})

test('undo takes back an edit made in a tour, and ends the tour there', () => {
  const app = start(stops('Soft morph'))
  app.run(1)
  const { size } = app.history
  const hand = app.grab('mist')
  for (const value of [30, 33, 37]) {
    hand.move(value)
    app.run(0.1)
  }
  hand.release()
  assert.equal(app.history.size, size + 2, 'the tour so far, then one step for the drag')
  assert.deepEqual(app.history.step(app.history.line.at).before, { mist: 20 })
  assert.deepEqual(app.history.step(app.history.line.at).after, { mist: 37 })
  app.shell.edits.undo()
  assert.deepEqual([app.shell.tour, app.base.mist, app.base.flow], [null, 20, 2])
  app.shell.edits.redo()
  assert.equal(app.base.mist, 37)
})

test('a drag during a blend is one step, without what the tour moved meanwhile', (t) => {
  const app = start(stops('Soft morph'))
  app.run(5)
  const { size } = app.history
  const from = app.base.mist
  // Keep the pointer down even if a frame takes longer than the pause between edits.
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const { gesture } = app.shell.edits
  gesture.pointers.add(1)
  const hand = app.grab('mist')
  for (const value of [60, 64, 68]) {
    hand.move(value)
    app.run(0.2)
    now += 1500
  }
  hand.release()
  gesture.pointers.delete(1)
  assert.equal(app.history.size, size + 2)
  const step = app.history.step(app.history.line.at)
  assert.deepEqual([step.before, step.after], [{ mist: from }, { mist: 68 }])
  app.shell.edits.undo()
  assert.deepEqual([app.shell.tour, app.base.mist], [null, from], 'undo takes the change back, not what the tour did since')
})

test('a tour that moves on after an edit is a step of its own', () => {
  const app = start(stops('Soft morph'))
  app.run(5)
  app.tune({ mist: 5 })
  app.run(12)
  app.shell.stopTour()
  const { settings } = app.lab
  const steps = app.history.trail(app.history.line.at).map((id) => app.history.step(id)?.kind)
  assert.deepEqual(steps.slice(0, 3), ['tour', 'edit', 'tour'])
  assert.equal(app.history.state(app.history.line.at, settings).mist, settings.mist)
  app.shell.edits.undo()
  assert.equal(app.base.mist, 5, 'back to the scene with the change')
  app.shell.edits.undo()
  assert.notEqual(app.base.mist, 5)
})

test('undo on the way into a tour returns to the scene before it, with its edits', () => {
  const app = start()
  app.tune({ mist: 5 })
  app.shell.edits.look()
  app.shell.playTour(stops('Soft morph'))
  app.run(1)
  assert.ok(app.shell.track.active)
  app.shell.edits.undo()
  assert.deepEqual([app.shell.tour, app.base.mist], [null, 5])
})

test('a step made on the way into someone else’s tour keeps their limit on the volume', () => {
  const app = start()
  app.shell.playTour({ ...stops('Soft morph'), shared: true })
  app.run(1)
  app.tune({ mist: 5 })
  assert.equal(app.history.shared(app.history.line.at), true)
  app.shell.edits.undo()
  app.shell.edits.undo()
  assert.deepEqual([app.history.line.at, app.history.shared(0)], [0, false])
})

test('an edit in a macro tour is stored with its faders at rest', () => {
  const app = start(m.macroTour)
  app.run(5)
  app.tune({ bloom: 0.9 })
  const { history } = app
  for (const id of history.trail(history.line.at).slice(0, 2))
    assert.deepEqual(m.macroKeys.filter((key) => history.state(id, app.base).routes[key]), [])
  assert.ok(app.shell.tour && m.macroKeys.some((key) => app.base.routes[key]), 'while the tour plays them on')
})

test('Reset knows the tour’s own value after a scene arrives with a changed one', () => {
  const app = start(stops('Soft morph'))
  app.run(5)
  app.tune({ mist: 5 })
  app.run(4)
  const { sceneOwner, loadedScenes } = app.shell
  assert.equal(app.base.mist, 5)
  assert.equal(sceneOwner.edited, true)
  assert.equal(loadedScenes.known(sceneOwner).mist, 80)
})

test('a master volume drag keeps Agate playing through a manual transition', () => {
  for (const mode of ['Match', 'Soft morph', 'Cascade morph', 'Fade']) {
    const app = start()
    const { lab, shell } = app
    lab.audio.enabled = true
    lab.settings = { ...lab.settings, audioEuclid: 0, audioLevel: 55 }
    const target = { ...m.preset(1), audioEuclid: 68, audioLevel: 55 }
    shell.startMorph(1, target, { mode, hold: 0, out: 2, in: 2 })
    let cancelled = 0, retargeted
    lab.audio.cancelTransition = () => { cancelled++ }
    lab.audio.retarget = (from, to) => { retargeted = [from, to] }
    app.run(1)
    for (const audioLevel of [54, 28, 0, 12]) {
      app.tune({ audioLevel })
      assert.equal(cancelled, 0, mode)
      assert.ok(shell.track.active, mode)
      assert.equal(app.base.audioLevel, audioLevel)
      assert.equal(retargeted[1].audioEuclid, 68)
      assert.equal(retargeted[1].audioLevel, audioLevel)
      if (!shell.track.arriving) assert.equal(retargeted[0].audioLevel, audioLevel)
      app.run(.5)
    }
    app.run(1.2)
    assert.deepEqual([shell.track.active, lab.index, app.base.audioEuclid, app.base.audioLevel], [false, 1, 68, 12], mode)
  }
})

test('Master edits during both halves of an automatic fade keep the incoming Agate pattern', () => {
  const tour = stops('Fade', { audioLevel: 60, audioEuclid: 0 })
  tour.cues[1].settings.audioEuclid = 68
  const app = start(tour)
  app.lab.audio.enabled = true
  app.run(4.5)
  assert.equal(app.shell.track.arriving, false)
  app.tune({ audioLevel: 28 })
  app.run(2)
  assert.equal(app.shell.track.arriving, true)
  assert.equal(app.base.audioEuclid, 68)
  app.tune({ audioLevel: 12 })
  app.run(3.5)
  assert.deepEqual([app.shell.tour.position, app.shell.track.active, app.base.audioEuclid, app.base.audioLevel],
    [1, false, 68, 12])
})

test('an edit still ends a morph between two scenes, and a new clock still ends a tour', () => {
  const app = start()
  app.shell.morphTo(1)
  app.run(0.5)
  assert.ok(app.shell.track.active)
  app.tune({ mist: 5 })
  assert.deepEqual([app.shell.track.active, app.base.mist], [false, 5])
  const tour = start(stops('Soft morph'))
  tour.run(1)
  tour.shell.restartRecipe()
  assert.equal(tour.shell.tour, null)
})

test('tour picture fades hold the final black frame until Replay or Stop, without changing volume', () => {
  const tour = { ...stops('Fade'), loop: false, fadeIn: 1, fadeOut: 1 }
  tour.cues.length = 1
  const { shell, lab, run } = start(tour)
  const volume = lab.settings.audioLevel
  run(.5)
  assert.ok(Math.abs(lab.stage.blackout - .5) < 1e-8)
  shell.jumpToCue(0, 3.5)
  shell.advanceTour(0)
  assert.ok(Math.abs(lab.stage.blackout - .5) < 1e-8)
  run(1)
  assert.equal(lab.stage.blackout, 1)
  assert.equal(shell.tour.ended, true)
  assert.equal(lab.settings.audioLevel, volume)
  shell.holdTour()
  run(.5)
  assert.ok(Math.abs(lab.stage.blackout - .5) < 1e-8)
  shell.stopTour()
  assert.equal(lab.stage.blackout, 0)
  assert.equal(shell.tour, null)
  assert.equal(lab.settings.audioLevel, volume)
})

test('stopping a video exit keeps the same dominant scene as the mixer', () => {
  for (const seconds of [5, 7]) {
    const tour = stops('Video transition')
    tour.cues[0].video = { name: 'Page peel' }
    const { shell, lab, run } = start(tour)
    run(seconds)
    const arrived = seconds > 6
    const frame = lab.stage.blend
    assert.equal(frame.switcher.name, 'Page peel')
    assert.equal(lab.settings.flow, 2)
    assert.equal(frame.target.flow, 6)
    let kept = false
    lab.stage.keepForeground = () => {
      kept = true
      return frame.target
    }
    shell.stopTour()
    assert.equal(lab.settings.flow, arrived ? 6 : 2)
    assert.equal(lab.index, arrived ? 1 : 0)
    assert.equal(kept, arrived)
    assert.equal(shell.tour, null)
  }
})

test('returning from a shared scene preserves a final blackout and never replays the opening on loop two', () => {
  for (const loop of [false, true]) {
    const tour = { ...stops('Fade'), loop, fadeIn: 1, fadeOut: 1 }
    tour.cues.length = 1
    const { shell, lab, run } = start(tour)
    run(loop ? 8.25 : 4.25)
    const expected = loop ? 0 : 1
    assert.equal(lab.stage.blackout, expected)
    const back = shell.sharingHost.session()
    shell.load(2)
    assert.equal(lab.stage.blackout, 0)
    assert.ok(back())
    run(.05)
    assert.equal(shell.tour.ended, !loop)
    assert.equal(lab.stage.blackout, expected)
  }
})
