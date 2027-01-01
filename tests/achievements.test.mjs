import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/achievements/catalog'
      export { AchievementProgress, progressKey, target } from './packages/waterfall-core/src/achievements/progress'
      export { eventLog } from './packages/waterfall-core/src/sim/event-log'
      export { find, row, sorted, tallies } from './packages/waterfall-core/src/achievements/search'
      export { lineFor, lines, moodOf } from './packages/waterfall-core/src/achievements/foreman'
      export { atRest, idling, showing, speaking, syllables } from './packages/waterfall-core/src/ui/foreman-acting'
      export { lowered, pointAt, swing } from './packages/waterfall-core/src/ui/foreman-arm'
      export { brush, shape } from './packages/waterfall-core/src/ui/brush'
      export { canLetter, layOut } from './packages/waterfall-core/src/ui/brush-letters'
      export { AchievementWatch } from './packages/waterfall-core/src/achievements/watch'
      export { signalProgress, crafts, choices, gateHolds, splitHolds } from './packages/waterfall-core/src/achievements/crafts'
      export { tourCraft } from './packages/waterfall-core/src/achievements/tour-craft'
      export { skipUnused, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { addArm } from './packages/waterfall-core/src/sim/octopus'
      export { engineerProgress } from './packages/waterfall-core/src/achievements/audio-engineer'
      export { numberEditor } from './packages/waterfall-core/src/ui/number-editors'
      export { studioValue } from './packages/waterfall-core/src/ui/studio-options'
      export { emptyMix, mixSource } from './packages/waterfall-core/src/sim/signal-mix'
      export { localPatch } from './packages/waterfall-core/src/sim/insert-design'
      export { starting, vintageUnits } from './packages/waterfall-core/src/sim/vintage-design'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { stoneShapes } from './packages/waterfall-core/src/sim/stone'
      export { blendFractions } from './packages/waterfall-core/src/sim/liquid-mix'
      export { orreryAt } from './packages/waterfall-core/src/sim/orrery'
      export { looks } from './packages/waterfall-core/src/sim/settings'
      export { photoEdges } from './packages/waterfall-core/src/sim/photo'
      export { mixerBuses, mixKey } from './packages/waterfall-core/src/sim/mixer'
      export { macros, makeTarget } from './packages/waterfall-core/src/sim/macros'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
      export { assignable, modulate, oscillator } from './packages/waterfall-core/src/sim/modulation'
      export { bulge, spread } from './packages/waterfall-core/src/ui/lettering'
      export { adjustLip, readLipPlan } from './packages/waterfall-core/src/sim/lip-plan'
      export { sceneSensors } from './packages/waterfall-core/src/sim/scene-detectors'
      export { Vector3 } from 'three'
      export { appDirectory } from './packages/waterfall-core/src/ui/app-directory'
      export { balls, controls, defaults, presets, regions, preset } from './packages/waterfall-core/src/sim/settings'
      export { tours, parseTour, readTourEntry, tourEntry } from './packages/waterfall-core/src/sim/tours'
      export { tourTiming } from './packages/waterfall-core/src/sim/tour-timing'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { achievements, AchievementProgress, progressKey } = m

function memory() {
  const data = new Map()
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
}
function open(storage = memory(), now = () => 1000) {
  const progress = new AchievementProgress(() => storage, now)
  const earned = []
  // What each change unlocked that was locked just before it.
  const all = () => new Set(achievements.filter((one) => progress.unlockedAt(one)).map(({ id }) => id))
  let before = all()
  progress.addEventListener('change', () => {
    const after = all()
    earned.push(...[...after].filter((id) => !before.has(id)))
    before = after
  })
  return { progress, earned, storage }
}
const item = (id) => m.achievementById.get(id)

test('every achievement is complete, distinct and possible', () => {
  assert.equal(new Set(achievements.map(({ psst }) => psst)).size, achievements.length)
  for (const { psst } of achievements) assert.ok(psst.trim() && psst.length <= 32, psst)
  assert.equal(new Set(achievements.map(({ id }) => id)).size, achievements.length)
  assert.equal(new Set(achievements.map(({ title }) => title)).size, achievements.length)
  assert.equal(new Set(achievements.map(({ lore }) => lore)).size, achievements.length)
  const most = {
    scene: m.presets.length, region: m.regions.length, app: Object.keys(m.appDirectory).length,
    setting: Object.keys(m.controls).length, object: m.balls.length, tour: m.tours.length, day: Infinity,
    postcard: m.regions.length, style: m.looks.length, stoneShape: m.stoneShapes.length, studio: 12,
  }
  for (const { id, title, task, lore, tags, goal, art } of achievements) {
    assert.match(id, /^[a-z\d-]+$/)
    assert.ok(title.length <= 32, `${title} does not fit`)
    assert.match(task, /[.]$/, id)
    assert.ok(lore.length > 20 && lore.length < 200, id)
    assert.ok(tags.length, id)
    assert.ok(!tags.some((tag) => m.categories.some((name) => name.toLowerCase() === tag)), `${id} repeats a category as a tag`)
    assert.ok(m.appDirectory[art], id)
    assert.ok(m.target(goal) >= 1, id)
    if ('collect' in goal) assert.ok(goal.goal <= most[goal.collect], id)
    if ('best' in goal && /skips/i.test(goal.best)) assert.ok(goal.goal <= 16, 'a stone stops after 16 skips')
    if ('earn' in goal) assert.ok(m.target(goal) < achievements.length, id)
  }
  assert.ok(m.photoEdges.includes(item('grand-format').goal.goal))
  // The app gets more regions, so a number in the text goes out of date.
  assert.doesNotMatch(item('postcards').lore, /\d|\w+teen|twenty/i)
  const drips = achievements.filter(({ level, secret }) => level === 'Easy' && !secret)
  const hard = achievements.filter(({ level, secret }) => ['Hard', 'Expert'].includes(level) && !secret)
  assert.ok(drips.length <= 8 && hard.length >= 36, 'a few to start with and a few dozen difficult ones')
  for (const name of m.categories) assert.ok(hard.some(({ category }) => category === name), `${name} has something to master`)
  const seen = new Set(m.presets.map((_, i) => m.preset(i).region))
  assert.deepEqual([...m.regions].filter((region) => !seen.has(region)), [], 'every region has a scene to visit')
  assert.deepEqual(m.deeds.filter((deed) => !achievements.some(({ goal }) => goal.count === deed)), [], 'no deed goes unrewarded')
})

test('a goal unlocks once, on the step that reaches it, and stays after a reload', () => {
  const { progress, earned, storage } = open()
  for (let i = 0; i < 24; i++) progress.did('good-stone')
  assert.deepEqual(earned, [])
  assert.deepEqual(progress.steps(item('stones-25')), { done: 24, goal: 25 })
  progress.did('good-stone')
  progress.did('good-stone')
  assert.deepEqual(earned, ['stones-25'])
  const again = open(storage, () => 9)
  assert.equal(again.progress.unlockedAt(item('stones-25')), 1000)
  again.progress.did('good-stone')
  assert.deepEqual(again.earned, [])
})

test('one unlock notice per local action, even when it earns two achievements', () => {
  const { progress, storage, earned } = open()
  const notices = []
  progress.addEventListener('unlock', ({ detail }) => notices.push(detail.map(({ id }) => id)))
  progress.reach('skips', 9)
  assert.deepEqual(notices, [])
  progress.reach('skips', 16)
  assert.deepEqual(earned, ['skips-10', 'skips-16'])
  assert.deepEqual(notices, [['skips-10', 'skips-16']])
  const other = open(storage)
  other.progress.did('splash')
  progress.receive(progressKey)
  progress.did('splash')
  progress.startOver()
  assert.deepEqual(notices, [['skips-10', 'skips-16']])
  progress.did('splash')
  assert.deepEqual(notices, [['skips-10', 'skips-16'], ['first-splash']])
})

test('toasts are opt-in, persist separately from progress and follow other tabs', () => {
  const storage = memory()
  storage.setItem(progressKey, JSON.stringify({ counts: { splash: 1 }, quiet: false, toasts: 'true' }))
  const { progress, earned } = open(storage)
  assert.equal(progress.toasts, false)
  progress.toasts = true
  assert.deepEqual(earned, [], 'a preference edit does not evaluate old goals')
  const other = open(storage).progress
  assert.equal(other.toasts, true)
  other.did('skip')
  progress.toasts = false
  assert.ok(progress.unlockedAt(item('first-skip')), 'a preference edit keeps newer progress')
  other.receive(progressKey)
  assert.equal(other.toasts, false)
  other.toasts = true
  progress.startOver()
  assert.equal(open(storage).progress.toasts, true)
})

test('collections count each name once, and named ones need every name', () => {
  const { progress, earned } = open()
  for (let i = 0; i < 40; i++) progress.collect('object', 'Cork')
  assert.equal(progress.steps(item('every-object')).done, 1)
  // A name that another version used must not take a place.
  progress.collect('object', 'Something else', ...m.balls.slice(0, -1))
  assert.deepEqual(earned, [])
  progress.collect('object', m.balls.at(-1))
  assert.deepEqual(earned, ['every-object'])
})

test('the best attempt never goes down', () => {
  const { progress, earned } = open()
  progress.reach('skips', 10)
  progress.reach('skips', 3)
  assert.equal(progress.steps(item('skips-16')).done, 10)
  assert.deepEqual(earned, ['skips-10'])
})

test('unlocking counts toward the achievements about unlocking, up to the last one', () => {
  const { progress, earned } = open()
  const finish = ({ goal }) => {
    if ('count' in goal) for (let i = 0; i < goal.goal; i++) progress.did(goal.count)
    else if ('best' in goal) progress.reach(goal.best, goal.goal)
    else if ('collect' in goal) progress.collect(goal.collect, ...(goal.of ?? Array.from({ length: goal.goal }, (_, i) => `${i}`)))
  }
  const others = achievements.filter(({ goal }) => !('earn' in goal))
  others.slice(1).forEach(finish)
  assert.ok(earned.includes('earn-25') && !earned.includes('earn-all'))
  finish(others[0])
  assert.equal(earned.at(-1), 'earn-all')
  assert.equal(new Set(earned).size, achievements.length)
  assert.ok(m.tallies(progress).every(({ done, total }) => done === total && total > 0))
})

test('damaged storage opens, and unlocks from a later version survive', () => {
  for (const text of ['', 'nope', 'null', '[]', '7', '{"counts":[1],"sets":{"scene":"x"},"unlocked":null}']) {
    const storage = memory()
    storage.setItem(progressKey, text)
    assert.equal(open(storage).progress.steps(item('scenes-10')).done, 0, text)
  }
  const storage = memory()
  storage.setItem(progressKey, JSON.stringify({ counts: { splash: -4, sound: 'x', skip: 2.7 }, unlocked: { 'from-2031': 5, 'first-splash': 'y' } }))
  const { progress } = open(storage)
  assert.equal(progress.unlockedAt(item('first-splash')), undefined)
  progress.did('splash')
  assert.equal(progress.unlockedAt(item('first-splash')), 1000)
  assert.equal(JSON.parse(storage.getItem(progressKey)).unlocked['from-2031'], 5)
})

test('two tabs add to one record, and a full disk keeps progress until reload', () => {
  const storage = memory()
  const a = open(storage), b = open(storage)
  a.progress.did('splash')
  b.progress.did('skip')
  a.progress.receive(progressKey)
  assert.ok(a.progress.unlockedAt(item('first-skip')))
  const full = open({ getItem: () => null, setItem() { throw Error('full') } })
  full.progress.did('splash')
  full.progress.did('minute')
  full.progress.did('minute')
  assert.equal(full.progress.steps(item('minutes-60')).done, 2)
  assert.deepEqual(full.earned, ['first-splash'])
})

test('starting over forgets everything', () => {
  const { progress, earned } = open()
  progress.did('splash')
  progress.startOver()
  assert.equal(progress.unlockedAt(item('first-splash')), undefined)
  progress.did('splash')
  assert.deepEqual(earned, ['first-splash', 'first-splash'])
})

const search = (progress, query, category) => m.find(achievements.map((one) => m.row(one, progress)), query, category)

test('the event log names each one as it is unlocked, once, and in the tab that did it', () => {
  const told = () => m.eventLog.events.filter(({ source }) => source === 'Achievements').map(({ message, detail, count }) => [message, detail, count])
  const { title, task, lore } = item('first-splash')
  m.eventLog.clear()
  const a = open(), b = open(a.storage)
  a.progress.did('splash')
  a.progress.did('splash')
  b.progress.receive(progressKey)
  assert.deepEqual(told(), [[`Unlocked ${title}`, `${task}\n${lore}`, 1]])
  a.progress.startOver()
  assert.deepEqual(told().at(-1), ['Started achievements over', '', 1])
})

test('search reads titles, tasks and tags, and lore only once it is unlocked', () => {
  const { progress } = open()
  const ids = (query) => search(progress, query).map(({ id }) => id)
  assert.deepEqual(ids('flat rock'), ['first-skip'])
  assert.ok(ids('#skill').includes('skips-10'))
  assert.deepEqual(ids('beach'), [])
  progress.did('skip')
  assert.deepEqual(ids('beach'), ['first-skip'])
})

test('a locked secret gives nothing away', () => {
  const { progress } = open()
  for (const secret of achievements.filter((one) => one.secret)) {
    const { entry } = m.row(secret, progress)
    assert.equal(entry.title, 'secret')
    assert.ok(!search(progress, secret.title).includes(secret), secret.id)
    assert.ok(!search(progress, '', secret.category).includes(secret), 'its tab gives it away')
  }
  const close = m.sorted(achievements, 'closest', progress)
  assert.ok(close.slice(0, 20).every((one) => !one.secret))
})

test('a category and a search narrow the list together', () => {
  const { progress } = open()
  assert.equal(search(progress, '').length, achievements.length)
  const stones = search(progress, '', 'Stones')
  assert.ok(stones.length > 3 && stones.every(({ category }) => category === 'Stones'))
  assert.deepEqual(search(progress, 'flat rock', 'Stones').map(({ id }) => id), ['first-skip'])
  assert.deepEqual(search(progress, 'flat rock', 'Water'), [])
})

const quiet = { time: 0, input: false, sound: false, works: { active: false, head: 1, supply: 0, release: 0, bypass: 0, level: 0 } }
const loud = { ...quiet, input: true, sound: true }
/** A watch over one scene that a test edits as the app would. */
function studio(run) {
  globalThis.localStorage = memory()
  globalThis.document = { hidden: false }
  try {
    const at = { now: m.defaults, loaded: m.defaults, live: loud }
    const watch = new m.AchievementWatch({ addController() {} }, () => true, () => at, open(globalThis.localStorage).progress)
    const { progress } = watch
    const edit = (patch) => {
      const next = { ...at.now, ...patch }
      watch.tuned(patch, at.now, at.loaded, next)
      at.now = next
      watch.measure()
    }
    run({ watch, at, edit, progress, got: (id) => !!progress.unlockedAt(item(id)), done: (id) => progress.steps(item(id)).done })
  } finally {
    delete globalThis.localStorage
    delete globalThis.document
  }
}
const numbers = Object.keys(m.controls).filter((key) => typeof m.defaults[key] === 'number' && key in m.defaults)

test('a stick counts once when it goes from the fire to the river still glowing', () => {
  studio(({ watch, got }) => {
    const river = { atFire: false, state: 'Floating' }
    watch.warm({ atFire: true, heat: 0.4, state: 'Heating' })
    watch.warm({ ...river, heat: 0.4 })
    assert.equal(got('quench'), false, 'it never glowed')
    watch.warm({ atFire: true, heat: 0.8, state: 'Heating' })
    watch.warm({ atFire: false, heat: 0.1, state: 'Ready' })
    watch.warm({ ...river, heat: 0.1 })
    assert.equal(got('quench'), false, 'it went out on the bank')
    watch.warm({ atFire: true, heat: 0.8, state: 'Heating' })
    watch.warm({ ...river, heat: 0.7 })
    assert.ok(got('quench'))
  })
})

test('the last steps of a scene load are not work by hand', () => {
  studio(({ watch, progress, done }) => {
    watch.tuned({ flow: 0, elevation: 57 }, m.defaults, undefined, m.defaults)
    assert.equal(progress.steps(item('settings-10')).done, 0)
    assert.equal(done('dry'), 0)
  })
})

test('the watch rewards what a hand did, and not what a recipe or the scene brought', () => {
  studio(({ edit, got, done, watch }) => {
    edit({ ...m.defaults, flow: 0 })
    assert.equal(got('dry') || got('settings-10'), false)
    edit(Object.fromEntries(numbers.slice(0, 200).map((key) => [key, m.defaults[key] + 1])))
    assert.equal(done('changes-50'), 0, 'a recipe is not fifty changes')
    edit({ routes: Object.fromEntries(numbers.slice(0, 30).map((key) => [key, 31])) })
    assert.equal(done('routes'), 0)
    assert.equal(got('stacked') || got('oscillators'), false)
    edit({ flow: 0 })
    assert.ok(got('dry'))
    watch.played('drop', { ...m.defaults, ball: 'Rubber duck' })
    watch.played('splash', { ...m.defaults, inverted: true })
    assert.ok(got('duck-dive') && got('ceiling'))
    watch.visited('First Snow', m.preset(3))
    assert.equal(done('every-region'), 1)
  })
  // No scene gives a craft away as it loads.
  const names = Object.keys(m.crafts)
  for (let i = 0; i < m.presets.length; i += 7) {
    const s = m.preset(i)
    for (const name of names) assert.equal(m.crafts[name](s, s, loud), 0, `${m.presets[i].name} ${name}`)
  }
})

test('the check every second copies no settings, and a recipe still counts as the starting point', () => {
  studio(({ watch, at, edit, got, done }) => {
    let copies = 0
    // Copying an object asks for its keys. Nothing may write to the loaded scene.
    at.loaded = new Proxy(Object.freeze({ ...m.defaults }), {
      ownKeys(target) {
        copies++
        return Reflect.ownKeys(target)
      },
    })
    at.now = at.loaded
    for (let i = 0; i < 5; i++) watch.measure()
    at.now = { ...m.defaults, flow: m.defaults.flow + 1 }
    for (let i = 0; i < 5; i++) watch.measure()
    assert.equal(copies, 0, 'copies of the scene in ten checks')
    at.now = m.defaults
    edit(Object.fromEntries(numbers.slice(0, 200).map((key) => [key, m.defaults[key] + 1])))
    assert.equal(done('changes-50'), 1, 'a recipe adds nothing to the one change by hand')
    for (const key of numbers.slice(200, 260)) edit({ [key]: m.defaults[key] + 1 })
    assert.ok(got('changes-50'))
  })
})

test('Start over releases both slider extremes in the same window', () => {
  studio(({ edit, progress, got }) => {
    for (let n = 0; n < 3; n++) {
      edit({ flow: 1, freeze: 0 })
      edit({ flow: 0, freeze: 100 })
      assert.ok(got('dry') && got('all-ice'))
      progress.startOver()
      assert.ok(!got('dry') && !got('all-ice'))
    }
  })
})

test('Start over retires the last stone even if it keeps skipping', () => {
  studio(({ watch, at, progress, got, done }) => {
    const stone = { skips: 10 }
    watch.played('skip', at.now, stone)
    watch.follow(at.now)
    assert.ok(got('skips-10'))
    progress.startOver()
    stone.skips = 16
    watch.follow(at.now)
    assert.equal(done('skips-10'), 0)
    assert.equal(done('stones-25'), 0)
    watch.played('skip', at.now, { skips: 12 })
    watch.follow(at.now)
    assert.ok(got('skips-10'))
    assert.equal(done('stones-25'), 1)
  })
})

test('ordinary saves from another tab leave a throw in flight', () => {
  studio(({ watch, at, progress, got }) => {
    const other = open(globalThis.localStorage).progress
    const stone = { skips: 9 }
    watch.played('skip', at.now, stone)
    watch.follow(at.now)
    other.did('splash')
    progress.receive(progressKey)
    stone.skips++
    watch.follow(at.now)
    assert.ok(got('skips-10') && got('first-splash'))
  })
})

test('a reset in another tab retires a throw without discarding fresh progress', () => {
  studio(({ watch, at, edit, progress, got, done }) => {
    const other = open(globalThis.localStorage).progress
    const stone = { skips: 9 }
    edit({ flow: 0 })
    watch.played('skip', at.now, stone)
    watch.follow(at.now)
    other.startOver()
    other.did('splash')
    progress.receive(progressKey)
    stone.skips = 12
    watch.follow(at.now)
    assert.ok(got('first-splash'))
    assert.equal(done('skips-10'), 0)
    edit({ flow: 1 })
    edit({ flow: 0 })
    assert.ok(got('dry'))
    other.receive(progressKey)
    assert.ok(other.unlockedAt(item('dry')))
  })
})

test('a stone cannot write through another tab’s reset before the storage event arrives', () => {
  studio(({ watch, at, done }) => {
    const other = open(globalThis.localStorage).progress
    const moon = { ...at.now, gravity: 1.62 }
    const stone = { skips: 7 }
    watch.played('skip', moon, stone)
    watch.follow(moon)
    other.startOver()
    stone.skips = 12
    watch.follow(moon)
    other.receive(progressKey)
    for (const id of ['skips-10', 'stones-25', 'moon-skips']) {
      assert.equal(other.steps(item(id)).done, 0, id)
      assert.equal(done(id), 0, id)
    }
  })
})

test('a shape earned in flight cannot cross a reset in another tab', () => {
  studio(({ watch, done }) => {
    const other = open(globalThis.localStorage).progress
    const stone = { skips: 0, stone: { skipShape: 'Disc' } }
    watch.played('skip', m.defaults, stone)
    other.startOver()
    stone.skips = m.shapeSkips
    watch.follow(m.defaults)
    other.receive(progressKey)
    assert.equal(done('six-stones'), 0)
    assert.equal(other.steps(item('six-stones')).done, 0)
  })
})

test('Start over clears partial timers and counts only new scene edits', () => {
  studio(({ at, watch, progress, edit, got, done }) => {
    const works = { active: true, head: 1, supply: 18, release: 18 }
    edit({ worksEnabled: true, flow: 18 })
    for (let time = 0; time <= 29; time++) {
      at.live = { ...loud, time, works }
      watch.measure()
    }
    assert.equal(done('gate'), 29)
    for (let minute = 0; minute < 4; minute++) watch.tick()
    const scene = at.now
    progress.startOver()
    watch.tick()
    watch.measure()
    assert.equal(done('gate'), 0)
    assert.equal(done('changes-50'), 0)
    assert.equal(got('still'), false)
    assert.equal(at.now, scene)
    edit({ flow: 19 })
    assert.equal(done('changes-50'), 1)
    for (let time = 30; time < 60; time++) {
      at.live = { ...loud, time, works }
      watch.measure()
    }
    assert.ok(got('gate'))
    for (let minute = 0; minute < 4; minute++) watch.tick()
    assert.ok(got('still'))
  })
})

test('a setting connected at its socket is Hands Free, and one let go or a recipe is not', () => {
  studio(({ edit, got, at }) => {
    at.now = { ...at.now, routes: { rain: 17 } }
    edit({ routes: { rain: 1 } })
    edit({ routes: {} })
    edit({ routes: Object.fromEntries(numbers.slice(0, 30).map((key) => [key, 16])) })
    assert.equal(got('route'), false)
    at.now = { ...at.now, routes: { rain: 1 } }
    edit({ routes: { rain: 17 }, routeAmounts: { rain: { 16: 0.5 } } })
    assert.ok(got('route'))
  })
})

test('crafts can all be finished one choice at a time', () => {
  studio(({ edit, got, at }) => {
    for (const [i, key] of numbers.slice(0, 20).entries()) edit({ routes: { ...at.now.routes, [key]: i === 0 ? 31 : 1 << (i % 5) } })
    assert.ok(got('routes') && got('oscillators') && got('stacked'))
    for (const key of numbers.slice(20, 23)) edit({ routes: { ...at.now.routes, [key]: 16 } })
    assert.ok(got('listeners'))
    for (const [lamp, hue] of [['key', 0], ['fill', 120], ['rim', 240]]) {
      edit({ [`${lamp}Power`]: 10, [`${lamp}Color`]: 0.8, [`${lamp}Hue`]: hue })
    }
    assert.ok(got('lamps'))
    for (const n of [1, 2, 3, 4, 5, 6]) edit({ [`eq${n}Shift`]: 20 })
    assert.ok(got('bands'))
    for (const zone of ['Sky', 'Stone', 'Plants', 'Pool', 'Sheet', 'Spray']) edit({ [`zone${zone}Shift`]: 20 })
    assert.ok(got('materials'))
    for (const { sources } of m.mixerBuses.slice(3, 12)) edit({ [sources[0]]: 0.5 })
    assert.ok(got('sources'))
    for (const { id } of m.mixerBuses.slice(0, 10)) edit({ [m.mixKey(id, 'Dry')]: -7 })
    assert.ok(got('strips'))
    edit({ liquidB: 'Honey', liquidMix: 30 })
    edit({ liquidC: 'Oil', mixDoseC: 20 })
    edit({ liquidD: 'Milk', mixDoseD: 20 })
    assert.ok(got('liquids'))
    for (const key of numbers.slice(40, 210)) edit({ [key]: m.defaults[key] + 0.01 })
    assert.ok(got('changes-50') && got('changes-150') && got('settings-10'))
  })
  studio(({ edit, got, at }) => {
    const taken = new Set(m.macros(m.defaults).flatMap(({ targets }) => targets.map(({ key }) => key)))
    const spare = numbers.filter((key) => !taken.has(key))
    for (const i of [0, 1, 2]) for (let n = 0; n < 8; n++) {
      assert.equal(got('macros'), false)
      const target = m.makeTarget(at.now, m.macroKeys[i], spare[i * 8 + n])
      edit({ macroMap: m.macros(at.now).map((slot, j) => j === i ? { ...slot, targets: [...slot.targets, target] } : slot) })
    }
    assert.ok(got('macros'))
  })
  const [first] = m.macroKeys, moved = m.macros(m.defaults)[0].targets[0].key
  const turned = { ...m.defaults, [moved]: m.defaults[moved] + 1 }
  assert.equal(m.crafts.changes(turned, m.defaults, quiet), 1)
  assert.equal(m.crafts.changes({ ...turned, [first]: 90 }, m.defaults, quiet), 1, 'the macro counts, what it moves does not')
})

test('Ten Parts uses four distinct liquids and the displayed shares after bias and both doses', () => {
  const recipe = { liquidMix: 66.7, mixDoseC: 100, mixDoseD: 133.3 }
  const s = { ...m.defaults, ...recipe }
  assert.deepEqual(m.blendFractions(s).map(f => (100 * f).toFixed(1)), ['10.0', '20.0', '30.0', '40.0'])
  for (const change of [{ liquidD: s.liquidB }, { mixBias: 0.1 }, { mixDoseD: 134 }])
    assert.equal(m.crafts.tenParts({ ...s, ...change }, m.defaults, quiet), 0)
  assert.equal(m.crafts.tenParts(s, s, quiet), 0)
  studio(({ edit, got }) => {
    edit({ ...s })
    assert.equal(got('ten-parts'), false, 'the recipe did the work')
  })
  studio(({ edit, got }) => {
    for (const [key, value] of Object.entries(recipe)) edit({ [key]: value })
    assert.ok(got('ten-parts'))
  })
})

test('a single macro cannot claim a hand-mixed Ten Parts recipe', () => {
  studio(({ watch, at, got }) => {
    const [knob] = m.macroKeys
    const targets = Object.entries({ liquidMix: 66.7, mixDoseC: 100, mixDoseD: 133.3 })
      .map(([key, high]) => ({ ...m.makeTarget(m.defaults, knob, key), high }))
    const macroMap = m.macros(m.defaults).map(({ label }, i) => ({ label, targets: i ? [] : targets }))
    at.now = at.loaded = { ...m.defaults, macroMap }
    const patch = { [knob]: 100 }
    const next = m.applyPatch(at.now, patch)
    assert.equal(m.crafts.tenParts(next, at.loaded, quiet), 1, 'the resulting mix has the right proportions')
    watch.tuned(patch, at.now, at.loaded, next)
    at.now = next
    watch.measure()
    assert.equal(got('ten-parts'), false)
  })
})

test('A Ring of Daylight requires an unbroken annular eclipse with the planet clear', () => {
  const ring = { orreryEnabled: true, orreryRate: 0, orrerySun: 2, orreryMoonEcc: 0,
    orreryMoonMean: 0, orreryMoonNode: 0, orreryMoonRadius: 1.92 }
  const s = { ...m.defaults, ...ring }
  assert.ok(Math.abs(m.orreryAt(s, 0).hidden - 0.9216) < 1e-9)
  assert.equal(m.crafts.annular(s, s, quiet), 0)
  for (const patch of [{ orreryMoonRadius: 1.8 }, { orreryMoonRadius: 1.98 }, { orreryHour: 150 },
    { orreryMoonNode: 0.1 }, { orreryPlanetMean: 0, orreryPlanetNode: 0, orreryPlanetRadius: 0.5 }, { sunlight: 0 }])
    assert.equal(m.crafts.annular({ ...s, ...patch }, m.defaults, quiet), 0, JSON.stringify(patch))
  studio(({ edit, got }) => {
    for (const [key, value] of Object.entries(ring)) edit({ [key]: value })
    assert.ok(got('annular'))
  })
})

test('Opposite Banks needs three different matched, audible pairs set up in one scene', () => {
  studio(({ edit, got, done, at }) => {
    const pans = [-25, 25, -50, 50, -75, 75]
    for (const [i, pan] of pans.entries()) {
      const { id, sources } = m.mixerBuses[i]
      edit({ [sources[0]]: 20, [m.mixKey(id, 'Pan')]: pan, [m.mixKey(id, 'Dry')]: i === 5 ? -4 : -3 })
      assert.equal(done('stereo-pairs'), Math.min(2, Math.floor((i + 1) / 2)))
    }
    const { id, sources } = m.mixerBuses[5]
    const dry = m.mixKey(id, 'Dry')
    const s = { ...at.now, [dry]: -3 }
    for (const patch of [{ [m.mixKey(id, 'Mute')]: 1 }, { [sources[0]]: 0 }, { [dry]: -60 },
      { [m.mixKey(id, 'Pan')]: 50 }, { [m.mixKey(id, 'Solo')]: 1 }])
      assert.ok(m.crafts.stereoPairs({ ...s, ...patch }, m.defaults, loud) < 3)
    assert.equal(m.crafts.stereoPairs(s, m.defaults, quiet), 0)
    assert.equal(m.crafts.stereoPairs(s, s, loud), 0)
    assert.equal(got('stereo-pairs'), false)
    edit({ [dry]: -3 })
    assert.ok(got('stereo-pairs'))
  })
})

test('both bodies must fit on the sun, apart, and above the horizon', () => {
  const s = { ...m.defaults, orreryEnabled: true, orrerySun: 9, orreryMoonRadius: 0.5, orreryPlanetRadius: 0.5 }
  const both = (t) => m.crafts.transits(t, m.defaults, quiet)
  const gap = (t, body) => m.orreryAt(t, 0)[body]
  // Walk each orbit's angles toward the sun, off to one side.
  const aim = (from, keys, body, offset) => {
    let best = from
    const miss = (t) => Math.abs(gap(t, body) - offset)
    for (let step = 90; step > 0.01; step *= 0.7)
      for (const key of keys) for (const d of [-step, step]) {
        const [, min, max] = m.controls[key]
        const next = { ...best, [key]: Math.min(max, Math.max(min, best[key] + d)) }
        if (miss(next) < miss(best)) best = next
      }
    return best
  }
  assert.equal(both(s), 0)
  const moon = aim(s, ['orreryMoonMean', 'orreryMoonNode'], 'solarGap', 5)
  assert.equal(both(moon), 0, 'one body is not enough')
  const pair = aim(moon, ['orreryPlanetMean', 'orreryPlanetNode', 'orreryPlanetTilt'].filter((key) => key in m.controls), 'planetGap', 0)
  assert.equal(both(pair), 1)
  assert.equal(both({ ...pair, orreryPlanetRadius: 8 }), 0)
  assert.equal(m.crafts.transits(pair, pair, quiet), 0, 'a scene that has one gives nothing')
})

test('the reservoir can be held level by hand, for as long as the goal asks', () => {
  const run = (patch) => {
    const s = { ...m.defaults, flow: 18, worksEnabled: true, ...patch }
    const sim = new m.Simulation()
    let held = 0
    for (let i = 0; i < 120 * 90; i++) {
      sim.tick(s)
      held = m.gateHolds(s, m.defaults, { ...quiet, works: sim.works }) ? held + 1 / 120 : 0
    }
    return held
  }
  assert.ok(run({}) < 1, 'the gate as it comes does not hold')
  const intake = { worksDivider: false, worksWidth: 10.5, worksGate: 1 }
  assert.ok(run(intake) >= item('gate').goal.goal)
  assert.ok(run({ ...intake, worksGate: 0.3 }) < 1, 'too little gate and it backs up')
})

test('Split Decision measures both flows and the downstream pool on the simulation clock', () => {
  const settings = { worksEnabled: true, worksDivider: true, flow: 18, worksWidth: 9, worksGate: 1.1, worksOutlet: 19.4 }
  studio(({ at, edit, got, done, watch }) => {
    const sim = new m.Simulation()
    for (const [key, value] of Object.entries(settings)) edit({ [key]: value })
    for (let second = 1; second <= 50; second++) {
      for (let i = 0; i < 120; i++) sim.tick(at.now)
      at.live = { ...quiet, works: sim.works, time: sim.time }
      watch.measure()
      if (second < 20) assert.equal(got('split-decision'), false)
    }
    assert.equal(done('split-decision'), 20)
    assert.ok(got('split-decision'))
    assert.equal(m.splitHolds(at.now, at.now, at.live), false, 'a loaded scene cannot earn the split')
    const { supply, release, bypass, level, active } = sim.works
    for (const patch of [{ supply: 17 }, { bypass: 8 }, { release: 8 }, { release: 5, bypass: 5 }, { level: 0.53 }])
      assert.equal(m.splitHolds(at.now, m.defaults, { ...quiet, works: { supply, release, bypass, level, active, ...patch } }), false)
  })
  studio(({ at, edit, watch, done, got }) => {
    for (const [key, value] of Object.entries(settings)) edit({ [key]: value })
    const works = { active: true, supply: 18, release: 9, bypass: 9, level: 0.5 }
    const sample = (time, level = 0.5) => {
      at.live = { ...quiet, works: { ...works, level }, time }
      watch.measure()
    }
    for (let i = 0; i <= 15; i++) sample(i)
    for (let i = 0; i < 10; i++) sample(15)
    assert.equal(done('split-decision'), 15, 'paused')
    sample(16, 0.55)
    for (let i = 17; i <= 30; i++) sample(i)
    at.loaded = { ...m.defaults }
    for (let i = 31; i <= 41; i++) sample(i)
    assert.equal(got('split-decision'), false, 'neither a broken hold nor two scenes add up')
    sample(42, 0.55)
    for (let i = 43; i <= 62; i++) sample(i)
    assert.equal(done('split-decision'), 19, 'the first good sample starts the clock')
    sample(63)
    assert.equal(got('split-decision'), true)
  })
})

test('Six Ways Across counts a real 14-skip throw with each shape, once, by its release shape', () => {
  const speeds = { Pebble: 11, Disc: 11, Oval: 20, Wedge: 11, Tile: 15, Cobble: 13 }
  studio(({ watch, done, got }) => {
    const almost = { stone: { skipShape: 'Cobble' }, skips: m.shapeSkips - 1 }
    watch.played('skip', m.defaults, almost)
    watch.follow(m.defaults)
    assert.equal(done('six-stones'), 0)
    for (const [i, skipShape] of m.stoneShapes.entries()) {
      const sim = new m.Simulation()
      const s = { ...m.defaults, flow: 0, spray: 0, spin: 60, skipHeight: 0.08, skipShape, force: speeds[skipShape] }
      sim.skip(new m.Vector3(0, 0, 9), new m.Vector3(0, 0, -1), s)
      const body = sim.bodies.at(-1)
      watch.played('skip', s, body)
      for (let n = 0; n < 600 && body.skips < m.shapeSkips; n++) sim.tick(s)
      assert.ok(body.skips >= m.shapeSkips, skipShape)
      watch.follow(m.defaults)
      watch.follow(m.defaults)
      assert.equal(done('six-stones'), i + 1)
      assert.equal(got('six-stones'), i + 1 === m.stoneShapes.length)
    }
    assert.equal(open(globalThis.localStorage).progress.steps(item('six-stones')).done, m.stoneShapes.length)
  })
})

test('the difficult stones are possible at the speeds and heights on offer', () => {
  const throwOne = (s) => {
    const sim = new m.Simulation(), live = { ...m.defaults, flow: 0, spray: 0, ...s }
    sim.skip(new m.Vector3(0, 0, 14), new m.Vector3(0, 0, -1), live)
    const stone = sim.bodies.at(-1)
    for (let i = 0; i < 3000 && sim.bodies.includes(stone); i++) sim.tick(live)
    return stone.skips
  }
  const best = (gravity) => Math.max(...[6, 7, 8, 10, 12, 16, 20].flatMap((force) => [0.08, 0.28].map((skipHeight) => throwOne({ gravity, force, skipHeight }))))
  assert.ok(best(1.62) >= item('moon-skips').goal.goal)
  assert.ok(best(20) >= item('heavy-skips').goal.goal)
  assert.ok(best(9.81) >= item('skips-16').goal.goal)
})

test('a stone keeps the gravity it flew through', () => {
  studio(({ watch, got, done }) => {
    const body = { skips: 0 }
    const moon = { ...m.defaults, gravity: 1.62 }
    watch.played('skip', m.defaults, body)
    body.skips = 14
    watch.follow(m.defaults)
    watch.follow(moon)
    watch.follow(moon)
    assert.equal(got('moon-skips'), false)
    assert.equal(done('stones-25'), 1, 'one stone counts once')
    watch.played('skip', moon, { skips: 9 })
    watch.follow(moon)
    assert.ok(got('moon-skips') && !got('heavy-skips'))
  })
})

test('saving a short tour does not build the settings of every built-in stop', () => {
  let read = 0
  const restore = m.tours.flatMap(({ cues }) => cues).flatMap((cue) => {
    const given = Object.getOwnPropertyDescriptor(cue, 'settings')
    if (!given?.get) return []
    Object.defineProperty(cue, 'settings', { ...given, get() { read++; return given.get.call(cue) } })
    return [() => Object.defineProperty(cue, 'settings', given)]
  })
  assert.ok(restore.length > 100)
  const mine = m.tourCraft({ name: 'Mine', loop: false, cues: [{ scene: 'First Snow', hold: 9.3, mode: 'Fade', in: 1, out: 1 }] })
  for (const put of restore) put()
  assert.equal(mine.cues, 1)
  assert.equal(read, 0)
})

test('a built-in tour that is saved unchanged holds no stops of your own', () => {
  const none = { cues: 0, moves: 0, transitions: 0, tourMinutes: 0, minuteLoop: 0 }
  for (const tour of m.tours) {
    // Reading thousands of settings back is slow. Of the stops that have them,
    // take one for each way their camera moves are written down.
    const seen = new Set()
    const cues = tour.cues.filter((cue) => {
      const kind = 'settings' in cue && Object.keys(cue.shot ?? {}).join()
      return kind === false || (!seen.has(kind) && seen.add(kind))
    })
    // Save in the Tour Editor reads the tour back from text, and so does the shelf.
    const saved = m.parseTour(JSON.stringify({ ...tour, cues }))
    assert.deepEqual(m.tourCraft(saved), none, tour.name)
    if (tour.name === 'Music in Three Colours')
      assert.deepEqual(m.tourCraft(m.readTourEntry(JSON.parse(JSON.stringify(m.tourEntry(saved))))), none, 'opened again')
  }
  const touched = m.parseTour(JSON.stringify(m.tours.find(({ cues }) => cues.some(({ shot }) => shot))))
  const { shot } = touched.cues.find(({ shot }) => shot)
  shot.yaw += 1
  assert.deepEqual({ cues: m.tourCraft(touched).cues, moves: m.tourCraft(touched).moves }, { cues: 1, moves: 1 })
})

test('only stops of your own count in a tour', () => {
  const [tour] = m.tours.filter(({ cues }) => cues.length > 5)
  assert.deepEqual(m.tourCraft(structuredClone(tour)), { cues: 0, moves: 0, transitions: 0, tourMinutes: 0, minuteLoop: 0 })
  const cue = (hold, mode = 'Fade') => ({ scene: 'First Snow', hold, mode, in: 1, out: 1 })
  assert.equal(m.tourCraft({ name: 'Mine', loop: false, cues: [...tour.cues, cue(9.3), cue(8.7, 'Cut')] }).cues, 2)
  assert.equal(m.tourCraft({ name: 'Long', loop: false, cues: [cue(180), cue(170)] }).tourMinutes, 0)
  assert.ok(m.tourCraft({ name: 'Feature', loop: false, cues: Array.from({ length: 24 }, (_, i) => cue(12 + i / 10)) }).tourMinutes >= 5)
})

test('On the Minute follows the Tour Editor ruler including the last exit and rejects early or manual cues', () => {
  const modes = ['Fade', 'Iris', 'Wipe', 'Soft morph']
  const tour = m.parseTour(JSON.stringify({ name: 'Station break', loop: true, cues: m.presets.slice(0, 8).map(({ name }, i) =>
    ({ scene: name, mode: modes[i % modes.length], hold: 5.5, in: 1, out: 1 })) }))
  assert.equal(m.tourTiming(tour).total, 60)
  const misses = [
    { wait: true }, { accentWindow: 0.2 }, { scene: tour.cues[0].scene }, { in: 0.99 }, { hold: 5.51 },
  ]
  for (const change of misses) {
    const copy = structuredClone(tour)
    Object.assign(copy.cues.at(-1), change)
    assert.equal(m.tourCraft(copy).minuteLoop, 0, JSON.stringify(change))
  }
  assert.equal(m.tourCraft({ ...tour, loop: false }).minuteLoop, 0)
  assert.equal(m.tourCraft({ ...tour, cues: tour.cues.map(cue => ({ ...cue, mode: 'Iris' })) }).minuteLoop, 0)
  studio(({ watch, got }) => {
    watch.toured(tour)
    assert.ok(got('minute-loop'))
  })
})

const wire = (s, key, bit, amount = 1, extra = {}) => ({
  ...s, ...extra, routes: { ...s.routes, [key]: bit },
  routeAmounts: { ...s.routeAmounts, [key]: { [bit]: amount } },
})
const craft = (name, s) => m.crafts[name](s, m.defaults, loud)

test('Playtesting uses the same search and saved progress as every category', () => {
  const { progress, storage } = open()
  const items = search(progress, '', 'Playtesting')
  assert.ok(items.length >= 45)
  assert.deepEqual(items, search(progress, 'playtest'))
  assert.deepEqual(search(progress, 'sidechain', 'Playtesting'), items.filter(item => item.tags.includes('sidechain')))
  assert.ok(items.includes(item('heartbeat')))
  progress.reach('heartbeat', 60)
  const categories = m.tallies(open(storage).progress)
  assert.deepEqual(categories.filter(({ name }) => name === 'Playtesting'),
    [{ name: 'Playtesting', done: 1, total: items.length }])
  assert.equal(categories.reduce((sum, category) => sum + category.total, 0), achievements.filter(one => !one.secret).length)
})

test('three named apps remain available after the ordinary app shelf fills', () => {
  const { progress, storage } = open()
  progress.collect('app', ...Object.keys(m.appDirectory).filter(id => !['input', 'sensor', 'events'].includes(id)))
  assert.equal(progress.steps(item('desk')).done, 0)
  progress.collect('app', 'input', 'sensor', 'sensor')
  assert.equal(progress.steps(item('desk')).done, 2)
  const next = open(storage).progress
  next.collect('app', 'events')
  assert.ok(open(storage).progress.unlockedAt(item('desk')))
})

test('live inputs, split bands and scene sensors earn distinct playtest cards', () => {
  const route = (s, key, lane, amount = 1) => ({
    ...wire(s, key, 16, amount), chainLanes: { ...s.chainLanes, [key]: lane },
  })
  const water = { ...loud, source: 'Water', level: .15 }
  const score = (s, live = water, start = m.defaults) => m.signalProgress(s, start, live)
  const combined = wire({ ...m.defaults, senseFalls: 100 }, 'flow', 16)
  const bands = route(route(route(combined, 'spray', 1), 'mist', 2), 'rain', 3, -.4)
  assert.equal(score(bands).waterSplit, 3)
  assert.equal(score(bands).waterInput, 1)
  assert.equal(score({ ...bands, senseFalls: 0 }).waterSplit, 1, 'impacts only leaves shared Crest and Spray idle')
  assert.equal(score({ ...bands, senseFalls: 0 }).waterInput, 0)
  assert.equal(score(bands).opposite, 1)
  assert.equal(score(bands).river, 0)
  assert.equal(score(bands, { ...water, level: 0 }).waterInput, 0)
  assert.equal(score({ ...bands, chainDepth: 0 }).waterSplit, 0)
  assert.equal(score(bands, { ...water, input: false }).waterSplit, 0)
  assert.equal(score(bands, water, bands).waterSplit, 0)
  assert.equal(score(route(bands, 'spray', 1, 0)).waterSplit, 2)
  assert.equal(score(route(bands, 'spray', 18)).waterSplit, 2, 'a score lane is not a band')
  for (const source of ['File', 'Mic', 'Tab', 'Mix']) {
    const audio = score(bands, { ...water, source })
    assert.equal(audio.audioSplit, 3)
    assert.equal(audio.waterSplit, 0)
    assert.equal(audio.externalInput, Number(source !== 'Mix'))
    assert.equal(audio.mixInput, Number(source === 'Mix'))
  }
  const bent = { ...combined, routeRanges: { flow: { 16: { min: 1, max: 8, scale: 1, curve: 2 } } } }
  assert.equal(score(bent).rangeCurve, 1)
  const pair = route(route(combined, 'rain', 5), 'spray', 12)
  assert.equal(score(pair).hybrid, 1)
  assert.equal(score(pair, quiet).hybrid, 0)
  assert.equal(score(pair, quiet).triggerPair, 1)
  assert.equal(score(route(pair, 'spray', 11)).triggerPair, 0)
  assert.equal(score({ ...pair, sceneDepth: 0 }).triggerPair, 0)
  const three = (a, b, c) => route(route(route(m.defaults, 'rain', a), 'spray', b), 'mist', c)
  assert.equal(score(three(4, 12, 6), quiet).river, 3)
  assert.equal(score(three(7, 8, 16), quiet).weather, 3)
  assert.equal(score(three(33, 38, 34), quiet).pictureWires, 2)
  assert.equal(score(three(18, 19, 20)).hybrid, 0)
})

test('a fresh input target still counts when another one was present at load or Start over', () => {
  const start = wire({ ...m.defaults, senseFalls: 100 }, 'mist', 16)
  const second = wire(start, 'spray', 16)
  for (const source of ['Mic', 'Tab', 'File', 'Mix', 'Water']) {
    const live = { ...loud, source, level: .25 }
    const goal = source === 'Water' ? 'waterInput' : source === 'Mix' ? 'mixInput' : 'externalInput'
    const score = (s, reading = live) => m.signalProgress(s, start, reading)[goal]
    assert.equal(score(start), 0, source)
    assert.equal(score(wire(start, 'mist', 16, .5)), 0, 'changing the old amount is not a new target')
    assert.equal(score(wire(start, 'spray', 16, 0)), 0, 'muted target')
    assert.equal(score(second, { ...live, level: 0 }), 0, 'quiet input')
    assert.equal(score(second), 1, source)
    assert.equal(score(wire({ ...m.defaults, senseFalls: 100 }, 'rain', 16)), 1, 'moved to another dial')
    assert.equal(score({ ...second, chainLanes: { spray: 1 } }), Number(source !== 'Water'), 'Water needs Combined')
  }
})

test('playtest combinations require distinct, enabled routes made after loading', () => {
  studio(({ edit, got, done, at, watch }) => {
    assert.equal(m.signalProgress(at.now, at.loaded, at.live).bandBalance, 0, 'no source selected')
    assert.equal(got('band-balance'), false)
    const route = (key, lane, amount = 1) => edit({
      routes: { ...at.now.routes, [key]: 16 },
      chainLanes: { ...at.now.chainLanes, [key]: lane },
      routeAmounts: { ...at.now.routeAmounts, [key]: { 16: amount } },
    })
    route('mist', 5)
    route('rain', 5)
    route('spray', 12)
    assert.equal(done('fan-out'), 2, 'Impact trigger is separate from Impact level')
    route('spray', 5, 0)
    assert.equal(got('fan-out'), false)
    route('spray', 5)
    assert.ok(got('fan-out'))
    route('mist', 41)
    assert.equal(got('picture-trigger'), false)
    route('mist', 37)
    assert.ok(got('picture-trigger'))
    route('rain', 24)
    route('mist', 25)
    assert.equal(done('growth-sensors'), 1)
    route('mist', 27)
    route('spray', 28)
    assert.ok(got('growth-sensors'))
    edit({ routes: { ...at.now.routes, rain: 17 }, depthA: 0 })
    assert.equal(got('layered'), false)
    edit({ depthA: 10, routeAmounts: { ...at.now.routeAmounts, rain: { 1: 0 } } })
    assert.equal(got('layered'), false)
    edit({ routeAmounts: { ...at.now.routeAmounts, rain: { 1: .25 } } })
    assert.ok(got('layered'))
    route('rain', 1)
    route('mist', 3, -.5)
    for (const change of [{ source: 'Water', level: .3 }, { source: 'Mix', level: .3, sound: false }, { source: 'Mic', level: 0 }]) {
      at.live = { ...loud, ...change }
      watch.measure()
      assert.equal(got('band-balance'), false)
    }
    at.live = { ...loud, source: 'File', level: .2 }
    route('mist', 3, .5)
    assert.equal(got('band-balance'), false)
    route('mist', 3, -.5)
    assert.ok(got('band-balance'))
    assert.equal(m.signalProgress(at.now, at.now, at.live).bandBalance, 0)
  })
})

test('playtests count hand edits, skip a recipe and require raised rocks and living plants', () => {
  studio(({ edit, got, at }) => {
    at.live = { ...loud, source: 'Water', level: .2 }
    edit({ routes: { spray: 16 }, rain: 5, mist: 2, flow: 6, foam: 2 })
    assert.ok(!got('water-input'))
    edit({ routes: { spray: 16, mist: 16 }, chainLanes: { mist: 4 } })
    assert.ok(got('hybrid'))
    edit({ redwoods: 9 })
    assert.ok(!got('tall-grove'))
    edit({ redwoodHeight: 104 })
    assert.ok(got('tall-grove'))
    edit({ mossKind: 'Cushion', mossCover: 60, lichenKind: 'Rosettes', lichen: 65 })
    assert.ok(!got('moss-garden'))
    edit({ mossPlacement: 'Ledges' })
    assert.ok(got('moss-garden'))
    edit({ lipPlan: m.adjustLip(m.readLipPlan(''), 0, { back: 44 }), lipRocks: 0 })
    assert.ok(!got('rapids'))
    edit({ lipRocks: 92 })
    assert.ok(got('rapids'))
    edit({ bankLightmap: 100, ambient: 0 })
    assert.ok(!got('bank-light'))
    edit({ ambient: .5 })
    assert.ok(got('bank-light'))
  })
})

test('a lamp on two sines in a small ratio draws a figure', () => {
  const base = { ...m.defaults, keyPower: 10, shapeA: 'Sine', shapeB: 'Sine', rateA: 0.2, rateB: 0.3, depthA: 20, depthB: 20 }
  const lamp = wire(wire(base, 'keyX', 1), 'keyY', 2)
  assert.ok(m.assignable('keyX') && m.assignable('keyY'))
  assert.equal(craft('lissajous', lamp), 1)
  // It really does come back to where it began, and not halfway round.
  const at = (t) => { const s = m.modulate(lamp, t); return [s.keyX, s.keyY] }
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  assert.ok(gap(at(1), at(11)) < 1e-6 && gap(at(1), at(6)) > 0.1)
  for (const change of [{ rateB: 0.317 }, { rateB: 0.2 }, { shapeB: 'Hold' }, { keyPower: 0 }, { depthA: 0 }])
    assert.equal(craft('lissajous', { ...lamp, ...change }), 0, JSON.stringify(change))
  assert.equal(craft('lissajous', wire(lamp, 'keyY', 1)), 0, 'one LFO only draws a line')
})

test('three phases need three lamps, one rate and even spacing', () => {
  const same = Object.fromEntries(['A', 'B', 'C'].flatMap((id, i) => [[`rate${id}`, 0.5], [`depth${id}`, 30], [`shape${id}`, 'Sine'], [`phase${id}`, i * 120]]))
  const lit = { ...m.defaults, ...same, keyPower: 10, fillPower: 10, rimPower: 10 }
  const s = wire(wire(wire(lit, 'keyPower', 1), 'fillPower', 2), 'rimPower', 4)
  assert.equal(craft('threePhase', s), 1)
  assert.ok(Math.abs(['A', 'B', 'C'].reduce((sum, id) => sum + m.oscillator(s, id, 0.7), 0)) < 1e-9, 'the three always add up to nothing')
  assert.equal(craft('threePhase', { ...s, phaseC: 180 }), 0)
  assert.equal(craft('threePhase', { ...s, rateC: 0.6 }), 0)
})

test('the other modulation goals measure what they say', () => {
  const synced = (a, b, c) => wire(wire(wire({ ...m.defaults, syncA: true, syncB: true, syncC: true, divisionA: a, divisionB: b, divisionC: c, depthA: 9, depthB: 9, depthC: 9 }, 'flow', 1), 'spray', 2), 'mist', 4)
  assert.equal(craft('crossRhythm', synced(3, 4, 5)), 3)
  assert.equal(craft('crossRhythm', synced(2, 4, 8)), 1)
  assert.equal(craft('crossRhythm', synced(1, 4, 6)), 2)

  const deep = { ...m.defaults, depthA: 20, depthB: 20, depthC: 20, depthD: 20 }
  const chain = wire(wire(wire(deep, 'rateB', 1), 'rateC', 2), 'rateD', 4)
  assert.equal(craft('clockChain', chain), 3)
  assert.equal(craft('clockChain', { ...chain, syncC: true }), 1, 'a synced LFO ignores its rate')
  assert.equal(craft('clockChain', wire(deep, 'rateA', 1)), 0, 'an LFO on itself is not a chain')

  const keys = numbers.slice(0, 8)
  const saw = keys.reduce((s, key, i) => wire(s, key, 1, i % 2 ? -1 : 1), deep)
  assert.equal(craft('seesaw', saw), 4)
  assert.equal(craft('seesaw', keys.reduce((s, key) => wire(s, key, 1), deep)), 0)

  const sensed = m.sceneSensors.slice(0, 5).reduce((s, { level }, i) => ({ ...wire(s, keys[i], 16), chainLanes: { ...s.chainLanes, [keys[i]]: level } }), deep)
  assert.equal(craft('senses', sensed), 5)
  const { level, trigger } = m.sceneSensors[0]
  assert.equal(craft('senses', { ...sensed, chainLanes: { [keys[0]]: level, [keys[1]]: trigger } }), 1, 'one sensor counts once')

  const bent = keys.reduce((s, key) => ({ ...wire(s, key, 1), routeRanges: { ...s.routeRanges, [key]: { 1: { min: 0, max: 1, scale: 1, curve: 2 } } } }), deep)
  assert.equal(craft('curves', bent), 8)

  const dials = m.mixerBuses.slice(0, 4).map(({ sources }) => sources[0])
  const duck = dials.reduce((s, key) => wire(s, key, 16, -0.5, { [key]: 0.5 }), deep)
  assert.equal(craft('ducking', duck), 4)
  assert.equal(m.crafts.ducking(duck, m.defaults, quiet), 0)

  const [slot] = m.macros(m.defaults), taken = new Set(slot.targets.map(({ key }) => key))
  const spare = numbers.filter((key) => !taken.has(key)).slice(0, 8)
  const owned = { ...deep, macroMap: m.macros(m.defaults).map((one, i) => i ? one : { ...one, targets: [...one.targets, ...spare.map((key) => m.makeTarget(m.defaults, m.macroKeys[0], key))] }) }
  assert.equal(craft('macroRider', owned), 0)
  assert.equal(craft('macroRider', wire(owned, m.macroKeys[0], 8)), 1)
})

test('the title bulges in one smooth curve, and its fullest point can move', () => {
  const columns = 400
  for (const [bend, peak, fullest] of [[1, 0, 200], [1, -0.5, 100], [1, 0.5, 300]]) {
    const line = Array.from({ length: columns + 1 }, (_, i) => m.bulge(i / columns, bend, peak))
    const tall = line.map(({ top, bottom }) => bottom - top)
    assert.equal(tall.indexOf(Math.max(...tall)), fullest)
    assert.ok(Math.abs(tall[0] - 1) < 1e-9 && Math.abs(tall.at(-1) - 1) < 1e-9)
    assert.ok(line.every(({ top }, i) => !i || Math.abs(top - line[i - 1].top) < 0.012), 'no steps')
    const edges = m.spread(columns, bend, peak), widths = edges.slice(1).map((edge, i) => edge - edges[i])
    assert.ok(widths.every((width) => width > 0), 'letters keep their order')
    assert.ok(Math.abs(edges.at(-1) - 1) < 1e-9)
    assert.ok(widths[fullest] < widths[0], 'tall letters are wide as well')
  }
  assert.ok([0, 0.3, 1].every((u) => m.bulge(u, 0).top === 0 && m.bulge(u, 0).bottom === 1 || Object.is(m.bulge(u, 0).top, -0)))
})

test('the foreman has something to say at every stage, and it fits beside his head', () => {
  for (const [mood, some] of Object.entries(m.lines)) {
    assert.ok(some.length >= 4, mood)
    assert.equal(new Set(some).size, some.length, `a line repeats in ${mood}`)
  }
  for (const line of Object.values(m.lines).flat()) {
    assert.match(line, /^[A-Z][A-Za-z', ]+[!?]$/, line)
    assert.ok(line.length <= 20 && line.split(' ').length <= 5, `${line} is too long to call out`)
    assert.ok(m.canLetter(line), `${line} has a letter that is not drawn`)
    assert.ok(m.layOut(line).size >= 18, `${line} is too small to read`)
  }
})

test('the foreman only talks about the beaker or the check box when it is there', () => {
  const { ready, going, close, full, empty, checked, secret, grand } = m.lines
  const about = (some, what) => some.filter((line) => what.test(line))
  const beaker = /beaker|fill|volume|top it|\bline\b/i, box = /box|check|tick/i
  assert.deepEqual(about([...empty, ...checked, ...secret, ...grand], beaker), [])
  assert.deepEqual(about([...ready, ...going, ...close, ...full, ...grand], box), [])
  assert.ok(about([...ready, ...close, ...full], beaker).length && about([...empty, ...checked, ...secret], box).length)
})

test('the foreman says the same thing every time, and the next thing when asked again', () => {
  const moods = Object.keys(m.lines)
  achievements.forEach(({ id }, i) => {
    for (const mood of moods) {
      const some = m.lines[mood], round = some.map((_, turn) => m.lineFor(id, mood, turn))
      assert.deepEqual([...round].sort(), [...some].sort(), 'one round is all of them')
      assert.equal(m.lineFor(id, mood), round[0])
      assert.equal(m.lineFor(id, mood, some.length), round[0])
      if (i) assert.ok(!moods.some((other) => m.lineFor(achievements[i - 1].id, other) === round[0]), 'neighbors say the same')
    }
  })
})

test('the foreman goes by progress and level, and keeps a secret', () => {
  const chain = item('clock-chain')
  assert.deepEqual([0, 1, 2].map((done) => m.moodOf(chain, false, done, 3)), ['ready', 'going', 'close'])
  assert.equal(m.moodOf(chain, true, 3, 3), 'grand')
  assert.equal(m.moodOf(item('scenes-10'), true, 10, 10), 'full')
  assert.deepEqual([false, true].map((unlocked) => m.moodOf(item('first-skip'), unlocked, +unlocked, 1)), ['empty', 'checked'])
  assert.equal(m.moodOf(item('transits'), true, 1, 1), 'grand')
  const words = (text) => text.toLowerCase().match(/[a-z]{5,}/g) ?? []
  const said = m.lines.secret.flatMap(words)
  for (const secret of achievements.filter((one) => one.secret)) {
    for (const [done, goal] of [[0, 1], [0, 10], [1, 10], [9, 10]]) assert.equal(m.moodOf(secret, false, done, goal), 'secret', 'shows how close it is')
    const hints = words([secret.title, secret.task, secret.lore, secret.category, ...secret.tags].join(' '))
    assert.deepEqual(said.filter((word) => hints.includes(word)), [], `hints at ${secret.id}`)
  }
})

const poses = ['waiting', 'grinning', 'talking', 'timing', 'laughing', 'cheering', 'guarding']
/** Every hundredth of a second of a movement. */
const played = (play) => {
  const all = []
  for (let t = 0, now = play(0); now; now = play(++t / 100)) {
    all.push(now)
    assert.ok(t < 600, 'it never ends')
  }
  return all
}

test('the foreman opens his mouth once for each syllable he says', () => {
  const counted = { 'Check!': 1, 'Wow!': 1, 'Nice job!': 2, 'No comment!': 3, "That's quality!": 4, 'Home stretch!': 2, 'So close!': 2, 'Keep it flowing!': 4 }
  for (const [line, count] of Object.entries(counted)) {
    assert.equal(m.syllables(line), count, line)
    for (const pose of poses) {
      const mouths = played((t) => m.speaking(pose, line, t)).map(({ mouth }) => mouth === 'talk' || mouth === 'small')
      assert.equal(mouths.filter((open, i) => open && !mouths[i - 1]).length, count, `${line} ${pose}`)
    }
  }
  for (const line of Object.values(m.lines).flat()) assert.ok(played((t) => m.speaking('grinning', line, t)).length < 200, `${line} takes long to say`)
})

test('the foreman moves without a jump, and ends as he began', () => {
  const moves = poses.flatMap((pose) => [
    [`${pose} speaks`, (t) => m.speaking(pose, 'Right on the line!', t)], [`${pose} idles`, (t) => m.idling(pose, t)],
  ])
  for (const [name, play] of [...moves, ['shows', m.showing]]) {
    const all = [m.atRest, ...played(play), m.atRest]
    const limits = { tilt: 1.3, rise: 0.8, brows: 0.6, cigar: 2.5, draw: 1.6, lift: 1.4, pump: 2.1, fling: 0.4 }
    for (const [i, now] of all.entries()) for (const [key, limit] of Object.entries(limits)) {
      assert.ok(Number.isFinite(now[key]), `${name} ${key}`)
      const step = Math.abs(now[key] - (all[i - 1] ?? now)[key])
      assert.ok(step < limit, `${name}: ${key} jumps by ${step} at ${i}`)
    }
    // His head stays on his collar.
    assert.ok(all.every(({ tilt, rise }) => Math.abs(tilt) < 8 && Math.abs(rise) < 4), `${name}: his head comes off`)
  }
})

test('the foreman taps what he points at without leaving its height', () => {
  const taps = played(m.showing)
  assert.ok(taps.every(({ lift }) => !lift), 'the tip goes up or down')
  const away = taps.map(({ draw }) => draw > 1)
  assert.equal(away.filter((now, i) => now && !away[i - 1]).length, 2)
  assert.ok(taps.every(({ draw, eyes }) => draw < 1 || eyes === 'thing'), 'he taps without looking')
  // Only the pointer that is down is lifted off the floor.
  for (const pose of poses) assert.equal(played((t) => m.idling(pose, t)).some(({ lift }) => lift), pose === 'waiting', pose)
})

test('the pointer swings from anywhere to anywhere, above the floor', () => {
  const holds = [m.lowered, ...[4, 40, 94, 145].map(m.pointAt)]
  for (const from of holds) for (const to of holds) {
    assert.deepEqual(m.swing(from, to, 1), to)
    const start = m.swing(from, to, 0)
    for (const key of ['x', 'y', 'lean']) assert.ok(Math.abs(start[key] - from[key]) < 1e-6, `the swing begins with a jump of ${key}`)
    let before = start
    for (let i = 1; i <= 100; i++) {
      const now = m.swing(from, to, i / 100)
      assert.ok(now.y <= 208 && now.y > 50 && now.x > 80 && now.x < 130, `the tip is at ${now.x}, ${now.y}`)
      assert.ok(Math.hypot(now.x - before.x, now.y - before.y) < 8 && Math.abs(now.lean - before.lean) < 8, 'the swing jumps')
      before = now
    }
  }
})

test('a shape keeps its corners, and a brush stroke has the width it was given', () => {
  assert.equal(m.shape('0,0* 10,0* 10,10*'), 'M0 0L10 0L10 10L0 0Z')
  const across = m.brush('0,0,4 10,0,4 20,0,4').match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2)
  assert.deepEqual([Math.min(...across), Math.max(...across)], [-2, 2])
})

test('a drawing is mirrored, then turned, then moved, and its brush keeps its width', () => {
  const corner = '0,0* 10,0* 10,5*'
  assert.equal(m.shape(corner, { x: 20, y: 30, turn: 0 }), 'M20 30L30 30L30 35L20 30Z')
  assert.equal(m.shape(corner, { x: 20, y: 30, turn: 90 }), 'M20 30L20 40L15 40L20 30Z')
  assert.equal(m.shape(corner, { x: 20, y: 30, turn: 90, mirror: true }), 'M20 30L20 20L15 20L20 30Z')
  const across = m.brush('0,0,4 10,0,4 20,0,4', { x: 0, y: 0, turn: 90 }).match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2 === 0)
  assert.deepEqual([Math.min(...across), Math.max(...across)], [-2, 2])
})

test('field tests cover all six rocks, dense growth and a low, moving sun', () => {
  studio(({ edit, done, got, at }) => {
    edit({ lipRocks: 75 })
    for (let i = 0; i < 6; i++) {
      const plan = m.readLipPlan(at.now.lipPlan)
      edit({ lipPlan: m.adjustLip(plan, i, { back: plan[i].back + 1 }) })
      assert.equal(done('rock-garden'), i + 1)
    }
    assert.ok(got('rock-garden'))
    edit({ redwoods: 17, redwoodHeight: 100 })
    assert.ok(!got('cathedral'))
    edit({ redwoods: 18 })
    assert.ok(got('cathedral'))
    edit({ mossKind: 'Wild mix', lichenKind: 'Wild mix', mossCover: 1.5, lichen: .4 })
    assert.ok(!got('no-place'))
    edit({ lichen: .5 })
    assert.ok(got('no-place'))
    edit({ bankLightmap: 100, sun: at.loaded.sun + 45, elevation: 15, ambient: 0 })
    assert.ok(!got('golden-gorge'))
    edit({ ambient: .5 })
    assert.ok(got('golden-gorge'))
  })
})

test('three distinct bands need lit, colored lamps and an audible Mix can feed the falls', () => {
  const live = { ...loud, source: 'Mix', level: .2 }
  const s = { ...m.defaults, routes: { keyHue: 16, fillHue: 16, rimHue: 16, spray: 16 },
    chainLanes: { keyHue: 1, fillHue: 2, rimHue: 3 }, keyColor: 1, fillColor: 1, rimColor: 1,
    keyPower: 10, fillPower: 10, rimPower: 10, audioRoar: 1, audioLevel: .5 }
  const score = patch => m.signalProgress({ ...s, ...patch }, m.defaults, live)
  assert.equal(score({}).colorOrgan, 3)
  assert.equal(score({ rimColor: 0 }).colorOrgan, 2)
  assert.equal(score({ keyPower: 0 }).colorOrgan, 2)
  assert.equal(score({ chainLanes: { ...s.chainLanes, keyHue: 2 } }).colorOrgan, 2)
  assert.equal(score({}).feedbackLoop, 1)
  assert.equal(score({ audioMixFallsMute: 1 }).feedbackLoop, 0)
  assert.equal(m.signalProgress(s, m.defaults, { ...live, source: 'Water' }).colorOrgan, 0)
  assert.equal(m.signalProgress(s, m.defaults, { ...live, source: 'File' }).feedbackLoop, 0)
})

test('reconnect checks the live source and wiring, stone triggers count only enabled destinations', () => {
  studio(({ watch, at, edit, got }) => {
    at.live = { ...loud, source: 'Water', level: .1 }
    edit({ routes: { flow: 16 } })
    watch.disconnecting()
    edit({ routeAmounts: { flow: { 16: .25 } } })
    assert.ok(!got('unplugged'))
    watch.disconnecting()
    at.live = { ...at.live, source: 'Mix' }
    watch.measure()
    assert.ok(!got('unplugged'))
    watch.disconnecting()
    at.live.level = 0
    watch.measure()
    assert.ok(!got('unplugged'))
    at.live.level = .2
    watch.measure()
    assert.ok(got('unplugged'))
    edit({ routes: { flow: 16, mist: 16, rain: 16 } })
    edit({ chainLanes: { flow: 12, mist: 12, rain: 5 } })
    const thrown = { kind: 'stone', skips: 0 }
    watch.played('skip', at.now, thrown)
    watch.stoneTrigger(thrown)
    assert.ok(!got('chain-reaction'))
    edit({ chainLanes: { flow: 12, mist: 12, rain: 12 } })
    assert.ok(!got('chain-reaction'))
    watch.stoneTrigger({ ...thrown })
    assert.ok(!got('chain-reaction'), 'automatic stone')
    watch.stoneTrigger(thrown)
    assert.ok(got('chain-reaction'))
  })
})

test('only consecutive foreground seconds count, and reset clears pending playtests', () => {
  studio(({ watch, at, edit, got, done, progress }) => {
    edit({ routes: { mist: 16 } })
    const sample = time => {
      at.live = { ...loud, time: time * 2, level: .2, source: 'File', apps: 5 }
      watch.session(at, time * 1000)
    }
    for (let time = 0; time < 40; time++) sample(time)
    sample(100)
    assert.equal(done('heartbeat'), 39)
    watch.pauseChanged(true, 0)
    watch.pauseChanged(false, 0)
    watch.disconnecting()
    progress.startOver()
    watch.measure()
    watch.switched(1)
    assert.equal(done('second-wind'), 0)
    assert.ok(!got('unplugged'))
    assert.ok(got('multitasker'))
    for (let time = 101; time <= 1900; time++) sample(time)
    assert.ok(got('heartbeat'))
    assert.equal(done('marathon'), 29)
    sample(1901)
    assert.ok(got('marathon'))
  })
})

test('Marathon ignores stalled intervals and keeps earned time until a pause or scene switch', () => {
  studio(({ watch, at, done }) => {
    let wall = 0, simulated = 0
    const sample = (gap = 1, advance = 1) => {
      wall += gap
      simulated += advance
      at.live = { ...loud, time: simulated }
      watch.session(at, wall * 1000)
    }
    sample()
    for (let i = 0; i < 59; i++) sample()
    sample(1, 0)
    sample(300)
    assert.equal(done('marathon'), 0, 'no credit for a stall or timer suspension')
    sample()
    assert.equal(done('marathon'), 1, 'a stall does not erase the running minute')
    watch.pauseChanged(true, 0)
    watch.pauseChanged(false, 0)
    for (let i = 0; i < 65; i++) sample()
    assert.equal(done('marathon'), 1)
    at.loaded = { ...m.defaults }
    for (let i = 0; i < 65; i++) sample()
    assert.equal(done('marathon'), 1)
    for (let i = 0; i < 56; i++) sample()
    assert.equal(done('marathon'), 2)
  })
})

test('scene round trip verifies applied settings, and scene visits require pause then resume', () => {
  studio(({ watch, at, got, edit, done }) => {
    edit({ flow: 22 })
    const text = JSON.stringify({ settings: at.now }, m.skipUnused)
    assert.ok(Object.keys(JSON.parse(text).settings).length < Object.keys(at.now).length)
    watch.exported(text)
    watch.restored(text, { ...at.now, flow: 17 })
    assert.ok(!got('time-traveler'))
    watch.restored(text, at.now)
    assert.ok(got('time-traveler'))
    watch.switched(1)
    watch.pauseChanged(false, 1)
    watch.switched(2)
    assert.equal(done('second-wind'), 0)
    for (let i = 2; i < 5; i++) {
      watch.pauseChanged(true, i)
      watch.pauseChanged(false, i)
      watch.switched(i + 1)
      watch.switched(i + 2)
      assert.equal(done('second-wind'), i - 1)
    }
    assert.ok(got('second-wind'))
  })
})

const engineer = 'Audio Engineer'
test('Audio Engineer is its own searchable 32-goal track and Chief Engineer needs this track alone', () => {
  const { progress, storage } = open()
  const track = search(progress, '', engineer)
  assert.equal(track.length, 32)
  assert.deepEqual(search(progress, 'audio engineer'), track)
  assert.equal(search(progress, 'ROT0R', engineer)[0].id, 'rotor-ratio')
  assert.deepEqual(m.tallies(progress).find(row => row.name === engineer), { name: engineer, done: 0, total: 32 })
  assert.ok(track.every(one => !one.secret))
  progress.did('sound')
  assert.equal(progress.steps(item('chief-engineer')).done, 0)
  progress.collect('studio', 'Opto', 'Opto', 'Steel plate', 'unknown')
  assert.equal(progress.steps(item('glue-circuits')).done, 1)
  const again = open(storage).progress
  assert.equal(again.steps(item('room-collection')).done, 1)
  assert.equal(again.steps(item('ex-boards')).done, 0)
  again.startOver()
  assert.equal(again.steps(item('glue-circuits')).done, 0)
})

test('complete the Audio Engineer logbook through real controls, racks, collections and a Master reading', () => {
  studio(({ edit, got, at, progress, done }) => {
    const finish = (id, ...patches) => {
      for (const patch of patches) edit(patch)
      assert.ok(got(id), id)
    }
    const rack = (...names) => edit({ effectChains: { Master: names } })
    const insert = patch => m.localPatch('Master', patch)
    finish('falls-trio', { audioRoar: 33, audioSpray: 21, audioDrops: 11 })
    finish('wet-only', { audioMixFallsTapeA: -12, audioMixFallsTapeB: -9, audioMixFallsDry: -60 })
    finish('wf-duo', { audioWf33: 20, audioWf2080: 20, audioMixWf33Pan: -40, audioMixWf2080Pan: 40 })
    finish('pan-spring', { audioPanFord: 22, audioPanFordTail: 1, audioPanFordSync: 1, audioPanFordBeats: .75 })
    const lanes = { audioRoar: 4, audioSpray: 5, audioDrops: 7 }
    edit({ sceneDepth: 55 })
    finish('sensor-mix', { chainLanes: lanes }, { routes: { audioRoar: 16, audioSpray: 16, audioDrops: 16 } })
    finish('clock-mix', { syncA: true, syncB: true, depthA: 10, depthB: 20 },
      { routes: { ...at.now.routes, audioRoar: 17, audioDrops: 18 } })
    finish('stereo-bounce', { audioReturnEchoCross: 100, audioReturnEchoBeats: 4 })
    finish('ripple-swing', { audioReturnEchoMode: 1, audioReturnEchoGrid: 1, audioReturnEchoSwing: 25 })
    edit({ audioReturnEchoPingPong: 1 })
    for (const n of [1, 2, 3, 4]) edit({ [`audioReturnEchoTap${n}Level`]: 30, [`audioReturnEchoTap${n}Feedback`]: 40,
      [`audioReturnEchoTap${n}Pan`]: n % 2 ? -70 : 70 })
    finish('ripple-pan')
    for (const audioTankModel of [1, 2, 3, 4]) edit({ audioTankModel })
    finish('room-collection')
    finish('area-room', { audioArea: 50, audioPredelay: 25 })
    rack('MISTBANK', 'SPACEDUB', 'ROT0R')
    finish('mist-pulse', insert({ audioMistClock: 4, audioMistFeel: 1 }))
    finish('mist-sides', insert({ audioMistMode: 1, audioMistEarlyBalance: -50, audioMistLateBalance: 50 }))
    finish('dub-heads', insert({ audioDubModel: 2, audioEchoDistance: 2 }),
      insert({ audioEchoTime: 125, audioEchoTime2: 250, audioEchoTime3: 375 }))
    finish('dub-spring', insert({ audioEchoCoils: 1, audioEchoDecay: 5 }))
    finish('rotor-ratio', insert({ audioRotorSpeed: 2, audioRotorHold: 0, audioRotorHornFast: 450, audioRotorDrumFast: 300 }))
    rack('RIPTIDE', 'UNDERTOW', 'AUDIOWARMER')
    finish('rip-filters', insert({ audioRipAHz: 120, audioRipBHz: 800, audioRipCHz: 6000 }))
    finish('tow-types', insert({ audioTow1Type: 1, audioTow2Type: 2, audioTow3Type: 3, audioTow4Type: 4 }))
    finish('warm-bands', insert({ audioWarmBands: 1, audioWarmLowBend: 1, audioWarmMidBend: 2, audioWarmHighBend: 3 }))
    finish('valve-sag', insert({ audioWarmModel: 2, audioWarmValve: 1, audioWarmGrid: 18, audioWarmSag: 80 }))
    rack('FUMAR0LE', 'BLKH0LE', 'Converter')
    finish('event-horizon', insert({ audioVentHzA: 700, audioHoleGravity: -30 }))
    finish('wide-clock', { audioConverterBypass: 0, audioConverterBank: 1, audioConverterWideHz: 8000, audioConverterProtect: 100 })
    for (const id of ['programEx', 'classicEx']) {
      const values = { ...m.starting(m.vintageUnits.find(unit => unit.id === id)), drive: 3, trim: -3 }
      edit({ vintageEQ: { Master: { id, on: true, values } } })
    }
    finish('ex-boards')
    rack('EQ', 'Gate', 'Glue', 'Tape')
    finish('parallel-glue', { audioGlueMix: 50, audioGlueRatio: 4 })
    for (const audioGlueModel of [1, 2, 3, 4, 5, 6]) edit({ audioGlueModel })
    finish('glue-circuits')
    finish('linear-glass', { audioEqEngine: 2, audioEqOversample: 1, audioEqLowCut: 50 })
    finish('glass-width', { audioEqMode: 1, audioEqWidth: 125, audioEqTrim: -2 })
    finish('head-gaps', { audioTapeBypass: 0, audioTapeProfile: 1, audioTapeWriteGap: 8, audioTapeReadGap: 4 })
    finish('tape-codec', { audioTapeEncode: 2, audioTapeDecode: 6, audioTapeRecord: 2 })
    finish('strip-order', insert({ audioGateThreshold: -36, audioGlueAttack: 20, audioTapeSpeed: 30 }))
    // The scene reader checks the address, control range and rack order of the final patch.
    m.validateSettings(at.now)
    assert.equal(done('chief-engineer'), 30)
    progress.reach('meterHold', 3)
    assert.ok(!got('chief-engineer'))
    progress.reach('meterHold', 6)
    assert.ok(got('meter-hold') && got('chief-engineer'))
    assert.equal(m.tallies(open(globalThis.localStorage).progress).find(r => r.name === engineer).done, 32)
  })
})

// A goal nobody can finish is worse than none. Each task names panel words, so
// tie every one to a control that still exists. A name reads `key` or
// `key=value`, where the value is a menu position or a length in beats.
test('Audio Engineer tasks name controls, menu words and note lengths that are still on the panels', () => {
  const said = {
    'falls-trio': { audioRoar: 'Low roar', audioSpray: 'Fine spray', audioDrops: 'Bubble density' },
    'pan-spring': { 'audioPanFordTail=1': 'Spring', 'audioPanFordSync=1': 'Beats', 'audioPanFordBeats=0.75': '4 in 3 beats' },
    'stereo-bounce': { audioReturnEchoCross: 'Bounce', 'audioReturnEchoBeats=4': '2 per beat', 'audioReturnEchoMode=0': 'Stereo' },
    'ripple-swing': { 'audioReturnEchoMode=1': 'Multitap', 'audioReturnEchoGrid=1': '6 per beat', audioReturnEchoSwing: 'Swing' },
    'ripple-pan': { audioReturnEchoPingPong: 'Ping-pong', audioReturnEchoTap1Pan: 'Pan' },
    'room-collection': { audioTankModel: 'Vintage space', 'audioTankModel=1': 'Clock hall', 'audioTankModel=2': 'Steel plate',
      'audioTankModel=3': 'Three springs', 'audioTankModel=4': 'Gated bloom' },
    'area-room': { audioArea: 'Area blend', audioPredelay: 'Pre-delay' },
    'mist-pulse': { audioMistClock: 'Pre-delay clock', audioMistFeel: 'Note timing', 'audioMistFeel=1': 'Triplet' },
    'mist-sides': { audioMistMode: 'Balance mode', 'audioMistMode=1': 'Mid / side', audioMistEarlyBalance: 'Early', audioMistLateBalance: 'Late' },
    'dub-heads': { 'audioDubModel=2': 'ME-201', 'audioEchoMode=10': '11', audioEchoDistance: 'Head spacing', 'audioEchoDistance=2': 'Milliseconds',
      audioEchoTime: 'Free time', audioEchoTime2: 'Time 2', audioEchoTime3: 'Time 3' },
    'dub-spring': { 'audioDubModel=2': 'ME-201', 'audioEchoMode=4': '5', 'audioEchoMode=11': 'Spring', audioEchoSpring: 'Spring',
      audioEchoCoils: 'Spring type', 'audioEchoCoils=1': 'Three springs', audioEchoDecay: 'Spring decay' },
    'rotor-ratio': { audioRotorSpeed: 'Motor', 'audioRotorSpeed=2': 'Fast', audioRotorHold: 'Bass hold', audioRotorHornFast: 'Horn fast', audioRotorDrumFast: 'Drum fast' },
    'rip-filters': { audioRipAHz: 'Cutoff', audioRipBHz: 'Cutoff', audioRipCHz: 'Cutoff', audioRipCLevel: 'Level' },
    'tow-types': { 'audioTow1Type=0': 'Clean' },
    'warm-bands': { 'audioWarmBands=1': 'Three bands', audioWarmLowBend: 'Low', audioWarmMidBend: 'Mid', audioWarmHighBend: 'High warmth' },
    'valve-sag': { 'audioWarmModel=2': 'Triode', 'audioWarmValve=1': '12AX7', 'audioWarmValve=2': '12AU7', audioWarmGrid: 'Grid', audioWarmSag: 'Sag' },
    'event-horizon': { audioVentHzA: 'Vent 1', audioHoleGravity: 'Gravity' },
    'wide-clock': { audioConverterBank: 'Range', 'audioConverterBank=1': 'Wide', audioConverterClock: 'Clock', 'audioConverterClock=0': 'Sampler', audioConverterProtect: 'Protect' },
    'glue-circuits': { audioGlueMix: 'Mix', audioGlueMachine: 'Hardware', 'audioGlueMachine=0': 'off', audioGlueModel: 'circuit' },
    'parallel-glue': { audioGlueMix: 'Mix', audioGlueRatio: 'Ratio', audioGlueRange: 'Limit' },
    'linear-glass': { audioEqEngine: 'Engine', 'audioEqEngine=2': 'Linear', 'audioEqEngine=4': 'Linear', 'audioEqOversample=1': '2×', audioEqLowCut: 'Low cut' },
    'glass-width': { 'audioEqMode=1': 'Mid/Side', audioEqWidth: 'width', audioEqTrim: 'Trim' },
    'head-gaps': { 'audioTapeProfile=1': 'Physical head', audioTapeWriteGap: 'Record gap', audioTapeReadGap: 'Replay gap' },
    'tape-codec': { audioTapeEncode: 'Encoder', audioTapeDecode: 'Decoder', 'audioTapeDecode=6': 'match', audioTapeRecord: 'Record level' },
    'strip-order': { audioGateThreshold: 'Threshold', audioGlueAttack: 'Attack', audioTapeSpeed: 'Speed' },
  }
  const has = (text, word) => text.toLowerCase().includes(word.toLowerCase())
  for (const [id, words] of Object.entries(said)) for (const [name, word] of Object.entries(words)) {
    const [port, value] = name.split('=')
    const key = m.controls[port] ? port : Object.keys(m.localPatch('Falls', { [port]: 0 }))[0]
    assert.ok(m.controls[key] && key in m.defaults, `${port} is gone`)
    const label = value === undefined ? m.controls[key][0]
      : m.studioValue(key, Number(value)) ?? m.numberEditor(key).options[value]
    assert.ok(has(label, word), `${name} now reads ${label}`)
    assert.ok(has(item(id).task, word), `${id} does not say ${word}`)
  }
  for (const id of ['programEx', 'classicEx']) {
    const unit = m.vintageUnits.find(one => one.id === id)
    assert.ok(has(item('ex-boards').task, unit.name), unit.name)
    for (const [key, label] of [['drive', 'Drive'], ['trim', 'Output']]) {
      const dial = unit.dials.find(one => one.key === key)
      assert.equal(dial.label, label)
      assert.ok(dial.min < 0 && dial.max > 0, 'both sides of 0 dB are in reach')
    }
  }
})

test('Audio Engineer counts EQ+ boards, but no circuit, head or codec that a hardware choice replaces', () => {
  const base = { ...m.defaults, audioMixFallsSolo: 1 }
  const at = patch => m.engineerProgress({ ...base, ...patch }, base)
  const board = { id: 'programEx', on: true, values: { ...m.starting(m.vintageUnits.find(unit => unit.id === 'programEx')), drive: 3, trim: -3 } }
  const plus = { effectChains: { Falls: ['EQ+'] }, vintageFX: { Falls: { 'EQ+': board } } }
  assert.ok(at(plus).studio.has('programEx'))
  assert.ok(!at({ ...plus, effectChains: { Falls: [] } }).studio.has('programEx'), 'the board has left the rack')
  assert.ok(!at({ ...plus, vintageFX: { Falls: { 'EQ+': { ...board, on: false } } } }).studio.has('programEx'))
  const glue = { effectChains: { Falls: ['Glue'] }, ...m.localPatch('Falls', { audioGlueMix: 100, audioGlueModel: 1 }) }
  assert.ok(at(glue).studio.has('Opto'))
  assert.equal(at({ ...glue, ...m.localPatch('Falls', { audioGlueMachine: 4 }) }).studio.size, 0, 'a 1176 plays instead')
  const tape = { effectChains: { Falls: ['Tape'] }, ...m.localPatch('Falls', { audioTapeBypass: 0, audioTapeMix: 100, audioTapeProfile: 1,
    audioTapeWriteGap: 7.2, audioTapeReadGap: 3.6, audioTapeEncode: 1, audioTapeDecode: 1, audioTapeRecord: 1 }) }
  assert.deepEqual([at(tape).scores.headGaps, at(tape).scores.tapeCodec], [1, 1])
  const dub = { effectChains: { Falls: ['SPACEDUB'] }, ...m.localPatch('Falls', {
    audioDubModel: 2, audioDubMix: 100, audioEchoMode: 7, audioEchoCoils: 1, audioEchoSpring: 45, audioEchoDecay: 5,
  }) }
  assert.equal(at(dub).scores.dubSpring, 1)
  assert.equal(at({ ...dub, ...m.localPatch('Falls', { audioEchoMachine: 7 }) }).scores.dubSpring, undefined)
  const digital = at({ ...tape, ...m.localPatch('Falls', { audioTapeMachine: 6 }) }).scores
  assert.deepEqual([digital.headGaps, digital.tapeCodec], [undefined, undefined], 'PCM-R500 has no heads')
  assert.equal(at({ ...tape, ...m.localPatch('Falls', { audioTapeReadGap: 3.5 }) }).scores.headGaps, undefined)
})

test('Audio Engineer follows sensors and LFOs through the signal mixer in the Octopus', () => {
  const armed = { ...m.defaults, syncA: true, depthA: 20, syncB: true, depthB: 30, ...m.addArm(m.defaults, 'audioRoar') }
  const mixed = (sources, more = {}) => ({ ...armed, octopus: { ...armed.octopus, mix: { ...m.emptyMix, sources, ...more } } })
  const score = (sources, more, start = armed) => {
    const { sensorMix, clockMix } = m.engineerProgress(mixed(sources, more), start).scores
    return [sensorMix, clockMix]
  }
  // Levels of Crest, Impact and Rain. Lane 12 is the trigger of Impact.
  const levels = [4, 5, 7].map(lane => m.mixSource(lane))
  assert.deepEqual(score(levels), [3, 0])
  assert.deepEqual(score([m.mixSource('A'), m.mixSource('B')]), [0, 2])
  assert.deepEqual(score([m.mixSource('Manual'), m.mixSource(12), m.mixSource(5, 0)]), [0, 0])
  assert.deepEqual(score(levels, { bypass: true }), [0, 0])
  assert.deepEqual(score(levels, { solo: 1 }), [1, 0])
  assert.deepEqual(score(levels, {}, mixed(levels)), [0, 0], 'it came with the scene')
  const plain = { ...mixed(levels), octopus: { ...mixed(levels).octopus, targets: [] } }
  assert.equal(m.engineerProgress(plain, armed).scores.sensorMix, 0, 'no arm reaches a sound')
})

test('Audio Engineer requires a working path and all edits on the same active device', () => {
  const base = { ...m.defaults, audioMixFallsSolo: 1 }
  const keys = { audioRotorSpeed: 2, audioRotorHold: 0, audioRotorHornFast: 450, audioRotorDrumFast: 300 }
  const scene = { ...base, effectChains: { Falls: ['ROT0R'] }, ...m.localPatch('Falls', keys) }
  const score = (patch, start = base) => m.engineerProgress({ ...scene, ...patch }, start).scores.rotorRatio ?? 0
  assert.equal(score({}), 1)
  assert.equal(score({}, scene), 0)
  for (const patch of [
    { audioMixFallsMute: 1 }, { audioMixFallsDry: -60, audioMixFallsTapeB: -60 }, { effectChains: {} },
    { audioRoar: 0, audioSpray: 0, audioDrops: 0 }, { audioTapeASolo: 1 },
    m.localPatch('Falls', { audioRotorBypass: 1 }), m.localPatch('Falls', { audioRotorMix: 0 }),
    m.localPatch('Falls', { audioRotorHold: 1 }), m.localPatch('Falls', { audioRotorHornFast: 449 }),
    { ...m.localPatch('Falls', { audioRotorDrumFast: 348 }), ...m.localPatch('Master', keys) },
  ]) assert.equal(score(patch), 0, JSON.stringify(patch))
  const tap = { audioMixFallsTapeA: -12, audioReturnEchoMode: 1, audioReturnEchoGrid: 1, audioReturnEchoSwing: 20 }
  const swing = patch => m.engineerProgress({ ...base, ...tap, ...patch }, base).scores.rippleSwing ?? 0
  assert.equal(swing({}), 1)
  for (const patch of [{ audioTapeALevel: -60 }, { audioTapeBSolo: 1 }, { audioTapeAMute: 1 },
    { audioReturnEchoBypass: 1 }, { audioReturnEchoMode: 0 }, { audioMixFallsTapeA: -60 },
    { audioReturnEchoTap3Level: 0, audioReturnEchoTap6Level: 0, audioReturnEchoTap10Level: 0, audioReturnEchoTap15Level: 0 },
  ]) assert.equal(swing(patch), 0)
})

test('Audio Engineer skips silent work, presets, empty bands and connections without depth', () => {
  studio(({ at, watch, edit, done, progress }) => {
    at.live = quiet
    edit({ audioRoar: 23, audioSpray: 17, audioDrops: 9 })
    at.live = loud
    edit({ audioLevel: 0 })
    assert.equal(done('falls-trio'), 0)
    edit({ audioLevel: 22 })
    assert.equal(done('falls-trio'), 3)
    progress.startOver()
    watch.measure()
    assert.equal(done('falls-trio'), 0)
    edit({ audioRoar: 18, audioSpray: 22, audioDrops: 12, audioField: 11, audioPad: 20 })
    assert.equal(done('falls-trio'), 0)
    edit({ audioRoar: 19 })
    assert.equal(done('falls-trio'), 1)
  })
  const types = patch => m.engineerProgress({ ...m.defaults, effectChains: { Master: ['UNDERTOW'] },
    ...m.localPatch('Master', { audioTow1Type: 1, audioTow2Type: 2, audioTow3Type: 3, audioTow4Type: 4, ...patch }),
  }, m.defaults).scores.towTypes ?? 0
  assert.equal(types({ audioTowHigh: 20000 }), 3)
  assert.equal(types({ audioTow1Solo: 1 }), 1)
  assert.equal(types({ audioTow3Type: 2, audioTow4Mute: 1 }), 2)
  assert.equal(types({ audioTow4Mix: 0 }), 3)
  const wires = { ...m.defaults, sceneDepth: 30, syncA: true, depthA: 0, routes: { audioRoar: 17, audioSpray: 16, audioDrops: 16 },
    chainLanes: { audioRoar: 4, audioSpray: 5, audioDrops: 7 }, routeAmounts: { audioRoar: { 16: 0 } },
    routeRanges: { audioSpray: { 16: { min: 1, max: 1 } } } }
  assert.equal(m.engineerProgress(wires, m.defaults).scores.sensorMix, 1)
  assert.equal(m.engineerProgress(wires, m.defaults).scores.clockMix, 0)
  assert.equal(m.engineerProgress(wires, wires).scores.sensorMix, 0)
})

test('Audio Engineer requires tuning both EX dials after Try sound on a strip or an insert', () => {
  studio(({ edit, done }) => {
    edit({ effectChains: { Master: ['EQ'] } })
    for (const [index, id] of ['programEx', 'classicEx'].entries()) {
      const unit = m.vintageUnits.find(one => one.id === id)
      const panel = values => {
        const board = { id, on: true, values }
        edit(index ? { vintageFX: { Master: { EQ: board } } } : { vintageEQ: { Master: board } })
      }
      const example = { ...m.starting(unit), ...unit.example }
      panel(m.starting(unit))
      panel(example)
      assert.equal(done('ex-boards'), index)
      panel({ ...example, drive: 9 })
      assert.equal(done('ex-boards'), index)
      panel({ ...example, drive: 9, trim: -5 })
      assert.equal(done('ex-boards'), index + 1)
    }
  })
})

test('an Octopus sidechain counts once but its automatic fader moves never earn Three Faders', () => {
  studio(({ at, watch, done }) => {
    let base = m.defaults
    for (const key of ['audioRoar', 'audioSpray', 'audioDrops']) base = { ...base, ...m.addArm(base, key) }
    assert.equal(base.octopus.targets.length, 3)
    at.loaded = base
    const patch = { octopusInput: 75 }
    at.now = m.applyPatch(base, patch)
    assert.notEqual(at.now.audioRoar, base.audioRoar)
    watch.tuned(patch, base, base, at.now)
    watch.measure()
    assert.equal(done('falls-trio'), 0)
    const wired = { ...at.now, sceneDepth: 55, routes: { octopusInput: 16 }, chainLanes: { octopusInput: 4 } }
    assert.equal(m.engineerProgress(wired, base).scores.sensorMix, 1)
    assert.equal(m.engineerProgress({ ...wired, octopus: m.defaults.octopus }, base).scores.sensorMix, 0)
  })
})
