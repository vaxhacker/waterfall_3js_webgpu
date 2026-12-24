// NEVER RUN IN THIS FORM. An earlier form ran seeds 1 to 12, 30 steps each, on 23 December. The part about
// settings on their way back to the tour ("back") was added after that. Its checks may still be wrong in places.
// Random work in random tours, against a second app that gets the same tours and nobody's hands.
// SEED=7 SEQUENCES=1 STEPS=40 node --test tests/drivers-random.test.mjs repeats one run.
// SKIP=name,name leaves out checks that are known to fail, to look behind them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch, load, trial } from './driven-app.mjs'

const { SEED = '1', SEQUENCES = '60', STEPS = '30', SKIP = '', ONLY = '', VERBOSE } = process.env
const skip = new Set(SKIP.split(',').filter(Boolean))
const [m, shadow] = [await load(), await load(process.cwd(), 'shadow')]

const { controls, assignable, isMacro, macroKeys, presets, choices, switches } = m
const windows = new Set(m.appearanceKeys)
const personal = new Set(['audioLevel', 'quality', 'hdr', 'size'])
const numbers = Object.keys(controls)
const every = Object.keys(m.preset(0))
const blended = (key) => key in controls && assignable(key) && !isMacro(key) && !windows.has(key) && key !== 'patternSeed'
const internal = (key) => key === 'tempo' || /^(rate|depth|phase|sync|division|shape|envelope|loop|attack|decay|sustain|hold|release|swing|skew|steps|smooth|pulse|random|jitter)[A-D]$/.test(key)
// The clock of the oscillators starts again with every edit.
const aside = new Set(['lfoClock', ...personal])
const modes = ['Match', 'Cut', 'Fade', 'Bitshift', 'Ring mod', 'Iris', 'Wipe', 'Soft morph', 'Soft morph', 'Cascade morph', 'Cascade morph']

function dice(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = (list) => list[Math.floor(next() * list.length)]
  return { next, pick, chance: (p) => next() < p, whole: (n) => Math.floor(next() * n) }
}
const favourites = ['mist', 'flow', 'mist', 'bloom', 'exposure', 'gravity', 'lensMm', 'fStop', 'viscosity', 'rateA', 'depthB', 'macro1', 'macro2', 'macro4',
  'accentHue', 'glassOpacity', 'frameRadius', 'frameYaw', 'terrainSeed', 'rockHeight', 'audioRumble', 'timeScale', 'patternSeed', 'iso', 'azimuth', 'elevation']
  .filter((key) => key in controls)
/** Looked at after every single frame. The rest of the settings now and then. */
const watched = [...new Set([...favourites, 'look', 'theme', 'liquid', 'path', 'routes', 'macroMap', 'macro3', 'fov', 'spray'])].filter((key) => every.includes(key))
const someNumber = (d) => (d.chance(0.75) ? d.pick(favourites) : d.pick(numbers))
function value(d, key) {
  const [, min, max, step] = controls[key]
  return Number(Math.min(max, Math.max(min, min + Math.round(d.next() * (max - min) / step) * step)).toFixed(6))
}

/** One thing somebody does, as data, so a failing run can be cut down. */
function plan(d, i) {
  if (i === 0 || d.chance(0.02)) {
    const hold = d.pick([[4], [1], [0, 3], [2, 0, 1]]), [out, back] = d.pick([[2, 2], [0.6, 0.9], [0, 0], [0.05, 0], [1, 3]])
    return { do: 'tour', kind: d.chance(0.12) ? 'macros' : 'trial', shared: d.chance(0.15), flow: i > 0 && d.chance(0.5), loop: d.chance(0.8), hold, out, back,
      mode: [d.pick(modes), d.pick(modes), d.pick(modes)], scenes: [d.whole(presets.length), d.whole(presets.length), d.whole(presets.length)],
      routes: d.pick([{}, {}, { mist: 1 }, { mist: 1, flow: 2, bloom: 1 }, { macro1: 1, mist: 2 }, { rateA: 2, mist: 1 }]) }
  }
  const roll = d.next()
  if (roll < 0.34) return { do: 'run', seconds: d.pick([0.05, 0.3, 1, 2, 5]), dt: d.pick([0.001, 0.016, 0.05, 0.05, 0.2, 0.7]) }
  if (roll < 0.44) return { do: 'press', key: someNumber(d), id: 1 }
  if (roll < 0.58) return { do: 'drag', to: d.next() }
  if (roll < 0.66) return { do: d.pick(['release', 'release', 'release', 'lose', 'remove']) }
  if (roll < 0.72) { const key = someNumber(d); return { do: 'tune', patch: { [key]: value(d, key) } } }
  if (roll < 0.75) { const key = d.pick(Object.keys(choices)); return { do: 'tune', patch: { [key]: d.pick(choices[key][1]) } } }
  if (roll < 0.77) { const key = d.pick(Object.keys(switches)); return { do: 'tune', patch: { [key]: d.chance(0.5) } } }
  if (roll < 0.79) return { do: 'tune', patch: Object.fromEntries(Array.from({ length: 12 }, () => { const key = d.pick(numbers); return [key, value(d, key)] })) }
  if (roll < 0.82) return { do: 'map', key: d.pick(['mist', 'flow', 'bloom', 'macro1', 'rateA']), bit: d.pick([1, 2]) }
  if (roll < 0.835) return { do: 'own', patch: d.pick([{ quality: 'Low' }, { quality: 'High' }, { audioLevel: 33 }, { audioLevel: 71 }]) }
  if (roll < 0.845) return { do: 'sound' }
  if (roll < 0.87) return { do: 'pause' }
  if (roll < 0.88) return { do: 'hold' }
  if (roll < 0.91) return { do: 'step', by: d.pick([1, 1, -1]) }
  if (roll < 0.92) return { do: 'loop' }
  if (roll < 0.925) return { do: 'seek', to: d.whole(3) }
  if (roll < 0.93) return { do: 'follow', scenes: [d.whole(presets.length), d.whole(presets.length)], mode: [d.pick(modes)] }
  if (roll < 0.94) return { do: 'stop' }
  if (roll < 0.945) return { do: 'restore' }
  if (roll < 0.965) return { do: 'undo' }
  if (roll < 0.975) return { do: 'redo' }
  if (roll < 0.982) return { do: 'load', index: d.whole(presets.length) }
  if (roll < 0.987) return { do: 'morph', index: d.whole(presets.length) }
  if (roll < 0.993) return { do: 'mix', position: d.pick([0, 0.3, 0.7, 1]), finish: d.pick(['cancel', 'apply']) }
  return { do: d.pick(['home', 'flip', 'clock']) }
}
const plans = (seed, steps) => { const d = dice(seed); return Array.from({ length: steps }, (_, i) => plan(d, i)) }

function tourOf(m, step, name = 'Trial') {
  if (step.kind === 'macros') return { ...m.macroTour, loop: step.loop, cues: m.macroTour.cues.slice(0, 3).map((c) => ({ ...c, settings: c.settings, hold: Math.max(c.hold / 4, 1), out: step.out, in: step.back, mode: step.mode[0] })) }
  return { ...trial(m, { mode: step.mode, hold: step.hold ?? 3, out: step.out ?? 1, back: step.back ?? 1, loop: step.loop ?? false, scenes: step.scenes,
    more: { routes: step.routes ?? {}, depthA: 20, depthB: 15, rateA: 0.4, rateB: 0.15 } }), name, ...(step.shared ? { shared: true } : {}) }
}

/** Enough to notice that a tour was written to. */
const sum = (tour) => tour.cues.reduce((total, { settings }) => { for (const key of numbers) total += settings[key] || 0; return total }, tour.cues.length)
class Broken extends Error {}
function check(name, ok, message) { if (!ok && !skip.has(name) && (!ONLY || ONLY === name)) throw new Broken(`[${name}] ${typeof message === 'function' ? message() : message}`) }
const near = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)))
const alike = (a, b) => near(a, b) || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))

function play(steps) {
  const a = launch(m), b = launch(shadow)
  /** What was taken from the tour, with the value it must keep, and until when. */
  const taken = new Map()
  let slider, mirrored = false, tourText = 0, lastEdit
  const clone = (settings) => ({ ...settings })
  const modulated = (app) => app.m.modulate(app.base, app.lab.sim.signalTime, app.lab.chain)
  const holding = () => (slider?.held ? slider.param : undefined)
  const both = (f) => { f(a); f(b); a.update(); b.update() }

  function invariants(where, full = true) {
    const { base } = a, at = () => `${where}, stop ${a.tour?.position}, ${a.track.active ? 'in a transition' : 'at rest'}`
    const keys = full ? every : watched
    for (const key of full ? numbers : watched) {
      const v = base[key]
      if (typeof v === 'number' && !(v >= controls[key][1] - 1e-9 && v <= controls[key][2] + 1e-9)) check('finite', false, `${key} is ${v} after ${at()}`)
    }
    const held = holding()
    check('holds end', !!a.shell.drivers.above('tour') === !!held, () => `drivers say ${[...(a.shell.drivers.above('tour') ?? [])]}, slider held ${held} after ${at()}`)
    const live = modulated(a)
    if (held && slider.moved && !a.lab.crossfader && !(a.track.active && !a.tour))
      check('hand shows', near(live[held], base[held]), () => `the hand holds ${held}, saved as ${base[held]}, on screen ${live[held]}, after ${at()}`)
    if (a.tour && mirrored) {
      check('tour goes on', !!b.tour && a.tour.position === b.tour.position && a.track.active === b.track.active && near(a.tour.elapsedHold, b.tour.elapsedHold),
        () => `the tour is at ${a.tour.position}/${a.tour.elapsedHold}/${a.track.active}, an untouched one at ${b.tour?.position}/${b.tour?.elapsedHold}/${b.track.active}, after ${at()}`)
      const theirs = b.base
      for (const key of keys) {
        if (base[key] === theirs[key] || aside.has(key) || taken.has(key) || alike(base[key], theirs[key])) continue
        check('only what was taken', false, `${key} is ${JSON.stringify(base[key])?.slice(0, 90)}, untouched ${JSON.stringify(theirs[key])?.slice(0, 90)}, after ${at()}`)
      }
      const calm = !held && ![...taken.keys()].some((key) => internal(key) || isMacro(key) || ['routes', 'routeAmounts', 'routeRanges', 'macroMap', 'chainLanes'].includes(key))
      if (calm && !Object.keys(base.routes).some(internal)) {
        const other = modulated(b)
        for (const key of Object.keys(base.routes)) if (!taken.has(key)) check('oscillators keep time', near(live[key], other[key]), () => `${key} swings to ${live[key]}, untouched ${other[key]}, after ${at()}`)
      }
      if (full && !a.track.active && !a.tour.entering) {
        const { sceneOwner, loadedScenes } = a.shell, loaded = loadedScenes.known(sceneOwner), before = b.shell.loadedScenes.known(b.shell.sceneOwner)
        if (!taken.size) check('untouched is not edited', !sceneOwner.edited, () => `the scene counts as edited after ${at()}`)
        else if (loaded && before) for (const key of taken.keys())
          if (!aside.has(key)) check('reset', alike(loaded[key], before[key]), () => `Reset all would bring ${key} to ${JSON.stringify(loaded[key])?.slice(0, 80)}, the tour has ${JSON.stringify(before[key])?.slice(0, 80)}, after ${at()}`)
      }
    }
    if (a.tour) for (const [key, { value, until }] of taken) {
      // On its way back to the tour.
      if (until === 'back' || (until === 'windows' && a.track.active)) continue
      check(windows.has(key) ? 'window look stays' : 'value stays', alike(base[key], value), () => `${key} was left at ${JSON.stringify(value)?.slice(0, 80)} and is ${JSON.stringify(base[key])?.slice(0, 80)} after ${at()}`)
    }
    if (!full) return
    if (tourText && a.tour?.tour.name === 'Trial') check('tour unchanged', sum(a.tour.tour) === tourText, () => `the tour itself changed after ${at()}`)
    const { edits } = a.shell, { history } = edits
    if (!a.tour && !a.lab.crossfader && !a.track.active && a.shell.destination === null && !edits.gesture.held && !edits.adrift) {
      const state = history.state(history.line.at, base)
      for (const key of every) if (state[key] !== base[key] && !aside.has(key) && !alike(state[key], base[key])) check('history', false, `the step says ${key} ${JSON.stringify(state[key])?.slice(0, 80)}, the screen ${JSON.stringify(base[key])?.slice(0, 80)} after ${at()}`)
    }
  }
  function took(before, after) {
    const pass = a.track.passage, half = pass && a.lab.stage.blend?.progress >= 0.5
    for (const key of every) {
      if (Object.is(before[key], after[key]) || aside.has(key)) continue
      const until = !pass || pass.swapped ? 'next' : !pass.blend ? 'next' : blended(key) ? 'after' : windows.has(key) && !half ? 'windows' : 'next'
      taken.set(key, { value: after[key], until })
    }
  }
  function frame(dt) {
    const before = a.base, pass = a.track.passage, was = pass && { ...pass }, scene = a.shell.inputScene
    const held = holding()
    a.frame(dt); b.frame(dt)
    if (!a.tour) return
    const now = a.track.passage
    const blend = was?.blend ?? now?.blend, arrived = a.shell.inputScene !== scene
    const swapped = arrived || (!!now?.swapped && !was?.swapped)
    if (blend && !was) for (const [key, it] of taken) if (blended(key) || windows.has(key)) it.until = 'back'
    // What the hand holds goes along with a blend, and over a cut.
    if (held && assignable(held) && !isMacro(held) && (blend || swapped)) taken.set(held, { value: before[held], until: 'after' })
    if (swapped && !(was?.swapped)) {
      for (const [key, it] of taken) if (it.until !== 'after') taken.delete(key); else it.until = 'next'
      if (held && isMacro(held)) taken.set(held, { value: a.base[held], until: 'next' })
    }
  }
  const edit = (f) => {
    const before = clone(a.base), tour = a.tour, owner = a.shell.sceneOwner, active = a.track.active
    f()
    if (tour) check('tour goes on', a.tour === tour && a.track.active === active, 'an edit ended the tour')
    else if (!a.tour) mirrored = false
    const after = a.base
    took(before, after)
    const keys = every.filter((key) => before[key] !== after[key] && !aside.has(key) && !alike(before[key], after[key]))
    if (keys.length && !slider?.held) lastEdit = { keys, before, after: clone(after), owner, tour, blend: active }
    return { before, after }
  }

  const doing = {
    tour(step) {
      slider?.release()
      const make = (app) => tourOf(app.m, step)
      if (step.flow) { both((app) => app.shell.playTour(make(app))); mirrored = false }
      else { both((app) => { app.lab.audio.ceiling = undefined; app.shell.openTour(make(app)) }); mirrored = true }
      taken.clear(); lastEdit = undefined
      tourText = step.kind === 'macros' || !a.tour ? 0 : sum(a.tour.tour)
    },
    run({ seconds, dt }) {
      const n = Math.min(80, Math.max(1, Math.round(seconds / dt)))
      for (let i = 0; i < n; i++) { frame(dt); invariants(`frame ${i + 1} of ${n} at ${dt} s`, i === n - 1 || i % 12 === 3) }
    },
    press({ key }) {
      if (slider) slider.remove()
      const before = modulated(a)[key], clock = clone(modulated(a))
      slider = a.slider(key)
      slider.press(); slider.moved = false
      const after = modulated(a)
      check('press moves nothing', near(after[key], before), () => `${key} jumps from ${before} to ${after[key]} when it is pressed`)
      for (const other of Object.keys(a.base.routes)) if (!isMacro(key)) check('press disturbs nothing', near(after[other], clock[other]), () => `${other} jumps from ${clock[other]} to ${after[other]} when ${key} is pressed`)
    },
    drag({ to }) {
      if (!slider?.held) return
      const { param } = slider, [, min, max, step] = controls[param]
      const next = Number(Math.min(max, Math.max(min, min + Math.round(to * (max - min) / step) * step)).toFixed(6))
      edit(() => slider.move(next))
      slider.moved = true
      if (!a.lab.crossfader) check('drag lands', near(a.base[param], next), () => `${param} was dragged to ${next} and is ${a.base[param]}`)
    },
    release() { if (slider?.held) letGo(() => slider.release()) },
    lose() { if (slider?.held) letGo(() => slider.lose()) },
    remove() { if (slider) { letGo(() => slider.remove()); slider = undefined } },
    tune({ patch }) { edit(() => a.tune(patch)) },
    map({ key, bit }) { edit(() => { a.shell.mapLFO({ detail: { key, bit } }); a.update() }) },
    own({ patch }) { both((app) => { app.shell.change({ detail: patch }) }); if (!a.tour) mirrored = false },
    sound() { both((app) => { app.lab.audio.enabled = !app.lab.audio.enabled; app.lab.holdVolume() }) },
    pause() { both((app) => app.shell.pause()) },
    hold() { if (a.tour) both((app) => app.shell.holdTour()) },
    loop() { if (a.tour) both((app) => app.shell.followTour({ ...app.tour.tour, loop: !app.tour.tour.loop })) },
    step({ by }) { if (a.tour) jump(() => both((app) => app.shell.stepCue(by))) },
    seek({ to }) { if (a.tour) jump(() => both((app) => app.shell.jumpToCue(Math.min(to, app.tour?.tour.cues.length - 1)))) },
    follow(step) { if (a.tour) both((app) => app.shell.playNext(tourOf(app.m, step, 'Next'))) },
    stop() {
      const macros = !!a.tour?.tour.openMacros
      both((app) => app.shell.stopTour())
      check('stop', !a.tour && !a.track.active, 'the tour goes on after Stop')
      if (macros) check('stop frees macros', !['macro1', 'macro2', 'macro3', 'macro4'].some((key) => a.base.routes[key]), 'Stop left macros moving')
      mirrored = false; taken.clear()
    },
    restore() {
      const before = clone(a.base), tour = a.tour?.tour.name, index = a.lab.index
      if (a.track.active || a.shell.destination !== null || a.tour?.departing) return
      both((app) => { app.lab.crossfader ||= undefined; app.shell.restoreSession(app.shell.session()) })
      for (const key of every) if (a.base[key] !== before[key] && !aside.has(key)) check('restore', alike(a.base[key], before[key]), () => `${key} was ${JSON.stringify(before[key])?.slice(0, 80)} and is ${JSON.stringify(a.base[key])?.slice(0, 80)} after an update of the app`)
      check('restore', a.tour?.tour.name === tour && a.lab.index === index, () => `the tour ${tour} at ${index} came back as ${a.tour?.tour.name} at ${a.lab.index}`)
      mirrored = false; taken.clear(); tourText = 0
    },
    undo() {
      const { gesture } = a.shell.edits, held = gesture.held, last = lastEdit, tour = a.tour, owner = a.shell.sceneOwner
      const active = a.track.active
      a.shell.edits.undo(); a.update()
      if (held) return
      check('undo ends the tour', !a.tour, 'the tour goes on after Undo')
      if (tour && last?.tour === tour && last.owner === owner && !active && !last.blend)
        for (const key of last.keys) check('undo takes the edit back', alike(a.base[key], last.before[key]), () => `${key} was ${JSON.stringify(last.before[key])?.slice(0, 80)} before the edit and is ${JSON.stringify(a.base[key])?.slice(0, 80)} after Undo`)
      both((app) => app === b && app.shell.stopTour())
      mirrored = false; taken.clear(); lastEdit = undefined
    },
    redo() { const moving = !!a.shell.edited.moving; a.shell.edits.redo(); a.update(); if (!moving) { mirrored = false; taken.clear() } lastEdit = undefined },
    load({ index }) { both((app) => app.shell.load(index)); mirrored = false; taken.clear(); lastEdit = undefined },
    morph({ index }) { both((app) => app.shell.morphTo(index)); mirrored = false; taken.clear(); lastEdit = undefined },
    mix({ position, finish }) {
      both((app) => { app.shell.openMix(); app.lab.crossfader.seek(position); app.shell.syncMix() })
      const v = value(dice(1), 'mist'); a.tune({ mist: v })
      both((app) => app.shell.finishMix(finish))
      mirrored = false; taken.clear(); lastEdit = undefined
    },
    home() { edit(() => { a.shell.home(); a.update() }) },
    flip() { edit(() => { a.shell.flip(); a.update() }) },
    clock() { both((app) => app.shell.restartRecipe()); mirrored = false; taken.clear(); lastEdit = undefined },
  }
  function jump(f) {
    const scene = a.shell.inputScene, held = holding(), value = held && a.base[held]
    f()
    // A cut to a stop starts fresh, apart from what the hand holds.
    if (a.shell.inputScene === scene) return
    taken.clear()
    if (held && assignable(held)) taken.set(held, { value, until: 'next' })
  }
  function letGo(f) {
    const { param } = slider, before = a.base[param], live = modulated(a)[param], routed = !!a.base.routes[param] || Object.keys(a.base.routes).some(isMacro)
    f(); a.update()
    if (!slider) return
    if (a.tour) check('release keeps the value', near(a.base[param], before), () => `${param} goes from ${before} to ${a.base[param]} at release`)
    if (!routed && !a.lab.crossfader) check('release does not jump', near(modulated(a)[param], live), () => `${param} on screen goes from ${live} to ${modulated(a)[param]} at release`)
  }
  steps.forEach((step, i) => {
    try { doing[step.do](step); invariants(step.do) } catch (error) { error.step = i; throw error }
  })
}

function attempt(steps) {
  try { play(steps); return } catch (error) { return error }
}
/** Leave out steps for as long as it breaks in the same way. */
function shrink(steps, error) {
  const kind = (e) => e && (e instanceof Broken ? e.message.match(/^\[[^\]]*\]/)[0] : e.message.slice(0, 40))
  let best = steps.slice(0, error.step + 1), last = error
  for (let size = best.length >> 1; size >= 1; size >>= 1)
    for (let at = best.length - size; at >= 0; at -= size) {
      const shorter = [...best.slice(0, at), ...best.slice(at + size)]
      if (!shorter.length) continue
      const e = attempt(shorter)
      if (kind(e) === kind(error)) { best = shorter.slice(0, (e.step ?? shorter.length) + 1); last = e }
    }
  return { best, last }
}

test('random work in random tours keeps the rules', () => {
  const found = new Map(), began = performance.now()
  let done = 0
  for (let seed = Number(SEED); seed < Number(SEED) + Number(SEQUENCES); seed++) {
    const steps = plans(seed, Number(STEPS)), error = attempt(steps)
    done++
    if (!error) continue
    const kind = error instanceof Broken ? error.message.match(/^\[[^\]]*\]/)[0] : 'thrown: ' + error.message.slice(0, 60)
    const seen = found.get(kind)
    if (seen) { seen.count++; continue }
    const { best, last } = shrink(steps, error)
    found.set(kind, { seed, count: 1, message: last.message.slice(0, 400), steps: best, stack: error instanceof Broken ? '' : error.stack.split('\n').slice(0, 7).join('\n') })
    if (VERBOSE) console.log(kind, 'seed', seed, last.message.slice(0, 300), '\n' + best.map((s) => '  ' + JSON.stringify(s)).join('\n'), found.get(kind).stack)
  }
  const took = Math.round((performance.now() - began) / 1000)
  console.log(`${done} runs of ${STEPS} steps from seed ${SEED} in ${took} s. ${[...found].map(([k, v]) => `${k} ×${v.count} (seed ${v.seed})`).join(', ') || 'Nothing broke.'}`)
  assert.equal(found.size, 0, [...found.values()].map(({ seed, message, steps, stack }) => `seed ${seed}: ${message}\n${steps.map((s) => '  ' + JSON.stringify(s)).join('\n')}\n${stack}`).join('\n\n'))
})
