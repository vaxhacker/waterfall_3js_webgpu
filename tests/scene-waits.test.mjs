// The next scene is asked for as a whole: its land, its effects and its mesh. Until all of it is there the
// scene on screen plays on, whichever way the next one was chosen. Without the wait the page stood still for
// seconds in the middle of a morph, while the browser compiled what the next scene is drawn with.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch, load, trial } from './driven-app.mjs'

const m = await load()
test('only the latest navigation can open a link or post its warning', async () => {
  const { shell } = launch(m)
  const { location } = m.page
  const link = new URL(m.presetURL(3)).hash
  const opened = [], warnings = []
  Object.defineProperty(shell, 'isConnected', { value: true, writable: true })
  Object.defineProperty(shell, 'sharing', { value: { follow: () => false, open: scene => opened.push(scene) } })
  shell.hint = message => warnings.push(message)
  const follow = hash => {
    location.hash = hash
    return shell.readLink(new Event('hashchange'))
  }
  // All three reads start before the first promise can resume. The hash
  // has come back to the very same text by the time its old result arrives.
  await Promise.all([follow(link), follow('#elsewhere'), follow(link)])
  assert.equal(opened.length, 1)
  await Promise.all([follow('#p=missing'), follow('#elsewhere'), follow('#p=missing')])
  assert.equal(warnings.length, 1)
  const pending = follow(link)
  shell.load(4)
  await pending
  assert.equal(opened.length, 1)
  shell.isConnected = false
  await follow('#p=missing')
  assert.equal(warnings.length, 1)
})

const step = 1 / 30
const land = (i) => m.fieldKey(m.preset(i))

test('WebMCP cuts keep the full scene and the open menu while the next landscape loads', async () => {
  const first = land(0)
  const target = m.presets.findIndex((_, i) => land(i) !== first)
  assert.ok(target > 0, 'the library has a second landscape')
  const { name } = m.presets[target]
  const local = launch(m, { slow: 1 })
  let previews = 0
  const preview = () => { previews++ }
  local.lab.showLoadingView = preview
  local.shell.menu('help')
  local.shell.load(target)
  assert.equal(previews, 1, 'a local selection still requests its usual preview')
  assert.equal(local.shell.popup, null)
  local.frame(2)

  const requests = { load_scene: { name }, open_scene: { json: local.lab.json() }, step_scene: { to: 'next' } }
  for (const [tool, args] of Object.entries(requests)) {
    previews = 0
    const app = launch(m, { slow: 1 })
    const { lab, shell } = app
    if (target > 1) shell.load(target - 1)
    app.frame()
    const scene = lab.settings
    // The harness has no GPU submission to mark the last full picture.
    lab.drawn = { scene, sim: lab.sim, renderer: lab.renderer, recorded: false }
    lab.showLoadingView = preview
    shell.menu('help')
    const use = (id, input) => m.runTool(m.agentTools.find(item => item.name === id), shell.webMcpHost, input)
    const reply = await use(tool, args)
    assert.equal(reply.error, undefined, tool)
    app.frame(0.5)
    const status = await use('get_status')
    assert.deepEqual([status.scene, status.loading], [name, true], tool)
    assert.ok(lab.last?.scene === scene, tool)
    app.frame(0.6)
    assert.equal((await use('get_status')).loading, false, tool)
    assert.equal(lab.index, target, tool)
    assert.equal(shell.popup, 'help', tool)
    assert.equal(previews, 0, tool)
  }
})

test('WebMCP history returns confirmations without a preview or banner', async () => {
  const app = launch(m, { slow: 1 })
  const { shell, lab } = app
  const use = (id, input) => m.runTool(m.agentTools.find(item => item.name === id), shell.webMcpHost, input)
  const banners = []
  shell.say = message => banners.push(message)
  let previews = 0
  lab.showLoadingView = () => { previews++ }
  const target = m.presets.findIndex((_, i) => land(i) !== land(0))
  const { name } = m.presets[target]
  await use('load_scene', { name })
  app.frame(2)
  for (const action of ['undo', 'redo']) {
    const reply = await use('do_action', { action })
    assert.ok(reply.result, action)
    app.frame(2)
    assert.equal(lab.index, action === 'undo' ? 0 : target)
  }
  assert.equal((await use('go_to_step', { step: 0 })).step, 0)
  app.frame(2)
  assert.equal(lab.index, 0)
  assert.deepEqual(banners, [])
  assert.equal(previews, 0)
  shell.edits.redo()
  assert.equal(banners.length, 1, 'manual history still announces the step')
})

/** Effects that take this long, only for the land of these scenes. */
const slow = (seconds, ...scenes) => {
  const lands = scenes.map(land)
  return (s) => lands.includes(m.fieldKey(s)) ? seconds : 0
}
const soft = { mode: 'Soft morph', hold: 0, out: 0.75, in: 0.75 }
const stops = { scenes: [0, 5, 6], hold: 4, out: 1, back: 1 }

/** Every way to scene 5. Each gives the seconds until it leaves the scene on screen. */
const ways = {
  'a morph': [{}, (app) => { app.shell.morphTo(5, soft); return 0 }],
  'the die': [{}, (app) => { app.shell.randomScenes.take = () => 5; app.shell.randomScene(); return 0 }],
  'a step back in the history': [{}, (app) => {
    const settings = m.preset(5)
    app.shell.morphInto({ index: 5, settings, loaded: settings, shared: false, edited: false, given: undefined }, soft)
    return 0
  }],
  'a tour that starts': [{}, (app) => { app.shell.playTour(trial(m, { ...stops, scenes: [5, 6, 7] })); return 0 }],
  'Next': [{ tour: trial(m, stops) }, (app) => { app.shell.stepCue(1); return 0 }],
  'Next with a fade': [{ tour: trial(m, { ...stops, mode: 'Fade' }) }, (app) => { app.shell.stepCue(1); return 0 }],
  'Next with a cut': [{ tour: trial(m, { ...stops, mode: 'Cut', out: 0, back: 0 }) }, (app) => { app.shell.stepCue(1); return 0 }],
  'the end of a hold': [{ tour: trial(m, stops) }, () => 4],
  'the end of a short hold with a fade': [{ tour: trial(m, { ...stops, mode: 'Fade', hold: 0.5 }) }, () => 0.5],
  'the tour after this one': [{ tour: trial(m, { ...stops, scenes: [0], loop: false }) }, (app) => {
    app.shell.playNext(trial(m, { ...stops, scenes: [5, 6, 7] }))
    return 4
  }],
}
/** Play on, and say when the scene on screen changed and what it did until then. */
function follow(app, seconds) {
  const { shell, lab } = app, seen = []
  let time = 0, began, came, largest = 0
  while (time < seconds) {
    const before = lab.sim.signalTime, { flow } = lab.settings, { sim } = lab
    app.frame(step)
    time += step
    if (lab.sim === sim && !shell.track.active) assert.ok(lab.sim.signalTime > before, `the water stands still after ${time.toFixed(2)} s`)
    if (shell.track.active) largest = Math.max(largest, Math.abs(lab.settings.flow - flow))
    if (began === undefined && (shell.track.active || lab.index !== 0)) began = time
    if (came === undefined && lab.index !== 0) came = time
    if (seen.at(-1) !== lab.index) seen.push(lab.index)
  }
  return { began, came, seen, largest }
}
const near = (a, b, about, room = 3 * step) => assert.ok(Math.abs(a - b) <= room, `${about}: ${a}, not ${b}`)

for (const [name, [options, go]] of Object.entries(ways)) test(`${name} waits for the effects of the next scene, and the last one plays on`, () => {
  // With every effect there, it goes over at once. That is how it has always been.
  const ready = launch(m, options), leaves = go(ready), at = follow(ready, leaves + 3)
  near(at.began, leaves, 'it leaves when it is asked to')
  // The land is ready long before, so only the effects are missing.
  const app = launch(m, { ...options, effects: slow(2 + leaves, 5) })
  go(app)
  const late = follow(app, leaves + 5)
  // A tour compiles the next scene from the first moment of a hold.
  near(late.began, 2 + leaves, 'it leaves once the effects are there')
  near(late.came - late.began, at.came - at.began, 'the transition takes as long as ever')
  near(late.largest, at.largest, 'and moves as evenly', 1e-3)
  assert.deepEqual(late.seen.slice(0, 2), [0, 5])
  assert.deepEqual(app.page, [])
})

test('a tour that waited neither catches up nor loses time', () => {
  // The rest of the frame that ended the hold belongs to the transition, and what is left of that to the next hold.
  const times = (effects) => {
    const app = launch(m, { tour: trial(m, { ...stops, hold: 1.01, out: 0.53, back: 0.71 }), effects }), waits = [], places = []
    let waited = 0
    for (let i = 0; i < 540; i++) {
      app.frame(step)
      if (app.shell.waitingForMorph) waited += step
      if (places.at(-1) !== app.lab.index) { places.push(app.lab.index); waits.push([i * step - waited, app.tour.elapsed]) }
    }
    return { places, waits, waited }
  }
  const ready = times(() => 0), late = times(slow(3, 5, 6))
  assert.equal(ready.waited, 0)
  assert.ok(late.waited > 2, `it waited ${late.waited} s`)
  for (const [i, [time, elapsed]] of late.waits.entries()) {
    assert.equal(late.places[i], ready.places[i])
    near(time, ready.waits[i][0], `stop ${i + 1} comes when it should`, 2 * step * (i + 1))
    if (i) near(elapsed, ready.waits[i][1], `stop ${i + 1} begins its hold where it should`, step + 1e-9)
  }
})

test('what is chosen during a wait wins, and the first choice never shows', () => {
  const choices = {
    'another morph': (app) => app.shell.morphTo(6, soft),
    'the die': (app) => { app.shell.randomScenes.take = () => 6; app.shell.randomScene() },
    'a pick': (app) => app.shell.load(6),
    'a tour': (app) => app.shell.playTour(trial(m, { ...stops, scenes: [6, 7], hold: 30 })),
  }
  // Each way meets two of the choices.
  const pairs = Object.entries(ways).flatMap((way, i) => [0, 1].map((n) => [way, Object.entries(choices)[(i + n) % 4]]))
  for (const [[first, [options, go]], [second, choose]] of pairs) {
    const app = launch(m, { ...options, effects: slow(7, 5) }), leaves = go(app)
    app.run(leaves + 1, step)
    assert.ok(app.shell.waitingForMorph && app.lab.index === 0, `${first} waits`)
    choose(app)
    const { seen } = follow(app, 4)
    assert.deepEqual(seen.filter((i) => i), [6], `${first}, then ${second}`)
    assert.equal(!!app.shell.waitingForMorph, false)
  }
})

test('Previous during a wait stays with the scene on screen', () => {
  const app = launch(m, { tour: trial(m, { ...stops, hold: 30 }), effects: slow(2, 5) })
  app.shell.stepCue(1)
  app.run(1, step)
  app.shell.stepCue(-1)
  assert.deepEqual([app.lab.index, app.tour.position, app.tour.departing], [0, 0, false])
  app.run(5, step)
  assert.deepEqual([app.lab.index, app.track.active], [0, false])
})

test('a paused page waits without going over, and goes on after Play', () => {
  const app = launch(m, { tour: trial(m, stops), effects: slow(1, 5) })
  app.shell.stepCue(1)
  app.run(0.5, step)
  app.shell.pause()
  app.run(3, step)
  assert.deepEqual([app.lab.index, app.track.active], [0, false])
  app.shell.pause()
  assert.deepEqual(follow(app, 2).seen, [0, 5])
})

test('an effect that does not compile leaves the scene on screen', () => {
  const broken = (s) => slow(1, 5)(s) > 0
  for (const name of ['a morph', 'the die', 'a tour that starts']) {
    const [options, go] = ways[name], app = launch(m, { ...options, effects: slow(0.5, 5), broken }), said = []
    app.shell.hint = (text, kind) => { if (kind) said.push([text, kind]) }
    go(app)
    const { seen, began } = follow(app, 5)
    assert.deepEqual([seen, began, app.tour, app.shell.destination], [[0], undefined, null, null], name)
    assert.deepEqual(said, [['The next scene could not be prepared. This one stays.', 'Warning']])
    assert.equal(app.compiled.length, 2, 'it had a second try')
    // The next choice is a new one.
    app.shell.morphTo(6, soft)
    assert.deepEqual(follow(app, 3).seen, [0, 6])
  }
  // Nobody may be there to start a tour again, so it goes on without that scene.
  const app = launch(m, { tour: trial(m, stops), effects: slow(0.5, 5), broken })
  assert.deepEqual(follow(app, 40).seen.slice(0, 4), [0, 6, 0, 6])
})

test('a tour in which no other scene can be prepared comes to rest', () => {
  for (const scenes of [[0, 5], [0, 5, 6], [0, 5, 6, 7]]) for (const loop of [true, false]) {
    const app = launch(m, { tour: trial(m, { ...stops, scenes, loop }), effects: () => 0.05, broken: () => true }), said = []
    app.shell.hint = (text, kind) => { if (kind) said.push(text) }
    // It passes over each of them once.
    app.run(20, step)
    const { length } = app.compiled, warnings = said.length
    assert.ok(warnings > 0 && warnings <= scenes.length, `${warnings} warnings for ${scenes.length} stops`)
    app.run(40, step)
    assert.deepEqual([app.lab.index, app.compiled.length, said.length, !!app.shell.waitingForMorph], [0, length, warnings, false], `${scenes}, loop ${loop}`)
  }
})

test('a phone builds a large land once for the scene that comes', () => {
  // A land above the limit is handed over to the next scene and not kept.
  const phone = { seconds: 0.4, compact: true, limit: 48 * 1024 ** 2, mesh: 60e6 }
  for (const way of ['a morph', 'the die', 'a tour that starts', 'Next']) {
    const [options, go] = ways[way], app = launch(m, { ...options, worker: phone }), { worker } = m.landscapes, answer = worker.build
    let asked = 0
    worker.build = (settings, ...more) => {
      if (m.fieldKey(settings) === land(5)) asked++
      return answer(settings, ...more)
    }
    app.run(1, step)
    app.page.length = 0
    go(app)
    app.run(4, step)
    assert.deepEqual([app.lab.index, asked, app.page.length], [5, 1, 0], way)
  }
})

test('an effect that compiles at the second try only takes longer', () => {
  let tries = 0
  const app = launch(m, { effects: slow(0.5, 5), broken: () => !tries++ })
  app.shell.morphTo(5, soft)
  const { began, seen } = follow(app, 3)
  assert.deepEqual(seen, [0, 5])
  near(began, 1, 'after two tries')
})

test('Undo and Reset all do the same with and without a wait', () => {
  const play = (effects) => {
    const app = launch(m, { effects }), { mist } = app.base
    app.tune({ mist: mist + 7 })
    app.run(1, step)
    app.shell.morphTo(5, soft)
    app.run(4, step)
    const arrived = [app.lab.index, app.base.mist, app.history.steps.size]
    app.undo()
    app.run(4, step)
    const back = [app.lab.index, app.base.mist - mist]
    app.undo()
    app.run(4, step)
    const first = [app.lab.index, app.base.mist - mist]
    app.redo()
    app.redo()
    app.run(6, step)
    return { arrived, back, first, again: [app.lab.index, app.base.mist] }
  }
  const { back, first, ...rest } = play(slow(2, 5))
  assert.deepEqual([back, first], [[0, 7], [0, 0]])
  assert.deepEqual({ back, first, ...rest }, play(() => 0))
})

test('an edit during a wait does what it does during a transition', () => {
  // A morph by hand ends with it, and the edited scene stays.
  const app = launch(m, { effects: slow(2, 5) })
  app.shell.morphTo(5, soft)
  app.run(1, step)
  app.tune({ mist: 63 })
  app.run(4, step)
  assert.deepEqual([app.lab.index, app.base.mist, app.shell.destination, !!app.shell.waitingForMorph], [0, 63, null, false])
  // A tour goes on from what was changed, and its next scene has none of it.
  const touring = launch(m, { tour: trial(m, stops), effects: slow(6, 5) })
  touring.run(5, step)
  touring.tune({ mist: 63 })
  touring.run(0.5, step)
  assert.deepEqual([touring.lab.index, touring.base.mist, touring.track.active], [0, 63, false])
  touring.run(3, step)
  assert.deepEqual([touring.lab.index, touring.base.mist], [5, touring.tour.current.settings.mist])
})

test('the volume, the quality and the size that someone sets during a wait last through it', () => {
  const changes = { volume: { audioLevel: 12 }, quality: { quality: 'Low' }, size: { size: '4K' } }
  for (const [name, change] of Object.entries(changes)) for (const way of ['a morph', 'the die', 'Next', 'a tour that starts']) {
    const [options, go] = ways[way], [[key, value]] = Object.entries(change)
    // Without sound a tour takes the volume of each scene.
    if (name === 'volume' && !['a morph', 'the die'].includes(way)) continue
    const app = launch(m, { ...options, effects: slow(2, 5) })
    go(app)
    app.run(1, step)
    app.tune(change)
    // Another quality has effects of its own.
    app.run(6, step)
    assert.deepEqual([app.lab.index, app.base[key]], [5, value], `${name}, ${way}`)
  }
})

test('a blend asks for what it draws on the way, and a cut or a fade does not', () => {
  const app = launch(m, { effects: () => 0 }), { flow } = app.base, to = m.preset(5).flow
  app.shell.morphTo(5, soft)
  const [end, ...way] = app.blends[0].map((s) => (s.flow - flow) / (to - flow))
  assert.equal(end, 1, 'the scene itself')
  assert.ok(way.length === 3 && way.every((x, i) => x > (way[i - 1] ?? 0) && x < 1), `three places on the way: ${way}`)
  for (const mode of ['Fade', 'Cut']) {
    const other = launch(m, { tour: trial(m, { ...stops, mode }) })
    other.shell.stepCue(1)
    other.run(4, step)
    assert.deepEqual([other.lab.index, other.blends.length], [5, 0], mode)
  }
})

const pendingMix = async (more = {}) => {
  const app = launch(m, { slow: 1.5 })
  const use = (name, args) => m.runTool(m.agentTools.find(tool => tool.name === name), app.shell.agentHost, args)
  const scene = 'Overtime at the Outfall'
  const { mix } = await use('mix_scenes', { scene, position: 90, ...more })
  assert.equal(mix.position, 90)
  assert.equal(app.lab.stage.waitingForPartner, true)
  assert.equal((await use('get_status')).loading, true)
  app.tick(2)
  assert.equal(app.lab.stage.waitingForPartner, false)
  return { app, use, scene }
}

test('a queued mix still protects A after B arrives and until the fader lands', async () => {
  const { app, use, scene } = await pendingMix()
  const fader = app.lab.crossfader, rain = fader.slot('A').settings.rain
  const edit = () => use('change_settings', { settings: { rain: 88 } })
  const apply = () => use('finish_mix', { action: 'apply' })
  for (const seconds of [0, 1 / 60, 3 / 60]) {
    app.run(seconds, 1 / 60)
    assert.ok(fader.position < fader.dial)
    assert.equal((await use('get_status')).loading, true)
    assert.match((await edit()).error, /loading/)
  }
  app.run(1)
  assert.equal((await use('get_status')).loading, false)
  assert.equal(fader.position, 0.9)
  assert.equal((await edit()).values.rain, 88)
  assert.equal(fader.slot('A').settings.rain, rain)
  assert.equal(fader.slot('B').settings.rain, 88)
  assert.equal((await apply()).scene, scene)
})

test('a queued mix cannot be applied to A one frame after the worker finishes', async () => {
  const { app, use } = await pendingMix()
  app.frame(1 / 60)
  assert.match((await use('finish_mix', { action: 'apply' })).error, /loading/)
  assert.ok(app.lab.crossfader)
})

test('a queued mix can be redirected or cancelled during the glide', async () => {
  const { use } = await pendingMix()
  assert.equal((await use('mix_scenes', { position: 10 })).mix.position, 10)
  assert.equal((await use('get_status')).loading, false)

  const other = await pendingMix()
  assert.equal((await other.use('finish_mix', { action: 'cancel' })).mix, null)
  assert.equal((await other.use('get_status')).loading, false)
})

test('a queued mix releases edits when an automatic sweep begins', async () => {
  const { app, use } = await pendingMix({ sweep_seconds: 8 })
  app.frame(1 / 60)
  const status = await use('get_status')
  assert.equal(status.mix.moving, true)
  assert.equal(status.loading, false)
  assert.equal((await use('change_settings', { settings: { rain: 88 } })).values.rain, 88)
})

test('a manual move back to the same position supersedes a queued automatic sweep', async () => {
  for (const replace of [false, true]) {
    const { app } = await pendingMix({ sweep_seconds: 8 })
    const mix = app.lab.crossfader
    const original = mix.seconds
    assert.notEqual(original, 8)
    if (replace) mix.choose('B', 5)
    mix.follow(.3)
    mix.follow(.9)
    app.frame(1 / 60)
    assert.equal(mix.seconds, original, 'the previous request cannot change the duration')
    assert.equal(mix.running, false)
    app.run(1)
    assert.equal(mix.position, .9)
    assert.equal(mix.moving, false)
  }
})
