// Each test shows a fault that the rule about who drives a setting once had.
// "Probed" says what happened then.
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { test } from 'node:test'
import { launch, load, pointer, trial } from './driven-app.mjs'

const m = await load()
const near = (a, b, about) => assert.ok(Math.abs(a - b) < 1e-6, `${about}: ${a}, not ${b}`)
const swinging = { routes: { mist: 1 }, rateA: 0.5, depthA: 20, shapeA: 'Sine' }

test('the shared test page lets go of a scene even when a drag is left open', async t => {
  const counts = () => ['pagehide', 'pointerdown', 'pointerup', 'blur'].map(type => getEventListeners(m.page, type).length)
  const before = counts()
  await t.test('leave an active slider on the page', () => {
    assert.ok(launch(m).grab('mist').held)
    assert.ok(counts().every((n, i) => n > before[i]))
  })
  assert.deepEqual(counts(), before)
})

// Probed for Next while paused: saved as 80, on screen 33, and 80 at release. The other two were not tried.
test('a stop that is cut to shows what it saves while a slider is held', () => {
  for (const [name, go] of [
    ['Next while paused', (app) => { app.shell.pause(); app.shell.stepCue(1) }],
    ['Previous', (app) => app.shell.stepCue(-1)],
    ['End', (app) => app.shell.jumpToCue(2)],
  ]) {
    const app = launch(m, { tour: trial(m, { more: { routes: { flow: 1 }, depthA: 10 } }) })
    app.run(1)
    const hand = app.grab('mist').move(33)
    go(app)
    app.update()
    app.run(0.2)
    near(app.live.mist, app.base.mist, `${name}: the mist on screen against the one that is saved`)
    const { mist } = app.live
    hand.release()
    app.update()
    near(app.live.mist, mist, `${name}: at release`)
  }
})

test('a scene that is opened shows its own value although a slider is held', () => {
  const app = launch(m)
  // The keys [ and ] open the next scene also while the pointer holds a slider.
  const index = m.presets.findIndex((_, i) => {
    const { routes, mist } = m.preset(i)
    return i && Object.keys(routes).length && !routes.mist && Math.abs(mist - 33) > 5 && !Object.keys(routes).some(m.isMacro)
  })
  const hand = app.grab('mist').move(33)
  app.shell.load(index)
  app.update()
  app.run(0.1)
  near(m.modulate(app.base, app.lab.sim.signalTime, app.lab.chain).mist, app.base.mist, 'the mist of the new scene')
  hand.release()
})

// Probed: the mist jumps from 0 to 20 at the press and back to 0 at release. It stays at 0 on main.
test('taking hold of an LFO’s rate does not move what that LFO moves', () => {
  const app = launch(m, { tour: trial(m, { more: { ...swinging, routes: { rateA: 2, mist: 1 }, rateA: 1, rateB: 0.2, depthA: 30, depthB: 20 } }) })
  app.tour.toggleHold()
  app.run(20)
  const { mist } = app.live
  const hand = app.grab('rateA')
  near(app.live.mist, mist, 'the mist at the press')
  hand.release()
  near(app.live.mist, mist, 'the mist at release')
})

// Probed: `edited` is lost and Reset all goes to 5. On main it goes to 80.
test('a change made as a scene fades in is still a change after a look at a link', () => {
  const app = launch(m, { tour: trial(m, { mode: 'Fade' }) })
  app.run(6.5)
  assert.ok(app.track.arriving)
  app.tune({ mist: 5 })
  const back = app.shell.sharingHost.session()
  app.shell.load(9)
  assert.ok(back())
  app.update()
  const { sceneOwner, loadedScenes } = app.shell
  assert.deepEqual([app.base.mist, sceneOwner.edited, loadedScenes.known(sceneOwner).mist], [5, true, 80])
})

test('a window look that is chosen late in a morph stays', () => {
  const [, themes] = m.choices.theme
  for (const mode of ['Soft morph', 'Cascade morph']) for (const patch of [{ accentHue: 300 }, { roundness: 3 }, { theme: themes.at(-1) }]) {
    const app = launch(m, { tour: trial(m, { mode, own: { accentHue: [10, 200, 100], roundness: [20, 11, 15] } }) })
    app.run(7)
    assert.ok(app.track.active && app.coming)
    app.tune(patch)
    app.run(0.1)
    for (const [key, value] of Object.entries(patch)) assert.equal(app.base[key], value, `${mode}: ${key} a moment later`)
  }
})

// Probed: saved as 39, heard as 80, past the end of the loop at 40. On main it is heard as 39.
test('a value that a window corrected is also the one that is heard', () => {
  const app = launch(m, { tour: trial(m, { more: { routes: { flow: 1 }, audioFieldIn: 10, audioFieldOut: 40 } }) })
  app.run(1)
  // FieldRecorder.limit keeps the start of the loop before its end.
  const hand = app.grab('audioFieldIn')
  hand.it.hand.move(80)
  app.shell.change({ detail: { audioFieldIn: 39 } })
  assert.equal(app.base.audioFieldIn, 39)
  assert.equal(app.live.audioFieldIn, 39)
  hand.release()
})

// Probed: held at 16.57, and 13.19 once the tour is over.
test('a tour that ends leaves a held slider where it is', () => {
  const { macroTour } = m
  for (const stop of [false, true]) {
    const app = launch(m, { tour: { ...macroTour, loop: false, cues: macroTour.cues.slice(0, 1) } })
    app.run(5)
    const [{ key }] = m.macros(app.base)[0].targets
    const hand = app.grab(key)
    hand.move(app.live[key] + m.controls[key][3])
    const value = app.base[key]
    if (stop) app.shell.stopTour()
    else app.run(12)
    assert.equal(app.tour, null)
    near(app.base[key], value, `${key} after the tour ${stop ? 'was stopped' : 'ended'}`)
    hand.release()
  }
})

// Probed: 21 gives 21, 19 gives 19, and 20 gives 0, where the LFO was at the press.
test('a slider dragged back to where it started sets that value too', () => {
  const app = launch(m, { tour: trial(m, { more: swinging }) })
  app.tour.toggleHold()
  app.run(1.3)
  const hand = app.slider('mist')
  // The page is drawn less often than the LFO moves, so a slider can show an older value.
  hand.it.value = 20
  hand.press()
  for (const value of [21, 20, 19]) {
    hand.it.hand.move(value)
    app.shell.change({ detail: { mist: value } })
    near(app.live.mist, value, `dragged to ${value}`)
  }
  hand.release()
})

// Probed: the first slider is still held at 50 and the LFO moves the mist to 86.
test('a second finger on the same setting does not free it when it lifts', () => {
  const app = launch(m, { tour: trial(m, { more: { routes: { mist: 1 }, depthA: 20 } }) })
  app.run(1)
  const first = app.grab('mist', 1).move(50), second = app.grab('mist', 2)
  second.release()
  app.run(0.3)
  assert.ok(first.held)
  near(app.live.mist, 50, 'the mist under the first finger')
  first.release()
})

test('removing a held range releases its setting even without pointerup', () => {
  const app = launch(m, { tour: trial(m, { more: { routes: { mist: 1 }, depthA: 20 } }) })
  app.run(1)
  const hand = app.grab('mist').move(50)
  assert.ok(hand.held)
  near(app.live.mist, 50, 'held until the window closes')
  hand.remove()
  assert.equal(hand.held, false)
  app.run(0.3)
  assert.notEqual(app.live.mist, 50)
  assert.equal(app.base.routes.mist, 1)
})

test('an edited rock is built first, and then the next one again if that lost its place', async (t) => {
  const { landscapes } = m, { worker } = landscapes
  const mesh = {
    vertices: new Float32Array(12), field: { values: new Float32Array(0) },
    architecture: { bounds: new Float32Array(0) }, terrain: { heights: new Float32Array(0) },
  }
  globalThis.Worker = class {}
  t.after(() => { delete globalThis.Worker; delete worker.build })
  // A phone builds only chosen scenes, and drops what it built when another one waits.
  for (const [compact, order] of [[true, [80, 20, 80]], [false, [80, 20]]]) {
    const app = launch(m, { tour: trial(m) }), asked = []
    // The real queue, with a worker that is done when the test says so.
    for (const key of ['has', 'prefetch', 'request']) delete landscapes[key]
    landscapes.compact = compact
    landscapes.cache.clear()
    let done
    worker.build = (settings) => { asked.push(settings.mist); return new Promise((resolve) => { done = resolve }) }
    const built = async () => {
      done(mesh)
      await new Promise(setImmediate)
      app.frame()
    }
    app.frame()
    app.tune({ rockHeight: app.base.rockHeight + 0.3 })
    app.frame()
    assert.deepEqual(asked, [80])
    for (let i = 0; i < order.length; i++) await built()
    assert.deepEqual(asked, order, compact ? 'on a phone' : 'on a desktop')
    assert.ok(landscapes.has(app.lab.stage.planned), 'it is ready ahead of its morph')
    app.run(1)
    assert.deepEqual(asked.filter((mist) => order.includes(mist)), order, 'and neither is built twice')
  }
})

// It stayed at 52 when the tour ended and at 38 when it was stopped. On main the first step of the glide ends
// the tour, and the glide goes on to 90.
test('a glide that starts during a tour reaches its end, also if the tour ends before it', () => {
  for (const stop of [false, true]) {
    const app = launch(m, { tour: trial(m, { hold: stop ? 100 : 1, loop: false, scenes: [0, 1] }) })
    app.run(0.3)
    app.shell.glides.start(new Map([['mist', { to: 90, seconds: 12 }]]))
    app.run(4)
    if (stop) app.shell.stopTour()
    app.run(9)
    assert.equal(app.tour, null)
    assert.equal(app.base.mist, 90, stop ? 'after Stop' : 'after the last scene')
  }
})

// Stop brings the macros of the tour to rest, with the settings where they have them. A glide is stronger.
test('a glide goes on after Stop where the macros of the tour moved its setting', () => {
  const app = launch(m, { tour: m.macroTour })
  app.run(2)
  const [{ key }] = m.macros(app.base)[0].targets, [, low, high, step] = m.controls[key], to = m.snap((low + 3 * high) / 4, low, high, step)
  app.shell.glides.start(new Map([[key, { to, seconds: 4 }]]))
  app.run(1.5)
  assert.notEqual(app.live[key], app.base[key], 'a macro of the tour moves it as well')
  app.shell.stopTour()
  app.run(4)
  assert.deepEqual([app.tour, app.base[key]], [null, to], key)
})

// Found by the random runs, seed 8000177: flow went from 18.77 to 20.38, where the tour's own LFO would have had it.
test('a tour that ends leaves a macro that glides where the glide has it, with what it moves', () => {
  const cues = m.macroTour.cues.slice(0, 3).map((cue) => ({ ...cue, settings: cue.settings, hold: 6, out: 1, in: 3, mode: 'Cascade morph' }))
  const tour = { ...m.macroTour, loop: true, cues }, [{ settings }] = cues
  const lead = m.macroKeys.findIndex((key) => settings.routes[key]), macro = m.macroKeys[lead]
  const { key } = m.macros(settings)[lead].targets.find((target) => target.key in m.controls)
  // Another tour takes over as soon as the scene on its way in has landed.
  const next = launch(m)
  next.shell.playTour(tour)
  next.run(0.4)
  assert.ok(next.track.active)
  next.shell.playTour({ ...tour, name: 'Another' })
  next.shell.glides.start(new Map([[macro, { to: 30, seconds: 9 }], ['mist', { to: 60, seconds: 9 }]]))
  let frames = 0, before = next.base[key]
  while (next.track.active && frames++ < 200) {
    before = next.base[key]
    next.frame()
  }
  assert.ok(frames > 1 && frames < 200, 'the scene has landed')
  assert.ok(Math.abs(next.base[key] - before) < 0.3, `${key} goes from ${before} to ${next.base[key]}`)
})

test('a setting that glides goes first, and a macro that glides moves it on from there', () => {
  for (const tour of [undefined, trial(m, { hold: 20 })]) {
    const lead = 0, both = launch(m, { tour }), alone = launch(m, { tour }), macro = m.macroKeys[lead]
    const { key } = m.macros(both.base)[lead].targets.find((target) => target.key in m.controls)
    const [, low, high, step] = m.controls[key], to = m.snap((low + 2 * high) / 3, low, high, step)
    both.shell.glides.start(new Map([[macro, { to: 80, seconds: 6 }], [key, { to, seconds: 2 }]]))
    alone.shell.glides.start(new Map([[key, { to, seconds: 2 }]]))
    while (alone.shell.agentHost.gliding.size) {
      both.frame(); alone.frame()
      assert.equal(both.base[key], alone.base[key], `${key} on its way`)
    }
    assert.equal(both.base[key], to)
    let before = to, most = 0
    while (both.shell.agentHost.gliding.size) {
      both.frame()
      most = Math.max(most, Math.abs(both.base[key] - before))
      before = both.base[key]
    }
    assert.equal(both.base[macro], 80)
    assert.ok(both.base[key] !== to && most < (high - low) / 20, `${key} goes on from ${to} to ${both.base[key]}, by ${most} at the most`)
  }
})

// These three came out at 30, where the slider was one picture before it was let go.
test('the next scene of a blend has the value that a slider was let go at', () => {
  for (const key of ['accentHue', 'patternSeed', 'macro2']) {
    const app = launch(m, { tour: trial(m, { own: { patternSeed: [1, 7, 3] } }) })
    app.run(5)
    assert.ok(app.track.active)
    const hand = app.grab(key).move(30)
    app.run(0.1)
    hand.move(90).release()
    app.run(4)
    assert.deepEqual([app.tour.position, app.track.active], [1, false])
    // A seed belongs to its scene.
    assert.equal(app.base[key], key === 'patternSeed' ? 7 : 90, key)
  }
})

// What the tour moved between two moves of one drag was in neither step, so Redo and a reload brought back
// another picture than the one that was left.
test('the last step is the scene on screen after a drag, a pause and Stop in a blend', () => {
  const app = launch(m, { tour: trial(m, { hold: 1 }) })
  app.run(1.5)
  const hand = app.grab('bloom').move(0.5)
  app.run(2)
  app.shell.pause()
  hand.move(0.6).release()
  app.update()
  app.shell.stopTour()
  app.update()
  const { base, history } = app, state = history.state(history.line.at, base)
  assert.deepEqual([state.bloom, state.mist, state.flow], [0.6, base.mist, base.flow])
})

// Rock is built once for a whole scene, and the camera frames it, so neither goes along into the next one.
// Nor does what picks a pattern, and there one step is already another pattern.
test('a slider for rock, framing, a seed or a count lets go when the next scene has its own value', () => {
  for (const [key, value] of [['rockHeight', 1.5], ['frameYaw', 70], ['patternSeed', 656], ['folds', 2], ['blades', 4]]) for (const mode of ['Soft morph', 'Fade', 'Cut']) {
    const cut = mode === 'Cut' && { out: 0, back: 0 }, app = launch(m, { tour: trial(m, { mode, hold: 2, ...cut, own: { [key]: [1] } }) })
    app.run(0.5)
    const hand = app.grab(key).move(value)
    app.run(1)
    assert.deepEqual([hand.held, hand.shows, app.base[key]], [true, value, value], `${key} while the scene holds`)
    app.run(cut ? 1 : 5)
    assert.equal(app.tour.position, 1)
    assert.deepEqual([hand.held, hand.shows, app.base[key]], [false, 1, 1], `${key} after a ${mode}`)
  }
})

// Probed: the next scene had the new rate without the new connection, so its own LFO ran at the wrong speed.
test('an LFO that is changed in a blend stays in its scene as a whole', () => {
  const lfo = ({ routes, rateA, depthA, phaseA }) => ({ routes, rateA, depthA, phaseA })
  for (const mode of ['Soft morph', 'Cascade morph']) {
    const app = launch(m, { tour: trial(m, { mode, hold: 2, more: { routes: { mist: 1 }, rateA: 0.25, depthA: 12, phaseA: 0 } }) })
    while (!app.track.active) app.frame()
    app.run(0.3)
    const hand = app.grab('rateA').move(3)
    assert.equal(app.base.rateA, 3, `${mode}: the scene on screen has it`)
    hand.release()
    app.grab('depthA').move(40).release()
    app.shell.mapLFO(new CustomEvent('map', { detail: { key: 'flow', bit: 1 } }))
    const taken = lfo(app.base)
    while (app.tour.position === 0) {
      assert.deepEqual(lfo(app.base), taken, `${mode}: it stays while the blend runs`)
      app.frame()
    }
    app.run(0.1)
    assert.equal(app.tour.position, 1)
    assert.deepEqual(lfo(app.base), { routes: { mist: 1 }, rateA: 0.25, depthA: 12, phaseA: 0 }, mode)
  }
})

test('an LFO’s rate that is held in a blend stands still until the next scene, also when it is not moved', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) for (const early of [false, true]) {
    const app = launch(m, { tour: trial(m, { mode, hold: 2, out: 2, back: 2, own: { rateA: [1, 5], routes: [{ mist: 1 }, { flow: 1 }] } }) })
    let hand = early && app.grab('rateA')
    while (!app.track.active) app.frame()
    app.run(2)
    const at = app.base.rateA
    assert.ok(early ? at === 1 : at > 1 && at < 5, `${mode}: ${at}`)
    hand ||= app.grab('rateA')
    while (app.tour.position === 0) {
      near(app.base.rateA, at, `${mode}, ${early ? 'held before' : 'pressed on the way'}`)
      app.frame()
    }
    app.run(0.1)
    assert.deepEqual([app.base.rateA, hand.held], [5, false], mode)
  }
})

// Probed, in a repair that was not out yet: the slider let go at the first move, and a key that was held down wrote what the LFO made of the value.
test('an LFO’s rate stays in the hand in a mix, where another LFO moves it', () => {
  const app = launch(m)
  app.tune({ rateA: 2, rateB: 0.7, depthB: 20, routes: { mist: 1, rateA: 2 } })
  app.run(0.3)
  app.shell.openMix(3)
  app.run(0.5)
  const hand = app.slider('rateA')
  // In a mix, Explorer shows the side that is edited as its LFOs have it.
  app.sliders.length = 0
  const show = () => hand.it.show(m.modulate(app.base, app.lab.sim.signalTime, app.lab.chain))
  const move = (value) => { hand.it.hand.move(value); app.shell.change({ detail: { rateA: value } }); show(); app.frame(); show() }
  show()
  hand.press()
  for (const value of [3.05, 3.1, 3.15]) {
    move(value)
    assert.deepEqual([hand.held, hand.shows], [true, value], 'dragged')
  }
  hand.release()
  show()
  const start = hand.shows
  for (let i = 1; i <= 10; i++) {
    hand.it.hand.key({ key: 'ArrowRight' }, hand.shows)
    move(Number((hand.shows + 0.01).toFixed(2)))
    near(app.base.rateA, Number((start + i * 0.01).toFixed(2)), `repeat ${i} of a key`)
  }
  hand.it.hand.end()
})

test('an LFO’s rate stays in the hand in a morph without a tour', () => {
  const app = launch(m)
  app.tune({ rateA: 1, routes: { mist: 1 } })
  app.shell.morphTo(m.presets.findIndex((_, i) => i && Math.abs(m.preset(i).rateA - 1) > 0.3))
  app.run(1)
  const hand = app.grab('rateA'), { shows } = hand
  app.run(0.2)
  assert.deepEqual([app.track.active, hand.held, hand.shows], [true, true, shows])
  hand.move(6)
  app.frame()
  assert.deepEqual([hand.held, hand.shows], [true, 6])
  hand.release()
})

// Vines come in with the second scene, so the way there needs a landscape that neither of the two has.
const vines = { foliage: [true], vineDensity: [0, 40, 0], vineDrop: [0, 30, 0], branchCover: [0, 30, 0] }
const phone = { compact: true, limit: 48e6, mesh: 30e6 }
const slowly = (mode, worker = {}) => {
  const app = launch(m, { worker, tour: trial(m, { mode, hold: 6, own: vines }) })
  app.until = (so, most = 60) => { let i = 0; while (!so() && i < most * 20) { app.frame(); i++ } return i / 20 }
  app.dwell = (seconds) => app.until(() => app.tour.position === 0 && app.tour.elapsedHold >= seconds - 1e-6)
  app.rock = () => { app.grab('rockHeight').move(Number((app.base.rockHeight + 0.05).toFixed(2))).release(); app.frame() }
  /** How long until the next stop is there. */
  app.lands = () => app.until(() => app.tour.position === 1 && !app.track.active)
  return app
}

// Probed: the page built it at the first picture of the blend, and in a cascade again when the vines came in.
test('a blend waits for rock that was changed, so that the page never has to build it', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) for (const worker of [{}, phone]) {
    const cases = {
      'early in the hold': (app) => { app.dwell(3); app.rock(); app.dwell(6) },
      'just before the end': (app) => { app.dwell(5.8); app.rock() },
      'right before Next': (app) => { app.dwell(3); app.rock(); app.shell.stepCue(1) },
      'on the way': (app) => { app.dwell(5.9); app.until(() => app.track.active); app.rock() },
    }
    for (const [name, change] of Object.entries(cases)) {
      const app = slowly(mode, worker), what = `${mode}, ${name}${worker === phone ? ', on a phone' : ''}`
      change(app)
      // On a phone the page builds the way to a scene that nobody touched, as it always has.
      const before = name === 'on the way' && worker === phone ? app.page.length : 0
      const rest = app.lands()
      app.run(1)
      assert.deepEqual(app.page.slice(before).map(({ time }) => time), [], what)
      assert.ok(rest < 6, `${what} takes ${rest} s`)
    }
  }
})

// Probed: 28 s, and up to ten minutes for the longest glide.
test('a glide of rock does not hold up the tour, and a hand only while it moves', () => {
  for (const mode of ['Soft morph', 'Fade']) for (const before of [5, 5.9]) {
    const app = slowly(mode)
    app.dwell(before)
    if (before > 5.5) { app.until(() => app.track.active); app.run(0.5) }
    app.shell.glides.start(new Map([['rockHeight', { to: 1.6, seconds: 30 }]]))
    const rest = app.lands()
    assert.ok(rest < 6.5, `${mode}, a glide from ${before} s takes ${rest} s`)
  }
  const app = slowly('Soft morph')
  app.dwell(5)
  const hand = app.grab('rockHeight'), from = app.base.rockHeight
  for (let i = 1; i <= 100; i++) { hand.move(from + i * 0.002); app.frame() }
  assert.deepEqual([app.tour.position, app.track.active], [0, false], 'it waits for the rock under the hand')
  assert.ok(app.until(() => app.track.active) < 2, 'and goes on once the hand rests, though it still holds')
  hand.release()
})

test('the second half of a fade goes on while the rock of its new scene moves', () => {
  const app = slowly('Fade')
  app.dwell(6); app.until(() => app.track.arriving)
  app.shell.glides.start(new Map([['rockHeight', { to: 1.6, seconds: 5 }]]))
  assert.ok(app.lands() < 2.5)
  app.run(5)
  assert.deepEqual([app.base.rockHeight, app.page.length], [1.6, 0])
})

// A lake cliff is cut for its falls. A morph moves the water and not the rock, and so does a hand on the way.
test('a slider that a lake cliff is cut for does not build it anew in a morph', () => {
  const cliff = m.presets.findIndex((_, i) => m.preset(i).region === 'Lake cliff')
  // The volume limit of a shared scene makes another copy of the settings for every picture.
  for (const limited of [false, true]) for (const scenes of [[0, cliff, 1], [cliff, 0, 1]]) for (const key of ['lip', 'reach']) {
    const app = launch(m, { worker: {}, tour: limited ? undefined : trial(m, { hold: 6, scenes }) }), what = `${key}, scenes ${scenes}${limited ? ', shared' : ''}`
    if (limited) {
      app.tune({ audioLevel: 30 })
      app.shell.openTour(kept(trial(m, { hold: 6, scenes, own: { audioLevel: [100, 90, 80] } }), true, { shared: true }))
      app.lab.audio.enabled = true
      app.lab.holdVolume()
    }
    app.until = (so, most = 60) => { let i = 0; while (!so() && i < most * 20) { app.frame(); i++ } return i / 20 }
    app.until(() => app.track.active && app.tour.position === 0)
    const built = limited ? app.page.length : 0
    app.run(0.5)
    const hand = app.grab(key), from = app.base[key]
    for (let i = 1; i <= 10; i++) { hand.move(+(from + i * 0.05).toFixed(2)); app.frame() }
    hand.release()
    const { [key]: left } = app.base
    assert.ok(app.until(() => app.tour.position === 1 && !app.track.active) < 5, `${what}: the morph goes on`)
    app.run(2)
    assert.deepEqual([app.page.slice(built).map(({ time }) => time), app.base[key]], [[], left], what)
    if (limited) assert.equal(app.base.audioLevel, 30, `${what}: the limit still holds`)
    assert.ok(app.lab.stage.renderer.matches(app.base), `${what}: the scene that stays has a cliff for its own falls`)
  }
})

// Probed: the page built the land of the next scene itself, for about a second.
test('the first branches in the next scene of a blend are built by the worker, and the blend waits for them', () => {
  const planted = m.presets.map((_, i) => i).filter((i) => m.preset(i).foliage && !m.preset(i).branchCover).slice(0, 3)
  const cases = {
    'raised on the way': [{}, (app) => app.tune({ branchCover: 0.5 })],
    'fewer on the way, and none in the next scene': [{ branchCover: [0.8, 0] }, (app) => app.tune({ branchCover: 0.5 })],
    'taken away on the way': [{ branchCover: [0.8, 0.6] }, (app) => app.tune({ branchCover: 0 })],
    'raised by a glide': [{}, (app) => app.shell.glides.start(new Map([['branchCover', { to: 0.5, seconds: 1 }]]))],
    'held as the blend begins': [{ branchCover: [0.8, 0] }, (app) => app.grab('branchCover').move(0.5), true],
  }
  for (const mode of ['Soft morph', 'Cascade morph']) for (const worker of [{}, phone]) for (const [name, [own, change, before]] of Object.entries(cases)) {
    const app = launch(m, { worker, tour: trial(m, { mode, hold: 6, scenes: planted, own }) })
    const what = `${mode}, ${name}${worker === phone ? ', on a phone' : ''}`
    if (before) app.run(5.5)
    else {
      for (let i = 0; i < 400 && !app.track.active; i++) app.frame()
      app.run(0.5)
    }
    const built = app.page.length
    change(app)
    let frames = 0
    while (!(app.tour.position === 1 && !app.track.active) && frames++ < 400) app.frame()
    app.run(1)
    assert.deepEqual([app.page.slice(built).map(({ time }) => time), app.base.branchCover, frames < 160], [[], name.startsWith('taken') ? 0 : 0.5, true], what)
    assert.ok(app.lab.stage.renderer.matches(app.base), `${what}: the scene that stays has land for its own branches`)
  }
})

test('a value that an agent or WaterfallScript names goes along, but not the liquid beside it with what that brings', () => {
  const named = { liquid: 'Magma', viscosity: 500, mist: 5 }
  const ways = {
    agent: (app) => m.agentTools.find(({ name }) => name === 'change_settings').run(app.shell.agentHost, { settings: named }),
    WaterfallScript: (app) => app.shell.changeNamed({ detail: named }),
  }
  for (const [way, change] of Object.entries(ways)) for (const mode of ['Soft morph', 'Cascade morph', 'Match', 'Fade']) {
    const tour = trial(m, { mode }), app = launch(m, { tour }), { settings: own } = tour.cues[1], what = `${way}, ${mode}`
    app.run(5)
    change(app)
    app.update()
    const { liquid, viscosity, mist, density } = app.base
    assert.deepEqual([liquid, viscosity, mist, density], ['Magma', 500, 5, 2650], what)
    app.run(4)
    assert.deepEqual([app.tour.position, app.track.active], [1, false], what)
    const along = mode === 'Fade' ? own : named
    assert.deepEqual([app.base.liquid, app.base.viscosity, app.base.mist, app.base.density, app.base.tension],
      [own.liquid, along.viscosity, along.mist, own.density, own.tension], what)
  }
})

// What an agent does with a tool counts like what a hand or a glide does.
const use = (app, name, input) => m.agentTools.find((tool) => tool.name === name).run(app.shell.agentHost, input)
/** What History has for the step it is at, where that is not what the screen shows. */
const strays = (app) => {
  const { history } = app, state = history.state(history.line.at, app.base)
  return Object.keys(state).filter((key) => key !== 'lfoClock' && JSON.stringify(state[key]) !== JSON.stringify(app.base[key]))
}
const lately = (app, from) => app.history.trail(app.history.line.at).filter((id) => id > from).map((id) => app.history.step(id)).reverse()
const inMorph = (mode, more = {}) => {
  const tour = trial(m, { mode, ...more }), app = launch(m, { tour })
  app.run(4.5)
  assert.ok(app.track.active && app.tour.position === 0)
  return { app, tour, from: app.history.line.at }
}

test('a slow change by an agent in a morph is one step, and goes on to its end with the tour', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) for (const liquid of [undefined, 'Magma']) {
    const { app, tour, from } = inMorph(mode), what = `${mode}${liquid ? ' with a liquid' : ''}`
    use(app, 'change_settings', { settings: { flow: 17, ...(liquid ? { liquid } : {}) }, seconds: 2 })
    assert.deepEqual([app.tour?.tour, app.track.active], [tour, true], `${what}: the tour goes on`)
    app.run(1)
    assert.ok(app.base.flow !== 17 && app.shell.agentHost.gliding.has('flow'), `${what}: it is on its way`)
    const edits = lately(app, from).filter(({ kind }) => kind === 'edit')
    assert.deepEqual([edits.length, edits[0].after.flow, edits[0].after.liquid], [1, app.base.flow, liquid], `${what}: one step`)
    app.run(3)
    const { settings: own } = tour.cues[1], { flow, liquid: shown, viscosity, density } = app.base
    assert.deepEqual([app.tour.position, app.track.active, flow, shown, viscosity, density],
      [1, false, 17, own.liquid, own.viscosity, own.density], `${what}: only what the agent moved is in the next scene`)
    app.run(8)
    assert.deepEqual([app.tour.position, app.base.flow], [2, tour.cues[2].settings.flow], `${what}: and the one after has its own`)
    app.shell.stopTour(); app.update()
    assert.deepEqual(strays(app), [], what)
  }
})

test('the view that an agent resets in a morph stays in its scene', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) {
    const { app } = inMorph(mode, { more: { lensMm: 90, targetY: 3 } }), { app: twin } = inMorph(mode, { more: { lensMm: 90, targetY: 3 } })
    use(app, 'do_action', { action: 'reset_view' })
    app.update()
    assert.notEqual(app.base.lensMm, twin.base.lensMm, mode)
    app.run(4); twin.run(4)
    assert.deepEqual([app.tour.position, app.track.active], [1, false], mode)
    assert.deepEqual(m.difference(twin.base, app.base).after, {}, mode)
  }
})

test('an agent takes back a slow change in a tour whole, and it does not go on', async () => {
  for (const mode of ['Soft morph', 'Cascade morph']) for (const seconds of [1, 5]) {
    const { app } = inMorph(mode), what = `${mode}, ${seconds} s`, flow = app.base.flow
    use(app, 'change_settings', { settings: { mist: 91, wind: 3 }, seconds })
    app.run(1.2)
    const { history } = app, step = history.line.at
    const { result } = await use(app, 'do_action', { action: 'undo' })
    app.update()
    assert.ok(result.startsWith('Undid'), `${what}: ${result}`)
    assert.deepEqual([app.tour, app.shell.agentHost.gliding.size, strays(app)], [null, 0, []], what)
    const { mist, wind } = history.step(step).before
    assert.deepEqual([app.base.mist, app.base.wind], [mist, wind], `${what}: both are back`)
    app.run(3)
    assert.deepEqual([app.base.mist, app.base.wind], [mist, wind], `${what}: and stay`)
    const again = await use(app, 'do_action', { action: 'redo' })
    app.update()
    assert.ok(again.result?.startsWith('Redid'), `${what}: ${JSON.stringify(again)}`)
    assert.deepEqual([app.base.mist, app.base.wind, strays(app)], [history.step(step).after.mist, history.step(step).after.wind, []], what)
    assert.ok(Number.isFinite(flow))
  }
})

test('a slow change that waited for Photo still holds its setting', () => {
  const { app } = inMorph('Soft morph'), holds = () => !!app.shell.drivers.above('tour')?.has('flow')
  use(app, 'change_settings', { settings: { flow: 17 }, seconds: 3 })
  app.run(0.5)
  assert.equal(holds(), true)
  const before = app.base.flow
  Object.defineProperty(app.shell, 'photo', { value: { busy: true }, configurable: true })
  for (let i = 0; i < 20; i++) app.tick(0.05)
  assert.deepEqual([app.base.flow, holds()], [before, true])
  delete app.shell.photo
  app.run(0.5)
  assert.ok(app.base.flow !== before && app.base.flow !== 17 && holds())
  app.run(3)
  assert.deepEqual([app.base.flow, holds()], [17, false])
})

test('a drag during a slow change is one step, and the slow change goes on in another', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) {
    const { app, from } = inMorph(mode, { hold: 4, out: 4, back: 4 })
    use(app, 'change_settings', { settings: { mist: 91 }, seconds: 5 })
    app.run(1)
    const hand = app.grab('flow')
    for (let i = 0; i < 20; i++) { hand.move(5 + i / 4); app.frame() }
    hand.release()
    const left = app.base.flow
    app.run(1.5)
    const edits = lately(app, from).filter(({ kind }) => kind === 'edit')
    assert.deepEqual(edits.map(({ after }) => Object.keys(after).sort().join()), ['mist', 'flow,mist', 'mist'], mode)
    assert.deepEqual([edits[1].after.flow, edits[2].after.mist], [left, app.base.mist], mode)
    app.run(6)
    app.shell.stopTour(); app.update()
    assert.deepEqual([app.base.mist, app.base.flow, strays(app)], [91, left, []], mode)
  }
})

test('a mouse button that goes down in a tour does not cut a slow change into steps', () => {
  for (const settings of [{ flow: 17 }, { macro1: 90 }]) for (const held of [0.05, 1]) {
    const app = launch(m, { tour: trial(m, { hold: 30 }) }), what = `${Object.keys(settings)}, ${held} s`
    app.run(2)
    const from = app.history.line.at, before = app.base
    use(app, 'change_settings', { settings, seconds: 3 })
    app.run(1)
    m.page.dispatchEvent(pointer('pointerdown'))
    app.run(held)
    m.page.dispatchEvent(pointer('pointerup', { buttons: 0 }))
    app.run(4)
    // What the tour did until then is a step of its own.
    assert.deepEqual(lately(app, from).map(({ kind }) => kind), ['tour', 'edit'], what)
    app.shell.edits.undo(); app.update()
    for (const key of Object.keys(settings)) assert.equal(app.base[key], before[key], what)
  }
})

// Found by the random runs: a macro moved the sensor, and the focal length on the way was another one.
test('a lens without a length of its own keeps its angle of view when the sensor goes along', () => {
  const app = launch(m, { tour: trial(m, { own: { lensMm: [110, 0, 0], fov: [46, 54, 54], sensor: [24, 24, 24] } }) })
  app.run(5)
  app.tune({ sensor: 36 })
  let last
  while (app.track.active) { last = app.base; app.frame() }
  const { lensMm, fov, sensor } = app.base
  assert.deepEqual([app.tour.position, lensMm, fov, sensor], [1, 0, 54, 36])
  near(Math.round(last.lensMm), Math.round(m.baseFocalLength(app.base)), 'the morph ends at the focal length that the next scene has')
})

test('a worker that cannot build does not stop the tour', () => {
  const app = slowly('Soft morph', { broken: true })
  app.dwell(5.8); app.rock()
  assert.ok(app.lands() < 7)
})

/** The same tour with stops that keep the volume in use, or bring their own. */
const kept = (tour, keepVolume = true, more = {}) => ({ ...tour, ...more, cues: tour.cues.map((cue) => ({ ...cue, keepVolume })) })

// Probed: 12, then 55 at the next stop. All built-in tours keep the volume.
test('a volume that is set while the sound is off stays for the whole tour', () => {
  for (const mode of ['Soft morph', 'Fade', 'Cut']) for (const seconds of [0.2, 1, 3.9, 4.5]) {
    const cut = mode === 'Cut' && { out: 0, back: 0 }, app = launch(m, { tour: kept(trial(m, { mode, ...cut, own: { audioLevel: [55, 70, 90] } })) })
    app.run(seconds)
    app.tune({ audioLevel: 12 })
    app.run(20)
    assert.equal(app.base.audioLevel, 12, `${mode}, set after ${seconds} s`)
    app.lab.audio.enabled = true
    app.run(10)
    assert.equal(app.base.audioLevel, 12, 'and with the sound on again')
  }
  // While the tour waits for rock the next stop is planned already.
  const app = launch(m, { worker: {}, tour: kept(trial(m, { hold: 6 })) })
  while (app.tour.elapsedHold < 5.8) app.frame()
  app.grab('rockHeight').move(1.33).release()
  for (let i = 0; i < 20 && !app.shell.waitingForMorph; i++) app.frame()
  assert.deepEqual([!!app.shell.waitingForMorph, app.track.active], [true, false], 'it waits')
  app.tune({ audioLevel: 12 })
  app.run(6)
  assert.deepEqual([app.tour.position, app.base.audioLevel], [1, 12])
})

test('a stop that is set to use the volume of its scene does so while the sound is off', () => {
  const app = launch(m, { tour: kept(trial(m, { own: { audioLevel: [55, 70, 90] } }), false) })
  app.run(1)
  app.tune({ audioLevel: 12 })
  app.run(8)
  assert.deepEqual([app.tour.position, app.base.audioLevel], [1, 70])
})

test('a shared tour cannot get louder than the listener, whatever was set while the sound was off', () => {
  for (const keepVolume of [true, false]) for (const own of [undefined, 12, 45]) {
    const app = launch(m), { audio } = app.lab
    app.tune({ audioLevel: 30 })
    app.shell.openTour(kept(trial(m, { own: { audioLevel: [100, 90, 80] } }), keepVolume, { shared: true }))
    app.run(1)
    if (own) app.tune({ audioLevel: own })
    app.run(8)
    assert.equal(app.tour.position, 1)
    audio.enabled = true
    app.lab.holdVolume()
    for (let i = 0; i < 20; i++) {
      app.run(1)
      assert.equal(app.base.audioLevel, own ?? 30, `${keepVolume ? 'stops that keep the volume' : 'stops with their own'}, set to ${own}`)
    }
  }
})

// Probed: nothing moved until Play. The paused scene of 1.6.0 moves, because the edit ended the tour.
test('a camera move that is chosen in a paused tour plays, and one of the tour waits', () => {
  const pose = (app) => {
    const { camera, sim } = app.lab
    camera.update(16 / 9, app.live.fov, 0, app.live, sim.terrain, sim)
    return camera.camera.position.toArray().map((x) => x.toFixed(4)).join()
  }
  // What the lab does with the camera in each picture.
  const watch = (app, seconds) => { for (let i = 0; i < seconds * 20; i++) { app.frame(); app.lab.camera.advance(0.05, app.live, app.lab.keys, app.lab.holdsCamera()) } }
  const moves = (app) => { watch(app, 0.05); const before = pose(app); watch(app, 2); return pose(app) !== before }
  for (const own of [{}, { path: ['Orbit'], drift: [0.3] }]) {
    const paused = (patch) => {
      const app = launch(m, { tour: trial(m, { hold: 5, own }) })
      watch(app, 1); app.shell.pause()
      if (patch) app.tune(patch)
      return app
    }
    assert.equal(moves(paused()), false, 'nothing was chosen')
    assert.equal(moves(paused({ mist: 7 })), false, 'nor has mist to do with it')
    for (const patch of [{ diveEnabled: true, diveHeight: -1.5 }, { path: 'Orbit', drift: 0.5 }, { intro: 6 }, { breath: 2 }])
      assert.equal(moves(paused(patch)), true, JSON.stringify(patch))
  }
  const app = launch(m, { tour: trial(m, { hold: 5, own: { path: ['Orbit'], drift: [0.3] } }) })
  watch(app, 1); app.tune({ drift: 0.9 })
  watch(app, 10); app.shell.pause()
  assert.deepEqual([app.tour.position, moves(app)], [1, false], 'the next scene starts fresh')
})

// Probed: 460 of 548 scenes went on drawing after Pause, because their camera sways or follows a path.
test('a paused scene stands still, and asks for no more pictures', () => {
  const advance = (app, seconds) => {
    let moved = 0
    for (let i = 0; i < seconds * 20; i++) { app.frame(); moved += app.lab.camera.advance(0.05, app.live, app.lab.keys, app.lab.holdsCamera()) }
    return moved
  }
  const wander = { path: 'Orbit', drift: 0.3, breath: 2 }
  const app = launch(m), { camera } = app.lab
  app.tune(wander)
  assert.equal(advance(app, 10), 200, 'it moves while it plays')
  app.shell.pause()
  assert.equal(advance(app, 2), 0)
  app.tune({ mist: 7 })
  assert.equal(advance(app, 2), 0, 'mist does not set the camera in motion')
  camera.orbitBy(40, 0)
  assert.ok(advance(app, 1) > 0, 'a hand still turns the view')
  advance(app, 3)
  assert.equal(advance(app, 1), 0)
  camera.auto = true
  assert.equal(advance(app, 1), 20, 'so does the orbit that B starts')
  camera.auto = false
  app.tune({ drift: 0.6 })
  assert.equal(advance(app, 1), 20, 'a move chosen during the pause plays')
  app.shell.pause()
  assert.equal(advance(app, 1), 20)
  app.shell.pause()
  assert.equal(advance(app, 1), 0, 'and the next pause holds it')
  app.tune({ path: 'Manual' })
  assert.equal(advance(app, 1), 0, 'to turn a move off sets nothing in motion')
  app.tune({ path: 'Orbit' })
  assert.equal(advance(app, 1), 20)
  app.shell.pause()
  advance(app, 0.05)
  app.shell.pause()
  // A scene that opens in a pause, and Replay, still glide to their shot.
  app.tune({ intro: 6 })
  app.shell.pause()
  advance(app, 0.05)
  app.shell.pause()
  app.shell.playAgain({ detail: 'intro' })
  assert.ok(advance(app, app.base.settle / 2) > 0)
  advance(app, app.base.settle)
  assert.ok(camera.arrival > app.base.settle)
  assert.equal(advance(app, 1), 0)
  app.tune({ diveEnabled: true, diveHeight: -1.5 })
  app.shell.pause()
  advance(app, 5)
  app.shell.pause()
  assert.equal(advance(app, 1), 0)
  app.shell.playAgain({ detail: 'dive' })
  assert.equal(advance(app, 1), 20, 'Replay of a dive plays in a pause')
})

// Probed in the first version of the pause that stands still.
test('what is done to the camera in a pause moves it only as long as it should', () => {
  const advance = (app, seconds) => {
    let moved = 0
    for (let i = 0; i < seconds * 20; i++) { app.frame(); moved += app.lab.camera.advance(0.05, app.live, app.lab.keys, app.lab.holdsCamera()) }
    return moved
  }
  const paused = (patch = {}, play = 10) => {
    const app = launch(m)
    app.tune({ path: 'Orbit', breath: 2, drift: 0.4, intro: 0, settle: 5, diveEnabled: false, ...patch })
    advance(app, play); app.shell.pause()
    assert.equal(advance(app, play > 5 ? 1 : 0), 0)
    return app
  }
  let app = paused()
  app.tune({ drift: 0.9 })
  assert.equal(advance(app, 1), 20)
  app.undo()
  assert.equal(advance(app, 1), 0, 'Undo')
  app.shell.home()
  advance(app, app.base.settle + 1)
  assert.equal(advance(app, 1), 0, 'R')
  app = paused()
  app.tune({ path: 'Orbit' })
  assert.equal(advance(app, 1), 20, 'the same path again')
  app = paused({}, 3)
  const glide = advance(app, 10)
  assert.ok(glide > 30 && glide < 50, `the rest of the entrance, ${glide} pictures`)
  app = paused({ diveEnabled: true, diveHeight: -1.5, diveEase: 12, diveLoop: false }, 1)
  advance(app, 20)
  assert.ok(app.lab.camera.dive.progress > 0.999, 'a dive reaches the water')
  app = paused({ diveEnabled: true, diveHeight: -1.5, diveEase: 3, diveLoop: false }, 20)
  app.shell.playAgain({ detail: 'dive' })
  const dive = advance(app, 10)
  assert.ok(dive >= 60 && dive < 80, `Replay of a dive ends, after ${dive} pictures`)
  app.shell.pause(); app.shell.playAgain({ detail: 'dive' }); advance(app, 1); app.shell.pause()
  advance(app, 5)
  assert.equal(app.lab.camera.dive.progress, 1, 'a pause in the middle of a dive')
  assert.equal(advance(app, 1), 0)
  app = paused()
  app.shell.resetShot()
  advance(app, app.base.settle + 1)
  assert.equal(advance(app, 1), 0, 'Reset shot')
  app = paused()
  app.tune({ drift: 0.9 })
  advance(app, 1)
  app.tune({ mist: 7 })
  app.undo()
  assert.equal(advance(app, 1), 20, 'Undo of something else lets a chosen move go on')
  // An edit and a pause with no picture between them.
  app = paused(); app.shell.pause(); advance(app, 1)
  app.tune({ drift: 0.7 }); app.shell.pause()
  assert.equal(advance(app, 1), 0)
  // Next in a paused tour, with a hand on a camera slider.
  app = launch(m, { tour: trial(m, { hold: 5, own: { path: ['Orbit'], drift: [0.3] } }) })
  advance(app, 1); app.shell.pause()
  const hand = app.grab('drift').move(0.9)
  app.shell.stepCue(1); app.update()
  assert.equal(advance(app, 1), 0, 'the next stop waits for Play')
  hand.release(); app.update()
  assert.equal(advance(app, 1), 0)
})

// Probed: Undo went to 13.6, where the scene has it without the macro that swings it.
test('undo after a drag in a macro tour goes back to where the setting stood at the press', () => {
  const app = launch(m, { tour: m.macroTour })
  app.run(4)
  const macro = m.macroKeys.findIndex((key) => app.base.routes[key]), { key } = m.macros(app.base)[macro].targets[0]
  const before = app.live[key], hand = app.grab(key), step = m.controls[key][3]
  for (let i = 1; i <= 5; i++) { hand.move(Number((before + i * step).toFixed(4))); app.frame() }
  hand.release()
  app.frame()
  app.undo()
  app.update()
  assert.ok(Math.abs(before - app.lab.settings[key]) < 1e-6, `${key} is ${app.base[key]}, and was ${before} at the press`)
})

// Probed: all of the macros were settled twice for every move of the hand.
test('a drag in a macro tour settles the scene where it begins, and not at every move', () => {
  const app = launch(m, { tour: m.macroTour })
  app.run(1.2)
  const hand = app.grab('flow'), { settled } = app.shell
  let count = 0
  app.shell.settled = (...of) => { count++; return settled.apply(app.shell, of) }
  for (let i = 1; i <= 20; i++) { hand.move(5 + i / 4); app.frame() }
  hand.release()
  assert.equal(count, 2)
})

// Probed: there was one step, from 25 to 13.
test('a hand that ends a slow change makes a step of its own', () => {
  const app = launch(m)
  app.run(0.3)
  use(app, 'change_settings', { settings: { mist: 91 }, seconds: 10 })
  app.run(4)
  const reached = app.base.mist, hand = app.grab('mist')
  app.run(0.3)
  for (let i = 1; i < 9; i++) { hand.move(5 + i); app.frame() }
  hand.release()
  app.run(0.1)
  assert.equal(app.base.mist, 13)
  app.undo()
  app.update()
  near(app.base.mist, reached, 'the mist after Undo')
})

// Probed: the page built it at the swap.
test('branches that are held over a fade or cut are built by the worker', () => {
  const planted = m.presets.map((_, i) => i).filter((i) => m.preset(i).foliage && !m.preset(i).branchCover).slice(0, 3)
  for (const mode of ['Fade', 'Iris', 'Cut']) {
    const cut = mode === 'Cut' && { out: 0, back: 0 }
    const app = launch(m, { worker: { seconds: 0.8 }, tour: trial(m, { mode, hold: 6, scenes: planted, ...cut }) })
    app.run(4)
    app.grab('branchCover').move(0.5)
    app.run(8)
    assert.deepEqual([app.tour.position > 0, app.base.branchCover, app.page.map(({ time }) => time)], [true, 0.5, []], mode)
  }
})
