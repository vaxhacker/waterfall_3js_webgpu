// Random work in random tours, against a second app that gets the same tours and nobody's hands.
// The normal tests make the same few runs each time. SEED=7 SEQUENCES=1000 STEPS=40 node --test
// tests/drivers-random.test.mjs makes others, and prints the seed and the steps of what breaks.
// REPLAY='[{"do":"tour",...},...]' repeats such steps. CHOICES=0 deals the steps as before 24 December 2026. SKIP=name,name leaves out checks that are known to fail, to look behind them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch, load, trial } from './driven-app.mjs'

const { SEED = '1', SEQUENCES = '2', STEPS = '30', SKIP = '', ONLY = '', CHOICES = '1', VERBOSE, REPLAY } = process.env
const skip = new Set(SKIP.split(',').filter(Boolean))
const [m, shadow] = [await load(), await load(process.cwd(), 'shadow')]

const { controls, assignable, isMacro, macros, presets, choices, switches, snap } = m
const windows = new Set(m.appearanceKeys)
const personal = new Set(['audioLevel', 'quality', 'hdr', 'size'])
const numbers = Object.keys(controls)
const every = Object.keys(m.preset(0))
/** What goes along into the next scene of a blend. */
const { goesAlong: lasts } = m.slides
/** What the scene is built from. In a blend it stays where it is. */
const rock = (key) => !assignable(key) && !m.framingKeys.includes(key)
const internal = (key) => key === 'tempo' || /^(rate|depth|phase|sync|division|shape|envelope|loop|attack|decay|sustain|hold|release|swing|skew|steps|smooth|pulse|random|jitter|fm|fold|squish|delay|attackCurve|decayCurve|releaseCurve)[A-H]$/.test(key)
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
/** What the LFOs and macros of these tours move. Two drivers have to meet for most rules to show. */
const moved = ['mist', 'flow', 'bloom', 'rateA', 'macro1']
const someNumber = (d) => (d.chance(0.35) ? d.pick(moved) : d.chance(0.75) ? d.pick(favourites) : d.pick(numbers))
function value(d, key) {
  const [, min, max, step] = controls[key]
  return Number(Math.min(max, Math.max(min, min + Math.round(d.next() * (max - min) / step) * step)).toFixed(6))
}

const follows = [{ loop: false }, { loop: true }, { loop: false, after: {} }]
const wrong = [['mist', 'much'], ['mist', null], ['mist', 1e9], ['mist', -1e9], ['flow', true], ['look', 'Nothing'], ['constructor', 1], ['routes', {}]]
/** What came with 1.5: follow actions, the die, glides and an agent in the browser. */
function newer(d) {
  const roll = d.next()
  if (roll < 0.4) return { do: 'glide', keys: Array.from({ length: d.pick([1, 1, 3]) }, () => { const key = someNumber(d); return [key, value(d, key), d.pick([0.4, 3, 9])] }) }
  if (roll < 0.45) return { do: 'unglide' }
  if (roll < 0.62) return { do: 'after', follow: d.pick(follows) }
  if (roll < 0.68) return { do: 'die' }
  if (roll < 0.86) { const key = someNumber(d); return { do: 'agent', patch: { [key]: value(d, key) } } }
  if (roll < 0.93) { const [key, bad] = d.pick(wrong); return { do: 'agent', patch: { flow: value(d, 'flow'), [key]: bad }, bad: true } }
  return { do: 'control', action: d.pick(['next', 'previous', 'hold', 'resume', 'stop']) }
}

/** One thing somebody does, as data, so a failing run can be cut down. */
function plan(d, i) {
  if (i === 0 || d.chance(0.02)) {
    const hold = d.pick([[4], [1], [0, 3], [2, 0, 1]]), [out, back] = d.pick([[2, 2], [0.6, 0.9], [0, 0], [0.05, 0], [1, 3]])
    return { do: 'tour', kind: d.chance(0.12) ? 'macros' : 'trial', shared: d.chance(0.15), keep: d.chance(0.7), flow: i > 0 && d.chance(0.5), loop: d.chance(0.8), hold, out, back, ...(d.chance(0.25) ? { after: {} } : {}),
      mode: [d.pick(modes), d.pick(modes), d.pick(modes)], scenes: [d.whole(presets.length), d.whole(presets.length), d.whole(presets.length)],
      routes: d.pick([{}, {}, { mist: 1 }, { mist: 1, flow: 2, bloom: 1 }, { macro1: 1, mist: 2 }, { rateA: 2, mist: 1 }]) }
  }
  if (d.chance(0.14)) return newer(d)
  const roll = d.next()
  if (roll < 0.34) return { do: 'run', seconds: d.pick([0.05, 0.3, 1, 2, 5]), dt: d.pick([0, 0.001, 0.016, 0.05, 0.05, 0.2, 0.7]) }
  if (roll < 0.44) return { do: 'press', key: someNumber(d), id: 1, ...(d.chance(0.25) && { target: true }) }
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
  if (roll < 0.991) return { do: 'mix', position: d.pick([0, 0.3, 0.7, 1]), finish: d.pick(['cancel', 'apply']) }
  return { do: d.pick(['home', 'flip', 'clock']) }
}
/** What brings other settings along, or needs land of its own. */
function bringing(d) {
  const liquid = d.pick(choices.liquid[1]), key = someNumber(d)
  return d.pick([
    { do: 'glide', agent: true, keys: [[key, value(d, key), d.pick([0.4, 3, 9])]] },
    { do: 'home' }, { do: 'home' },
    { do: 'tune', patch: { liquid } }, { do: 'tune', patch: { liquid } },
    { do: 'tune', patch: { ...m.withLiquid('Maple syrup'), viscosity: 3200 } },
    { do: 'agent', patch: { liquid, viscosity: value(d, 'viscosity') } },
    { do: 'tune', patch: { path: d.pick(choices.path[1]) } },
    { do: 'tune', patch: { path: 'Dolly', drift: 0.25, push: 0.3 } },
    { do: 'tune', patch: { theme: d.pick(choices.theme[1]) } },
    { do: 'tune', patch: { branchCover: d.pick([0, 0.5, 0.8]) } },
  ])
}
function plans(seed, steps) {
  // From dice of their own, so that the other steps of a seed stay the same.
  const d = dice(seed), extra = CHOICES === '0' ? undefined : dice(~seed)
  return Array.from({ length: steps }, (_, i) => {
    const step = plan(d, i)
    return i && extra?.chance(0.12) ? bringing(extra) : step
  })
}

function tourOf(m, step, name = 'Trial') {
  if (step.kind === 'macros') return { ...m.macroTour, loop: step.loop, ...(step.after && { after: step.after }), cues: m.macroTour.cues.slice(0, 3).map((c) => ({ ...c, settings: c.settings, hold: Math.max(c.hold / 4, 1), out: step.out, in: step.back, mode: step.mode[0] })) }
  const tour = trial(m, { mode: step.mode, hold: step.hold ?? 3, out: step.out ?? 1, back: step.back ?? 1, loop: step.loop ?? false, scenes: step.scenes,
    more: { routes: step.routes ?? {}, depthA: 20, depthB: 15, rateA: 0.4, rateB: 0.15 }, own: { audioLevel: [55, 20, 90] } })
  if (step.keep) for (const cue of tour.cues) cue.keepVolume = true
  return { ...tour, name, ...(step.after && { after: step.after }), ...(step.shared ? { shared: true } : {}) }
}

/** Enough to notice that a tour was written to. */
const sum = (tour) => tour.cues.reduce((total, { settings }) => { for (const key of numbers) total += settings[key] || 0; return total }, tour.cues.length)
class Broken extends Error {}
function check(name, ok, message) { if (!ok && !skip.has(name) && (!ONLY || ONLY === name)) throw new Broken(`[${name}] ${typeof message === 'function' ? message() : message}`) }
const near = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)))
/** A bank of macros is the same whether it is written down or left to the scene. */
const differ = (key, one, other) => key === 'macroMap' ? !alike(macros(one), macros(other)) : !alike(one[key], other[key])
const alike = (a, b) => near(a, b) || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))

function play(steps) {
  const a = launch(m), b = launch(shadow)
  a.m.clock.now = b.m.clock.now = 1e6
  /** What was taken from the tour, with the value it must keep, and until when. */
  const taken = new Map()
  /** What glides, as the glides themselves should have it. */
  const gliding = new Map()
  let slider, mirrored = false, lastEdit
  /** Something was changed while the picture lacks the rock of the scene. */
  let rebuilt = false
  /** The tour as it was opened, with a sum of its numbers. */
  let written
  /** The scene in which the watcher's own quality or volume changed, and the one in which anything did. */
  let owned, stirred
  const clone = (settings) => ({ ...settings })
  const modulated = (app) => app.m.modulate(app.base, app.lab.sim.signalTime, app.lab.chain)
  const holding = () => (slider?.held ? slider.param : undefined)
  const both = (f) => { f(a); f(b); a.update(); b.update() }
  /** A glide belongs to a tour, or outside tours to a scene that rests or moves. */
  const belongs = ({ key, tour, owner, active, destination }) =>
    (key === 'audioLevel' && gliding.size === 1) ||
    (a.tour ? a.tour === tour : !tour && a.shell.sceneOwner === owner && a.track.active === active && a.shell.destination === destination)
  /** One goes on when its tour ends in the scene that is on screen. */
  let stage
  const outlast = () => {
    const { tour, shell: { sceneOwner: owner } } = a
    if (stage?.tour && !tour && owner === stage.owner)
      for (const it of gliding.values()) if (it.tour === stage.tour) Object.assign(it, { tour, owner, active: false, destination: null })
    stage = { tour, owner }
  }
  /** The bank of a scene, without what it says about settings that were taken. A bank left to the scene follows them. */
  const bank = (s) => [...taken.keys()].some(isMacro) || macros(s).map(({ label, targets }) => [label, targets.filter(({ key }) => !taken.has(key))])
  const glides = () => [...gliding].filter(([, glide]) => belongs(glide)).map(([key]) => key)

  function invariants(where, full = true) {
    const { base } = a, at = () => `${where}, stop ${a.tour?.position}, ${a.track.active ? 'in a transition' : 'at rest'}`
    const keys = full ? every : watched
    for (const key of full ? numbers : watched) {
      const v = base[key]
      if (typeof v === 'number' && !(v >= controls[key][1] - 1e-9 && v <= controls[key][2] + 1e-9)) check('finite', false, `${key} is ${v} after ${at()}`)
    }
    const held = holding()
    outlast()
    for (const [key, it] of gliding) if (!belongs(it)) gliding.delete(key)
    const drivers = [...(a.shell.drivers.above('tour')?.keys() ?? [])].sort(), moving = [...new Set([...(held ? [held] : []), ...glides()])].sort()
    check('holds end', drivers.join() === moving.join(), () => `drivers say ${drivers}, but the hand has ${held} and ${glides()} glide after ${at()}`)
    const live = modulated(a)
    for (const key of watched) if (typeof live[key] === 'number') check('finite', Number.isFinite(live[key]), () => `${key} is ${live[key]} on screen after ${at()}`)
    check('tour goes on', !mirrored || !b.tour || a.tour, () => `the tour is over and an untouched one is at ${b.tour.position}, after ${at()}`)
    if (held && slider.moved && !a.lab.crossfader && !(a.track.active && !a.tour))
      check('hand shows', near(live[held], base[held]), () => `the hand holds ${held}, saved as ${base[held]}, on screen ${live[held]}, after ${at()}`)
    if (a.tour && mirrored) {
      check('same tour', a.tour.tour.name === b.tour?.tour.name, () => `${a.tour.tour.name} versus ${b.tour?.tour.name} after ${at()}`)
      check('tour goes on', !!b.tour && a.tour.position === b.tour.position && a.track.active === b.track.active && near(a.tour.elapsedHold, b.tour.elapsedHold),
        () => `the tour is at ${a.tour.position}/${a.tour.elapsedHold}/${a.track.active}, an untouched one at ${b.tour?.position}/${b.tour?.elapsedHold}/${b.track.active}, after ${at()}`)
      const theirs = b.base
      for (const key of keys) {
        if (base[key] === theirs[key] || aside.has(key) || taken.has(key) || alike(base[key], theirs[key])) continue
        // It goes with the look.
        if (key === 'lettering' && taken.has('look')) continue
        if (key === 'macroMap' && alike(bank(base), bank(theirs))) continue
        // A lens without a length of its own gets it from these two.
        if (key === 'lensMm' && (taken.has('sensor') || taken.has('fov'))) continue
        check('only what was taken', false, `${key} is ${JSON.stringify(base[key])?.slice(0, 90)}, untouched ${JSON.stringify(theirs[key])?.slice(0, 90)}, after ${at()}`)
      }
      // A changed scene restarts the clock of its LFOs where they are. In a blend their rates move, and then that shows.
      const calm = !held && !(a.track.active && stirred === a.shell.inputScene) && ![...taken.keys()].some((key) => internal(key) || isMacro(key) || ['routes', 'routeAmounts', 'routeRanges', 'macroMap', 'chainLanes'].includes(key))
      if (calm && !Object.keys(base.routes).some(internal)) {
        const other = modulated(b)
        for (const key of Object.keys(base.routes)) if (!taken.has(key)) check('oscillators keep time', near(live[key], other[key]), () => `${key} swings to ${live[key]}, untouched ${other[key]}, after ${at()}`)
      }
      if (full && !a.track.active && !a.tour.entering) {
        const { sceneOwner, loadedScenes } = a.shell, loaded = loadedScenes.known(sceneOwner), before = b.shell.loadedScenes.known(b.shell.sceneOwner)
        if (!taken.size && owned !== sceneOwner) check('untouched is not edited', !sceneOwner.edited, () => `the scene counts as edited after ${at()}`)
        else if (loaded && before) for (const key of taken.keys())
          if (!aside.has(key)) check('reset', alike(loaded[key], before[key]), () => `Reset all would bring ${key} to ${JSON.stringify(loaded[key])?.slice(0, 80)}, the tour has ${JSON.stringify(before[key])?.slice(0, 80)}, after ${at()}`)
      }
    }
    if (a.tour) for (const [key, { value, until }] of taken) {
      // On its way back to the tour.
      if (until === 'back') continue
      // A released oscillator dial belongs to the outgoing scene. A morph
      // interpolates it unless the hand took it during the transition.
      const pass = a.track.passage, frame = a.lab.stage.blend
      if (internal(key) && frame?.mode.endsWith('morph') && pass && !pass.stays.has(key)) {
        check('oscillator source', alike(pass.from[key], value), () => `${key} changed on the outgoing scene after ${at()}`)
        const expected = m.slides.morph(pass.from, pass.to, frame.progress, frame.mode === 'Cascade morph', pass.shape.stagger / 100)
        check('oscillator blend', alike(base[key], expected[key]), () => `${key} should be ${expected[key]} after ${at()}`)
        continue
      }
      check(windows.has(key) ? 'window look stays' : 'value stays', alike(base[key], value), () => `${key} was left at ${JSON.stringify(value)?.slice(0, 80)} and is ${JSON.stringify(base[key])?.slice(0, 80)} after ${at()}`)
    }
    if (!full) return
    if (written && a.tour?.tour === written.tour) check('tour unchanged', sum(a.tour.tour) === written.sum, () => `the tour itself changed after ${at()}`)
    const { edits } = a.shell, { history } = edits
    if (!a.tour && !a.lab.crossfader && !a.track.active && a.shell.destination === null && !edits.gesture.held && !edits.adrift) {
      const state = history.state(history.line.at, base)
      // Undo writes out a bank that the step leaves to the scene. It did before there were drivers.
      if (!state.macroMap.length) state.macroMap = base.macroMap
      for (const key of every) if (state[key] !== base[key] && !aside.has(key) && differ(key, state, base)) check('history', false, `the step says ${key} ${JSON.stringify(state[key])?.slice(0, 80)}, the screen ${JSON.stringify(base[key])?.slice(0, 80)} after ${at()}`)
    }
  }
  /** The volume is the listener's. Only a stop with a volume of its own brings that, and only while the sound is off. */
  function listening(f) {
    const { tour, lab: { audio }, base: { audioLevel } } = a, free = a.track.active || a.tour?.entering
    const own = () => tour.tour.cues.some((cue) => !cue.keepVolume)
    // The last stop can come and go within a picture, and the next tour then has it.
    const before = !!tour && own(), ceiling = audio.ceiling
    f()
    if (!tour || a.tour !== tour || (before || own()) && (free || !audio.enabled)) return
    // A muted, shared cue can show its own level until it hands off to
    // a local cue. The listener's earlier ceiling applies at that handoff.
    const expected = ceiling !== undefined && audio.ceiling === undefined ? Math.min(ceiling, audioLevel) : audioLevel
    check('volume stays', a.base.audioLevel === expected, () => `expected volume ${expected} after ${audioLevel}, got ${a.base.audioLevel} with the sound ${audio.enabled ? 'on' : 'off'}, at stop ${tour.position}`)
  }
  /** `set` is what someone chose. The rest of the change came with it. */
  function took(before, after, set) {
    const pass = a.track.passage
    // A glide that has not moved anything yet is no change.
    const edited = every.some((key) => !Object.is(before[key], after[key]))
    // Also when the picture has not caught up yet, as before the first one of a tour.
    rebuilt ||= edited && !!a.tour && !a.lab.stage.renderer.matches(after)
    const byMacro = new Set(macros(before).flatMap(({ targets }, i) => (m.macroKeys[i] in set ? targets.map(({ key }) => key) : [])))
    // A theme has its colors and a macro its settings. Those go where it goes.
    const along = (key) => lasts(key) && (key in set || byMacro.has(key) || ('theme' in set && windows.has(key)))
    stirred = a.shell.inputScene
    for (const key of every) {
      if (Object.is(before[key], after[key]) || aside.has(key)) continue
      const until = !pass?.blend || pass.swapped ? 'next' : along(key) ? 'after' : lasts(key) ? 'back' : 'next'
      // A value that someone set on the way still waits in the next scene.
      const old = taken.get(key), later = until !== 'back' ? undefined : old?.until === 'after' ? old : old?.later
      taken.set(key, { value: after[key], until, later })
    }
  }
  /** The glides take a step, which is an edit like any other. */
  function glide(dt) {
    for (const [key, it] of gliding) if (!belongs(it) || a.base[key] !== it.left) gliding.delete(key)
    const now = a.m.clock.now + dt * 1000, due = new Map
    for (const [key, { to, seconds, from, start }] of gliding) {
      const t = Math.min(1, Math.max(0, (now - start) / (seconds * 1000))), [, low, high, step] = controls[key]
      due.set(key, { value: t === 1 ? to : snap(from + (to - from) * t * t * (3 - 2 * t), low, high, step), done: t === 1 })
    }
    if (!due.size) { a.tick(dt); return }
    const own = !a.lab.crossfader && !(a.track.active && !a.tour)
    // A glide can round to the same step for several frames. In that case
    // pressing the dial still leaves its modulated value on display.
    const changes = [...due].filter(([key, next]) => next.value !== a.base[key])
    edit(() => { a.tick(dt); a.update() }, Object.fromEntries(changes))
    lastEdit = undefined
    for (const [key, { value, done }] of due) {
      // A macro that glides leaves alone what has a glide of its own. A mix and a plain morph have other rules.
      if (own || due.size === 1) check('glide runs', near(a.base[key], value), () => `${key} should have come to ${value} and is ${a.base[key]}`)
      const it = gliding.get(key)
      it.left = a.base[key]
      if (!a.tour) Object.assign(it, { owner: a.shell.sceneOwner, active: a.track.active, destination: a.shell.destination })
      if (done) gliding.delete(key)
    }
  }
  function frame(dt) {
    glide(dt)
    const before = a.base, pass = a.track.passage, was = pass && { ...pass }, scene = a.shell.inputScene, { tour } = a
    const hand = holding(), held = [...new Set([...(hand ? [hand] : []), ...glides()])]
    // While it is paused nothing goes anywhere, not even what is held.
    const still = a.lab.sim.paused, exit = tour?.exit
    listening(() => a.picture(dt)); b.frame(dt)
    if (!a.tour) {
      if (tour) ended(tour, hand)
      return
    }
    const now = a.track.passage, arrived = a.shell.inputScene !== scene
    if (tour !== a.tour) {
      // Play can wait for an earlier transition to land. On that frame
      // the old performance ends and a new player owns the settings.
      check('new player', a.tour.entering || a.tour.position === 0, 'the replacement tour missed its first cue')
      for (const key of held) if (key === hand && slider.moved && lasts(key))
        check('hand across tours', near(a.base[key], before[key]), () => `${key} changed while held on tour replacement`)
      taken.clear(); lastEdit = undefined
      return
    }
    // Holding an oscillator dial pins it to the outgoing scene during
    // the blend. The untouched player still interpolates that dial.
    if (!still && now?.blend && !now.swapped) for (const key of held) if (internal(key) && key !== 'tempo') {
      check('held oscillator', now.stays.has(key) && near(a.base[key], before[key]), () => `${key} left ${before[key]} for ${a.base[key]} during a blend`)
      taken.set(key, { value: before[key], until: 'back' })
    }
    // One that takes no time has come and gone within a picture.
    const blend = was?.blend ?? now?.blend ?? (arrived && !!exit && m.isBlend(exit.mode))
    // A fade that comes to its end changed scenes in its middle already.
    const swapped = !was?.swapped && (arrived || !!now?.swapped)
    if (rebuilt && !still && (was || now || arrived)) {
      if (blend) for (const key of gliding.keys()) if (rock(key)) gliding.delete(key)
      rebuilt = false
    }
    if (blend && !was) for (const [key, it] of taken) if (lasts(key)) it.until = 'back'
    // What is held goes along with a blend, and over a cut.
    for (const key of held) if (lasts(key) && !still && (blend || swapped)) taken.set(key, { value: before[key], until: 'after' })
    if (swapped) {
      for (const [key, it] of taken) {
        const stays = it.until === 'after' ? it : it.later
        if (stays) taken.set(key, { value: stays.value, until: 'next' }); else taken.delete(key)
      }
    }
  }
  /** The tour came to its end, or the die that was thrown meanwhile took over. */
  function ended(tour, hand) {
    // The die also waits for a transition to land, so the last scene can be a new one.
    stage = { tour, owner: a.shell.sceneOwner }
    check('tour goes on', !mirrored || !b.tour, () => `the tour is over and an untouched one is at ${b.tour.position}`)
    const free = ![...taken.keys()].some((key) => isMacro(key) || ['routes', 'macroMap'].includes(key)) || !tour.tour.openMacros
    if (mirrored && free && a.shell.destination === null) for (const key of every)
      if (key !== hand && !aside.has(key) && !taken.has(key)) check('end', alike(a.base[key], b.base[key]), () => `the tour leaves ${key} at ${JSON.stringify(a.base[key])?.slice(0, 80)}, an untouched one at ${JSON.stringify(b.base[key])?.slice(0, 80)}`)
    mirrored = false; taken.clear(); lastEdit = undefined
  }
  const edit = (f, set = {}) => {
    const swing = a.lab.crossfader ? {} : clone(modulated(a)), hand = holding()
    const before = clone(a.base), tour = a.tour, owner = a.shell.sceneOwner, active = a.track.active
    f()
    if (tour) check('tour goes on', a.tour === tour && a.track.active === active, 'an edit ended the tour')
    else if (!a.tour) mirrored = false
    const after = a.base
    took(before, after, set)
    const other = (key) => internal(key) || isMacro(key) || ['routes', 'routeAmounts', 'routeRanges', 'macroMap', 'chainLanes'].includes(key) || /^(chain|sense)/.test(key)
    if (!a.lab.crossfader && a.tour && hand === holding() && !every.some((key) => other(key) && before[key] !== after[key])) {
      const now = modulated(a)
      for (const key of Object.keys(after.routes)) if (!internal(key) && before[key] === after[key]) {
        // Dragging onto the saved value can still take over a moving dial.
        const target = hand === key && key in set ? after[key] : swing[key]
        check('edit disturbs nothing', near(now[key], target), () => `${key} expected ${target}, shows ${now[key]}`)
      }
    }
    const keys = every.filter((key) => before[key] !== after[key] && !aside.has(key) && !alike(before[key], after[key]))
    if (keys.length) {
      // Several drags can share one history step. Undo takes the entire
      // gesture back, never the unrelated edit before it.
      const at = a.shell.edits.history?.line.at
      const prior = lastEdit && lastEdit.at === at && lastEdit.owner === owner ? lastEdit : undefined
      lastEdit = { keys: [...new Set([...(prior?.keys ?? []), ...keys])], before: prior?.before ?? before, after: clone(after), owner, tour, blend: active, at }
    }
    return { before, after }
  }

  const doing = {
    tour(step) {
      slider?.release()
      const make = (app) => tourOf(app.m, step)
      m.chance(step.out * 100 + 7); shadow.chance(step.out * 100 + 7)
      b.shell.randomTours = [...a.shell.randomTours]
      if (step.flow) { both((app) => app.shell.playTour(make(app))); mirrored = false }
      else { both((app) => { app.lab.audio.ceiling = undefined; app.shell.openTour(make(app)) }); mirrored = true }
      taken.clear(); lastEdit = undefined
      written = a.tour?.tour.name === 'Trial' ? { tour: a.tour.tour, sum: sum(a.tour.tour) } : undefined
    },
    run({ seconds, dt }) {
      const n = Math.min(80, Math.max(1, Math.round(seconds / dt)))
      for (let i = 0; i < n; i++) { frame(dt); invariants(`frame ${i + 1} of ${n} at ${dt} s`, i === n - 1 || i % 12 === 3) }
    },
    press({ key: some, target }) {
      // A setting that the first macro of this scene moves.
      const key = (target && macros(a.base).flatMap(({ targets }) => targets).find((it) => it.key in controls)?.key) || some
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
      edit(() => slider.move(next), { [param]: next })
      slider.moved = true
      if (!a.lab.crossfader) check('drag lands', near(a.base[param], next), () => `${param} was dragged to ${next} and is ${a.base[param]}`)
    },
    release() { if (slider?.held) letGo(() => slider.release()) },
    lose() { if (slider?.held) letGo(() => slider.lose()) },
    remove() { if (slider) { letGo(() => slider.remove()); slider = undefined } },
    tune({ patch }) { if (Object.keys(patch).every((key) => personal.has(key))) doing.own({ patch }); else edit(() => a.tune(patch), 'liquid' in patch || 'path' in patch ? {} : patch) },
    map({ key, bit }) { a.click(); edit(() => { a.shell.mapLFO({ detail: { key, bit } }); a.update() }) },
    own({ patch }) { both((app) => { app.shell.change({ detail: patch }) }); if (!a.tour) mirrored = false
      owned = a.shell.sceneOwner
      // The volume and the quality are steps of their own, so Undo takes them first.
      lastEdit = undefined
      // A bank that an LFO plays is written down with the first edit.
      if (taken.size && a.tour) taken.set('macroMap', { value: a.base.macroMap, until: 'next' })
    },
    sound() { both((app) => { app.lab.audio.enabled = !app.lab.audio.enabled; app.lab.holdVolume() }) },
    pause() { both((app) => app.shell.pause()) },
    hold() { if (a.tour) both((app) => app.shell.holdTour()) },
    after({ follow }) {
      // A prior edit can draw random numbers in just one app. Give both
      // players the same draw for the next random tour.
      const seed = Math.round(a.m.clock.now) + 1
      m.chance(seed); shadow.chance(seed)
      both((app) => app.tour && app.shell.followTour(app.m.withFollow(app.tour.tour, follow)))
    },
    die() {
      both((app) => app.shell.randomScene())
      if (!a.tour) { mirrored = false; taken.clear() }
      lastEdit = undefined
    },
    glide({ keys, agent }) {
      // Without a new tour or scene the ones under way go on.
      for (const [key, it] of gliding) if (!belongs(it)) gliding.delete(key)
      if (agent && a.tour) {
        const [[key, to, seconds]] = keys
        a.m.agentTools.find(({ name }) => name === 'change_settings').run(a.shell.agentHost, { settings: { [key]: to }, seconds })
        lastEdit = undefined
      } else a.shell.glides.start(new Map(keys.map(([key, to, seconds]) => [key, { to, seconds }])))
      for (const [key, to, seconds] of keys)
        gliding.set(key, { key, to, seconds, from: a.base[key], left: a.base[key], start: a.m.clock.now, tour: a.tour, owner: a.shell.sceneOwner, active: a.track.active, destination: a.shell.destination })
    },
    unglide() { a.shell.glides.stop(); gliding.clear() },
    agent({ patch, bad }) {
      const tool = a.m.agentTools.find(({ name }) => name === 'change_settings'), before = a.base
      let answer, error
      edit(() => {
        try { answer = tool.run(a.shell.agentHost, { settings: patch }) } catch (e) { error = e }
        a.update()
      }, bad ? {} : patch)
      // Two within a second are one step.
      lastEdit = undefined
      if (bad) return check('agent', error && a.base === before, () => `${JSON.stringify(patch)} gave ${JSON.stringify(answer) ?? error} and flow ${a.base.flow}`)
      if (error) throw error
      // An agent that sets a value ends its move, also at the same number.
      for (const key of Object.keys(patch)) gliding.delete(key)
      for (const key of Object.keys(patch)) check('agent', near(answer.values[key], a.base[key]) && (answer.notApplied?.includes(key) || near(a.base[key], patch[key])),
        () => `${key} was asked to be ${patch[key]}, is ${a.base[key]} and the answer is ${JSON.stringify(answer)}`)
    },
    control({ action }) {
      if (!a.tour) return
      if (action === 'stop') return doing.stop()
      const tool = (app) => app.tour && app.m.agentTools.find(({ name }) => name === 'control_tour').run(app.shell.agentHost, { action })
      if (action === 'hold' || action === 'resume') both(tool)
      else jump(() => both(tool))
    },
    // A tour that flows in can still wait for the die in one of the two.
    loop() { both((app) => { if (app.tour) app.shell.followTour({ ...app.tour.tour, loop: !app.tour.tour.loop }) }) },
    step({ by }) { if (a.tour) jump(() => both((app) => app.shell.stepCue(by))) },
    seek({ to }) { if (a.tour) jump(() => both((app) => app.shell.jumpToCue(Math.min(to, app.tour?.tour.cues.length - 1)))) },
    follow(step) { if (a.tour) both((app) => app.shell.playNext(tourOf(app.m, step, 'Next'))) },
    stop() {
      // On the way in, the scene before it is still on screen, with macros of its own.
      const played = !!a.tour?.tour.openMacros && !a.tour.entering
      both((app) => app.shell.stopTour())
      check('stop', !a.tour && !a.track.active, 'the tour goes on after Stop')
      if (played) check('stop frees macros', !['macro1', 'macro2', 'macro3', 'macro4'].some((key) => a.base.routes[key]), 'Stop left macros moving')
      mirrored = false; taken.clear()
    },
    restore() {
      const before = clone(a.base), tour = a.tour?.tour.name, index = a.lab.index
      if (a.track.active || a.shell.destination !== null || a.tour?.departing) return
      both((app) => { app.lab.crossfader ||= undefined; app.shell.restoreSession(app.shell.session()) })
      for (const key of every) if (a.base[key] !== before[key] && !aside.has(key)) check('restore', alike(a.base[key], before[key]), () => `${key} was ${JSON.stringify(before[key])?.slice(0, 80)} and is ${JSON.stringify(a.base[key])?.slice(0, 80)} after an update of the app`)
      check('restore', a.tour?.tour.name === tour && a.lab.index === index, () => `the tour ${tour} at ${index} came back as ${a.tour?.tour.name} at ${a.lab.index}`)
      mirrored = false; taken.clear(); written = undefined
    },
    undo() {
      const { gesture } = a.shell.edits, held = gesture.held, last = lastEdit, tour = a.tour, owner = a.shell.sceneOwner
      const active = a.track.active
      // Only a live listener gesture can be taken back without ending
      // the tour. Keep the shadow running and check the exact level.
      const level = a.shell.edits.liveLevels?.undo
      const before = a.base
      const result = a.shell.edits.undo()
      if (result) {
        const keys = Object.keys(m.difference(before, a.base, 'lfoClock').after)
        if (level !== undefined) gliding.delete('audioLevel')
        else if (result === 'Stopped the tour') {
          check('undo stops playback', tour && !a.tour, 'Undo did not stop the tour')
        } else if (!tour && a.shell.sceneOwner === owner && keys.every(key => personal.has(key))) {
          if (keys.includes('audioLevel')) gliding.delete('audioLevel')
        } else gliding.clear()
      }
      a.update()
      if (held) return
      if (level !== undefined) {
        check('live volume undo', a.tour === tour && a.track.active === active && a.base.audioLevel === level,
          'volume undo moved the transport or restored the wrong level')
        if (mirrored) b.tune({ audioLevel: level })
        return
      }
      check('undo ends the tour', !a.tour, 'the tour goes on after Undo')
      // What the tour plays itself is stored at rest.
      if (tour && !tour.tour.openMacros && last?.tour === tour && last.owner === owner && !active && !last.blend)
        for (const key of last.keys) check('undo takes the edit back', !differ(key, a.base, last.before), () => `${key} was ${JSON.stringify(last.before[key])?.slice(0, 80)} before the edit and is ${JSON.stringify(a.base[key])?.slice(0, 80)} after Undo`)
      both((app) => app === b && app.shell.stopTour())
      mirrored = false; taken.clear(); lastEdit = undefined
    },
    redo() {
      const moving = !!a.shell.edited.moving, tour = a.tour, active = a.track.active
      const level = a.shell.edits.liveLevels?.redo
      if (a.shell.edits.redo()) {
        if (level !== undefined) gliding.delete('audioLevel')
        else gliding.clear()
      }
      a.update()
      if (!a.shell.edits.gesture.held && level !== undefined) {
        check('live volume redo', a.tour === tour && a.track.active === active && a.base.audioLevel === level,
          'volume redo moved the transport or restored the wrong level')
        if (mirrored) b.tune({ audioLevel: level })
      }
      if (!moving) { mirrored = false; taken.clear() }
      lastEdit = undefined
    },
    load({ index }) { both((app) => app.shell.load(index)); mirrored = false; taken.clear(); lastEdit = undefined },
    morph({ index }) { both((app) => app.shell.morphTo(index)); mirrored = false; taken.clear(); lastEdit = undefined },
    mix({ position, finish }) {
      // The history waits for a hand that is down, and Cancel then goes back to before its last edit. So it does on main.
      if (slider?.held) { slider.release(); a.update() }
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
    const scene = a.shell.inputScene, before = a.base, hand = holding(), held = [...new Set([...(hand ? [hand] : []), ...glides()])]
    listening(f)
    // A cut to a stop starts fresh, apart from what is held.
    if (a.shell.inputScene === scene) return
    taken.clear(); rebuilt = false
    for (const key of held) if (lasts(key)) taken.set(key, { value: before[key], until: 'next' })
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
  if (REPLAY) {
    const error = attempt(JSON.parse(REPLAY))
    if (error) throw error
    return
  }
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
